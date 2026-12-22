"""PE23　保留總額、筆數。先分區內小計，再合併同鍵。"""
def merge(entries):
    totals = {}
    for key, amount, count in entries:
        s, n = totals.get(key, (0, 0))
        totals[key] = (s + amount, n + count)
    return totals


def two_pass(rows, partitions, by_store):
    sections = [[] for _ in range(partitions)]
    for i, row in enumerate(rows):
        key = row[0] if by_store else i
        sections[key % partitions].append(row)
    pieces = []
    for group in sections:
        for key, (total, count) in merge(group).items():
            pieces.append((key, total, count))
    return merge(pieces), max(map(len, sections)), len(pieces)


for sizes in [[25] * 4, [97, 1, 1, 1]]:
    rows = [(store, i, 1) for store, n in enumerate(sizes) for i in range(n)]
    expected = {k: (n * (n-1) // 2, n) for k, n in enumerate(sizes)}
    print("各店筆數", sizes)
    for p in [1, 2, 4]:
        for by_store in [False, True]:
            result, busy, pieces = two_pass(rows, p, by_store)
            assert result == expected
            print(p, "區", "按店" if by_store else "按列", "最忙", busy, "小計筆數", pieces)
    print("各店平均", [result[k][0] / result[k][1] for k in range(4)])
