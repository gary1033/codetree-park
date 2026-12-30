# -*- coding: utf-8 -*-
"""Exercise map labels against the actual control rectangles at multiple zoom levels."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=root/'.artifacts/screenshots'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(headless=True)
    page=b.new_page(offline=True,reduced_motion='reduce')
    failures=[]
    cases=[(320,568),(365,800),(390,844),(500,830),(640,800),(768,1024),(940,780),(980,768),(1024,768),(1280,720),(1366,768),(1440,900),(1680,1050)]
    total=0
    for course in ('python','cpp'):
        page.goto((root/(course+'.html')).as_uri()+'#tree/4')
        for w,h in cases:
            page.set_viewport_size(dict(width=w,height=h))
            result=page.evaluate("""async()=>{
                await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
                const viewport=document.querySelector('.mapspace'),zone=viewport.getBoundingClientRect();
                const rects=s=>[...document.querySelectorAll(s)].filter(e=>e.offsetWidth&&getComputedStyle(e).visibility!=='hidden').map(e=>[e.closest('.isle')?.dataset.isle||e.className,e.getBoundingClientRect()]);
                const limits=rects('.map-panel,.mode-group,.map-scale,.park-tools>.toy');
                let issues=[],ct=0;
                for(const [id,obj] of rects('.isle .ride')){
                    currentMap.command('fit');
                    for(let i=0;i<5;i++){
                        const event=new WheelEvent('wheel',{clientX:(obj.left+obj.right)/2,clientY:(obj.top+obj.bottom)/2,deltaY:-128,bubbles:true,cancelable:true,shiftKey:true});
                        viewport.dispatchEvent(event);ct++;
                        const signs=rects('.isle-info');
                        if(!signs.length)issues.push([id,i,'all hidden']);
                        for(const [k,[name,a]] of signs.entries()){
                            if(a.left<zone.left-1||a.right>zone.right+1||a.top<zone.top-1||a.bottom>zone.bottom+1)issues.push([id,i,name,'out']);
                            for(const [other,r] of [...limits,...signs.slice(k+1)]){
                                const dx=Math.min(a.right,r.right)-Math.max(a.left,r.left);
                                const dy=Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top);
                                if(dx>.5&&dy>.5)issues.push([id,i,name,other,Math.ceil(dx),Math.ceil(dy)])
                            }
                        }
                    }
                }
                currentMap.command('fit');
                return [ct,issues]
            }""")
            total+=result[0]
            if result[1]:failures.append((course,w,result[1][:4]))
            if course=='python' and w==1366:
                page.locator('[data-isle="4"] canvas').hover()
                for _ in range(6):
                    page.mouse.wheel(0,-48)
                    page.wait_for_timeout(60)
                page.screenshot(path=out/'zoom-target.png')
        print(course,'zoom checks complete')
    b.close()
    print(total,'checks',failures[:6])
    assert not failures
