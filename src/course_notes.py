"""Python and C++ graded worksheets. No vault reads are used for public output."""
from cpp_workshops import guide_excerpt, guide_label, guide_language
import coursebook as py_book
import cpp_coursebook as cpp_book
from coursebook import path_to
from course_pack import ARCHIVE
from notes import fm, web, wiki
from site_config import PUBLIC, DEST, CS, site_path

BOOKS = {'python': py_book, 'cpp': cpp_book}
CREATED = {'python': '2026-12-26', 'cpp': '2026-12-27'}


def guide_name(d, land, index):
    return f"{BOOKS[d['track']].FOLDER}/{index:02} {land['name']}/00 {land['name']}分級課表"


def unit_link(d, key, label=None):
    u = d['coursebook'][key]
    return wiki(BOOKS[d['track']].note_name(u), label or (key + ' ' + u['title']))


def text_link(title, url):
    return '[' + title.replace('[', '［').replace(']', '］') + '](' + url.replace('(', '%28').replace(')', '%29') + ')'


def fold(label, body, kind='tip'):
    return f'> [!{kind}]- {label}\n' + '\n'.join('> ' + s if s else '>' for s in body.splitlines())


def fence(text, mode='text'):
    return '~~~' + mode + '\n' + text.rstrip('\n') + '\n~~~'


def front(d, title, key, **meta):
    return fm(title, key, d['lang'], 'learning/coursebook', created=CREATED[d['track']], **meta).rstrip()


def cpp_reference(d):
    from cpp_syntax import reference_rows
    def linked(uid, word, label):
        return unit_link(d, uid, label) + '　·　' + web(d, '在網頁定位', 'learn/'+uid+'/syntax/'+word)
    rows = [front(d, 'C++ 語法速查', 'cpp-syntax'), '', '# C++ 語法速查', '',
            wiki(cpp_book.INDEX, '全部大區') + '　·　' + web(d, '在網站查語法', 'terms/syntax'), '']
    rows += reference_rows(d, linked)
    return '\n'.join(rows)


def cue_links(d, cues):
    rows = []
    for n, word in cues:
        v = d['cppSyntax'][word]
        jump = wiki(cpp_book.SYNTAX+'#'+v['title'], v['title'])
        rows.append(f"- 第 {n} 行　`{v['label']}`　{jump}")
    return '\n'.join(rows)


def cpp_index(d):
    book = d['coursebook']
    rows = [front(d, 'C++ 分級課程索引', 'cpp-courses'), '', '# C++ 分級課程索引', '',
            web(d, '開啟分級課表', 'courses') + '　·　' + web(d, '名詞速查', 'terms') + '　·　' +
            wiki(cpp_book.SYNTAX, 'C++ 語法速查') + '　·　' +
            web(d, '專題清單', 'courses/projects') + '　·　' + web(d, '本機專案', 'courses/native') + '　·　' +
            wiki(d['names']['regionCanvas'], '大區地圖') + '　·　' +
            text_link('下載 C++ 練習包', site_path(cpp_book.ARCHIVE)), '',
            '每一區從方向切入。84 個方向各有三堂分級課和一份方向專題，再加上 18 區各一份整合專題，共 354 個單元。原有 84 章可作為延伸案例。', '',
            '## 第一次怎麼走', '',
            '1. 從 ' + unit_link(d, 'C01A') + ' 開始。先預測結果，打開變數重播，回答觀念題，再修改程式跑測資。',
            '2. 挑一個想完成的作品。每個專題都能回查先修課。A、B、C 是入門、實作與進階，D 是方向專題，CR 是大區整合專題。',
            '3. 五個階段依序預留 30、45、75、90 和 150 分鐘。全部合計 381 小時，工具安裝與額外實驗另計。' +
            web(d, '按每週 10 小時排課，可調整', 'path/all') + '。',
            '4. 專題先完成程式改寫，按「專題測試」跑七組，再把作品、測試與延伸項目逐項驗收。每份專題都有獨立本機專案，其中 62 份附除錯挑戰。先查看編譯器、平台與套件需求。',
            '5. 這裡的勾選和實作紀錄供自己整理，瀏覽器的課堂進度與專題驗收另存。', '',
            '## 選擇大區', '']
    for i, land in enumerate(d['trails']['lands'], 1):
        target = f'CR{i:02}'
        codes = [c for p in land['parts'] for c in p['codes']]
        rows += ['### ' + wiki(guide_name(d, land, i), f"{i:02} {land['name']}") +
                 f'　{len(codes)*3} 堂課與 {len(codes)+1} 份專題', '', land['about'], '',
                 '　·　'.join(unit_link(d, c+'A', book[c+'A']['topic']) for c in codes), '',
                 unit_link(d, target) + '　·　' + web(d, '只排這個作品與先修', 'path/'+target), '']
    return '\n'.join(rows)


def index_page(d):
    if d['track'] == 'cpp':
        return cpp_index(d)
    book = d['coursebook']
    rows = [front(d, 'Python 分級課程索引', 'python-courses'), '', '# Python 分級課程索引', '',
            web(d, '開啟分級課表', 'courses') + '　·　' + web(d, '名詞速查', 'terms') + '　·　' + wiki(d['names']['regionCanvas'], '原有大區地圖') +
            '　·　' + text_link('下載分級課程練習包', site_path(ARCHIVE)), '',
            '每個方向有入門、實作、進階三堂獨立課程，84 個方向共 252 堂，加上 18 個大區專題。原來的 84 章保留為延伸案例，可按需要回看。', '',
            '## 第一次怎麼走', '',
            '1. 從 ' + unit_link(d, 'P01A') + ' 出發，沿「下一堂」接到條件判斷和迴圈，再逐步補齊函式與容器。',
            '2. 想先做作品時，點下方的專題，從先修課連回需要的基礎。網頁可選擇只排目標所需的課，重複先修只算一次。',
            '3. 每週預設安排 10 小時，入門、實作、進階和專題分別預留 30、45、75 和 150 分鐘。延伸作品與額外除錯另計。' +
            web(d, '調整分級課週計畫', 'path/all') + '。',
            '4. 每堂先預測輸出，再看變數重播、完成觀念自測和改寫。筆記的核取方塊用來記錄自己的解題證據，和瀏覽器進度分開保存。', '',
            '## 選擇方向', '']
    for i, land in enumerate(d['trails']['lands'], 1):
        project = f'PR{i:02}'
        count = len(py_book.primary_ids(i, land))-1
        rows += ['### ' + wiki(guide_name(d, land, i), f"{i:02} {land['name']}") + f'　{count} 堂與一份專題', '',
                 land['about'], '', '、'.join(p['name'] for p in land['parts']), '',
                 unit_link(d, project) + '　·　' + web(d, '排到這份專題', 'path/'+project), '']
    return '\n'.join(rows)


def district_page(d, land, i, sequence):
    book = d['coursebook']
    name, code = land['name'], land['id']
    project = sequence[-1]
    bridge = [key for key in path_to(book, sequence) if book[key]['area'] != code]
    rows = [front(d, name + '分級課表', d['track'] + '-' + code, units=len(sequence)), '', '# ' + name + '分級課表', '',
            wiki(BOOKS[d['track']].INDEX, '全部大區') + '　·　' + web(d, '本區網頁課表', 'courses/' + code) + '　·　' +
            web(d, '安排本區課程和先修', 'path/' + code) + '　·　' + web(d, '查本區名詞', 'terms/' + code), '', land['about'], '', '## 從哪一堂開始', '']
    if bridge:
        rows += ['如果已經具備這些基礎，可以直接從本區第一堂開始。以下連結依學習順序排列，重複技能只列一次。', '',
                 ' → '.join(unit_link(d, k, k+' '+book[k]['topic']) for k in bridge), '']
    else:
        rows += ['先從輸入與輸出開始，沿下方順序試跑程式。遇到新的符號，先用一組小數字逐步對照變數，再看題目要求。', '']
    rows += ['## 本區建議順序', '']
    for j, k in enumerate(sequence, 1):
        unit = book[k]
        rows += [f"{j}. " + unit_link(d, k) + f"　{d['courseLevels'][unit['level']]} · {unit['minutes']} 分　·　{unit['term']['name']}"]
    rows += ['', '## 以作品為目標', '', unit_link(d, project) + '　·　' +
             web(d, '只排專題需要的課', 'path/' + project), '', book[project]['lead'], '']
    rows += ['- [ ] ' + aim for aim in book[project]['milestones']]
    if d['track'] == 'cpp':
        rows += ['', '## 本機專案與工具', '', text_link('下載含原始碼的練習包', site_path(cpp_book.ARCHIVE)), '']
        for key, lab in d['workshops'].items():
            if lab['area'] == code:
                rows += ['- ' + unit_link(d, lab['entry'], lab['title']) + '　·　' + lab['tools'] +
                         '　·　' + web(d, '讀原始碼', 'learn/'+lab['entry']+'/native')]
    rows += ['', '## 我想繼續的方向', '']
    for key in land['onward']:
        j, dest = next((j, r) for j, r in enumerate(d['trails']['lands'], 1) if r['id'] == key)
        rows += ['- ' + wiki(guide_name(d, dest, j), dest['name']) + '　' + dest['about']]
    return '\n'.join(rows)+'\n'


def sheet(d, u, index, land, sequence, sources):
    from steps.sheets import worksheet
    book, key = d['coursebook'], u['id']
    position = sequence.index(key)
    def unit(k, label=None):
        return unit_link(d, k, label)
    guide = wiki(guide_name(d, land, index), land['name'] + '課表')
    nav = '　·　'.join([wiki(BOOKS[d['track']].INDEX, '全部大區'), guide, web(d, '網頁上課', 'learn/'+key),
                       web(d, '排出先修路線', 'path/'+key)])
    level = d['courseLevels'][u['level']]
    lines = [front(d, u['title'], key, level=level, region=land['name'], minutes=u['minutes'],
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
              '**輸入格式**　' + u['format'], '', fence(u['code'], d['track']), '']
    start = 1
    for end, detail in u['steps']:
        span = str(start) if start == end else f'{start}–{end}'
        lines += [f'- **第 {span} 行**　{detail}']
        start = end + 1
    if 'syntax' in u:
        lines += ['', fold('查這堂用到的 C++ 語法', cue_links(d, u['syntax']))]
    lines += ['', worksheet(d['track'], key, u)]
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
    if u.get('scenarios'):
        lines += ['### 專題測試', '', web(d, '開啟改寫任務', 'learn/'+key+'/task') +
                  f"後按「專題測試」，或在練習包根目錄執行 `python check.py {key} --project`。"
                  '共七組，含前面的三組、加測和下列三組。通過測試後，仍需自行確認作品的三項驗收條件。', '']
        for j, item in enumerate(u['scenarios'], 5):
            lines += [f"#### 第 {j} 組 · {item['title']}", '', fence(item['stdin']), '',
                      fold('預期結果與推導', fence(item['stdout'])+'\n\n'+item['why'], 'example'), '']
    answer = u['why']+'\n\n'
    if d['track']=='cpp':
        from cpp_syntax import changes
        answer += '**改了哪些地方**　行號依原始範例和下方解法計算，不含 TODO 提示。\n\n'
        answer += '\n'.join('- '+row for row in changes(u))+'\n\n'
    answer += fence(u['solution'], d['track'])
    if u.get('answerSyntax'):
        answer += '\n\n**解法新增的語法**\n\n'+cue_links(d, u['answerSyntax'])
    lines += [fold('讀取參考解法與推導', answer, 'success'), '']
    if 'extension' in u:
        lines += ['## 自主實驗', '', u['extension'], '']
    if d['track'] == 'cpp':
        if 'workshop' in u:
            name = u['workshop']
            lab = d['workshops'][name]
            lines += ['## 本機實作', '', '**' + lab['title'] + '**', '',
                      '主要工具　' + lab['tools'], '',
                      text_link('下載練習包', site_path(cpp_book.ARCHIVE)) + '　·　' +
                      web(d, '查看完整原始碼', 'learn/'+key+'/native'), '',
                      '解壓縮後進入 `native/' + name + '`。', '']
            if key == lab['entry']:
                lines += [f"{j}. {step}" for j, step in enumerate(lab['steps'], 1)]
                lines += ['', '### 專案讀碼練習', '', '行號對應未修改的隨附檔案。先寫下預測，再展開解說。', '']
                for j, point in enumerate(lab['guide'], 1):
                    lines += [f"#### {j}. {point['question']}", '',
                              web(d, guide_label(point), f'learn/{key}/native/{j}'), '',
                              fence(guide_excerpt(lab, point), guide_language(point)), '',
                              '**我的推測**', '', fold('對照解說', point['answer']), '']
                lines += [fold('PowerShell 步驟', fence(lab['commands'], 'powershell'), 'example'),
                          '', '**驗收結果**　' + lab['expected'], '']
                if 'fault' in lab:
                    fault = lab['fault']
                    lines += ['### 除錯挑戰', '', '先確認原版通過。另存一份專案，在 ' + fault['file'] + ' 找出下方片段。', '',
                              fence(fault['before'], 'cpp'), '', '把它改成下面這樣，先預測第一筆失敗，再重新建置與執行。', '',
                              fence(fault['after'], 'cpp'), '', '改錯版應能編譯，執行時印出 FAIL，結束碼為 1。還原後再驗收一次。', '',
                              fold('對照推導', fault['why'], 'example'), '']
            else:
                lines += [unit(lab['entry'], '閱讀本機操作步驟和驗收說明'), '']
        if not u['parent'] or u.get('relatedLabs'):
            more = [w for name, w in d['workshops'].items()
                    if name in u.get('relatedLabs', []) or
                    (not u['parent'] and w['area'] == u['area'] and name != u.get('workshop'))]
            if more:
                lines += ['## 本區相關實作', ''] + [
                    '- ' + unit(w['entry'], w['title']) + '　·　' + w['tools'] for w in more] + ['']
        if u['milestones']:
            lines += ['## 我的作品紀錄', '', '**作品檔案和使用方式**', '', '**測試資料與驗收證據**', '',
                      '**找到的反例、修正和限制**', '']
    lines += ['## 實作紀錄', '', '- [ ] 我能用自己的話解釋第一組輸出。',
              '- [ ] 完成改寫並跑過三組測資。', '- [ ] 解釋加測結果與預測的差異。', '- [ ] 另外驗證一筆自己設計的輸入。', '',
              '**我的輸入與預測**', '', '**實際結果與差異**', '', '**我會怎麼改**', '',
              '## 延伸案例與教材', '']
    for parent in ([u['parent']] if u['parent'] else [c for part in land['parts'] for c in part['codes']]):
        lesson = d['lessons'][parent]
        main = lesson.get('guide', {}).get('reference')
        video = lesson['video']
        extra = d['res'][lesson['reading']['ref']]
        lines += ['- ' + wiki(sources[parent]['note'], parent + ' ' + lesson['name']),
                  '  - ' + (text_link(main[0], main[1]) + '　·　' if main else '') + text_link(extra['title'], extra['url']),
                  '  - ' + text_link('影片 · ' + video[1] + ' · ' + video[2], 'https://www.youtube.com/watch?v=' + video[0]),
                  '  - ' + video[3]]
    prev = unit(sequence[position-1], '上一堂 · '+sequence[position-1]) if position else guide
    nxt = unit(sequence[position+1], '下一堂 · '+sequence[position+1]) if position+1 < len(sequence) else wiki(BOOKS[d['track']].INDEX, '選擇下一區')
    lines += ['', '---', '', prev + '　·　' + nxt, '']
    return '\n'.join(lines)


def course_file_count(d):
    indexes = 2 if d['track']=='cpp' else 1
    return len(d['coursebook']) + len(d['trails']['lands']) + indexes


def course_files(d):
    from trail_notes import station_data
    _, sources = station_data(d)
    syllabus = BOOKS[d['track']]
    new = {syllabus.INDEX+'.md': index_page(d)}
    if d['track'] == 'cpp':
        new[cpp_book.SYNTAX+'.md'] = cpp_reference(d)
    for i, r in enumerate(d['trails']['lands'], 1):
        order = syllabus.primary_ids(i, r)
        new[guide_name(d, r, i)+'.md'] = district_page(d, r, i, order)
        for k in order:
            unit = d['coursebook'][k]
            new[syllabus.note_name(unit) + '.md'] = sheet(d, unit, i, r, order, sources)
    assert len(new) == course_file_count(d)
    return new


def install_courses(tracks, track='python'):
    """Only create missing graded notes. Never rewrite an existing worksheet."""
    if PUBLIC or not DEST.is_dir() or DEST.resolve().parent != CS.resolve():
        raise RuntimeError('An existing local course is required.')
    from notes import artifacts
    all_notes = artifacts(tracks)
    syllabus = BOOKS[track]
    folder = syllabus.FOLDER
    selected = {k: v for k, v in all_notes.items() if k.startswith(folder + '/')}
    assert len(selected) == course_file_count(tracks[track])
    base = (DEST/folder).resolve()
    if not base.is_relative_to(DEST.resolve()) or base.parent != (DEST/tracks[track]['lang']).resolve() or (DEST/folder).is_symlink():
        raise ValueError('Invalid coursebook destination')
    for key in all_notes:
        p = DEST / key
        if key not in selected:
            if any(key.startswith(b.FOLDER + '/') for b in BOOKS.values()):
                continue  # Each language can be added independently.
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
    print(DEST / (syllabus.INDEX+'.md'))
