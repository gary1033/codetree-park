# -*- coding: utf-8 -*-
"""Check the actual on-screen bounds of landmarks, labels and park controls."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from itertools import product
root=Path(__file__).resolve().parents[1]
cases=[(320,568),(360,640),(375,812),(390,844),(412,915),(430,932),(490,740),(501,770),(580,880),(591,890),
       (640,800),(540,360),(568,320),(640,360),(667,375),(700,880),(812,375),(844,390),(740,992),(760,670),(761,880),(768,1024),(800,880),(900,1000),
       (940,880),(950,768),(979,768),(980,768),(992,640),(1024,768),(1024,900),(1050,768),(1140,760),
       (1170,944),(1200,700),(1280,720),(1366,768),(1440,900),(1536,864),(1600,900),(1920,1080),(1920,768),(2560,1440)]
test=r"""async () => {
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const qs='.isle-info,.isle canvas,.world .switch,.map-panel,.map-scale,.park-tools>.toy,.expand';
  let list=[...document.querySelectorAll(qs)].filter(e=>e.offsetWidth>0).map(e=>[(e.closest('.isle')?.dataset?.isle??'')+' '+(e.dataset?.park||e.className||'icon'),e.getBoundingClientRect()]);
  const box=document.querySelector('.world').getBoundingClientRect();
  const result=[];
  for(let [i,[name,a]] of list.entries()){
    if(a.x<box.x-1||a.y<box.y-1||a.right>box.right+1||a.bottom>box.bottom+1)
      result.push(['out',name,[a.x-box.x,a.y-box.y,box.right-a.right,box.bottom-a.bottom].map(Math.round)])
    for(const [other,b] of list.slice(i+1)){
      const x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
      if(x>.7&&y>.7)result.push([name,other,Math.round(x),Math.round(y)])
    }
  }
  return result;
}"""
if __name__=='__main__':
    errors=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(headless=True)
        page=browser.new_page(offline=True,reduced_motion='reduce')
        for name in ('python','cpp'):
            page.goto((root/(name+".html")).as_uri()+'#tree/0')
            for w,h in cases:
                page.set_viewport_size(dict(width=w,height=h))
                issues=page.evaluate(test)
                if issues:errors.append((name,w,h,issues))
            print(name,len(cases),"sizes checked")
        browser.close()
    for err in errors:
        if err[0]=='python': print(err[1:])
    assert not errors,len(errors)
