"""Create a static GitHub Pages distribution without reading a learner's vault."""
from html import escape
import base64
import io
import re
import zipfile
from site_config import PUBLIC, ROOT, REPO, SITE, COURSE, VAULT, RELATED
from notes import artifacts

def make_public(tracks, output, load, logo):
    if not PUBLIC or RELATED or VAULT.name!='CodeTree':
        raise RuntimeError('Public builds must have a clean configuration.')
    notes=artifacts(tracks)
    # Rebuild blank worksheets from course sources. Never copy files from a vault.
    pack=io.BytesIO()
    with zipfile.ZipFile(pack,'w',compression=zipfile.ZIP_DEFLATED) as z:
        for path,body in sorted(notes.items()):
            info=zipfile.ZipInfo('CodeTree/'+COURSE+'/'+path,date_time=(2026,12,20,0,0,0))
            if 'file:///' in body or '## 相關筆記' in body:raise ValueError(path)
            z.writestr(info,body.encode('utf-8'),compress_type=zipfile.ZIP_DEFLATED)
    output['CodeTree-Obsidian.zip']=pack.getvalue()
    output['.nojekyll']=b''
    output['cover.png']=(ROOT/'preview'/'CodeTree-Park.png').read_bytes()
    svg=logo[logo.index('<svg'):logo.index('</svg>')+6].replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ',1)
    icon='data:image/svg+xml;base64,'+base64.b64encode(svg.encode()).decode()
    tools=load('public_tools.html').replace('@@REPO@@',REPO).replace('@@SITE@@',SITE).replace('@@COURSE@@',COURSE)
    for page,subtitle,desc in [
        ('index.html','程式冒險樂園','Python 與 C++ 各有 18 個大區、36 條區內支線，合計 168 章繁中課程。在瀏覽器編輯執行程式、自訂測資、看影片，再用自測和作品檢查學習成果。'),
        ('python.html','Python 森林島','Python 84 堂繁中精讀課，逐段讀碼、推演輸出、編輯程式、跑測資和修錯。從物件與函式學到網站、資料工程、機器學習與並行測試，每堂有實作與驗收。'),
        ('cpp.html','C++ 機械島','用 84 章繁中講解和可直接編譯執行的 C++20 範例，從值與參考深入作業系統、效能工程、圖學、遊戲與嵌入式開發。')
    ]:
        title='CodeTree · '+subtitle
        url=SITE+('' if page=='index.html' else page)
        meta=f"""<title>{escape(title)}</title>
<meta name="description" content="{escape(desc)}">
<meta name="referrer" content="no-referrer">
<link rel="canonical" href="{url}">
<link rel="icon" type="image/svg+xml" href="{icon}">
<meta property="og:locale" content="zh_TW">
<meta property="og:type" content="website">
<meta property="og:title" content="{escape(title)}">
<meta property="og:description" content="{escape(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{SITE}cover.png">
<meta property="og:image:alt" content="程式冒險樂園的 Python 森林島與 C++ 機械島">
<meta name="twitter:card" content="summary_large_image">"""
        html=output[page].decode().replace('<meta name="referrer" content="no-referrer">','')
        html=re.sub(r'<title>.*?</title>',lambda _:meta,html,count=1)
        html=html.replace('</style>',load('public_tools.css')+'\n</style>',1)
        html=html.replace('</body>',tools+'\n</body>')
        if 'file:///' in html or 'obsidian://open?vault=CodeTree' not in html:raise ValueError(page)
        output[page]=html.encode('utf-8')
    output['sitemap.xml']=(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
        ''.join(f'  <url><loc>{SITE}{p}</loc></url>\n' for p in ('','python.html','cpp.html'))+
        '</urlset>\n').encode()
    output['404.html']=f"""<!doctype html>
<html lang="zh-Hant-TW"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>找不到頁面 · CodeTree</title><meta name="robots" content="noindex">
<style>body{{font:17px/1.7 system-ui;text-align:center;color:#173b2d;background:#f6f8f5;padding:14vh 18px}}
img{{width:116px}}a{{display:inline-block;background:#167450;color:white;border-radius:10px;padding:8px 20px;text-decoration:none;margin:4px}}a:last-child{{background:#285eaa}}</style>
<main><img src="{icon}" alt=""><h1>找不到這個景點</h1><p>回到地圖，從島嶼或分支樹重新選課。</p>
<a href="{SITE}">樂園首頁</a><a href="{SITE}python.html#atlas">Python 森林島</a><a href="{SITE}cpp.html#atlas">C++ 機械島</a></main></html>
""".encode()
