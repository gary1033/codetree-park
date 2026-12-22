"""P06　使用 Python 內建的 unittest，不需要安裝第三方套件。"""
import unittest
from collections import Counter

events = [
    ("login", "PASS"), ("search", "FAIL"), ("save", "PASS"),
    ("login", "FAIL"), ("login", "PASS"), ("save", "FAIL"),
    ("save", "PASS"), ("search", "PASS"), ("login", "FAIL"),
    ("search", "FAIL"), ("login", "PASS"), ("save", "PASS"),
]


def report(rows):
    counts = Counter()
    for name, status in rows:
        if status not in {"PASS", "FAIL"}:
            raise ValueError("未知狀態")
        if status == "FAIL":
            counts[name] += 1
    return sorted(counts.items(), key=lambda item: (-item[1], item[0]))


class Contract(unittest.TestCase):
    def test_totals(self):
        self.assertEqual(len(events), 12)
        self.assertEqual(sum(n for _, n in report(events)), 5)

    def test_ranking(self):
        self.assertEqual(report(events), [("login", 2), ("search", 2), ("save", 1)])

    def test_invalid(self):
        for bad in ["", "SKIP", "fail"]:
            with self.subTest(status=bad):
                with self.assertRaises(ValueError):
                    report([("login", bad)])


suite = unittest.defaultTestLoader.loadTestsFromTestCase(Contract)
result = unittest.TestResult()
suite.run(result)
print(report(events))
for case, detail in result.failures + result.errors:
    print(case, detail)
print("測試方法數", result.testsRun, "全部通過", result.wasSuccessful())
assert result.wasSuccessful()
