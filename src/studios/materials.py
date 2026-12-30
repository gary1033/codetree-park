"""Deterministic exercise archives and optional Obsidian worksheets."""
from importlib import import_module
import io
import json
import zipfile

from site_config import CS, DEST, PUBLIC, site_path
from . import ROOT, course, TRACKS, SIM_TRACKS


def names(model):
    name = model['name']
    paths = dict(index=f'{name}/00 {name}', canvas=f'{name}/01 學習地圖.canvas')
    for area in model['areas']:
        folder = f"{name}/{area['id']} {area['name']}"
        paths[area['id']] = f"{folder}/00 {area['name']}"
        for key in area['ids']:
            paths[key] = f"{folder}/{key} {model['units'][key]['title']}"
    return paths


def content(track, u, obsidian=False):
    from course_notes import fold
    def reveal(title, text):
        if obsidian:
            return fold(title, text)
        return '<details><summary>'+title+'</summary>\n\n'+text+'\n\n</details>'
    def code(value):
        if track == 'web':
            return '\n\n'.join('~~~'+lang+'\n'+data+'\n~~~'
                                for lang,data in value.items() if data)
        if track in SIM_TRACKS:
            from .experiments import describe
            return '~~~text\n'+describe(u, value)+'\n~~~'
        if track == 'cpu':
            from .cpu import describe
            return '~~~text\n'+describe(u, value)+'\n~~~'
        return '~~~sql\n'+value+'\n~~~'
    q = u['quiz']
    options = '\n'.join(f'- {chr(65+i)}　{option}' for i, option in enumerate(q['options']))
    return '\n\n'.join([
        '## '+u['topic'], u['idea'], '## 動手練習', u['task'], code(u['starter']),
        reveal('提示',u['hint']), reveal('參考做法',code(u['answer'])),
        '## 換個條件再試', u['experiment'],
        '| 我改了什麼 | 預測 | 實際結果 | 我的解釋 |\n| --- | --- | --- | --- |\n| | | | |',
        '## 觀察題', q['q'],options,
        reveal('答案與解析',chr(65+q['answer'])+'　'+q['options'][q['answer']]+'\n\n'+q['why'])])


def practice(track):
    mod = import_module(f'.{track}', __package__)
    model = course(track)
    if track in SIM_TRACKS:
        from .experiments import files as lab_files
        files = lab_files(model)
    else:
        files = mod.files(model['units'])
    start = (ROOT/track/'workshop.md').read_text('utf8')
    files['README.md'] = f"# {model['name']} 練習包\n\n{model['lead']}\n\n"+start
    for area in model['areas']:
        title = area['id']+' '+area['name']
        parts = ['# '+title,area['goal'],f"[{area['reading']}]({area['url']})"]
        for key in area['ids']:
            u = model['units'][key]
            parts += ['---',f"# {key} {u['title']}",content(track,u)]
        files['講義/'+title+'.md'] = '\n\n'.join(parts)+'\n'
    out = io.BytesIO()
    with zipfile.ZipFile(out, 'w') as z:
        for k, body in sorted(files.items()):
            info = zipfile.ZipInfo(k, (2026,12,29,0,0,0))
            z.writestr(info, body.encode(), compress_type=zipfile.ZIP_DEFLATED)
    return out.getvalue()


def worksheets(track):
    from notes import wiki
    model = course(track)
    paths = names(model)
    title = model['name']
    units = model['units']
    files, nodes, edges = {}, [], []
    def page(route, label):
        return f"[{label}]({site_path(track+'.html')}#{route})"
    def unit_link(key):
        return wiki(paths[key],key+' '+units[key]['title'])
    def add(k, heading, *parts):
        meta = dict(title=heading, course=title, chapter=k, status='規劃中',
                    tags=['learning/'+track], created='2026-12-30' if track in SIM_TRACKS else '2026-12-29')
        front = '---\n'+''.join(k+': '+json.dumps(v, ensure_ascii=False)+'\n' for k,v in meta.items())+'---'
        files[paths[k]+'.md'] = '\n\n'.join([front, '# '+heading, *parts])+'\n'
    nav = wiki(paths['index'],title)+'　·　'+wiki(paths['canvas'],'學習地圖')
    index = [model['lead'],wiki(paths['canvas'],'學習地圖')+'　·　'+page('map','互動地圖')+
             '　·　'+page('lab',model['lab'])+'　·　'+page('guide','觀念速查'), model['intro']]
    route = model['route']
    index.append(f"[跨島練習 · {route['name']}]({site_path('math.html')}#{route['path']})　{route['description']}")
    if 'series' in model:
        series=model['series']
        index.append(f"[{series['name']}]({site_path('math.html')}#{series['path']})　{series['description']}")
    for i, area in enumerate(model['areas']):
        a = area['id']
        label = a+' '+area['name']
        station = wiki(paths[a],label)
        link = page('area/'+a,'本區課表')
        reference = f"[{area['reading']}]({area['url']})"
        index.extend(['## '+station, area['goal']+'　'+link])
        roster = '\n'.join('- [ ] '+unit_link(k)+('　·　挑戰' if units[k]['project'] else '') for k in area['ids'])
        add(a,label,nav+'　·　'+link,area['goal'],roster,reference)
        node_id = f'{i+1:016x}'
        nodes.append(dict(id=node_id, type='text', color=str(2+i%4),
                          x=(i if i<4 else 7-i)*505, y=i//4*500, width=440, height=430,
                          text='## '+station+'\n\n'+area['goal']+'\n\n'+roster+'\n\n'+link))
        if i:
            out, into = ('right','left') if i<4 else ('bottom','top') if i==4 else ('left','right')
            edges.append(dict(id=f'{100+i:016x}', fromNode=nodes[-2]['id'],toNode=node_id,
                              fromSide=out, toSide=into, toEnd='arrow'))
        for k in area['ids']:
            u = units[k]
            prerequisites = '、'.join(unit_link(p) for p in u['prior']) or '可以直接開始'
            related = []
            if 'related' in u:
                dest = u['related']
                href = site_path(dest['track']+'.html')+'#learn/'+dest['id']
                related.append(f"[跨島延伸 · {dest['id']}]({href})　{dest['description']}")
            add(k,k+' '+u['title'],nav+'　·　'+station,
                page('learn/'+k,'開啟互動課堂')+'　·　'+str(u['minutes'])+' 分鐘',
                '建議先修　'+prerequisites, content(track,u,True), '## 延伸閱讀',reference,*related)
    add('index',title,*index)
    files[paths['canvas']] = json.dumps(dict(nodes=nodes,edges=edges),ensure_ascii=False,indent=2)+'\n'
    assert len(files)==50
    return files


def install():
    """Only an explicit --add-studios invocation writes to the optional local vault."""
    if PUBLIC or not DEST.is_dir() or DEST.resolve().parent != CS.resolve():
        raise RuntimeError('Expected an existing local course.')
    files = {k:v for track in TRACKS for k,v in worksheets(track).items()}
    if any((DEST/k).resolve() != DEST.resolve()/k for k in files):
        raise RuntimeError('Unexpected studio destination.')
    count = 0
    for k, text in files.items():
        path = DEST/k
        if path.exists():
            continue
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open('x', encoding='utf8', newline='\n') as f:
            f.write(text)
        count += 1
    print(f'Added {count} studio files, preserved {len(files)-count} existing files.')
