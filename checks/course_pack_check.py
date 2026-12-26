"""Round-trip the published exercise bundle and check the prerequisite closure."""
from collections import Counter
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'src'))
from classroom import attach_lessons
from coursebook import ordered_ids, path_to
from course_pack import ARCHIVE, NAME, course_pack
from pathways import make_data

d = attach_lessons(make_data('python'))
book = d['coursebook']
order = ordered_ids(book)
assert Counter(u['level'] for u in book.values()) == {0:84,1:84,2:84,3:18}
assert len({u['quiz']['question'] for u in book.values()}) == 270
for key, unit in book.items():
    route = path_to(book, [key])
    assert route[0] == 'P01A' and route[-1] == key
    assert all(needs in route[:i] for i, k in enumerate(route) for needs in book[k]['prior'])
    if unit['level'] in (1,2):
        assert unit['parent'] + 'AB'[unit['level']-1] in unit['prior']
    assert ('extension' in unit) == (unit['level'] >= 2)
print('270 connected, acyclic learning paths, all prerequisites earlier in the recommended order.')

source = ROOT / ('docs' if '--pages' in sys.argv else '') / ARCHIVE
assert source.read_bytes() == course_pack(d)
with TemporaryDirectory(prefix='CodeTree 練習 ') as td, ZipFile(source) as z:
    wd = Path(td)
    assert z.testzip() is None and len(z.namelist()) == len(book)*4 + 3
    assert all((wd / name).resolve().is_relative_to(wd.resolve()) for name in z.namelist())
    z.extractall(wd)
    base = wd / NAME
    lookup = json.loads((base / 'lessons.json').read_text('utf-8'))
    assert list(lookup) == order
    for key, info in lookup.items():
        unit = book[key]
        folder = base / info['path']
        assert all(info[k] == unit[k] for k in info if k != 'path')
        lesson = (folder / 'lesson.md').read_text('utf-8')
        assert unit['title'] in lesson and unit['task'] in lesson
        assert unit['term']['name'] in lesson and unit['term']['text'] in lesson
        assert all(url in lesson for _, url in unit['term']['readings'])
        assert all(t in lesson for t in [unit['worked']['question'], *unit['worked']['steps'],
                                         unit['quiz']['question'], unit['quiz']['reason'], unit['why']])
        assert all(piece in lesson for piece in unit['extra'].values())
        for field, file in [('code', 'example'), ('solution', 'answer'), ('stub', 'task')]:
            assert (folder / (file+'.py')).read_text('utf-8') == unit[field]

    def run(*args, expected=0):
        r = subprocess.run([sys.executable, '-B', '-I', '-X', 'utf8', str(base/'check.py'), *args],
                           encoding='utf-8', capture_output=True, cwd=wd, timeout=60)
        assert r.returncode == expected and not r.stderr, (args, r.stdout, r.stderr)
        return r.stdout
    assert len(run('--list').splitlines()) == 270
    assert '3 / 3' not in run('P01A', expected=1)
    assert '0 / 1' in run('P01A', '--extra', expected=1)
    test = base / lookup['P01A']['path'] / 'task.py'
    test.write_text('print(int(input()) * 125)\n', 'utf-8')
    assert '3 / 3' in run('p01a')
    assert '1 / 1' in run('p01a','--extra')
    for key in ['P01A','PE02A','P10A','P16B','PE14C','PE36C','P23B','PR18']:
        result = run(key, '--extra', '--answer')
        assert '1 / 1' in result and book[key]['extra']['why'] in result
        for mode in ['--example', '--answer']:
            assert '3 / 3' in run(key, mode)
print('ZIP contents, 810 Python sources, 270 handouts, CLI, unmodified starter, independently solved task and 16 example/solution batches plus 8 extension tests passed.')
