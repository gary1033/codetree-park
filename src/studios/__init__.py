"""Course data shared by the self-contained, offline studio pages."""
from functools import lru_cache
from html import escape
from importlib import import_module
import base64
import json
from pathlib import Path

from pathways import uri
from site_config import PUBLIC
from .paths import RELATED, SERIES, route

ROOT = Path(__file__).resolve().parent
SIM_TRACKS = tuple(SERIES)
TRACKS = ('sql', 'web', 'cpu', *SIM_TRACKS)


def lesson(title, topic, idea, task, starter, answer, hint, experiment, quiz, **props):
    """Keep the explanation, live task and observation question together."""
    question, correct, wrong1, wrong2, why = quiz
    options = [correct, wrong1, wrong2]
    assert len(set(options)) == 3 and all(options) and why, title
    return dict(title=title, topic=topic, idea=idea, task=task, starter=starter,
                answer=answer, hint=hint, experiment=experiment, **props,
                quiz=dict(q=question, options=options, why=why))


@lru_cache
def course(track):
    assert track in TRACKS
    mod = import_module(f'.{track}', __name__)
    regions, units = [], {}
    assert len(mod.AREAS) == 8 and len(mod.UNITS) == 40
    for i, (name, topic, goal, ride, parents, reading, url) in enumerate(mod.AREAS):
        area = f'{i+1:02}'
        ids = [f'{mod.PREFIX}{i*5+j+1:02}' for j in range(5)]
        regions.append(dict(id=area, name=name, topic=topic, goal=goal,
                            ride=ride, ids=ids, reading=reading, url=url))
        for j, key in enumerate(ids):
            n = i*5+j
            raw = mod.UNITS[n]
            prior = [ids[j-1]] if j else [f'{mod.PREFIX}{k:02}' for k in parents]
            assert all(p in units for p in prior), (key, prior)
            assert all(raw[k] for k in ('title', 'topic', 'idea', 'task', 'hint', 'experiment')), key
            assert raw['answer'] != raw['starter'], key
            quiz = raw['quiz'].copy()
            choices = quiz['options'].copy()
            position = (n*7 + i + (j//2) + ord(mod.PREFIX)) % 3
            choices.insert(position, choices.pop(0))
            quiz.update(options=choices, answer=position)
            unit = dict(raw, quiz=quiz, id=key, area=area, project=j == 4, prior=prior,
                        minutes=(35 if i < 4 else 45) if j == 4 else (15 if i < 3 else 25))
            if key in RELATED:
                target, dest, desc = RELATED[key]
                unit['related'] = dict(track=target, id=dest, description=desc)
            units[key] = unit
    for field in ('title', 'idea', 'task', 'experiment'):
        assert len({u[field] for u in units.values()}) == len(units), (track, field)
    assert len({u['quiz']['q'] for u in units.values()}) == 40
    extra = {}
    if track in SIM_TRACKS:
        assert mod.PREFIX==SERIES[track]
        extra['series']=route('series')
        position=SIM_TRACKS.index(track)
        if position+1<len(SIM_TRACKS):
            following=SIM_TRACKS[position+1]
            info=import_module(f'.{following}', __name__).INFO
            extra['following']=dict(track=following,title=info['short'],id=SERIES[following]+'01')
    return dict(track=track, areas=regions, units=units, route=route(track), **mod.INFO, **extra)


def planner():
    fields = ('topic', 'title', 'area', 'prior', 'minutes')
    return {key: dict(track=track, math=[], **{k:u[k] for k in fields})
            for track in TRACKS for key, u in course(track)['units'].items()}


def directory():
    return {t:dict(name=course(t)['name'], short=course(t)['short'], prefix=next(iter(course(t)['units']))[0])
            for t in TRACKS}


def portal_fields(arrow):
    tickets, radios, links, prefixes = [], [], [], {'git':'G'}
    for track, info in directory().items():
        lang, place = info['name'].split(' ',1)
        full = info['name'] if lang==info['short'] else info['name']+' · '+info['short']
        prefixes[track] = info['prefix']
        tickets.append(f"""<article class="course {track}-park"><a class="primary ticket" href="{track}.html" aria-label="進入 {full}學習地圖" title="{full}">
<span class="hit"></span>
<span class="plaque"><span class="board-title"><strong>{lang}</strong>{place}</span><span class="board-sub">8 大區 · 32 堂 · 8 挑戰</span></span><span class="go">{arrow}</span>
</a></article>""")
        label = dict(os='系統',net='網路',algo='演算法',ml='AI').get(track,lang)
        radios.append(f'<label><input type="radio" name="quick-lang" value="{track}">{label}</label>')
        links.append(f'<a href="{track}.html">{full}</a>')
    return dict(STUDIO_TICKETS='\n'.join(tickets), STUDIO_RADIO='\n'.join(radios),
                STUDIO_LINKS='、'.join(links), STUDIO_PREFIX=json.dumps(prefixes, separators=(',',':')))


def card(track):
    model = course(track)
    name = model['name']
    arrow = '<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>'
    links = ''.join(f'<a href="{track}.html#area/{a["id"]}"><span>{a["id"]}</span>{escape(a["name"])}{arrow}</a>'
                    for a in model['areas'])
    sample = model['focus']
    start = next(iter(model['units']))
    return f"""<article class="{track}-park"><div class="guide-line"><h3>{name}</h3>
    <a href="{track}.html#map">看全景 {arrow}</a></div>
    <a class="course-entry" href="{track}.html#catalog">{model['short']} 課表　32 堂 ＋ 8 挑戰{arrow}</a>
    <div class="route" role="group" aria-label="{model['short']} 大區">{links}</div>
    <a class="express" href="{track}.html#lab">{model['lab']}{arrow}</a>
    <a class="trace-entry" href="{track}.html#learn/{sample}">{sample} · {escape(model["units"][sample]["title"])}{arrow}</a>
    <a class="trace-entry" href="{track}.html#guide">觀念速查與延伸閱讀{arrow}</a>
    <div class="launch"><a class="button primary" href="{track}.html" aria-label="{name}學習地圖">學習地圖</a>
    <a class="button light" href="{track}.html#learn/{start}">從第一堂開始</a></div></article>"""


def page(track, load, render, logo, pack):
    from .materials import names
    model = course(track)
    paths = names(model)
    mod = import_module(f'.{track}', __name__)
    data = dict(model, note=uri(paths['index']),
                units={k:dict(u, note=uri(paths[k])) for k,u in model['units'].items()},
                pack='' if PUBLIC else base64.b64encode(pack).decode('ascii'),
                runtime={} if track in SIM_TRACKS else mod.runtime(load))
    # HTML examples and the JS parser can contain both comment and script tokens.
    # Escape every opening angle bracket before embedding JSON in a script element.
    payload = json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    modules = ['progress', *(['cpu/simulator'] if track == 'cpu' else []), f'{track}/lab', 'app']
    style = 'experiment' if track in SIM_TRACKS else track+'/lab'
    if track in SIM_TRACKS:
        modules = ['progress', 'simulation', f'{track}/lab', 'experiment', 'app']
    return render(load('studios/page.html'), LOGO=logo, TITLE=model['name'], CONTENT=payload,
                  CSS='\n'.join(load(f+'.css') for f in ('site', 'park', 'isle-map', 'studios/common',
                                                            f'studios/{style}')),
                  SHARED='\n'.join(load(f+'.js') for f in ('icons', 'park-art', 'park', 'isle-map')),
                  MODULES='\n'.join(load(f'studios/{f}.js') for f in modules)).encode()
