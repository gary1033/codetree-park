"""PE16　來源檔名格式為 YYYY-MM-DD_名稱。預覽按月份分類。"""
import argparse
from collections import Counter
from datetime import date
from pathlib import Path, PurePosixPath
import re


def plan(paths):
    taken = {s.casefold() for s in paths if s.casefold().startswith("out/")}
    candidates = []
    counts = Counter()
    for name in sorted(paths):
        p = PurePosixPath(name)
        if p.parts[0].casefold() == "out":
            continue
        match = re.fullmatch(r"([0-9]{4}-[0-9]{2}-[0-9]{2})_(.+)", p.name)
        if not match:
            candidates.append((name, "", "缺少日期"))
            continue
        try:
            day = date.fromisoformat(match[1])
        except ValueError:
            candidates.append((name, "", "無效日期"))
            continue
        target = f"out/{day:%Y-%m}/{match[2]}"
        counts[target.casefold()] += 1
        candidates.append((name, target, ""))
    for name, target, issue in candidates:
        if issue:
            yield name, "-", issue
        else:
            key = target.casefold()
            reasons = []
            if counts[key] > 1:
                reasons.append("撞名")
            if key in taken:
                reasons.append("已有目標")
            yield name, target, "、".join(reasons) or "可預覽"


parser = argparse.ArgumentParser(description="列出一般檔案的分類預覽，不執行搬移")
parser.add_argument("folder", type=Path, nargs="?")
root = parser.parse_args().folder
if root is None:
    paths = ["a/2026-01-01_X.txt", "b/2026-01-03_x.txt", "c/2026-02-30_f.txt",
             "d/note.txt", "e/2026-01-08_a.txt", "out/2026-01/a.txt", "2026-03-05_b.txt"]
else:
    if not root.is_dir():
        parser.error("請提供練習資料夾")
    paths = [p.relative_to(root).as_posix() for p in root.rglob("*")
             if not p.is_symlink() and p.is_file()]
rows = list(plan(paths))
for row in rows:
    print(*row, sep="\t")
if root is None:
    assert Counter(row[-1] for row in rows) == {
        "撞名": 2, "缺少日期": 1, "無效日期": 1, "已有目標": 1, "可預覽": 1}
