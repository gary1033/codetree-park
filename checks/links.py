# -*- coding: utf-8 -*-
"""Run from workspace root. Tests public teaching pages only. Requires requests."""
import concurrent.futures as cf, html, re, sys, json, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'src'))
from catalog import catalog, ROOT
import requests

def check(pair):
    key,r=pair
    url=r['url']
    yt='www.youtube.com/watch' in url
    for n in range(2):
        try:
            page=requests.get('https://www.youtube.com/oembed' if yt else url,
                              params=dict(format='json',url=url) if yt else None,timeout=14,
                              headers={} if 'doc.qt.io/' in url else {'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.0.0 Safari/537.36'})
            text=page.content.decode('utf-8','replace')
            tag=re.search(r'<title[^>]*>(.*?)</title>',text,flags=re.I|re.S)
            title=page.json()['title'] if yt else (html.unescape(tag[1]).strip() if tag else '')
            desc=' '.join(title.split())[:145]
            result=(key,page.status_code,desc,url,page.url)
            if page.status_code==200 and title: return result
        except Exception as e:
            result=(key,0,str(e)[:120],url,None)
        time.sleep(.6)
    return result

if __name__=='__main__':
    with cf.ThreadPoolExecutor(max_workers=7) as ex:
        results=list(ex.map(check,catalog().items()))
    for row in results: print(*row[:3])
    folder=ROOT/'.artifacts'
    folder.mkdir(exist_ok=True)
    (folder/'links.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),'utf-8')
    print(len(results),'links, not confirmed:',[key for key,status,t,*_ in results if status!=200 or not t])
