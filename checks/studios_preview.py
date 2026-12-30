"""Capture the landing page and seven live classrooms in clean, offline profiles."""
from argparse import ArgumentParser
from pathlib import Path
from playwright.sync_api import sync_playwright
from studios_ui import SIMS, solve, lesson, check

EXAMPLES={'sql':('SQL','S20'),'web':('Web','W40'),'cpu':('CPU','H37'),
          'os':('OS','O10'),'net':('Net','N20'),'algo':('Algo','D35'),'ml':('AI','L15')}

ROOT=Path(__file__).resolve().parents[1]


def capture(browser,track,key):
    p=browser.new_page(offline=True,viewport=dict(width=1366,height=845),reduced_motion='reduce')
    p.set_default_timeout(8000)
    lesson(p,(ROOT/(track+'.html')).as_uri(),key)
    u=p.evaluate('key=>units[key]',key)
    if track=='os':
        p.locator('#hold').click()
    solve(p,track,u)
    L=p.locator
    if track in SIMS:
        check(p,'pass',key)
        if track=='os':
            L('#frame').fill('8')
        else:
            L('#frame').press('End')
        assert L('#stage').is_visible()
        L('.mission details').first.evaluate('(e)=>e.open=true')
    else:
        L('#run').click()
    if track=='sql':
        p.wait_for_function("document.querySelector('#feedback').dataset.verdict==='run'")
        assert L('#reports tbody tr').count()==6
    elif track=='web':
        view=p.frame_locator('#sample iframe')
        view.locator('#ticket').select_option('40')
        view.locator('#qty').fill('3')
        assert view.locator('#result').inner_text()=='120 元'
        L('[data-file="css"]').click()
    elif track=='cpu':
        for _ in range(6):
            L('.stepper .primary').click()
        assert L('.output-line span').inner_text().split()==['3','2']
    p.mouse.move(0,0)
    p.evaluate("document.activeElement.blur();window.scrollTo(0,0)")
    p.screenshot(path=ROOT/'preview'/('CodeTree-'+EXAMPLES[track][0]+'.png'),full_page=True)
    p.close()


if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('--only',choices=EXAMPLES,nargs='+')
    args=parser.parse_args()
    with sync_playwright() as pw:
        b=pw.chromium.launch()
        page=b.new_page(offline=True,viewport=dict(width=1366,height=768),reduced_motion='reduce')
        page.goto((ROOT/'index.html').as_uri())
        page.wait_for_function("document.querySelectorAll('.ticket').length===11 && document.querySelector('.course').style.top")
        page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))")
        page.screenshot(path=ROOT/'preview/CodeTree-Park.png')
        page.close()
        for name in args.only or EXAMPLES:
            capture(b,name,EXAMPLES[name][1])
        b.close()
