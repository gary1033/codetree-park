"""Capture the two class bookmarks in the README from a clean browser profile."""
import argparse
from runner_check import pages,fresh,sync_playwright,ROOT

CASES=[('python','Python','P01B',5),('cpp','Cpp','C01C',10)]

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--write',action='store_true',help='Refresh the published README captures')
    args=cli.parse_args()
    dest=ROOT/('preview' if args.write else '.artifacts/step-preview')
    dest.mkdir(exist_ok=True,parents=True)
    with pages(False) as base,sync_playwright() as pw:
        browser=pw.chromium.launch()
        for name,file,unit,n in CASES:
            page,errors,_=fresh(browser,base)
            page.set_viewport_size(dict(width=1366,height=850))
            page.goto(base+f'{name}.html#learn/{unit}/trace/1/{n}')
            page.wait_for_selector('.step-body:not([hidden])')
            page.evaluate('document.fonts.ready')
            assert page.locator('[data-position]').input_value()==str(n-1)
            page.evaluate('document.activeElement.blur()')
            path=dest/f'CodeTree-Steps-{file}.png'
            page.screenshot(path=path,animations='disabled')
            assert not errors,errors
            print(unit,n,path.name,path.stat().st_size)
            page.context.close()
        browser.close()

if __name__=='__main__':
    main()
