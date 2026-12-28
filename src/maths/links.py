"""Source-checked links between separate islands. The learning stores stay independent."""
from . import ROOT, LEVELS, catalog, check_graph, required, split

PAIRS = """P11B C14B
P14A CR03
PE09B CE30D
PE51B C13C
P20A C22C
P22B C21D
PE27C C22B
PE27A C22D
PE39A CE40C
PE57A CE54B
PE57C C20A
PE28B CE36D
PE45A CE42B
PE45B CE41A
PE43B CE44A
PE44B CE54A""".splitlines()

PRESETS = [
    ('二分搜尋與證明', ['M03D','P11B','C14B']),
    ('並行交錯實驗', ['MR03','PE09B','CE30D']),
    ('路線與排程', ['M10B','PE51B','C13C']),
    ('效能比較', ['MR08','PE27C','C22D']),
    ('機器學習', ['M30C','PE28B','CE36D']),
    ('浮點數', ['M31C','PE57C','C20A']),
    ('座標與圖學', ['M41D','PE45B','CE41A']),
    ('訊號與控制', ['MR16','PE44B','CE54A']),
]


def make_guides(regions):
    guides={}
    for i,line in enumerate((ROOT/'guides.psv').read_text('utf8').splitlines()):
        key,notation,tex,meaning,scope,question,solution=split(line,7)
        required(key==f'{i+1:02}' and len(meaning)>=26 and len(solution)>=30,'guide content',key)
        zone=regions[i//3]
        guides[key]=dict(key=key,area=zone['id'],topic=zone['topics'][i%3],notation=notation,tex=tex,
                         meaning=meaning,scope=scope,question=question,solution=solution)
    required(len(guides)==48 and len({g['question'] for g in guides.values()})==48,'guide count')
    return guides


def unit_guides(model,u):
    if u['group']:
        return [model['guides'][f"{u['group']:02}"]]
    return [g for g in model['guides'].values() if g['area']==u['area']]


def integration(tracks):
    regions, units = catalog()
    pairs = {z['id']:keys.split() for z,keys in zip(regions,PAIRS,strict=True)}
    sources = {z['id']:[] for z in regions}
    for line in (ROOT/'readings.psv').read_text('utf8').splitlines():
        key, title, link, tip = split(line,4)
        required(link.startswith('https://') and all(link!=s[1] for s in sources[key]),key,title)
        sources[key].append((title,link,tip))
    required(all(len(a)>=3 for a in sources.values()), 'each region needs a reading list')
    courses = {}
    for track,data in tracks.items():
        for k,u in data['coursebook'].items():
            summary = {f:u[f] for f in ('title','topic','minutes','prior','area')}
            courses[k] = dict(summary, track=track, math=[])
    check_graph(courses)
    for line in (ROOT/'bridges.txt').read_text('utf8').splitlines():
        if not line or line.startswith('#'):continue
        m, *lessons = line.split()
        required(m in units and lessons,'math bridge',m)
        for k in lessons:
            required(k in courses and m not in courses[k]['math'],'bridge',k,m)
            courses[k]['math'].append(m)
    for zone in regions:
        for k in pairs[zone['id']]:
            original=tracks[courses[k]['track']]['coursebook'][k]
            courses[k]['example']=[original['inputs'][0],original['answers'][0]]
            required(set(zone['ids']).intersection(courses[k]['math']), 'representative bridge',zone['name'],k)
    for track,data in tracks.items():
        data['mathLinks']={k:[[m,units[m]['title']] for m in courses[k]['math']]
                           for k in data['coursebook'] if courses[k]['math']}
    required(all(k in units or k in courses for _,goals in PRESETS for k in goals),'unknown preset goal')
    return dict(regions=regions,units=units,courses=courses,levels=LEVELS,sources=sources,pairs=pairs,plans=PRESETS,
                guides=make_guides(regions))
