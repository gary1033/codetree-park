"""Render the two regional atlases from the same chapter partition as the web app."""
import json
import random
from notes import fm, web, wiki


def entrances(tracks):
    lines = ['## 18 大區總覽', '',
             '從左到右看五個地圖分段。每門有 18 個大區和 36 條區內支線，先挑一個目標再展開章節。', '']
    for d in tracks.values():
        n = d['names']
        links = [wiki(n['regionCanvas'], '大區總覽 Canvas'), wiki(n['regionIndex'], '支線與起步先備'),
                 web(d, '網頁全景', 'map/panorama')]
        lines.append(f"- **{d['lang']}**　" + ' · '.join(links))
    return lines + ['']


def regional_files(d):
    lang, n, trails = d['lang'], d['names'], d['trails']
    coasts, lands, stations = trails['coasts'], trails['lands'], trails['stations']
    chapters = {f"{d['prefix']}{w['n']:02}": w for w in d['weeks']}
    chapters.update({t['code']: t for t in d['atlas']['topics']})
    labels = {r['id']: f"{i:02} {r['name']}" for i, r in enumerate(lands, 1)}
    routes = {r['id']: r['name'] for r in trails['routes']}

    def heading(key, title=None):
        return wiki(n['regionIndex'] + '#' + labels[key], title or labels[key])

    def lesson(code):
        return wiki(chapters[code]['note'], code + ' ' + stations[code]['label'])

    def hours(codes):
        return sum(chapters[c].get('h', 5) for c in codes)

    # Headers are connected to explain the reading order. Cards are free choices.
    # Cross-region prerequisite edges live in the station graph, never inferred from proximity.
    rng = random.Random(937 if lang == 'Python' else 1651)
    nodes, edges = [], []

    def uid():
        return f"{rng.getrandbits(64):016x}"

    def card(x, y, width, height, color, text):
        node = dict(id=uid(), type='text', x=x, y=y, width=width, height=height,
                    color=color, text=text)
        nodes.append(node)
        return node['id']

    nav = ' · '.join([wiki(n['regionCanvas'], '大區總覽'), web(d, '網頁全景', 'map/panorama'),
                      wiki(n['trailCanvas'], '84 站地圖'), wiki(n['trailIndex'], '先備索引'),
                      wiki(n['trailGuide'], '39 條路線')])
    body = [fm(lang + ' 大區索引', 'map-regions', lang).rstrip(), '', '# ' + lang + ' 大區索引', '', nav, '',
            '> [!tip] 選一區開始', '> 五個分段由左到右排列。點支線名稱開啟網頁，點章節編號打開筆記。',
            '> 起步先備只列第一章的直接需求。要把全區用到的能力依序補齊，請選「連同先備一起走」。',
            '> 章節時數不含區外先備。選修編號有 E，每章在這份索引只歸入一個大區。', '']

    card(0, -185, 2240, 145, '4' if lang == 'Python' else '5',
         f'# {lang}　18 大區總覽\n\n按箭頭從左往右選方向，也可以直接跳區。' +
         '　·　'.join([wiki(n['regionIndex'], '查看 36 條支線'), wiki(n['trailIndex'], '先備索引'),
                     web(d, '打開互動全景', 'map/panorama')]))
    previous = None
    for i, coast in enumerate(coasts):
        group = [r for r in lands if r['coast'] == i]
        color = ['4', '5', '6', '2', '3'][i]
        x = i * 460
        body.extend([f"**{coast}**　" + ' · '.join(heading(r['id']) for r in group), ''])
        total = sum(len(p['codes']) for r in group for p in r['parts'])
        head = card(x, 0, 400, 120, color, f"## {i+1}　{coast}\n\n{len(group)} 個大區　·　{total} 章")
        if previous:
            edges.append(dict(id=uid(), fromNode=previous, toNode=head, fromSide='right', toSide='left',
                              toEnd='arrow', fromEnd='none'))
        previous = head
        for j, r in enumerate(group):
            key = r['id']
            codes = [c for p in r['parts'] for c in p['codes']]
            info = f"{len(codes)} 章 · 約 {hours(codes)} 小時"
            card(x, 160 + 310 * j, 400, 276, color,
                 '## ' + labels[key] + '\n\n' + info + '\n\n' + r['about'] + '\n\n' +
                 heading(key, '支線與起步先備') + ' · ' + web(d, '進入大區', 'map/region-' + key))

    for r in lands:
        key = r['id']
        codes = [c for p in r['parts'] for c in p['codes']]
        first = codes[0]
        s = stations[first]
        scope = 'map/region-' + key
        body += ['## ' + labels[key], '', r['about'], '',
                 f"**{coasts[r['coast']]}**　{len(codes)} 章，約 {hours(codes)} 小時　" +
                 web(d, '進入大區', scope) + ' · ' + web(d, '連同先備一起走', 'map/plan-region-' + key), '',
                 '**起步先備**　' + s['ability'], '']
        if s['needs']:
            body += ['- 先看　' + '、'.join(lesson(c) for c in s['needs'])]
        if s['oneOf']:
            body += ['- 分支作品擇一　' + '、'.join(lesson(c) for c in s['oneOf'])]
        if s['needs'] or s['oneOf']:
            body += ['- ' + web(d, '追溯 ' + first + ' 的完整先備', 'map/pre-' + first + '/' + first), '']
        for j, p in enumerate(r['parts'], 1):
            body += ['- **' + web(d, p['name'], scope + '-' + str(j)) + '**　約 ' + str(hours(p['codes'])) + ' 小時',
                     '  - ' + ' → '.join(lesson(c) for c in p['codes'])]
        body += ['', '建議延伸　' + ' · '.join(heading(k) for k in r['onward']) + '　｜　' +
                 web(d, routes[r['featured']], 'map/' + r['featured']), '', nav, '']

    return {n['regionCanvas']: json.dumps(dict(nodes=nodes, edges=edges), ensure_ascii=False, indent=2) + '\n',
            n['regionIndex'] + '.md': '\n'.join(body)}
