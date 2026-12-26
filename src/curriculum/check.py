"""用當前 CPython 執行指定課程的三組測資或一組加測，完全不需要網路。"""
import argparse
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent


def main():
    course = json.loads((ROOT / 'lessons.json').read_text('utf-8'))
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('id', nargs='?', help='課號，例如 P01A、PE12B 或 PR06')
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--example', action='store_true', help='驗證原始範例')
    modes.add_argument('--answer', action='store_true', help='驗證參考解答')
    parser.add_argument('--extra', action='store_true', help='單獨加測改寫任務並閱讀推導')
    parser.add_argument('--list', action='store_true', help='列出所有課程與位置')
    args = parser.parse_args()
    if args.list:
        for uid, info in course.items():
            print(uid, info['title'], info['path'])
        return 0
    key = (args.id or '').upper()
    if key not in course:
        parser.error('請輸入正確課號。用 python check.py --list 查詢。')
    if args.extra and args.example:
        parser.error('加測適用於改寫任務及參考解答。')
    item = course[key]
    directory = (ROOT / item['path']).resolve()
    if not directory.is_relative_to(ROOT):
        parser.error('練習檔案必須留在本練習包內。')
    name = 'example.py' if args.example else 'answer.py' if args.answer else 'task.py'
    source = directory / name
    if not source.is_file():
        parser.error(f'找不到 {source.name}，請確認練習包已完整解壓縮。')
    print(key, item['title'], '·', name)
    if args.extra:
        inputs, outputs = [item['extra']['stdin']], [item['extra']['stdout']]
    else:
        inputs = item['inputs']
        outputs = item['sample'] if args.example else item['answers']
    passed = 0
    for i, (stdin, expected) in enumerate(zip(inputs, outputs, strict=True), 1):
        print(f'第 {i} 組輸入 {stdin!r}')
        try:
            p = subprocess.run([sys.executable, '-I', '-B', '-X', 'utf8', str(source)],
                               input=stdin + '\n', cwd=directory, capture_output=True,
                               timeout=10, encoding='utf-8', errors='replace')
        except subprocess.TimeoutExpired:
            print('  逾時，請確認迴圈的停止條件。')
            continue
        actual = p.stdout.removesuffix('\n')
        if p.stderr:
            print(p.stderr.rstrip())
        if p.returncode == 0 and actual == expected:
            passed += 1
            print('  通過')
        else:
            print('  預期', repr(expected))
            print('  實際', repr(actual))
    print(f'{passed} / {len(outputs)} 組通過。')
    if args.extra:
        print('推導', item['extra']['why'])
    return 0 if passed == len(outputs) else 1


if __name__ == '__main__':
    raise SystemExit(main())
