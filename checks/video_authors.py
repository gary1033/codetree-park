# -*- coding: utf-8 -*-
from links import ROOT,cf,sys,json,requests
from catalog import catalog, rows
def author(row):
    k,url,old=row
    try:
        reply=requests.get("https://www.youtube.com/oembed",params={"url":url,"format":"json"},timeout=15).json()
        return k,old,reply['author_name']
    except Exception as ex: return k,old,'?'
exset={k for k,*_ in rows("explore.psv")}
with cf.ThreadPoolExecutor(max_workers=5) as ex:
    for row in ex.map(author,[(k,v["url"],v["author"]) for k,v in catalog().items() if k in exset and 'youtube.com/watch' in v['url']]): print(*row)
