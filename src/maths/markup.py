"""Shared formatting for the exercise pack and Obsidian."""
import re

from . import required, value_at
from .typesetting import glossary

TICK=chr(96)


def text(v):
    """Escape Markdown syntax in prose, never the LaTeX authored between dollar signs."""
    parts=v.split('$')
    required(len(parts)%2==1 and all(parts[1::2]),'Unpaired inline math',v)
    return '$'.join(t if i%2 else re.sub(r'([\\\[\]*_<>])',r'\\\1',t)
                    for i,t in enumerate(parts))


def simple(expression):
    return TICK+expression+TICK


def display(tex):
    return '$$\n'+tex+'\n$$'


def proof(u, page):
    """Each bookmark goes to the exact lesson, step and worked example."""
    lesson=page+'#learn/'+u['id']+'/proof/'
    symbols=glossary()
    indices={}
    for n,step in enumerate(u['steps'],1):
        point=step['point']
        variables='，'.join(f'{p["var"]} = {x}' for p,x in zip(u['params'],point,strict=True))
        value=value_at(u,point)
        indices.update(dict.fromkeys(step['terms']))
        yield f"### {n}　{step['title']}"
        for formula,note in zip(step['lines'],step['notes'],strict=True):
            yield display(formula)
            yield text(note)
        yield '**為什麼可以這樣做？**　'+text(step['why'])
        yield f"**看圖驗算**　{simple(variables)}　·　{u['result']} {simple(format(value,'.10g'))}"
        yield text(step['look'])
        axis,start=step['motion']
        p=u['params'][axis]
        source=point.copy()
        source[axis]=start
        first=value_at(u,source)
        yield (f"**動手比較**　只改變{p['label']}（{p['var']}），從 {start} 到 {point[axis]}。"
               f"起點結果 {simple(format(first,'.10g'))}，終點結果 {simple(format(value,'.10g'))}。")
        yield f"[開啟第 {n} 步的動態圖解]({lesson}{n})"
    if indices:
        yield '### 這堂課的符號'
        yield '\n'.join(f"- ${symbols[i][0]}$　**{symbols[i][1]}**　{text(symbols[i][2])}"
                        for i in indices)
