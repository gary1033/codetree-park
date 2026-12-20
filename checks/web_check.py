# -*- coding: utf-8 -*-
"""Exercise the standalone file with network blocked. Run with Python Playwright."""
from pathlib import Path
import json,io,zipfile,sys
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'src'))
from pathways import make_data,DEST,VAULT
from notes import artifacts
tracks={k:make_data(k) for k in ('python','cpp')}
files=artifacts(tracks)
home=(root/'index.html').as_uri()
errors=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    ctx=browser.new_context(accept_downloads=True,viewport={'width':1366,'height':768},offline=True)
    page=ctx.new_page()
    page.set_default_timeout(4200)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda e: errors.append(e.text) if e.type=='error' else None)
    page.on('request',lambda r: errors.append('Unexpected network '+r.url) if r.url.startswith('http') else None)
    L=page.locator
    def nav(frag,selector=None):
        page.goto(url+'#'+frag)
        page.wait_for_function("s=>location.hash==='#'+s && current===s.split('/')[0]",arg=frag)
        if selector:L(selector).first.wait_for()
    def width(w,h=870):
        page.set_viewport_size({'width':w,'height':h})
        page.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
        metric=page.evaluate('''() => ({doc:document.documentElement.scrollWidth,win:innerWidth,
        clips:[...document.querySelectorAll('main *:not(svg):not(path)')].filter(e=>!e.matches('.course,.ticket')&&e.clientWidth>0&&e.scrollWidth-e.clientWidth>4&&getComputedStyle(e).overflow!=='hidden' && e.tagName!=='SELECT').map(e=>[e.className,e.scrollWidth,e.clientWidth]).slice(0,8)})''')
        assert metric['doc']<=metric['win']+1,(w,page.url,metric)
        assert not metric['clips'],(w,page.url,metric)
    def click(s):L(s).first.click()
    def act(s):click('[data-action="'+s+'"]')
    def download(s):
        with page.expect_download() as download:
            click(s)
        d=download.value
        assert not d.failure()
        return d.path().read_bytes()
    def obscheck():
        for href in L('a[href^="obsidian:"]').evaluate_all('els=>els.map(e=>e.href)'):
            q=parse_qs(urlparse(href).query)
            assert q['vault']==[VAULT.name]
            path=VAULT/(q['file'][0]+'.md')
            assert path.relative_to(DEST).as_posix() in files,path
            if DEST.exists():assert path.is_file(),path

    page.goto(home)
    obscheck()
    old=json.dumps(dict(v=1,masks=[15]+[0]*23,answers=[1],saved=['gen']))
    page.evaluate("x=>localStorage.setItem('codetree.learning.v1',x)",old)
    page.reload()
    assert download('#old').decode()==old
    assert L('.cards .course').count()==2
    for sign in L('.ticket').all():
        assert sign.evaluate("el=>el.scrollHeight>0&&el.getBoundingClientRect().x>=0 && el.getBoundingClientRect().right<=innerWidth")
    for w in [320,360,390,580,760,811,950,1120,1366,1920]:width(w)
    backups={}
    for track,D in tracks.items():
        lang=D['lang']
        prefix=D['prefix']
        other='cpp' if track=='python' else 'python'
        url=(root/(track+'.html')).as_uri()
        page.goto(home)
        width(1366,768)
        click('.course.'+track+' .primary')
        page.wait_for_url(url+'#map/world/'+prefix+'01')
        assert L('.trail-sign').count()==84
        click('.trail-views a[href^="#tree/"]')
        L('.isle').first.wait_for()
        assert lang in L('h1').inner_text()
        assert L('.bars .full').count()==0
        assert page.evaluate('state.hours')==5
        assert page.evaluate('state.answers.length+state.saved.length')==0
        assert page.evaluate('state.order')==[1,2,3,4]
        print('Verifying',lang)
        page.wait_for_load_state('networkidle')
        assert L('.isle').count()==6 and L('.weekrow').count()==6
        assert L('.bars i').count()==24
        obscheck()
        for i,b in enumerate(D['branches']):
            click('[data-isle="'+str(i)+'"] canvas')
            assert L('.detail h2').inner_text()==b['name']
            assert L('.detail .weekrow').count()==len(b['ids'])
            obscheck()
        act('expand');assert L('.maplayout.expanded').count()==1
        page.keyboard.press('Escape')
        assert L('.maplayout.expanded').count()==0
        click('[data-isle="0"]');click('.detail .start')
        L('.tasksbox').wait_for()
        assert L('h1').inner_text()==D['weeks'][0]['title']
        data=download('.starter a[download]')
        assert data==(root/'practice'/f'CodeTree-{track}.zip').read_bytes()
        packed=zipfile.ZipFile(io.BytesIO(data))
        assert len(packed.namelist())==(5 if track=='python' else 6) and packed.testzip() is None
        assert not any(n.endswith('.cpp' if track=='python' else '.py') for n in packed.namelist())
        click('.setup summary')
        assert L('.setup pre').count()==2
        for i in range(4):L('.task input').nth(i).check()
        assert L('.postcard').count()==1 and L('.collected').count()==0
        click('.save')
        page.reload();L('.tasksbox').wait_for()
        assert L('.task input:checked').count()==4 and L('.save[aria-pressed=true]').count()==1
        nav('tree/0','.detail')
        assert L('.bars .full').count()==1 and L('.start').inner_text().strip()=='開始 '+prefix+'02'
        click('#settings')
        L('input[value="6"]').check()
        L('#priority').select_option('4')
        click('#prefs [type=submit]')
        assert '20 週' in L('.pagehead').inner_text()
        nav('week/6','.lesson')
        assert prefix+'19' in L('.endnav .primary').inner_text()
        click('#settings')
        L('input[value="10"]').check()
        L('#priority').select_option('1')
        click('#prefs [type=submit]')
        for n in range(1,25):
            nav('week/'+str(n),'.task')
            w=D['weeks'][n-1]
            assert L('h1').inner_text()==w['title']
            urls=L('.resource a[target="_blank"]').evaluate_all('es=>es.map(e=>e.getAttribute("href"))')
            assert sorted(urls)==sorted([D['res'][k]['url'] for k in w['refs']])
            assert L('.task').count()==4 and L('.reading .resource').count()==2
            assert tracks[other]['lang'] not in L('body').inner_text()
            assert L('.reading a[target="_blank"]').count()==2
            obscheck()
            if n in (1,2,6,8,10,11,15,18,19,21,22,23,24):
                for w0 in [320,390,768,960,1440]:width(w0)
        print('OK: 6 branches, 24 worksheets, offline assets, ZIP contents, note links, preferences, saved task state.')
        nav('list/1','.grid2')
        assert L('.weekrow').count()==24
        nav('library','.resource')
        assert L('.resource').count()==len(D['res'])
        L('#query').fill(prefix+'01')
        assert L('.resource').count()==len(D['weeks'][0]['refs'])
        for i in range(1,5):
            L('#query').fill(D['branches'][i]['name'])
            expected={D['res'][k]['url'] for w in D['weeks'] if w['b']==i for k in w['refs']}
            shown=set(L('.resource a[target="_blank"]').evaluate_all('es=>es.map(e=>e.getAttribute("href"))'))
            assert expected<=shown,(track,i,expected-shown)
        L('#query').fill('沒有這個詞xyz')
        assert L('.blank').count()==1
        act('clear');click('[data-kind="影片"]')
        assert L('.resource').count()==sum(r['kind']=='影片' for r in D['res'].values())
        L('#lang').select_option('zh')
        assert L('.resource').count()==sum(r['kind']=='影片' and r['lang']!='英文' for r in D['res'].values())
        L('#branch').select_option('s4')
        assert L('.resource').count()==len({k for w in D['weeks'] if w['b']==4 for k in w['refs'] if D['res'][k]['kind']=='影片' and D['res'][k]['lang']!='英文'})
        act('clear');L('#free').check()
        assert L('.resource').count()==sum(r['cost']=='免費' for r in D['res'].values())
        act('clear');L('#saved').check()
        assert L('.resource').count()==1
        click('.save')
        assert L('.resource').count()==0
        act('clear');click('.resource .save')
        print('OK: library search, seven categories, language, subject, price and favorites.')
        nav('quiz','.quizbox')
        for a in [q[4] for q in D['quiz']]:
            click('[data-answer="'+str(a)+'"]')
            assert '答對' in L('.feedback').inner_text()
            act('nextq')
        assert '6 / 6' in L('.quizbox h2').inner_text()
        act('retry')
        for _ in range(6):
            click('[data-answer="0"]');act('nextq')
        assert L('.quizbox .weekrow').count()==sum(q[4]!=0 for q in D['quiz'])
        nav('progress','.tracker')
        backup=download('[data-action="export"]')
        backups[track]=backup
        assert json.loads(backup)['masks'][0]==15 and json.loads(backup)['track']==track
        md=download('[data-action="markdown"]').decode()
        assert md.count('- [x]')==1 and md.count('- [ ]')==23 and prefix+'01' in md and lang in md
        nav('week/1','.task')
        L('.task input').first.uncheck()
        nav('progress')
        wrong=backups.get(other,json.dumps({**json.loads(backup),'track':other}).encode())
        for blob,phrase in [(b'{"v":42}','不是有效'),(old.encode(),'請選擇'),(wrong,'請選擇'),(backup,'已合併')]:
            page.evaluate("document.querySelector('#message').textContent=''")
            L('#file').set_input_files(dict(name='backup.json',mimeType='application/json',buffer=blob))
            page.wait_for_function("s=>document.querySelector('#message').textContent.includes(s)",arg=phrase)
            assert (L('.trackweeks .done').count()==1)==(blob==backup)
        assert L('.trackweeks .done').count()==1
        print('OK: quiz feedback and follow-up, malformed import rejected, backup and Markdown round trip.')
        for frag in ['tree/0','tree/2','tree/5','list/0','library','quiz','progress']:
            nav(frag)
            for w0 in (320,360,390,430,580,591,700,761,800,940,950,1024,1280,1440,1920):
                width(w0,768 if w0>=950 else 880)
                if frag.startswith('tree'):
                    assert page.evaluate("""() => {
                    let r=[...document.querySelectorAll('.isle-label,.isle canvas,.isle-count,.switch')].map(e=>e.getBoundingClientRect());
                    return r.every((a,i)=>r.slice(i+1).every(b=>a.bottom<=b.top+0.5||b.bottom<=a.top+0.5||a.right<=b.left+0.5||b.right<=a.left+0.5))}"""),(w0,frag,'overlapping labels')
        nav('tree/0')
        width(375,812)
        click('[data-isle="4"]')
        assert D['branches'][4]['name']==L('.detail h2').inner_text()
        click('.detail .start')
        L('.lesson').wait_for()
        assert D['weeks'][18]['title'] in L('h1').inner_text()
        assert errors==[],errors
        print('OK: 15 widths from 320 to 1920, no page overflow, map nodes do not overlap, no JS errors or background requests.')
    for track in tracks:
        page.goto((root/(track+'.html')).as_uri()+'#progress')
        L('.tracker').wait_for()
        assert L('.trackweeks .done').count()==1
        assert page.evaluate('state.track')==track
        assert page.evaluate('state.last')==19
        assert page.evaluate('state.hours')==10
        assert page.evaluate('state.saved')==json.loads(backups[track])['saved']
        click('.backhome')
        page.wait_for_url(home)
        assert page.evaluate("localStorage.getItem('codetree.learning.v1')")==old
    assert not errors,errors
    print('OK: both tracks retain separate backups, preferences, quiz state and progress. Legacy data intact.')
    browser.close()
