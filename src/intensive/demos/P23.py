"""P23　實際用法範例 python P23.py --input times.txt --out run01.json"""
import argparse
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory


def analyze(path):
    rows = path.read_text(encoding="utf-8-sig").splitlines()
    if any(not (s.isascii() and s.isdecimal() and len(s) <= 6) for s in rows):
        raise ValueError("每列需為一至六個 ASCII 數字")
    values = list(map(int, rows))
    return {"version": "1.0", "unit": "ms", "count": len(values),
            "sum": sum(values), "max": max(values, default=None)}


def save(source, output):
    result = analyze(source)
    with output.open("x", encoding="utf-8") as stream:
        json.dump(result, stream, ensure_ascii=False, indent=2)


def test():
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        second = root / "另 一 個 目 錄"
        second.mkdir()
        source = root / "input data.txt"
        source.write_text("4\n7\n12\n", encoding="utf-8")
        reports = []
        for cwd in [root, second]:
            out = cwd / "result.json"
            subprocess.run([sys.executable, str(Path(__file__).resolve()),
                            "--input", str(source), "--out", str(out)],
                           check=True, cwd=cwd)
            reports.append(json.loads(out.read_text(encoding="utf-8")))
        assert reports[0] == reports[1] == {
            "version": "1.0", "unit": "ms", "count": 3, "sum": 23, "max": 12}
        print("跨目錄結果", reports)
        before = out.read_bytes()
        source.write_text("", encoding="utf-8")
        assert analyze(source)["max"] is None
        try:
            save(source, out)
        except FileExistsError:
            print("拒絕覆寫")
        else:
            raise AssertionError("同名輸出未被拒絕")
        assert out.read_bytes() == before
        try:
            analyze(root / "missing.txt")
        except FileNotFoundError:
            print("缺少輸入")
        else:
            raise AssertionError("缺少輸入時應回報")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path)
    parser.add_argument("--out", type=Path)
    parser.add_argument("--test", action="store_true")
    args = parser.parse_args()
    if args.test:
        test()
        return 0
    if args.input is None or args.out is None:
        parser.error("需要 --input 及 --out")
    try:
        save(args.input, args.out)
    except (OSError, ValueError) as exc:
        print(exc, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
