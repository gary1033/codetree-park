# -*- coding: utf-8 -*-
"""Exercise the public, portable or live map using only disposable browser data."""
import sys, json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'src'))
from site_config import SITE
PUBLIC='--pages' in sys.argv or '--live' in sys.argv
BASE=SITE if '--live' in sys.argv else (ROOT/'docs' if PUBLIC else ROOT).as_uri()+'/'
CHECK_GRAPH=r"""()=>{
 const T=Trails,checks=[],check=(ok,msg)=>{if(!ok)checks.push(msg)};
 const r=T.route('world'),g=T.layout(r);
 check(r.codes.length===84 && g.by.size===84 && g.nodes.length===84,'unique stations');
 const visited=new Set([tag(1)]),walk=[tag(1)];
 for(const c of walk)for(const t of g.by.get(c).to)if(!visited.has(t)){visited.add(t);walk.push(t)}
 check(visited.size===84,'all stations reachable from first');
 check(g.by.get(tag(6)).to.length===4,'four main lines');
 function topology(g){
   for(const {a,b,rail} of g.roads){
     const other=g.nodes.filter(n=>n!==a&&n!==b&&n.x>=a.x-100&&n.x<=b.x+100);
     let prev=a.x;
     for(let i=0;i<rail.samples.length;i+=8){
       const [x,y]=rail.samples[i];
       if(x<prev-.01)checks.push('backtrack '+a.c+' '+b.c);
       if(other.some(n=>Math.hypot(n.x-x,(n.y-y)*.79)<78))checks.push('passes through unrelated stop '+a.c+' '+b.c);
       prev=x
     }
   }
 }
 topology(g);
 for(const c of T.all){
   const s=T.stations[c],r=T.route('pre-'+c),graph=T.layout(r);
   topology(graph);
   check(s.ability.length>12&&T.title(c)&&T.area(c)&&T.href(c),'missing info '+c);
   check(r.codes.at(-1)===c && graph.by.size===r.codes.length,'target '+c);
   check(r.codes.every(k=>T.direct(k,r.codes,r.via).every(p=>r.codes.includes(p)&&r.codes.indexOf(p)<r.codes.indexOf(k))),'prerequisite order '+c);
   check(graph.roads.every(e=>e.a.x<e.b.x),'reversed arrow '+c);
   check(graph.nodes.every(n=>n.c===c||n.to.length>0),'no connection '+c);
 }
 check(T.routes.length===39 && new Set(T.routes.map(r=>r.id)).size===39,'route count');
 check(new Set(T.routes.map(r=>r.codes.slice().sort().join(','))).size===39,'distinct routes');
 for(const r of T.routes){
   const list=T.route('plan-'+r.id).codes;
   check(new Set(list).size===list.length&&r.codes.every(c=>list.includes(c)),'merged list '+r.id);
   check(list.every(c=>T.direct(c,r.codes).every(p=>list.includes(p)&&list.indexOf(p)<list.indexOf(c))),'merged order '+r.id);
   const graph=T.layout(r);check(graph.nodes.length===r.codes.length&&graph.roads.length===r.codes.length-1,'itinerary '+r.id)
 }
 check(g.roads.every(e=>e.a.x<e.b.x),'westward road');
 for(const c of [tag(23),tag(24)]){
   const choices= T.stations[tag(23)].oneOf;
   check(choices.length===4 && choices.filter(k=>T.trace([c]).ordered.includes(k)).length===1,'pick one');
   for(const k of choices){
     const r=T.route('pre-'+c+'-'+k);
     check(r.codes.includes(k)&&r.codes.filter(m=>choices.includes(m)).length===1,'choice '+k)
   }
 }
 check(!T.validFamiliar([tag(1),tag(1)])&&!T.validFamiliar(['other'])&&T.validFamiliar(undefined),'old and invalid data');
 return checks
}"""
GEOMETRY=r"""()=>{
 const rect=e=>e.getBoundingClientRect();
 const blocks=[...document.querySelectorAll('.trail-zoom,.trail-prevnext,.trail-float,.trail-location')];
 const view=rect(document.querySelector('#trail-window'));
 const labels=[...document.querySelectorAll('.trail-sign:not([hidden]):not(.at-edge) span')];
 const result=[];
 if(!document.querySelector('.trail-sign[aria-current=step]:not([hidden]):not(.at-edge)'))result.push('current label missing');
 const intersect=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1 && Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
 for(const [i,el] of labels.entries()){
   const a=rect(el);
   if(a.left<view.left-1||a.right>view.right+1||a.top<view.top-1||a.bottom>view.bottom+1)result.push('clipped '+el.innerText);
   for(const other of [...blocks,...labels.slice(i+1)])if(intersect(a,rect(other)))result.push([el.innerText,other.innerText])
 }
 if(document.documentElement.scrollWidth>innerWidth+1)result.push('page overflow');
 return result
}"""
def start(browser,phone=False,reduce=True):
    ctx=browser.new_context(viewport=dict(width=390,height=844) if phone else dict(width=1366,height=768),
            reduced_motion='reduce' if reduce else 'no-preference',offline=not BASE.startswith('https'),
            is_mobile=phone,has_touch=phone,device_scale_factor=2 if phone else 1)
    p=ctx.new_page()
    p.set_default_timeout(7500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') and not r.url.startswith(BASE) else None)
    return ctx,p,errors

def desktop(browser,tr):
    ctx,p,errors=start(browser)
    root=BASE+tr+'.html'
    code=tr[0].upper()
    L=p.locator
    def click(s):L(s).first.click()
    def action(n):click('[data-trail="'+n+'"]')
    def wait(c):
        L('.trail-sign[data-node="'+c+'"][aria-current="step"]').wait_for()
        assert L('#trail-reader .way-code').first.inner_text()==c
    def go(s):
        p.goto(root+'#map/'+s,timeout=30000)
        p.wait_for_function("s=>location.hash.startsWith('#map/'+s)&&document.title.includes(location.hash.split('/').at(-1)+' ')",arg=s)
    def layout():
        p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        issues=p.evaluate(GEOMETRY)
        assert not issues,(tr,p.viewport_size,p.url,issues)
    p.goto(root+'#map/network/'+code+'01',timeout=30000)
    wait(code+'01');layout()
    issues=p.evaluate(CHECK_GRAPH)
    assert not issues,issues[:8]
    assert L('.trail-sign').count()==84
    assert p.evaluate('Park.paused')
    action('overview')
    assert L('.survey-pin').count()==84
    assert L('.survey-area').count()==18
    collisions=p.evaluate("""()=>{
       const els=[...document.querySelectorAll('.survey-pin,.survey-area')], issues=[];
       const view=document.querySelector('.survey-picture').getBoundingClientRect();
       for(const [i,e] of els.entries()){
         const a=e.getBoundingClientRect();
         if(a.x<view.x||a.right>view.right||a.y<view.y||a.bottom>view.bottom)issues.push('out '+e.innerText);
         for(const f of els.slice(i+1)){
           const b=f.getBoundingClientRect();
           if(Math.min(a.right,b.right)>Math.max(a.x,b.x)&&Math.min(a.bottom,b.bottom)>Math.max(a.y,b.y))issues.push([e.innerText,f.innerText])
         }
       }
       return issues
    }""")
    assert not collisions,collisions
    click('.survey-pin[data-roam="'+code+'03"]');wait(code+'03')
    click('#trail-reader [data-trail="related"]')
    assert L('#trail-dialog a[href^="#map/main-"]').count()==4
    action('close')
    click('[data-node="'+code+'02"] span');wait(code+'02')
    p.keyboard.press('ArrowRight');wait(code+'03')
    p.keyboard.press('ArrowLeft');wait(code+'02')
    p.keyboard.press('Enter')
    L('.lesson').wait_for()
    assert p.url.endswith('#week/2')
    click('.crumb a');wait(code+'02')
    p.reload();wait(code+'02')
    action('familiar')
    assert p.evaluate('state.familiar')==[code+'02']
    assert p.evaluate('!state.masks.some(Boolean)&&!Object.keys(state.ex.bits).length')
    p.reload()
    assert L('[data-trail="familiar"]').get_attribute('aria-pressed')=='true'
    action('familiar')
    go('network/'+code+'06');wait(code+'06')
    assert L('.read-next [data-roam]').count()==4
    action('forward');assert L('#trail-dialog [data-roam]').count()==4
    click('#trail-dialog [data-roam="'+code+'15"]');wait(code+'15')
    p.keyboard.press('ArrowDown');wait(code+'19')
    p.keyboard.press('ArrowUp');wait(code+'15')
    action('in');assert L('.zoom-read').inner_text()=='125%'
    action('out');assert L('.zoom-read').inner_text()=='100%'
    action('wide')
    L('.map-wide').wait_for()
    action('info');assert L('.trail-copy .read-needs').is_visible()
    action('close');p.keyboard.press('Escape')
    L('.map-wide').wait_for(state='detached')
    action('jump')
    assert L('.zone').count()==18 and L('.zone .need-chip').count()==84
    click('[data-roam="'+code+'23"].need-chip')
    wait(code+'23')
    click('#trail-reader [data-trace]')
    p.wait_for_url('**#map/pre-'+code+'23/'+code+'23')
    click('.route-info')
    click('#trail-dialog a[href*="-'+code+'18/"]')
    p.wait_for_url('**#map/pre-'+code+'23-'+code+'18/'+code+'23')
    L('[data-node="'+code+'18"]').wait_for(state='attached')
    assert L('[data-node="'+code+'18"]').count()==1 and L('[data-node="'+code+'14"]').count()==0
    click('#trail-reader .need-list a[href*="-'+code+'14/"]')
    L('[data-node="'+code+'14"]').wait_for(state='attached')
    assert L('[data-node="'+code+'18"]').count()==0
    elected=code+('E37' if tr=='python' else 'E45')
    go('network/'+elected);wait(elected)
    click('[data-trace]');p.wait_for_url('**#map/pre-'+elected+'/'+elected)
    dep=code+('E36' if tr=='python' else 'E44')
    click('#trail-reader [data-roam="'+dep+'"]')
    wait(dep)
    click('.way-action .button');L('.x-head').wait_for()
    click('.crumb a');wait(dep)
    assert p.url.endswith('pre-'+elected+'/'+dep)
    action('picker');assert L('.route-card').count()==39
    click('[data-category="跨域"]');assert L('.route-card').count()==8
    extra='extra-'+('music' if tr=='python' else 'render')
    click('.route-card[href="#map/'+extra+'"]')
    p.wait_for_url('**#map/'+extra+'/*')
    click('.route-info')
    assert L('.route-proof').is_visible()
    action('add')
    assert p.evaluate('state.ex.list.length')==(5 if tr=='python' else 6)
    assert L('#trail-dialog .added-route').is_visible()
    click('#trail-dialog .route-decisions a.primary')
    p.wait_for_url('**#map/plan-'+extra+'/*')
    assert L('.trail-sign').count()>6
    assert p.evaluate('Trails.requested().r.codes[0]')==code+'01'
    action('search');L('#find-trail').fill(elected)
    assert L('#found-stops .way-row').count()==1
    click('#found-stops .way-row');wait(elected)
    p.reload();wait(elected)
    action('familiar');p.goto(root+'#progress')
    with p.expect_download() as dl:click('[data-action="export"]')
    raw=dl.value.path().read_bytes()
    saved=json.loads(raw)
    assert saved['familiar']==[elected]
    p.evaluate('state.familiar=[];save()')
    L('#file').set_input_files(dict(name='map.json',mimeType='application/json',buffer=raw))
    p.wait_for_function('state.familiar.length===1')
    p.goto(root+'#journey')
    click('.view-route');p.wait_for_url('**#map/mine/*')
    assert L('.trail-sign').count()==len(saved['ex']['list'])
    p.goto(root+'#routes/11')
    click('#p-11 .view-route');p.wait_for_url('**#map/project-12/*')
    p.goto(root+'#map/network/'+code+'06')
    wait(code+'06')
    for width,height in [(320,568),(360,640),(390,844),(450,900),(591,730),(621,740),(768,950),(901,720),(1024,768),(1280,720),(1440,900),(1920,1080)]:
        p.set_viewport_size(dict(width=width,height=height));layout()
    assert not errors,errors
    print('OK',tr,'84 stations, 39 presets + plans, 84 prerequisite diagrams, desktop flows and 12 widths.')
    ctx.close()

def mobile(browser,tr):
    ctx,p,errors=start(browser,phone=True)
    code=tr[0].upper()
    p.goto(BASE+tr+'.html#map/network/'+code+'01',timeout=30000)
    L=p.locator
    def tap(s):L(s).first.tap()
    tap('[data-node="'+code+'02"] span')
    L('[data-node="'+code+'02"][aria-current="step"]').wait_for()
    tap('[data-trail="info"]')
    assert L('#trail-dialog .trail-copy').is_visible()
    tap('#trail-dialog [data-roam="'+code+'01"]')
    p.wait_for_url('**#map/network/'+code+'01')
    before=p.url
    tap('[data-trail=overview]')
    assert L('.survey-pin').count()==84 and L('.survey-scroll').evaluate("el=>el.scrollWidth>el.clientWidth")
    tap('#trail-dialog [data-trail="close"]')
    session=ctx.new_cdp_session(p)
    def touch(kind,points):
        session.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(points)]})
    a=int(L('.zoom-read').inner_text()[:-1])
    touch('touchStart',[(155,330),(230,330)])
    for i in range(1,9):touch('touchMove',[(155-5*i,330),(230+5*i,330)])
    touch('touchEnd',[])
    p.wait_for_function('n=>parseInt(document.querySelector(".zoom-read").textContent)>n',arg=a)
    assert p.url==before
    tap('[data-trail="reset"]')
    b=L('[data-node="'+code+'02"]').get_attribute('style')
    touch('touchStart',[(320,300)])
    for i in range(1,11):touch('touchMove',[(320-i*20,300)])
    touch('touchEnd',[])
    assert L('[data-node="'+code+'02"]').get_attribute('style')!=b
    assert p.url==before
    mini=L('#trail-mini canvas').bounding_box()
    p.touchscreen.tap(mini['x']+mini['width']*.67,mini['y']+mini['height']*.55)
    assert L('[data-node="'+code+'01"]').is_hidden()
    tap('[data-trail="center"]')
    L('[data-node="'+code+'01"]').wait_for()
    tap('[data-trail="picker"]')
    assert p.evaluate("document.querySelector('#trail-dialog').scrollWidth<=document.querySelector('#trail-dialog').clientWidth+1")
    tap('[data-category="跨域"]')
    tap('[href="#map/extra-race"]')
    p.wait_for_url('**#map/extra-race/*')
    tap('[data-trail="info"]')
    tap('.trail-copy .route-info')
    assert L('.route-proof').is_visible()
    assert not errors,errors
    print('OK',tr,'touch, pinch, pan, mini-map, reset and route selection.')
    ctx.close()

def motion(browser):
    ctx,p,errors=start(browser,reduce=False)
    p.goto(BASE+'python.html#map/network/P01',timeout=30000)
    L=p.locator
    def changed():
        return p.evaluate("""async()=>{const el=document.querySelector('.trail-canvas'),pic=el.toDataURL();
             await new Promise(r=>setTimeout(r,340));return pic!==el.toDataURL()}""")
    assert changed()
    L('[data-motion]').click()
    assert not changed()
    L('[data-motion]').click()
    L('[data-trail="forward"]').click()
    p.wait_for_url('**#map/network/P02')
    p.wait_for_timeout(650)
    assert not p.evaluate(GEOMETRY)
    p.goto(BASE+'python.html#library')
    L('#query').wait_for()
    tm=p.evaluate('Park.time')
    p.wait_for_timeout(200)
    assert tm==p.evaluate('Park.time') and not errors,errors
    print('OK moving frames, motion controls and camera disposal.')
    ctx.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(headless=True)
        for tr in ('python','cpp'):
            desktop(browser,tr);mobile(browser,tr)
        motion(browser)
        browser.close()
