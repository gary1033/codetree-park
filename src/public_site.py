"""Create a static GitHub Pages distribution without reading a learner's vault."""
from html import escape
import base64
import io
import re
import zipfile
from site_config import PUBLIC, ROOT, REPO, SITE, COURSE, VAULT, RELATED
from notes import artifacts

def make_public(tracks, output, load, logo, math_model):
    if not PUBLIC or RELATED or VAULT.name!='CodeTree':
        raise RuntimeError('Public builds must have a clean configuration.')
    notes=artifacts(tracks,math_model)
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
    tools=tools.replace('@@NOTE_COUNT@@',str(sum(path.endswith('.md') for path in notes)))
    tools=tools.replace('@@CANVAS_COUNT@@',str(sum(path.endswith('.canvas') for path in notes)))
    for page,subtitle,desc in [
        ('index.html','程式冒險樂園','Python 森林島、C++ 機械島、數學島、Git 時光島。四座互動地圖共 60 個大區，從數學推導到雙語實作和版本控制，依先修排出每週學習計畫。'),
        ('git.html','Git 時光島','8 大區、32 堂互動課與 8 個實作挑戰。從第一次提交到分支合併、遠端協作與版本交付，透過瀏覽器裡的 Git 練習庫觀察每一步。'),
        ('math.html','數學島','16 大區、48 個方向、144 堂分級課和 64 個專題。逐步推導公式、調參數做實驗，用 Python 與 C++ 編輯程式和驗證測資，搭配診斷、複習與跨島計畫。'),
        ('python.html','Python 森林島','Python 18 個大區，252 堂繁中分級課、18 個整合專題與 84 個延伸案例。從變數和函式走到後端、並行、機器學習與生成式 AI。逐行執行，從名稱連線看物件變化，還能用自己的測資重播改過的程式。'),
        ('cpp.html','C++ 機械島','18 個大區，252 堂分級課、84 個方向專題、18 個整合專題與 102 份本機實作。逐行圖解 C++20 的複本、參考、儲存位置與生命週期，搭配可改寫的程式和測資。')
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
<meta property="og:image:alt" content="程式冒險樂園的 Python 森林島、C++ 機械島、數學島與 Git 時光島">
<meta name="twitter:card" content="summary_large_image">"""
        html=output[page].decode().replace('<meta name="referrer" content="no-referrer">','')
        html=re.sub(r'<title>.*?</title>',lambda _:meta,html,count=1)
        html=html.replace('</style>',load('public_tools.css')+'\n</style>',1)
        html=html.replace('</body>',tools+'\n</body>')
        if 'file:///' in html or 'obsidian://open?vault=CodeTree' not in html:raise ValueError(page)
        output[page]=html.encode('utf-8')
    output['sitemap.xml']=(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
        ''.join(f'  <url><loc>{SITE}{p}</loc></url>\n' for p in ('','python.html','cpp.html','math.html','git.html','steps.html'))+
        '</urlset>\n').encode()
    output['404.html']=f"""<!doctype html>
<html lang="zh-Hant-TW"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>找不到頁面 · CodeTree</title><meta name="robots" content="noindex">
<style>body{{font:17px/1.7 system-ui;text-align:center;color:#173b2d;background:#f6f8f5;padding:14vh 18px}}
img{{width:116px}}a{{display:inline-block;background:#167450;color:white;border-radius:10px;padding:8px 20px;text-decoration:none;margin:4px}}a:last-child{{background:#285eaa}}</style>
<main><img src="{icon}" alt=""><h1>找不到這個景點</h1><p>回到地圖，從島嶼或分支樹重新選課。</p>
<a href="{SITE}">樂園首頁</a><a href="{SITE}python.html#atlas">Python 森林島</a><a href="{SITE}cpp.html#atlas">C++ 機械島</a><a href="{SITE}math.html#map">數學島</a><a href="{SITE}git.html#map">Git 時光島</a></main></html>
""".encode()
