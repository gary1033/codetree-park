# -*- coding: utf-8 -*-
"""Responsive navigation, all 24 islands, focused labels and mobile interactions."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
screens=[320,337,360,375,390,412,450,476,500,519,528,535,545,546,559,581,660,699,705,725,736,760,761,778,805,860,908,915,916,940,960,961,987,1024,1078,1081,1090,1120,1150,1199,1200,1230,1260,1280,1366,1440,1600,1920,2560]
fail=[]
with sync_playwright() as p:
    b=p.chromium.launch()
    def inspect(page):
        page.on('pageerror',lambda e:fail.append(str(e)))
        page.set_default_timeout(5400)
    def size(w,h):
        pg.set_viewport_size(dict(width=w,height=h))
        pg.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
        issues=pg.evaluate("""()=>{
            const q=s=>[...document.querySelectorAll(s)],err=[];
            const rect=e=>e.getBoundingClientRect();
            function overlap(a,b){
              return Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
            }
            if(document.documentElement.scrollWidth>innerWidth)err.push('page overflow '+document.documentElement.scrollWidth);
            for(let s of ['.top nav a,.top .tools,.top .logo','.x-nav a','.region-key>span,.atlas-motion','.x-tools>*']){
                const tags=q(s).map(rect);
                tags.forEach((a,i)=>{
                    for(let b of tags.slice(i+1))if(overlap(a,b))err.push(s+' overlap');
                    if(a.left<-1||a.right>innerWidth+1)err.push(s+' outside')
                })
            }
            for(let el of q('.region-key>span')){
              const a=rect(el),o=rect(document.querySelector('.region-map'));
              if(a.left<o.left-1||a.right>o.right+1||a.top<o.top||a.bottom>o.bottom-1)err.push('off map '+el.innerText);
            }
            for(let el of q('main *:not(svg):not(path):not(canvas)')){
                if(el.clientWidth>0&&el.scrollWidth>el.clientWidth+4&&!['SELECT','INPUT'].includes(el.tagName)&&getComputedStyle(el).overflow!=='hidden'&&!el.classList.contains('region-key')){
                    err.push(el.className+' '+el.clientWidth+'/'+el.scrollWidth+' '+el.innerText.slice(0,16))
                }
            }
            for(let e of q('.region-key')){
               const r=rect(e.firstChild);
               const cx=r.left+r.width/2,cy=r.top+r.height*.53;
               const sign=rect(e.lastChild);
               if(cy>0&&cy<innerHeight&&document.elementFromPoint(cx,cy)?.closest('.region-key')!==e)err.push('artwork blocked '+e.dataset.region);
               if(sign.bottom<innerHeight&&sign.top>0&&document.elementFromPoint(sign.left+sign.width*.5,sign.top+sign.height*.5)?.closest('.region-key')!==e)err.push('name blocked '+e.dataset.region)
            }
            if(document.querySelector('.region-map')){
              const zone=rect(document.querySelector('.region-map'));
              const labels=q('.region-key>span').map(rect);
              const art=q('.region-key>canvas');
              art.forEach((el,i)=>{
                const r=rect(el),c=el.getContext('2d'),pixels=c.getImageData(0,0,el.width,el.height).data;
                let first=3;while(first<pixels.length&&!pixels[first])first+=4;
                const edge=r.top+Math.floor(first/4/el.width)*r.height/el.height;
                if(edge<zone.top-1)err.push('cut landmark '+i+' by '+Math.round(zone.top-edge));
                const center=r.x+r.width/2;
                labels.forEach((l,j)=>{if(i!==j&&l.left<center&&center<l.right&&l.bottom>edge+3&&l.top<r.top+r.height*.6)err.push('touch prev '+i+' '+j)})
              })
            }
            return err.slice(0,4)
        }""")
        if issues:fail.append((track,pg.url.split('#')[-1],w,h,issues))
    for track in ['python','cpp']:
        pg=b.new_page(viewport=dict(width=1366,height=768),offline=True,reduced_motion='reduce')
        inspect(pg)
        base=(root/(track+'.html')).as_uri()
        def nav(fragment):
            pg.goto(base+'#'+fragment)
            pg.wait_for_function("s=>location.hash==='#'+s&&current===s.split('/')[0]",arg=fragment)
        nav('atlas')
        pg.evaluate('''()=>{
          state.ex.list=topics.map(t=>t.id);
          for(let t of topics)state.ex.bits[t.id]=7;
          render()
        }''')
        for w in screens:size(w,768 if w>=950 else 1030)
        for w in [320,345,390,522,590,713,768,865,961,990,1081,1199,1366,1680]:size(w,932)
        print(track,'discovery map',len(screens),'widths',len(fail),'issues so far',flush=True)
        pg.evaluate('()=>{state.ex.bits={};save()}')
        for frag in ['branches','routes','journey','progress',('elective/schedule' if track=='python' else 'elective/coroutines'),'library','week/20','tree']:
            nav(frag)
            for w in [320,360,390,490,545,590,728,761,780,850,915,916,951,990,1060,1091,1200,1380,1920]:
                size(w,830)
        pg.close()
        pg=b.new_page(viewport=dict(width=375,height=810),has_touch=True,is_mobile=True,offline=True)
        inspect(pg);nav('atlas')
        L=pg.locator
        L('[data-region="9"]').tap()
        L('#region-detail h2').wait_for()
        assert L('#region-detail .topic-row').count()==5
        L('.to-region').tap()
        assert L('[data-region="9"]').evaluate("el=>el.getBoundingClientRect().top>0 && el.getBoundingClientRect().bottom<innerHeight")
        L('[data-region="4"]').tap()
        L('#region-detail .topic-row a').first.tap()
        L('.prep').wait_for()
        L('.prep [data-pick]').tap()
        L('.prep a[href="#journey"]').tap()
        L('.journey-list').wait_for()
        assert L('.plan-item').count()==1
        print(track,'touch + other screens checked',flush=True)
        pg.close()
    b.close()
print(len(fail),'issues')
if fail:
    import json
    report=root/'.artifacts'/'x-sizes.json'
    report.parent.mkdir(exist_ok=True)
    report.write_text(json.dumps(fail,ensure_ascii=False,indent=1),'utf8')
    print(*fail[:10],sep='\n')
    raise SystemExit(1)
