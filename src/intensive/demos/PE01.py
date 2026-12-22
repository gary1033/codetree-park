"""PE01　每一輪都重新建立來源，避免上一輪已經把它耗盡。"""
from itertools import islice


def source(seen):
    for n in [-1, 10, 20]:
        seen.append(n)
        yield n
    raise AssertionError("讀到保護線")


def valid(rows):
    for value in rows:
        if value >= 0:
            yield value


for limit in [0, 1, 2, 3]:
    seen = []
    try:
        items = list(islice(valid(source(seen)), limit))
    except AssertionError as error:
        assert limit == 3
        print(limit, error)
    else:
        print("要求", limit, "讀過", seen, "取到", items)
        assert limit < 3 and items == [10, 20][:limit]
        assert len(seen) == [0, 2, 3][limit]
