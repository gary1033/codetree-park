"""Exercise the actual reader on a project subpath with synthetic browser storage only."""
from argparse import ArgumentParser
import json
from urllib.parse import urlsplit

from playwright.sync_api import expect
from runner_check import ROOT, pages, sync_playwright
from reader import ISLANDS


def goto_entry(p, key):
    route = '#read/' + key
    p.evaluate('hash => { location.hash = hash }', route)
    p.wait_for_selector(f'#entries [aria-current][href="{route}"]', state='attached')
    p.wait_for_selector('#article h1')


def run(browser, base):
    ctx = browser.new_context(reduced_motion='reduce', accept_downloads=True)
    ctx.set_default_timeout(9000)
    p = ctx.new_page()
    requests, errors = [], []
    p.on('pageerror', lambda exc: errors.append(str(exc)))
    p.on('request', lambda req: requests.append(urlsplit(req.url).path))

    def scripts():
        return [url.split('/')[-1] for url in requests if '/reader/' in url]

    p.goto(base + 'index.html')
    assert not scripts()
    p.locator('.notebook').click()
    expect(p.locator('#shelves .cover')).to_have_count(len(ISLANDS))
    assert scripts() == ['index.js'], scripts()
    p.locator('#shelves [href="#read/git/start"]').click()
    p.wait_for_selector('#article h1')
    assert scripts() == ['index.js', 'git.js', 'git-00.js'], scripts()
    p.locator('#search').fill('g21')
    p.locator('#entries a[href="#read/git/G21"]').click()
    expect(p.locator('#article h1')).to_contain_text('G21')
    expect(p.locator('#course')).to_have_attribute('href', 'git.html#learn/G21')
    assert len(scripts()) == 3
    task = p.locator('#article .task input').first
    task.check()
    p.locator('#mark').click()
    p.locator('#memo').click()
    draft = '先畫兩條支線\n<svg> → main'
    p.locator('#draft').fill(draft)
    with p.expect_download() as download:
        p.locator('#export').click()
    data = json.loads(download.value.path().read_bytes())
    record = data['records']['git/G21']
    assert record['note'] == draft and record['star'] and record['checks'] == [0]
    p.locator('#close').click()
    requests.clear()
    p.reload()
    expect(task).to_be_checked()
    expect(p.locator('#mark')).to_have_attribute('aria-pressed', 'true')
    p.locator('#journal').click()
    expect(p.locator('#records .record small')).to_have_text(draft)
    assert p.locator('#records svg').count() == 0

    def upload(obj):
        p.locator('#file').set_input_files({
            'name': 'backup.json', 'mimeType': 'application/json', 'buffer': json.dumps(obj).encode(),
        })

    record.update(note='合併後檢查兩個父提交', checks=[1])
    upload(data)
    expect(p.locator('#feedback')).to_contain_text('已合併 1 份')
    upload({'type': data['type'], 'records': {'git/G21': None}})
    expect(p.locator('#feedback')).to_contain_text('請選擇')
    p.locator('#close').click()
    p.locator('#memo').click()
    expect(p.locator('#draft')).to_have_value(draft + '\n\n' + record['note'])
    p.locator('#close').click()
    assert p.locator('#article input:checked').count() == 2
    p.locator('#article a[href="#read/git/map"]').click()
    expect(p.locator('.cr-map-card')).to_have_count(8)
    p.locator('.cr-map-modes [aria-label="清單"]').click()
    p.locator('.cr-map-card a[href="#read/git/G01"]').first.click()
    expect(p.locator('#article h1')).to_contain_text('G01')
    p.go_back()
    p.wait_for_selector('.cr-map-root')
    p.locator('#crumb').click()
    expect(p.locator('#resume')).to_have_attribute('href', '#read/git/map')
    p.locator('#resume').click()
    p.wait_for_selector('.cr-map-root')
    assert len(scripts()) == 3, scripts()

    goto_entry(p, 'math/M01A')
    p.wait_for_selector('.katex:visible')
    assert p.locator('.katex-error').count() == 0
    assert scripts().count('formulas.js') == 1
    assert all(s.startswith(('git', 'index', 'math', 'formulas')) for s in scripts())
    goto_entry(p, 'math/start')
    p.locator('#article a[href="#read/math/math-plan"]').first.click()
    p.locator('#article a[href*="?section="]').nth(2).click()
    p.wait_for_function('window.scrollY > 500')
    assert '?section=' in p.url
    goto_entry(p, 'math/math-lab')
    expect(p.locator('#course')).to_have_attribute('href', 'math.html#plan/route-02')
    goto_entry(p, 'park/steps')
    expect(p.locator('#course')).to_have_attribute('href', 'steps.html')
    p.set_viewport_size({'width': 320, 'height': 700})
    for track in ISLANDS:
        goto_entry(p, track + '/start')
        assert p.locator('#islands').input_value() == track
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth'), track
    goto_entry(p, 'python/P01B')
    p.locator('#menu').click()
    p.locator('#islands').select_option('cpp')
    expect(p.locator('#article h1')).to_contain_text('C++')
    goto_entry(p, 'cpp/C01C')
    expect(p.locator('#course')).to_have_attribute('href', 'cpp.html#learn/C01C')
    assert not errors, errors
    assert not any(url.endswith('.zip') for url in requests)
    ctx.close()

    # A failed part must offer a working recovery, including on a deep link.
    ctx = browser.new_context(reduced_motion='reduce')
    p = ctx.new_page()
    p.set_default_timeout(9000)
    p.route('**/reader/sql-00.js*', lambda route: route.abort(), times=1)
    p.goto(base + 'reader.html#read/sql/start')
    expect(p.locator('#status')).to_contain_text('無法載入')
    p.locator('#status button').click()
    expect(p.locator('#article h1')).to_contain_text('SQL')
    assert p.locator('#shelves canvas').count() == 0
    ctx.close()

    if browser.browser_type.name == 'chromium':
        p = browser.new_page(offline=True)
        p.goto((ROOT / 'reader.html').as_uri() + '#read/git/G21')
        expect(p.locator('#article h1')).to_contain_text('G21')
        p.close()


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--browser', choices=['chromium', 'firefox', 'webkit'], default='chromium')
    args = parser.parse_args()
    with pages(False) as base, sync_playwright() as pw:
        browser = getattr(pw, args.browser).launch()
        run(browser, base)
        browser.close()
    print('PASS', args.browser, 'reader delivery, navigation, maps, notes, backup, formulas, mobile and retry')
