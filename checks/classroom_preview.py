"""Capture the public course in a new offline profile. --film adds a muted tour."""
from pathlib import Path
import subprocess,sys
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'preview'
SIZE=dict(width=1440,height=900)
FILM='--film' in sys.argv
if FILM:
    import imageio_ffmpeg

def tour(browser):
    options=dict(record_video_dir=ROOT/'.artifacts'/'film',record_video_size=SIZE) if FILM else {}
    if options:
        options['record_video_dir'].mkdir(parents=True,exist_ok=True)
    ctx=browser.new_context(offline=True,viewport=SIZE,**options)
    p=ctx.new_page()
    p.set_default_timeout(6500)
    video=p.video
    errors=[]
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    def open_page(name,frag=''):
        p.goto((ROOT/'docs'/(name+'.html')).as_uri()+frag)
        p.evaluate('document.fonts.ready')
    def pause(n):p.wait_for_timeout(n if FILM else min(n,450))
    def click(selector):
        item=p.locator(selector).first
        item.hover()
        pause(170)
        item.click()
        p.mouse.move(1422,831)
        pause(310)
    def save(name):
        if not FILM:p.screenshot(path=OUT/('CodeTree-'+name+'.png'))
    if not FILM:p.set_viewport_size(dict(width=1366,height=768))
    open_page('index')
    pause(1450)
    save('Park')
    if not FILM:p.set_viewport_size(SIZE)
    click('.course.python .plaque')
    p.locator('.land-link').first.wait_for()
    pause(2000)
    save('Regions')
    click('[data-coast="3"]')
    pause(1500)
    click('.sea-lens')
    p.locator('.panorama').wait_for()
    pause(2100)
    save('Panorama')
    click('.sea-directory')
    click('#coast-prereqs')
    pause(2300)
    save('Starting-Points')
    click('[data-trail="close"]')
    click('[data-coast="1"]')
    pause(1450)
    click('a[href="#map/region-web"]')
    p.locator('[data-node="PE11"]').wait_for()
    pause(1750)
    save('District')
    click('[data-part="1"]')
    pause(1500)
    click('#trail-reader .way-action a')
    p.locator('[data-lesson="PE11"]').wait_for()
    pause(2100)
    click('.learn-nav [data-scroll-to="experiment"]')
    pause(1450)
    click('[data-variant="2"]')
    pause(1700)
    p.locator('#forecast-text').press_sequentially('INVALID',delay=145 if FILM else 0)
    pause(510)
    click('.guess-box button')
    p.locator('.guess-good').wait_for()
    pause(2380)
    click('.after-guess [data-another]')
    pause(650)
    p.evaluate('()=>window.scrollTo({top:0,behavior:"smooth"})')
    pause(850)
    click('.learn-nav [data-scroll-to="transfer"]')
    pause(820)
    click('.transfer summary')
    pause(1300)
    click('.reading-guide summary')
    pause(2900)
    p.evaluate('()=>window.scrollTo({top:0,behavior:"smooth"})')
    pause(980)
    click('.view-prereqs')
    pause(2090)
    click('.backhome')
    pause(1200)
    click('.course.cpp .plaque')
    pause(1150)
    click('.sea-lens')
    p.locator('.panorama').wait_for()
    pause(1900)
    save('Cpp-Panorama')
    click('.resume-journey')
    p.locator('[data-lesson="C01"]').wait_for()
    pause(2150)
    if not FILM:
        open_page('python','#week/1')
        p.set_viewport_size(dict(width=1440,height=1200))
        click('[data-variant="1"]')
        p.mouse.move(1400,20)
        p.evaluate('()=>{document.activeElement.blur();scrollTo(0,0)}')
        p.wait_for_timeout(180)
        save('Classroom')
        open_page('cpp','#week/17')
        p.locator('.reading-guide summary').click()
        p.mouse.move(1400,20)
        p.locator('#watch').screenshot(path=OUT/'CodeTree-Case.png')
    ctx.close()
    assert not errors,errors
    if video:
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-i',str(video.path()),
                        '-map_metadata','-1','-an','-c:v','libx264','-crf','23','-threads','4','-pix_fmt','yuv420p',
                        '-movflags','+faststart',str(OUT/'CodeTree-Classroom.mp4')],check=True)
    print('Offline classroom tour recorded' if FILM else 'Captured public lands, district, classroom and reading')

if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        tour(b)
        b.close()
