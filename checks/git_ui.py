"""Exercise the built Git island in isolated browser profiles. No remote origin is used."""
import argparse
import json
from playwright.sync_api import sync_playwright
from runner_check import ROOT, pages
from gitisle.course import UNITS


def open_page(browser, base, width=1366, touch=False, no_storage=False):
    ctx = browser.new_context(viewport=dict(width=width, height=840), has_touch=touch,
                              reduced_motion='reduce', accept_downloads=True, offline=base.startswith('file:'))
    if no_storage:
        ctx.add_init_script("Object.defineProperty(window,'localStorage',{get(){throw new Error('blocked')}})")
    errors = []
    ctx.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') and not r.url.startswith(base) else None)
    p = ctx.new_page()
    p.set_default_timeout(5000)
    p.on('pageerror', lambda e: errors.append(str(e)))
    return p, errors


def go(p, base, path):
    p.goto(base+'git.html#'+path)
    p.wait_for_function('s=>location.hash==="#"+s && document.querySelector("#main").childElementCount>0', arg=path)
    if path.startswith('learn/'):
        p.locator('.crumbs',has_text=path.split('/')[1]).wait_for()
    else:
        tab = 'map' if path.startswith('area/') else path.split('/')[0]
        p.locator(f'#nav a[href="#{tab}"][aria-current]').wait_for()


def fit(p):
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'), (p.url, p.viewport_size)


def submit(p, cmd):
    p.locator('#command').fill(cmd)
    p.locator('#command').press('Enter')


def upload(el, data):
    el.set_input_files(dict(name='git.json', mimeType='application/json', buffer=data))


def verify_state(p, key, step):
    # Every edge joins a real parent and child, including both parents of a merge.
    diff = p.evaluate("""([key,step])=>{
      const s=sessions.get(key).repo;
      const ids=GitLab.visible(s).reverse();
      const expected=ids.flatMap(k=>GitLab.node(s,k).parents.map(parent=>parent+'-'+k));
      const current=all('[data-node]').map(b=>+b.dataset.node);
      const actual=all('[data-edge]').map(e=>e.dataset.edge);
      const position=+$('.rail-stop.here')?.dataset.node||0;
      if(unitState(key).step!==step||ids.join()!==current.join()||actual.join()!==expected.join()
        ||position!==GitLab.head(s)||!!ids.length!==!!$('.locomotive')||$('#terminal .console.error')){
        return {step:unitState(key).step,ids,current,position,expected,actual,terminal:$('#terminal').textContent}
      }
      return null
    }""", [key,step])
    assert diff is None,(key,step,diff)
    # The walkthrough uses the system's reduced-motion preference.
    assert not p.locator('.rail-scroll.running').count()


def walk(browser, base):
    p,errors = open_page(browser,base)
    L=p.locator
    go(p,base,'learn/G01')
    L('#bookmark').click()
    submit(p,'git commit -m "尚未初始化"')
    assert L('#terminal .console.error').count()==1 and p.evaluate("!sessions.get('G01').repo.branch")
    L('#try-command').click()
    submit(p,'git add park.txt')
    assert L('#terminal .console.error').count()==1 and p.evaluate("!Object.keys(sessions.get('G01').repo.index).length")
    p.reload()
    verify_state(p,'G01',1)
    L('#undo').click()
    verify_state(p,'G01',0)
    steps=0
    for u in UNITS:
        key=u['id']
        L('.crumbs',has_text=key).wait_for()
        assert p.url.endswith('#learn/'+key),p.url
        verify_state(p,key,0)
        if key=='G21':
            assert L('[data-node]').count()==4
            assert L('[data-edge="2-3"]').count()==L('[data-edge="2-4"]').count()==1
        for i,item in enumerate(u['steps']):
            action=item['action']
            if u['project']:
                assert L('#hint').count()==1 and not L('#try-command').count()
                if i%2==0:
                    L('#hint').click()
            if isinstance(action,str):
                if i%2:
                    submit(p,action)
                else:
                    assert L('#try-command code').inner_text()==action
                    L('#try-command').click()
            else:
                L('#open-editor').click()
                assert L('#file-path').input_value()==action['file']
                if key=='G06' and not i:
                    L('#file-text').fill('文字還沒打完')
                    L('#edit-form [type=submit]').click()
                    assert L('#edit-alert').inner_text()
                if i%2:
                    L('#fill-edit').click()
                else:
                    L('#file-text').fill(action['text'])
                L('#edit-form [type=submit]').click()
            steps+=1
            verify_state(p,key,i+1)
            if key=='G03' and i==0:
                assert L('.rail-trip b').inner_text()=='首次提交'
            if key=='G23' and i==3:
                assert L('.rail-trip b').inner_text()=='合併提交'
            if key=='G18':
                assert L('.rail-stop.here').get_attribute('data-node')==('3' if i==2 else '2')
                assert L('[data-node]').count()==3
            if key=='G19' and i==1:
                assert L('[data-node]').count()==3 and 'tour' in L('.rail-ref.current').inner_text()
            if key=='G21' and i==1:
                assert L('.console.reject').count()==1 and L('[data-node]').count()==4
            if key=='G21' and i==3:
                text=L('#terminal .text-graph').inner_text().splitlines()
                assert text[1]=='|\\' and text[4]=='|/' and text[0].startswith('* C5')
                assert text[2].startswith('* | C4') and text[3].startswith('| * C3')
            if key=='G21' and i==2:
                L('[data-node="5"]').press('Enter')
                assert L('#snapshot [data-parent]').all_inner_texts()==['父提交 C4','父提交 C3']
                assert L('#snapshot tbody tr').evaluate_all('rs=>rs.map(r=>Array.from(r.cells,c=>c.innerText))')==[
                    ['map.txt','未收錄','北門到鐘樓','北門到鐘樓'],
                    ['park.txt','星光樂園','星光樂園','星光樂園'],
                    ['time.txt','10:00','09:00','10:00']]
                L('[data-parent="3"]').click()
                L('[data-parent="2"]').click()
                assert L('#snap-title').inner_text().startswith('C2 ')
                L('[data-return]').click()
                assert L('#snap-title').inner_text().startswith('C3 ')
                p.keyboard.press('Escape')
                assert L('[data-node="5"]').evaluate('b=>b===document.activeElement')
                p.reload()
                verify_state(p,key,i+1)
            if key=='G22' and i==0:
                assert 'UU' in L('#repo').inner_text() and L('.console.conflict').count()==1
            fit(p)
        right=u['quiz']['answer']
        L(f'[data-answer="{(right+1)%3}"]').click()
        assert L('.verdict .retry').count()==1 and p.evaluate('k=>unitState(k).missed&&!done(k)',key)
        L(f'[data-answer="{right}"]').click()
        assert p.evaluate('k=>done(k)&&!unitState(k).missed',key)
        L('.verdict a').click()
    L('#export').wait_for()
    assert steps==189 and L('.stats b').all_inner_texts()==['32 / 32','8 / 8','已完成']
    with p.expect_download() as dl:
        L('#export').click()
    backup=dl.value.path().read_bytes()
    data=json.loads(backup)
    assert all(r['done'] for r in data['units'].values()) and data['units']['G01']['star']
    p.goto(base)
    assert '40 / 40' in L('.git-park .board-sub').inner_text()
    p.goto(base+'math.html#plan/git-all')
    assert L('#goals [data-remove]').count()==40
    assert '已完成 40 / 40' in L('#schedule').inner_text()
    L('#full').check()
    assert L('#schedule [data-row^="G"]').count()==40
    L('#plan-scope').select_option('git')
    assert L('#candidate option').count()==40
    L('#goal-search').fill('G21')
    assert L('#candidate').input_value()=='G21'
    assert not errors,errors
    p.context.close()
    print(f'PASS {len(UNITS)} lessons, {steps} steps, railway, quiz retries, history and cross-island planner.')
    return backup


def backups(browser,base,backup):
    p,errors=open_page(browser,base,390,True)
    L=p.locator
    go(p,base,'learn/G01')
    L('#bookmark').tap()
    L('#try-command').tap()
    go(p,base,'progress')
    for invalid in (b'{',b'{}',backup.replace(b'"step": 2,',b'"step": 999,',1)):
        upload(L('#backup'),invalid)
        p.wait_for_function("$('#result').textContent.includes('匯入失敗')")
        assert p.evaluate("unitState('G01').star && unitState('G01').step===1 && !done('G01')")
        p.reload()
    upload(L('#backup'),backup)
    p.wait_for_function("$('#result').textContent.includes('已合併')")
    p.reload()
    assert p.evaluate("ids.every(done)&&unitState('G01').star")
    go(p,base,'catalog')
    L('#filter').select_option('star')
    assert L('.course-row').count()==1
    L('#filter').select_option('challenge')
    assert L('.course-row').count()==8
    L('#area-select').select_option('05')
    assert L('.course-row').count()==1
    L('#filter').select_option('')
    L('#search').fill('g21')
    L('.course-row').tap()
    L('[data-node="5"]').tap()
    fit(p)
    assert '10:00' in L('#snapshot').inner_text()
    L('#snapshot [data-dismiss]').tap()
    L('#restart').tap()
    L('#confirm-reset [value=back]').tap()
    assert L('[data-node]').count()==5
    L('#restart').tap()
    L('#confirm-reset [value=ok]').tap()
    L('#try-command').wait_for()
    assert L('[data-node]').count()==4 and p.evaluate("done('G21')&&!unitState('G21').passed")
    go(p,base,'guide')
    assert L('.reference-grid section').count()==24
    L('#query').fill('git merge tour')
    assert L('.reference-grid section').count()==1
    L('.guide-cmd').first.tap()
    L('.crumbs').wait_for()
    fit(p)
    assert not errors,errors
    p.context.close()

    p,errors=open_page(browser,base)
    L=p.locator
    p.goto(base+'math.html#progress')
    upload(L('#import-file'),backup)
    L('#confirm-import [value=ok]').click()
    p.wait_for_function('Object.keys(state.records).length===40')
    p.goto(base+'math.html#plan/git-03')
    L('#schedule').get_by_text('選定路線已完成').wait_for()
    assert L('[data-remove]').count()==5
    assert not errors,errors
    p.context.close()
    print('PASS progress round-trip, reject invalid JSON, bookmarks, mobile search, replay and offline scheduling.')


def lab(browser,base):
    p,errors=open_page(browser,base,390,True,True)
    L=p.locator
    go(p,base,'lab')
    assert '暫存' in L('#saved').text_content()
    for name in L('#scene option').evaluate_all('opts=>opts.map(o=>o.value)'):
        L('#scene').select_option(name)
        if name!='first':
            p.wait_for_url('**/git.html#lab/'+name)
        L('.shortcuts button').first.tap()
        assert L('#terminal .console.error').count()==0,name
        fit(p)
    go(p,base,'lab/first')
    L('[data-edit="park.txt"]').tap()
    L('#file-text').fill('星光 <樂園> & 木馬')
    L('#edit-form [type=submit]').tap()
    submit(p,'git add park.txt')
    submit(p,'git commit -m "我的第一筆實驗"')
    L('#command').press('ArrowUp')
    assert L('#command').input_value()=='git commit -m "我的第一筆實驗"'
    L('#command').press('ArrowDown')
    L('[data-node="2"]').tap()
    assert '星光 <樂園> & 木馬' in L('#snapshot').inner_text()
    L('#snapshot [data-dismiss]').tap()
    L('#undo').tap()
    assert L('[data-node]').count()==1
    L('[data-new]').tap()
    L('#file-path').fill('hours.txt')
    L('#file-text').fill('09:00–17:00')
    L('#edit-form [type=submit]').tap()
    submit(p,'git add .')
    submit(p,'git commit -m "調整入園時間"')
    submit(p,'git switch -c day')
    assert 'day' in L('.rail-ref.current').inner_text()
    go(p,base,'lab/diverged')
    submit(p,'git merge tour')
    L('[data-node="5"]').tap()
    assert L('[data-parent]').count()==2
    L('[data-parent="3"]').tap()
    L('#snapshot [data-dismiss]').tap()
    submit(p,'git switch tour')
    assert L('.rail-stop.here').get_attribute('data-node')=='3' and L('.rail-stop').count()==5
    go(p,base,'lab/first')
    assert 'hours.txt' in L('#repo').inner_text()
    p.reload()
    assert 'hours.txt' not in L('#repo').inner_text()
    go(p,base,'learn/G01')
    L('#try-command').tap()
    verify_state(p,'G01',1)
    assert not errors,errors
    p.context.close()
    print('PASS all nine practice scenarios, own commits, touch snapshots, undo and unavailable browser storage.')


def motion(browser,base):
    # Freeze the browser clock so assertions examine travel, not machine speed.
    def scene(path,width=1366):
        p,errors=open_page(browser,base,width,width<600)
        p.emulate_media(reduced_motion='no-preference')
        go(p,base,path)
        p.clock.install(time='2026-01-01T12:00:00Z')
        p.clock.pause_at('2026-01-01T12:00:02Z')
        return p,errors

    def position(selector='.locomotive'):
        return p.locator(selector).evaluate("""el=>{
          const w=$('.rail-world').getBoundingClientRect(),b=el.getBoundingClientRect();
          return [Math.round(b.left+b.width/2-w.left),Math.round(b.top+b.height/2-w.top)]
        }""")

    def docked(n):
        x,y=position(f'[data-node="{n}"]')
        assert position()==[x,y-34]
        assert L('.rail-stop.here').get_attribute('data-node')==str(n)
        assert not L('.rail-scroll.running,.rail-trace,.rail-spark').count()

    def rails():
        return L('.rail-trace').evaluate_all('paths=>paths.map(path=>path.parentNode.dataset.edge).sort()')

    p,errors=scene('lab/diverged')
    L=p.locator
    docked(4)
    submit(p,'git merge --ff-only tour')
    assert not L('.rail-trip').count()
    submit(p,'git switch tour')
    assert rails()==['2-3','2-4']
    p.clock.run_for(540)
    assert position('[data-node="2"]')[0]<position()[0]<position('[data-node="4"]')[0]
    submit(p,'git status')
    assert L('.rail-scroll.running').count()==1
    p.clock.run_for(920)
    assert 90<position()[1]<190
    p.clock.run_for(1100)
    docked(3)
    submit(p,'git checkout main')
    p.clock.run_for(200)
    L('#rail-play').click()  # skip
    docked(4)
    submit(p,'git merge tour')
    assert rails()==['3-5','4-5']
    p.clock.run_for(720)
    assert position('[data-node="4"]')[0]<position()[0]<position('[data-node="5"]')[0]
    assert 90<position('.rail-spark')[1]<205
    L('[data-node="5"]').click()
    assert L('#snapshot [data-parent]').count()==2
    L('#snapshot [data-dismiss]').click()
    p.clock.run_for(1700)
    docked(5)
    history=p.evaluate("JSON.stringify(sessions.get('lab/diverged'))")
    L('#rail-play').click()  # replay
    assert rails()==['3-5','4-5']
    p.clock.run_for(2800)
    docked(5)
    assert p.evaluate("JSON.stringify(sessions.get('lab/diverged'))")==history
    submit(p,'git switch tour')
    assert rails()==['3-5']
    submit(p,'git switch main')
    assert rails()==['3-5'] and L('.locomotive').count()==1
    L('#undo').click()
    p.clock.run_for(2800)
    docked(3)
    assert not L('.rail-trip').count() and not errors,errors
    p.context.close()

    p,errors=scene('lab/first',375)
    L=p.locator
    submit(p,'git switch -c tour')
    assert L('.rail-trip b').inner_text()=='同站換線' and not rails()
    L('.rail-scroll').scroll_into_view_if_needed()
    L('.rail-scroll.running').wait_for()
    p.clock.run_for(360)
    assert position()[0]==position('[data-node="1"]')[0] and not rails()
    p.clock.run_for(900)
    docked(1)
    L('[data-new]').tap()
    L('#file-path').fill('map.txt')
    L('#file-text').fill('北門到鐘樓')
    L('#edit-form [type=submit]').tap()
    submit(p,'git add map.txt')
    p.evaluate('window.scrollTo(0,0)')
    submit(p,'git commit -m "新增鐘樓路線"')
    assert not L('.running').count()  # out of view on a phone
    L('.rail-scroll').scroll_into_view_if_needed()
    L('.rail-scroll.running').wait_for()
    assert rails()==['1-2']
    p.clock.run_for(770)
    assert 90<position()[1]<185
    p.set_viewport_size(dict(width=520,height=800))
    L('.rail-scroll:not(.running) .rail-world').wait_for()
    p.clock.run_for(2800)
    docked(2)
    fit(p)
    assert not errors,errors
    p.context.close()

    p,errors=scene('lab/first')
    L=p.locator
    submit(p,'git branch original')
    submit(p,'git commit --amend -m "改寫第一版"')
    submit(p,'git switch original')
    assert '無共同祖先' in L('.rail-trip').inner_text() and not rails()
    p.clock.run_for(1200)
    docked(1)
    assert not errors,errors
    p.context.close()

    p,errors=scene('learn/G19')
    L=p.locator
    tip=position('[data-node="3"]')
    L('#try-command').click()
    L('#try-command').click()
    assert L('.rail-trip b').inner_text()=='快轉合併'
    assert rails()==['2-3'] and position('[data-node="3"]')==tip
    p.clock.run_for(2800)
    docked(3)
    assert not errors,errors
    p.context.close()
    print('PASS train motion, branch paths, merge, fast-forward, snapshots, replay, skip, undo and mobile visibility.')


def layout(browser,base):
    p,errors=open_page(browser,base,390,True)
    L=p.locator
    go(p,base,'map')
    L('[data-motion]').tap()
    assert '暫停' in L('[data-motion]').get_attribute('aria-label')
    L('[data-motion]').tap()
    assert '播放' in L('[data-motion]').get_attribute('aria-label')
    for i in range(1,9):
        L(f'[data-area="{i:02}"]').tap()
        L('.area-sheet .eyeline',has_text=f'第 {i:02} 區').wait_for()
        assert L('.area-sheet .course-row').count()==5
    widths=[320,360,375,390,420,421,530,640,660,661,680,768,880,881,950,970,971,1050,1140,1141,1280,1366,1600,1920]
    for path in ['map','learn/G21','learn/G23','learn/G40','progress','guide','catalog','lab/rejected']:
        go(p,base,path)
        if path=='learn/G21':
            for _ in range(3):
                L('#try-command').tap()
        for w in widths:
            p.set_viewport_size(dict(width=w,height=844 if w<970 else 910))
            p.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
            fit(p)
            if path=='map':
                assert p.evaluate("""()=>{
                  const frame=$('.git-map').getBoundingClientRect(),boxes=all('.station').map(el=>el.getBoundingClientRect());
                  return boxes.length===8&&boxes.every((a,i)=>a.left>frame.left&&a.right<frame.right&&a.bottom<frame.bottom&&
                    boxes.slice(i+1).every(b=>a.right<b.left||a.left>b.right||a.bottom<b.top||a.top>b.bottom))
                }"""),w
            elif path=='learn/G21':
                assert p.evaluate("""()=>{
                  const world=$('.rail-world').getBoundingClientRect();
                  const signs=all('.rail-stop span,.rail-ref,.rail-stop b,.locomotive');
                  const boxes=signs.map(el=>el.getBoundingClientRect());
                  return signs.every(el=>el.scrollWidth<=el.clientWidth+1)&&boxes.every((a,i)=>
                    a.left>=world.left&&a.right<=world.right&&a.top>=world.top&&a.bottom<=world.bottom&&
                    boxes.slice(i+1).every(b=>a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom))
                }"""),w
        if path=='learn/G21':
            for key in range(1,6):
                L(f'[data-node="{key}"]').tap()
                assert L('#snap-title').inner_text().startswith(f'C{key} ')
                L('#snapshot [data-dismiss]').tap()
    assert not errors,errors
    p.context.close()
    print(f'PASS map controls, eight stations and responsive layouts at {len(widths)} widths.')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--browser',choices=['chromium','firefox','webkit'],default='chromium')
    parser.add_argument('--only',choices=['walk','layout','lab','motion'],nargs='+')
    options=parser.parse_args()
    with pages(False) as base,sync_playwright() as pw:
        browser=getattr(pw,options.browser).launch()
        print(options.browser,browser.version)
        groups=options.only or ['walk','lab','motion','layout']
        if 'walk' in groups:
            backup=walk(browser,base)
            backups(browser,base,backup)
        if 'lab' in groups:
            lab(browser,ROOT.as_uri()+'/')
        if 'motion' in groups:
            motion(browser,base)
        if 'layout' in groups:
            layout(browser,base)
        browser.close()


if __name__=='__main__':
    main()
