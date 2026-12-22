"""PE53　同一種計時範圍，分開做追蹤，避免將工具開銷誤認為演算法速度。"""
import platform
from statistics import median
from time import perf_counter_ns
import tracemalloc


def bulk(n, snapshot=False):
    values = list(range(n))
    if snapshot:
        return tracemalloc.take_snapshot()
    return sum(values)


def stream(n):
    return sum(i for i in range(n))


def memory(fn, n):
    tracemalloc.start()
    try:
        baseline = tracemalloc.get_traced_memory()[0]
        result = fn(n)
        current, peak = tracemalloc.get_traced_memory()
        assert result == n * (n - 1) // 2
        return current - baseline, peak - baseline
    finally:
        tracemalloc.stop()


print(platform.python_version(), platform.system(), platform.machine())
for size in [10000, 100000]:
    times = {bulk: [], stream: []}
    for i in range(5):
        for fn in ([bulk, stream] if i % 2 == 0 else [stream, bulk]):
            start = perf_counter_ns()
            value = fn(size)
            times[fn].append((perf_counter_ns() - start) / 1e6)
            assert value == size * (size-1) // 2
    for fn in [bulk, stream]:
        current, peaks = zip(*(memory(fn, size) for _ in range(5)))
        print(size, fn.__name__, "毫秒中位數", round(median(times[fn]), 4),
              "目前用量中位數", median(current), "峰值中位數", median(peaks), "bytes")

tracemalloc.start()
try:
    sample = bulk(100000, snapshot=True)
    for stat in sample.statistics("lineno")[:3]:
        print("配置行", stat.traceback[0].lineno, "位元組", stat.size)
finally:
    tracemalloc.stop()
