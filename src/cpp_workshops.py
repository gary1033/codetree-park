"""Concrete multi-file and platform-specific companions shipped with the C++ book."""
from hashlib import sha256
import json
from pathlib import Path
import re

SOURCE = Path(__file__).with_name('cpp_courses') / 'native'


# Prominent environment hints for the website and the two offline formats.
# The step-by-step instructions in each project list additional dependencies.
ENVIRONMENTS = {
    'C++ 工具鏈': {
        'lockers': 'C++20', 'routes': 'C++20', 'roster': 'C++20',
        'files': 'C++20', 'pipe': 'C++20 · PowerShell 7',
        'pool': 'C++20 · 執行緒', 'handoff': 'C++20 · 執行緒與停止權杖',
        'sharing': 'C++20 · 執行緒', 'layout': 'C++20 · 最佳化編譯',
        'modules': 'GCC 13 · Modules TS', 'expected': 'GCC 13 · C++23',
        'parallel-for': 'g++ · OpenMP', 'brightness': 'x86-64 · SSE2',
    },
    '建置與套件': {
        'tickets': 'g++ · CMake · Ninja', 'rank': 'C++20 · CMake · Ninja',
        'parcel': 'CMake 預設組態 · Ninja', 'window': 'C++20 · CMake · Ninja',
        'eigen-fit': 'MSVC · CMake · vcpkg · Eigen',
        'booking': 'MSVC · CMake · vcpkg · gRPC',
        'lua-call': 'MSVC · CMake · vcpkg · Lua',
    },
    'Windows 系統': {
        'parcel-dll': 'MSVC · CMake · Ninja', 'diagnostics': 'MSVC · AddressSanitizer',
        'mapped': 'MSVC · Windows SDK', 'loopback': 'MSVC · Winsock',
        'sql-plan': 'MSVC · WinSQLite3', 'sql-txn': 'MSVC · WinSQLite3',
        'shade': 'MSVC · Direct3D 11 · WARP',
    },
    '框架與開發套件': {
        'ir': 'Windows · MSVC · Clang 20', 'ast': 'MSVC · libclang',
        'ort': 'MSVC · Python · ONNX Runtime', 'tram': 'MSVC · Godot 4.4.1 · SCons',
        'list': 'MSVC · CMake · Qt 6.8', 'pcm': 'MSVC · miniaudio · 空裝置',
        'edges': 'MSVC · OpenCV 4.12', 'wasm': 'Clang · wasm-ld · 瀏覽器',
        'jni': 'MSVC · JDK 21 · Android 延伸', 'radio': 'MSVC · ROS 2 Jazzy',
    },
    '硬體與模擬器': {
        'panel': 'g++ · Arduino CLI · Node.js', 'tasks': 'Arduino CLI · FreeRTOS · Node.js',
        'cuda-sum': 'NVIDIA GPU · CUDA Toolkit',
    },
}


def portable_projects():
    """Read companion programs with a reproducible, deliberately wrong alternative."""
    result = {}
    for path in sorted((SOURCE / 'portable').glob('*.txt')):
        head, *files = path.read_text('utf-8-sig').strip().split('\n--- ')
        intro, *steps, expected, fault = head.splitlines()
        uid, title = intro.split('|')
        assert re.fullmatch(r'(C(E)?\d\dD|CR\d\d)', uid), intro
        assert len(steps) >= 3 and expected.startswith('= ') and fault.startswith('! '), path
        assert re.fullmatch('[a-z0-9_-]+', path.stem) and files
        sources = {}
        for entry in files:
            name, data = entry.split('\n', 1)
            assert re.fullmatch(r'[a-z][a-z0-9_-]*\.(cpp|hpp|txt)', name), name
            assert name not in sources
            sources[name] = data.rstrip()+'\n'
        file, before, after, why = json.loads(fault[2:])
        assert before and after and before != after and sources[file].count(before) == 1, uid
        assert len(why) >= 16 and 'main.cpp' in sources
        flags = ' '.join(s for s in sources if s.endswith('.cpp'))
        cmd = ('# 在專案目錄操作。若用 MSVC，先開啟 x64 開發人員 PowerShell。\n'
               'if (Get-Command g++ -ErrorAction SilentlyContinue) {\n'
               f'    g++ -std=c++20 -Wall -Wextra -pedantic -pthread {flags} -o verify.exe\n'
               '} elseif (Get-Command cl -ErrorAction SilentlyContinue) {\n'
               f'    cl /nologo /std:c++20 /EHsc /W4 /utf-8 {flags} /Fe:verify.exe\n'
               '} else { throw "請先準備支援 C++20 的 g++ 或 MSVC。" }\n'
               'if ($LASTEXITCODE -eq 0) { .\\verify.exe }')
        result[path.stem] = dict(title=title, units=[uid], entry=uid, group='C++ 工具鏈',
                                 tools='C++20 · g++ 或 MSVC', steps=steps, expected=expected[2:],
                                 commands=cmd, files=sources,
                                 fault=dict(file=file, before=before, after=after, why=why))
    return result


def guide_excerpt(lab, point):
    code = lab['files'][point['file']].splitlines()
    return '\n'.join(code[point['start']-1:point['end']])


def reading_guides(labs):
    """Bind each question to a reviewed source excerpt. Detect edits affecting reviewed lines."""
    questions, answers = set(), set()
    for lab in labs.values():
        lab['guide'] = []
    for row in (SOURCE.parent/'native-readings.psv').read_text('utf-8-sig').splitlines():
        key, file, span, signature, q, a = row.split('|')
        lab = labs[key]
        first, _, last = span.partition('-')
        start, end = int(first), int(last or first)
        assert 1 <= start <= end <= len(lab['files'][file].splitlines()) and end-start <= 10, row
        assert q.endswith('？') and q not in questions and a not in answers and len(a)>=28, row
        questions.add(q)
        answers.add(a)
        item = dict(file=file, start=start, end=end, question=q, answer=a)
        block = guide_excerpt(lab, item)
        assert sha256(block.encode('utf-8')).hexdigest()[:12] == signature, (key, file, span, 'Review this excerpt')
        lab['guide'].append(item)
    for key, lab in labs.items():
        guide = lab['guide']
        assert len(guide) == len({(p['file'],p['start']) for p in guide}) == 3, key


def guide_label(item):
    first, last = item['start'], item['end']
    line = str(first) if first == last else f'{first}–{last}'
    return f"{item['file']} · 第 {line} 行"


def guide_language(item):
    suffix = Path(item['file']).suffix
    if suffix in ('.cpp','.hpp','.h','.ino','.cu'):
        return 'cpp'
    if item['file'] == 'CMakeLists.txt' or suffix == '.cmake':
        return 'cmake'
    return {'.py':'python','.ps1':'powershell','.html':'javascript','.cjs':'javascript','.gd':'gdscript',
            '.ll':'llvm','.hlsl':'hlsl','.java':'java','.json':'json','.proto':'protobuf','.lua':'lua'}.get(suffix,'text')


def workshops():
    catalog = {}
    for path in sorted(SOURCE.glob('*.txt')):
        head, cmd, *files = path.read_text('utf-8-sig').strip().split('\n--- ')
        intro, *steps, result = head.splitlines()
        ids, title = intro.split('|')
        assert result.startswith('= ') and len(steps) >= 3 and cmd.startswith('命令\n')
        assert re.fullmatch('[a-z0-9_-]+',path.stem) and files
        sources = {}
        for entry in files:
            name, data = entry.split('\n', 1)
            assert all(re.fullmatch(r'[A-Za-z0-9_+-][A-Za-z0-9_+.-]*', part)
                       and not part.endswith('.') for part in name.split('/')), name
            assert name not in sources and name != 'README.md', name
            sources[name] = data.rstrip() + '\n'
        catalog[path.stem] = dict(title=title, units=ids.split(), steps=steps,
                                  expected=result[2:], commands=cmd.split('\n',1)[1], files=sources)
    found = set()
    for group, items in ENVIRONMENTS.items():
        for key, tools in items.items():
            assert key not in found and key in catalog
            found.add(key)
            w = catalog[key]
            assert len(set(w['units'])) == len(w['units'])
            w.update(group=group, tools=tools, entry=w['units'][-1])
    assert found == catalog.keys()
    portable = portable_projects()
    assert not (catalog.keys() & portable.keys()) and len(portable) == 62
    catalog.update(portable)
    reading_guides(catalog)
    # A topic's four lessons point to its own project. Keep previous shared labs as related work.
    entries = {lab['entry'] for lab in catalog.values()}
    assert len(entries) == len(catalog) == 102
    for lab in catalog.values():
        entry = lab['entry']
        if entry.endswith('D'):
            topic = [entry[:-1]+suffix for suffix in 'ABCD']
            lab['units'] = [k for k in lab['units'] if k not in topic] + topic
    return catalog


def connection(book, partial=False):
    labs = workshops()
    by_entry = {lab['entry']: name for name,lab in labs.items()}
    for uid, unit in book.items():
        owner = unit['parent']+'D' if unit['parent'] else uid
        unit['workshop'] = by_entry[owner]
        related = [name for name, w in labs.items()
                   if name != unit['workshop'] and (uid in w['units'] or owner in w['units'])]
        if related:
            unit['relatedLabs'] = related
    for name, w in labs.items():
        if not partial:
            areas = {book[uid]['area'] for uid in w['units']}
            assert len(areas) == 1 and book[w['entry']]['milestones'], name
            w['area'] = areas.pop()
    if not partial:
        assert set(by_entry) == {k for k,u in book.items() if u['milestones']}
        assert {w['area'] for w in labs.values()} == {u['area'] for u in book.values()}
        order = {key: i for i, key in enumerate(book)}
        labs = dict(sorted(labs.items(), key=lambda pair: order[pair[1]['entry']]))
    return labs


def handout(w):
    rows = ['# ' + w['title'], '', '適用課號　' + '、'.join(w['units']), '',
            '主要工具　' + w['tools'], '']
    for i, line in enumerate(w['steps'],1):
        rows += [str(i)+'. '+line, '']
    rows += ['## 專案讀碼練習', '', '先讀原始碼並預測結果，再展開解說。行號對應未修改的隨附檔案。', '']
    for i, point in enumerate(w['guide'], 1):
        rows += [f"### {i}. {point['question']}", '',
                 f"[{guide_label(point)}]({point['file']})", '',
                 '~~~'+guide_language(point), guide_excerpt(w, point), '~~~', '',
                 '<details><summary>對照解說</summary>', '', point['answer'], '', '</details>', '']
    rows += ['## PowerShell 操作', '', '~~~powershell', w['commands'], '~~~', '',
             '## 驗收結果', '', w['expected'], '', '## 隨附檔案', '']
    rows += ['- ['+name+']('+name+')' for name in w['files']]
    if 'fault' in w:
        f = w['fault']
        rows += ['', '## 除錯挑戰', '',
                 '請另存一份專案，先確認原版通過。在 ' + f['file'] + ' 找到下列片段。', '',
                 '~~~cpp', f['before'], '~~~', '', '換成下方版本。先預測第一筆失敗，再用同樣命令建置並執行。', '',
                 '~~~cpp', f['after'], '~~~', '',
                 '改錯版仍須編譯成功，程式應印出 FAIL，結束碼為 1。記下失敗原因，再還原並重跑。', '',
                 '<details><summary>對照推導</summary>', '', f['why'], '', '</details>']
    return '\n'.join(rows) + '\n'
