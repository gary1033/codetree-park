"""編譯指定課號的 C++20 檔案，在本機核對結果。只執行你讀過且信任的程式。"""
import argparse
import json
import locale
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parent
EXE = 'lesson.exe' if os.name == 'nt' else 'lesson'


def compile_source(name, compiler, cwd):
    flags = (['/nologo', '/std:c++20', '/EHsc', '/utf-8', '/W4', name, '/Fe:' + EXE]
             if Path(compiler).stem.lower() == 'cl'
             else ['-std=c++20', '-pthread', '-Wall', '-Wextra', name, '-o', EXE])
    try:
        result = subprocess.run([compiler, *flags], cwd=cwd, timeout=120, capture_output=True)
    except subprocess.TimeoutExpired:
        print('編譯超過兩分鐘，請檢查工具鏈或另行編譯。')
        return False
    for stream in (result.stdout, result.stderr):
        if stream:
            try:
                print(stream.decode('utf-8').rstrip())
            except UnicodeError:
                print(stream.decode(locale.getpreferredencoding(False), errors='replace').rstrip())
    if result.returncode:
        print('編譯或連結失敗，請從第一個錯誤訊息開始檢查。')
        return False
    return True


def execute(cwd, cases, explanations=None):
    passed = 0
    for i, (stdin, expected) in enumerate(cases, 1):
        detail = explanations.get(i) if explanations else None
        if detail:
            print(detail.get('title', '加測'))
        print(f'第 {i} 組輸入 {stdin!r}')
        try:
            result = subprocess.run([str(cwd / EXE)], cwd=cwd, input=stdin + '\n',
                                    encoding='utf-8', errors='replace', timeout=10, capture_output=True)
        except subprocess.TimeoutExpired:
            print('  執行逾時，請檢查迴圈、輸入和執行緒的停止條件。')
            continue
        if result.stderr:
            print('  標準錯誤', result.stderr.rstrip())
        if result.returncode:
            print('  結束碼', result.returncode)
        actual = result.stdout.removesuffix('\n')
        if expected is None:
            print('  實際輸出', actual)
            return 0 if not result.returncode else 1
        if not result.returncode and actual == expected:
            passed += 1
            print('  通過')
        else:
            print('  預期', repr(expected))
            print('  實際', repr(actual))
        if detail:
            print('  推導', detail['why'])
    print(f'{passed} / {len(cases)} 組通過。')
    return int(passed != len(cases))


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('id', nargs='?', help='課號，例如 C01A、CE12D 或 CR07')
    src = cli.add_mutually_exclusive_group()
    src.add_argument('--example', action='store_true', help='執行原始範例 example.cpp')
    src.add_argument('--answer', action='store_true', help='執行參考解法 answer.cpp')
    given = cli.add_mutually_exclusive_group()
    given.add_argument('--extra', action='store_true', help='單獨驗證改寫題的加測並讀推導')
    given.add_argument('--project', action='store_true', help='專題限定，比對課堂三組、加測和三個新情境')
    given.add_argument('--input', help='自訂整筆輸入，照原樣提供給程式，不做評分')
    cli.add_argument('--list', action='store_true', help='列出所有課號、標題和位置')
    cli.add_argument('--compiler', choices=['g++', 'clang++', 'cl'], default='g++',
                     help='預設使用 g++，若使用 cl 請先開啟 x64 開發人員終端機')
    args = cli.parse_args()
    book = json.loads((ROOT / 'lessons.json').read_text(encoding='utf-8'))
    if args.list:
        for key, item in book.items():
            print(key, item['title'], item['path'])
        return 0
    key = (args.id or '').upper()
    if key not in book:
        cli.error('請用 python check.py --list 查詢課號。')
    if args.extra and args.example:
        cli.error('加測只適用於改寫任務和參考解法。')
    unit = book[key]
    if args.project and (args.example or 'scenarios' not in unit):
        cli.error('專題測試只適用於方向或整合專題的改寫與參考解法。')
    filename = 'example.cpp' if args.example else 'answer.cpp' if args.answer else 'task.cpp'
    source = (ROOT / unit['path'] / filename).resolve()
    if not source.is_relative_to(ROOT) or not source.is_file():
        cli.error('找不到練習包裡的 ' + filename + '，請確認已完整解壓縮。')
    compiler = shutil.which(args.compiler)
    if not compiler:
        cli.error(f'找不到 {args.compiler}。請先準備 C++20 工具鏈，或在網頁練習。')
    print(key, unit['title'], '·', filename, '·', args.compiler)
    explanations = {}
    if args.input is not None:
        cases = [(args.input, None)]
    elif args.extra:
        cases = [(unit['extra']['stdin'], unit['extra']['stdout'])]
        explanations[1] = unit['extra']
    else:
        outputs = unit['sample' if args.example else 'answers']
        cases = list(zip(unit['inputs'], outputs, strict=True))
        if args.project:
            for i, data in enumerate([unit['extra'], *unit['scenarios']], 4):
                cases.append((data['stdin'], data['stdout']))
                explanations[i] = data
    try:
        with TemporaryDirectory(prefix='ct-cpp-') as td:
            cwd = Path(td)
            # Each lesson is one translation unit. Use relative names for MinGW on Windows.
            shutil.copyfile(source, cwd / filename)
            if not compile_source(filename, compiler, cwd):
                return 1
            code = execute(cwd, cases, explanations)
    except OSError as exc:
        print('無法建立或執行檔案，請檢查編譯器環境和暫存目錄。', exc)
        return 1
    return code


if __name__ == '__main__':
    raise SystemExit(main())
