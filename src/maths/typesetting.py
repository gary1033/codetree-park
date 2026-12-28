"""Embed a pinned, self-contained KaTeX distribution in math.html."""
import base64
from functools import lru_cache
from pathlib import Path
import re

LIB = Path(__file__).resolve().parents[1] / 'runtime' / 'katex'


@lru_cache(maxsize=1)
def assets():
    css = (LIB / 'katex.min.css').read_text('utf8')
    js = (LIB / 'katex.min.js').read_text('utf8')
    license_text = (LIB / 'LICENSE').read_text('utf8') + '\n' + (LIB / 'fonts/OFL.txt').read_text('utf8')

    def embed(match):
        font = LIB / match[1]
        data = base64.b64encode(font.read_bytes()).decode('ascii')
        return f'src:url(data:font/woff2;base64,{data}) format("woff2")'

    css, count = re.subn(r'src:url\((fonts/KaTeX_[\w-]+\.woff2)\)[^}]*', embed, css)
    if count != 20 or 'url(fonts/' in css or re.search(r'</script',js,re.I):
        raise ValueError('Check the KaTeX distribution and font paths.')
    return css, f'/*! KaTeX 0.19.4\n{license_text} */\n{js}'


@lru_cache(maxsize=1)
def terms():
    rows = []
    for row in Path(__file__).with_name('symbols.psv').read_text('utf8').splitlines():
        keys, tex, name, note = row.split('|')
        rows.append((keys.split(','), tex, name, note))
    return rows


def identify(unit, lines, why, look, notes=()):
    # Prose can contain examples that introduce a sign not in the display yet.
    inline=[expr for paragraph in (why,look,*notes) for expr in paragraph.split('$')[1::2]]
    source = ' '.join([*lines, *inline]).replace(r'\!', '')
    source = re.sub(r'\\(mathbb|mathcal)\s*([A-Z])',r'\\\1{\2}',source)
    # Keep each control sequence intact. For example, \rho is not \r.
    cmds = set(re.findall(r'\\(?:[A-Za-z]+|#)|!',source))
    if re.search(r"(?<!')'(?!')",source):
        cmds.add('prime')
    if "''" in source:cmds.add('double-prime')
    if re.search(r'[<>]',source):
        cmds.add('strict-order')
    if re.search(r'\b[A-Z](?:_\w)?\^c\b',source):
        cmds.add('complement')
    if re.search(r'\bI\b',source):
        cmds.add('capital-I')
    if re.search(r'(?:[0-9]|(?<![a-zA-Z])b)\^\{-',source):
        cmds.add('negative-power')
    if 'e^' in source:
        cmds.add('exponential')
    if re.search(r'\\frac\{d[^\}]*\}\{d',source):
        cmds.add('derivative')
    if re.search(r'\\(?:mathbf|mathbb)\{?1',source):
        cmds.add('indicator')
    if re.search(r'(?<!\w)i\^2=-1|\\operatorname\{Re\}|\\pm i\\sqrt|e\^\{[-\d\\pi ]*i[ \\jkn}]',source):
        cmds.add('imaginary')
    if re.search(r'(?<!\\)\^\{?[2-9n][^a-zA-Z]',source+' '):
        cmds.add('power')
    if re.search(r'_\{?[ijnt0-9]',source):
        cmds.add('index')
    if re.search(r'(?<![a-zA-Z\\])[fghFPQTABDLSwV]\([a-zA-Z0-9\\]',source):
        cmds.add('function')
    result=[]
    for i,(keys,*_) in enumerate(terms()):
        for key in keys:
            token,_,scope=key.partition('@')
            if scope and (scope.startswith('!') == unit.startswith(scope.lstrip('!'))):
                continue
            if token in cmds or ('{' in token and token in source) or (
                    token.startswith('literal:') and token[8:] in source):
                result.append(i)
                break
    if not result and '=' in source:
        result=[i for i,(keys,*_) in enumerate(terms()) if 'equality' in keys]
    return result


def glossary():
    return [[tex,name,note] for _,tex,name,note in terms()]
