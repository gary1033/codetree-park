# -*- coding: utf-8 -*-
"""Verify Pages at the project subpath or against the actual public origin.
Only fresh browser contexts and synthetic answers are used. No external study sites are opened.
"""
import base64,gzip,hashlib,io,json,re,sys,threading,zipfile
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import unquote,urlsplit,parse_qs
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
PUBLIC=ROOT/'docs'
sys.path.insert(0,str(ROOT/'src'))
from site_config import SITE,COURSE
prefix=urlsplit(SITE).path
resources={p.relative_to(PUBLIC).as_posix():p.read_bytes() for p in PUBLIC.rglob('*') if p.is_file() and p.name!='.nojekyll'}
assert (PUBLIC/'.nojekyll').is_file()
expected={'index.html','python.html','cpp.html','math.html','git.html','steps.html','404.html','cover.png','sitemap.xml','CodeTree-Park.zip','CodeTree-Obsidian.zip','practice/CodeTree-git.zip'}
expected.update(('practice/CodeTree-math.zip','practice/CodeTree-python-projects.zip','practice/CodeTree-python-coursebook.zip','practice/CodeTree-cpp-coursebook.zip'))
expected.update('practice/CodeTree-'+k+s+'.zip' for k in ('python','cpp') for s in ('','-electives'))
manifest=json.loads((ROOT/'src/runtime/assets.json').read_text('utf-8'))
expected.update({'threads.js','engine/session.html','engine/NOTICES.txt','engine/editor-LICENSE.txt'})
expected.update('engine/'+p for p in manifest)
assert len(manifest)==8 and set(resources)==expected,sorted(set(resources)^expected)

def audit(name,data):
    if name.endswith('.gz'):
        item=manifest[Path(name).name]
        assert len(data)==item['size'] and hashlib.sha256(data).hexdigest()==item['sha256'],name
        if name.endswith('.js.gz'):
            # Emscripten's literal virtual home is not a host home path.
            script=gzip.decompress(data).replace(b'"/home/web_user"',b'"<MEMFS>"')
            audit(name[:-3],script)
        elif name.endswith('.zip.gz'):
            with zipfile.ZipFile(io.BytesIO(gzip.decompress(data))) as z:
                assert z.testzip() is None
                assert all(file.endswith('.py') and not Path(file).is_absolute() and '..' not in Path(file).parts for file in z.namelist())
                assert 'concurrent/futures/thread.py' in z.namelist()
    elif name.endswith('.zip'):
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            assert z.testzip() is None
            for item in z.namelist():
                assert not Path(item).is_absolute() and '..' not in Path(item).parts
                audit(item,z.read(item))
    elif not name.endswith('.png'):
        txt=data.decode('utf8')
        assert not re.search(r'([a-zA-Z]:[\\/]Users[\\/]|file:///|/home/[^ ]+/|\.local\.json|## 相關筆記|BEGIN [A-Z ]*PRIVATE KEY)',txt),name
for k,b in resources.items():audit(k,b)
with zipfile.ZipFile(io.BytesIO(resources['CodeTree-Park.zip'])) as z:
    assert set(z.namelist())=={'index.html','python.html','cpp.html','math.html','git.html','steps.html'}
    assert z.read('index.html')==resources['index.html']
    assert z.read('steps.html')==resources['steps.html']
    for track in ('math','git'):
        page=track+'.html'
        pack=base64.b64encode(resources[f'practice/CodeTree-{track}.zip'])
        assert resources[page].count(b'"pack":""')==1 and pack not in resources[page]
        assert z.read(page)==resources[page].replace(b'"pack":""',b'"pack":"'+pack+b'"',1)
    for track in ('cpp','python'):
        page=track+'.html'
        marker=b'"coursePack":""'
        embedded=base64.b64encode(resources[f'practice/CodeTree-{track}-coursebook.zip'])
        assert resources[page].count(marker)==1 and embedded not in resources[page]
        assert z.read(page)==resources[page].replace(marker,b'"coursePack":"'+embedded+b'"',1)
with zipfile.ZipFile(io.BytesIO(resources['CodeTree-Obsidian.zip'])) as z:
    worksheets=set(z.namelist())
    assert sum(k.endswith('.md') for k in worksheets)==1161
    gitnotes=[k for k in worksheets if '/Git 時光島/' in k]
    assert len(gitnotes)==50
    assert sum(b'git.html#learn/G' in z.read(k) for k in gitnotes)==40
    railway=json.loads(z.read(next(k for k in gitnotes if k.endswith('.canvas'))))
    assert len(railway['nodes'])==8 and len(railway['edges'])==7
    for a,b,edge in zip(railway['nodes'],railway['nodes'][1:],railway['edges']):
        assert (edge['fromNode'],edge['toNode'])==(a['id'],b['id'])
    mathematics=[k for k in worksheets if '/數學島/' in k]
    assert len(mathematics)==226
    assert sum(b'math.html#learn/M' in z.read(k) for k in mathematics)==208
    for lang, count in (('Python',270),('C++',354)):
        graded=[k for k in worksheets if f'/{lang}/09 分級課程/' in k]
        assert len(graded)==count+19+(lang=='C++')
        assert sum(b'#learn/' in z.read(k) and '## 改寫任務' in z.read(k).decode('utf-8') for k in graded)==count
        for label in ('### 加測一組', '> [!info] ', '核對加測結果與推導'):
            assert sum(z.read(k).decode('utf-8').count(label) for k in graded)==count,label
        if lang=='C++':
            assert sum('查這堂用到的 C++ 語法' in z.read(k).decode('utf-8') for k in graded)==354
            syntax = next(k for k in graded if k.endswith('/01 C++ 語法速查.md'))
            assert z.read(syntax).decode('utf-8').count('\n### ')==180
            assert sum('## 我的作品紀錄' in z.read(k).decode('utf-8') for k in graded)==102
            guides=[z.read(k).decode('utf-8') for k in graded if '### 專案讀碼練習' in z.read(k).decode('utf-8')]
            assert len(guides)==102
            assert all(txt.count('> [!tip]- 對照解說')==3 for txt in guides)
            refs=re.findall(r'cpp.html#learn/(C\w+)/native/([123])\)', '\n'.join(guides))
            assert len(refs)==len(set(refs))==306
            assert sum('PowerShell 步驟' in z.read(k).decode('utf-8') for k in graded)==102
            assert sum('### 除錯挑戰' in z.read(k).decode('utf-8') for k in graded)==62
            assert sum('### 專題測試' in z.read(k).decode('utf-8') for k in graded)==102
    assert sum(k.endswith('.canvas') for k in worksheets)==10
    assert all(k.startswith('CodeTree/'+COURSE+'/') for k in worksheets)
    allnotes='\n'.join(z.read(k).decode('utf8') for k in worksheets)
    assert '- [x]' not in allnotes.lower() and allnotes.count('## 一分鐘自測')==122
    assert allnotes.count(SITE)>400
    assert allnotes.count('[編輯執行本章程式](')==168
    for mode in ('replay', 'fix', 'project'):
        links = re.findall(r'python\.html#((?:week|elective)/[\w-]+)/'+mode+r'\)', allnotes)
        assert len(set(links)) == len(links) == 84, mode
    assert allnotes.count('practice/CodeTree-python-projects.zip)') == 84
    assert allnotes.count('python.html#courses/project)') == allnotes.count('python.html#path/project)') == 1
    for label in ('## 觀念精讀', '## 逐段讀碼', '## 除錯練習 · ', '## 實作指引','### 換個條件試試','### 作品逐段拆解'):
        assert allnotes.count(label)==84,label
    for href in re.findall(r'\]\((https://[^)]+)\)',allnotes):
        if href.startswith(SITE):assert href[len(SITE):].split('#')[0] in resources,href
for name in ['README.md','practice/README.md']:
    doc=(ROOT/name).read_text(encoding='utf-8')
    for href in re.findall(r'\]\(([^)]+)\)',doc):
        if href.startswith(SITE):assert (href[len(SITE):].split('#')[0] or 'index.html') in resources,href
        elif href.startswith('#'):assert unquote(href[1:]) in re.findall(r'(?m)^#{1,6} +(.+)$',doc),href
        elif not href.startswith('http'):assert ((ROOT/name).parent/href.split('#')[0]).is_file(),href
print('OK: public artifacts, download contents, README and public note links.')

class SiteHandler(SimpleHTTPRequestHandler):
    def log_message(self,fmt,*args):pass
    def do_GET(self):
        path=urlsplit(self.path).path
        if not path.startswith(prefix):
            self.send_error(404);return
        self.path='/'+path[len(prefix):]
        super().do_GET()
@contextmanager
def server():
    if '--live' in sys.argv:
        yield SITE
        return
    with ThreadingHTTPServer(('127.0.0.1',0),partial(SiteHandler,directory=str(PUBLIC))) as s:
        thread=threading.Thread(target=s.serve_forever,daemon=True)
        thread.start()
        try:yield 'http://127.0.0.1:'+str(s.server_port)+prefix
        finally:s.shutdown();thread.join()

def check_portable(browser):
    # Open the exact Pages ZIP without a server, in a clean profile with the network disabled.
    with TemporaryDirectory() as folder, zipfile.ZipFile(io.BytesIO(resources['CodeTree-Park.zip'])) as z:
        z.extractall(folder)
        ctx=browser.new_context(offline=True,accept_downloads=True,reduced_motion='reduce')
        p=ctx.new_page()
        errors=[]
        p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
        p.on('pageerror',lambda e:errors.append(str(e)))
        for lang in ('cpp','python'):
            path=(Path(folder)/(lang+'.html')).as_uri()
            p.goto(path+'#courses')
            book='CodeTree-'+lang+'-coursebook.zip'
            with p.expect_download() as receipt:
                p.locator('button[data-get-coursebook]').click()
            assert receipt.value.suggested_filename==book
            assert receipt.value.path().read_bytes()==resources['practice/'+book]
            cue='P01B/trace/1/5' if lang=='python' else 'C01C/trace/1/10'
            p.goto(path+'#learn/'+cue)
            p.wait_for_selector('.step-body:not([hidden])')
            assert int(p.locator('[data-position]').input_value())+1==int(cue.split('/')[-1])
            p.locator('[data-act=compare]').click()
            assert p.locator('.step-table .mem-diff').count()==2
            p.locator('[data-act=close]').click()
        p.goto((Path(folder)/'steps.html').as_uri()+'#cpp')
        assert 'C01C' in p.locator('#chapter').text_content()
        p.locator('#visit').click()
        p.wait_for_selector('.step-studio[open] .step-body:not([hidden])')
        assert p.url.endswith('/cpp.html#learn/C01C/trace/1/5')
        p.goto((Path(folder)/'steps.html').as_uri()+'#practice/cpp/shared/C01C')
        assert p.locator('#pr-bindings .pr-same b').all_text_contents()==['S3','S3']
        p.locator('#pr-start').click()
        p.wait_for_selector('.step-studio[open] .step-body:not([hidden])')
        assert p.url.endswith('/cpp.html#learn/C01C/trace/1/9')
        p.locator('[data-act=next]').click()
        assert '38' in p.locator('.step-reason').inner_text()
        p.goto((Path(folder)/'math.html').as_uri()+'#progress')
        with p.expect_download() as receipt:
            p.locator('#practice-pack').click()
        assert receipt.value.suggested_filename=='CodeTree-math.zip'
        assert receipt.value.path().read_bytes()==resources['practice/CodeTree-math.zip']
        p.goto((Path(folder)/'git.html').as_uri()+'#learn/G01')
        p.locator('#try-command').click()
        assert 'main' in p.locator('#repo .state-title').inner_text()
        with p.expect_download() as receipt:
            p.locator('#git-pack').click()
        assert receipt.value.suggested_filename=='CodeTree-git.zip'
        assert receipt.value.path().read_bytes()==resources['practice/CodeTree-git.zip']
        assert not errors,errors
        ctx.close()
    print('OK: all four course downloads from the published offline ZIP without network access.')

def test(base):
    browser=pw.chromium.launch(headless=True)
    ctx=browser.new_context(accept_downloads=True,reduced_motion='reduce',viewport={'width':1366,'height':820})
    p=ctx.new_page()
    requested=[]
    p.on('request',lambda r:requested.append(r.url))
    p.set_default_timeout(5500)
    if base == SITE:
        # A cold navigation transfers the full lesson text and embedded editor.
        p.set_default_navigation_timeout(45000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') and not r.url.startswith(base) else None)
    L=p.locator
    def click(s):L(s).first.click()
    def download(s):
        with p.expect_download(timeout=25000) as d:click(s)
        assert not d.value.failure()
        return d.value.path().read_bytes()
    def note_link():
        target=urlsplit(L('#book-open').get_attribute('href'))
        assert target.scheme=='obsidian' and target.netloc=='open'
        return parse_qs(target.query)
    for k,body in sorted(resources.items()):
        res=ctx.request.get(base+k,timeout=120000 if k.endswith('.gz') else 45000)
        assert res.status==200 and res.body()==body,(k,res.status,len(body),len(res.body()))
    print('OK:',base,len(resources),'published files match the build byte for byte.')
    p.goto(base)
    assert p.title()=='CodeTree · 程式冒險樂園'
    click('.notebook')
    assert '1161 份筆記與 10 張 Canvas' in L('[data-archive="CodeTree-Obsidian.zip"]').inner_text()
    for name in ['CodeTree-Park.zip','CodeTree-Obsidian.zip']:
        assert download('[data-archive="'+name+'"]')==resources[name]
    q=note_link()
    assert q['vault']==['CodeTree'] and 'CodeTree/'+q['file'][0]+'.md' in worksheets
    click('#notebooks summary')
    L('#book-vault').fill('Workshop')
    L('#book-folder').fill('../private')
    assert not L('#book-open').get_attribute('href')
    L('#book-folder').fill('編程課/筆記')
    click('#book-save')
    assert note_link()['file'][0].startswith('編程課/筆記/')
    p.keyboard.press('Escape')
    assert not L('#notebooks').is_visible()
    click('.course.math-park .ticket')
    click('[data-num="13"]')
    click('#ct-links a')
    click('.trailhead a[href^="obsidian:"]')
    q=note_link()
    assert q['vault']==['Workshop'] and q['file'][0].endswith('/數學島/14 線性代數/00 線性代數'),q
    click('#book-close')
    p.goto(base+'math.html#progress')
    assert download('#practice-pack')==resources['practice/CodeTree-math.zip']
    p.goto(base)
    click('.course.git-park .ticket')
    assert L('.git-map .station').count()==8
    click('[data-area="05"]')
    click('.area-sheet [href="#learn/G21"]')
    click('#notelink')
    q=note_link()
    assert q['vault']==['Workshop'] and '/Git 時光島/05 合流廣場/G21 ' in q['file'][0],q
    assert 'CodeTree/'+COURSE+'/'+q['file'][0].split('/',2)[2]+'.md' in worksheets
    click('#book-close')
    gitpack='practice/CodeTree-git.zip'
    assert L('#git-pack').get_attribute('href')==gitpack and base+gitpack not in requested
    assert download('#git-pack')==resources[gitpack]
    p.goto(base)
    click('#guide')
    click('.guides .git-park .express')
    p.wait_for_url(base+'git.html#lab')
    L('#scene').wait_for()
    print('OK: Git map, lesson, notebook, download and practice entry.')
    for lang in ('python','cpp'):
        p.set_viewport_size(dict(width=1280,height=820))
        local=ROOT/(lang+'.html')
        if not local.is_file():local=PUBLIC/(lang+'.html')
        p.goto(local.as_uri()+'#week/1')
        L('[data-bit="0"]').first.check()
        p.goto(local.as_uri()+'#atlas')
        click('.warm-link')
        click('.prep [data-pick]')
        L('[data-step="0"]').check()
        p.goto(local.as_uri()+'#progress')
        backup=download('[data-action="export"]')
        saved=json.loads(backup)
        assert saved['masks'][0]==1 and len(saved['ex']['list'])==1
        p.goto(base)
        click('#guide')
        click('.guides .'+lang+' .express')
        url=base+lang+'.html'
        p.wait_for_url(url+'#atlas')
        assert L('.region-key').count()==12
        assert p.evaluate('state.ex.list.length===0 && state.masks.every(n=>n===0)')
        assert download('.lab-download')==resources['practice/CodeTree-'+lang+'-electives.zip']
        click('.warm-link')
        click('.prep .obs-link')
        q=note_link()
        assert q['vault']==['Workshop'] and q['file'][0].startswith('編程課/筆記/')
        assert 'CodeTree/'+COURSE+'/'+q['file'][0].split('/',2)[2]+'.md' in worksheets
        click('#book-close')
        p.goto(url+'#courses')
        book='practice/CodeTree-'+lang+'-coursebook.zip'
        link='a[data-get-coursebook]'
        assert L(link).get_attribute('href')==book and base+book not in requested
        assert download(link)==resources[book]
        if lang=='cpp':
            for dest,expected in [('courses','00 C++ 分級課程索引'),('terms/syntax','01 C++ 語法速查'),
                                  ('learn/C01D','C01D 值與參考 · 方向專題')]:
                p.goto(url+'#'+dest)
                click('.unit-breadcrumb a[href^="obsidian://open"]')
                q = note_link()
                assert q['vault']==['Workshop']
                assert q['file'][0].startswith('編程課/筆記/C++/09 分級課程/') and q['file'][0].endswith('/'+expected),q
                assert 'CodeTree/'+COURSE+'/'+q['file'][0].split('/',2)[2]+'.md' in worksheets
                click('#book-close')
        p.goto(url+'#progress')
        L('#file').set_input_files(dict(name='progress.json',mimeType='application/json',buffer=backup))
        p.wait_for_function('state.masks[0]===1 && state.ex.list.length===1')
        p.reload()
        assert p.evaluate('state.ex')==saved['ex']
        assert download('#pack')==resources['practice/CodeTree-'+lang+'.zip']
        p.goto(url+'#review/'+('schedule' if lang=='python' else 'physics'))
        click('[data-guess]')
        L('.recall-answer').wait_for()
        p.set_viewport_size(dict(width=390,height=844))
        p.goto(url+'#routes/11')
        L('#p-11[aria-current="location"]').wait_for()
        p.goto(url+'#atlas')
        click('#obs')
        L('#notebooks').wait_for()
        assert L('#notebooks').evaluate('el=>el.scrollWidth<=el.clientWidth+1')
        click('#book-close')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        print('OK:',lang,'map, downloads, Obsidian target, local JSON import and persistence, self-check and mobile routes.')
    assert not errors,errors
    ctx.close()
    check_portable(browser)
    browser.close()

with sync_playwright() as pw, server() as url:
    test(url)
