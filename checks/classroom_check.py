"""Exercise both layered maps and every lesson in isolated browsers.

Run without arguments for the local portable pages, --pages for docs/, or --live
after publishing. No genuine learner data or third-party media is accessed.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys,json
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'src'))
from site_config import SITE

LIVE='--live' in sys.argv
BASE=SITE if LIVE else (ROOT/'docs' if '--pages' in sys.argv else ROOT).as_uri()+'/'
WIDTHS=(320,360,390,430,600,734,735,768,805,820,1024,1366,1920)
YOUTUBE='https://www.youtube-nocookie.com/embed/'
REGION_CHECK=r"""async () => {
  const T=Trails,issues=[],check=(yes,msg)=>{if(!yes)issues.push(msg)};
  const cards=Regions.cards(0),codes=cards.flatMap(d=>d.codes);
  check(cards.length===18&&codes.length===84&&T.all.every(c=>codes.includes(c)),'coverage of 18 regions');
  let n=0;
  for(const item of cards){
    const full=T.catalog(item.id);
    check(full.regional===item.key&&JSON.stringify(full.codes)===JSON.stringify(item.codes),'region '+item.id);
    check(item.codes.length<=6&&item.codes.every(c=>T.homeOf(c).key===item.key),'home '+item.id);
    check(item.link==='#map/'+item.id&&item.onward.every(k=>T.getLand(k)),'navigation '+item.id);
    check(item.codes.some(c=>T.catalog(item.featured).codes.includes(c)),'extension '+item.id);
    for(const [i,part] of item.parts.entries()){
      const id=item.id+'-'+(i+1),route=T.catalog(id);
      n++;
      check(route.regional===item.key&&route.part===i+1&&JSON.stringify(route.codes)===JSON.stringify(part.codes),'part '+id);
      check(part.codes.length<=4&&part.codes.every(c=>full.codes.includes(c)),'subset '+id)
    }
  }
  check(n===36,'subroutes');
  for(let level=1;level<=4;level++){
    const group=Regions.cards(level);
    check(group.length===4&&group.every(d=>d.codes.every(c=>T.district(c)===d.id)),'classic zone '+level);
  }
  return issues
}"""
GEOMETRY=r"""async () => {
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const box=e=>e.getBoundingClientRect(), boundary=box($('.land-sea'));
  const frame=box($('.island-track'));
  const labels=[...document.querySelectorAll('.land-plaque,.region-hud a,.region-hud button')];
  const problems=[];
  for(const [i,e] of labels.entries()){
    const a=box(e);
    const area=e.classList.contains('land-plaque')?frame:boundary;
    if(a.left<area.left-.5||a.top<area.top||a.right>area.right+.5||a.bottom>area.bottom)
      problems.push('clipped '+e.textContent);
    for(const other of labels.slice(i+1)){
      const b=box(other);
      if(Math.min(a.right,b.right)>Math.max(a.left,b.left)&&Math.min(a.bottom,b.bottom)>Math.max(a.top,b.top))
        problems.push('collision '+e.textContent+'/'+other.textContent)
    }
    if(e.closest('a')){
      const cx=a.x+a.width/2,cy=a.y+a.height/2;
      if(cy<innerHeight&&cy>=0&&cx>=boundary.left&&cx<boundary.right&&document.elementFromPoint(cx,cy)?.closest('a')!==e.closest('a'))
        problems.push('not clickable '+e.textContent)
    }
  }
  if(document.documentElement.scrollWidth>document.documentElement.clientWidth+1)problems.push('document overflow');
  return problems
}"""

def browser_page(browser,tr,width=1366):
    ctx=browser.new_context(viewport=dict(width=width,height=900),reduced_motion='reduce',
                            offline=not LIVE,accept_downloads=True)
    p=ctx.new_page()
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') and
         not r.url.startswith((BASE,YOUTUBE)) else None)
    p.set_default_timeout(8000)
    p.goto(BASE+tr+'.html',timeout=35000)
    p.locator('.land-link').first.wait_for()
    return ctx,p,errors

def maps(browser,tr):
    ctx,p,errors=browser_page(browser,tr)
    root=BASE+tr+'.html'
    prefix=tr[0].upper()
    L=p.locator
    def go(h):p.goto(root+h,timeout=35000)
    def click(selector):L(selector).first.click()
    assert p.evaluate(REGION_CHECK)==[]
    assert L('.land-link').count()==18 and L('.trail-sign').count()==0
    for i in range(5):
        go('#map'+('/land-'+str(i) if i else ''))
        L('.sea-frame'+('.inside' if i else '')+' .land-sea').wait_for()
        assert L('.land-link').count()==(4 if i else 18)
        assert not L('.trail-sign').count()
        for w in WIDTHS:
            p.set_viewport_size(dict(width=w,height=900 if w>=700 else 812))
            issues=p.evaluate(GEOMETRY)
            assert not issues,(tr,p.url,w,issues)
    p.set_viewport_size(dict(width=1366,height=768))
    go('#map')
    L('[data-land="0"]').focus()
    p.keyboard.press('ArrowRight')
    assert p.evaluate('document.activeElement.dataset.land')=='1'
    p.keyboard.press('Enter')
    L('.trail-sign').first.wait_for()
    assert L('.trail-sign').count()==4 and '#map/region-tools/' in p.url
    click('.region-return')
    click('.sea-directory')
    first='internals' if tr=='python' else 'modern'
    click('[data-destination="'+first+'"]')
    L('.trail-sign').first.wait_for()
    assert L('.trail-sign').count()==(6 if tr=='python' else 5)
    original=p.evaluate('location.hash')
    second=p.evaluate("Trails.requested().r.codes[1]")
    resumed=original.rsplit('/',1)[0]+'/'+second
    click('.way-action a')
    L('.classroom').wait_for()
    assert L('.classroom').get_attribute('data-lesson')==prefix+'E01'
    click('.lesson-next')
    L('[data-lesson="'+second+'"]').wait_for()
    p.reload()
    assert L('.map-crumb a').first.get_attribute('href')==resumed
    click('.map-crumb a')
    L('.trail-sign[aria-current="step"]').wait_for()
    assert p.url.endswith(resumed)
    click('.region-return')
    L('.resume-journey').wait_for()
    assert p.url.endswith('#map/near-'+first)
    click('.resume-journey')
    L('[data-lesson="'+second+'"]').wait_for()
    for i,count in [(0,6),(17,2)]:
        go('#map')
        click('[data-coast="'+('0' if i==0 else '4')+'"]')
        click('[data-land="'+str(i)+'"]')
        L('#trail-reader').wait_for()
        assert L('.trail-sign').count()==count
    go('#map/unknown')
    L('.land-sea').wait_for()
    click('[data-trail="search"]')
    L('#find-trail').fill(prefix+'E59')
    click('#found-stops a')
    L('[data-node="'+prefix+'E59"]').wait_for()
    assert L('.trail-sign').count()==(3 if tr=='python' else 5) and '#map/region-' in p.url
    go('#map/world/'+prefix+'01')
    L('[data-node="'+prefix+'01"]').wait_for()
    assert L('.trail-sign').count()==6 and '#map/block-0/' in p.url
    go('#map')
    click('[data-trail="picker"]')
    assert L('.route-card').count()==39
    click('a[href^="#map/network/"]')
    L('#trail-reader').wait_for()
    assert L('.trail-sign').count()==84
    go('#map/main-1')
    L('#trail-reader').wait_for()
    click('.way-action a')
    L('.classroom').wait_for()
    click('.lesson-next')
    L('[data-lesson="'+prefix+'02"]').wait_for()
    assert '#map/main-1/' in L('.map-crumb a').first.get_attribute('href')
    for branch in range(1,5):
        cap=prefix+'23'
        via=prefix+str(6+4*branch)
        go('#map/main-'+str(branch)+'/'+cap)
        L('[data-node="'+cap+'"][aria-current="step"]').wait_for()
        required='#map/pre-'+cap+'-'+via+'/'+cap
        assert L('#trail-reader [data-trace]').get_attribute('href')==required
        click('.way-action a')
        L('[data-lesson="'+cap+'"]').wait_for()
        assert L('.class-prereqs a[href="#week/'+via[1:]+'"]').count()==1
        assert L('.view-prereqs').first.get_attribute('href')==required
        assert required in p.evaluate('c=>Classroom.handout(c,0)',cap)
        click('.view-prereqs')
        L('[data-node="'+via+'"]').wait_for(state='attached')
        assert p.url.endswith(required)
    assert not errors,errors[:4]
    ctx.close()
    print(tr,'OK 18 regions, 36 subroutes, 4 classic districts, 84 unique lessons, 39 routes, resume, search and',len(WIDTHS),'widths')

def read_download(p,selector):
    with p.expect_download() as event:
        p.locator(selector).first.click()
    assert not event.value.failure()
    return event.value.suggested_filename,event.value.path().read_text(encoding='utf-8')

def controls(browser,tr):
    ctx,p,errors=browser_page(browser,tr)
    requests=[]
    p.route(YOUTUBE+'**',lambda r:r.fulfill(status=200,body='<html><title>player stub</title></html>'))
    p.on('request',lambda r:requests.append(r.url) if r.url.startswith(YOUTUBE) else None)
    code=tr[0].upper()+'01'
    L=p.locator
    def click(s):L(s).first.click()
    click('.resume-journey')
    L('[data-lesson="'+code+'"]').wait_for()
    assert L('.map-crumb a').first.get_attribute('href')=='#map/region-basics/'+code
    click('[data-scroll-to="experiment"]')
    L('[data-variant="0"]').focus()
    p.keyboard.press('ArrowRight')
    assert L('[data-variant="1"]').get_attribute('aria-pressed')=='true'
    s=p.evaluate('c=>DATA.lessons[c]',code)
    name,program=read_download(p,'[data-source-download]')
    assert program==s['source'].replace('@x',s['inputs'][1])
    assert name==code+('.py' if tr=='python' else '.cpp')
    title,note=read_download(p,'[data-lesson-note]')
    assert title=='CodeTree-'+code+'-lesson.md'
    assert program in note and s['reading']['body'] in note and SITE+tr+'.html#week/1' in note
    assert 'file:///' not in note and 'obsidian://' not in note
    click('[data-wrap]')
    assert L('.snippet pre.wrapped').count()==0
    click('[data-wrap]')
    click('[data-trace-step="1"] button')
    assert int(L('.code-row.highlight').get_attribute('data-lno'))==s['steps'][1][0]
    L('#forecast-text').fill('???')
    p.keyboard.press('Enter')
    L('.guess-note').wait_for()
    click('[data-hint]')
    assert s['steps'][2][1] in L('#forecast-message').inner_text()
    click('[data-reveal]')
    assert L('.guess-peek code').inner_text()==s['cases'][1][2] and p.evaluate('state.study')=={}
    click('[data-again]')
    L('#forecast-text').fill(s['cases'][1][2])
    click('.guess-box button')
    assert L('.guess-good code').inner_text()==s['cases'][1][2]
    click('[data-another]')
    click('.recall-inline summary')
    click('[data-guess="'+str((s['prompt']['correct']+1)%3)+'"]')
    assert L('.recall-answer p').text_content()==s['prompt']['reason']
    assert not requests and not L('iframe').count()
    click('[data-scroll-to="watch"]')
    with p.expect_request(YOUTUBE+'**'):
        click('[data-watch]')
    frame=L('.movie-frame iframe')
    assert frame.get_attribute('src')==YOUTUBE+s['video'][0]+'?rel=0'
    assert frame.get_attribute('referrerpolicy')=='strict-origin-when-cross-origin'
    click('[data-watch]')
    assert len(requests)==1 and not L('iframe').count()
    click('[data-scroll-to="materials"]')
    assert p.evaluate('document.activeElement.id')=='materials'
    p.reload()
    assert p.evaluate('state.study')=={code:2} and L('.recall-inline summary small').inner_text()=='待複習'
    click('#nav a[href="#progress"]')
    L('.class-stats').wait_for()
    assert '1 / 252' in L('.class-stats').inner_text()
    assert L('.class-stats small a').inner_text()==code
    saved=json.loads(read_download(p,'[data-action="export"]')[1])
    md=read_download(p,'[data-action="markdown"]')[1]
    assert '預測答對 1 / 3' in md and '主線自測' in md and '待複習' in md
    def receive(data,msg):
        p.evaluate("document.querySelector('#message').textContent=''")
        L('#file').set_input_files(dict(name='test.json',mimeType='application/json',buffer=json.dumps(data).encode()))
        p.wait_for_function("q=>document.querySelector('#message').textContent.includes(q)",arg=msg)
    legacy={k:v for k,v in saved.items() if k not in ('study','review')}
    legacy['masks'][0]=1
    receive(legacy,'已合併')
    assert p.evaluate('state.masks[0]')==1 and p.evaluate('state.study')=={code:2}
    saved['study'][code]=4
    receive(saved,'已合併')
    assert p.evaluate('state.study')=={code:6}
    before=p.evaluate('state')
    for invalid in ({code:8},{code:-1},{'BAD':1},{code:False},[],None):
        receive({**saved,'study':invalid},'不是有效')
        assert p.evaluate('state')==before
    assert not errors,errors[:3]
    ctx.close()
    print(tr,'OK keyboard, download, predictions, hint, retry, opt-in player URL, Markdown, backup migration and merge')

ALL_LESSONS=r"""async checkAnswers=>{
 const T=Trails,errors=[],all=css=>[...document.querySelectorAll(css)],seen=new Set();
 const go=hash=>new Promise(resolve=>{
   if(location.hash===hash)return resolve();
   addEventListener('hashchange',resolve,{once:true});location.hash=hash
 });
 for(const c of T.all){
   const issue=(value,msg)=>{if(!value)errors.push(c+' '+msg)};
   await go(T.href(c));
   const s=DATA.lessons[c],t=T.records[c]||coreQuestions[c],q=t.prompt;
   issue($('.classroom').dataset.lesson===c,'wrong lesson');
   issue($('.foundation h2').textContent===s.name&&!seen.has(s.name),'title');
   seen.add(s.name);
   issue($('.lesson-place').getAttribute('href')===Classroom.localMap(c),'link to district');
   issue($('.lesson-place').textContent.includes(T.homeOf(c).name),'region label');
   issue($('.foundation p').textContent===s.explain&&$('.transfer details p').textContent===s.solution,'explanation');
   issue($('.map-crumb .view-prereqs').getAttribute('href')==='#map/pre-'+c+'/'+c,'prerequisites');
   issue(T.direct(c).every(k=>all('.class-prereqs a').some(a=>a.getAttribute('href')===T.href(k))),'prerequisite anchor');
   issue($('.task')&&$('#assignment')&&$('#materials')&&all('.recall-inline').length===1,'application');
   issue($('.watch h3').textContent===s.video[2]&&$('.watch p').textContent===s.video[3],'video');
   issue($('.movie-links a').href.endsWith(s.video[0])&&!$('iframe'),'no unwanted embed');
   const story=s.reading;
   issue($('.reading-guide h3').textContent===story.title&&$('.reading-guide a').getAttribute('href')===R[story.ref].url,'reading');
   issue($('.reading-guide p').textContent===story.body.replaceAll('`',''),'worked case');
   issue($('.reading-guide details p').textContent===story.verify.replaceAll('`',''),'verification');
   issue(all('[data-scroll-to]').every(e=>document.getElementById(e.dataset.scrollTo)),'anchor');
   issue(all('.lesson-next').some(a=>a.getBoundingClientRect().height>0),'navigation');
   issue(all('[data-variant]').length===3,'variant count');
   const note=Classroom.handout(c,1);
   issue(note.includes(story.body)&&note.includes(story.verify)&&note.includes(s.video[0])&&note.includes(R[story.ref].url),'lesson handout');
   issue(note.includes(s.source.replaceAll('@x',s.inputs[1]))&&!note.includes('undefined')&&!note.includes('file:///')&&!note.includes('obsidian://'),'handout source');
   for(let v=0;v<3;v++){
     const choice=$('[data-variant="'+v+'"]');
     choice.click();
     issue(choice.getAttribute('aria-pressed')==='true'&&all('[data-variant][aria-pressed=true]').length===1,'pressed '+v);
     issue($('#lesson-source').textContent===s.source.replaceAll('@x',s.inputs[v]).trimEnd(),'rendered source '+v);
     issue(all('[data-trace-step]').length===3&&all('[data-output]').length===3,'steps '+v);
     issue(all('.trace-head code').every((e,j)=>e.textContent===s.cases[v][j])&&all('.trace-head code').length===2,'intermediate results '+v);
     issue(all('[data-step-line]').every((b,j)=>Number(b.dataset.stepLine)===s.steps[j][0]),'line references '+v);
     if(checkAnswers){
       const initial=Classroom.solved(c);
       $('#forecast-text').value='wrong input';
       $('#forecast').requestSubmit();
       issue($('.guess-note')&&Classroom.solved(c)===initial,'incorrect mark '+v);
       $('[data-reveal]').click();
       issue($('.guess-peek code').textContent===s.cases[v][2]&&Classroom.solved(c)===initial,'lookup '+v);
       $('[data-again]').click();
       $('#forecast-text').value=s.cases[v][2];
       $('#forecast').requestSubmit();
       issue($('.guess-good code')?.textContent===s.cases[v][2]&&Classroom.solved(c)===v+1,'correct mark '+v)
     }
     issue(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,'overflow '+v)
   }
   $('.recall-inline').open=true;
   $('.theory').open=true;$('.transfer details').open=true;$('.reading-guide details').open=true;
   issue($('#recall-question').textContent===q.question&&all('[data-guess]').length===3,'self-test');
   if(checkAnswers){
     for(const guess of [(q.correct+1)%3,(q.correct+2)%3,q.correct]){
       $('[data-guess="'+guess+'"]').click();
       issue($('.recall-answer p').textContent===q.reason&&state.review[t.id]===guess,'quiz reason '+guess);
       issue(needsReview(t)===(guess!==q.correct),'quiz score '+guess);
       if(guess!==q.correct)$('[data-recheck]').click()
     }
     issue(state.study[c]===7&&reviewStatus(t)==='答對','score')
   }
   issue(document.documentElement.scrollWidth<=document.documentElement.clientWidth+1,'expanded overflow');
   issue(all('[id]').length===new Set(all('[id]').map(n=>n.id)).size,'duplicate id');
 }
 if(state.masks.some(Boolean)||topics.some(t=>nChecked(t.id)))errors.push('tasks changed unexpectedly');
 if(checkAnswers&&(Object.keys(state.review).length!==84||Object.keys(state.study).length!==84))errors.push('saved lessons');
 return errors
}"""

def lessons(browser,tr):
    ctx,p,errors=browser_page(browser,tr,1440)
    for w in (1440,320):
        p.set_viewport_size(dict(width=w,height=860))
        issues=p.evaluate(ALL_LESSONS,w==1440)
        assert not issues,(tr,w,len(issues),issues[:14])
        assert not errors,errors[:3]
        p.reload()
        p.locator('.classroom').wait_for()
        assert p.evaluate('Object.keys(state.study).length===84&&Object.keys(state.review).length===84')
    p.goto(BASE+tr+'.html#progress')
    assert '252 / 252' in p.locator('.class-stats').inner_text()
    assert '24 / 24' in p.locator('.class-stats').inner_text()
    assert '答對 60 題' in p.locator('.review-summary').inner_text()
    assert p.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth+1')
    assert not errors,errors[:3]
    print(tr,'OK all 84 lessons at 1440 and 320, 252 predictions, 84 quizzes, source/step parity and isolated scores')
    ctx.close()

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        for name in ('python','cpp'):
            maps(browser,name)
            controls(browser,name)
            lessons(browser,name)
        browser.close()
