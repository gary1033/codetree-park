"""Render the generated worksheets and Canvas text nodes, using only the standard library.

This is the subset emitted by the course generators, not arbitrary user HTML.
The two trusted URL resolvers accept plain strings and return escaped anchor markup.
"""
from html import escape, unescape
import re
from urllib.parse import urlsplit


# Match literal spans first. Never interpret Markdown inside a program, a formula,
# or an HTML fragment returned by the link resolver.
_TOKEN = re.compile(
    r'(?P<code>`[^`\n]+`)'
    r'|(?P<math>\$(?!\s)[^$\n]+(?<!\s)\$)'
    r'|(?P<wiki>\[\[[^\]\n]+\]\])'
    r'|(?P<link>\[[^\]\n]+\]\([^\s()]+(?:\([^\s()]*\)[^\s()]*)*\))'
    r'|(?P<strong>\*\*.+?\*\*)'
)
_HEADING = re.compile(r'^(#{1,6})\s+(.+)')
_ITEM = re.compile(r'^( *)([-+*]|[0-9]{1,6}\.) +(.*)')
_CHECK = re.compile(r'^\[([ xX])\] +(.*)')
_FENCE = re.compile(r'^(`{3,}|~{3,})(.*)')
_CALLOUT = re.compile(r'^\[!([a-zA-Z]+)\]([+-]?) *(.*)')
_SEPARATOR = re.compile(r'^\|(?:\s*:?-{3,}:?\s*\|)+$')
_ENTITY = re.compile(r'&(?:[a-zA-Z]+|#[0-9]+|#[xX][\da-fA-F]+);')


def _decode(s):
    # A few generated explanations contain &amp;, &lt; or escaped Markdown
    # punctuation. Code fences and TeX are already literal, so bypass this step.
    return _ENTITY.sub(lambda m: unescape(m[0]), s)


def _safe(target, internal):
    if not target or '\\' in target or any(ord(c) < 32 for c in target):
        return False
    if internal:
        return not target.startswith('/') and ':' not in target and '..' not in target.split('/')
    try:
        parsed = urlsplit(target)
        return parsed.scheme in ('https', 'http') and bool(parsed.hostname)
    except ValueError:
        return False


def _inline(text, wiki, link):
    html = []
    start = 0
    for match in _TOKEN.finditer(text):
        html.append(escape(_decode(text[start:match.start()]), quote=False))
        token, kind = match[0], match.lastgroup
        if kind == 'code':
            html.append('<code>' + escape(token[1:-1], quote=False) + '</code>')
        elif kind == 'math':
            html.append('<span class="math">' + escape(token[1:-1], quote=False) + '</span>')
        elif kind == 'strong':
            html.append('<strong>' + _inline(token[2:-2], wiki, link) + '</strong>')
        else:
            internal = kind == 'wiki'
            if internal:
                target, _, label = token[2:-2].partition('|')
                label = label or target.rsplit('/', 1)[-1]
            else:
                label, target = token[1:-1].split('](', 1)
            target, label = _decode(target).strip(), _decode(label)
            if _safe(target, internal):
                html.append((wiki if internal else link)(target, label))
            else:
                html.append(escape(label, quote=False))
        start = match.end()
    html.append(escape(_decode(text[start:]), quote=False))
    return ''.join(html)


def _list(lines, i, inline):
    first = _ITEM.match(lines[i])
    depth = len(first[1])
    ordered = first[2].endswith('.')
    tag = 'ol' if ordered else 'ul'
    start = f' start="{first[2][:-1]}"' if ordered and first[2] != '1.' else ''
    html = [f'<{tag}{start}>']
    while i < len(lines):
        item = _ITEM.match(lines[i])
        if not item or len(item[1]) != depth or ordered != item[2].endswith('.'):
            break
        i += 1
        task = _CHECK.match(item[3])
        if task:
            checked = '' if task[1] == ' ' else ' checked'
            html.append(f'<li class="task"><label><input type="checkbox"{checked}> '
                        + inline(task[2]) + '</label>')
        else:
            html.append('<li>' + inline(item[3]))
        while i < len(lines) and lines[i].startswith(' ' * (depth + 1)):
            if _ITEM.match(lines[i]):
                child, i = _list(lines, i, inline)
                html.append(child)
            else:
                html.append('<br>' + inline(lines[i].lstrip()))
                i += 1
        html.append('</li>')
    html.append(f'</{tag}>')
    return ''.join(html), i


def _table(lines, i, inline):
    def row(line, tag):
        # In a cell, the bar in [[path|label]] or `a|b` is not a column break.
        cells = ['']
        for token in re.findall(r'\[\[[^\]]+\]\]|`[^`]+`|\\\||\||[^|`\[\\]+|.', line[1:-1]):
            if token == '|':
                cells.append('')
            else:
                cells[-1] += '|' if token == r'\|' else token
        return '<tr>' + ''.join(f'<{tag}>{inline(c.strip())}</{tag}>' for c in cells) + '</tr>'

    html = ['<div class="table-wrap"><table><thead>', row(lines[i], 'th'), '</thead><tbody>']
    i += 2
    while i < len(lines) and lines[i].startswith('|') and lines[i].endswith('|'):
        html.append(row(lines[i], 'td'))
        i += 1
    html.append('</tbody></table></div>')
    return ''.join(html), i


def _quote(lines, inline):
    callout = _CALLOUT.match(lines[0])
    if not callout:
        return '<blockquote>' + _blocks(lines, inline) + '</blockquote>'
    kind, mode, title = callout.groups()
    attrs = f'class="callout {kind.lower()}"'
    body = _blocks(lines[1:], inline)
    title = inline(title or kind)
    if mode:
        opened = ' open' if mode == '+' else ''
        return f'<details {attrs}{opened}><summary>{title}</summary>{body}</details>'
    return f'<aside {attrs}><strong>{title}</strong>{body}</aside>'


def _course_flow(code):
    """The two overview diagrams use a shared start, parallel routes and a finish.

    Render accessible route descriptions instead of executing a diagram language.
    Unknown graphs fall back to an ordinary escaped code block.
    """
    lines = code.strip().splitlines()
    if len(lines) < 5 or lines[0] != 'flowchart TD' or len(lines) % 2 != 1:
        return None
    labels = {}
    branches = []
    for i, raw in enumerate(lines[1:]):
        line = raw.strip()
        if i >= 2 and i % 2:
            if line != branches[-1] + ' --> F':
                return None
            continue
        if i >= 2 and not line.startswith('S --> '):
            return None
        node = re.fullmatch(r'(\w+)\["([^"]+)"\]', line.removeprefix('S --> '))
        if not node or node[1] in labels:
            return None
        labels[node[1]] = escape(node[2].replace('<br>', ' '), quote=False)
        if i >= 2:
            branches.append(node[1])
    if set(labels) - set(branches) != {'S', 'F'}:
        return None
    paths = ''.join(f'<li>{labels["S"]} → <strong>{labels[key]}</strong> → {labels["F"]}</li>'
                    for key in branches)
    return f'<ul class="course-flow">{paths}</ul>'


def _blocks(lines, inline):
    html, paragraph = [], []

    def flush():
        if paragraph:
            html.append('<p>' + '<br>'.join(paragraph) + '</p>')
            paragraph.clear()

    i = 0
    while i < len(lines):
        line = lines[i]
        i += 1
        if not line.strip():
            flush()
        elif fence := _FENCE.match(line):
            flush()
            marker, language = fence[1], fence[2].strip()
            attr = f' class="language-{language}"' if re.fullmatch(r'[\w+-]+', language) else ''
            start = i
            while i < len(lines) and lines[i].rstrip() != marker:
                i += 1
            code = '\n'.join(lines[start:i])
            graph = _course_flow(code) if language == 'mermaid' else None
            html.append(graph or f'<pre><code{attr}>{escape(code, quote=False)}</code></pre>')
            i += 1
        elif line.startswith('$$') and line.endswith('$$') and len(line) > 4:
            flush()
            html.append('<div class="math display">' + escape(line[2:-2], quote=False) + '</div>')
        elif line.strip() == '$$':
            flush()
            start = i
            while i < len(lines) and lines[i].strip() != '$$':
                i += 1
            tex = escape('\n'.join(lines[start:i]), quote=False)
            html.append(f'<div class="math display">{tex}</div>')
            i += 1
        elif line.startswith('>'):
            flush()
            quote = [line[1:].removeprefix(' ')]
            while i < len(lines) and lines[i].startswith('>'):
                quote.append(lines[i][1:].removeprefix(' '))
                i += 1
            html.append(_quote(quote, inline))
        elif heading := _HEADING.match(line):
            flush()
            tag = 'h' + str(len(heading[1]))
            title = inline(heading[2].strip())
            ref = escape(unescape(re.sub(r'<[^>]+>', '', title)))
            html.append(f'<{tag} data-heading="{ref}">{title}</{tag}>')
        elif line == '---':
            flush()
            html.append('<hr>')
        elif line.startswith('|') and i < len(lines) and _SEPARATOR.match(lines[i]):
            flush()
            table, i = _table(lines, i - 1, inline)
            html.append(table)
        elif _ITEM.match(line):
            flush()
            listing, i = _list(lines, i - 1, inline)
            html.append(listing)
        else:
            paragraph.append(inline(line))
    flush()
    return '\n'.join(html)


def render(text, wiki, link):
    """Return a display fragment. Preserve the first heading, omit worksheet metadata."""
    lines = text.removeprefix('\ufeff').splitlines()
    if lines[:1] == ['---'] and '---' in lines[1:] and re.match(r'^[\w-]+:', lines[1]):
        lines = lines[lines.index('---', 1) + 1:]
    return _blocks(lines, lambda line: _inline(line, wiki, link))
