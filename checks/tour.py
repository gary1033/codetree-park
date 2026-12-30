"""Film the actual offline pages in a private Chromium viewport."""
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    viewport={'width':1366,'height':768}
    film=root/'.artifacts'/'film'
    film.mkdir(parents=True,exist_ok=True)
    ctx=browser.new_context(viewport=viewport,record_video_dir=film,record_video_size=viewport,offline=True,reduced_motion='no-preference')
    page=ctx.new_page()
    page.set_default_timeout(3000)
    video=page.video
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def point(selector):
        target=page.locator(selector).first
        target.hover()
        page.wait_for_timeout(260)
        target.click()
        page.wait_for_timeout(190)
        page.mouse.move(1324,710)
    def enjoy(ms):
        page.wait_for_timeout(ms)
    page.goto((root/'index.html').as_uri())
    page.wait_for_load_state('networkidle')
    enjoy(2850)
    point('.course.python .plaque')
    point('.region-classic')
    page.locator('.ride').first.wait_for()
    enjoy(1700)
    point('[data-isle="2"] .isle-label')
    enjoy(1550)
    point('[data-isle="4"] .isle-label')
    enjoy(1360)
    page.locator('[data-isle="4"] .ride').hover()
    for i in range(6):
        page.mouse.wheel(0,-48)
        page.wait_for_timeout(72)
    enjoy(1200)
    point('[data-park="fit"]')
    enjoy(650)
    point('.backhome')
    enjoy(900)
    point('.course.cpp .plaque')
    point('.region-classic')
    page.locator('.ride').first.wait_for()
    enjoy(1370)
    point('[data-isle="3"] .isle-label')
    enjoy(1530)
    point('[data-isle="5"] .isle-label')
    enjoy(1350)
    point('.backhome')
    enjoy(1550)
    ctx.close()
    browser.close()
    assert not errors,errors
    print(video.path())
