"""Capture the three-island park, math, and a worked experiment with a fresh browser."""
import argparse
from pathlib import Path

from playwright.sync_api import sync_playwright
from runner_check import pages

ROOT=Path(__file__).resolve().parents[1]


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--write',action='store_true',help='Refresh public README screenshots')
    args=cli.parse_args()
    out=ROOT/('preview' if args.write else '.artifacts/screenshots')
    out.mkdir(parents=True,exist_ok=True)
    with pages(False) as base,sync_playwright() as pw:
        b=pw.chromium.launch()
        for name,target,w,h,selector in [
            ('Park','index.html',1366,768,'.math-park .ticket'),
            ('Math','math.html#map/14',1440,920,'#ct-links a'),
            ('Math-Proof','math.html#learn/M38D/proof/2',1376,1200,'#proof'),
            ('Math-Follow','math.html#learn/M28B/proof/1',1376,1080,'#proof'),
            ('Math-Limit','math.html#learn/M27B/proof/3',1376,1080,'#proof'),
            ('Math-Lab','math.html#learn/M40B/lab',1376,1250,'#live-steps li'),
            ('Math-Project','math.html#learn/MR16/lab',1376,1250,'#live-steps li'),
            ('Math-Guide','math.html#guide/03',1376,1016,'[data-guide]'),
            ('Math-Projects','math.html#projects/14',1376,900,'#projects article'),
            ('Math-Plan','math.html#plan/route-02',1376,1210,'#schedule .week')]:
            p=b.new_page(reduced_motion='reduce',viewport=dict(width=w,height=h))
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.goto(base+target)
            p.locator(selector).first.wait_for()
            p.evaluate('document.fonts.ready')
            if name=='Math-Follow':
                p.locator('#play-proof').click()
                p.locator('#next-line').click()
                p.locator('#next-line').click()
            if name in ('Math-Lab','Math-Project'):
                p.locator('#show-steps').click()
                if name=='Math-Lab':
                    p.locator('[data-knob="0"]').fill('9')
                    p.locator('[data-knob="1"]').fill('2')
                p.evaluate("document.querySelector('.lesson-grid').scrollIntoView()")
            if name=='Math-Guide':
                p.locator('[data-guide="07"] summary').first.click()
                p.evaluate('window.scrollTo(0,0)')
            p.wait_for_timeout(350)
            assert not errors and p.evaluate('document.documentElement.scrollWidth<=innerWidth'),errors
            path=out/('CodeTree-'+name+'.png')
            if name in ('Math-Proof','Math-Follow','Math-Limit'):
                p.evaluate('document.fonts.ready')
                p.locator('#proof').screenshot(path=path)
            else:
                p.screenshot(path=path)
            print(path.name,path.stat().st_size)
            p.context.close()
        b.close()


if __name__=='__main__':main()
