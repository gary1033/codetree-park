"""PE02　在函式外層先看到請求，在快取內層只看到實際計算。"""
from functools import lru_cache, wraps


def counted(fn):
    calls = 0

    @wraps(fn)
    def wrapper(*args, **kwargs):
        nonlocal calls
        calls += 1
        return fn(*args, **kwargs)

    wrapper.count = lambda: calls
    return wrapper


def square(n):
    return n * n


inputs = [2, 2, 3]
for outside in [True, False]:
    if outside:
        cache = lru_cache(maxsize=None)(square)
        measured = counted(cache)
        entry = measured
    else:
        measured = counted(square)
        cache = lru_cache(maxsize=None)(measured)
        entry = cache
    values = [entry(i) for i in inputs]
    print("外層" if outside else "內層", values, "記次", measured.count(),
          "命中", cache.cache_info().hits, entry.__name__)
    assert entry.__wrapped__.__wrapped__ is square
    assert measured.count() == (len(inputs) if outside else len(set(inputs)))
