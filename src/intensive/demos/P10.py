"""P10　讀取練習包中以 Tab 分欄的 events.tsv。"""
import argparse
import csv
import json
from collections import Counter
from pathlib import Path
import sys


def report(path, top):
    seen = set()
    failures = Counter()
    with path.open(encoding="utf-8-sig", newline="") as file:
        rows = csv.reader(file, delimiter="\t")
        if next(rows, []) != ["id", "case", "status", "ms"]:
            raise ValueError("欄位順序應為 id、case、status、ms")
        for i, row in enumerate(rows, 2):
            if len(row) != 4:
                raise ValueError(f"第 {i} 列欄數錯誤")
            key, name, status, ms = row
            if not key or key in seen or not name or status not in {"PASS", "FAIL"}:
                raise ValueError(f"第 {i} 列的編號、名稱或狀態有誤")
            if not (ms.isascii() and ms.isdecimal() and 1 <= len(ms) <= 6):
                raise ValueError(f"第 {i} 列毫秒不合法")
            seen.add(key)
            if status == "FAIL":
                failures[name] += 1
    return sorted(failures.items(), key=lambda entry: (-entry[1], entry[0]))[:top]


def main(argv=None):
    parser = argparse.ArgumentParser(description="列出失敗次數最多的項目")
    parser.add_argument("path", type=Path)
    parser.add_argument("--top", type=int, required=True)
    parser.add_argument("--format", choices=["text", "json"], default="text")
    args = parser.parse_args(argv)
    if args.top < 0:
        parser.error("--top 不可為負數")
    try:
        rows = report(args.path, args.top)
    except (OSError, ValueError, csv.Error) as error:
        print(error, file=sys.stderr)
        return 1
    if args.format == "json":
        print(json.dumps(rows, ensure_ascii=False))
    else:
        for name, count in rows:
            print(name, count)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
