"""Local smoke test for animation rate and background activity with a hidden map."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    tab=browser.new_page(viewport={'width':1440,'height':900}, offline=True)
    for course in ('index','python','cpp'):
        tab.goto((root/(course+'.html')).as_uri())
        tab.wait_for_load_state('networkidle')
        print(course,tab.evaluate("""async () => {
          const start=performance.now(),initial=Park.time;let t=initial,frames=0;
          while(performance.now()-start<2200){
            await new Promise(requestAnimationFrame);
            if(Park.time!==t){frames++;t=Park.time}
          }
          const duration=performance.now()-start;
          return {fps:(frames*1000/duration).toFixed(1),clockRatio:((Park.time-initial)*1000/duration).toFixed(2)}
        }"""))
        if course!='index':
            tab.locator('#nav a[href="#library"]').click()
            tab.locator('#query').wait_for()
            assert tab.evaluate("currentMap===null")
            t=tab.evaluate("Park.time")
            tab.wait_for_timeout(220)
            assert t==tab.evaluate("Park.time")
    browser.close()
