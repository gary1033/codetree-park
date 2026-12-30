# -*- coding: utf-8 -*-
"""Verify Pages at the project subpath or against the actual public origin.
Only fresh browser contexts and synthetic answers are used. No external study sites are opened.
"""
import base64,gzip,hashlib,io,json,re,sys,threading,zipfile
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote,urlsplit
from playwright.sync_api import expect, sync_playwright

ROOT=Path(__file__).resolve().parents[1]
PUBLIC=ROOT/'docs'
sys.path.insert(0,str(ROOT/'src'))
from site_config import SITE
from reader_sources import public_notes, reader_targets
prefix=urlsplit(SITE).path
resources={p.relative_to(PUBLIC).as_posix():p.read_bytes() for p in PUBLIC.rglob('*') if p.is_file() and p.name!='.nojekyll'}
assert (PUBLIC/'.nojekyll').is_file()
expected={'index.html','python.html','cpp.html','math.html','git.html','steps.html','404.html','cover.png','sitemap.xml','reader.html','practice/CodeTree-git.zip'}
studios={'sql':('SQL 資料島','S'),'web':('Web 前端島','W'),'cpu':('CPU 晶片島','H'),
         'os':('OS 調度島','O'),'net':('Net 通訊島','N'),'algo':('Algo 演算島','D'),'ml':('AI 智慧島','L')}
expected.update(t+'.html' for t in studios)
expected.update('practice/CodeTree-'+t+'.zip' for t in studios)
expected.update(('practice/CodeTree-math.zip','practice/CodeTree-python-projects.zip','practice/CodeTree-python-coursebook.zip','practice/CodeTree-cpp-coursebook.zip'))
expected.update('practice/CodeTree-'+k+s+'.zip' for k in ('python','cpp') for s in ('','-electives'))
def reader_bundle():
    """Accept only the chunks named in the reader's own versioned directories."""
    from reader import ISLANDS
    def script(name, version=None):
        key='reader/'+name+'.js'
        expected.add(key)
        data=resources[key]
        if version is not None:
            assert hashlib.sha256(data).hexdigest()[:12]==version,key
        return data

    def entry(name, version=None):
        data=script(name,version).decode('utf8')
        header=f'CodeTreeLibrary["{name}"]='
        assert data.startswith(header) and data.endswith(';\n'),name
        return json.loads(data[len(header):-2])

    index=entry('index')
    script('formulas',index['formulas'])
    assert index['islands'].keys()==ISLANDS.keys()
    for track,meta in index['islands'].items():
        group=entry(track,meta['version'])
        assert len(group['entries'])==meta['count']
        assert set(group['parts'])=={item['part'] for item in group['entries']}
        for part,version in group['parts'].items():
            assert re.fullmatch(track+r'-[0-9]{2,}',part),part
            data=gzip.decompress(base64.b64decode(entry(part,version),validate=True))
            audit('reader/'+part+'.json',data)
            keys=[item['key'] for item in group['entries'] if item['part']==part]
            assert list(json.loads(data))==keys,part
            for key in keys:
                yield f'reader.html#read/{track}/{key}'

manifest=json.loads((ROOT/'src/runtime/assets.json').read_text('utf-8'))
expected.update({'threads.js','engine/session.html','engine/NOTICES.txt','engine/editor-LICENSE.txt'})
expected.update('engine/'+p for p in manifest)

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
        # sql.js uses the same fixed Emscripten in-memory home as the Python/C++ engines.
        if name=='sql.html':
            virtual_home=r'\"/home/web_user\"'
            assert txt.count(virtual_home)==2
            txt=txt.replace(virtual_home,'"<MEMFS>"')
        assert not re.search(r'([a-zA-Z]:[\\/]Users[\\/]|file:///|/home/[^ ]+/|\.local\.json|## 相關筆記|BEGIN [A-Z ]*PRIVATE KEY)',txt),name
reader_urls=list(reader_bundle())
assert len(manifest)==8 and set(resources)==expected,sorted(set(resources)^expected)
for k,b in resources.items():audit(k,b)
for name,data in resources.items():
    if name.endswith('.html'):
        assert b'obsidian://' not in data and b'data-archive=' not in data,name
for track in ('math','git',*studios):
    page=track+'.html'
    pack=base64.b64encode(resources[f'practice/CodeTree-{track}.zip'])
    assert resources[page].count(b'"pack":""')==1 and pack not in resources[page]
for track in ('cpp','python'):
    page=track+'.html'
    marker=b'"coursePack":""'
    embedded=base64.b64encode(resources[f'practice/CodeTree-{track}-coursebook.zip'])
    assert resources[page].count(marker)==1 and embedded not in resources[page]

def check_handouts(worksheets):
    assert sum(k.endswith('.md') for k in worksheets)==1504
    gitnotes=[k for k in worksheets if k.startswith('Git 時光島/')]
    assert len(gitnotes)==50
    assert sum('git.html#learn/G' in worksheets[k] for k in gitnotes)==40
    railway=json.loads(worksheets[next(k for k in gitnotes if k.endswith('.canvas'))])
    assert len(railway['nodes'])==8 and len(railway['edges'])==7
    for a,b,edge in zip(railway['nodes'],railway['nodes'][1:],railway['edges']):
        assert (edge['fromNode'],edge['toNode'])==(a['id'],b['id'])
    for track,(name,letter) in studios.items():
        group=[k for k in worksheets if k.startswith(name+'/')]
        assert len(group)==50,track
        links=track+'.html#learn/'+letter
        assert sum(links in worksheets[k] for k in group)==40,track
        graph=json.loads(worksheets[next(k for k in group if k.endswith('.canvas'))])
        assert len(graph['nodes'])==8 and len(graph['edges'])==7
    mathematics=[k for k in worksheets if k.startswith('數學島/')]
    assert len(mathematics)==226
    assert sum('math.html#learn/M' in worksheets[k] for k in mathematics)==208
    for lang, count in (('Python',270),('C++',354)):
        graded=[k for k in worksheets if k.startswith(f'{lang}/09 分級課程/')]
        assert len(graded)==count+19+(lang=='C++')
        assert sum('#learn/' in worksheets[k] and '## 改寫任務' in worksheets[k] for k in graded)==count
        for label in ('### 加測一組', '> [!info] ', '核對加測結果與推導'):
            assert sum(worksheets[k].count(label) for k in graded)==count,label
        if lang=='C++':
            assert sum('查這堂用到的 C++ 語法' in worksheets[k] for k in graded)==354
            syntax = next(k for k in graded if k.endswith('/01 C++ 語法速查.md'))
            assert worksheets[syntax].count('\n### ')==180
            assert sum('## 我的作品紀錄' in worksheets[k] for k in graded)==102
            guides=[worksheets[k] for k in graded if '### 專案讀碼練習' in worksheets[k]]
            assert len(guides)==102
            assert all(txt.count('> [!tip]- 對照解說')==3 for txt in guides)
            refs=re.findall(r'cpp.html#learn/(C\w+)/native/([123])\)', '\n'.join(guides))
            assert len(refs)==len(set(refs))==306
            assert sum('PowerShell 步驟' in worksheets[k] for k in graded)==102
            assert sum('### 除錯挑戰' in worksheets[k] for k in graded)==62
            assert sum('### 專題測試' in worksheets[k] for k in graded)==102
    assert sum(k.endswith('.canvas') for k in worksheets)==17
    allnotes='\n'.join(worksheets[k] for k in worksheets)
    assert 'file:///' not in allnotes and '## 相關筆記' not in allnotes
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

worksheets=public_notes()
check_handouts(worksheets)
targets=reader_targets(worksheets)
assert len(reader_urls)==len(targets) and set(reader_urls)==targets.keys()
for name in ['README.md','practice/README.md']:
    doc=(ROOT/name).read_text(encoding='utf-8')
    for href in re.findall(r'\]\(([^)]+)\)',doc):
        if href.startswith(SITE):
            target=href[len(SITE):]
            assert (target.split('#')[0] or 'index.html') in resources,href
            if target.startswith('reader.html#read/'):
                assert target.split('?')[0] in targets,href
        elif href.startswith('#'):assert unquote(href[1:]) in re.findall(r'(?m)^#{1,6} +(.+)$',doc),href
        elif not href.startswith('http'):assert ((ROOT/name).parent/href.split('#')[0]).is_file(),href
print('OK: public artifacts, practice downloads, README and reader handout links.')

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
    def reader_link(selector, path_prefix, suffix=''):
        link=L(selector)
        candidates=[url for url,name in targets.items() if name.startswith(path_prefix) and name.endswith(suffix)]
        assert candidates,(path_prefix,suffix)
        # Hash navigation can replace an existing link after the click resolves.
        if len(candidates)==1:
            expect(link).to_have_attribute('href',candidates[0])
        else:
            expect(link).to_have_attribute('href',re.compile('^reader\\.html#read/'))
        url=link.get_attribute('href')
        assert url in candidates,(p.url,selector,url)
        assert link.get_attribute('target') in (None,'','_self')
        return url
    for k,body in sorted(resources.items()):
        res=ctx.request.get(base+k,timeout=120000 if k.endswith('.gz') else 45000)
        assert res.status==200 and res.body()==body,(k,res.status,len(body),len(res.body()))
    print('OK:',base,len(resources),'published files match the build byte for byte.')
    p.goto(base)
    assert p.title()=='CodeTree · 程式冒險樂園'
    assert L('.notebook').get_attribute('href')=='reader.html'
    click('.notebook')
    p.wait_for_url(re.compile(re.escape(base+'reader.html')+r'(?:#.*)?$'))
    L('#shelf').wait_for()
    p.goto(base)
    click('.course.math-park .ticket')
    click('[data-num="13"]')
    click('#ct-links a')
    reader_link('.trailhead a[href^="reader.html#"]','數學島/14 線性代數/00 線性代數.md')
    p.goto(base+'math.html#progress')
    assert download('#practice-pack')==resources['practice/CodeTree-math.zip']
    p.goto(base)
    click('.course.git-park .ticket')
    expect(L('.git-map .station')).to_have_count(8)
    click('[data-area="05"]')
    click('.area-sheet [href="#learn/G21"]')
    reader_link('#notelink','Git 時光島/05 合流廣場/G21 ')
    gitpack='practice/CodeTree-git.zip'
    assert L('#git-pack').get_attribute('href')==gitpack and base+gitpack not in requested
    assert download('#git-pack')==resources[gitpack]
    p.goto(base)
    click('#guide')
    click('.guides .git-park .express')
    p.wait_for_url(base+'git.html#lab')
    L('#scene').wait_for()
    for track,(name,letter) in studios.items():
        p.goto(base)
        click('.course.'+track+'-park .ticket')
        expect(L('.isle-map .station')).to_have_count(8)
        click('[data-area="01"]')
        click('[href="#learn/'+letter+'01"]')
        note=targets[f'reader.html#read/{track}/{letter}01']
        assert note.startswith(name+'/01 ') and '/'+letter+'01 ' in note,note
        reader_link('#notelink',note)
        pack=f'practice/CodeTree-{track}.zip'
        assert L('#pack').get_attribute('href')==pack and base+pack not in requested
        assert download('#pack')==resources[pack]
        p.goto(base)
        click('#guide')
        click('.guides .'+track+'-park .express')
        p.wait_for_url(base+track+'.html#lab')
        L('#lab-unit').wait_for()
    print('OK: Git and seven studio maps, lessons, reader links, downloads and practice entries.')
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
        expect(L('.region-key')).to_have_count(12)
        assert p.evaluate('state.ex.list.length===0 && state.masks.every(n=>n===0)')
        assert download('.lab-download')==resources['practice/CodeTree-'+lang+'-electives.zip']
        click('.warm-link')
        folder='Python/' if lang=='python' else 'C++/'
        reader_link('.prep .obs-link',folder)
        p.goto(url+'#courses')
        book='practice/CodeTree-'+lang+'-coursebook.zip'
        link='a[data-get-coursebook]'
        assert L(link).get_attribute('href')==book and base+book not in requested
        assert download(link)==resources[book]
        if lang=='cpp':
            for dest,expected in [('courses','00 C++ 分級課程索引'),('terms/syntax','01 C++ 語法速查'),
                                  ('learn/C01D','C01D 值與參考 · 方向專題')]:
                p.goto(url+'#'+dest)
                reader_link('.unit-breadcrumb a[href^="reader.html#"]','C++/09 分級課程/','/'+expected+'.md')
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
        target=reader_link('#obs',folder)
        click('#obs')
        p.wait_for_url(base+target)
        L('#article.prose').wait_for()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        print('OK:',lang,'map, downloads, reader link, local JSON import and persistence, self-check and mobile routes.')
    assert not errors,errors
    ctx.close()
    browser.close()

with sync_playwright() as pw, server() as url:
    test(url)
