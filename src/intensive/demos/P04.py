"""P04　把任意文字來源當作一連串行，讀夠就停。"""
from itertools import islice


def tracked(lines, visited):
    for n, row in enumerate(lines, 1):
        visited.append(n)
        yield row


def valid(lines):
    for n, row in enumerate(lines, 1):
        if row.strip():
            yield n, row.strip()


lines = ["", " A ", "   ", "B", "C"]
for limit in [0, 1, 2, 8]:
    reads = []
    source = tracked(lines, reads)
    result = list(islice(valid(source), limit))
    print("上限", limit, "讀取", reads, "取得", result)
    if limit == 2:
        assert result == [(2, "A"), (4, "B")]
        assert reads == [1, 2, 3, 4]
    if limit == 0:
        assert not reads
assert not list(valid([" ", "\n"]))
