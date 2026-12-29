"""Portable practice and optional notes, both generated from the same Git curriculum."""
import io
import json
import zipfile

from site_config import CS, DEST, PUBLIC, ROOT, site_path
from . import CANVAS, FOLDER, INDEX, REFERENCE, doc_url, note_name, region_name, regions
from .course import UNITS


def solution(u):
    def show(cmd):
        if isinstance(cmd, str):
            return f'`{cmd}`'
        return f"在編輯器儲存 `{cmd['file']}`，內容為 `{cmd['text']}`"
    return '\n'.join(f"{i}. {show(step['action'])}　{step['tip']}" for i, step in enumerate(u['steps'], 1))


def reading(u):
    return '　·　'.join(f"[{doc_url(k).split('/')[-1]}]({doc_url(k)})" for k in u['docs'])


def quiz(u):
    q = u['quiz']
    ans = q['answer']
    choices = '\n'.join(f"- {chr(65+i)}　{s}" for i, s in enumerate(q['options']))
    return q['q']+'\n\n'+choices, f"{chr(65+ans)}　{q['options'][ans]}\n\n{q['why']}"


def practice():
    files = {'README.md': (ROOT/'src/gitisle/workshop.md').read_text('utf8'),
             'park/park.txt': '星光樂園\n', 'park/time.txt': '09:00\n'}
    for area in regions():
        texts = ['# '+area['name'], area['goal'], '這份講義搭配 Git 時光島內建情境。請用對應課號開課，每課的版本庫會獨立準備。']
        for u in UNITS:
            if u['area'] == area['id']:
                question, answer = quiz(u)
                texts.extend([f"## {u['id']} {u['title']}", u['lead'], u['idea'], '提醒　'+u['trap'],
                              '### 操作與觀察', solution(u), '### 自我檢查', question,
                              '<details><summary>核對答案</summary>\n\n'+answer+'\n\n</details>', reading(u)])
        files[f"講義/{area['id']} {area['name']}.md"] = '\n\n'.join(texts)+'\n'
    files['指令速查.md'] = '# Git 指令速查\n\n'+'\n\n'.join(
        f"## [{doc_url(k).split('/')[-1]}]({doc_url(k)})\n\n{s}" for k,s in REFERENCE.items())+'\n'
    out = io.BytesIO()
    with zipfile.ZipFile(out,'w') as z:
        for path, body in files.items():
            entry = zipfile.ZipInfo(path, (2026,12,29,0,0,0))
            z.writestr(entry, body.encode(), compress_type=zipfile.ZIP_DEFLATED)
    return out.getvalue()


def worksheets():
    from course_notes import fold
    from notes import wiki
    areas = regions()
    units = {u['id']: u for u in UNITS}
    files = {}
    nodes, edges = [], []

    def link(key):
        u = units[key]
        return wiki(note_name(areas[int(u['area'])-1],u),key+' '+u['title'])

    def page(route, label):
        return f"[{label}]({site_path('git.html')}#{route})"

    def write(path, key, title, parts):
        meta = dict(title=title, course=FOLDER, chapter=key, status='規劃中',
                    tags=['learning/git','版本控制'], created='2026-12-29')
        head = '---\n'+''.join(k+': '+json.dumps(v,ensure_ascii=False)+'\n' for k,v in meta.items())+'---'
        files[path+'.md'] = '\n\n'.join([head, '# '+title, *parts])+'\n'

    entry = wiki(INDEX,FOLDER)+'　·　'+wiki(CANVAS,'學習地圖')
    index = [wiki(CANVAS,'學習地圖')+'　·　'+page('map','互動地圖')+'　·　'+page('lab','自由練習')+'　·　'+page('guide','指令速查'),
             '先選一區，完成四堂課後再獨立挑戰。每次切到新課都有自己的練習庫。進度由瀏覽器和筆記分開保存。',
             '每次操作前，先預測哪一個位置會變動。操作後再核對工作目錄、暫存區和 HEAD。']
    for i, area in enumerate(areas):
        label = area['id']+' '+area['name']
        station = wiki(region_name(area),label)
        launch = page('area/'+area['id'],'開啟本區')
        index.extend(['## '+station, area['goal']+'　'+launch])
        roster = '\n'.join('- [ ] '+link(k)+('　·　挑戰' if units[k]['project'] else '') for k in area['ids'])
        write(region_name(area), 'GA'+area['id'],label,[entry+'　·　'+launch, area['goal'],roster])
        n = f'{i+1:016x}'
        nodes.append(dict(id=n,type='text',color=str((2,3,4,5)[i%4]), x=(i if i<4 else 7-i)*490,
                          y=(i//4)*460,width=410,height=370,
                          text='## '+station+'\n\n'+area['goal']+'\n\n'+roster+'\n\n'+launch))
        if i:
            out, into = ('right','left') if i<4 else ('bottom','top') if i==4 else ('left','right')
            edges.append(dict(id=f'{100+i:016x}',fromNode=nodes[-2]['id'],toNode=n,
                              fromSide=out,toSide=into,toEnd='arrow'))
        for k in area['ids']:
            u = units[k]
            q, answer = quiz(u)
            before = int(k[1:])-1
            links = [link(f'G{j:02}') for j in (before,before+2) if 1<=j<=len(UNITS)]
            write(note_name(area,u),k,k+' '+u['title'],[
                entry+'　·　'+station, page('learn/'+k,'開啟本課練習庫')+'　·　'+str(u['minutes'])+' 分鐘',
                '## 情境',u['lead'],u['idea'],'> [!warning] 容易誤判的地方\n> '+u['trap'],
                '## 預測與操作','\n'.join('- [ ] '+s['tip'] for s in u['steps']),
                fold('核對操作順序',solution(u)),'## 我觀察到的變化',
                '| 工作目錄 | 暫存區 | HEAD | 分支與遠端 |\n| --- | --- | --- | --- |\n| | | | |',
                '## 自我檢查',q,fold('查看答案與解析',answer),'## Git 官方手冊',reading(u),
                '## 相鄰課程','　·　'.join(links)])
    write(INDEX,'G',FOLDER,index)
    files[CANVAS] = json.dumps(dict(nodes=nodes,edges=edges),ensure_ascii=False,indent=2)+'\n'
    assert len(files)==50 and len({item['id'] for item in nodes+edges})==15
    return files


def install():
    """Explicit opt-in for an existing course. Never modify existing notes."""
    if PUBLIC or not DEST.is_dir() or DEST.resolve().parent != CS.resolve():
        raise RuntimeError('Expected an existing local course.')
    base = (DEST/FOLDER).resolve()
    files = worksheets()
    if base != DEST.resolve()/FOLDER or any((DEST/k).resolve() != DEST.resolve()/k for k in files):
        raise RuntimeError('Unexpected Git course destination.')
    made = 0
    for k, body in files.items():
        path = DEST/k
        if path.exists():
            continue
        path.parent.mkdir(parents=True,exist_ok=True)
        with path.open('x', encoding='utf8', newline='\n') as f:
            f.write(body)
        made += 1
    print(f'Added {made} Git notes and maps, preserved {len(files)-made} existing files.')
