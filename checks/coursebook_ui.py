"""Acceptance checks for the Python coursebook, including actual CPython WASM runs."""
import argparse
import json
from playwright.sync_api import sync_playwright
from runner_check import ROOT, pages, fresh, start, replace


def open_book(browser, base, fragment, local):
    p, errors, _ = fresh(browser, base)
    if local:
        p.route("**/python.html", lambda r: r.fulfill(path=ROOT/"python.html",content_type="text/html; charset=utf-8"))
    p.goto(base + "python.html" + fragment)
    return p, errors


def check(p, errors, local):
    L = p.locator
    L(".region-shell .unit-enter").click()
    L(".unit-isle").first.wait_for()
    assert L(".unit-isle").count() == 18
    if not local:
        assert p.evaluate("Object.keys(DATA.coursebook).length") == 270
    L(".unit-isle").first.click()
    L('[data-unit="P01A"]').wait_for()
    assert L(".unit-tile").count() == 19
    L("#unit-level").select_option("2")
    assert L(".unit-tile").count() == 6
    L("#unit-search").fill("閉包")
    assert L(".unit-tile").count() == 1
    L("[data-clear-courses]").click()
    L('[data-unit="P01A"]').click()
    L(".cm-content").wait_for()
    assert p.evaluate("state.courseLast==='P01A' && !state.courses.P01A")
    old = p.evaluate("({masks:state.masks,study:state.study,answers:state.answers,ex:state.ex})")
    assert p.evaluate("valid({...state, courses:undefined, courseLast:undefined})")
    for text in ('{"P01A":4}','{"PE00A":3}','[1]', '{"__proto__":2}','{"PR01":true}'):
        assert not p.evaluate("raw=>valid({...state,courses:JSON.parse(raw)})", text)
    correct = p.evaluate("DATA.coursebook.P01A.quiz.correct")
    L(f'[data-choice-unit="{(correct+1)%3}"]').click()
    assert "再想想" in L("#unit-feedback").inner_text() and not p.evaluate("!!state.courses.P01A")
    L(f'[data-choice-unit="{correct}"]').press("Enter")
    assert p.evaluate("state.courses.P01A") == 1
    L('.unit-actions [data-pick-mode="run"]').click()
    assert start(p, "all") == "ok", (errors, L("#program-stderr").text_content())
    assert p.evaluate("state.courses.P01A") == 1
    L('#program-stdin').fill('11')
    assert start(p) == "ok"
    assert L("#program-stdout").text_content().strip() == '1320'
    replace(p, "print(int(input()) * 10)")
    assert start(p) == "ok" and L("#program-stdout").text_content().strip() == "110"
    L('[data-mode-unit=task]').click()
    assert "TODO" in L('.cm-content').inner_text()
    L('#program-stdin').fill("13")
    L('.unit-extra summary').click()
    assert L('.unit-extra details pre').text_content() == '004'
    assert start(p, 'extra') == 'notice' and L('#program-stdin').input_value() == '13'
    assert L('#program-stdout').text_content().strip() == '480'
    assert '加測輸出不同' in L('.run-status').inner_text()
    L('.reference-out summary').click()
    assert '500' in L('.unit-extra-why').inner_text()
    readable_input(p, '.unit-extra-input pre')
    readable_input(p, '.unit-extra-why')
    assert start(p, "all") == "notice" and p.evaluate("state.courses.P01A") == 1
    assert not L('.unit-extra-input').is_visible() and not L('.unit-extra-why').is_visible()
    replace(p, 'print(1/0)')
    assert start(p) == "error" and 'ZeroDivisionError' in L('#program-stderr').text_content()
    assert p.evaluate("state.courses.P01A") == 1
    replace(p, 'print(125*int(input()))')
    assert start(p, 'extra') == "ok" and p.evaluate("state.courses.P01A") == 1
    assert '加測通過' in L('.run-status').inner_text()
    assert L('.unit-extra-input pre').inner_text().strip()=='004'
    assert L('#program-stdout').text_content().strip() == '500'
    assert L('#program-stdin').input_value() == '13'
    assert start(p) == "ok" and p.evaluate("state.courses.P01A") == 1
    assert L('#program-stdout').text_content().strip() == '1625'
    assert start(p, "all") == "ok" and p.evaluate("state.courses.P01A") == 3
    p.reload()
    L(".cm-content").wait_for()
    assert '125*int' in L(".cm-content").inner_text() and p.url.endswith('/P01A/task')
    assert p.evaluate("state.courses.P01A") == 3
    L('[data-mode-unit=run]').click()
    assert '* 10' in L(".cm-content").inner_text() and L("#program-stdin").input_value() == '11'
    L(".unit-turn a").last.click()
    L('[data-current-unit=P05A]').wait_for()
    assert p.evaluate("({masks:state.masks,study:state.study,answers:state.answers,ex:state.ex})") == old
    L('.unit-breadcrumb a[href="#courses"]').click()
    assert L('.unit-resume').get_attribute('href') == '#learn/P05A'
    L("#nav [href='#progress']").click()
    with p.expect_download() as item:
        L("[data-action=export]").click()
    saved = json.loads(item.value.path().read_text(encoding="utf-8-sig"))
    assert saved["courses"] == {"P01A":3} and saved["courseLast"] == "P05A"
    assert "125*int" not in str(saved)
    with p.expect_download() as item:
        L("[data-action=markdown]").click()
    md = item.value.path().read_text(encoding="utf-8-sig")
    assert "[x] [[P01A 變數與物件 · 入門" in md
    p.evaluate("state.courses={P01B:1};save()")
    saved["courses"]["P01B"] = 2
    L('#file').set_input_files({"name":"old.json","mimeType":"application/json","buffer":json.dumps(saved).encode()})
    p.wait_for_function("state.courses.P01A===3 && state.courses.P01B===3")
    L('#nav [href="#map"]').click()
    L('[data-land="0"]').click()
    L('#trail-reader .unit-rungs').wait_for()
    # P01A was just solved. P01B combines a local quiz with an imported correct exercise.
    assert '全區分級 2 / 19' in L('.trail-title small').inner_text(), L('.trail-title small').inner_text()
    assert '案例 0 / 6' in L('.trail-title small').inner_text()
    assert L('#trail-reader .unit-rungs .unit-suggested').get_attribute('href')=='#learn/P01C'
    L('#trail-reader .unit-rungs a[href="#learn/P01C"]').click()
    L('[data-current-unit=P01C]').wait_for()
    L(".unit-more summary").click()
    L('.unit-read [href="#week/1"]').click()
    L('[data-lesson=P01] .unit-rungs [href="#learn/P01A"]').click()
    L('[data-current-unit=P01A]').wait_for()
    assert not errors, errors
    print("Map, progression, quiz, real example and challenge runs, exception, drafts, backup, merge and legacy links passed.",flush=True)
    p.context.close()

def terms(p, errors, local):
    L = p.locator
    L('.unit-plan-nav [href="#terms"]').click()
    L('#term-search').wait_for()
    assert L('.term-area').count() == 18 and L('[data-term]').count() == 270
    assert p.evaluate("""Object.entries(DATA.coursebook).every(([k,u])=>{
        const row=document.querySelector('[data-term="'+k+'"]');
        const sources=[...row.querySelectorAll('.term-sources a')];
        return row.querySelector('summary span').textContent===u.term.name&&row.querySelector('p').textContent.length>30
          &&row.querySelector('.term-unit').hash==='#learn/'+k
          &&u.term.readings.every(([name,url],i)=>sources[i].getAttribute('href')===url&&sources[i].textContent.includes(name));
    })""")
    L('#term-region').select_option('basics')
    assert L('[data-term]').count() == 19
    L('#term-search').fill('閉包')
    assert L('[data-term="P02C"] .term-unit').is_visible()
    L('[data-term="P02C"] .term-unit').click()
    L('[data-current-unit=P02C]').wait_for()
    assert '閉包' in L('.unit-term h3').inner_text()
    p.go_back()
    L('#term-search').wait_for()
    assert L('#term-search').input_value() == '閉包' and L('#term-region').input_value() == 'basics'
    L('#term-search').fill('PE34C')
    assert L(".unit-empty").is_visible()
    L('[data-reset-terms]').click()
    L('#term-search').fill('ｐｅ３４ｃ')
    assert L('[data-term]').count() == 1 and '因果遮罩' in L('[data-term] summary').inner_text()
    p.reload()
    L('[data-term="PE34C"][open]').wait_for()
    L('#term-search').fill('causal mask')
    assert L('[data-term="PE34C"][open]').count() == 1
    L('.unit-breadcrumb [href="#courses"]').click()
    L('#unit-search').fill('causal mask')
    assert L('[data-unit="PE34C"]').is_visible()
    L('[data-unit="PE34C"]').click()
    L('[data-current-unit=PE34C]').wait_for()
    L('#nav [href="#map"]').click()
    L('[data-land="13"][aria-current]').wait_for()
    assert not errors, errors
    print('270 definitions, links, regional filter, back, deep link, alias search and full-width ID passed.',flush=True)
    p.context.close()


def plan_and_walks(p, errors, local):
    L = p.locator
    L(".unit-continue").click()
    L('[data-current-unit="P01A"]').wait_for()
    L("[data-predict]").click()
    assert "先試著" in L("#unit-verdict").text_content()
    L("#unit-guess").fill("144")
    L("[data-predict]").click()
    assert L("#unit-verdict").get_attribute("data-match") == "false"
    L("#unit-guess").fill("1440")
    L("[data-predict]").click()
    assert L("#unit-verdict").get_attribute("data-match") == "true"
    assert L("#unit-predict details[open] li").count() == 3
    L("[data-predict-walk]").click()
    assert L("#replay [data-walk-input]").input_value() == "2"
    L("[data-walk-input]").select_option("0")
    L("[data-walk-next]").click()
    assert "raw" in L(".walk-values").text_content()
    L("[data-walk-print]").click()
    assert L(".walk-terminal pre").text_content() == "360"
    L("[data-walk-input]").select_option("2")
    L("[data-walk-print]").click()
    assert L(".walk-terminal pre").text_content() == "1440"
    assert not p.evaluate("!!state.courses.P01A")
    L(".unit-breadcrumb [href='#courses']").click()
    with p.expect_download() as zipfile:
        L("[data-get-coursebook]").click()
    zipname = "CodeTree-python-coursebook.zip"
    assert zipfile.value.suggested_filename == zipname
    assert zipfile.value.path().read_bytes() == (ROOT/("" if local else "docs")/"practice"/zipname).read_bytes()
    L(".unit-isle[href='#courses/web']").click()
    L('.unit-plan-nav [href="#path/PR06"]').click()
    L("[data-plan=PR06]").wait_for()
    bad = p.evaluate("""()=>{
      const problems=[],u=DATA.coursebook;
      for(const id of [...Object.keys(u),...Trails.lands.map(e=>e.key),'all']){
        const path=CoursePlan.route(id), required=new Set();
        if (Object.hasOwn(u,id))required.add(id);
        else for(const k in u)if(id==='all'||u[k].area===id)required.add(k);
        for(const k of required)for(const prior of u[k].prior)required.add(prior);
        const seen=new Set();
        for(const k of path){
          if(seen.has(k)||!required.has(k)||!u[k].prior.every(t=>seen.has(t)))problems.push([id,k]);
          seen.add(k)
        }
        if(path.length!==required.size||path[0]!=='P01A')problems.push([id,path.length]);
      }
      return problems
    }""")
    assert not bad, bad
    assert not p.evaluate("""[null,true,'',404,'__proto__','bogus'].some(x=>valid({...state,courseGoal:x}))||
      [0,7,'5',-1,'10',12].some(x=>valid({...state,courseHours:x}))""")
    keys = L("[data-scheduled]").evaluate_all("xs=>xs.map(x=>x.dataset.scheduled)")
    assert len(keys) == 16 and keys[-2:]==["PE12C","PR06"] and keys[0] == "P01A", keys
    assert L("#plan-hours").input_value() == "10"
    assert L(".unit-week").count() == 2 and '12 小時' in L("#unit-agenda .unit-count").inner_text()
    old = p.evaluate("state.hours")
    for hours in (3,6,5):
        L("#plan-hours").select_option(str(hours))
        minutes = p.evaluate("""Array.from(document.querySelectorAll('.unit-week'),w=>
          [...w.querySelectorAll('[data-scheduled]')].reduce((n,x)=>n+DATA.coursebook[x.dataset.scheduled].minutes,0))""")
        assert sum(minutes)==720 and max(minutes)<=hours*60, minutes
    assert p.evaluate("state.hours") == old
    L("[data-pin-goal]").click()
    p.reload()
    L("[data-pin-goal][aria-pressed=true]").wait_for()
    assert L("#plan-hours").input_value() == "5" and p.evaluate("state.courseGoal") == "PR06"
    with p.expect_download() as weekly:
        L("[data-plan-export]").click()
    plan = weekly.value.path().read_text(encoding="utf-8-sig")
    assert plan.count("python.html#learn/") == 16 and "python.html#path/PR06" in plan
    assert plan.count('## 第 ') == L(".unit-week").count()
    p.evaluate("state.courses.P01A=3;save()")
    p.reload()
    L("[data-scheduled]").first.wait_for()
    assert L("[data-scheduled]").count() == 15
    L("#plan-pending").uncheck()
    assert L("[data-scheduled]").count()==16
    L(".unit-resume").click()
    L("[data-current-unit=P05A]").wait_for()
    assert "目標第 2 / 16" in L(".unit-hero .unit-kicker").inner_text()
    L(".unit-breadcrumb a[href='#courses']").click()
    assert L(".unit-resume").get_attribute("href")=="#learn/P05A"
    L(".unit-plan-nav [href='#path/PR06']").click()
    L(".unit-week").last.locator("summary").click()
    L("[data-scheduled=PR06]").click()
    L("[data-current-unit=PR06]").wait_for()
    assert L(".unit-milestones li").count()==3
    assert L(".unit-turn a").last.get_attribute("href")=="#path/PR06"
    L(".unit-turn a").first.click()
    L("[data-current-unit=PE12C]").wait_for()
    L(".unit-more summary").click()
    assert L('.unit-read a[href="#elective/api/project"]').is_visible()
    L('.unit-breadcrumb a[href="#courses"]').click()
    L("#unit-open").check()
    assert L(".unit-tile").count() == 269 and not L("[data-unit=P01A]").count()
    L("#unit-region").select_option("web")
    L("#unit-level").select_option("3")
    L("[data-unit=PR06]").click()
    L("[data-current-unit=PR06]").wait_for()
    p.go_back()
    L("[data-unit=PR06]").wait_for()
    assert L(".unit-tile").count() == 1 and L("#unit-open").is_checked()
    L("#nav a[href='#map']").click()
    L(".unit-continue").wait_for()
    assert L(".unit-continue").get_attribute("href")=="#learn/PR06"
    assert "1 / 19" in L("[data-land='0'] .land-sub").inner_text()
    p.evaluate("state.courses=Object.fromEntries(CoursePlan.route('basics').map(id=>[id,3]));save()")
    p.reload()
    L(".clear-land[data-land='0']").wait_for()
    assert not errors, errors
    print("All 289 study targets, pace limits, pins, mixed paths, weekly export, practice ZIP, replays, filters and progress verified.", flush=True)
    p.context.close()


def walk_cases(p, key):
    result = p.evaluate("""key=>{
      const replay=document.querySelector('#replay'),q=s=>replay.querySelector(s),u=DATA.coursebook[key];
      const select=q('[data-walk-input]'),slider=q('input[type=range]');
      replay.open=true;
      const predict=document.querySelector('.unit-predict'),w=u.worked;
      const guess=predict.querySelector('#unit-guess');
      if(predict.querySelector('.unit-prediction pre').textContent!==u.inputs[w.index])return ['bad prompt'];
      guess.value=u.sample[w.index];
      guess.dispatchEvent(new Event('input'));
      predict.querySelector('[data-predict]').click();
      if(predict.querySelector('#unit-verdict').dataset.match!=='true')return ['bad verdict'];
      if(predict.querySelector('details pre').textContent!==guess.value)return ['wrong answer'];
      if(predict.querySelectorAll('details[open] li').length!==3)return ['missing reasoning'];
      predict.querySelector('details').open=false;
      predict.querySelector('[data-predict-walk]').click();
      if(select.value!==String(w.index)||slider.value!=='0')return ['wrong replay selection'];
      const results=u.sample.map((value,i)=>{
        select.value=String(i);select.dispatchEvent(new Event('change'));
        slider.value=slider.max;slider.dispatchEvent(new Event('input'));
        const text=q('.walk-terminal pre').textContent;
        return value===text&&q('.walk-case pre').textContent===u.inputs[i]&&q('[data-walk-print]').disabled&&q('[data-walk-next]').disabled
          &&q('.walk-line').textContent==='執行結束' ? null : {key,i,text,value}
      });
      replay.open=false;return results.filter(Boolean)
    }""",key)
    assert not result,result


def exercise_project(p, key, original):
    L = p.locator
    assert '7 / 7' in L('.run-status').inner_text()
    assert L('[data-result-case][data-same=true]').count() == 7
    assert L('#program-stdin').input_value() == original
    assert p.evaluate("""key=>{
        const u=DATA.coursebook[key], els=[...document.querySelectorAll('[data-result-case]')];
        const samples=u.inputs.map((stdin,i)=>({title:'課堂測資 '+(i+1),stdin,stdout:u.answers[i],why:u.why}));
        return [...samples,{title:'加測',...u.extra},...u.scenarios].every((row,i)=>{
            els[i].click();
            const why=document.querySelector('.unit-extra-why');
            return els[i].getAttribute('aria-pressed')==='true'
              && document.querySelector('.suite-input pre').textContent===row.stdin
              && document.querySelector('.suite-input b').textContent.includes(row.title)
              && document.querySelector('.reference-out pre').textContent===row.stdout
              && document.querySelector('#program-stdout').textContent.trimEnd()===row.stdout
              && !why.hidden && why.textContent===row.why.split(String.fromCharCode(96)).join('');
        });
    }""", key), key


def execute_all(p, errors, local, only, *, cpp=False, keys=None):
    L = p.locator
    L('.cm-content').wait_for()
    by_region = p.evaluate("""Trails.lands.map((d,i)=>[...d.codes.flatMap(c=>[...(bluePark?'ABCD':'ABC')].map(s=>c+s)),
      (bluePark?'CR':'PR')+two(i+1)].filter(id=>Object.hasOwn(DATA.coursebook,id)))""")
    if not local:
        assert len(set(sum(by_region, []))) == (354 if cpp else 270)
    if keys:
        assert set(keys) <= set(sum(by_region, []))
        by_region = [[k for k in group if k in keys] for group in by_region]
    completed = 0
    problems = []
    for number, ids in enumerate(by_region, 1):
        if (only and number not in only) or not ids:
            continue
        for key in ids:
            if cpp:
                print('C++',key,flush=True)
            p.evaluate("key=>location.hash=('#learn/'+key+'/run')", key)
            p.wait_for_selector(f'[data-current-unit="{key}"] .cm-content')
            assert L('[data-current-unit] .unit-step').count() >= 2, key
            assert L('.unit-read a[href^=https]').count() >= 2
            assert p.evaluate('id=>document.querySelector(".unit-term h3").textContent===DATA.coursebook[id].term.name',key)
            walk_cases(p, key)
            for is_task in (False, True):
                if is_task:
                    L('[data-mode-unit=task]').click()
                    p.wait_for_selector('.unit-answer')
                    assert ('// TODO' if cpp else '# TODO') in p.evaluate("id=>DATA.coursebook[id].stub", key)
                    solution = p.evaluate("id=>DATA.coursebook[id].solution", key)
                    L('.cm-content').focus()
                    p.keyboard.press('Control+a')
                    p.keyboard.insert_text(solution)
                    p.wait_for_function("""([id,code])=>JSON.parse(localStorage.getItem(
                          'codetree.editor.v1.'+id+'-task'))?.source.trimEnd()===code.trimEnd()""", arg=[key,solution])
                result = start(p, 'all')
                passed = (result == "ok" and '3 / 3' in L('.run-status').inner_text()
                          and L('[data-result-case][data-same=true]').count() == 3)
                if not passed:
                    problem = (key,is_task,L('.run-status').inner_text(),L('#program-stdout').text_content()[:300],
                               L('#program-stderr').text_content()[:800],L('.result-area').inner_text()[:400])
                    print(problem, flush=True)
                    problems.append(problem)
                    continue
                assert p.evaluate("key=>state.courses[key]||0",key) == (2 if is_task else 0), key
                completed += 3
                if is_task:
                    custom = L('#program-stdin').input_value()
                    result = start(p, 'extra')
                    if result != 'ok':
                        item = (key,'extra',L('.run-status').inner_text(),L('#program-stdout').text_content()[:300],
                                L('#program-stderr').text_content()[:400])
                        print(item, flush=True)
                        problems.append(item)
                        continue
                    assert L('#program-stdin').input_value() == custom, key
                    assert p.evaluate("""id=>{
                      const entry=DATA.coursebook[id].extra;
                      return document.querySelector('.unit-extra-input pre').textContent===entry.stdin
                        &&document.querySelector('.reference-out pre').textContent===entry.stdout
                        &&document.querySelector('.unit-extra-why').textContent===entry.why.split(String.fromCharCode(96)).join('')
                    }""",key), key
                    completed += 1
                    project = cpp and (key.endswith('D') or key.startswith('CR'))
                    assert L('[data-lab=suite]').count() == int(project)
                    if project:
                        result = start(p, 'suite')
                        if result != 'ok':
                            item = (key,'suite',L('.run-status').inner_text(),L('.result-area').inner_text()[:480])
                            print(item, flush=True)
                            problems.append(item)
                            continue
                        exercise_project(p, key, custom)
                        assert p.evaluate("key=>state.courses[key]===2&&!state.builds?.[key]",key)
                        completed += 7
            correct = p.evaluate("key=>DATA.coursebook[key].quiz.correct", key)
            L(f'[data-choice-unit="{correct}"]').click()
            if not any(item[0] == key for item in problems):
                assert p.evaluate("key=>state.courses[key]",key) == 3
        print(f"Area {number:02}: {len(ids)} units, {completed} cumulative matches, {len(problems)} bad batches",flush=True)
    assert not errors and not problems, (errors,problems)
    assert p.evaluate("!state.masks.some(Boolean) && !Object.keys(state.study).length")
    if not keys and not only and not local:
        count = 354 if cpp else 270
        assert completed == 7 * (count + (102 if cpp else 0))
        assert p.evaluate("Object.values(state.courses).filter(v=>v===3).length") == count
    p.context.close()


def readable_input(p, selector):
    # A global pre style can silently put dark code on a dark surface.
    ratio = p.locator(selector).first.evaluate("""el=>{
      function rgb(css){
        const ctx=document.createElement('canvas').getContext('2d');
        ctx.fillStyle=css;
        ctx.fillRect(0,0,1,1);
        return [...ctx.getImageData(0,0,1,1).data]
      }
      const lin=x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);
      const y=([r,g,b])=>.2126*lin(r/255)+.7152*lin(g/255)+.0722*lin(b/255);
      const fg=y(rgb(getComputedStyle(el).color));
      let bg=[255,255,255,255];
      for(let n=el;n;n=n.parentElement){
        const c=rgb(getComputedStyle(n).backgroundColor);
        if(c[3]===255){bg=c;break}
      }
      const base=y(bg);
      return (Math.max(fg,base)+.05)/(Math.min(fg,base)+.05)
    }""")
    assert ratio >= 4.5, (selector, ratio)


def dimensions(p, errors, local):
    L = p.locator
    pages_to_check = ["#terms","#terms/basics","#terms/PE34C","#courses","#courses/basics","#learn/P01A","#learn/P01A/task","#learn/PR01",
                      "#map/region-basics/P01","#week/1","#progress","#path/all","#path/PR06","#map",
                      "#learn/PE18C/task","#learn/PE34C","#courses/web","#learn/PE50A/predict","#learn/PE60A/replay"]
    if not local:
        pages_to_check.extend(["#courses/engineering","#learn/PE54C","#learn/PR18/task"])
    for width in [320,375,555,610,766,800,920,1024,1280,1600]:
        p.set_viewport_size({"width":width,"height":820})
        for url in pages_to_check:
            p.evaluate("""h=>new Promise(resolve=>{
                if(location.hash===h)return resolve();
                window.addEventListener("hashchange",()=>requestAnimationFrame(()=>resolve()),{once:true});
                location.hash=h;
            })""",url)
            if url.endswith('/task'):
                L('.unit-extra summary').click()
                readable_input(p, '.unit-extra details pre')
            if url.endswith('/replay'):
                readable_input(p, '.walk-case pre')
            if url.endswith("/predict"):
                readable_input(p, '.unit-prediction pre')
                L("[data-predict]").click()
                L(".unit-predict summary").click()
                assert L("#unit-predict details").evaluate("e=>e.open")
            diff = p.evaluate("document.documentElement.scrollWidth-innerWidth")
            assert diff <= 1, (width,url,diff,p.evaluate("""[...document.querySelectorAll('body *')]
              .filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,6).map(el=>[el.tagName,el.className])"""))
            assert not errors, errors
    print("Passed width checks at 10 sizes.",flush=True)
    p.context.close()


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    mode = cli.add_mutually_exclusive_group()
    mode.add_argument("--preview", action='store_true',help="Serve a local build on the test engine server.")
    mode.add_argument("--live", action='store_true')
    cli.add_argument("--browser", choices=["chromium","firefox","webkit"], default="chromium")
    cli.add_argument("--all", action='store_true')
    cli.add_argument("--area", type=int, choices=range(1,19), nargs="+")
    cli.add_argument("--only-code", action='store_true')
    args = cli.parse_args()
    with sync_playwright() as pw, pages(args.live) as base:
        browser = getattr(pw,args.browser).launch()
        if not args.only_code:
            check(*open_book(browser,base,"#map",args.preview),args.preview)
            terms(*open_book(browser,base,"#courses",args.preview),args.preview)
            plan_and_walks(*open_book(browser,base,"#map",args.preview),args.preview)
            dimensions(*open_book(browser,base,"#courses",args.preview),args.preview)
        if args.all or args.area:
            execute_all(*open_book(browser,base,"#learn/P01A/run",args.preview),args.preview,args.area)
        browser.close()
