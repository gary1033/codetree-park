# -*- coding: utf-8 -*-
"""End-to-end checks of the animated entrances, viewport and stamp book.
Only disposable, offline Playwright contexts receive test progress.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from map import cases, test as map_bounds
ROOT=Path(__file__).resolve().parents[1]
home=(ROOT/'index.html').as_uri()
def url(track,frag=''):
    return (ROOT/(track+'.html')).as_uri()+frag

def listen(page,errors):
    page.set_default_timeout(5000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)

def stable(page):
    page.evaluate('''() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))''')

def contains_motion(page,key):
    return page.evaluate('''async s=>{
        const c=document.querySelector(s);
        const m=c.toDataURL();
        await new Promise(r=>setTimeout(r,300));
        return m!==c.toDataURL()
    }''',key)

def at_zoom(page,minimum,maximum):
    page.wait_for_function('''([a,b])=>{
      const n=+document.querySelector('[data-park=fit]').dataset.zoom;
      return n>=a&&n<=b&&!currentMap.moving()
    }''',arg=[minimum,maximum])

def menu_layout(page):
    page.goto(home)
    for w,h in cases:
        page.set_viewport_size(dict(width=w,height=h))
        stable(page)
        problems=page.evaluate('''()=>{
          const result=[],r=s=>document.querySelector(s).getBoundingClientRect();
          const a=r('.course.python .ticket'),b=r('.course.cpp .ticket'),world=r('main');
          if(document.documentElement.scrollWidth>innerWidth)result.push('horizontal overflow');
          const ib=s=>[...document.querySelectorAll(s)].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect());
          const rects=[...ib('.ticket,.park-head .logo,.park-head .toy,.hero p'),...ib('.hero h1 span')];
          rects.forEach((a,i)=>{
             if(a.left<-.6||a.right>innerWidth+.6||a.top<-.6||a.bottom>world.bottom+.6)result.push([i,'offscreen']);
             for(const b of rects.slice(i+1)){
                const x=Math.min(a.right,b.right)-Math.max(a.left,b.left);
                const y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);
                if(x>1&&y>1)result.push([i,'overlap',x,y])
             }
          });
          if(document.querySelectorAll('.ticket').length!==11)result.push('missing course');
          for(const s of ['python','cpp','math-park','git-park','sql-park','web-park','cpu-park','os-park','net-park','algo-park','ml-park']){
            const spot=r('.course.'+s+' .hit');
            const target=document.elementFromPoint(spot.left+.5*spot.width,spot.top+.59*spot.height);
            if(!target?.closest('a.ticket')?.closest('.'+s))result.push([s,'art not clickable'])
          }
          return result
        }''')
        assert not problems,(w,h,problems)
    print('OK: landing signs, title, controls and artwork targets at',len(cases),'sizes.')

def desktop(browser):
    ctx=browser.new_context(viewport={'width':1366,'height':768},offline=True)
    page=ctx.new_page()
    errors=[]
    listen(page,errors)
    L=page.locator
    def hit(s):L(s).first.click()
    def cmd(key):hit('[data-park="'+key+'"]')
    page.goto(home)
    page.wait_for_load_state('networkidle')
    assert contains_motion(page,'.sea')
    hit('[data-motion]')
    assert not contains_motion(page,'.sea')
    hit('#guide')
    assert L('#timetable').is_visible() and L('#timetable .route a').count()==116
    page.keyboard.press('Escape')
    hit('.python .hit')
    assert L('h1').inner_text().startswith("Python")
    assert not contains_motion(page,'.land-sea canvas')
    hit('.region-classic')
    L('.lagoon').wait_for()
    assert not contains_motion(page,'.lagoon')
    hit('[data-motion]')
    assert contains_motion(page,'.lagoon')
    for i in range(6):
        assert contains_motion(page,f'[data-isle="{i}"] .ride'),('expected dynamic landmark',i)
    print('OK: animated scene, motion toggle, six animated attractions.')
    for track in ['python','cpp']:
        page.goto(home)
        hit('#guide')
        hit('.guides .'+track+' a[href$="map/region-algorithms"]')
        L('.region-trail').wait_for()
        assert '#map/region-algorithms/' in page.url and L('.trail-sign').count()==(6 if track=='python' else 4)
        page.goto(url(track,'#map/land-2'))
        page.wait_for_url(url(track,'#map/land-2'))
        assert L('.land-link').count()==4
        page.goto(url(track,'#tree/2'))
        page.wait_for_url(url(track,'#tree/2'))
        assert L('[aria-pressed=true].isle').get_attribute('data-isle')=='2'
        cmd('guide')
        assert L('.map-guide').is_visible()
        page.keyboard.press('Escape')
        assert not L('#modal').is_visible()
        # Travel to another attraction and back. Location must survive reload.
        start=L('.scout').get_attribute('style')
        hit('[data-isle="4"] .isle-label')
        page.wait_for_function('!currentMap.moving()')
        assert L('.scout').get_attribute('style')!=start
        assert page.url.endswith('#tree/4')
        page.reload()
        assert L('[aria-pressed=true].isle').get_attribute('data-isle')=='4'
        # Test normal gestures, not just internal commands.
        cmd('plus');at_zoom(page,135,135)
        stage=L('.world').bounding_box()
        x,y=stage['width']*.5,stage['y']+stage['height']*.5
        before=L('.terrain').get_attribute('style')
        page.mouse.move(x,y);page.mouse.down()
        page.mouse.move(x-76,y-65,steps=6);page.mouse.up()
        assert L('.terrain').get_attribute('style')!=before
        assert page.url.endswith('#tree/4')
        page.mouse.wheel(0,-192);at_zoom(page,155,200)
        cmd('minus');at_zoom(page,127,138)
        cmd('fit');at_zoom(page,100,100)
        L('.mapspace').focus()
        page.keyboard.press('=');at_zoom(page,135,135)
        page.keyboard.press('0');at_zoom(page,100,100)
        L('[data-isle="0"]').focus()
        page.keyboard.press("ArrowLeft")
        assert page.evaluate("document.activeElement.dataset.isle")== '1'
        page.keyboard.press("Enter")
        assert page.url.endswith('#tree/1') and page.evaluate("document.activeElement.matches('.weekrow')")
        hit('[data-action=expand]')
        stable(page)
        assert L('.mini-detail').is_visible() and not L('.station-panel').is_visible()
        hit('[data-isle="3"]')
        assert L('#station-sheet[open]').is_visible()
        page.keyboard.press('Escape')
        assert L('.expanded').count()==1
        page.keyboard.press('Escape')
        stable(page)
        assert L('.station-panel .detail').is_visible()
        assert page.evaluate(map_bounds)==[]
        # Complete the last unit of a branch, then remove and restore a task.
        page.evaluate('state.masks=state.masks.map((_,i)=>i<5?15:i===5?7:0);state.order=[3,1,4,2];save()')
        page.goto(url(track,'#week/6'))
        L('.task input').last.check()
        assert L('.postcard.collected').is_visible()
        hit('.postcard a')
        L('.passport').wait_for()
        assert L('.seal.stamped').count()==1,(page.url,L('.seal-total').inner_text(),page.evaluate('state.masks'))
        hit('.seal.stamped')
        L('.world').wait_for()
        assert L('.earned').count()==1
        cmd('locate')
        at_zoom(page,152,152)
        assert L('.isle[aria-pressed=true]').get_attribute('data-isle')=='3'
        assert L('.detail .start').get_attribute('href')=='#week/15'
        page.goto(url(track,'#week/6'))
        L('.task input').last.uncheck()
        assert not L('.postcard').count()
        page.goto(url(track,'#progress'))
        L('.passport').wait_for()
        assert L('.stamped').count()==0
        page.evaluate("state.masks.fill(15);save()")
        page.reload()
        assert L('.stamped').count()==6
        hit('.seal.stamped')
        cmd('locate')
        assert L('.earned').count()==6 and L('.isle[aria-pressed=true]').get_attribute('data-isle')=='5'
        hit('.logo')
        assert '24 / 24' in L('.course.'+track+' .board-sub').inner_text()
        print('OK:',track,'shortcut links, travel, zoom, drag, keyboard, full map, priority route and stamps.')
    menu_layout(page)
    assert not errors,errors
    ctx.close()


def offline(browser):
    for page in ('index','reader','python','cpp','math','git','steps','sql','web','cpu','os','net','algo','ml'):
        assert (ROOT/(page+'.html')).is_file(),page
    ctx=browser.new_context(offline=True,reduced_motion='reduce')
    ctx.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Storage blocked','SecurityError')}})")
    page=ctx.new_page()
    listen(page,errors:=[])
    page.goto(home)
    page.locator('.course.python .ticket').click()
    page.locator('.region-classic').click()
    page.locator('.station-panel .start').click()
    page.locator('.task input').first.check()
    assert page.locator('#storage').is_visible()
    assert '暫存' in page.locator('#storage').inner_text()
    page.locator('.crumb a').first.click()
    page.locator('.world').wait_for()
    assert page.locator('#storage').is_visible() and page.locator('.some').count()==1
    page.locator('.world .switch a').last.click()
    page.locator('.grid2').wait_for()
    page.locator('#nav a').first.click()
    page.locator('.land-link[data-land="0"]').click()
    page.locator('#trail-window').wait_for()
    assert page.locator('#trail-reader .way-status').inner_text()=='1 / 4 任務'
    assert not errors,errors
    print('OK: standalone pages, blocked storage warning, in-page progress, list to map.')
    ctx.close()

def touch(browser):
    # Use a fresh browser just as a phone with system 'reduce motion' enabled.
    ctx=browser.new_context(viewport=dict(width=390,height=844),is_mobile=True,has_touch=True,
                            offline=True,reduced_motion='reduce',device_scale_factor=2)
    page=ctx.new_page()
    listen(page,errors:=[])
    L=page.locator
    page.goto(home)
    assert not contains_motion(page,'.sea')
    L('.course.cpp .plaque').tap()
    L('.land-link[data-land="0"]').tap()
    L('.trail-float [data-trail="help"]').tap()
    L('#trail-dialog a[href^="#tree/"]').tap()
    L('.lagoon').wait_for()
    assert '機械島' in L('h1').inner_text()
    assert page.evaluate('Park.paused')
    assert not contains_motion(page,'.lagoon')
    L('[data-isle="1"]').tap()
    assert L('#station-sheet[open] .weekrow').count()==4
    L('.close-sheet').tap()
    stable(page)
    assert not L('#station-sheet').is_visible()
    L('.mini-detail').tap()
    assert L('#station-sheet').is_visible()
    L('#station-sheet .start').tap()
    L('.lesson').wait_for()
    assert page.url.endswith('#week/7')
    L('.crumb a').first.tap()
    L('.mapspace').wait_for()
    # A pinch must not be interpreted as a tap or create an extra history entry.
    before=page.url
    session=ctx.new_cdp_session(page)
    def event(kind,coords):
        session.send('Input.dispatchTouchEvent',dict(type=kind,touchPoints=[dict(x=x,y=y,id=i) for i,(x,y) in enumerate(coords)]))
    event('touchStart',[(145,415),(245,415)])
    for d in (10,20,30,40,50):
        event('touchMove',[(145-d,415),(245+d,415)])
    event('touchEnd',[])
    at_zoom(page,193,205)
    transform=L('.terrain').get_attribute('style')
    event('touchStart',[(195,365)])
    event('touchMove',[(146,326)])
    event('touchMove',[(118,312)])
    event('touchEnd',[])
    assert L('.terrain').get_attribute('style')!=transform
    assert page.url==before and not L('#station-sheet').is_visible()
    L('[data-park=fit]').tap()
    at_zoom(page,100,100)
    L('[data-isle="5"] .isle-label').tap()
    assert L('#station-sheet[open] .weekrow').count()==2
    # Changing the layout explicitly closes the sheet when docking at desktop width.
    page.set_viewport_size(dict(width=1280,height=840))
    stable(page)
    assert not L('#station-sheet').is_visible()
    assert L('.station-panel .weekrow').count()==2
    page.set_viewport_size(dict(width=390,height=844))
    stable(page)
    L('[data-park=locate]').tap()
    at_zoom(page,152,152)
    assert L('.mini-detail strong').inner_text()=='語言基礎'
    assert not errors,errors
    print('OK: touch, pinch, pan, reduced motion, mobile sheet, orientation and progress target.')
    ctx.close()

if __name__=='__main__':
    with sync_playwright() as driver:
        browser=driver.chromium.launch(headless=True)
        try:
            desktop(browser)
            touch(browser)
            offline(browser)
        finally:
            browser.close()
