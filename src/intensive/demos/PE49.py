"""PE49　讓時間與讀取器都能替換，測試不需真的等待。"""
class Cache:
    def __init__(self, clock, load):
        self.clock, self.load = clock, load
        self.items = {}

    def get(self, key):
        now = self.clock()
        if key in self.items and now < self.items[key][1]:
            return self.items[key][0]
        value = self.load(key)
        self.items[key] = value, self.clock() + 5
        return value

    def expire(self, key):
        self.items.pop(key, None)


calls = []
books = {"A": "v1"}
now = 0


def fetch(key):
    calls.append(key)
    if key not in books:
        raise TimeoutError("來源暫時失敗")
    return books[key]


cache = Cache(lambda: now, fetch)
for now, actual, expected, count in [(0, "v1", "v1", 1), (4, "v2", "v1", 1), (5, "v2", "v2", 2)]:
    books["A"] = actual
    result = cache.get("A")
    print(now, "查到", result, "累計讀取", len(calls))
    assert result == expected and len(calls) == count
books["A"] = "v3"
cache.expire("A")
assert cache.get("A") == "v3" and len(calls) == 3
try:
    cache.get("B")
except TimeoutError as error:
    print(error)
assert "B" not in cache.items
books["B"] = 0
assert cache.get("B") == cache.get("B") == 0
print("讀取順序", calls)
assert calls == ["A", "A", "A", "B", "B"]
