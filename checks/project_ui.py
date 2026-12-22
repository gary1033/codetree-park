"""Check project links, embedded examples, downloads, and independent drafts."""
import argparse
import io
from contextlib import redirect_stdout

from runner_check import ROOT, fresh, pages, replace, start, sync_playwright
from classroom import lessons
from intensive import guides


def expected(key, demo):
    out = io.StringIO()
    with redirect_stdout(out):
        exec(compile(demo["code"], key+"-project.py", "exec"), {"__name__":"__main__"})
    return out.getvalue()


WORKSHOP = r"""key=>{
    const g=DATA.lessons[key].guide, d=g.demo, handout=Classroom.handout(key), issues=[];
    const lines=d.code.trimEnd().split('\n');
    const root=document.querySelector('.workshop'), all=s=>Array.from(root.querySelectorAll(s));
    const expand=root.querySelector('[data-expand-steps]');
    expand.click();
    const chunks=all('.workshop-list>details');
    if(chunks.length!==d.sections.length||!chunks.every(e=>e.open))issues.push('expand');
    d.sections.forEach(([a,b,title,text],i)=>{
        const el=chunks[i];
        if(el.querySelector('pre code').textContent!==lines.slice(a-1,b).join('\n'))issues.push('lines '+a);
        if(el.querySelector('p').textContent!==text.replaceAll('\x60',''))issues.push('annotation '+a);
        if(!handout.includes(text)||!handout.includes(title))issues.push('guide '+a)
    });
    root.querySelector('.adapt details').open=true;
    if(d.variation.some(t=>!handout.includes(t)||!root.textContent.includes(t.replaceAll('\x60',''))))issues.push('variation');
    for(const e of all('.workshop-list,details,summary,pre,.workshop-study,p,.adapt')){
        const r=e.getBoundingClientRect();
        if(r.width&&(r.left<0||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+2))
            issues.push('overflow '+(e.className||e.tagName)+' '+e.scrollWidth+'/'+e.clientWidth)
    }
    expand.click();
    if(chunks.some(x=>x.open))issues.push('collapse');
    return issues
}"""


def exercise(browser, base, run):
    guides_by_key = guides(lessons("python"))
    p, errors, requests = fresh(browser,base)
    p.goto(base+"python.html#week/1/project",wait_until="networkidle")
    p.wait_for_selector(".project-brief")
    routes = p.evaluate("Object.fromEntries(Trails.all.map(c=>[c,Trails.href(c)]))")
    locate = p.locator
    def click(q):
        locate(q).first.click()

    projects = {c:g["demo"] for c,g in guides_by_key.items() if "demo" in g}
    web = {c:d for c,d in projects.items() if d["web"]}
    def go(c):
        p.evaluate("url=>location.hash=url",routes[c]+"/project")
        zone=f'[data-lesson="{c}"] '
        p.wait_for_selector(zone+(".project-brief" if c in web else ".local-lab"))

    for width in (320,385,795,1024,1366):
        p.set_viewport_size({"width":width,"height":880})
        for key, demo in projects.items():
            if width not in (320,1366) and key not in ("P01","PE40","PE41","PE42","PE60"):
                continue
            go(key)
            assert demo["title"] == locate(".local-lab h3").text_content(), key
            assert p.evaluate("k=>Classroom.handout(k).includes('/project>')",key)
            issues=p.evaluate(WORKSHOP,key)
            assert not issues,(width,key,issues[:3])
            if key not in web:
                assert not locate("[data-go-project]").count()
                continue
            assert locate("[data-mode-tab=project]").get_attribute("aria-pressed")=="true"
            assert not locate("[data-lab=all]").is_visible()
            assert not locate("[data-input-case]").count()
            assert not locate("#program-stdin").input_value()
            assert p.evaluate("""()=>{
                const noScroll=el=>el.scrollWidth<=el.clientWidth+1;
                return document.body.scrollWidth<=innerWidth &&
                   [...document.querySelectorAll('.project-brief,.lab-modes,.lab-bar,.local-lab,.lab-project-actions')].every(noScroll)
            }"""), (width, key)
            if width==1366:
                with p.expect_download() as save:
                    click("[data-lab=download]")
                assert save.value.path().read_text(encoding="utf-8")==demo["code"],key
        print("OK project view",width,flush=True)
    assert not errors,errors[:2]
    assert not any("engine/" in url for url in requests)
    go("P01")
    with p.expect_download() as pack:
        click("[data-all-projects]")
    filename="CodeTree-python-projects.zip"
    assert pack.value.suggested_filename==filename
    assert pack.value.path().read_bytes()==(ROOT/"docs"/"practice"/filename).read_bytes()
    assert p.evaluate("Classroom.handout('P01').includes('practice/CodeTree-python-projects.zip')")
    click(".project-brief [data-scroll-to=workshop]")
    assert abs(locate("#workshop").bounding_box()["y"])<=30
    click("[data-edit-variation]")
    assert abs(locate("#experiment").bounding_box()["y"])<=30
    click("[data-mode-tab=trace]")
    click("[data-go-project]")
    assert p.url.endswith("#week/1/project")
    replace(p,'print("PRIVATE_PROJECT")')
    locate("#program-stdin").fill("PRIVATE_SAMPLE_INPUT")
    for mode in ("run","fix","project"):
        click(f"[data-mode-tab={mode}]")
        assert ("PRIVATE_PROJECT" in locate(".cm-content").inner_text()) == (mode=="project")
    p.reload()
    p.wait_for_selector(".project-brief")
    assert locate("#program-stdin").input_value()=="PRIVATE_SAMPLE_INPUT"
    assert p.evaluate("!Classroom.handout('P01').includes('PRIVATE_PROJECT')")
    click("[data-lab=restore]")
    click("[data-lab=undo]")
    assert "PRIVATE_PROJECT" in locate(".cm-content").inner_text()
    click("[data-lab=restore]")
    assert not any("PRIVATE_" in url for url in requests)
    print("OK independent drafts",flush=True)
    if run:
        for i,(key,demo) in enumerate(web.items(),1):
            go(key)
            state=start(p)
            actual=locate("#program-stdout").text_content()
            assert state=="ok",(key,state,locate("#program-stderr").text_content()[:460])
            answer=expected(key,demo)
            assert actual==answer,(key,actual[:450],answer[:450])
            if i%10==0 or i==len(web):
                print("OK",i,"browser projects with native reference",flush=True)
    assert not errors,errors[:3]
    assert p.evaluate("Object.keys(state.study).length===0 && !state.masks.some(Boolean)")
    print(len(projects),"projects,",len(web),"browser projects",flush=True)
    p.context.close()


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live",action="store_true")
    parser.add_argument("--run",action="store_true")
    parser.add_argument("--browser",default="chromium",choices=["chromium","firefox","webkit"])
    args=parser.parse_args()
    with pages(args.live) as url,sync_playwright() as pw:
        browser=getattr(pw,args.browser).launch()
        try:
            exercise(browser,url,args.run)
        finally:
            browser.close()
