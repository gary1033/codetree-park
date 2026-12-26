"""Python graded worksheets. No vault reads are used for public output."""
from coursebook import INDEX, FOLDER, LEVELS, note_name, primary_ids, path_to
from course_pack import ARCHIVE
from notes import fm, web, wiki
from site_config import PUBLIC, DEST, CS, site_path

CREATED = '2026-12-26'


def guide_name(land, index):
    return f"{FOLDER}/{index:02} {land['name']}/00 {land['name']}分級課表"


def unit_link(book, key, label=None):
    u = book[key]
    return wiki(note_name(u), label or (key + ' ' + u['title']))


def text_link(title, url):
    return '[' + title.replace('[', '［').replace(']', '］') + '](' + url.replace('(', '%28').replace(')', '%29') + ')'


def fold(label, body, kind='tip'):
    return f'> [!{kind}]- {label}\n' + '\n'.join('> ' + s if s else '>' for s in body.splitlines())


def fence(text, mode='text'):
    return '~~~' + mode + '\n' + text.rstrip('\n') + '\n~~~'


def front(title, key, **meta):
    return fm(title, key, 'Python', 'learning/coursebook', created=CREATED, **meta).rstrip()


def index_page(d):
    book = d['coursebook']
    rows = [front('Python 分級課程索引', 'python-courses'), '', '# Python 分級課程索引', '',
            web(d, '開啟分級課表', 'courses') + '　·　' + web(d, '名詞速查', 'terms') + '　·　' + wiki(d['names']['regionCanvas'], '原有大區地圖') +
            '　·　' + text_link('下載分級課程練習包', site_path(ARCHIVE)), '',
            '每個方向有入門、實作、進階三堂獨立課程，84 個方向共 252 堂，加上 18 個大區專題。原來的 84 章保留為延伸案例，可按需要回看。', '',
            '## 第一次怎麼走', '',
            '1. 從 ' + unit_link(book, 'P01A') + ' 出發，沿「下一堂」接到條件判斷和迴圈，再逐步補齊函式與容器。',
            '2. 想先做作品時，點下方的專題，從先修課連回需要的基礎。網頁可選擇只排目標所需的課，重複先修只算一次。',
            '3. 每週預設安排 10 小時，入門、實作、進階和專題分別預留 30、45、75 和 150 分鐘。延伸作品與額外除錯另計。' +
            web(d, '調整分級課週計畫', 'path/all') + '。',
            '4. 每堂先預測輸出，再看變數重播、完成觀念自測和改寫。筆記的核取方塊用來記錄自己的解題證據，和瀏覽器進度分開保存。', '',
            '## 選擇方向', '']
    for i, land in enumerate(d['trails']['lands'], 1):
        project = f'PR{i:02}'
        count = len(primary_ids(i, land))-1
        rows += ['### ' + wiki(guide_name(land, i), f"{i:02} {land['name']}") + f'　{count} 堂與一份專題', '',
                 land['about'], '', '、'.join(p['name'] for p in land['parts']), '',
                 unit_link(book, project) + '　·　' + web(d, '排到這份專題', 'path/'+project), '']
    return '\n'.join(rows)


def district_page(d, land, i, sequence):
    book = d['coursebook']
    name, code = land['name'], land['id']
    project = sequence[-1]
    bridge = [key for key in path_to(book, sequence) if book[key]['area'] != code]
    rows = [front(name + '分級課表', 'python-' + code, units=len(sequence)), '', '# ' + name + '分級課表', '',
            wiki(INDEX, '全部大區') + '　·　' + web(d, '本區網頁課表', 'courses/' + code) + '　·　' +
            web(d, '安排本區課程和先修', 'path/' + code) + '　·　' + web(d, '查本區名詞', 'terms/' + code), '', land['about'], '', '## 從哪一堂開始', '']
    if bridge:
        rows += ['如果已經具備這些基礎，可以直接從本區第一堂開始。以下連結依學習順序排列，重複技能只列一次。', '',
                 ' → '.join(unit_link(book, k, k+' '+book[k]['topic']) for k in bridge), '']
    else:
        rows += ['先從輸入與輸出開始，沿下方順序試跑程式。遇到新的符號，先用一組小數字逐步對照變數，再看題目要求。', '']
    rows += ['## 本區建議順序', '']
    for j, k in enumerate(sequence, 1):
        unit = book[k]
        rows += [f"{j}. " + unit_link(book, k) + f"　{LEVELS[unit['level']]} · {unit['minutes']} 分　·　{unit['term']['name']}"]
    rows += ['', '## 以作品為目標', '', unit_link(book, project) + '　·　' +
             web(d, '只排專題需要的課', 'path/' + project), '', book[project]['lead'], '']
    rows += ['- [ ] ' + aim for aim in book[project]['milestones']]
    rows += ['', '## 我想繼續的方向', '']
    for key in land['onward']:
        j, dest = next((j, r) for j, r in enumerate(d['trails']['lands'], 1) if r['id'] == key)
        rows += ['- ' + wiki(guide_name(dest, j), dest['name']) + '　' + dest['about']]
    return '\n'.join(rows)+'\n'


def sheet(d, u, index, land, sequence, sources):
    book, key = d['coursebook'], u['id']
    position = sequence.index(key)
    def unit(k, label=None):
        return unit_link(book, k, label)
    guide = wiki(guide_name(land, index), land['name'] + '課表')
    nav = '　·　'.join([wiki(INDEX, '全部大區'), guide, web(d, '網頁上課', 'learn/'+key),
                       web(d, '排出先修路線', 'path/'+key)])
    level = LEVELS[u['level']]
    lines = [front(u['title'], key, level=level, region=land['name'], minutes=u['minutes'],
                   aliases=[key+' '+u['title'], u['term']['name']]), '', '# ' + key + ' ' + u['title'], '', nav, '',
             f"**{level}**　{u['topic']} · 本區第 {position+1} / {len(sequence)} 堂 · 建議 {u['minutes']} 分鐘", '',
             u['lead'], '', '**直接先修**　'+('　·　'.join(unit(k) for k in u['prior']) or '從這一堂開始即可。'), '']
    if u['milestones']:
        lines += ['## 專題驗收', ''] + ['- [ ] ' + s for s in u['milestones']] + ['']
    term = u['term']
    lines += ['> [!info] ' + term['name'], '> ' + term['text'], '>',
              '> ' + '　·　'.join(text_link(t, url) for t, url in term['readings']), '']
    for name, body in u['sections']:
        lines += ['## '+name, '', body, '']
    lines += ['> [!warning] 容易出錯的地方', '> ' + u['error'], '',
              '## 從輸入追到輸出', '', web(d, '執行這份範例', 'learn/'+key+'/run'), '',
              '**輸入格式**　' + u['format'], '', fence(u['code'], 'python'), '']
    start = 1
    for end, detail in u['steps']:
        span = str(start) if start == end else f'{start}–{end}'
        lines += [f'- **第 {span} 行**　{detail}']
        start = end + 1
    w = u['worked']
    i = w['index']
    walkthrough = '\n\n'.join(str(j)+'. '+s for j, s in enumerate(w['steps'], 1))
    lines += ['', '## 先猜輸出', '', w['question'], '', f"原始範例第 {i+1} 組輸入", '', fence(u['inputs'][i]), '',
              '**我預測的輸出**', '', fold('看三步推導與答案', walkthrough+'\n\n原始輸出\n\n'+fence(u['sample'][i]), 'example'),
              '', web(d, '在網頁核對預測', 'learn/'+key+'/predict')]
    quiz = u['quiz']
    lines += ['', '## 觀念自測', '', quiz['question'], '']
    lines += [f"- {chr(65+i)}　{choice}" for i, choice in enumerate(quiz['choices'])]
    lines += ['', fold('檢查觀念', chr(65+quiz['correct'])+'　'+quiz['choices'][quiz['correct']]+'\n\n'+quiz['reason']), '',
              '## 改寫任務', '', u['task'], '', web(d, '在編輯器挑戰改寫', 'learn/'+key+'/task'), '',
              fold('先看提示', u['tip']), '']
    for i, (stdin, sample, answer) in enumerate(zip(u['inputs'], u['sample'], u['answers'], strict=True), 1):
        lines += [fold(f'第 {i} 組測資與兩種預期結果',
                       '輸入\n\n'+fence(stdin)+'\n\n原始範例\n\n'+fence(sample)+'\n\n改寫後\n\n'+fence(answer), 'example'), '']
    case = u['extra']
    lines += ['### 加測一組', '', '先手算這筆新輸入，再用改寫後的程式驗證。', '', fence(case['stdin']), '',
              fold('核對加測結果與推導', fence(case['stdout'])+'\n\n'+case['why'], 'example'), '']
    lines += [fold('讀取參考解法與推導', u['why']+'\n\n'+fence(u['solution'], 'python'), 'success'), '']
    if 'extension' in u:
        lines += ['## 自主實驗', '', u['extension'], '']
    lines += ['## 實作紀錄', '', '- [ ] 我能用自己的話解釋第一組輸出。',
              '- [ ] 完成改寫並跑過三組測資。', '- [ ] 解釋加測結果與預測的差異。', '- [ ] 另外驗證一筆自己設計的輸入。', '',
              '**我的輸入與預測**', '', '**實際結果與差異**', '', '**我會怎麼改**', '',
              '## 延伸案例與教材', '']
    for parent in ([u['parent']] if u['parent'] else [c for part in land['parts'] for c in part['codes']]):
        lesson = d['lessons'][parent]
        main = lesson['guide']['reference']
        video = lesson['video']
        extra = d['res'][lesson['reading']['ref']]
        lines += ['- ' + wiki(sources[parent]['note'], parent + ' ' + lesson['name']),
                  '  - ' + text_link(main[0], main[1]) + '　·　' + text_link(extra['title'], extra['url']),
                  '  - ' + text_link('影片 · ' + video[1] + ' · ' + video[2], 'https://www.youtube.com/watch?v=' + video[0]),
                  '  - ' + video[3]]
    prev = unit(sequence[position-1], '上一堂 · '+sequence[position-1]) if position else guide
    nxt = unit(sequence[position+1], '下一堂 · '+sequence[position+1]) if position+1 < len(sequence) else wiki(INDEX, '選擇下一區')
    lines += ['', '---', '', prev + '　·　' + nxt, '']
    return '\n'.join(lines)


def course_files(d):
    from trail_notes import station_data
    _, sources = station_data(d)
    new = {INDEX+'.md': index_page(d)}
    for i, r in enumerate(d['trails']['lands'], 1):
        order = primary_ids(i, r)
        new[guide_name(r, i)+'.md'] = district_page(d, r, i, order)
        for k in order:
            unit = d['coursebook'][k]
            new[note_name(unit) + '.md'] = sheet(d, unit, i, r, order, sources)
    assert len(new) == 289
    return new


def install_courses(tracks):
    """Only create missing graded notes. Never rewrite an existing worksheet."""
    if PUBLIC or not DEST.is_dir() or DEST.resolve().parent != CS.resolve():
        raise RuntimeError('An existing local course is required.')
    from notes import artifacts
    all_notes = artifacts(tracks)
    selected = {k: v for k, v in all_notes.items() if k.startswith(FOLDER+'/')}
    assert len(selected) == 289
    base = (DEST/FOLDER).resolve()
    if not base.is_relative_to(DEST.resolve()) or base.parent != (DEST/'Python').resolve() or (DEST/FOLDER).is_symlink():
        raise ValueError('Invalid coursebook destination')
    for key in all_notes:
        p = DEST / key
        if key not in selected:
            if not p.is_file():
                raise FileNotFoundError('Install the original course first: '+key)
            continue
        if not p.resolve().is_relative_to(base) or p.is_symlink():
            raise ValueError(key)
    made = 0
    for key, text in selected.items():
        path = DEST / key
        path.parent.mkdir(parents=True, exist_ok=True)
        if path.exists():
            continue
        with path.open('x', encoding='utf-8', newline='\n') as f:
            f.write(text)
        assert path.read_text('utf-8') == text
        made += 1
    print(f'Added {made} notes. Preserved {len(selected)-made} existing graded notes.')
    print(DEST / (INDEX+'.md'))
