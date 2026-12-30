"""Offline layout, navigation, keyboard and touch checks for the practice islands."""
from argparse import ArgumentParser
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
WIDTHS=(320,355,356,375,390,420,421,530,640,660,661,690,691,768,880,950,970,971,1024,1150,1151,1280,1440,1920)
CHECK=r"""()=>{
  const bad=[], rect=el=>el.getBoundingClientRect();
  if(document.documentElement.scrollWidth>innerWidth+1)bad.push('page overflows');
  for(const el of all('header,footer,nav,.paper,.classroom,.course-row,.map-toolbar,#workbench,.actions,.top,.crumbs,.lesson-title,.lesson-nav')){
    if(!el.offsetWidth)continue;
    const r=rect(el);
    if(r.left< -1||r.right>innerWidth+1||el.scrollWidth>el.clientWidth+1)
      bad.push([el.id||el.className||el.localName,Math.round(r.left),Math.round(r.right),el.scrollWidth-el.clientWidth]);
  }
  const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
  for(const sel of ['.station,.map-toolbar','header a:not(.skip)','footer a','.course-row','.lesson-nav a']){
    const boxes=all(sel).filter(el=>el.offsetWidth).map(rect);
    for(const [i,a] of boxes.entries())if(boxes.slice(i+1).some(b=>overlap(a,b)))bad.push([sel,i,'overlap']);
  }
  if($('.isle-map')){
    const box=rect($('.isle-map'));
    for(const el of all('.station')){
      const a=rect(el);
      // The transparent art target is wider than its sign. Measure the text itself.
      const text=document.createRange();text.selectNodeContents(el.lastChild);
      const label=text.getBoundingClientRect();
      if(label.left<a.left||label.right>a.right)bad.push(['station',el.dataset.area,'label overflow']);
      if(a.left<box.left||a.right>box.right||a.bottom>box.bottom||a.top<box.top)
        bad.push(['station',el.dataset.area,'outside map']);
    }
  }
  return bad
}"""


def layout(browser,root,track):
    p=browser.new_page(viewport=dict(width=390,height=844),has_touch=True,offline=True,reduced_motion='reduce')
    p.set_default_timeout(5000)
    errors=[]
    p.on('pageerror',lambda error:errors.append(str(error)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    base=(root/(track+'.html')).as_uri()
    p.goto(base+'#map')
    L=p.locator
    L('.station').first.wait_for()
    assert L('.station').count()==8
    L('.skip').focus()
    p.keyboard.press('Enter')
    assert p.evaluate("document.activeElement.id==='main'")
    for i in range(1,9):
        L(f'[data-area="{i:02}"]').tap()
        L('.area-sheet .eyeline',has_text=f'第 {i:02} 區').wait_for()
        assert L('.area-sheet .course-row').count()==5
    keys=p.evaluate('ids')
    for path in ['map','progress','guide','catalog','lab','learn/'+keys[-1]]:
        p.goto(base+'#'+path)
        p.wait_for_function("s=>location.hash==='#'+s && !!document.querySelector('main > *')",arg=path)
        for w in WIDTHS:
            p.set_viewport_size(dict(width=w,height=844 if w<970 else 910))
            p.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))")
            issues=p.evaluate(CHECK)
            assert not issues,(track,path,w,issues[:6])
    # Expand each explanation as well as the reference solution. Include each distinct lab.
    for w in [320,971,1366]:
        p.set_viewport_size(dict(width=w,height=844))
        for key in keys:
            p.goto(base+'#learn/'+key)
            p.wait_for_function("key=>document.querySelector('.crumbs')?.textContent.includes(key)",arg=key)
            p.evaluate("all('main details').forEach(d=>d.open=true)")
            issues=p.evaluate(CHECK)
            assert not issues,(track,key,w,issues[:6])
    assert not errors,errors
    p.context.close()
    print('OK',track,'24 widths, eight touch targets and all 40 expanded lessons at three sizes',flush=True)


if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=ROOT)
    parser.add_argument('--browser',choices=['chromium','firefox','webkit','msedge','chrome'],default='chromium')
    parser.add_argument('--track',choices=['sql','web','cpu','os','net','algo','ml'])
    args=parser.parse_args()
    with sync_playwright() as pw:
        b=(pw.chromium.launch(channel=args.browser) if args.browser in ('chrome','msedge')
                 else getattr(pw,args.browser).launch())
        for t in [args.track] if args.track else ['sql','web','cpu','os','net','algo','ml']:
            layout(b,args.root.resolve(),t)
        b.close()
