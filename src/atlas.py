# -*- coding: utf-8 -*-
"""Topic IDs are permanent bookmark/backup keys. Display numbers are track-local."""
import re
from catalog import rows
from labs import attach_labs

def attach(d, catalog, uri):
    lang, track = d['lang'], d['track']
    top = f"{lang}/07 探索分支"
    index = f"{top}/00 {lang} 探索地圖"
    routes_note = f"{top}/01 {lang} 作品路線"
    canvas = f"{top}/02 {lang} 探索分支樹.canvas"
    atlas = dict(index=index, canvas=canvas, routesNote=routes_note,
                 uri=uri(index), routesUri=uri(routes_note), groups=[], topics=[], routes=[])
    groups, topics = atlas['groups'], atlas['topics']
    active = set(d['res'])
    byid = {}
    def keycheck(k):
        assert re.fullmatch(r'[a-z][a-z0-9-]*',k) and k not in ('all','plan','routes','search','treeview'),k
    for line in rows('atlas-'+track+'.psv'):
        if line[0].startswith('@'):
            key, title, description = line
            key=key[1:]
            keycheck(key)
            assert all(g['id']!=key for g in groups)
            n=len(groups)
            folder=f"{top}/{n+1:02} {title}"
            note=f"{folder}/{lang} 探索・{title}"
            group=dict(id=key, i=n, name=title, desc=description, ids=[], note=note, uri=uri(note))
            groups.append(group)
            continue
        key,title,keywords,hours,needed,why,first,lab,check,trap,links = line
        assert re.fullmatch(r'[a-z][a-z0-9-]*',key) and key not in byid, key
        needs=[int(x) for x in needed.split()]
        refs=links.split()
        assert 1<=len(needs)<=4 and len(set(needs))==len(needs) and all(1<=i<=24 for i in needs)
        assert len(refs)>=2 and len(refs)==len(set(refs)) and all(k in catalog for k in refs),key
        assert any(catalog[k]['kind']=='影片' for k in refs),key
        assert any(catalog[k]['kind'] in ['文件','教材'] for k in refs),key
        assert all(catalog[k]['cost']=='免費' for k in refs[:2]),key
        assert hours in ('5','10','15') and all(len(s)>=12 for s in (why,first,lab,check,trap)),key
        active.update(refs)
        code=d['prefix']+'E'+str(len(topics)+1).zfill(2)
        note=f"{folder}/{code} {title}"
        topic=dict(id=key, code=code, title=title, tags=keywords, h=int(hours), g=group['i'],
                   needs=needs, why=why, first=first, lab=lab, check=check, trap=trap,
                   refs=refs, note=note, uri=uri(note))
        group['ids'].append(key)
        byid[key]=topic
        topics.append(topic)
    for language,title,goal,seq in rows('routes.psv'):
        if language!=track: continue
        ids=seq.split()
        assert len(ids)==len(set(ids))
        atlas['routes'].append(dict(title=title,goal=goal,ids=ids,h=sum(byid[i]['h'] for i in ids)))
    assert set(byid)=={i for p in atlas['routes'] for i in p['ids']}, set(byid)-{i for p in atlas['routes'] for i in p['ids']}
    assert len(groups)==12 and all(len(g['ids'])==5 for g in groups)
    assert len(atlas['routes'])==15
    atlas['source']='https://csed.acm.org/knowledge-areas/'
    atlas['fields']=[dict(id=code,name=name,question=question,ids=(py if track=='python' else cc).split())
                     for code,name,question,py,cc in rows('fields.psv')]
    assert len({row['id'] for row in atlas['fields']})==17
    assert {i for f in atlas['fields'] for i in f['ids']}==set(byid)
    # Keep one self-check per elective. A reference to its ID stays valid if a title changes.
    seen = set()
    for key, question, one, two, three, letter, reason in rows('selftest-'+track+'.psv'):
        assert key in byid and key not in seen, key
        choices=[one,two,three]
        assert all(choices) and len(set(choices))==3 and letter in ('A','B','C'),key
        assert len(question)>12 and len(reason)>25,key
        seen.add(key)
        byid[key]['prompt']=dict(question=question, choices=choices, correct='ABC'.index(letter), reason=reason)
    assert seen==set(byid),set(byid)-seen
    d['atlas']=atlas
    attach_labs(d)
    d['res']={k:r for k,r in catalog.items() if k in active}
    assert '/' not in ''.join(t['title'] for t in topics)
    from trails import attach_trails
    return attach_trails(d)
