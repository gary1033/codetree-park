"""Browser checks for the C++ graded lessons, projects, recordings and practice downloads."""
import argparse
from io import BytesIO
import json
from zipfile import ZipFile
from playwright.sync_api import sync_playwright
from runner_check import ROOT, pages, fresh, start, replace
from coursebook_ui import execute_all, exercise_project, readable_input, walk_cases
from coursebook import path_to
from cpp_coursebook import ARCHIVE
from course_pack import workshop_pack
from cpp_workshops import workshops


def open_page(browser, base, fragment):
    p, errors, _ = fresh(browser, base)
    p.goto(base + 'cpp.html#' + fragment)
    p.wait_for_function("typeof DATA !== 'undefined' && DATA.track==='cpp'")
    assert p.evaluate('Object.keys(DATA.coursebook).length') == 354
    return p, errors


def download(p, selector, name=None):
    with p.expect_download() as pending:
        p.locator(selector).click()
    item = pending.value
    assert not item.failure(), item.failure()
    if name:
        assert item.suggested_filename == name, (name, item.suggested_filename)
    return item.path().read_bytes()


def route(p, path):
    p.evaluate("""path=>new Promise(resolve=>{
        if(location.hash==='#'+path)return resolve();
        window.addEventListener('hashchange',()=>requestAnimationFrame(()=>resolve()),{once:true});
        location.hash=path
    })""", path)


def lessons(p):
    L = p.locator
    L('.region-shell .unit-enter').click()
    L('.unit-isle').first.wait_for()
    assert L('.unit-isle').count() == 18
    assert L('.unit-resume').get_attribute('href') == '#learn/C01A'
    L('.unit-isle').first.click()
    L('[data-unit=C01A]').wait_for()
    assert L('.unit-tile').count() == 25
    assert all(p.evaluate("Array.from(document.querySelectorAll('.unit-row'),r=>r.querySelectorAll('.unit-tile').length===4)"))
    L('[data-unit=C01A]').click()
    L('.cm-content').wait_for()
    walk_cases(p, 'C01A')
    L('[data-open-cue="if"]').press('Enter')
    assert L('[data-cpp-line="5"].cue-line-on').is_visible()
    L('[data-syntax-key="std::cin"]').click()
    assert L('.syntax-panel[open] .syntax-fragment').text_content()=='if (!(std::cin >> tickets) ||'
    assert '4x' in L('.syntax-panel[open] .syntax-note').text_content()
    L('.syntax-panel[open] summary').click()
    L('.cue-line-on').wait_for(state='detached')
    old = p.evaluate("({masks:state.masks,study:state.study,answers:state.answers,ex:state.ex})")
    assert p.evaluate("valid({...state,courses:undefined,courseLast:undefined,builds:undefined})")
    for raw in ('{"C01A":4}', '{"C01D":8}', '{"C01D":0}', '{"C01D":false}', '{"CR19":7}',
                '{"CR18":1.1}', '{"P01D":1}', '{"__proto__":1}', '[]', 'null'):
        assert not p.evaluate("raw=>valid({...state,builds:JSON.parse(raw)})", raw), raw
    correct = p.evaluate("DATA.coursebook.C01A.quiz.correct")
    L(f'[data-choice-unit="{(correct+1)%3}"]').click()
    assert '再想想' in L('#unit-feedback').inner_text() and not p.evaluate('state.courses.C01A')
    L(f'[data-choice-unit="{correct}"]').press('Enter')
    assert p.evaluate('state.courses.C01A') == 1
    L('.unit-actions [data-pick-mode=run]').click()
    assert start(p, 'all') == 'ok', L('#program-stderr').text_content()
    L('#program-stdin').fill('four')
    assert start(p) == 'error' and 'Expected tickets' in L('#program-stderr').text_content()
    L('#program-stdin').fill('7')
    assert start(p) == 'ok' and L('#program-stdout').text_content().strip() == '245'
    replace(p, 'int main(){ broken; }')
    assert start(p) == 'error' and 'broken' in L('#program-stderr').text_content()
    L('[data-mode-unit=task]').click()
    assert 'TODO' in L('.cm-content').inner_text()
    L('#program-stdin').fill('9')
    assert start(p, 'all') == 'notice'
    assert start(p, 'extra') == 'notice'
    assert p.evaluate("state.courses.C01A") == 1
    replace(p, '#include <iostream>\nint main(){int x; std::cin>>x; std::cout<<38*x<<"\\n";}\n// RUNNER_PRIVATE')
    assert start(p, 'extra') == 'ok' and p.evaluate('state.courses.C01A') == 1
    assert L('#program-stdin').input_value() == '9' and L('#program-stdout').text_content().strip() == '3800'
    assert start(p) == 'ok' and L('#program-stdout').text_content().strip() == '342'
    assert start(p, 'all') == 'ok' and p.evaluate('state.courses.C01A') == 3
    p.reload()
    L('.cm-content').wait_for()
    assert 'RUNNER_PRIVATE' in L('.cm-content').inner_text() and L('#program-stdin').input_value() == '9'
    L('.unit-answer > summary').click()
    assert L('.diff-before code').text_content().strip() == 'int total = tickets * 35;'
    assert L('.diff-after code').text_content().strip() == 'int total = tickets * (35 + 3);'
    assert L('.solution-lines .solution-new').get_attribute('data-cpp-line') == '10'
    answer = download(p, '[data-unit-download]', 'C01A-answer.cpp').decode('utf-8-sig')
    assert answer == p.evaluate("DATA.coursebook.C01A.solution")
    L('[data-mode-unit=run]').click()
    assert 'broken' in L('.cm-content').inner_text() and L('#program-stdin').input_value() == '7'
    L('.unit-turn a').last.click()
    L('[data-current-unit=C01B]').wait_for()
    L('.unit-horizontal a[href="#learn/C01D"]').click()
    L('[data-current-unit=C01D]').wait_for()
    assert L('[data-build-check]').count() == 3
    assert not L('[data-lab=suite]').count()
    L('[data-mode-unit=task]').click()
    L('.unit-scenarios summary').click()
    assert L('.unit-scenarios li').count() == 3
    L('#program-stdin').fill('27')
    assert start(p, 'suite') == 'notice'
    assert L('[data-result-case][data-same=false]').count() > 0
    assert L('[data-result-case][aria-pressed=true]').get_attribute('data-same') == 'false'
    assert not p.evaluate('!!state.courses.C01D || !!state.builds?.C01D')
    L('.cm-content').focus()
    p.keyboard.press("Control+a")
    p.keyboard.insert_text(p.evaluate('DATA.coursebook.C01D.solution'))
    p.wait_for_function("""JSON.parse(localStorage.getItem('codetree.editor.v1.C01D-task'))?.source.trimEnd()
                          ===DATA.coursebook.C01D.solution.trimEnd()""")
    assert start(p, 'suite') == 'ok'
    exercise_project(p, 'C01D', '27')
    L('.reference-out summary').click()
    readable_input(p,'.suite-input pre')
    readable_input(p,'.unit-extra-why')
    assert not p.evaluate('!!state.courses.C01D || !!state.builds?.C01D')
    assert start(p,'extra') == 'ok'
    assert p.evaluate("document.querySelector('.unit-extra-why').textContent===DATA.coursebook.C01D.extra.why")
    assert not L('.suite-input').is_visible()
    assert start(p) == 'ok'
    assert L('#program-stdin').input_value()=='27' and not L('.suite-input').is_visible()
    for bit in (1,4):
        L(f'[data-build-check="{bit}"]').check()
    assert '2 / 3' in L('#build-status').inner_text()
    assert p.evaluate("state.builds.C01D===5&&!state.courses.C01D")
    L('[data-build-check="4"]').uncheck()
    p.reload()
    L('[data-build-check="1"]').wait_for()
    assert L('[data-build-check="1"]').is_checked() and not L('[data-build-check="4"]').is_checked()
    L('.unit-prior a[href="#learn/CR01"]').click()
    L('[data-current-unit=CR01]').wait_for()
    for check in L('[data-build-check]').all():
        check.check()
    assert '已驗收' in L('#build-status').inner_text()
    assert p.evaluate("({masks:state.masks,study:state.study,answers:state.answers,ex:state.ex})") == old
    L('#nav [href="#progress"]').click()
    saved = json.loads(download(p, '[data-action=export]'))
    assert saved['courses'] == {'C01A':3} and saved['builds'] == {'C01D':1,'CR01':7}
    md = download(p, '[data-action=markdown]').decode('utf-8-sig')
    assert 'RUNNER_PRIVATE' not in md + str(saved)
    assert '[x] [[C01A 值與參考 · 入門' in md and '[ ] [[C01D 值與參考 · 方向專題' in md
    assert '[x] ' + p.evaluate('DATA.coursebook.CR01.milestones[1]') in md
    p.evaluate("state.courses={C01B:1};state.builds={C01D:6};save()")
    saved['courses']['C01B'] = 2
    L('#file').set_input_files({'name':'cpp.json','mimeType':'application/json','buffer':json.dumps(saved).encode()})
    p.wait_for_function('state.courses.C01A===3 && state.courses.C01B===3 && state.builds.C01D===7 && state.builds.CR01===7')
    L('#nav [href="#map"]').click()
    L('[data-land="0"]').click()
    L('#trail-reader .unit-rungs').wait_for()
    assert '全區分級 2 / 25' in L('.trail-title small').inner_text()
    assert '案例 0 / 6' in L('.trail-title small').inner_text()
    assert L('#trail-reader .unit-rungs .unit-suggested').get_attribute('href') == '#learn/C01C'
    L('#trail-reader .unit-rungs a[href="#learn/C01D"]').click()
    L('.unit-more summary').click()
    L('.unit-read a[href="#week/1"]').click()
    L('[data-lesson=C01] .unit-rungs [href="#learn/C01D"]').click()
    L('[data-current-unit=C01D]').wait_for()
    L('.unit-milestones a[href="#courses/projects"]').click()
    L('#unit-open').check()
    assert L('[data-unit]').count() == 100 and not L('[data-unit=CR01]').count()
    print('Quiz, prediction, compiler, user input, 3+1 checks, drafts, project credits, backup, merge, map and legacy lesson passed.', flush=True)


def catalog(p):
    L = p.locator
    L('.unit-isle').first.wait_for()
    assert download(p, '[data-get-coursebook]', 'CodeTree-cpp-coursebook.zip') == (ROOT/'docs'/ARCHIVE).read_bytes()
    L('.unit-plan-nav [href="#courses/projects"]').click()
    L('.build-card').first.wait_for()
    assert L('.build-card').count() == L('[data-unit]').count() == 102
    assert L('.build-cap').count() == 18
    assert L('[data-all-districts]').is_visible()
    assert L('.unit-resume').get_attribute('href') == '#learn/C01D'
    L('#unit-search').fill('尾頁拒絕與換出')
    assert L('.unit-resume').get_attribute('href') == '#learn/CR09'
    assert L('.build-card').count()==1
    L('#unit-search').fill('')
    assert p.evaluate("""[...document.querySelectorAll('.build-card')].every(card=>{
        const key=card.querySelector('[data-unit]').dataset.unit,u=DATA.coursebook[key];
        return u.milestones.length===3 && card.querySelector('h3 a').hash==='#learn/'+key &&
            card.querySelector('.build-links a').hash==='#path/'+key && card.textContent.includes(u.topic)
    })""")
    L('#unit-level').select_option('3')
    assert L('[data-unit]').count() == 84
    L('#unit-level').select_option('4')
    assert L('[data-unit]').count() == 18
    L('#unit-region').select_option('contest')
    assert L('[data-unit=CR07]').is_visible() and L('[data-unit]').count() == 1
    assert L('.unit-resume').get_attribute('href') == '#learn/CR07'
    L('[data-unit=CR07]').click()
    L('[data-current-unit=CR07]').wait_for()
    p.go_back()
    L('[data-unit=CR07]').wait_for()
    assert L('#unit-level').input_value() == '4'
    L('[data-clear-courses]').click()
    assert L('.unit-tile').count() == 21
    L('#unit-search').fill('ＣＥ２０Ｄ')
    assert L('[data-unit=CE20D]').is_visible()
    route(p,'terms')
    assert L('[data-term]').count() == 354 and L('.term-area').count() == 18
    assert p.evaluate("""Object.entries(DATA.coursebook).every(([k,u])=>{
        const row=document.querySelector('[data-term="'+k+'"]');
        const sources=[...row.querySelectorAll('.term-sources a')];
        return row.querySelector('summary span').textContent===u.term.name &&
          row.querySelector('.term-unit').hash==='#learn/'+k &&
          u.term.readings.every(([name,url],i)=>sources[i].getAttribute('href')===url && sources[i].textContent.includes(name))
    })""")
    L('#term-search').fill('ｃｅ４０ｄ')
    L('[data-term=CE40D][open] .term-unit').click()
    L('[data-current-unit=CE40D]').wait_for()
    L('.unit-term a[href="#terms/CE40D"]').click()
    L('[data-term=CE40D][open]').wait_for()
    L('[data-dictionary] [href="#terms/syntax"]').click()
    L('#syntax-search').wait_for()
    assert L('[data-syntax-entry]').count() == 180 and L('.syntax-group').count() == 8
    L('#syntax-group').select_option('並行、同步與協程')
    L('#syntax-search').fill('ＳＴＤ：：ＴＨＲＥＡＤ')
    assert L('[data-syntax-entry]').count() == 1
    L('.syntax-origin').click()
    L('[data-current-unit=C15A]').wait_for()
    assert L('[data-cpp-line="12"].cue-line-on').is_visible()
    assert L('[data-syntax-key="std::thread"]').get_attribute('aria-pressed') == 'true'
    p.go_back()
    L('#syntax-group').wait_for()
    assert L('#syntax-group').input_value() == '並行、同步與協程'
    L('[data-clear-syntax]').click()
    L('#syntax-search').fill('std::weak_ptr')
    assert L('[data-syntax-entry] pre').count() == 0
    L('.syntax-origin').click()
    L('[data-current-unit=CE06C] .unit-answer[open]').wait_for()
    assert L('.solution-lines [data-cpp-line="15"].cue-line-on').is_visible()
    assert L('[data-answer-cues][open] .syntax-fragment').text_content()=='std::weak_ptr<int> cache = owner;'
    L('.syntax-home').click()
    L('[data-syntax-directory]').wait_for()
    assert L('#syntax-search').input_value() == 'CE06C'
    assert L('[data-syntax-entry="std::weak_ptr"] .syntax-origin').get_attribute('href')=='#learn/CE06C/syntax/std::weak_ptr'
    L('#syntax-search').fill('Ｃ１５Ａ ｓｔｄ：：ｔｈｒｅａｄ')
    assert L('[data-syntax-entry]').count()==1
    assert p.url.endswith('#terms/syntax/C15A/std::thread')
    L('[data-clear-syntax]').click()
    assert L('[data-syntax-entry]').count()==180
    route(p,'courses')
    L('.unit-plan-nav [href="#courses/native"]').click()
    L('[data-native-directory]').wait_for()
    sources = workshops()
    assert len(sources) == L('[data-workshop]').count() == 102
    assert L('.native-area').count() == 18 and L('.native-area[open]').count() == 1
    L('[data-native-expand]').click()
    assert L('.native-area[open]').count() == 18
    for name, w in sources.items():
        card = f'[data-workshop="{name}"]'
        assert L(card+' h3 a').get_attribute('href') == '#learn/'+w['entry']+'/native'
        assert w['tools'] == L(card+' p').inner_text()
        # Respect the browser's download rate limit during this 102-file sweep.
        p.wait_for_timeout(210)
        blob = download(p, card+' [data-get-native]', f'CodeTree-cpp-{name}.zip')
        assert blob == workshop_pack(name, w)
        with ZipFile(BytesIO(blob)) as z:
            assert z.testzip() is None and len(z.namelist()) == len(w['files'])+1
            for path, text in w['files'].items():
                assert z.read('native/'+name+'/'+path).decode('utf-8') == text
    L('[data-native-expand]').click()
    assert L('.native-area[open]').count() == 0
    L('#native-tools').select_option('fault')
    assert L('[data-workshop]').count() == 62
    assert L('.native-area[open]').count() == L('.native-area').count()
    L('[data-native-reset]').click()
    L('#native-region').select_option('compute')
    assert L('[data-workshop]').count() == 6
    L('#native-tools').select_option('硬體與模擬器')
    assert L('[data-workshop]').count() == 1
    L('#native-search').fill('Arduino')
    assert L('.unit-empty').is_visible()
    L('[data-native-reset]').click()
    L('#native-search').fill('Qt 6.8')
    assert L('[data-workshop]').count() == 1
    L('[data-workshop=list] h3 a').click()
    L('#native').wait_for()
    assert L('#native > details pre').first.text_content() == sources['list']['commands']
    assert download(p, '#native [data-get-native]') == workshop_pack('list', sources['list'])
    p.go_back()
    L('[data-workshop=list]').wait_for()
    assert L('#native-search').input_value() == 'Qt 6.8' and L('[data-workshop]').count() == 1
    for name, w in sources.items():
        route(p,'learn/'+w['entry']+'/native')
        assert L('#native').is_visible()
        assert L('#native [data-get-native]').get_attribute('data-get-native') == name
        assert L('#native details code').all_text_contents() == [w['commands'],*w['files'].values()]
        assert L('.native-debug').count() == int(bool(w.get('fault')))
        if f := w.get('fault'):
            assert L('.native-debug pre code').all_text_contents() == [f['before'], f['after']]
            assert L('.native-debug details p').text_content() == f['why']
    route(p,'learn/C01D/native/2')
    assert L('[data-reading-pick="1"]').get_attribute('aria-pressed')=='true'
    assert not L('.native-reading details p').is_visible()
    L('.native-reading summary').click()
    assert L('.native-reading details p').is_visible()
    L('[data-reading-wrap]').click()
    assert L('[data-reading-wrap]').get_attribute('aria-pressed')=='false'
    L('[data-reading-next]').click()
    assert p.url.endswith('#learn/C01D/native/3') and not L('[data-reading-next]').is_visible()
    assert not L('.native-reading details p').is_visible()
    p.reload()
    L('.native-reading').wait_for()
    assert L('[data-reading-pick="2"]').get_attribute('aria-pressed')=='true'
    assert L('[data-reading-wrap]').get_attribute('aria-pressed')=='true'
    L('[data-reading-pick="0"]').focus()
    p.keyboard.press('Enter')
    assert p.url.endswith('#learn/C01D/native/1')
    L('[data-reading-top]').click()
    assert p.url.endswith('#learn/C01D/native')
    assert L('#native [data-get-native]').evaluate('el=>el===document.activeElement')
    for i in range(1,19):
        route(p,f'learn/CR{i:02}/native')
        assert L('#native').is_visible()
    print('354 definitions, 102 project routes, full ZIP, 102 individual archives, 62 debug challenges, environment filters and native files verified.',flush=True)


def agenda(p):
    L = p.locator
    L('#plan-hours').wait_for()
    assert L('#plan-hours').input_value() == '10'
    assert L('[data-scheduled]').count() == 354
    assert L('.unit-week').count() == 40 and '381 小時' in L('#unit-agenda').inner_text()
    metadata = p.evaluate("""Object.fromEntries(Object.entries(DATA.coursebook).map(([k,u])=>[
        k, {area:u.area,order:u.order,prior:u.prior,minutes:u.minutes}
    ]))""")
    for pace in [3,5,6,10]:
        L('#plan-hours').select_option(str(pace))
        weeks = p.evaluate("""[...document.querySelectorAll('.unit-week')].map(el=>
            [...el.querySelectorAll('[data-scheduled]')].map(a=>a.dataset.scheduled))""")
        assert sum(weeks,[]) == list(metadata)
        assert all(0 < sum(metadata[k]['minutes'] for k in week) <= pace*60 for week in weeks)
    routes = p.evaluate("""Object.fromEntries(['all', ...Object.keys(DATA.coursebook), ...Trails.lands.map(d=>d.key)]
        .map(k=>[k,CoursePlan.route(k)]))""")
    assert len(routes) == 373 and routes['all'] == list(metadata)
    for key, seq in routes.items():
        if key == 'all':
            continue
        targets = [key] if key in metadata else [k for k,u in metadata.items() if u['area'] == key]
        assert seq == path_to(metadata, targets), key
        assert len(seq) == len(set(seq)) and seq[0] == 'C01A'
    route(p,'path/CE38D')
    assert L('[data-scheduled]').count() == len(routes['CE38D'])
    L('[data-pin-goal]').click()
    L('#plan-hours').select_option('5')
    doc = download(p,'[data-plan-export]').decode('utf-8-sig')
    assert '每週安排 5 小時' in doc
    assert doc.count('#learn/') == len(routes['CE38D'])
    L('.unit-week').last.locator('summary').click()
    L('[data-scheduled=CE38D]').click()
    L('[data-current-unit=CE38D]').wait_for()
    assert L('.unit-turn a').last.get_attribute('href') == '#path/CE38D'
    p.reload()
    L('.unit-prior').wait_for()
    assert p.evaluate("state.courseGoal==='CE38D' && state.courseHours===5 && state.hours===5")
    assert L('.unit-turn a').first.get_attribute('href') == '#learn/' + routes['CE38D'][-2]
    route(p,'map')
    assert L('.unit-continue').get_attribute('href') == '#learn/CE38D'
    route(p,'path/all')
    L('#plan-hours').select_option('10')
    p.evaluate("state.courses=Object.fromEntries(CoursePlan.route('basics').map(k=>[k,3])); save()")
    route(p,'map')
    L('.clear-land[data-land="0"]').wait_for()
    print('373 prerequisite paths, 4 weekly budgets, goal navigation, area badges and downloads verified.',flush=True)


WIDTHS = [320, 375, 390, 555, 610, 760, 800, 920, 1024, 1101, 1280, 1600]


def widths(p, sizes):
    L = p.locator
    paths = ['courses','courses/basics','courses/apps','courses/projects','courses/native','courses/native/compute',
             'path/all','path/CR14','terms/CE26D','map','map/region-basics/C01','week/1','progress',
             'learn/C01A','learn/C01C/predict','learn/CE15B/replay','learn/CE58D/task','learn/CE38D/native',
             'learn/CR01/native','learn/CR16/native','learn/CR18/task','learn/CR10','learn/CE55D',
             'terms/syntax','terms/syntax/std::condition_variable_any','learn/CE06C/syntax/std::weak_ptr',
             'learn/CE27C/syntax/std::condition_variable_any']
    for width in sizes:
        p.set_viewport_size({'width':width,'height':844})
        for path in paths:
            route(p, path)
            if path == 'learn/CR10':
                L('.syntax-panel').evaluate_all("els=>els.forEach(el=>el.open=true)")
            if path.endswith('/native') and path.startswith('learn/'):
                L('#native').evaluate("el=>el.querySelectorAll('details').forEach(d=>d.open=true)")
                if L('#native pre').count():
                    readable_input(p, '#native > details pre')
                    readable_input(p, '.native-reading pre [data-native-line]')
                    assert L('.native-reading pre').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
                    L('[data-reading-context]').evaluate('el=>el.click()')
                    L('[data-reading-wrap]').evaluate('el=>el.click()')
                    assert L('.native-reading .reading-mark').count()>0
            if path.endswith('/task'):
                L('.unit-scenarios summary').click()
                readable_input(p,'.unit-scenarios pre')
                L('.unit-extra summary').click()
                readable_input(p, '.unit-extra details pre')
                L('.unit-answer').evaluate("el=>el.open=true")
            if path.endswith('/replay'):
                readable_input(p, '.walk-case pre')
            if path.endswith('/predict'):
                readable_input(p, '.unit-prediction pre')
            excess = p.evaluate('document.documentElement.scrollWidth-innerWidth')
            assert excess <= 1, (width,path,excess,p.evaluate("""[...document.querySelectorAll('body *')]
              .filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,6).map(el=>[el.tagName,el.className])"""))



def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live', action='store_true')
    parser.add_argument('--browser', choices=['chromium', 'firefox', 'webkit'], default='chromium')
    parser.add_argument('--all', action='store_true')
    parser.add_argument('--area', type=int, nargs='+', choices=range(1,19))
    parser.add_argument('--only-code', action='store_true')
    parser.add_argument('--units', nargs='+')
    args = parser.parse_args()
    with sync_playwright() as pw, pages(args.live) as base:
        browser = getattr(pw, args.browser).launch()
        if not args.only_code:
            for test, link in [(lessons, 'map'), (catalog, 'courses'), (agenda, 'path/all')]:
                p, errors = open_page(browser, base, link)
                test(p)
                assert not errors, errors
                p.context.close()
            # WebKit can throttle bursts of history changes. Isolate viewport groups.
            for i in range(0, len(WIDTHS), 3):
                p, errors = open_page(browser, base, 'courses')
                widths(p, WIDTHS[i:i+3])
                assert not errors, errors
                p.context.close()
            print('C++ courses, editor, native files and project cards fit at 12 widths.',flush=True)
        if args.all or args.area or args.units:
            p, errors = open_page(browser, base, 'learn/C01A/run')
            execute_all(p, errors, False, args.area, cpp=True, keys=args.units)
        browser.close()


if __name__ == '__main__':
    main()
