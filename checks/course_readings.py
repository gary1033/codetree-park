"""Check supplemental course references, including section links. No student files are read."""
from concurrent.futures import ThreadPoolExecutor
import html
from pathlib import Path
import re
from urllib.parse import urldefrag, unquote, urlencode
import sys
import requests

ROOT = Path(__file__).resolve().parents[1] / 'src'
used = {key for line in (ROOT/'curriculum'/'glossary.psv').read_text('utf-8-sig').splitlines()
        if line and not line.startswith('#') for key in line.split('|')[-1].split(',')}
rows = [line.split('|') for source in ('curriculum/readings.psv', 'intensive/sources.psv')
        for line in (ROOT/source).read_text('utf-8-sig').splitlines()
        if line and not line.startswith('#') and line.split('|')[0] in used]
assert len(used) == len(rows)
if '--cpp' in sys.argv:
    sys.path.insert(0, str(ROOT))
    from cpp_coursebook import curriculum, references
    from pathways import make_data
    data = make_data('cpp')
    sources = {tuple(pair) for u in curriculum(data).values() for pair in u['term']['readings']}
    rows = [(key, title, url) for key, (title, url) in references(data).items() if (title, url) in sources]
    assert set(row[1:] for row in rows) == sources


def fetch(url):
    issue = 'response unavailable'
    for _ in range(2):
        try:
            video = url.startswith('https://www.youtube.com/watch?')
            endpoint = 'https://www.youtube.com/oembed?' + urlencode({'url': url, 'format': 'json'}) if video else url
            res = requests.get(endpoint, headers={'User-Agent':'Mozilla/5.0 (compatible; CourseLinkCheck/1.0)'},
                               timeout=(6, 18))
            if res.ok and video:
                return res.json()['title'], set()
            if res.ok and url.endswith('.pdf') and res.content.startswith(b'%PDF-'):
                return 'PDF', set()
            body = res.content.decode('utf-8', 'replace')
            title = re.search(r'<title[^>]*>(.*?)</title>', body, re.I | re.S)
            if not res.ok or not title:
                issue = f'HTTP {res.status_code} / missing page title'
                continue
            title = html.unescape(' '.join(title[1].split()))[:104]
            if re.search(r'not found|access denied|^404|checking your browser|just a moment|making sure|oh noes|^redirecting',title,re.I):
                issue = title
                continue
            anchors = set(re.findall(r'''(?:id|name)=["']([^"']+)["']''', body, flags=re.I))
            return title, anchors
        except requests.RequestException as err:
            issue = str(err)[:100]
    return issue, None


if __name__ == '__main__':
    urls = list(dict.fromkeys(urldefrag(row[2])[0] for row in rows))
    with ThreadPoolExecutor(max_workers=5) as pool:
        results = dict(zip(urls, pool.map(fetch, urls), strict=True))
    failures = []
    for key, label, url in rows:
        base, part = urldefrag(url)
        title, ids = results[base]
        if ids is None or part and unquote(part) not in ids:
            failures.append((key, title, url))
        else:
            print('OK', key, title)
    for row in failures:
        print('Check:', *row)
    print(len(rows), 'references,', len(urls), 'pages,', len(failures), 'unconfirmed')
    if failures:
        raise SystemExit(1)
