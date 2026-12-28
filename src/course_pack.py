"""Build a deterministic, self-contained practice archive from the public syllabus."""
from io import BytesIO
import json
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from coursebook import HERE, LEVELS, ordered_ids
from site_config import SITE

NAME = 'CodeTree-python-coursebook'
ARCHIVE = 'practice/' + NAME + '.zip'


def handout(u, track='python', links=None, labs=None, syntax=None):
    cpp = track == 'cpp'
    levels = LEVELS
    if cpp:
        from cpp_coursebook import LEVELS as levels
    parts = [
        '# ' + u['id'] + ' ' + u['title'], '',
        f"[回到網頁課程]({SITE}{track}.html#learn/{u['id']})　·　{levels[u['level']]}　·　建議 {u['minutes']} 分鐘", '',
        u['lead'], '', '## 關鍵名詞　' + u['term']['name'], '', u['term']['text'], '',
        '　·　'.join(f'[{t}]({url})' for t, url in u['term']['readings']), ''
    ]
    if cpp:
        nav = ['[' + key + '](../../' + links[key] + '/lesson.md)' for key in u['prior']]
        parts[4:4] = ['**直接先修**　' + ('　·　'.join(nav) or '從這堂開始即可。'), '',
                      f"[排出完整先修路線]({SITE}cpp.html#path/{u['id']})", '']
    for title, body in u['sections']:
        parts += ['## ' + title, '', body, '']
    parts += ['**容易出錯的地方**　' + u['error'], '', '## 逐段讀程式', '',
              '~~~' + track, u['code'].rstrip(), '~~~', '']
    start = 1
    for end, why in u['steps']:
        num = str(end) if start == end else f'{start}–{end}'
        parts.append(f'- **第 {num} 行**　{why}')
        start = end + 1
    if cpp:
        from cpp_syntax import hints
        parts += ['', '<details><summary>查這堂用到的 C++ 語法</summary>', '',
                  hints(u, syntax), '', '</details>', '', '[全部語法與用法](../../syntax.md)']
    from steps.sheets import worksheet
    parts += ['', worksheet(track, u['id'], u, obsidian=False)]
    w = u['worked']
    i = w['index']
    parts.extend(['', '## 先猜輸出', '', w['question'], '', '原始範例輸入', '',
                  '~~~text', u['inputs'][i], '~~~', '', '<details><summary>看三步推導與答案</summary>', ''])
    parts.extend(f'{j}. {s}' for j,s in enumerate(w['steps'],1))
    parts.extend(['', '原始輸出', '', '~~~text', u['sample'][i], '~~~', '', '</details>'])
    quiz = u['quiz']
    parts += ['', '## 觀念自測', '', quiz['question'], '']
    parts += [f"- {chr(65+i)}　{choice}" for i, choice in enumerate(quiz['choices'])]
    parts += ['', '<details><summary>核對觀念</summary>', '', chr(65+quiz['correct'])+'　'+quiz['reason'], '', '</details>',
              '', '## 改寫任務', '', u['task'], '', '輸入格式為 ' + u['format'] + ('' if cpp else '。'), '']
    for i, (text, original, target) in enumerate(zip(u['inputs'], u['sample'], u['answers'], strict=True), 1):
        parts += [f'### 測資 {i}', '', '輸入', '', '~~~text', text, '~~~', '', '範例輸出', '', '~~~text',
                  original, '~~~', '', '改寫後預期', '', '~~~text', target, '~~~', '']
    case = u['extra']
    parts += ['### 加測一組', '', '用改寫後的程式試試這筆輸入。', '', '~~~text', case['stdin'], '~~~', '',
              f"執行 `python check.py {u['id']} --extra` 比對結果。", '',
              '<details><summary>核對加測結果與推導</summary>', '', '~~~text', case['stdout'], '~~~', '',
              case['why'], '', '</details>', '']
    if u.get('scenarios'):
        parts += ['### 專題測試', '',
                  f"在練習包根目錄執行 `python check.py {u['id']} --project`，比對前三組、加測和下列三組。"
                  '這七組只檢查改寫後的程式輸出。作品與延伸項目請依下方條件另外驗收。', '']
        for j, item in enumerate(u['scenarios'], 5):
            parts += [f"#### 第 {j} 組 · {item['title']}", '', '~~~text', item['stdin'], '~~~', '',
                      '<details><summary>核對預期結果與推導</summary>', '', '~~~text', item['stdout'], '~~~', '',
                      item['why'], '', '</details>', '']
    if u['milestones']:
        parts += ['## 專題驗收', ''] + ['- [ ] ' + m for m in u['milestones']] + ['']
    if 'extension' in u:
        parts += ['## 自主實驗', '', u['extension'], '']
    parts += ['<details><summary>先看提示</summary>', '', u['tip'], '', '</details>', '',
              '<details><summary>解題思路</summary>', '', u['why'], '']
    if cpp:
        from cpp_syntax import changes
        parts += ['**改了哪些地方**　原始行號對照 `example.cpp`，不含 TODO 提示。', '']
        parts += ['- '+row for row in changes(u)] + ['']
    parts += ['[閱讀參考解答](answer.' + ('cpp' if cpp else 'py') + ')', '', '</details>', '']
    if cpp:
        if u['answerSyntax']:
            parts += ['<details><summary>解法新增的語法</summary>', '', hints(u, syntax, answer=True), '', '</details>', '']
        related = {name: w for name, w in labs.items() if name == u.get('workshop') or
                   name in u.get('relatedLabs', []) or (not u['parent'] and w['area'] == u['area'])}
        if related:
            parts += ['## 本機實作', '']
            parts += [f"- [{w['title']}](../../native/{name}/README.md)　{w['tools']}"
                      for name, w in sorted(related.items(), key=lambda x:x[0] != u.get('workshop'))] + ['']
    return '\n'.join(parts)


def cpp_intro(labs):
    return [
        '# CodeTree · C++ 分級課程練習包', '',
        '18 個大區，84 個方向。每個方向依序有入門、實作、進階和一個方向專題，每一區另有一個整合專題。共 252 堂課、102 個專題。', '',
        f"[網頁版]({SITE}cpp.html#courses)　·　[第一堂](01-basics/C01A/lesson.md)　·　[語法速查](syntax.md)　·　[本機專案索引](native/README.md)", '',
        '## 開始練習', '',
        '先解壓縮到新資料夾。在含有 check.py 的根目錄開啟 PowerShell。每堂使用 C++20，' +
        '可直接以自己的編譯器建置。自動比對另需 Python 3.10 以上，僅使用標準函式庫。', '',
        '1. 執行 `python check.py C01A --example` 檢查最初的三組輸出。預設選用 g++，建議 GCC 13 以上。' +
        '用 Visual Studio 時，在 x64 開發人員 PowerShell 加上 `--compiler cl`。也能指定 `--compiler clang++`，須搭配支援所用 C++20 功能的標準函式庫。',
        '2. 閱讀 `01-basics/C01A/lesson.md`，先預測再查答案。用 `python check.py C01A --example --input "4"` 試自己的資料。' +
        '要觀察錯誤訊息，把 4 改成 four。自訂輸入只執行，不評分。',
        '3. 修改同一資料夾裡 task.cpp 的 TODO 區段。執行 `python check.py C01A` 比對三組預期。' +
        '再用 `python check.py C01A --extra` 驗證第四組和推導。',
        '4. 比較 answer.cpp 和自己的寫法，再用 `python check.py C01A --answer --extra` 核對參考解。' +
        '用 `python check.py --list` 查其他課號。多個欄位放在同一對引號內，例如 `python check.py CR18 --answer --input "2 5 12/34R50"`。', '',
        '5. 開始做專題後，用 `python check.py C01D --project` 一次跑七組，或用 `python check.py C01D --answer --project` ' +
        '核對參考解法。每份專題有三個額外情境與推導。比對完核心功能，請繼續核對講義裡的三項作品驗收。', '',
        '不用 Python 也可以直接編譯第一堂，執行後輸入人數並按 Enter。', '',
        '~~~powershell', 'g++ -std=c++20 -Wall -Wextra -pthread 01-basics/C01A/example.cpp -o example.exe',
        'if ($LASTEXITCODE -eq 0) { .\\example.exe }', '~~~', '',
        '檢查器會複製一份選定的單檔程式到暫存目錄，編譯並在電腦上執行。請只執行讀過且信任的原始碼。' +
        '比對會忽略最後一個換行，保留空格，結束碼必須為零。通過指定案例仍需自己設計邊界測資。', '',
        '## 進入專題', '',
        '先解出網頁中的核心改寫，再按講義的三項驗收完成作品、反例和擴充。檢查器只比對核心改寫的輸出，' +
        '專題要自行保留完整程式、建置命令和測試紀錄。下載包不會修改瀏覽器或 Obsidian 的進度。', '',
        f'另附 {len(labs)} 份 [本機專案](native/README.md)。每份專題都配有本機專案及三道讀碼練習，其中 62 份附可重現的除錯挑戰。先驗收原版，再對複本做一次改動，寫下哪個案例會抓到它。' +
        '本機專案的工具和外部函式庫需另行準備。部分 Windows 版 Ninja 或 MinGW 工具遇到中文路徑會失敗，可解壓到新的英文路徑再建置。', ''
    ]


def add_workshops(labs, regions, links, put):
    from cpp_workshops import handout as lab_sheet
    directory = ['# C++ 本機專案', '', '[返回完整課表](../README.md)', '',
                 '每一份專案都有操作指令、原始碼、環境需求和預期結果。先看 README.md，再進入對應目錄執行。' +
                 '有些範例會從上游下載工具或套件，離線環境需預先準備。場地、硬體和效能的限制請參照各篇說明。', '']
    for area, (i, title) in regions.items():
        directory += [f'## {i:02} {title}', '']
        for name, w in labs.items():
            if w['area'] != area:
                continue
            folder = 'native/' + name + '/'
            uid = w['entry']
            directory += [f"- [{w['title']}]({name}/README.md)　{w['tools']}　[回到 {uid}](../{links[uid]}/lesson.md)"]
            put(folder + 'README.md', lab_sheet(w) + f'\n[回到 {uid}](../../{links[uid]}/lesson.md)　·　[所有本機專案](../README.md)\n')
            for file, text in w['files'].items():
                put(folder + file, text)
        directory += ['']
    put('native/README.md', '\n'.join(directory))


def workshop_pack(name, workshop):
    """A single lab that can be downloaded without the rest of the coursebook."""
    from cpp_workshops import handout as lab_sheet
    buf = BytesIO()
    intro = lab_sheet(workshop) + f"\n[回到網頁課程]({SITE}cpp.html#learn/{workshop['entry']}/native)\n"
    with ZipFile(buf, 'w') as archive:
        for filename, text in {'README.md': intro, **workshop['files']}.items():
            info = ZipInfo('native/' + name + '/' + filename, date_time=(2026,12,27,0,0,0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, text.encode('utf-8'), compress_type=ZIP_DEFLATED, compresslevel=7)
    return buf.getvalue()


def course_pack(data):
    buf = BytesIO()
    book, lands = data['coursebook'], data['trails']['lands']
    regions = {r['id']: (i, r['name']) for i, r in enumerate(lands, 1)}
    track = data['track']
    cpp = track == 'cpp'
    ext = 'cpp' if cpp else 'py'
    here, root = HERE, NAME
    if cpp:
        import cpp_coursebook
        here, root = cpp_coursebook.HERE, 'CodeTree-cpp-coursebook'
    labs = data.get('workshops', {})
    paths = {k: f"{regions[u['area']][0]:02}-{u['area']}/{k}" for k, u in book.items()}
    lookup = {}
    readme = cpp_intro(labs) if cpp else [
        '# CodeTree · Python 分級課程練習包', '',
        '18 個大區，共 252 堂課和 18 個整合專題。每個資料夾都有一份講義和三支可讀、可修改的 Python 程式。', '',
        '解壓縮後，使用 CPython 3.13，在含有 check.py 的資料夾開啟終端機。全套只用 Python 標準函式庫。', '',
        '1. 用 python check.py P01A --example 跑第一堂的範例。',
        '2. 打開 01-basics/P01A/lesson.md，看題目和三組輸入。直接執行 example.py 可以自己輸入測資。',
        '3. 修改同一資料夾的 task.py，存檔後用 python check.py P01A 比對三組預期。',
        '4. 再用 python check.py P01A --extra 驗證另一種情境，並核對加測的推導。',
        '5. 嘗試自己的邊界案例，再讀 answer.py。用 python check.py P01A --answer 可以測試參考解法。', '',
        '在 Windows 也可以把 python 換成 py -3.13。輸入 python check.py --list 可查詢完整課號。'
        '檢查程式會在自己的電腦上執行選定的檔案，請只執行自己寫的或已讀過且信任的程式。', '',
        '檢查器預設比對講義列出的三組結果，使用 --extra 時單獨比對加測，忽略最後一個換行。通過不保證所有輸入都正確。'
        '本機練習與網頁進度各自保存，這份練習包不會讀寫網頁或筆記的進度。', '',
        f'[回到完整網頁課表與教材]({SITE}python.html#courses)', ''
    ]
    with ZipFile(buf, 'w') as archive:
        def put(name, text):
            info = ZipInfo(f'{root}/{name}', date_time=(2026, 12, 26, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, text.encode('utf-8'), compress_type=ZIP_DEFLATED, compresslevel=7)
        for key in ordered_ids(book):
            u = book[key]
            area = u['area']
            i, name = regions[area]
            directory = paths[key]
            if u['order'] == 1:
                readme += ['', f'## {i:02} {name}', '']
            readme.append(f"- [{key} · {u['title']}]({directory}/lesson.md)　{data['courseLevels'][u['level']]}")
            put(directory + '/lesson.md', handout(u, track, paths, labs, data.get('cppSyntax')))
            for field, filename in [('code', 'example'), ('stub', 'task'), ('solution', 'answer')]:
                put(directory + '/' + filename + '.' + ext, u[field])
            lookup[key] = dict(path=directory, **{v: u[v] for v in ('title', 'prior', 'inputs', 'sample', 'answers', 'extra')})
            if 'scenarios' in u:
                lookup[key]['scenarios'] = u['scenarios']
        if cpp:
            from cpp_syntax import reference_rows
            def link_to_unit(uid, word, label):
                return (f'[{label}]({paths[uid]}/lesson.md)　·　'
                        f'[在網頁定位]({SITE}cpp.html#learn/{uid}/syntax/{word})')
            put('syntax.md', '\n'.join(['# C++ 語法速查', '', '[返回完整課表](README.md)', '',
                                          *reference_rows(data, link_to_unit)]))
            add_workshops(labs, regions, paths, put)
        put('README.md', '\n'.join(readme) + '\n')
        put('lessons.json', json.dumps(lookup, ensure_ascii=False, indent=2) + '\n')
        put('check.py', (here / 'check.py').read_text('utf-8'))
    return buf.getvalue()
