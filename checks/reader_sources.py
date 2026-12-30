"""Build the reference handouts in memory, independent of any external notebooks.

The public configuration is selected at import time. Run it in a fresh interpreter
so a local test process can still exercise the file:// edition of the website.
"""
from contextlib import redirect_stdout
from functools import cache
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'src'))


@cache
def public_notes():
    raw = subprocess.check_output(
        [sys.executable, '-B', '-X', 'utf8', str(Path(__file__).resolve()), '--pages'],
        cwd=ROOT,
    )
    return json.loads(raw)


def reader_targets(files):
    """Map the actual course handouts to web addresses, checking for collisions."""
    from reader import GUIDES, href
    names = set(files)
    for name, slug in GUIDES.items():
        assert (ROOT / 'src/reader/guides' / (slug + '.md')).is_file(), name
        names.add(name + '.md')
    targets = {href(name): name for name in names}
    assert len(targets) == len(names)
    assert all(url.startswith('reader.html#read/') for url in targets)
    return targets


def check_reader_links(page, targets):
    urls = page.locator('a[href^="reader.html"]').evaluate_all(
        'els => els.map(a => a.getAttribute("href"))'
    )
    assert urls, page.url
    assert not page.locator('a[href^="obsidian:"]').count(), page.url
    for url in urls:
        assert url == 'reader.html' or url in targets, (page.url, url)


if __name__ == '__main__':
    if sys.argv[1:] != ['--pages']:
        raise SystemExit('Use --pages to generate the public handouts.')
    with redirect_stdout(sys.stderr):
        from classroom import attach_lessons
        from notes import artifacts
        from pathways import make_data
        tracks = {name: attach_lessons(make_data(name)) for name in ('python', 'cpp')}
        files = artifacts(tracks)
    json.dump(files, sys.stdout, ensure_ascii=False, separators=(',', ':'))
