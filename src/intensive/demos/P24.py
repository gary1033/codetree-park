"""P24　依照事先寫下的成果規格，驗收 P23 的輸出。"""
import json
from pathlib import Path
from statistics import median
from tempfile import TemporaryDirectory
from time import perf_counter_ns
from P23 import save

examples = [
    ("空資料", "", 0, 0, None),
    ("一般資料", "4\n7\n12\n", 3, 23, 12),
    ("邊界資料", "0\n999999\n", 2, 999999, 999999),
]


def differences(expected, actual):
    keys = sorted(set(expected) | set(actual))
    missing = object()
    return [key for key in keys if expected.get(key, missing) != actual.get(key, missing)
            or type(expected.get(key)) is not type(actual.get(key))]


with TemporaryDirectory() as folder:
    base = Path(folder)
    for name, text, count, total, maximum in examples:
        source = base / f"{name}.txt"
        source.write_text(text, encoding="utf-8")
        expected = dict(version="1.0", unit="ms", count=count, sum=total, max=maximum)
        elapsed = []
        for i in range(5):
            output = base / f"{name}-{i}.json"
            start = perf_counter_ns()
            save(source, output)
            elapsed.append((perf_counter_ns() - start) / 1000)
            actual = json.loads(output.read_text(encoding="utf-8"))
            changed = differences(expected, actual)
            assert not changed, (changed, expected, actual)
        print(name, "總和", total, "五次吻合，微秒最小／中位／最大",
              min(elapsed), median(elapsed), max(elapsed))
assert differences({"count": 1}, {"count": True}) == ["count"]
assert differences({"max": None}, {}) == ["max"]
