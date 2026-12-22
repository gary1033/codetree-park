"""P02　重現預設容器被共用，再檢查明確傳入的容器。"""
def shared(value, items=[]):  # 刻意示範容易誤用的寫法
    items.append(value)
    return items


def add(value, items=None):
    if items is None:
        items = []
    items.append(value)
    return items


for fn in [shared, add]:
    a = fn("a")
    b = fn("b")
    print(fn.__name__, "第一份", a, "第二份", b, "同一份嗎", a is b)
assert a == ["a"] and b == ["b"] and a is not b

mine = []
returned = add("c", mine)
print("外部容器", mine, "是原物件嗎", mine is returned)
assert mine is returned and mine == ["c"]
