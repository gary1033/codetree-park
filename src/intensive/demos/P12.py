"""P12　堆頂是目前入榜者中最小的分數。"""
from heapq import heappush, heapreplace


def top_k(stream, k, verbose=False):
    if k < 0:
        raise ValueError("k 不可為負值")
    if k == 0:
        return []
    heap = []
    for value in stream:
        if len(heap) < k:
            heappush(heap, value)
        elif value > heap[0]:
            heapreplace(heap, value)
        if verbose:
            print("收到", value, "堆頂", heap[0], "保留", sorted(heap, reverse=True))
        assert len(heap) <= k
    return sorted(heap, reverse=True)


values = [5, 9, 9, 2, 7]
assert top_k(iter(values), 3, True) == [9, 9, 7]
for data in [values, [], [-3, -6, -1], [3, 3, 3]]:
    for k in [0, 1, 3, 9]:
        assert top_k(iter(data), k) == sorted(data, reverse=True)[:k]
print("16 組邊界檢查通過")
