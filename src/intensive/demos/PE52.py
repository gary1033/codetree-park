"""PE52　每筆活動是名稱、開始、結束、價值，且結束要晚於開始。"""
from bisect import bisect_right
from itertools import combinations


def best(rows):
    jobs = sorted(rows, key=lambda row: row[2])
    dp, previous, take, ends = [0], [], [], []
    for name, start, end, value in jobs:
        j = bisect_right(ends, start)
        previous.append(j)
        take.append(dp[j] + value > dp[-1])
        dp.append(max(dp[-1], dp[j] + value))
        ends.append(end)
    chosen, i = [], len(jobs)
    while i:
        if take[i-1]:
            chosen.append(jobs[i-1])
            i = previous[i-1]
        else:
            i -= 1
    return dp[-1], chosen[::-1]


def compatible(subset):
    ordered = sorted(subset, key=lambda row: row[1])
    return all(a[2] <= b[1] for a, b in zip(ordered, ordered[1:]))


def brute_force(rows):
    return max(sum(j[3] for j in pick) for n in range(len(rows)+1)
               for pick in combinations(rows, n) if compatible(pick))


examples = [
    [("A", 0, 2, 5), ("B", 0, 4, fee), ("C", 2, 5, 6)]
    for fee in [9, 13, 6]
]
examples.extend([[], [("X", 1, 4, 1), ("Y", 2, 3, 5)], [("E", 1, 2, 4), ("F", 2, 3, 4)]])
for jobs in examples:
    total, chosen = best(jobs)
    print(total, [row[0] for row in chosen])
    assert compatible(chosen)
    assert total == sum(row[3] for row in chosen) == brute_force(jobs)
