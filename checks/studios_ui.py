"""Exercise every studio starter, solution and checkpoint in a fresh offline browser."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


SIMS = ['os','net','algo','ml']
SUBJECTS = ['sql','web','cpu',*SIMS]


def cpu_solution(p,u):
    k, v, s = u['kind'], u['answer'], u['starter']
    def toggle(prefix,bits):
        for n in range(8):
            if bits & (1<<n):
                p.locator(f'[data-bit="{prefix}-{n}"]').click()
    if k=='bits':
        toggle('byte',v^s)
    elif k=='gates':
        for i,op in enumerate(v):
            p.locator('#screen select').nth(i).select_option(op)
        p.locator('[data-in="0"]').click()
        p.locator('[data-at="0"]').click()
    elif k=='alu':
        p.locator('#screen select').select_option(v[0])
        toggle('B',s[1]^v[1])
    elif k=='register':
        for i,b in enumerate(v):
            if s[i]!=b:
                p.locator(f'[data-pulse="{i}"]').click()
    elif k=='bytes':
        for i in [0,1]:
            field=p.locator(f'[data-hex="{i}"]')
            field.fill(f'{v[i]:02X}')
            field.press('Tab')
    elif k=='cache':
        for i in (1,3) if u['exercise']=='neighbor' else (1,):
            p.locator(f'[data-address="{i}"]').select_option(str(v[i]))
    elif k=='machine':
        p.locator('#machine-code').fill(v)
    else:
        raise AssertionError(k)


def solve(p,track,u):
    if track in SIMS:
        assert p.locator('[data-knob]').count()==len(u['knobs'])
        for field in u['knobs']:
            el=p.locator(f'[data-knob="{field}"]')
            value=str(u['answer'][field])
            if u['fields'][field]['kind']=='choice':
                el.select_option(label=value)
            else:
                el.fill(value)
    elif track=='cpu':
        cpu_solution(p,u)
    elif track=='web':
        for lang,text in u['answer'].items():
            if text!=u['starter'][lang]:
                p.locator(f'[data-file="{lang}"]').click()
                p.locator('#code-'+lang).fill(text)
    else:
        p.locator('#sql-editor').fill(u['answer'])


def check(p,expected,key):
    p.locator('#check').click()
    p.wait_for_function("()=>!!document.querySelector('#feedback').dataset.verdict")
    result=p.locator('#feedback').get_attribute('data-verdict')
    assert result==expected,(key,result,p.locator('#feedback').inner_text(),p.locator('#reports,#results').first.inner_text()[:330])


def lesson(p,base,key):
    p.goto(base+'#learn/'+key)
    p.wait_for_function('key=>document.querySelector(".crumbs")?.textContent.includes(key)',arg=key)


def run_all(p,base,track):
    p.goto(base+'#map')
    p.wait_for_load_state('networkidle')
    assert p.locator('.station').count()==8
    units=p.evaluate('units')
    assert len(units)==40
    for key,u in units.items():
        lesson(p,base,key)
        check(p,'retry',key)
        if key=='H16':
            p.locator('[data-num="A"]').fill('100')
            b=p.locator('[data-num="B"]')
            b.click()
            assert b.evaluate('el=>document.activeElement===el')
            assert p.locator('.readouts strong').first.inner_text()=='100'
            with p.expect_download() as event:
                p.locator('#download-code').click()
            assert 'A = 100' in event.value.path().read_text('utf8')
            p.reload()
            assert p.locator('[data-num="A"]').input_value()=='100'
            p.locator('#starter').click()
            assert p.locator('[data-num="A"]').input_value()==str(u['a'])
            p.locator('#starter').click()
            assert p.locator('[data-num="A"]').input_value()=='100'
        if key=='H26':
            p.locator('[data-hex="0"]').fill('34')
            other=p.locator('[data-hex="1"]')
            other.click()
            assert other.evaluate('el=>document.activeElement===el')
        if key=='S01':
            p.locator('#sql-editor').fill('SELECT tickte FROM rides')
            check(p,'retry',key)
            assert '找不到欄位' in p.locator('#reports').inner_text()
            assert 'no such column' in p.locator('#reports').inner_text()
            # Same values in a different order are valid when the task does not specify row order.
            p.locator('#sql-editor').fill('SELECT name, price FROM rides ORDER BY id DESC')
            check(p,'pass',key)
        if track=='web' and u['samples']:
            assert len(u['samples'])==2
            p.locator('[data-file="js"]').click()
            actual=json.dumps(u['tests'][0][-1],ensure_ascii=False)
            hardcoded=u['starter']['js']+"\ndocument.querySelector('#result').textContent = "+actual+';'
            p.locator('#code-js').fill(hardcoded)
            check(p,'retry',key)
            assert p.locator('.trial-report').count()==3
            assert 'matched' in p.locator('.trial-report').first.get_attribute('class')
            assert p.locator('#code-js').input_value()==hardcoded
        solve(p,track,u)
        check(p,'pass',key)
        if key in ('W21','W23','W25','W40'):
            # Some browser versions report load before a subsequent frame has a layout.
            for _ in range(2):
                check(p,'pass',key)
                assert p.locator('.trial-report.matched').count()==len(u['widths'])
        index=u['quiz']['answer']
        p.locator('[data-answer]').nth((index+1)%3).click()
        assert p.locator('#complete').is_hidden()
        p.locator('[data-answer]').nth(index).click()
        assert p.locator('#complete').is_visible()
        if key==p.evaluate('COURSE.focus'):
            p.locator('#star').click()
            if track=='web':
                p.locator('#run').click()
                p.wait_for_function("()=>document.querySelector('#preview-status').textContent.includes('已更新')")
                view=p.frame_locator('#sample iframe')
                view.locator('#plus').click()
                view.locator('#plus').click()
                assert view.locator('#result').inner_text()=='2'
                p.locator('#preview-size').select_option('320')
                check(p,'pass',key)
                assert view.locator('#result').inner_text()=='2'
            elif track in SIMS:
                assert p.locator('.sim-trace').is_visible()
                p.locator('#next').click()
                assert p.locator('#frame').input_value()=='1'
                p.locator('#frame').press('End')
                assert p.locator('#next').is_disabled()
                p.locator('#play').click()
                assert p.locator('#play').inner_text()=='暫停'
                p.locator('#play').click()
                p.locator('#record summary').click()
                p.locator('[data-step="1"]').click()
                with p.expect_download() as event:
                    p.locator('#download').click()
                data=json.loads(event.value.path().read_text('utf8'))
                assert data['id']==key and len(data['frames'])>=2 and data['results']
                p.reload()
                check(p,'pass',key)
                p.locator('#reset').click()
                check(p,'retry',key)
                p.locator('#undo').click()
                check(p,'pass',key)
            elif track=='cpu':
                p.locator('.stepper button').nth(2).click()
                assert 'LDA' in p.locator('.step-note').inner_text()
                p.locator('#scrub').press('End')
                assert p.locator('.output-line span').inner_text().split()==['3','2','1']
                p.locator('[data-test="1"]').click()
                p.locator('#scrub').press('End')
                assert '尚無輸出' in p.locator('.output-line').inner_text()
            else:
                p.locator('#day').select_option('2')
                p.locator('#run').click()
                p.wait_for_function("()=>document.querySelector('#feedback').dataset.verdict==='run'")
                assert '雨天' in p.locator('#reports').inner_text()
                p.locator('#explain').click()
                p.wait_for_function("()=>document.querySelector('#feedback').dataset.verdict==='run'")
                assert 'detail' in p.locator('#reports').inner_text()
    assert p.evaluate('ids.every(done)')
    p.reload()
    p.wait_for_selector('#complete')
    check(p,'pass',key)
    onward={'os':'net.html#learn/N01','net':'algo.html#learn/D01','algo':'ml.html#learn/L01'}
    assert p.locator('#complete a').get_attribute('href')==onward.get(track,'#progress')
    return units


def records(p,base,track,units):
    p.goto(base+'#progress')
    with p.expect_download() as event:
        p.locator('#export').click()
    saved=event.value.path().read_bytes()
    data=json.loads(saved)
    if track in SIMS:
        assert p.locator('a[href="math.html#plan/route-16"]').is_visible()
    assert data['track']==track and all(data['units'][k]['done'] for k in units)
    assert sum(u['star'] for u in data['units'].values())==1
    assert 'draft' not in str(data)
    def load(raw):
        p.locator('#backup').set_input_files(dict(name='study.json',mimeType='application/json',buffer=raw))
    load(json.dumps(dict(data,track='other')).encode())
    p.locator('#import-result').filter(has_text='匯入失敗').wait_for()
    assert p.evaluate('ids.every(done)')
    p.evaluate('localStorage.removeItem(key)')
    p.reload()
    assert p.evaluate('ids.every(id=>!done(id))')
    load(saved)
    p.locator('#import-result').filter(has_text='已合併').wait_for()
    assert p.evaluate('ids.every(done)')
    p.goto(base+'#catalog')
    p.locator('#status').select_option('project')
    assert p.locator('.course-row').count()==8
    p.locator('#status').select_option('star')
    assert p.locator('.course-row').count()==1
    p.goto(base+'#guide')
    assert p.locator('.guide details').count()==40
    p.goto(base+'#lab')
    p.locator('#lab-unit').select_option(list(units)[-1])
    p.wait_for_function("()=>location.hash==='#lab/'+ids.at(-1) && document.querySelector('.crumbs a:last-child')?.hash==='#learn/'+ids.at(-1)")
    assert p.locator('#check').count()==0
    if track in SIMS:
        p.locator('#run').click()
        assert p.locator('#feedback').get_attribute('data-verdict')=='run'
        assert p.locator('[data-knob]').count()==sum(f['kind']!='guess' for f in list(units.values())[-1]['fields'].values())
    return saved


def planner(p,root,track,units,saved):
    L=p.locator
    prefix=next(iter(units))[0]
    plan=(root/'math.html').as_uri()
    last=list(units)[-1]
    p.goto((root/'index.html').as_uri())
    assert '40 / 40' in L('.course.'+track+'-park .board-sub').inner_text()
    p.goto(plan+'#plan/'+track+'-all')
    L('#schedule').get_by_text('選定路線已完成').wait_for()
    L('#full').check()
    assert L('.week [data-row]').count()==40
    for key in units:
        assert L('[data-row="'+key+'"]').get_attribute('href')==track+'.html#learn/'+key
    L('#undo-plan').click()
    L('#plan-scope').select_option(track)
    L('#goal-search').fill(last)
    L('#add').click()
    assert L('[data-remove="'+last+'"]').count()==1
    L('#full').check()
    with p.expect_download() as d:
        L('#save-plan').click()
    assert track+'.html#learn/'+last in d.value.path().read_text('utf8')
    # A second browser can use just a snapshot, without the other island's local storage.
    p.evaluate("k=>localStorage.removeItem('codetree.'+k+'.v1')",track)
    p.goto(plan+'#progress')
    p.reload()
    data=json.loads(saved)
    invalid=dict(data,units={prefix+'41':data['units'][last]})
    for record in [invalid,data]:
        L('#import-file').set_input_files(dict(name='progress.json',mimeType='application/json',
                                             buffer=json.dumps(record).encode()))
        if record is invalid:
            L('#import-status').filter(has_text='匯入失敗').wait_for()
            assert p.evaluate('!Object.keys(state.records).length')
        else:
            L('#confirm-import [value=ok]').click()
            p.wait_for_function('Object.keys(state.records).length===40')
    p.goto(plan+'#plan/'+track+'-all')
    L('#schedule').get_by_text('選定路線已完成').wait_for()
    # An actual progress store takes precedence over the imported snapshot.
    partial=dict(data,units={k:v for k,v in list(data['units'].items())[:-1]})
    p.evaluate("d=>localStorage.setItem('codetree.'+d.track+'.v1',JSON.stringify(d))",partial)
    p.reload()
    assert L('.week [data-row]').count()==1 and L('.week [data-row]').get_attribute('data-row')==last
    L('.week [data-row]').click()
    p.wait_for_function('key=>document.querySelector(".crumbs")?.textContent.includes(key)',arg=last)
    assert p.url.endswith(track+'.html#learn/'+last)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=ROOT)
    parser.add_argument('--track',choices=SUBJECTS)
    parser.add_argument('--browser',choices=['chromium','firefox','webkit','msedge','chrome'],default='chromium')
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=(pw.chromium.launch(channel=args.browser) if args.browser in ('chrome','msedge')
                 else getattr(pw,args.browser).launch())
        for track in [args.track] if args.track else SUBJECTS:
            p=browser.new_page(offline=True,viewport=dict(width=1366,height=860),reduced_motion='reduce')
            p.set_default_timeout(8000)
            errors=[]
            p.on('pageerror',lambda err:errors.append(str(err)))
            p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
            base=(args.root.resolve()/(track+'.html')).as_uri()
            units=run_all(p,base,track)
            saved=records(p,base,track,units)
            if (args.root/'math.html').exists():
                planner(p,args.root.resolve(),track,units,saved)
            assert not errors,errors
            print('OK',track,'40 starters, 40 solutions, retries, drafts, records, catalog and lab',
                  'with cross-island planning' if (args.root/'math.html').exists() else '',flush=True)
            p.close()
        browser.close()


if __name__=='__main__':
    main()
