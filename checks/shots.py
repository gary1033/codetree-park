# -*- coding: utf-8 -*-
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
root=Path(__file__).resolve().parents[1]
out=root/'.artifacts/screenshots'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    page=browser.new_page()
    page.on("pageerror",lambda e:print('ERROR',e))
    for entry in sys.argv[1:] or ['1440x960:index','1440x960:python','1440x960:cpp']:
        wh,text=entry.split(':')
        name,_,frag=text.partition('#')
        w,h=map(int,wh.split('x'))
        page.set_viewport_size(dict(width=w,height=h))
        page.goto((root/(name+'.html')).as_uri()+'#'+frag)
        page.wait_for_load_state('networkidle')
        page.evaluate("document.fonts.ready")
        page.screenshot(path=out/(str(w)+name+frag.replace('/','-')+'.png'),full_page=frag in ('','tree','week/1') and w<950)
        print(entry,page.evaluate('({width:document.body.scrollWidth,height:document.body.scrollHeight})'))
    browser.close()
