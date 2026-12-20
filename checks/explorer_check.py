# -*- coding: utf-8 -*-
"""End-to-end offline checks. Never connect to a user's profile."""
from pathlib import Path
from urllib.parse import urlparse,parse_qs
from playwright.sync_api import sync_playwright
import sys,json,zipfile,random
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'src'))
from pathways import make_data,VAULT,DEST
from notes import artifacts
from catalog import rows

tracks={k:make_data(k) for k in ('python','cpp')}
files=artifacts(tracks)
public={k:r for d in tracks.values() for k,r in d['res'].items()}
assert all(i[0] in public for i in rows('explore.psv'))
assert len({r['url'] for r in public.values()})==len(public)
assert all((root/file).read_bytes()==zipfile.ZipFile(root/'CodeTree-Park.zip').read(file) for file in ['python.html','cpp.html','index.html'])
errors=[]
def nav(h,selector=''):
    page.goto(link+'#'+h)
    page.wait_for_function('s=>location.hash==="#"+s&&current===s.split("/")[0]',arg=h)
    if selector:L(selector).first.wait_for()
def act(s):L(s).first.click()
def download(s):
    with page.expect_download() as dl:act(s)
    assert not dl.value.failure()
    return dl.value.path().read_bytes()
def importProgress(obj,expect):
    page.evaluate("document.querySelector('#message').textContent=''")
    L('#file').set_input_files(dict(name='example.json',mimeType='application/json',buffer=json.dumps(obj).encode()))
    page.wait_for_function('s=>document.querySelector("#message").textContent.includes(s)',arg=expect)
def val():return page.evaluate('state.ex')
def cols():return page.evaluate('[...new Set(Array.from(document.querySelectorAll(".region-key"),b=>b.style.left))].length')
def checklinks():
    for url in L('a[href^="obsidian:"]').evaluate_all('els=>els.map(e=>e.href)'):
        q=parse_qs(urlparse(url).query)
        assert q['vault']==[VAULT.name]
        filename=VAULT/(q['file'][0]+'.md')
        assert filename.relative_to(DEST).as_posix() in files,(page.url,filename)
        if '--vault' in sys.argv:assert filename.is_file(),filename
def stateCheck():
    return page.evaluate("({m:state.masks,a:state.answers,l:state.last})")
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    profile=browser.new_context(viewport={'width':1366,'height':768},offline=True,accept_downloads=True)
    page=profile.new_page()
    page.set_default_timeout(5000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r: errors.append(r.url) if r.url.startswith('http') else None)
    L=page.locator
    page.goto((root/'index.html').as_uri())
    act('#guide')
    assert L('.guides .express').count()==2
    for track,data in tracks.items():
        page.goto((root/'index.html').as_uri());act('#guide')
        act('.guides .'+track+' .express')
        link=(root/(track+'.html')).as_uri()
        page.wait_for_url(link+'#atlas')
        k='codetree.learning.v2.'+track
        original=dict(v=2,track=track,hours=5,masks=[15]+[0]*23,saved=[data['weeks'][0]['refs'][0]],answers=[1,2],last=7,order=[3,4,1,2])
        page.evaluate('([k,s])=>localStorage.setItem(k,JSON.stringify(s))',[k,original])
        page.reload()
        assert val()==dict(list=[],bits={})
        assert page.evaluate('state.order')==original['order']
        primary=stateCheck()
        a=data['atlas']; byid={t['id']:t for t in a['topics']}
        assert L('.region-key').count()==12
        labzip=download('.lab-download')
        assert labzip==(root/'practice'/('CodeTree-'+track+'-electives.zip')).read_bytes()
        for g in a['groups']:
            act('[data-region="'+str(g['i'])+'"]')
            assert page.url.endswith('#atlas/'+g['id']),page.url
            assert L('#region-detail h2').inner_text()==g['name']
            assert L('.warm-link').get_attribute('href')=='#elective/'+g['warmup']
            assert L('#region-detail .topic-row>a').evaluate_all("els=>els.map(el=>el.hash.split('/')[1])")==g['ids']
            checklinks()
        act('.atlas-motion')
        page.wait_for_timeout(100)
        def frame():return page.evaluate("document.querySelector('#discovery-sea').toDataURL()")
        paused=frame();page.wait_for_timeout(190);assert paused==frame()
        act('.atlas-motion')
        page.wait_for_timeout(230)
        assert paused!=frame()
        L('[data-region="0"]').focus()
        page.keyboard.press('ArrowRight')
        assert L('[aria-pressed=true][data-region]').get_attribute('data-region')=='1'
        print('OK',track,'v2 migration, 12 island selections, keyboard input, animated/paused frames')
        for t in a['topics']:
            nav('elective/'+t['id'],'.tasksbox')
            assert L('h1').inner_text()==t['title']
            assert L('[data-skill]').count()==3
            assert L('.prep .weekrow').count()==len(t['needs'])
            assert sorted(L('.resource a[target="_blank"]').evaluate_all('els=>els.map(e=>e.href)'))==sorted([data['res'][ref]['url'] for ref in t['refs']]),t['code']
            assert L('.reading .resource').count()==2 and L('.reading .rtype').all_inner_texts().count('影片')==1
            assert L('.project-links>a').count()>=1
            if 'warmup' in t:
                assert L('.lab-card pre').text_content()==t['warmup']['commands']
                assert t['warmup']['task'] in L('.lab-card').inner_text()
                act('.lab-card summary')
                assert L('.lab-card .lab-download').is_visible()
                assert t['warmup']['name'] in files[t['note']+'.md']
            else:assert L('.lab-card').count()==0
            assert tracks['cpp' if track=='python' else 'python']['lang'] not in L('body').inner_text(),t['code']
            checklinks()
        assert stateCheck()==primary
        first=a['topics'][0];nav('branches','.tree-list');assert L('.topic-row').count()==60
        for field in a['fields']:
            L('#x-field').select_option(field['id'])
            assert L('.field-row p').inner_text()==field['question']
            assert page.url.endswith('/'+field['id'])
            assert sorted(L('.tree-list [data-pick]').evaluate_all("els=>els.map(e=>e.dataset.pick)"))==sorted(field['ids'])
        page.reload()
        assert L('#x-field').input_value()=='SF'
        act('[data-x=reset]')
        assert L('.topic-row').count()==60
        L('#x-status').select_option('lab');assert L('.topic-row').count()==12
        act('[data-x=reset]')
        L('#x-query').fill('zzzzzero');assert L('.blank').count()==1
        L('#x-query').fill(first['code']);assert L('.topic-row').count()==1
        act('[data-x=reset]')
        for h in [5,10,15]:
            L('#x-hours').select_option('s'+str(h));assert L('.topic-row').count()==sum(t['h']==h for t in a['topics'])
        act('[data-x=reset]');L('#x-query').fill('RAG' if track=='python' else 'Godot')
        key='rag' if track=='python' else 'godot'
        assert L('[data-pick="'+key+'"]').count()==1
        act('[data-pick="'+key+'"]');assert val()['list']==[key]
        act('.topic-row a[href="#elective/'+key+'"]')
        act('[data-step="0"]');act('[data-step="1"]')
        page.reload()
        assert val()['bits'][key]==3 and L('[data-skill]:checked').count()==2
        export=download('[data-sheet]').decode()
        assert export.count('- [x]')==2 and byid[key]['lab'] in export and byid[key]['trap'] in export
        act('[data-step="2"]')
        assert val()['bits'][key]==7
        next_button=L('.more .topic-row [data-pick]').first
        if next_button.count():
            nxt=next_button.get_attribute('data-pick')
            next_button.click()
            assert val()['list']==[key,nxt] and L('#x-receipt .x-next b').count()==1
            assert L('.more .topic-row [data-pick]').first.get_attribute('class')=='pick-btn'
            next_button.click()
        act('.prep [data-pick]');assert val()['list']==[] and val()['bits'][key]==7
        nav('atlas','.region-map');L('#x-status').select_option('done')
        assert L('.topic-row').count()==1
        nav('library','.resource')
        L('#branch').select_option('x'+str(byid[key]['g']))
        expected=set(ref for t in byid.values() if t['g']==byid[key]['g'] for ref in t['refs'])
        assert L('.resource').count()==len(expected)
        L('#query').fill(byid[key]['code'])
        assert L('.resource').count()==len(byid[key]['refs'])
        act('.resource .save');assert page.evaluate('state.saved.length')==2
        act('a.opt-tag[href="#elective/'+key+'"]')
        L('.prep').wait_for()
        assert L('h1').inner_text()==byid[key]['title']
        print('OK',track,'60 worksheets, resources, notes, tags and searches, task storage, worksheet backup')
        nav('routes','.projects');assert L('.project').count()==15
        firstroute=a['routes'][0]
        act('[data-project="0"]');assert val()['list']==firstroute['ids']
        nav('journey','.journey-list')
        a0,a1=firstroute['ids'][:2]
        act('[data-key="'+a0+'"][data-move=down]');assert val()['list'][:2]==[a1,a0]
        act('[data-key="'+a0+'"][data-move=up]');assert val()['list'][:2]==[a0,a1]
        act('[data-key="'+a1+'"][data-move=remove]');assert a1 not in val()['list']
        nav('routes')
        for i in range(15):
            if L('[data-project="'+str(i)+'"]').count():act('[data-project="'+str(i)+'"]')
        assert sorted(val()['list'])==sorted(byid) and len(val()['list'])==60
        nav('journey')
        for n in [3,5,6,10]:
            act('.x-info .pace')
            L('input[value="'+str(n)+'"]').check()
            act('#prefs [type=submit]')
            hours=page.evaluate('itinerary().map(w=>w.h)')
            assert sum(hours)==sum(t['h'] for t in byid.values())-byid[key]['h']
            assert all(h==n for h in hours[:-1]) and 0<hours[-1]<=n
        planmd=download('[data-action=markdown]').decode()
        assert all(t['code']+' '+t['title'] in planmd for t in byid.values())
        assert stateCheck()==primary
        nav('progress','.tracker')
        backup=json.loads(download('[data-action=export]'))
        assert len(backup['ex']['list'])==60
        page.evaluate('([k,s])=>localStorage.setItem(k,JSON.stringify(s))',[k,original])
        page.reload()
        for invalid in [{'list':['not-existing'],'bits':{}},{'list':[a0,a0],'bits':{}},{'list':[],'bits':{a0:8}},{'list':[],'bits':{'__proto__':7}},None]:
            importProgress({**backup,'ex':invalid},'不是有效')
            assert val()==dict(list=[],bits={})
        importProgress(backup,'已合併')
        assert val()==backup['ex']
        importProgress(original,'已合併');assert val()==backup['ex']
        importProgress(backup,'已合併');assert val()==backup['ex']
        assert stateCheck()==primary
        page.reload();assert val()==backup['ex']
        print('OK',track,'15 presets, queue, time budgets, Markdown, legacy + new JSON backups, invalid imports')
    assert not errors,errors
    browser.close()
