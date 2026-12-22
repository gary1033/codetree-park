"""從練習包根目錄執行 python check.py P01。只執行你信任的本機程式。"""
import argparse
import json
from pathlib import Path
import subprocess
import sys

BASE = Path(__file__).resolve().parent


def check(key, tests, folder):
    program = BASE / folder / f"{key}.py"
    passed = 0
    for i, (value, expected) in enumerate(tests, 1):
        print(f"第 {i} 組，輸入 {value!r}")
        try:
            result = subprocess.run(
                [sys.executable, "-X", "utf8", "-B", str(program)],
                input=value + "\n", text=True, encoding="utf-8", errors="replace",
                cwd=BASE, capture_output=True, timeout=8
            )
        except subprocess.TimeoutExpired:
            print("  超過 8 秒")
            continue
        actual = result.stdout.removesuffix("\n")
        if result.returncode == 0 and actual == expected:
            print("  通過")
            passed += 1
        else:
            print(f"  預期 {expected!r}，收到 {actual!r}")
        if result.stderr:
            print(result.stderr.rstrip())
    print(f"本次有 {passed} / {len(tests)} 組通過")
    return 0 if passed == len(tests) else 1


def main():
    parser = argparse.ArgumentParser(description="比較練習的三組標準輸入與預期輸出")
    parser.add_argument("key", help="例如 P01 或 PE01")
    parser.add_argument("--answer", action="store_true", help="改跑參考解法")
    args = parser.parse_args()
    tests = json.loads((BASE / "cases.json").read_text(encoding="utf-8"))
    key = args.key.upper()
    if key not in tests:
        parser.error("請指定 P01 到 P24 或 PE01 到 PE60")
    return check(key, tests[key], "answers" if args.answer else "exercises")


if __name__ == "__main__":
    raise SystemExit(main())
