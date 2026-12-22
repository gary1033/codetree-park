"""P14　比較輸出與子問題數，避免把執行時間當成唯一證據。"""
from functools import cache

calls = 0


def plain(n):
    global calls
    calls += 1
    return 1 if n < 2 else plain(n-1) + plain(n-2)


@cache
def memo(n):
    return 1 if n < 2 else memo(n-1) + memo(n-2)


def rolling(n):
    a, b = 1, 1
    for _ in range(n):
        a, b = b, a + b
    return a


for n in range(16):
    calls = 0
    memo.cache_clear()
    value = plain(n)
    assert value == memo(n) == rolling(n)
    if n in (0, 1, 2, 5, 15):
        print(n, "階", value, "種，純遞迴", calls, "次，快取未命中", memo.cache_info().misses)
assert [rolling(i) for i in [0, 1, 2, 5]] == [1, 1, 2, 8]
