"""Use the published site with empty, disposable browser profiles and no external services."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
from time import monotonic

from playwright.sync_api import sync_playwright
from runner_check import pages, fresh, start, replace

ROOT=Path(__file__).resolve().parents[1]


def at(p,base,route,selector=None):
    p.goto(base+'math.html#'+route,wait_until='load')
    view=route.split('/')[0]
    p.locator('main[data-view="'+view+'"]').wait_for()
    if selector:p.locator(selector).first.wait_for()


def get(p,selector):
    with p.expect_download(timeout=30000) as seen:
        p.locator(selector).first.click()
    f=seen.value
    assert not f.failure()
    return f.suggested_filename, f.path().read_bytes()


def finish(p,errors):
    p.context.close()
    assert not errors, errors[:4]


def sweep(b,base):
    """Render every lesson and exercise, change all parameters and check the displayed results."""
    p,errors,_=fresh(b,base)
    at(p,base,'map')
    p.on("console",lambda m: errors.append(m.text[:220]) if m.type=='error' else None)
    assert p.evaluate('keys.length===208&&courseKeys.length===944&&["git","sql","web","cpu","os","net","algo","ml"].every(t=>courseKeys.filter(k=>C[k].track===t).length===40)')
    for width in (344,1366):
        p.set_viewport_size(dict(width=width,height=880))
        report=[]
        for a in range(16):
            since=monotonic()
            part=p.evaluate(r"""a=>{
              const z=regions[a], errors=[], figs=[];
              const jump=path=>{history.replaceState(null,'','#'+path);route()};
              const check=(ok,s)=>{if(!ok)errors.push([location.hash,s])};
              const bounds=()=>check(document.documentElement.scrollWidth<=innerWidth+1,'width '+document.documentElement.scrollWidth);
              jump('area/'+z.id);
              bounds();
              check(all('.forks>section').length===3&&all('.forks .m-row').length===12,'directions');
              check($('.capstone a').dataset.row===z.ids.at(-1),'capstone');
              check(all('.ref').length>=3,'readings');
              for(const id of z.ids){
                jump('learn/'+id);
                const u=U[id], knobs=all('[data-knob]');
                check($('#credits')?.dataset.unit===id&&!!$('.cm-content'),'mount');
                check(all('.guide-inline .guide-snippet').length===(u.group?1:3),'guides');
                check(all('.ask').length===2&&all('[data-answer]').length===6,'questions');
                check(all('.eq:not([hidden])').length===1,'initial proof');
                $('#next-step').click();
                check(all('.eq:not([hidden])').length===1&&+$('.eq:not([hidden])').dataset.page===1 &&
                  $('.eq:not([hidden]) h3').textContent.endsWith(u.steps[1].title),'step');
                $('#show-steps').click();
                check(all('.eq:not([hidden])').length===u.steps.length,'proof');
                check(!$('.katex-error')&&all('.eq .calc .tex-scroll annotation').length===u.steps.flatMap(s=>s.lines).length,'LaTeX');
                check(all('.eq .proof-example svg').length>=u.steps.length,'illustrations');
                check(all('[data-item]').length===u.milestones.length,'milestones');
                check(knobs.length===u.params.length,'params');
                check(all('#live-steps li').length>=2&&$('#live-result').textContent===$('#reading').textContent,'live work');
                check(!/undefined|NaN|Infinity/.test($('#lab').innerHTML),'chart');
                if($('#special svg'))figs.push(id);
                for(const [i,k] of knobs.entries()){
                  $('#axis').value=i;$('#axis').dispatchEvent(new Event('change'));
                  for(const v of [k.min,k.max]){
                    k.value=v;k.dispatchEvent(new Event('input'));
                    check($('#v'+i).textContent===v,'bound '+i);
                    check($('#live-result').textContent===$('#reading').textContent,'live result');
                    check(!/undefined|NaN|Infinity/.test($('#lab').innerHTML),'redraw '+v);
                  }
                }
                for(let j=0;j<4;j++){
                  knobs.forEach((k,i)=>{k.value=coords(u.inputs[j])[i];k.dispatchEvent(new Event('input'))});
                  check($('#reading').textContent===fmt(+u.answers[j])||
                      sameNumber($('#reading').textContent.replace('−','-'),u.answers[j]),'readout '+j);
                  $('#use-point').click();
                  check($('#program-stdin').value.trim()===u.inputs[j],'stdin '+j)
                }
                $('#see-both').click();
                check(all('#side-by-side pre').every((p,i)=>p.textContent===u.code[languages[i]]),'references');
                bounds();
                $('#lab-reset').click();
                check(!state.badges[id],'no scores from browsing');
              }
              return [errors,figs];
            }""",a)
            assert not part[0],(width,part[0][:8])
            assert not errors, errors[:5]
            report.extend(part[1])
            if b.browser_type.name=='webkit':
                # WebKit enforces at most 100 history changes per 10 s per document.
                p.wait_for_timeout(max(1,3150-1000*(monotonic()-since)))
        assert len(set(report))==len(report)==208,report
        print(f'PASS {width}px, all 208 lessons, derivations, endpoints, 832 inputs, {len(report)} custom figures')
    finish(p,errors)


def landing(b,base):
    p,errors,_=fresh(b,base)
    p.goto(base)
    p.locator('.math-park .hit').click()
    p.locator('#ct-trip').wait_for()
    assert p.locator('.ct-stop').count()==16
    assert p.locator('.ct-picker optgroup').count()==4
    for width in (320,390,768,1060,1440):
        p.set_viewport_size(dict(width=width,height=868))
        for i in range(16):
            p.locator('.ct-stop').nth(i).click()
            a=str(i+1).zfill(2)
            assert p.url.endswith('#map/'+a)
            assert p.locator('#ct-links a').get_attribute('href')=='#area/'+a
            assert p.locator('#ct-plan').get_attribute('href')=='#plan/area-'+a
            assert p.locator('.ct-stop[aria-pressed=true]').count()==1
            result=p.evaluate("""i=>{
                const ids=MATH.pairs[regions[i].id];
                const pair=all('#ct-pair div').every((div,j)=>div.querySelector('a').hash==='#learn/'+ids[j]+'/task'&&
                  [...div.querySelectorAll('code')].every((code,n)=>code.textContent===C[ids[j]].example[n]));
                const seen=all('#ct-control button').map(b=>{b.click();return $('#ct-feedback').textContent});
                const labels=all('.ct-label').map(e=>e.getBoundingClientRect());
                const fits=labels.every((r,j)=>r.left>=0&&r.right<=innerWidth+1&&labels.slice(j+1).every(s=>
                  r.right<=s.left||r.left>=s.right||r.top>=s.bottom||r.bottom<=s.top));
                return [pair,seen.every(s=>s.length>4) && seen.length>=2 && new Set(seen).size>=2,document.documentElement.scrollWidth<=innerWidth+1,fits]
            }""",i)
            assert all(result),(width,a,result)
    p.locator('.ct-picker select').select_option('2')
    p.locator('#ct-control button').nth(1).click()
    assert '2/3' in p.locator('#ct-risk').inner_text()
    p.locator('#ct-schedule-rule').select_option('step')
    assert '1/2' in p.locator('#ct-risk').inner_text()
    p.locator('#ct-links a').click()
    p.locator('#area-list').select_option('14')
    p.locator('[data-row=M40B]').first.click()
    p.locator('#credits[data-unit=M40B]').wait_for()
    p.locator('.skip').focus()
    p.keyboard.press('Enter')
    assert p.evaluate('document.activeElement===main&&main.dataset.view==="learn"')
    p.locator('#star').click()
    at(p,base,'catalog')
    p.locator('#stage').select_option('stars')
    assert p.locator('#results .m-row').count()==1
    p.locator('#reset').click()
    p.locator('#grade').select_option('projects')
    assert p.locator('#results .m-row').count()==64
    p.locator('#zone').select_option('14')
    assert p.locator('#results .m-row').count()==4
    p.locator('#reset').click()
    p.locator('#query').fill('M40B')
    assert p.locator('#results [data-row=M40B]').count()==1
    finish(p,errors)
    print('PASS 16 attractions, regional trials at 5 sizes, 32 cross-island exercises, catalog, skip link')
def labs(b,base):
    p,errors,_=fresh(b,base)
    at(p,base,'learn/M40B/lab','#reading')
    L=p.locator
    assert L('#reading').inner_text()=='3'
    canvas=L('.drag-canvas')
    canvas.focus()
    p.keyboard.press('ArrowLeft')
    assert L('#v0').inner_text()=='4' and L('#reading').inner_text()=='2.4'
    L('#keep').click()
    svg=canvas.locator('svg')
    svg.scroll_into_view_if_needed()
    xy=svg.bounding_box()
    def screen(x,y):
        return xy['x']+xy['width']*(196+x*10)/392,xy['y']+xy['width']*(134-y*10)/392
    p.mouse.move(*screen(4,0))
    p.mouse.down()
    p.mouse.move(*screen(-4,3),steps=5)
    p.mouse.up()
    assert L('#reading').inner_text()=='0' and '−2.4' in L('#difference').inner_text()
    L('#confirm-point').click()
    assert '達成' in L('#feedback').inner_text()
    L('#axis').select_option("0")
    L('.table-values summary').click()
    assert L('#values tr.here').inner_text().split()==['-4','3','0']
    name,csv=get(p,'#csv')
    lines=csv.decode('utf8').splitlines()
    assert name=='M40B-x.csv' and len(lines)==22 and lines[0]=='x,y,result'
    assert all(abs((3*x+4*y)/5-v)<1e-11 and y==3 for x,y,v in (map(float,row.split(',')) for row in lines[1:]))
    name,report=get(p,'#sheet-md')
    body=report.decode()
    assert name=='M40B-lab.md' and all(v in body for v in ['4 0','-4 3','內積','−2.4','M40B/lab'])
    L('.typed-input summary').click()
    L('#trial-input').fill('11 0')
    L('#trial-input').press('Enter')
    assert '依序' in L('#trial-status').inner_text() and L('#reading').inner_text()=='0'
    L('#trial-input').fill('-3 -4')
    L('#trial-input').press('Enter')
    assert L('#reading').inner_text()=='−5' and L('#live-result').inner_text()=='−5'
    L('[data-trial="1"]').click()
    assert L('#trial-input').input_value()=='-4 3'
    L('#to-editor').click()
    assert L('#program-stdin').input_value()=='-4 3'
    assert p.evaluate('state.badges.M40B===bits.lab')
    L('#see-both').click()
    assert L('#side-by-side pre').count()==2 and L('#side-by-side').is_visible()
    p.reload()
    assert L('#reading').inner_text()=='0'
    L('#one-step').click()
    L('#animate').click()
    p.wait_for_function("document.querySelector('#v1').textContent!=='4'")
    L('#keep').click()
    assert L('#animate').get_attribute('aria-pressed')=='false'
    L('#lab-reset').click()
    assert L('#reading').inner_text()=='3'
    for k in ('M41B','M35B','M18B','M46D','M45D','MR16'):
        at(p,base,'learn/'+k+'/lab','#special svg')
        prev=L('#special').inner_html()
        L('#one-step').click()
        assert prev!=L('#special').inner_html(),k
    at(p,base,'learn/M46C/lab','#special svg')
    for a,b_ in ((3,4),(-6,-6),(0,5)):
        L('[data-knob="0"]').fill(str(a))
        L('[data-knob="1"]').fill(str(b_))
        for k in (1,2,3):
            L('[data-knob="2"]').fill(str(k))
            heights=p.evaluate("""all('#special svg').at(-1).querySelectorAll('rect').length===5?
               [...all('#special svg').at(-1).querySelectorAll('rect')].map(e=>+e.getAttribute('height')):[]""")
            assert heights==[0,103,0,0,0] or (len(heights)==5 and abs(heights[1]-103)<1e-10 and sum(heights)==heights[1])
            assert p.evaluate('([a,b,k])=>sameNumber(String(valueAt(U.M46C,[a,b,k])),k===1?Math.hypot(a,b):0)',[a,b_,k])
    at(p,base,'learn/M20D/lab','#rerun-ci')
    prev=L('#special').inner_html()
    L('#rerun-ci').click()
    assert L('.ci svg line').count()==101 and prev!=L('#special').inner_html()
    assert '種子 94' in L('#special').inner_text()
    p.set_viewport_size(dict(width=320,height=680))
    for path in ('area/16','learn/MR16','diagnosis/16','plan/area-16','catalog','plan/cpp-all','progress'):
        at(p,base,path)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),path
    finish(p,errors)
    print('PASS vector pointer and keys, linked series, CSV, playback, CI resampling, mobile overflow')


def challenge(b,base):
    p,errors,_=fresh(b,base)
    L=p.locator
    for t in ('python','cpp'):
        at(p,base,'learn/M01A/run/'+t,'.cm-content')
        assert L('[data-lang="'+t+'"]').get_attribute('aria-pressed')=='true'
        def check(button='execute',state='ok'):
            actual=start(p,button)
            assert actual==state,(t,button,actual,L('.run-status').inner_text(),L('#program-stderr').text_content()[:300])
        L('#program-stdin').fill('22')
        check()
        assert L('#program-stdout').text_content().strip()=='1'
        L('#program-stdin').fill('25')
        check(state='error')
        assert '範圍內' in L('#program-stderr').text_content()
        check('all')
        assert p.evaluate('t=>!((state.badges.M01A||0)&bits[t])',t),'demo scored'
        L('[data-code=task]').click()
        assert 'TODO' in L('.cm-content').inner_text()
        replace(p,'def f(:\n    pass' if t=='python' else 'int main(){bad_input RUNNER_PRIVATE;}')
        check('all','error')
        assert L('#program-stderr').inner_text()
        replace(p,'print(0)' if t=='python' else '#include <iostream>\nint main(){std::cout<<0;}')
        check('all','notice')
        assert p.evaluate("t=>state.review['M01A.'+t].stage===0 && !((state.badges.M01A||0)&bits[t])",t)
        replace(p,('n=int(input())\nprint(int(n%4==2))' if t=='python' else
                   '#include <iostream>\nint main(){int n;std::cin>>n;std::cout<<(n%4==2);}'))
        check('all')
        check('extra')
        assert p.evaluate('t=>!!(state.badges.M01A&bits[t])',t)
        assert '已通過' in L('#task-state').inner_text()
        p.reload()
        assert 'n%4==2' in L('.cm-content').inner_text()
        L('[data-code=run]').click()
        assert 'n%4==2' not in L('.cm-content').inner_text() and L('#program-stdin').input_value()=='25'
        print('PASS',t,'custom stdin, validation, diagnostics, failed and correct challenges, extra, separate drafts')
    assert p.evaluate('!done("M01A")&&state.badges.M01A===24')
    for i in range(2):
        right=p.evaluate('i=>U.M01A.questions[i].answer',i)
        L('.ask').nth(i).locator('[data-answer]').nth(right).click()
    L('[data-knob="0"]').fill('4')
    L('#confirm-point').click()
    assert p.evaluate('done("M01A")')
    assert '已完成' in L('#done-unit').inner_text()
    finish(p,errors)
def diagnosis(b,base):
    p,errors,_=fresh(b,base)
    p.clock.set_fixed_time(datetime(2026,3,1,tzinfo=timezone.utc))
    L=p.locator
    at(p,base,'diagnosis')
    right=p.evaluate('U.M01A.questions[0].answer')
    L('#test [data-answer]').nth((right+1)%3).click()
    assert '正解' in L('#test .reason').inner_text()
    assert L('#recommend [data-row=M01A]').is_visible()
    assert p.evaluate("!state.badges.M01A&&state.review['M01A.idea'].misses===1")
    L('#another').click()
    assert p.evaluate("""()=>{
      for(const z of regions.slice(1)){
        const u=U[z.ids[0]];
        if(!$('#test h2').innerText.includes(u.title))return false;
        all('#test [data-answer]')[u.questions[0].answer].click();
        $('#another').click();
      }
      return Object.keys(state.assessment).length===16&&Object.keys(state.badges).length===0&&!!$('#again')
    }""")
    L('#assessment').select_option('14')
    L('#test a[href="#learn/M40B"]').wait_for()
    wrong=p.evaluate('(U.M40B.questions[1].answer+1)%3')
    L('#test [data-answer]').nth(wrong).click()
    assert p.evaluate("!!state.review['M40B.proof']&&!state.badges.M40B")
    L('.review [data-row=M40B]').click()
    L('.ask[data-kind=proof]').wait_for()
    assert p.url.endswith('/quiz')
    def answer():
        L('.ask[data-kind=proof] [data-answer]').nth((wrong+2)%3).click()
        assert '答對' in L('.ask[data-kind=proof] .reason').inner_text()
    answer()
    assert p.evaluate("state.review['M40B.proof'].stage===0")
    for day,stage in [(2,1),(5,2),(12,None)]:
        p.clock.set_fixed_time(datetime(2026,3,day,tzinfo=timezone.utc))
        answer()
        assert p.evaluate("state.review['M40B.proof']?.stage??null")==stage
    at(p,base,'progress')
    assert '1' in L('.scoreboard a').inner_text()
    finish(p,errors)
    print('PASS diagnostic recommendations, separate proof/idea, early retry, 1/3/7-day intervals')


def projects(b,base):
    p,errors,_=fresh(b,base)
    L=p.locator
    at(p,base,'learn/MR16/project','#worknote')
    # Seed just the four skills. A project also needs three independent deliverables.
    p.evaluate("state.badges.MR16=15;save()")
    assert not p.evaluate("done('MR16')")
    L('#star').click()
    for box in L('[data-item]').all():box.check()
    assert p.evaluate("done('MR16')")
    memo='測試紀錄 RUNNER_PRIVATE · </textarea> <tag> &'
    L('#worknote').fill(memo)
    name,md=get(p,'#export-project')
    assert name=='MR16-project.md' and md.decode().count('- [x]')==3 and memo in md.decode()
    L('[data-item]').nth(2).uncheck()
    assert not p.evaluate("done('MR16')")
    at(p,base,'progress')
    name,backup=get(p,'#export')
    original=json.loads(backup)
    assert original['projects']['MR16']==3 and name=='CodeTree-math-progress.json'
    def upload(data):
        L('#import-file').set_input_files(dict(name='learn.json',mimeType='application/json',
            buffer=data if isinstance(data,bytes) else json.dumps(data).encode('utf8')))
    def commit(data,yes=True):
        upload(data)
        L('#confirm-import').wait_for()
        if yes:L('#confirm-import [value=ok]').click()
        else:p.keyboard.press('Escape')
        L('#confirm-import').wait_for(state='hidden')
    for bad in (b'bad',dict(original,badges={'M01A':32}),dict(original,samples={'M01A':[33]}),
                dict(original,goals=['__proto__']),dict(original,review={'M00A.idea':{}}),
                dict(v=2,track='cpp',courses={'P01A':3})):
        upload(bad)
        p.wait_for_function("document.querySelector('#import-status').innerText.includes('失敗')")
        assert p.evaluate('state')==original
    commit(dict(original,stars=[]),False)
    assert p.evaluate('state')==original
    commit(dict(original,stars=[]))
    p.wait_for_function("!state.stars.length")
    commit(backup)
    p.wait_for_function("state.stars.length===1")
    commit(dict(v=2,track='python',courses={'P01A':3,'P01B':1}))
    p.wait_for_function("done('P01A')&&!done('P01B')")
    assert p.evaluate('localStorage.getItem(keyOf("python"))===null')
    p.evaluate("""localStorage.setItem(keyOf('python'),JSON.stringify({v:2,track:'python',courses:{P01B:3}}))""")
    p.reload()
    assert p.evaluate("!done('P01A') && done('P01B')")
    L('[data-row=MR16]').click()
    L('#worknote').wait_for()
    assert L('#worknote').input_value()==memo and L('tag').count()==0
    finish(p,errors)
    # Reject invalid storage instead of silently replacing it with an empty progress object.
    p,errors,_=fresh(b,base)
    at(p,base,'map')
    p.evaluate("localStorage.setItem(mKey,'invalid')")
    p.reload()
    at(p,base,'learn/M03A')
    assert p.evaluate("blocked&&localStorage.getItem(mKey)==='invalid'")
    assert '暫存' in p.locator('#saved').inner_text()
    finish(p,errors)
    print('PASS all deliverables, memo, project export, progress round-trip, invalid imports, optional language snapshot')
def planner(b,base):
    p,errors,_=fresh(b,base)
    L=p.locator
    at(p,base,'plan/all')
    assert L('#pace').input_value()=='10' and L('#bridge').is_checked()
    assert L('.week .m-row').count()==208
    n=L('.week').count()
    assert p.evaluate("all('.week').reduce((n,r)=>n+Number(r.dataset.minutes),0)") == 232*60
    assert p.evaluate("""()=>{
      const result=[];
      for(const flag of [true,false]){
        const allTargets=itinerary([...keys,...courseKeys],flag);
        if(allTargets.length!==1152||new Set(allTargets).size!==1152)return false;
        for(const [name,goals] of [...MATH.plans,['all',allTargets],...[...keys,...courseKeys].map(k=>[k,[k]])]){
          const ids=itinerary(goals,flag),seen=new Set();
          for(const k of ids){
            if(seen.has(k)||!topicOf(k).prior.every(p=>seen.has(p)))return false;
            if(flag && own(C,k) && !C[k].math.every(p=>seen.has(p)))return false;
            seen.add(k)
          }
          if(!goals.every(k=>seen.has(k)))return false;
          for(const h of [3,5,6,10]){
            const weeks=weeksFor(ids,h);
            if(weeks.some(w=>w.used!==w.ids.reduce((n,k)=>n+topicOf(k).minutes,0)||w.used>h*60))return false;
            if(weeks.flatMap(w=>w.ids).join()!==ids.join())return false;
          }
        }
      }
      return true
    }""")
    L('#undo-plan').click()
    L('[data-preset="1"]').click()
    L('[data-preset="1"]').click()
    assert L('[data-remove]').count()==3
    L('#plan-scope').select_option('cpp')
    L('#goal-search').fill('C14B')
    L('#add').click()
    L('#pace').select_option('5')
    assert L('[data-remove]').count()==4
    L('#apply').click()
    p.reload()
    assert L('#pace').input_value()=='5' and p.evaluate("state.goals.join()==='MR03,PE09B,CE30D,C14B'")
    name,md=get(p,'#save-plan')
    assert name=='CodeTree-plan.md' and all(x in md.decode() for x in ['math.html#learn/', 'cpp.html#learn/','python.html#learn/','5 小時'])
    L('#empty-plan').click()
    assert not L('[data-remove]').count()
    L('#undo-plan').click()
    assert L('[data-remove]').count()==4
    at(p,base,'plan/cpp-all')
    assert L('#goals details').is_visible() and L('[data-remove]').count()==356
    L('#empty-plan').click()
    L('#apply').click()
    at(p,base,'plan/PE09B')
    L('#schedule [data-row=PE09B]').wait_for(state='attached')
    assert L('#schedule [data-row^="M"]').count()>0
    L('#bridge').uncheck()
    assert L('#schedule [data-row^="M"]').count()==0
    assert L('#schedule [data-row=PE09B]').count()==1
    L('#bridge').check()
    first=L('#schedule [data-row^=P]').first.get_attribute('data-row')
    p.evaluate("""k=>localStorage.setItem(keyOf('python'),JSON.stringify({track:'python',v:2,courses:{[k]:3},courseGoal:'PE09B'}))""",first)
    p.reload()
    assert L('#schedule [data-row='+first+']').count()==0
    assert 'Python 原計畫' in L('[data-preset]').first.inner_text()
    L('#full').check()
    assert L('#schedule [data-row='+first+']').count()==1
    finish(p,errors)
    print('PASS 1152 targets, 4 time budgets, with/without math, presets, deduplication, export and restore')
    print('All math units, 10 hr/week:',n,'weeks')


def bridges(b,base):
    p,errors,_=fresh(b,base)
    L=p.locator
    # Actual lesson modes, including retaining a native-project subsection on return.
    for t,k,mode in [('python','PE09B','task'),('cpp','CE30D','native/2'),('cpp','C14B','run'),('python','P11B','')]:
        url=base+t+'.html#learn/'+k+('/'+mode if mode else '')
        p.goto(url)
        a=L('[data-math]').first
        a.wait_for(state='attached')
        math=a.get_attribute('data-math')
        assert a.get_attribute('href')=='math.html#learn/'+math+'/read/'+t+'/from/'+k+('/'+mode if mode else '')
        a.click()
        L('#credits[data-unit="'+math+'"]').wait_for()
        assert L('.return-bar a').first.evaluate('el=>el.href')==url
        assert L('[data-lang='+t+']').get_attribute('aria-pressed')=='true'
        key=L('.bridge-list [href^="#learn"]').first
        if key.count():
            key.click()
            p.wait_for_function('k=>document.querySelector("#credits")?.dataset.unit!==k',arg=math)
            assert L('[data-lang='+t+']').get_attribute('aria-pressed')=='true'
        L('.return-bar a').first.click()
        p.wait_for_url(url)
        assert p.evaluate('DATA.track')==t
    for t in ('python','cpp'):
        p.goto(base+t+'.html#path/algorithms')
        L('[href="math.html#plan/'+t+'-algorithms"]').first.click()
        L('#schedule .week').first.wait_for()
        assert p.evaluate("""t=>all('[data-remove]').length===courseKeys.filter(k=>C[k].area==='algorithms'&&C[k].track===t).length""",t)
    finish(p,errors)
    print('PASS Python/C++ reading, challenge, example and native returns, retained language and regional goals')


def guides(b,base):
    p,errors,_=fresh(b,base)
    L=p.locator
    at(p,base,'catalog','#grade')
    L('.sheet-title [href="#guide"]').click()
    L('#guide-search').wait_for()
    assert L('[data-guide]').count()==48
    assert p.evaluate("""all('[data-guide]').every((e,i)=>{
      const id=e.dataset.guide,g=MATH.guides[id];
      const answer=e.querySelector('details p').cloneNode(true);
      answer.querySelectorAll('.katex').forEach(node=>node.replaceWith('$'+node.querySelector('annotation').textContent+'$'));
      return +id===i+1&&answer.textContent===g.solution&&e.querySelector('.math-line annotation').textContent===g.tex&&
        [...e.querySelectorAll('.bridge-list a')].every((a,j)=>a.hash==='#learn/M'+id+'ABCD'[j]+'/lab')
    })""")
    for w in [320,390,768,870,1050,1440]:
        p.set_viewport_size(dict(width=w,height=860))
        assert p.evaluate("""document.documentElement.scrollWidth<=innerWidth+1 &&
            all('.guide-snippet').every(e=>e.scrollWidth<=e.clientWidth+1)"""),('guide',w)
    L('#guide-search').fill('標準誤')
    assert 0<L('[data-guide]').count()<10
    L('#guide-reset').click()
    L('#guide-zone').select_option('14')
    assert L('[data-guide]').count()==3 and p.url.endswith('#guide/14')
    L('[data-guide="40"] h2 a').click()
    L('.guide-snippet.selected').wait_for()
    L('.guide-snippet.selected details summary').click()
    assert L('.guide-snippet.selected details p').is_visible()
    L('.guide-snippet.selected a[href="#learn/M40B/lab"]').click()
    L('.guide-inline summary').first.click()
    assert L('.guide-inline .math-line annotation').text_content()==p.evaluate('MATH.guides["40"].tex')
    assert p.evaluate('Object.keys(state.badges).length===0')
    finish(p,errors)
    print('PASS 48 guides, 192 linked labs, 6 viewports, one-step lookup and answer reveal')


def gallery(b,base):
    p,errors,_=fresh(b,base)
    L=p.locator
    at(p,base,'area/14','#area-list')
    L('.bridge-list [href="#projects/14"]').click()
    L('#pj-zone').wait_for()
    assert L('#pj-zone').input_value()=='14' and L('.project-card').count()==4
    L('#pj-kind').select_option('R')
    assert L('.project-card').count()==1 and L('.project-card').get_attribute('data-project')=='MR14'
    L('#pj-reset').click()
    assert L('.project-card').count()==64 and p.url.endswith('#projects')
    assert p.evaluate("""all('.project-card').every(card=>{
        const k=card.dataset.project,u=U[k],brief=card.querySelector('.pj-output').cloneNode(true);
        brief.querySelector('b').remove();
        brief.querySelectorAll('.katex').forEach(node=>node.replaceWith('$'+node.querySelector('annotation').textContent+'$'));
        return card.querySelector('h2 a').hash==='#learn/'+k&&
          brief.textContent===u.milestones[0]&&
          card.querySelector('.pj-info').textContent.includes((4+u.scenarios.length)+' 組測資')&&
          card.querySelectorAll('details a[href^="#learn/"]').length===itinerary([k]).length-1&&
          [...card.querySelectorAll('details a')].every(a=>own(U,a.hash.slice(7))||own(C,a.hash.slice(7).split('/')[0]))
    })""")
    for w in [320,355,390,600,700,768,800,861,886,932,979,1024,1061,1240,1440]:
        p.set_viewport_size(dict(width=w,height=900))
        assert p.evaluate("""document.documentElement.scrollWidth<=innerWidth+1&&
            all('.project-card,#tabs,#tabs a').every(e=>e.scrollWidth<=e.clientWidth+1)&&
            new Set(all('#tabs a').map(e=>Math.round(e.getBoundingClientRect().y))).size===1"""),('gallery',w)
    L('#pj-kind').select_option('R')
    assert L('.project-card').count()==16
    L('#pj-kind').select_option('D')
    assert L('.project-card').count()==48
    L('#pj-search').fill('折半一次')
    assert L('.project-card').count()==1
    L('.project-card summary').click()
    L('.project-card .actions a.light').click()
    L('[data-remove=M35D]').wait_for()
    assert p.evaluate("!state.goals.length && all('.week [data-row]').at(-1).dataset.row==='M35D'")
    at(p,base,'projects/16','#pj-zone')
    L('[data-project=MR16] .pj-info a').click()
    L('#worknote').fill('project note')
    L('#tabs [href="#projects"]').click()
    L('#pj-state').select_option('started')
    assert L('.project-card').count()==1 and L('.project-card').get_attribute('data-project')=='MR16'
    for i in range(1,17):
        at(p,base,f'plan/route-{i:02}')
        p.wait_for_function("i=>all('[data-remove]').map(x=>x.dataset.remove).join()===MATH.plans[i-1][1].join()",arg=i)
        assert p.evaluate('state.goals.length===0')
    assert p.evaluate("""()=>{
      const ordered=all('.week [data-row]').map(r=>r.dataset.row);
      return ordered.join()===MATH.plans[15][1].join() && ordered.length===160 &&
        all('.week[data-minutes]').reduce((s,el)=>s+Number(el.dataset.minutes),0)===4000
    }""")
    for hours in ['3','5','6','10']:
        L('#pace').select_option(hours)
        assert p.evaluate("limit=>all('.week').every(el=>Number(el.dataset.minutes)<=limit)",int(hours)*60)
    assert not p.evaluate('state.goals.length')
    finish(p,errors)
    print('PASS project gallery, workload, status and keyword filters, 15 widths, 16 shareable uncommitted plans')


def suites(b,base):
    p,errors,_=fresh(b,base)
    L=p.locator
    for k,t,n in [('M07D','cpp',6),('M01D','python',7),('MR16','python',7)]:
        at(p,base,'learn/'+k+'/run/'+t,'#program-stdin')
        scenarios=p.evaluate('k=>U[k].scenarios',k)
        assert len(scenarios)==n-4 and f'{n-4} 個新情境' in L('.unit-suite').inner_text()
        L('#program-stdin').fill('37')
        for i,s in enumerate(scenarios):
            L('[data-scenario]').nth(i).click()
            assert p.evaluate("k=>currentPoint(U[k]).join(' ')",k)==s['stdin']
            assert L('#program-stdin').input_value()=='37'
        assert start(p,'suite')=='ok',(k,L('.run-status').inner_text(),L('#program-stderr').inner_text())
        assert L('[data-result-case]').count()==n and f'{n} / {n}' in L('.run-status').inner_text()
        for i,s in enumerate(scenarios,4):
            L('[data-result-case]').nth(i).click()
            assert s['title'] in L('.suite-input').inner_text() and L('.suite-input pre').text_content()==s['stdin']
            L('.reference-out summary').click()
            assert L('.unit-extra-why').evaluate("""e=>{
                const copy=e.cloneNode(true);
                copy.querySelectorAll('.katex').forEach(node=>node.replaceWith('$'+node.querySelector('annotation').textContent+'$'));
                return copy.textContent
            }""")==s['why']
        assert L('#program-stdin').input_value()=='37' and p.evaluate('k=>!state.badges[k]',k)
        if k=='MR16':
            L('[data-code=task]').click()
            replace(p,('k,d,m=map(int,input().split())\nx=last=s=0\nfor i in range(16):\n'
                       '    z=x+(-1)**i*d\n    y=(z+last)/2 if i*m else z\n'
                       '    last=z\n    x+=k*(8-y)/10\n    s+=abs(8-x)\nprint(s/16)'))
            assert start(p,'suite')=='ok'
            assert p.evaluate('!state.badges.MR16'), 'suite must not award challenge credit'
            assert start(p,'all')=='ok'
            assert p.evaluate('state.badges.MR16===8')
            before=p.evaluate('JSON.stringify(state.review)')
            replace(p,'print(-1000)')
            assert start(p,'suite')=='notice'
            assert p.evaluate('state.badges.MR16===8 && !state.projects.MR16')
            assert before==p.evaluate('JSON.stringify(state.review)')
            assert start(p,'extra')=='notice'
            assert L('.suite-input').is_hidden()
    finish(p,errors)
    print('PASS six- and seven-case project suites, both languages, input transfer, expected reasons, no scoring side effects')


def main():
    group={f.__name__:f for f in (landing,sweep,labs,challenge,diagnosis,projects,guides,gallery,suites,planner,bridges)}
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live',action='store_true')
    parser.add_argument('--browser',choices=['chromium','webkit','firefox'],default='chromium')
    parser.add_argument('--only',choices=list(group),nargs='+')
    args=parser.parse_args()
    with pages(args.live) as base,sync_playwright() as pw:
        b=getattr(pw,args.browser).launch()
        print(b.browser_type.name,b.version,base)
        for k in args.only or group:
            print(k,flush=True)
            group[k](b,base)
        b.close()


if __name__=='__main__':main()
