# -*- coding: utf-8 -*-
"""Verify the standalone local pages directly, with no web server or network."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
from urllib.request import url2pathname
from playwright.sync_api import sync_playwright
import re,sys

root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'src'))
from pathways import make_data
from classroom import attach_lessons
from site_config import SITE
from reader_sources import public_notes, reader_targets

tracks={name:attach_lessons(make_data(name)) for name in ('python','cpp')}
docs=public_notes()
targets=reader_targets(docs)

fragments={}
for name,d in tracks.items():
    a=d['atlas']
    valid={'','tree','list','atlas','quiz','progress','library','journey','branches','routes','review'}
    valid.update(f'week/{n}' for n in range(1,len(d['weeks'])+1))
    valid.update(f'tree/{n}' for n in range(len(d['branches'])))
    valid.update(f'routes/{n}' for n in range(len(a['routes'])))
    valid.update(('map','map/panorama'))
    for land in d['trails']['lands']:
        valid.add('map/near-'+land['id'])
        for part in range(len(land['parts'])+1):
            route='region-'+land['id']+('-'+str(part) if part else '')
            valid.update(('map/'+route, 'map/plan-'+route))
    valid.update('map/land-'+str(i) for i in range(1,5))
    valid.update('map/block-'+str(b['i']) for b in d['branches'])
    valid.update('map/zone-'+g['id'] for g in a['groups'])
    for c in d['trails']['stations']:
        valid.update(('map/world/'+c,'map/pre-'+c+'/'+c))
    for r in d['trails']['routes']:
        valid.update(('map/'+r['id'],'map/plan-'+r['id']))
    for page,key in [('atlas','groups'),('elective','topics'),('review','topics'),('branches','fields')]:
        valid.update(page+'/'+item['id'] for item in a[key])
    classes = [p for p in valid if p.startswith(('week/','elective/'))]
    valid.update(p+'/run' for p in classes)
    valid.update(('courses','terms','path/all'))
    valid.update(route+'/'+land['id'] for route in ('courses','path','terms') for land in d['trails']['lands'])
    for uid in d['coursebook']:
        valid.add('path/'+uid)
        valid.update('learn/'+uid+suffix for suffix in ('','/run','/task','/predict','/replay'))
    if name=='cpp':
        valid.update(('courses/projects', 'courses/native', 'terms/syntax'))
        valid.update('terms/syntax/'+w for w in d['cppSyntax'])
        for uid,u in d['coursebook'].items():
            valid.add('terms/syntax/'+uid)
            valid.update('terms/syntax/'+uid+'/'+w for _,w in u['syntax']+u['answerSyntax'])
            valid.update('learn/'+uid+'/syntax/'+w for _,w in u['syntax']+u['answerSyntax'])
        valid.update('courses/native/'+land['id'] for land in d['trails']['lands'])
        valid.update('terms/'+uid for uid in d['coursebook'])
        valid.update('learn/'+uid+'/native' for uid in d['coursebook'])
        valid.update(f'learn/{uid}/native/{n}' for uid in d['coursebook'] for n in range(1,4))
    if name=='python':
        valid.update(p+'/replay' for p in classes)
        valid.update(p+'/fix' for p in classes)
        valid.update(p+'/project' for p in classes)
    from steps.sheets import routes,complete
    guides=complete(name)
    for key,route in routes(d).items():
        g=guides[key]
        valid.update(f"{route}/trace/{g['index']+1}/{n}" for n in (1,g['at'],g['at']+1) if n>0)
    fragments[name]=valid
    assert all(r['url'] in docs[d['names']['resNote']+'.md'] for r in d['res'].values())
from maths import catalog
zones, math_units=catalog()
available={'map','guide','symbols','projects','catalog','diagnosis','diagnosis/review','progress','plan'}
available.update(path+z['id'] for z in zones for path in ('area/','plan/area-','diagnosis/','projects/','guide/','catalog/','map/'))
available.update('learn/'+k+suffix for k in math_units for suffix in
                 ('','/read','/proof','/lab','/run','/quiz','/task','/project','/run/python','/run/cpp','/task/python','/task/cpp'))
available.update(f'learn/{k}/proof/{n}' for k,u in math_units.items() for n in range(1,len(u['steps'])+1))
available.update('guide/'+u['area']+'/'+k[1:3] for k,u in math_units.items() if u['group'])
from studios.paths import ROUTES
available.update('plan/route-'+str(i).zfill(2) for i in range(1,9))
available.update(f'plan/route-{i:02}' for i,_,_,_ in ROUTES.values())
available.update('plan/'+k for k in ['all',*math_units])
fragments['math']=available
from gitisle import regions as git_regions, UNITS as git_units
fragments['git']={'map','guide','catalog','progress','lab'}
fragments['git'].update('area/'+r['id'] for r in git_regions())
fragments['git'].update('learn/'+u['id'] for u in git_units)
from studios import TRACKS,course
for track in TRACKS:
    notes=course(track)
    fragments[track]={'map','guide','catalog','progress','lab'}
    fragments[track].update('area/'+a['id'] for a in notes['areas'])
    fragments[track].update(page+key for key in notes['units'] for page in ('learn/','lab/'))
    available.add('plan/'+track+'-all')
    available.update('plan/'+k for k in notes['units'])
fragments['steps']={'python','copy','cpp','reference','practice/python','practice/cpp'}
fragments['reader']={urlsplit(url).fragment for url in targets}
def validate(href):
    link=urlsplit(href)
    if href.startswith('#'):
        assert unquote(link.fragment) in re.findall(r'(?m)^#{1,6} +(.+)$',readme),href
        return
    assert link.scheme in ('','file') and not link.netloc,href
    path=(Path(url2pathname(link.path)) if link.scheme else root/unquote(link.path)).resolve()
    assert path.is_relative_to(root) and path.is_file(),path
    if link.fragment:
        assert path.suffix=='.html' and link.fragment in fragments[path.stem],href
readme=(root/'README.md').read_text(encoding='utf-8-sig')
manual=[url for url in re.findall(r'\]\(([^)]+)\)',readme) if not url.startswith('http')]
links=[url[len(SITE):] for doc in docs.values() for url in re.findall(r'\]\((https://[^)]+)\)',doc) if url.startswith(SITE)]
assert len(links)>10000
for url in set(manual+links):validate(url)
print(f'OK: {len(manual)} README links, {len(links)} handout links, all fragments match the relevant track.')

for page_name in ('index',*fragments):
    assert (root/(page_name+'.html')).is_file(),page_name

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    profile=browser.new_context(offline=True,accept_downloads=True,reduced_motion='reduce')
    page=profile.new_page()
    page.set_default_timeout(4700)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    L=page.locator
    def download(css,zipname):
        with page.expect_download() as task:L(css).first.click()
        dl=task.value
        assert dl.suggested_filename==zipname and dl.path().read_bytes()==(root/'practice'/zipname).read_bytes()
    for name,d in tracks.items():
        a=d['atlas']
        page.goto((root/'index.html').as_uri())
        L('#guide').click()
        if L('.guide-choice').is_visible():
            L('.guide-choice label').nth(0 if name=='python' else 1).click()
        L('.guides .'+name+' .express').click()
        url=(root/(name+'.html')).as_uri()
        page.wait_for_url(url+'#atlas')
        download('#pack','CodeTree-'+name+'.zip')
        download('.lab-download','CodeTree-'+name+'-electives.zip')
        L('.warm-link').click()
        L('.prep [data-pick]').click()
        L('[data-step="0"]').check()
        page.reload()
        assert L('.prep [data-pick]').get_attribute('aria-pressed')=='true'
        assert L('[data-step="0"]').is_checked()
        for i,project in enumerate(a['routes']):
            page.set_viewport_size(dict(width=390,height=844) if i%2 else dict(width=1366,height=768))
            if i in (4,11,14):page.goto('about:blank')  # cold starts from a note, not just hash changes
            page.goto(url+'#routes/'+str(i))
            sel=f'#p-{i}[aria-current="location"]'
            L(sel).wait_for()
            assert L(sel+' h2').inner_text()==project['title']
            assert L(sel).evaluate("el=>document.activeElement===el&&el.getBoundingClientRect().top<innerHeight&&el.getBoundingClientRect().bottom>0")
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            L(sel+' .topic-link').first.click()
            L('.tasksbox').wait_for()
            assert L('.crumb a').first.get_attribute('href')=='#routes/'+str(i)
            L('.crumb a').first.click()
            L(sel).wait_for()
        page.goto(url+'#routes')
        page.wait_for_function("document.querySelectorAll('.project').length===15&&!document.querySelector('.project[aria-current]')")
        L('#p-12 .topic-link').last.click()
        L('.tasksbox').wait_for()
        L('.crumb a').first.click()
        L('#p-12[aria-current="location"]').wait_for()
        cue='P01B/trace/1/5' if name=='python' else 'C01C/trace/1/10'
        page.goto(url+'#learn/'+cue)
        L('.step-body:not([hidden])').wait_for()
        assert int(L('[data-position]').input_value())+1==int(cue.split('/')[-1])
        L('[data-act=compare]').click()
        assert L('.step-table .mem-diff').count()==2
        L('[data-act=close]').click()
        page.goto(url+'#courses')
        download('[data-get-coursebook]', 'CodeTree-'+name+'-coursebook.zip')
        page.goto(url+('#learn/C01A/replay' if name=='cpp' else '#learn/P01A/replay'))
        L('.replay[open]').wait_for()
        if name=='cpp':
            page.goto(url+'#courses/native/basics')
            with page.expect_download() as task:
                L('[data-get-native=ledger]').click()
            from course_pack import workshop_pack
            assert task.value.path().read_bytes()==workshop_pack('ledger',d['workshops']['ledger'])
            page.goto(url+'#learn/C01D/native/1')
            L('.native-question').wait_for()
            assert '收據' in L('.native-question').text_content()
            L('[data-reading-next]').click()
            assert page.url.endswith('#learn/C01D/native/2')
            L('[data-reading-context]').click()
            assert L('.reading-mark').count()==9
            page.goto(url+'#learn/C01D')
            L('[data-build-check="1"]').check()
            page.reload()
            assert L('[data-build-check="1"]').is_checked()
        print('OK:',name,'offline downloads, graded lessons, saved state, 15 deep links and returns on narrow and wide screens.')
    page.goto((root/'steps.html').as_uri()+'#copy')
    L('#next').click()
    assert 'O5' in L('#paper').text_content()
    L('#visit').click()
    L('[data-lab=diagram]').wait_for()
    assert page.url.endswith('/python.html#learn/P01B/run')
    page.goto((root/'steps.html').as_uri()+'#practice/python/shared/P01C')
    assert L('#pr-code').text_content()=='P01C'
    L('#pr-reveal').click()
    assert 'trial[0]' in L('#pr-why').inner_text()
    L('#pr-start').click()
    L('.step-studio[open] .step-body:not([hidden])').wait_for()
    assert page.url.endswith('/python.html#learn/P01C/trace/1/6')
    L('[data-act=next]').click()
    assert 'trial[0]' in L('.step-changes').inner_text()
    page.goto((root/'steps.html').as_uri()+'#cpp')
    assert 'C01C' in L('#chapter').text_content()
    L('#visit').click()
    L('.step-studio[open] .step-body:not([hidden])').wait_for()
    assert page.url.endswith('/cpp.html#learn/C01C/trace/1/5')
    page.goto((root/'steps.html').as_uri()+'#practice/cpp/shared/C01C')
    assert L('#pr-bindings .pr-same b').all_text_contents()==['S3','S3']
    L('#pr-start').click()
    L('.step-studio[open] .step-body:not([hidden])').wait_for()
    assert page.url.endswith('/cpp.html#learn/C01C/trace/1/9')
    L('[data-act=next]').click()
    assert '38' in L('.step-reason').inner_text()
    math_url=(root/'math.html').as_uri()
    page.goto(math_url+'#learn/M38D/proof/2')
    L('.proof-drawing svg').first.wait_for()
    assert L('#step-label').text_content()=='2 / 3'
    assert L('.calc .katex-mathml math[display="block"]').count()==3
    assert L('.proof-out b').text_content()=='2'
    assert page.evaluate("""async()=>{
      const fonts=[...document.fonts].filter(f=>f.family.includes('KaTeX'));
      await Promise.all(fonts.map(f=>f.load()));
      return fonts.length>=20&&fonts.every(f=>f.status==='loaded')
    }""")
    L('#play-proof').click()
    L('#next-line').click()
    assert L('.current-line .line-reason').is_visible()
    page.goto(math_url+'#symbols')
    L('#symbol-query').fill('∂')
    assert L('.symbol-card h2').all_text_contents()==['偏微分']
    page.goto(math_url+'#progress')
    download('#practice-pack','CodeTree-math.zip')
    print('OK: math proof bookmarks, offline fonts, MathML, follow mode, symbols and exercise download.')
    page.goto((root/'git.html').as_uri()+'#learn/G01')
    L('#try-command').click()
    assert 'main' in L('#repo .state-title').inner_text()
    download('#git-pack','CodeTree-git.zip')
    for track in TRACKS:
        key=course(track)['focus']
        page.goto((root/(track+'.html')).as_uri()+'#learn/'+key)
        L('#check').wait_for()
        download('#pack','CodeTree-'+track+'.zip')
    assert not errors,errors
    browser.close()
