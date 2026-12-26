"""Build a deterministic, self-contained practice archive from the public syllabus."""
from io import BytesIO
import json
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
from coursebook import HERE, LEVELS, ordered_ids
from site_config import SITE

NAME = 'CodeTree-python-coursebook'
ARCHIVE = 'practice/' + NAME + '.zip'


def handout(u):
    parts = [
        '# ' + u['id'] + ' ' + u['title'], '',
        f"[回到網頁課程]({SITE}python.html#learn/{u['id']})　·　{LEVELS[u['level']]}　·　建議 {u['minutes']} 分鐘", '',
        u['lead'], '', '## 關鍵名詞　' + u['term']['name'], '', u['term']['text'], '',
        '　·　'.join(f'[{t}]({url})' for t, url in u['term']['readings']), ''
    ]
    for title, body in u['sections']:
        parts += ['## ' + title, '', body, '']
    parts += ['**容易出錯的地方**　' + u['error'], '', '## 逐段讀程式', '',
              '~~~python', u['code'].rstrip(), '~~~', '']
    start = 1
    for end, why in u['steps']:
        num = str(end) if start == end else f'{start}–{end}'
        parts.append(f'- **第 {num} 行**　{why}')
        start = end + 1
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
              '', '## 改寫任務', '', u['task'], '', '輸入格式為 ' + u['format'] + '。', '']
    for i, (text, original, target) in enumerate(zip(u['inputs'], u['sample'], u['answers'], strict=True), 1):
        parts += [f'### 測資 {i}', '', '輸入', '', '~~~text', text, '~~~', '', '範例輸出', '', '~~~text',
                  original, '~~~', '', '改寫後預期', '', '~~~text', target, '~~~', '']
    case = u['extra']
    parts += ['### 加測一組', '', '用改寫後的程式試試這筆輸入。', '', '~~~text', case['stdin'], '~~~', '',
              f"執行 `python check.py {u['id']} --extra` 比對結果。", '',
              '<details><summary>核對加測結果與推導</summary>', '', '~~~text', case['stdout'], '~~~', '',
              case['why'], '', '</details>', '']
    if u['milestones']:
        parts += ['## 專題驗收', ''] + ['- [ ] ' + m for m in u['milestones']] + ['']
    if 'extension' in u:
        parts += ['## 自主實驗', '', u['extension'], '']
    parts += ['<details><summary>先看提示</summary>', '', u['tip'], '', '</details>', '',
              '<details><summary>解題思路</summary>', '', u['why'], '', '[閱讀參考解答](answer.py)', '', '</details>', '']
    return '\n'.join(parts)


def course_pack(data):
    buf = BytesIO()
    book, lands = data['coursebook'], data['trails']['lands']
    regions = {r['id']: (i, r['name']) for i, r in enumerate(lands, 1)}
    lookup = {}
    readme = [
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
            info = ZipInfo(f'{NAME}/{name}', date_time=(2026, 12, 26, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, text.encode('utf-8'), compress_type=ZIP_DEFLATED, compresslevel=7)
        for key in ordered_ids(book):
            u = book[key]
            area = u['area']
            i, name = regions[area]
            directory = f'{i:02}-{area}/{key}'
            if u['order'] == 1:
                readme += ['', f'## {i:02} {name}', '']
            readme.append(f"- [{key} · {u['title']}]({directory}/lesson.md)　{LEVELS[u['level']]}")
            put(directory + '/lesson.md', handout(u))
            for field, filename in [('code', 'example.py'), ('stub', 'task.py'), ('solution', 'answer.py')]:
                put(directory + '/' + filename, u[field])
            lookup[key] = dict(path=directory, **{v: u[v] for v in ('title', 'prior', 'inputs', 'sample', 'answers', 'extra')})
        put('README.md', '\n'.join(readme) + '\n')
        put('lessons.json', json.dumps(lookup, ensure_ascii=False, indent=2) + '\n')
        put('check.py', (HERE / 'check.py').read_text('utf-8'))
    return buf.getvalue()
