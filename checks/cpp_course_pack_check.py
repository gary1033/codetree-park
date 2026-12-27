"""Validate course content, the real C++ ZIP and its optional command-line checker."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'src'))
from classroom import attach_lessons
from coursebook import path_to
from cpp_coursebook import ARCHIVE, primary_ids
from course_pack import course_pack
from cpp_workshops import guide_excerpt,guide_label
from pathways import make_data
from cpp_course_check import input_rules


def check_content(data):
    book = data['coursebook']
    labs = data['workshops']
    assert Counter(u['level'] for u in book.values()) == {0:84,1:84,2:84,3:84,4:18}
    assert len({u['quiz']['question'] for u in book.values()}) == 354
    assert len({tuple(u['milestones']) for u in book.values() if u['milestones']}) == 102
    assert sum(u['minutes'] for u in book.values()) == 381*60
    assert len(labs) == 102
    assert sum('fault' in lab for lab in labs.values()) == 62
    for key,unit in book.items():
        assert labs[unit['workshop']]['entry'] == (unit['parent']+'D' if unit['parent'] else key)
    for i, district in enumerate(data['trails']['lands'],1):
        keys = primary_ids(i,district)
        assert [k for k,u in book.items() if u['area']==district['id']] == keys
        assert any(w['area']==district['id'] for w in labs.values())
        for key in keys:
            u = book[key]
            route = path_to(book,[key])
            assert route[0]=='C01A' and route[-1]==key
            assert all(dep in route[:j] for j,k in enumerate(route) for dep in book[k]['prior'])
            if u['level'] in (1,2,3):
                assert u['parent']+'ABC'[u['level']-1] in u['prior']
            assert len(u['milestones']) == (3 if u['level']>=3 else 0)
            assert len(u.get('scenarios', [])) == (3 if u['milestones'] else 0)
            if u['level'] == 4:
                assert sum(k.endswith('D') and k in keys for k in u['prior']) >= 2
            assert 'TODO' in u['stub'] and u['solution'] != u['code']
            # Field names (including "bytes"), types and bounds must match the C++ source.
            rules = input_rules(u)
            for kind in ('code', 'stub', 'solution'):
                fields = re.search(r'std::cin >> ([\w >]+)\)', u[kind])[1].split(' >> ')
                assert fields == list(rules), (key, kind, fields, rules)
                for name, limits in rules.items():
                    if limits is None:
                        assert f'std::string {name};' in u[kind] and f'{name}.size() > 256' in u[kind]
                    else:
                        a, b = limits
                        assert re.search(rf'\b{name} < {a} \|\|\s+{name} > {b}\b', u[kind]), (key, name)
            assert u['term']['readings'] and len(data['courseWalks'][key]) == 3
            assert u['steps'][-1][0] == len(u['code'].splitlines())
    print('18 regions, 84 full progressions, 354 paths, 102 project checklists and 102 native labs.',flush=True)


def check_archive(source, data, wd):
    assert source.read_bytes() == course_pack(data)
    with ZipFile(source) as zipfile:
        names = zipfile.namelist()
        labs = data['workshops']
        assert zipfile.testzip() is None
        assert len(names) == len(set(n.casefold() for n in names))
        assert len(names) == 4*354 + 5 + sum(1+len(w['files']) for w in labs.values())
        for name in names:
            rel = Path(name)
            assert not rel.is_absolute() and '..' not in rel.parts and (wd/name).resolve().is_relative_to(wd)
            assert rel.suffix.lower() not in {'.exe','.obj','.dll','.pdb','.zip','.log','.wasm','.lib'}
        zipfile.extractall(wd)
    root = wd/Path(ARCHIVE).stem
    by_id = json.loads((root/'lessons.json').read_text('utf-8'))
    assert list(by_id) == list(data['coursebook'])
    index = (root/'syntax.md').read_text('utf-8')
    assert index.count('\n### ') == len(data['cppSyntax']) == 180
    assert all(v['text'] in index for v in data['cppSyntax'].values())
    for key, receipt in by_id.items():
        u = data['coursebook'][key]
        assert all(u[k]==v for k,v in receipt.items() if k!='path')
        unit = root/receipt['path']
        text = (unit/'lesson.md').read_text('utf-8')
        assert all(piece in text for piece in (
            u['title'],u['lead'],u['task'],u['why'],u['worked']['question'],*u['worked']['steps'],
            u['term']['text'],u['quiz']['reason'],u['extra']['why'],*u['milestones']
        )), key
        assert '查這堂用到的 C++ 語法' in text
        for n, word in u['syntax']+u['answerSyntax']:
            v = data['cppSyntax'][word]
            assert f"第 {n} 行　`{v['label']}`" in text and v['text'] in text
        if u['milestones']:
            assert f'python check.py {key} --project' in text
            assert receipt['scenarios'] == u['scenarios']
            for case in receipt['scenarios']:
                assert all(v in text for v in case.values()), (key,case['title'])
        for field, file in [('code','example'), ('stub','task'), ('solution','answer')]:
            assert (unit/(file+'.cpp')).read_text('utf-8') == u[field]
    for key, w in labs.items():
        folder = root/'native'/key
        readme = (folder/'README.md').read_text('utf-8')
        assert all(s in readme for s in [w['title'], w['commands'], w['tools'], w['expected'], *w['steps']])
        assert len(w['guide'])==readme.count('<summary>對照解說</summary>')==3
        for point in w['guide']:
            assert all(s in readme for s in [point['question'], point['answer'], guide_label(point), guide_excerpt(w,point)])
            start, end = point['start'], point['end']
            lines = (folder/point['file']).read_text('utf-8').splitlines()
            assert guide_excerpt(w,point)=='\n'.join(lines[start-1:end])
        if 'fault' in w:
            assert all(v in readme for v in w['fault'].values()) and 'FAIL' in readme
        for file, content in w['files'].items():
            assert (folder/file).read_bytes() == content.encode('utf-8'), (key,file)
    for path in root.rglob('*.md'):
        text = re.sub(r'(?ms)^~~~\w*\n.*?^~~~$', '', path.read_text('utf-8'))
        # A lambda such as [n](int x) inside an inline code span is not a link.
        text = re.sub(r'`[^`\n]*`', '', text)
        for link in re.findall(r'\]\(([^)]+)\)',text):
            if link.startswith('https://'):
                continue
            dest = (path.parent/link).resolve()
            assert dest.is_relative_to(root) and dest.is_file(), (path,link)
    print(f'{len(names)} ZIP files, 354 handouts, 1,062 C++ programs, 102 native project trees and relative links verified.',flush=True)
    return root, by_id


def test_cli(base, by_id, compiler, all_units):
    def run(*options, expected=0, use_compiler=True):
        command = [sys.executable,'-I','-B','-X','utf8',str(base/'check.py'),*options]
        if use_compiler:
            command += ['--compiler',compiler]
        proc = subprocess.run(command, cwd=base.parent, capture_output=True, timeout=170,
                              encoding='utf-8',errors='replace')
        assert proc.returncode == expected, (options,proc.stdout[-1500:],proc.stderr[-1000:])
        return proc.stdout + proc.stderr

    assert len(run('--list').splitlines()) == 354
    assert '請用' in run('C00A', expected=2)
    assert '加測' in run('C01A','--example','--extra',expected=2)
    assert '專題測試' in run('C01A','--project',expected=2)
    assert '專題測試' in run('C01D','--example','--project',expected=2)
    assert '7 / 7' not in run('C01D','--project',expected=1)
    assert '3 / 3' not in run('C01A',expected=1)
    assert '0 / 1' in run('C01A','--extra',expected=1)
    assert '實際輸出 140' in run('C01A','--example','--input','4')
    assert 'Expected tickets' in run('C01A','--example','--input','four',expected=1)
    assert '4 7 3 3' in run('CR18','--answer','--input','2 5 12/34R50')
    test = base/by_id['C01A']['path']/'task.cpp'
    test.write_text('int main(){broken;}\n','utf-8')
    assert '編譯或連結失敗' in run('C01A',expected=1)
    test.write_text('#include <iostream>\nint main(){int n;std::cin>>n;std::cout<<n*(35+3);}\n','utf-8')
    assert '3 / 3' in run('c01a')
    assert '1 / 1' in run('C01A','--extra')
    keys = list(by_id) if all_units else ['C01A','CE05C','CE13D','CE19C','C18D','CE27D','CR10','CE38D','CR16','CR18']
    for key in keys:
        for flag in ['--example','--answer']:
            assert '3 / 3' in run(key,flag)
        extra = run(key,'--answer','--extra')
        assert '1 / 1' in extra and by_id[key]['extra']['why'] in extra
        if 'scenarios' in by_id[key]:
            report = run(key, '--answer', '--project')
            assert '7 / 7' in report and by_id[key]['extra']['why'] in report
            for item in by_id[key]['scenarios']:
                assert item['title'] in report and item['why'] in report
        if all_units:
            print('OK', key,flush=True)
    print(f'CLI {compiler}: {len(keys)} units, own solution, additional cases, malformed input and compilation diagnostics passed.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--pages',action='store_true')
    parser.add_argument('--compiler',choices=['g++','clang++','cl'],default='g++')
    parser.add_argument('--all',action='store_true')
    args = parser.parse_args()
    data = attach_lessons(make_data('cpp'))
    check_content(data)
    archive = ROOT/('docs' if args.pages else '')/ARCHIVE
    with TemporaryDirectory(prefix='CodeTree C++ 練習 ') as temp:
        test_cli(*check_archive(archive,data,Path(temp).resolve()),args.compiler,args.all)
