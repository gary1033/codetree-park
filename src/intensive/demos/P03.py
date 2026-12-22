"""P03　計票只負責加總，排名只負責決定順序。"""
from collections import Counter


def count_votes(rows):
    votes = {}
    for name in rows:
        votes[name] = votes.get(name, 0) + 1
    return votes


def rank_votes(votes):
    return sorted(votes.items(), key=lambda item: (-item[1], item[0]))


sample = "b a b c a".split()
expected = [("a", 2), ("b", 2), ("c", 1)]
for rows in [sample, sample[::-1], []]:
    original = rows.copy()
    votes = count_votes(rows)
    result = rank_votes(votes)
    print(rows, "得到", result)
    assert votes == Counter(rows)
    assert sum(votes.values()) == len(rows)
    assert result == (expected if rows else [])
    assert rows == original
