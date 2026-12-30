"""Test the actual practice ZIPs in an offline browser, including the portable HTML and export."""
from argparse import ArgumentParser
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import sync_playwright
from studios_layout import CHECK
from studios_ui import SIMS, ROOT


COMPARISONS={
    'O10':('method','RR 輪轉','工作切換'),
    'N20':('host','214','出口'),
    'D35':('roads','AB2 AC1 BC2 BD2 CE1 DE1 DF6 EF2 AF9','道路數'),
    'L15':('rate','0.1','最終 MSE')
}


def compare(p,key):
    field,value,metric=COMPARISONS[key]
    L=p.locator
    L('#hold').click()
    assert L('#basis').is_visible()
    knob=L(f'[data-knob="{field}"]')
    if knob.evaluate("el=>el.tagName==='SELECT'"):
        knob.select_option(value)
    else:
        knob.fill(value)
    assert L('#stage').is_hidden() and L('#basis').is_visible()
    L('#run').click()
    assert '→' in L('#basis').text_content()
    assert '原為' in L('.sim-changed').filter(has_text=metric).first.text_content(),key
    issues=p.evaluate(CHECK)
    assert not issues,(key,issues)
    with p.expect_download() as event:
        L('#download').click()
    run=json.loads(event.value.path().read_text('utf8'))
    assert run['baseline']['results'][metric]!=run['results'][metric],run['results']
    assert run['inputs'][field]==value and str(run['baseline']['inputs'][field])!=value
    L('#hold').click()
    assert L('#basis').is_hidden() and L('.sim-changed').count()==0


def verify(browser, root, track, scratch):
    out=scratch/'離線實驗室'/root.name/track
    out.mkdir(parents=True,exist_ok=True)
    path=out/'實驗室.html'
    with ZipFile(root/'practice'/('CodeTree-'+track+'.zip')) as z:
        assert z.testzip() is None
        path.write_bytes(z.read('實驗室.html'))
        settings=json.loads(z.read('實驗條件.json'))
    errors=[]
    ctx=browser.new_context(offline=True,viewport=dict(width=320,height=690),reduced_motion='reduce')
    p=ctx.new_page()
    p.on('pageerror',lambda err:errors.append(str(err)))
    p.on('request',lambda req:errors.append(req.url) if req.url.startswith('http') else None)
    p.set_default_timeout(5000)
    p.goto(path.as_uri())
    L=p.locator
    keys=p.evaluate('ids')
    assert len(keys)==L('#pick option').count()==40 and keys==list(settings)
    assert p.evaluate('localStorage.getItem(key)') is None
    for i,k in enumerate(keys):
        L('#pick').select_option(k)
        assert L('#subject').inner_text()==settings[k]['title']
        assert p.evaluate("""k=>Object.keys(units[k].fields).filter(v=>!v.startsWith('?')).every(v=>
          all('[data-knob]').some(el=>el.dataset.knob===v && !el.disabled && el.value===String(units[k].starter[v])))""",k),k
        L('#run').click()
        assert L('#feedback').get_attribute('data-verdict')=='run',(k,L('#feedback').inner_text())
        n=int(L('#frame').get_attribute('max'))+1
        assert L('#record ol li').count()==n
        if n>1:
            L('#next').click()
            assert L('#frame').input_value()=='1'
            L('#prev').click()
            L('#frame').press('End')
        assert L('#frame-count').inner_text()==f'{n} / {n}',k
        assert L('#stage h3').text_content()==L('#record button').last.text_content(),(k,L('#stage h3').text_content(),L('#record button').last.text_content())
        L('#record summary').click()
        issues=p.evaluate(CHECK)
        assert not issues,(track,k,issues)
        if k in COMPARISONS:
            compare(p,k)
        if i==39:
            with p.expect_download() as event:
                L('#download').click()
            log=json.loads(event.value.path().read_text('utf8'))
            assert log['id']==k and log['course']==track and len(log['frames'])==n
            assert log['results'] and log['frames'][-1]['title']==L('#stage h3').inner_text()
    # Edit in the portable lab and ensure the storage key cannot affect the graded page.
    field=L('input[data-knob]').first
    if not field.count():
        L('#pick').select_option(keys[0])
        field=L('input[data-knob]').first
    assert field.count()
    original=field.input_value()
    field.fill('')
    L('#run').click()
    assert L('#feedback').get_attribute('data-verdict')=='retry' and L('#stage').is_hidden()
    L('#reset').click()
    assert field.input_value()==original and L('#stage').is_visible()
    assert p.evaluate("Object.keys(localStorage).some(s=>s.startsWith(key+'.draft.standalone.'))")
    assert p.evaluate('localStorage.getItem(key)') is None
    assert not errors,errors
    ctx.close()
    print('OK',track,'40 portable experiments, replays, comparisons, mobile layout, JSON and draft isolation.',flush=True)


if __name__=='__main__':
    options=ArgumentParser(description=__doc__)
    options.add_argument('--root',type=Path,default=ROOT)
    options.add_argument('--browser',choices=['chromium','msedge','chrome','firefox','webkit'],default='chromium')
    args=options.parse_args()
    scratch=ROOT/'.checks'
    scratch.mkdir(exist_ok=True)
    with TemporaryDirectory(prefix='studios-',dir=scratch) as folder, sync_playwright() as pw:
        browser=(pw.chromium.launch(channel=args.browser) if args.browser in ('msedge','chrome')
                 else getattr(pw,args.browser).launch())
        for t in SIMS:
            verify(browser,args.root.resolve(),t,Path(folder))
        browser.close()
