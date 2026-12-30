"""Preview the published trail UI in an offline Chromium profile with blank progress."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'preview'
SIZE=dict(width=1440,height=900)
with sync_playwright() as pw:
    b=pw.chromium.launch(headless=True)
    opts={} if '--shots' in sys.argv else dict(record_video_dir=ROOT/'.artifacts'/'film',record_video_size=SIZE)
    if opts:
        opts['record_video_dir'].mkdir(parents=True,exist_ok=True)
    ctx=b.new_context(offline=True,viewport=SIZE,**opts)
    p=ctx.new_page()
    p.set_default_timeout(6000)
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    video=p.video
    def pause(n):p.wait_for_timeout(n if video else min(n,750))
    def tap(css):
        el=p.locator(css).first
        el.hover()
        pause(160)
        el.click()
        p.mouse.move(1390,866)
        pause(150)
    def capture(name):p.screenshot(path=OUT/('CodeTree-'+name+'.png'))
    p.goto((ROOT/'docs'/'python.html').as_uri()+'#map/network/P01')
    p.locator('#trail-window').wait_for()
    pause(1850)
    for i in range(2,7):
        tap('[data-trail="forward"]')
        pause(650)
    pause(600)
    capture('Trails')
    tap('[data-trail="overview"]')
    pause(1500)
    capture('Survey')
    tap('.survey-pin[data-roam="PE37"]')
    pause(2280)
    tap('#trail-reader [data-trace]')
    p.wait_for_url('**#map/pre-PE37/PE37')
    pause(2050)
    capture('Prerequisites')
    tap('[data-trail="overview"]')
    pause(1900)
    tap('.survey-pin[data-roam="PE26"]')
    pause(1400)
    tap('#trail-reader [data-trail="related"]')
    pause(1600)
    tap('#trail-dialog [data-trail="close"]')
    tap('.backhome')
    p.locator('.course.cpp').wait_for()
    pause(1150)
    tap('.course.cpp .plaque')
    pause(1350)
    tap('[data-trail="picker"]')
    tap('[data-category="跨域"]')
    pause(1250)
    tap('.route-card[href="#map/extra-render"]')
    pause(1650)
    tap('.route-info')
    pause(1800)
    tap('#trail-dialog .route-decisions .primary')
    p.wait_for_url('**#map/plan-extra-render/*')
    pause(1750)
    tap('[data-trail="overview"]')
    pause(1500)
    tap('.survey-pin[data-roam="CE45"]')
    pause(2600)
    capture('Engine')
    assert not errors,errors
    ctx.close();b.close()
    if video:print(video.path())
