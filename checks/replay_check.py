"""Verify actual replay, switching inputs, navigation and the P01 alias diagram."""
import argparse

from runner_check import pages, fresh, sync_playwright

INSPECT = r"""async ([key, thorough])=>{
    const lesson=DATA.lessons[key], replay=document.querySelector('.replay');
    const q=sel=>replay.querySelector(sel), a=sel=>Array.from(replay.querySelectorAll(sel));
    const assert=(ok,msg)=>{if(!ok)throw Error(key+' '+msg)};
    const choose=document.querySelector('.rail-input select'), select=q('select');
    const all=document.querySelector('.all-segments');
    const note=Classroom.handout(key);
    assert(note.includes('/replay>'),'missing handout link');
    document.querySelector('[data-open-all]').click();
    document.querySelector('[data-open-replay]').click();
    const range=q('input[type=range]');
    for(const [v,rows] of lesson.walks.entries()){
        const variant=v===1?choose:select;
        variant.value=String(v);
        variant.dispatchEvent(new Event('change',{bubbles:true}));
        assert(replay.open&&all.open,'hidden panel');
        assert(choose.value===String(v)&&select.value===String(v),'selector sync');
        assert(document.querySelector('[data-variant="'+v+'"]').getAttribute('aria-pressed')==='true','prediction sync');
        assert(q('.walk-code code').textContent===lesson.source.trimEnd().replaceAll('@x',lesson.inputs[v]),'code');
        assert(Array.from(all.querySelectorAll('p')).every((p,i)=>p.textContent===lesson.guide.chunks[i][2].replaceAll('\x60','')),'all segments');
        assert(all.querySelectorAll('section').length===lesson.guide.chunks.length,'segments');
        assert(+range.max===rows.length-1,'total');
        if(key==='P01'){
            const flip=document.querySelector('.alias-lesson button');
            flip.click();
            const labels=Array.from(document.querySelectorAll('.alias-lesson svg text'),e=>e.textContent);
            assert(labels.includes('外層 B')===(v!==0),'outer list');
            assert(labels.includes('X  [1, 9]')===(v!==2),'sharing');
            assert(labels.includes('X′  [1, 9]')===(v===2),'isolated');
            flip.click();
            assert(!document.querySelector('.alias-lesson .touched'),'diagram reset')
        }
        q('[data-walk-start]').click();
        assert(q('[data-walk-prev]').disabled&&+range.value===0,'initial');
        for(let i=0;i<rows.length;i++){
            const [line,scope,n,vars,skip]=rows[i];
            if(!thorough&&![0,1,Math.floor(rows.length/2),rows.length-1].includes(i))continue;
            range.value=String(i);
            range.dispatchEvent(new Event('input',{bubbles:true}));
            const marked=q('.code-row[aria-current=step]');
            assert(line?marked&&+marked.firstElementChild.dataset.count===line:!marked,'active '+v+'/'+i);
            assert(q('.walk-vars h3 small').textContent===scope,'scope');
            assert(q('.walk-terminal pre').textContent===(n?lesson.cases[v].slice(0,n).join('\n'):'尚未輸出'),'stdout');
            assert(q('[data-walk-next]').disabled===(i===rows.length-1),'end mark');
            assert(q('[data-walk-print]').disabled===(n===3),'can seek');
            assert(!!q('.walk-notes strong')===!!skip,'omission mark');
            const actual=new Map(a('.walk-values dl>div').map(el=>[el.querySelector('dt').textContent,el.querySelector('dd>code').textContent]));
            assert(Object.keys(vars).length===actual.size&&Object.entries(vars).every(([k,v])=>actual.get(k)===v),'locals')
        }
        assert(q('.walk-notes p').textContent.includes(lesson.guide.reasoning[v].replaceAll('\x60','')),'why');
        q('[data-walk-prev]').click();
        assert(+range.value===rows.length-2,'previous');
        q('[data-walk-start]').click();
        for(let n=1;n<=3;n++){
            q('[data-walk-print]').click();
            assert(+range.value===rows.findIndex(r=>r[2]===n),'output '+n)
        }
        const seen=new Set(rows.map(s=>s[0]));
        assert(a('[data-walk-line]').length===seen.size-1,'seek buttons');
        if(thorough){
            for(const button of a('[data-walk-line]')){
                const line=+button.dataset.walkLine;
                button.click();
                assert(rows[+range.value][0]===line,'line jump')
            }
        }
    }
    await new Promise(r=>requestAnimationFrame(r));
    for(const element of document.querySelectorAll('.rail-input,.walk-input,.replay,.walk-code,.walk-code pre,.walk-controls,.walk-seek,.walk-panel,.walk-vars,.walk-notes,.walk-values,.walk-terminal,.segment-list,.all-segments,.segments,.alias-lesson')){
        assert(element.scrollWidth<=element.clientWidth+2,element.className+' overflow '+element.scrollWidth+'/'+element.clientWidth)
    }
    assert(document.body.scrollWidth<=innerWidth+1,'page overflow');
    return lesson.walks.reduce((n,rows)=>n+rows.length,0)
}"""


def check(browser, base):
    page, errors, requests = fresh(browser,base)
    page.goto(base+"python.html#week/1/replay",wait_until="networkidle")
    page.wait_for_selector(".replay[open] .walk-code")
    locator = page.locator
    routes = page.evaluate("Object.fromEntries(Trails.all.map(c=>[c,Trails.href(c)]))")
    assert len(routes)==84
    locator(".rail-input select").select_option("1")
    locator("[data-walk-line='11']").click()
    locator("[data-walk-next]").click()
    assert locator(".walk-values .just-changed dt").all_inner_texts()==["a","b"]
    assert locator(".walk-terminal pre").inner_text()=="False\nTrue"
    page.set_viewport_size({"width":360,"height":760})
    page.wait_for_function("""()=>{const p=document.querySelector('.walk-code pre');
      const r=p.querySelector('[aria-current]').getBoundingClientRect(),b=p.getBoundingClientRect();
      return r.top>=b.top-1 && r.bottom<=b.bottom+1}""")
    slider = locator(".walk-seek input")
    slider.focus()
    page.keyboard.press("End")
    assert locator(".walk-terminal pre").inner_text()=="False\nTrue\n9"
    page.keyboard.press("Home")
    assert slider.input_value()=="0"
    for width in (1366,320,768,822):
        page.set_viewport_size({"width":width,"height":828})
        checked=steps=0
        for key, href in routes.items():
            if width in (768,822) and key not in ("P01","P17","PE15","PE43","PE44","PE51","PE59"):
                continue
            page.evaluate("url=>location.hash=url",href+"/replay")
            page.wait_for_selector(f'[data-lesson="{key}"] .replay[open]')
            steps += page.evaluate(INSPECT,[key,width in (320,1366)])
            checked += 1
        print("OK", width, checked, "replays x 3 cases,", steps, "snapshots in lessons",flush=True)
    assert not any("engine/" in url for url in requests)
    assert not errors, errors[:2]
    assert page.evaluate("!Object.keys(state.study).length && !state.masks.some(Boolean)")
    page.context.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--browser",default="chromium",choices=("chromium","firefox","webkit"))
    args=parser.parse_args()
    with pages(args.live) as url,sync_playwright() as pw:
        browser=getattr(pw,args.browser).launch()
        try:
            check(browser,url)
        finally:
            browser.close()
