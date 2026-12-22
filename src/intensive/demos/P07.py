"""P07　這三個函式可分別搬進 reader、summary 和 cli 模組。"""
import csv
import json
from io import StringIO
from collections import Counter

sample = "case\tstatus\nsearch\tFAIL\nlogin\tFAIL\nlogin\tFAIL\nsave\tPASS\n"


def read_events(text):
    yield from csv.DictReader(StringIO(text), delimiter="\t")


def summarize(events):
    counts = Counter(r["case"] for r in events if r["status"] == "FAIL")
    return sorted(counts.items(), key=lambda item: (-item[1], item[0]))


def render(rows, kind):
    if kind == "json":
        return json.dumps(rows, ensure_ascii=False)
    return "\n".join(f"{name}\t{n}" for name, n in rows)


pairs = summarize(read_events(sample))
assert pairs == summarize(list(read_events(sample))) == [("login", 2), ("search", 1)]
table = render(pairs, "text")
payload = render(pairs, "json")
print(table)
print(payload)
# 比對欄位、型別和順序，不要求兩種格式長得相同。
decoded = [line.split("\t") for line in table.splitlines()]
assert [(k, int(v)) for k, v in decoded] == [tuple(item) for item in json.loads(payload)]
