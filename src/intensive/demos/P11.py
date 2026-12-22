"""P11　小資料用慢方法驗證大資料演算法的性質。"""
from itertools import combinations, product


def slow(values, goal):
    return [(i, j) for i, j in combinations(range(len(values)), 2)
            if values[i] + values[j] == goal]


def fast(values, goal):
    seen = {}
    for j, value in enumerate(values):
        if goal - value in seen:
            return seen[goal - value], j
        seen[value] = j
    return None


for values, target in [([3], 6), ([3, 3], 6), ([-2, 4, 6], 2), ([0, 1, 2, 3], 3)]:
    print(values, "全部解", slow(values, target), "取得", fast(values, target))

checked = 0
for n in range(5):
    for values in product([-1, 0, 1], repeat=n):
        for target in range(-2, 3):
            possible = slow(values, target)
            result = fast(values, target)
            assert result in possible if possible else result is None
            checked += 1
print("通過", checked, "次比較")
