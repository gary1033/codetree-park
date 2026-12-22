"""Verify all Python reading desks, independent drafts and repair tasks in real browsers."""
import argparse
import zipfile

from runner_check import ROOT, fresh, pages, replace, start, sync_playwright
from classroom import lessons
from intensive import guides


def inspect(guides):
    with zipfile.ZipFile(ROOT / 'docs/CodeTree-Obsidian.zip') as notes:
        docs = [notes.read(k).decode('utf-8') for k in notes.namelist() if k.endswith('.md')]
    for key, data in guides.items():
        n = [d for d in docs if data['goal'] in d]
        assert len(n)==1, key
        n=n[0]
        assert all(text in n for _,text in data['concepts'])
        assert all(text in n for _,_,text in data['chunks'])
        assert all(text in n for text in data['reasoning']+data['project'])
        assert data['fix']['task'] in n and data['fix']['editor']['code'] in n and '/fix)' in n
        assert data['reference'][1] in n and '>[!' not in n
        if 'demo' in data:
            demo=data['demo']
            assert demo['check'] in n and all(text in n for text in demo['variation'])
            assert all(title in n and why in n for _,_,title,why in demo['sections'])
            assert '/replay)' in n and '/project)' in n
    print(len(guides), 'complete workbook chapters OK', flush=True)


CHECK = """async code=>{
    const el=document.querySelector('[data-lesson="'+code+'"]');
    const s=DATA.lessons[code], g=s.guide, errors=[], note=Classroom.handout(code,1);
    const all=q=>[...el.querySelectorAll(q)], assert=(v,t)=>{if(!v)errors.push(t)};
    assert(note.includes(g.goal)&&note.includes(g.fix.task)&&note.includes('/fix>')&&note.replace(/^> ?/gm,'').includes(g.fix.solution.trim()),'handout');
    assert(el.querySelectorAll('.prose section').length===g.concepts.length,'sections');
    for (const [,body] of g.concepts) assert(note.includes(body),'missing concept');
    for (const text of g.reasoning) assert(note.includes(text),'missing reasoning');
    if (g.demo)assert(note.includes(g.demo.code.trim())&&el.querySelector('[data-local-demo]'),'demo');
    const raw=s.source.trimEnd().split('\\n'),covered=new Set();
    for(let j=0;j<3;j++){
        el.querySelector('[data-variant="'+j+'"]').click();
        for(const [i,[a,b,why]] of g.chunks.entries()){
            el.querySelector('[data-segment="'+i+'"]').click();
            assert(el.querySelector('.rail-snippet code').textContent===raw.slice(a-1,b).join('\\n').replaceAll('@x',s.inputs[j]),'range '+i);
            assert(el.querySelector('.rail-body p').textContent===why.replaceAll('\x60',''),'annotation '+i);
            assert(note.includes(why),'missing annotation');
            for(let n=a;n<=b;n++)covered.add(n)
        }
        assert(el.querySelectorAll('.routes-why pre')[j].textContent===s.cases[j].join('\\n'),'answers');
        el.querySelector('[data-reveal]').click();
        assert(el.querySelector('.case-explain').textContent===g.reasoning[j].replaceAll('\x60',''),'hint')
    }
    for(const [i,line] of raw.entries())if(line.trim())assert(covered.has(i+1),'line '+(i+1));
    el.querySelector('[data-focus-range]').click();
    const [a,b]=g.chunks.at(-1);
    assert(all('.range-hit').length===(b-a+1),'highlight');
    el.querySelector('[data-read-line="1"]').click();
    assert(el.querySelector('[data-segment="0"]').getAttribute('aria-pressed')==='true','lookup');
    for(const x of all('details.comparisons,.fix-notes details,.local-lab details'))x.open=true;
    await new Promise(r=>requestAnimationFrame(r));
    for(const e of all('.prose,.rail-body,.desk,.comparisons,.local-lab,.project-steps,.repair-intro,.lab-modes,.rail-steps')){
       const rect=e.getBoundingClientRect();
       if(rect.width&&(rect.x < -1||rect.right>innerWidth+1||e.scrollWidth>e.clientWidth+2))errors.push(e.className+' overflow '+e.scrollWidth+'/'+e.clientWidth)
    }
    assert(document.body.scrollWidth<=innerWidth,'whole page');
    return errors
}"""


def exercise(browser, base, guides, args):
    p,errors,requests=fresh(browser,base)
    p.goto(base+'python.html#week/1',wait_until='networkidle')
    p.wait_for_selector('.prose')
    routes=p.evaluate("Object.fromEntries(Trails.all.map(c=>[c,Trails.href(c)]))")
    L=p.locator
    click=lambda selector:L(selector).first.click()

    def go(c, suffix=''):
        p.evaluate('h=>location.hash=h',routes[c]+suffix)
        p.wait_for_selector(f'[data-lesson="{c}"] .prose')

    keys=list(guides)
    assert set(keys)<=set(routes)
    for width in (1366,320):
        p.set_viewport_size({'width':width,'height':884})
        for c in keys:
            go(c)
            issues=p.evaluate(CHECK,c)
            assert not issues,(width,c,issues)
            click('[data-go-fix]')
            assert p.url.endswith(routes[c]+'/fix') and L('.fix-brief').is_visible()
            click('.fix-notes details:last-child summary')
            assert L('.fix-brief pre code').text_content()==guides[c]['fix']['solution'].strip(), c
            assert p.evaluate("document.body.scrollWidth<=innerWidth&&document.querySelector('.lab-modes').scrollWidth<=document.querySelector('.lab-modes').clientWidth+1"),(width,c)
            click('[data-mode-tab=trace]')
        print(len(keys),'desks checked with all original inputs at',width,flush=True)
    assert not any('engine/' in u for u in requests),requests[-3:]
    assert not errors,errors[:2]
    p.set_viewport_size({'width':1290,'height':960})
    go('P01','/run')
    p.wait_for_selector('.cm-content')
    custom='print("DO_NOT_EXPORT")'
    replace(p,custom)
    L('#program-stdin').fill('only in sample')
    click('[data-mode-tab=fix]')
    assert custom not in L('.cm-content').inner_text()
    replace(p,'print("PRIVATE_FIX")')
    L('#program-stdin').fill('only in repair')
    p.reload()
    p.wait_for_selector('.fix-brief')
    assert L('#program-stdin').input_value()=='only in repair'
    click('[data-mode-tab=run]')
    assert L('#program-stdin').input_value()=='only in sample' and custom in L('.cm-content').inner_text()
    click('[data-mode-tab=fix]')
    assert 'PRIVATE_FIX' in L('.cm-content').inner_text()
    click('[data-lab=restore]')
    click('[data-lab=undo]')
    assert 'PRIVATE_FIX' in L('.cm-content').inner_text()
    click('[data-lab=restore]')
    assert not p.evaluate('["PRIVATE_FIX","DO_NOT_EXPORT"].some(t=>[JSON.stringify(state),Classroom.handout("P01")].some(v=>v.includes(t)))')
    assert not any('PRIVATE_FIX' in u or 'DO_NOT_EXPORT' in u for u in requests)
    with p.expect_download() as answer:
        click('.fix-notes details:last-child summary')
        click('[data-save-solution]')
    assert answer.value.path().read_text(encoding="utf-8")==guides['P01']['fix']['solution']
    for c,g in guides.items():
        if 'demo' not in g:continue
        go(c)
        with p.expect_download() as dl:click('[data-local-demo]')
        assert dl.value.suggested_filename==g['demo']['name']
        assert dl.value.path().read_text(encoding='utf-8')==g['demo']['code']
    print('OK independent sample / fix drafts, reload, undo, private text, downloads',flush=True)
    if args.run:
        count=0
        for i,c in enumerate(keys,1):
            go(c,'/fix')
            p.wait_for_selector(f'[data-lesson="{c}"] .fix-brief')
            assert start(p,'all') in ('notice','error'),(c,'buggy version passed',L('.run-status').inner_text())
            assert L('[data-result-case]').count()==3,(c,L('#program-stderr').inner_text()[:200])
            # Long documents have virtual rows. Compare the exported file instead of innerText.
            solution = guides[c]['fix']['solution'].strip()
            L('.cm-content').focus()
            p.keyboard.press("Control+a")
            p.keyboard.insert_text(solution)
            with p.expect_download() as written:
                click('[data-lab=download]')
            actual=written.value.path().read_text(encoding='utf-8')
            assert actual==solution,(c,actual,solution)
            assert start(p,'all')=='ok',(c,L('#program-stdout').inner_text()[:160], L('#program-stderr').inner_text()[:420])
            for j, (expected,) in enumerate(guides[c]['fix']['cases']):
                click(f'[data-result-case="{j}"]')
                out=L('#program-stdout').text_content().removesuffix('\n')
                assert out==expected and not L('#program-stderr').text_content(),(c,j,out,expected)
                count+=1
            if i%12==0 or i==len(keys):print(i,'chapters,',count,'started and',count,'repaired cases OK',flush=True)
    assert p.evaluate("Object.keys(state.study).length===0 && !state.masks.some(Boolean)")
    assert not errors,errors[:3]
    p.context.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live',action='store_true')
    parser.add_argument('--run',action='store_true',help='Run both programs for every exercise in WebAssembly')
    args=parser.parse_args()
    data=guides(lessons('python'))
    assert len(data)==84
    inspect(data)
    with pages(args.live) as base,sync_playwright() as pw:
        b=pw.chromium.launch()
        try:
            exercise(b,base,data,args)
        finally:
            b.close()
