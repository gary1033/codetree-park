"""Check both courses' large maps, island directories and nested routes in a fresh profile."""
import argparse
from playwright.sync_api import sync_playwright
from runner_check import fresh, pages

SIZES = [(320, 640), (360, 760), (390, 844), (414, 896), (440, 780), (480, 820),
         (600, 832), (620, 850), (667, 375), (720, 780), (750, 810), (768, 1024),
         (820, 1180), (844, 390), (900, 720), (940, 760), (980, 660), (1001, 720),
         (1024, 768), (1100, 700), (1152, 720), (1210, 740), (1280, 720),
         (1366, 768), (1440, 900), (1600, 900), (1920, 1080), (2560, 1440)]
LAYOUT = r"""async () => {
  const twoFrames=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  await twoFrames();
  const issues=[],check=(x,msg)=>{if (!x)issues.push(msg)};
  const one=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
  const box=e=>e.getBoundingClientRect(), name=e=>e.textContent.trim().slice(0,19)||e.getAttribute('aria-label');
  const root=one('.land-sea'), chart=box(one('.island-track')), view=box(root), wide=!!one('.panorama');
  const signs=all('.land-plaque');
  const controls=all('.region-hud a,.region-hud button,.sea-rail button').filter(e=>box(e).width>0);
  const overlap=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>.5 &&
                       Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>.5;
  const targets=[...signs,...controls];
  for(const [i,e] of targets.entries()){
    const rec=box(e);
    for(const other of targets.slice(i+1))if(overlap(rec,box(other)))issues.push(name(e)+' collides with '+name(other));
    const wrap=signs.includes(e)?chart:box(one('.sea-frame'));
    check(rec.left>=wrap.left-.55&&rec.right<=wrap.right+.55&&rec.top>=wrap.top-1&&rec.bottom<=wrap.bottom+.5,name(e)+' clipped');
    check(e.scrollWidth<=e.clientWidth+1,name(e)+' text overflow '+e.scrollWidth+'/'+e.clientWidth);
    const centerX=rec.left+rec.width/2,centerY=rec.top+rec.height/2;
    if(centerY>=innerHeight||centerX<view.left||centerX>=view.right)continue;
    const hit=document.elementFromPoint(centerX,centerY)?.closest('a,button');
    check(hit===e.closest('a,button'),name(e)+' not clickable at '+centerX+','+centerY)
  }
  check(root.scrollHeight<=root.clientHeight+1,'vertical overflow');
  check(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,'page overflow');
  check(signs.length===18&&all('.land-number').length===18,'island count');
  check(one('canvas').width>=root.clientWidth,'empty background');
  if(wide){
    check(root.scrollWidth===root.clientWidth,'panorama overflow');
    if(view.width<620)for(let i=1;i<18;i++){
      const p=box(signs[i-1]),n=box(signs[i]);
      check(i%3===0?n.y>p.y:n.x>p.x,'narrow reading order '+i);
    }
  }else{
    const visible=signs.filter(e=>box(e).left>=view.left-.5&&box(e).right<=view.right+.5);
    check(visible.length>=3&&visible.length<=8,'visible island count '+visible.length);
    check(!!one('[data-coast][aria-current]'),'current section');
  }
  return issues
}"""
VIEW = r"""c=>{
  const root=document.querySelector('.land-sea');
  if(!root||document.querySelector('.panorama'))return false;
  const rect=root.getBoundingClientRect();
  const signs=[...document.querySelectorAll('.land-plaque')];
  return Trails.lands.filter(d=>d.coast===c).every(d=>{
    const b=signs[d.index].getBoundingClientRect();
    return b.left>=rect.left-.75&&b.right<=rect.right+.75
  })
}"""
READY = r"""() => {
  const t=Trails, fails=[];
  for (const d of t.lands){
    for(let i=0;i<=d.parts.length;i++){
      const id=d.id+(i?'-'+i:''), r=t.catalog(id), plan=t.route('plan-'+id);
      const expected=i?d.parts[i-1].codes:d.codes;
      if(!r||r.name!==(i?d.parts[i-1]:d).name||String(r.codes)!==String(expected))fails.push(id);
      if(!r.codes.every(c=>plan.codes.includes(c))||new Set(plan.codes).size!==plan.codes.length)fails.push('plan '+id);
      const seen=new Set();
      for(const code of plan.codes){
        const s=t.stations[code];
        if(s.needs.some(c=>!seen.has(c))||(s.oneOf.length&&!s.oneOf.some(c=>seen.has(c))))fails.push(id+' prerequisite of '+code);
        seen.add(code)
      }
    }
  }
  return fails
}"""


def resize(p, size):
    p.set_viewport_size(dict(width=size[0], height=size[1]))


def portal(browser, base):
    p, errors, _ = fresh(browser, base)
    p.goto(base)
    p.locator('#guide').click()
    quick = p.locator('#timetable')
    assert quick.locator('.route a').count() == 116
    for wh in SIZES:
        resize(p, wh)
        assert quick.evaluate('e=>e.scrollWidth<=e.clientWidth+1'), ('portal', wh)
        for i,lang in enumerate(['python','cpp','math-park','git-park','sql-park','web-park','cpu-park','os-park','net-park','algo-park','ml-park']):
            if p.locator('.guide-choice').is_visible():
                p.locator('.guide-choice label').nth(i).click()
            language = quick.locator('.' + lang)
            assert language.is_visible() and language.locator('.route a').count() == (18,18,16,8,8,8,8,8,8,8,8)[i]
            assert language.locator('.guide-line a').get_attribute('href') == (lang.split('-')[0]+'.html#map' if i>=2 else lang+'.html#map/panorama')
            assert language.locator('.route a').evaluate_all(
                "links=>links.every((e,i)=>e.scrollWidth<=e.clientWidth+1&&parseInt(e.textContent)===i+1)"), (lang, wh)
        if p.locator('.guide-choice').is_visible():
            p.locator('.guide-choice label').nth(11).click()
        assert quick.locator('.cross-park').is_visible()
        assert quick.locator('.plan-links a').evaluate_all("links=>links.map(x=>x.hash)")==[
            '#plan/route-09','#plan/route-10','#plan/route-11','#plan/route-12','#plan/route-13','#plan/route-14','#plan/route-15','#plan/route-16']
    resize(p, (390, 844))
    p.locator('.guide-choice label').nth(1).click()
    quick.locator('.cpp .guide-line a').click()
    p.locator('.panorama').wait_for()
    assert p.url.endswith('cpp.html#map/panorama')
    assert not errors, errors
    p.context.close()
    print('OK 116 homepage shortcuts, island switch and panorama link at', len(SIZES), 'sizes.')


def sizes(browser, base, name):
    url = base + name + '.html'
    p, errors, _ = fresh(browser, base)
    p.goto(url + '#map')
    p.locator('.sea-stage').wait_for()
    assert not p.evaluate(READY)
    for wide in [False, True]:
        if wide:
            p.locator('.sea-lens').click()
            p.locator('.panorama').wait_for()
        for wh in SIZES:
            resize(p, wh)
            errors_here = p.evaluate(LAYOUT)
            assert not errors_here, (name, wh, wide, errors_here)
            if not wide:
                for c in (4, 2, 1, 3, 0):
                    p.locator(f'[data-coast="{c}"]').evaluate('b=>b.click()')
                    p.wait_for_function(VIEW, arg=c, timeout=2500)
                    assert p.locator('[data-coast][aria-current]').get_attribute('data-coast') == str(c), (name, wh, c)
                assert p.locator('[data-slide="-1"]').is_disabled()
    assert not errors, errors
    p.context.close()
    print(name, 'OK 54 plans, 5 sections, 2 zoom levels,', len(SIZES), 'sizes, hit tests and no overlapping labels.')


# A single browser task follows the actual DOM links. Each fragment goes through
# the app's hash-change handler and may be canonicalized with replaceState.
ROUTES = r"""async ([start, end]) => {
  const t=Trails, errors=[], one=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const ensure=(ok,text)=>{if(!ok)errors.push(location.hash+' '+text)};
  const go=hash=>new Promise((resolve,reject)=>{
    if(location.hash===hash)return resolve();
    const from=location.hash;
    const timer=setTimeout(()=>reject(new Error('Navigation timed out: '+from+' → '+hash)),7000);
    window.addEventListener('hashchange',()=>{clearTimeout(timer);resolve()},{once:true});
    location.hash=hash;
  });
  const see=(route,land)=>{
    const current=t.requested();
    ensure(current.r.id===route.id,'route '+route.id);
    ensure(one('.trail-title h1').textContent.includes(land.name),'heading');
    ensure(one('.trail-title small').textContent.includes(DATA.trails.coasts[land.coast]),'coast');
    ensure(one('a.region-return').hash==='#map/panorama','return to panorama');
    const signs=all('.trail-sign');
    ensure(signs.map(e=>e.dataset.node).join()===route.codes.join(),'station order');
    ensure(signs.filter(e=>e.matches('[aria-current="step"]')).length===1,'focus');
    ensure(one('.read-start h2').textContent===t.title(current.code),'chapter');
    ensure(one('.way-action a').hash===t.href(current.code),'classroom');
    ensure(one('.featured-trip').hash==='#map/'+land.featured,'featured itinerary');
    if(land.parts.length>1){
      ensure(all('[data-part]').length===land.parts.length+1,'number of tabs');
      ensure(one('[data-part][aria-current]').dataset.part===String(route.part),'active tab');
    }else ensure(one('.only-path').textContent.trim()===land.parts[0].name,'only part');
    ensure(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,'overflow');
    ensure(one('.part-bar').scrollWidth<=one('.part-bar').clientWidth+1,'branch overflow');
  };
  ensure(t.lands.length===18,'region count');
  for(const d of t.lands.slice(start,end)){
    await go('#map/panorama');
    const link=one('[data-land="'+d.index+'"]');
    ensure(link.hash==='#map/'+d.id&&link.textContent.includes(d.name),'panorama destination');
    await go(link.hash);
    const route=t.catalog(d.id);
    see(route,d);
    const links=all('[data-part]').slice(1).map(a=>a.hash);
    await go('#map/'+d.id+'/'+d.codes.at(-1));
    ensure(String(all('.next-regions a').map(a=>a.hash))===String(d.onward.map(k=>'#map/region-'+k)),'suggestions');
    for(const [i,p] of d.parts.entries()){
      const part=t.catalog(d.id+'-'+(i+1));
      if(d.parts.length>1)ensure(links[i].split('/')[1]===part.id,'tab '+part.id);
      await go(links[i]||'#map/'+part.id);
      see(part,d);
      await go('#map/'+part.id+'/'+part.codes.at(-1));
      if(i+1<d.parts.length)ensure(one('.read-next .trail-branch').hash==='#map/'+d.id+'-'+(i+2),'next path');
      await go(one('.way-action a').hash);
      ensure(one('.classroom').dataset.lesson===part.codes.at(-1),'last chapter');
      ensure(one('.map-crumb a').hash==='#map/'+part.id+'/'+part.codes.at(-1),'classroom return');
      if(i+1<d.parts.length)ensure(one('.lesson-next').hash==='#map/'+d.id+'-'+(i+2),'lesson to next part');
      await go(one('.map-crumb a').hash);
      see(part,d);
    }
    await go(one('.region-return').hash);
    ensure(one('[data-land][aria-current]').dataset.land===String(d.index),'last island');
  }
  return errors
}"""


def explore(browser, base, name):
    # A burst of 200+ hash changes can trigger WebKit's excessive navigation guard.
    # Visit all 18 regions in fresh contexts so each batch stays below that limit.
    batch = 9 if browser.browser_type.name == 'webkit' else 18
    for start in range(0, 18, batch):
        p, errors, _ = fresh(browser, base)
        url = base + name + '.html'
        p.goto(url)
        resize(p, (390, 844) if name == 'python' else (1366, 768))
        p.locator('.land-link').first.wait_for()
        issues = p.evaluate(ROUTES, [start, start + batch])
        assert not issues, (name, issues[:8])
        assert not errors, errors
        p.context.close()
    print(name, 'OK 18 regional routes, 36 paths, recommended destinations and returns from each classroom.')


def navigation(browser, base, name):
    p, errors, _ = fresh(browser, base)
    url = base + name + '.html'
    prefix = name[0].upper()
    p.goto(url)
    loc = p.locator
    loc('.land-sea').wait_for()
    assert p.evaluate('Park.paused')
    loc('.sea-directory').click()
    loc('#coast-prereqs').click()
    assert loc('.coast-needs:visible').count() == 18
    assert '可直接開始' in loc('[data-destination="basics"]').inner_text()
    assert '任一份主線分支作品' in loc('[data-destination="project"]').inner_text()
    assert '大區總覽.canvas' in loc('.coast-actions .obs-link').evaluate("a=>decodeURIComponent(a.href)")
    loc('[data-destination="basics"]').click()
    loc('[data-part="2"]').click()
    loc(f'[data-node="{prefix}03"][aria-current="step"]').wait_for()
    loc('[data-trail="summary"]').click()
    assert loc('a[href="#map/plan-region-basics-2"]').count() == 1
    loc('a[href="#map/plan-region-basics-2"]').click()
    loc('[data-node="'+prefix+'01"]').first.wait_for(state='attached')
    assert loc('.trail-sign').count() > 2
    loc('.region-return').click()
    loc('[data-land="0"]').click()
    loc('[data-trail="familiar"]').click()
    loc('.region-return').click()
    loc('.sea-directory').click()
    loc('#coast-prereqs').click()
    assert prefix+'02' in loc('[data-destination="basics"]').inner_text()
    p.keyboard.press('Escape')
    loc('[data-land="0"]').focus()
    for key, target in [('ArrowRight', 1), ('ArrowDown', 2), ('ArrowRight', 4),
                        ('ArrowUp', 3), ('End', 17), ('Home', 0)]:
        p.keyboard.press(key)
        assert p.evaluate("document.activeElement.dataset.land") == str(target)
        assert loc(f'[data-land="{target}"]').evaluate(
            "a=>{const b=a.getBoundingClientRect();return b.x>=0&&b.right<=innerWidth+1}")
    for c in [1, 2, 3, 4]:
        loc('[data-slide="1"]').click()
        assert loc('[data-coast][aria-current]').get_attribute('data-coast') == str(c)
    assert loc('[data-slide="1"]').is_disabled()
    loc('[data-slide="-1"]').click()
    assert loc('[data-coast][aria-current]').get_attribute('data-coast') == '3'
    loc('.sea-lens').click()
    loc('.panorama').wait_for()
    loc('.sea-lens').click()
    loc('.panorama').wait_for(state='detached')
    p.wait_for_function(VIEW, arg=3)
    loc('[data-locate]').click()
    p.wait_for_function(VIEW, arg=0)
    assert p.evaluate("document.activeElement.dataset.land") == '0'
    # A pan starting on a sign must not open that course on pointerup.
    box = loc('[data-land="5"] .land-plaque').bounding_box()
    x, y = box['x']+box['width']*.5, box['y']+box['height']*.5
    p.mouse.move(x, y)
    p.mouse.down()
    p.mouse.move(x-490, y+6, steps=11)
    p.mouse.up()
    p.wait_for_function("document.querySelector('.land-sea')?.scrollLeft>150")
    assert loc('.land-link').count() == 18
    loc('.sea-lens').click()
    loc('.panorama [data-coast="4"]').click()
    p.wait_for_function(VIEW, arg=4)
    loc('[data-land="17"]').click()
    loc('[data-node="'+prefix+'23"][aria-current="step"]').wait_for()
    assert loc('.one-of').is_visible() and loc('.one-of + .need-list > *').count() == 4
    p.go_back()
    loc('.land-sea').wait_for()
    p.wait_for_function(VIEW, arg=4)
    assert loc('[data-land="17"]').get_attribute('aria-current') == 'location'
    p.reload()
    loc('.resume-journey').click()
    loc(f'[data-lesson="{prefix}23"]').wait_for()
    # A reloaded exercise retains its regional context and per-course saved state.
    loc('.map-crumb a').first.click()
    loc('[data-node="'+prefix+'23"][aria-current="step"]').wait_for()
    assert '#map/region-project/' in p.url
    assert p.evaluate('state.familiar') == [prefix+'01']
    assert not errors, errors
    p.context.close()
    print(name, 'OK directory, live prerequisites, plan, keyboard, drag, zoom, history, resume and capstone choices.')


def swipe(browser, base):
    ctx = browser.new_context(viewport=dict(width=390, height=844), is_mobile=True,
                              has_touch=True, device_scale_factor=2, reduced_motion='reduce')
    p = ctx.new_page()
    p.set_default_timeout(9000)
    errors = []
    p.on('pageerror', lambda err: errors.append(str(err)))
    p.goto(base+'python.html#map', timeout=60000)
    p.locator('.land-sea').wait_for()
    session = ctx.new_cdp_session(p)
    for kind, x in [('touchStart', 323)] + [('touchMove', x) for x in range(305, 37, -17)] + [('touchEnd', None)]:
        points = [dict(x=x, y=418, id=1)] if x else []
        session.send('Input.dispatchTouchEvent', dict(type=kind, touchPoints=points))
    p.wait_for_function("document.querySelector('.land-sea')?.scrollLeft>125")
    assert p.url.endswith('#map') and p.locator('.land-link').count() == 18
    p.locator('[data-coast="3"]').tap()
    p.wait_for_function(VIEW, arg=3)
    p.locator('[data-land="14"] .land-plaque').tap()
    p.locator('[data-node="PE36"]').wait_for()
    p.locator('[data-part="2"]').tap()
    p.locator('[data-node="PE38"][aria-current="step"]').wait_for()
    p.locator('.region-return').tap()
    p.wait_for_function(VIEW, arg=3)
    resize(p, (844, 390))
    assert not p.evaluate(LAYOUT)
    p.wait_for_function(VIEW, arg=3)
    resize(p, (390, 844))
    assert not p.evaluate(LAYOUT)
    p.locator('.sea-lens').tap()
    p.locator('.panorama .sea-directory').tap()
    p.locator('#coast-prereqs').tap()
    p.locator('[data-destination="engineering"]').tap()
    p.locator('[data-node="PE21"]').wait_for()
    p.locator('.region-return').tap()
    p.locator('.panorama [data-land="10"][aria-current]').wait_for()
    # A gesture started on the map can still scroll the document vertically.
    p.locator('.sea-lens').tap()
    p.locator('.panorama').wait_for(state='detached')
    resize(p, (390, 650))
    p.wait_for_function('document.documentElement.scrollHeight > innerHeight+120')
    for kind, y in [('touchStart', 470)] + [('touchMove', y) for y in range(450, 250, -20)] + [('touchEnd', None)]:
        points = [dict(x=190, y=y, id=1)] if y else []
        session.send('Input.dispatchTouchEvent', dict(type=kind, touchPoints=points))
    p.wait_for_function("window.scrollY>70")
    assert not errors, errors
    ctx.close()
    print('OK horizontal and vertical touch, rotation, region, part and panorama return.')


def motion(browser, base):
    p, errors, _ = fresh(browser, base)
    p.emulate_media(reduced_motion='no-preference')
    p.goto(base+'cpp.html')
    p.locator('.land-link').first.wait_for()
    p.mouse.move(2, 2)
    sample = """async () => {
      const canvas=document.querySelector('.island-track canvas'), t=Park.time, frame=canvas.toDataURL();
      await new Promise(r=>setTimeout(r,340));
      return [Park.time>t,frame!==canvas.toDataURL()]
    }"""
    assert p.evaluate(sample) == [True, True]
    p.locator('[data-motion]').click()
    assert p.evaluate(sample) == [False, False]
    p.locator('.sea-lens').click()
    p.locator('.panorama').wait_for()
    assert p.evaluate(sample) == [False, False]
    p.locator('[data-motion]').click()
    assert p.evaluate(sample) == [True, True]
    p.locator('.sea-directory').click()
    assert p.evaluate(sample) == [False, False]
    p.keyboard.press('Escape')
    assert p.evaluate(sample) == [True, True]
    assert not errors, errors
    p.context.close()
    print('OK animation, pause, zoom and dialog suspend/resume.')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--live', action='store_true')
    cli.add_argument('--browser', choices=['chromium', 'firefox', 'webkit'], default='chromium')
    args = cli.parse_args()
    with sync_playwright() as pw, pages(args.live) as base:
        browser = getattr(pw, args.browser).launch()
        print('Testing', args.browser, base)
        portal(browser, base)
        for track in ['python', 'cpp']:
            sizes(browser, base, track)
            explore(browser, base, track)
            navigation(browser, base, track)
        if args.browser == 'chromium':
            swipe(browser, base)
        motion(browser, base)
        browser.close()
