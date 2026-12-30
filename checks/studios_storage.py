"""Verify recovery of drafts and unfinished study records in disposable, offline browser profiles."""
from argparse import ArgumentParser
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
EXAMPLES={'sql':('S01','#sql-editor'), 'web':('W01','#code-html'), 'cpu':('H31','#machine-code'),
          'os':('O17','[data-knob="refs"]'), 'net':('N12','[data-knob="pairs"]'),
          'algo':('D08','[data-knob="ops"]'), 'ml':('L38','[data-knob="text"]')}


def open_page(ctx,link,errors):
    p=ctx.new_page()
    p.set_default_timeout(5000)
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    p.goto(link)
    p.locator('#check').wait_for()
    return p


def verify(b,root,track):
    key,field=EXAMPLES[track]
    sim=field.startswith('[data-knob')
    page=(root/(track+'.html')).as_uri()
    link=page+'#learn/'+key
    errors=[]
    ctx=b.new_context(offline=True,reduced_motion='reduce')
    ctx.add_init_script("""Object.defineProperty(window,'localStorage',{get(){
        throw new DOMException('Storage unavailable','SecurityError');
    }});""")
    p=open_page(ctx,link,errors)
    assert '暫存' in p.locator('#saved').inner_text()
    p.locator(field).fill('temporary')
    assert '暫存' in p.locator('#draft').inner_text()
    p.locator('#star').click()
    p.locator('#nav [href="#progress"]').click()
    with p.expect_download() as event:
        p.locator('#export').click()
    data=json.loads(event.value.path().read_text('utf8'))
    assert data['units'][key]['star']
    p.goto(link)
    assert p.locator(field).input_value()=='temporary'
    ctx.close()

    ctx=b.new_context(offline=True,reduced_motion='reduce')
    a=open_page(ctx,link,errors)
    original=a.locator(field).input_value()
    other=open_page(ctx,link,errors)
    a.locator(field).fill('draft one')
    a.locator('#star').click()
    other.locator(field).fill('draft two')
    other.locator('[data-answer]').first.click()
    assert '另一分頁' in other.locator('#saved').inner_text()
    assert '另一分頁' in other.locator('#draft').inner_text()
    assert other.locator(field).input_value()=='draft two'
    with other.expect_download() as event:
        other.locator('#download' if sim else '#download-code').click()
    assert 'draft two' in event.value.path().read_text('utf8')
    other.reload()
    assert other.locator(field).input_value()=='draft one'
    assert other.locator('#star').get_attribute('aria-pressed')=='true'
    other.locator('#reset' if sim else '#starter').click()
    assert other.locator(field).input_value()==original
    other.locator('#undo' if sim else '#starter').click()
    assert other.locator(field).input_value()=='draft one'
    other.goto(page+'#lab/'+key)
    other.locator('#lab-unit').wait_for()
    assert other.locator(field).input_value()==original
    other.locator(field).fill('separate free practice')
    other.goto(link)
    other.locator('#check').wait_for()
    assert other.locator(field).input_value()=='draft one'
    ctx.close()
    assert not errors,errors
    print('OK',track,'unavailable storage, two-page conflicts, emergency download, undo and separate drafts.')


if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=ROOT)
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch()
        for t in EXAMPLES:
            verify(browser,args.root.resolve(),t)
        browser.close()
