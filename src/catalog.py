# -*- coding: utf-8 -*-
"""Read the shared catalog. All target URLs are public teaching resources."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
short = {
    'yt':'https://www.youtube.com/watch?v={}',
    'mit':'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-{}/',
    'py':'https://docs.python.org/zh-tw/3.13/{}.html',
    'lc':'https://www.learncpp.com/cpp-tutorial/{}/',
    'cpp':'https://en.cppreference.com/w/cpp/{}',
    'ha':'https://www.hello-algo.com/zh-hant/{}/',
    'leet':'https://leetcode.com/problems/{}/',
}

def rows(name):
    for line in (ROOT/'src'/name).read_text(encoding='utf-8-sig').splitlines():
        if line.strip() and not line.startswith('#'):
            yield line.strip().split('|')

def catalog():
    res={}
    for key,kind,lang,author,title,note,url in (*rows('resources.psv'), *rows('explore.psv')):
        scheme,tail=url.split(':',1)
        if scheme in short:
            url=short[scheme].format(tail)
        assert key not in res and url.startswith('https://') and url not in {d['url'] for d in res.values()}, key
        cost='書籍另購或借閱' if kind=='書籍' and key!='progit' else ('線上提交需帳號' if scheme=='leet' or key=='cses' else '免費')
        res[key]=dict(kind=kind,lang=lang,author=author,title=title,note=note,url=url,cost=cost)
    assert len({r['url'] for r in res.values()}) == len(res)
    return res
