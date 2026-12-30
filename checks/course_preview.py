"""Capture the Python entry pages in a new profile. Never screenshot the learner's own progress."""
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ('preview' if '--write' in sys.argv else '.artifacts/screenshots')
OUT.mkdir(parents=True,exist_ok=True)
shots = [
    ('Park', 'index.html', '', 1366, 768, '.ticket'),
    ('Panorama', 'python.html', '#map/panorama', 1440, 900, '.land-link'),
    ('District', 'python.html', '#map/region-web/PE12', 1440, 900, '#trail-reader .unit-rungs'),
    ('Python-Courses', 'python.html', '#courses/web', 1280, 918, '#unit-table .unit-group'),
    ('Python-Lesson', 'python.html', '#learn/P01A', 1280, 1054, '.unit-term'),
]

with sync_playwright() as pw:
    b = pw.chromium.launch()
    for name, file, frag, w, h, selector in shots:
        p = b.new_page(offline=True, viewport=dict(width=w, height=h), reduced_motion='reduce')
        errors = []
        p.on('pageerror', lambda exc: errors.append(str(exc)))
        p.goto((ROOT / 'docs' / file).as_uri() + frag)
        p.locator(selector).first.wait_for()
        p.evaluate('document.fonts.ready')
        p.wait_for_timeout(400)
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth') and not errors, (name, errors)
        path = OUT / ('CodeTree-' + name + '.png')
        p.screenshot(path=path)
        print(path.name, path.stat().st_size)
        p.context.close()
    b.close()
