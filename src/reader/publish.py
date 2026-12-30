"""Compile the public curriculum to independently loadable, same-origin reading material."""
from base64 import b64encode
from collections import defaultdict
from functools import partial
from hashlib import sha256
from html import escape
from pathlib import Path
from urllib.parse import quote, urlsplit
import gzip
import json
import re

from site_config import COURSE, PUBLIC, SITE
from . import ISLANDS, GUIDES, address, href
from .markdown import render


def compact(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


def supplemental():
    root = Path(__file__).parent / 'guides'
    return {name + '.md': (root / (slug + '.md')).read_text('utf8') for name, slug in GUIDES.items()}


def page(load, logo):
    """The local preview shares the public packs, without copying them or opening a vault."""
    html = load('reader/page.html')
    for key, value in {
        'LOGO': logo, 'STYLE': load('reader/style.css') + '\n' + load('reader/canvas.css'),
        'ART': load('park-art.js'), 'APP': load('reader/app.js'), 'CANVAS': load('reader/canvas.js'),
        'BASE': 'reader/' if PUBLIC else 'docs/reader/',
    }.items():
        marker = '/*' + key + '*/'
        assert html.count(marker) == 1, marker
        html = html.replace(marker, value)
    return html.encode()


def anchor(url, label, external=False):
    attrs = ' target="_blank" rel="noopener noreferrer"' if external else ''
    return f'<a href="{escape(url, quote=True)}"{attrs}>{escape(label)}</a>'


def web_link(url, label):
    if url.startswith(SITE):
        url = url[len(SITE):]
        if url.startswith(('/', '\\')) or urlsplit(url).scheme:
            raise ValueError(url)
        return anchor(url or 'index.html', label)
    if urlsplit(url).scheme not in ('https', 'http'):
        raise ValueError(url)
    return anchor(url, label, True)


def compile_docs(files):
    keys = {path.removesuffix('.md'): address(path) for path in files}
    assert len(set(keys.values())) == len(files), 'duplicate reader ID'
    headings, references = {}, set()
    groups = {t: defaultdict(list) for t in ISLANDS}
    guides = {slug: path for path, slug in GUIDES.items()}
    steps = [('steps', '逐行圖解教室')]
    schedules = [('math-plan', '數學島 24 週課表'), ('math-lab', '並行交錯六週計畫')]
    suggestions = {'python': steps, 'cpp': steps, 'math': schedules, 'park': steps + schedules}

    def wiki(source, target, label):
        path, _, fragment = target.partition('#')
        path = path.removeprefix(COURSE + '/') if path else source
        if path not in keys:
            raise ValueError(f'Unknown lesson link from {source} to {path}')
        url = href(path).split('#', 1)[1]
        if fragment:
            references.add((path, fragment))
            url += '?section=' + quote(fragment, safe='')
        return anchor('#' + url, label)

    for filename, text in sorted(files.items()):
        if re.search(r'file:///|[A-Za-z]:\\Users\\|obsidian://|## 相關筆記', text, re.I):
            raise ValueError(f'Non-public worksheet: {filename}')
        path = filename.removesuffix('.md')
        track, key = keys[path]
        convert = partial(render, wiki=partial(wiki, path), link=web_link)
        parts = path.split('/')
        title = parts[-1].removesuffix('.canvas')
        group = ' / '.join(parts[1:-1]) or '島嶼總覽'
        if track == 'park':
            group = '樂園導覽'
        if path.endswith('.canvas'):
            graph = json.loads(text)
            for node in graph['nodes']:
                if node['type'] != 'text':
                    raise ValueError(f'Unsupported map node in {path}')
                node['html'] = convert(node.pop('text'))
            content = graph
        else:
            if key == 'start' and track in suggestions:
                links = '　·　'.join(f'[[{guides[slug]}|{name}]]' for slug, name in suggestions[track])
                text = re.sub(r'^# .+$', lambda m: m[0] + '\n\n' + links, text, count=1, flags=re.M)
            content = convert(text)
            headings[path] = set(re.findall(r'data-heading="([^"]+)"', content))
        groups[track][group].append((key, title, content))
    for path, section in references:
        if escape(section, quote=True) not in headings[path]:
            raise ValueError(f'Missing section {section} in {path}')
    return groups


def publish(output, notes):
    """Each island has a short directory. A chapter is fetched only on opening a page."""
    if not PUBLIC:
        raise RuntimeError('Only the clean public builder can emit shared materials')
    from maths.typesetting import assets

    def script(name, js):
        data = js.encode()
        output[f'reader/{name}.js'] = data
        return sha256(data).hexdigest()[:12]

    def register(name, content):
        return script(name, f'CodeTreeLibrary["{name}"]={compact(content)};\n')

    catalog = {}
    for track, groups in compile_docs({**notes, **supplemental()}).items():
        directory = []
        for group, rows in groups.items():
            # Retain section boundaries for browsing. Small neighbouring sections
            # share a transfer so navigating five lessons rarely needs a new request.
            for key, title, body in rows:
                directory.append((group, key, title, body))
        chunks, size = [[]], 0
        for row in directory:
            length = len(compact(row[3]).encode())
            if chunks[-1] and size + length > 460_000:
                chunks.append([])
                size = 0
            chunks[-1].append(row)
            size += length
        entries, parts = [], {}
        for n, rows in enumerate(chunks):
            name = f'{track}-{n:02}'
            payload = compact({key: body for _, key, _, body in rows}).encode()
            packed = b64encode(gzip.compress(payload, compresslevel=7, mtime=0)).decode('ascii')
            parts[name] = register(name, packed)
            for group, key, title, body in rows:
                entries.append(dict(key=key, title=title, group=group, part=name, map=isinstance(body, dict)))
        version = register(track, dict(entries=entries, parts=parts))
        catalog[track] = dict(name=ISLANDS[track][1], count=len(entries), version=version)
    css, js = assets()
    version = script('formulas', js + '\nCodeTreeLibrary.formulas=' + compact(css) + ';\n')
    register('index', dict(islands=catalog, formulas=version))
    print('Reader:', sum(t['count'] for t in catalog.values()), 'entries in', len(catalog), 'collections')
