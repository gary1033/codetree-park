"""P08　把紀錄和排序方式分開。"""
from dataclasses import dataclass


@dataclass(frozen=True)
class Record:
    name: str
    ms: int

    def __post_init__(self):
        if not self.name or type(self.ms) is not int or self.ms < 0:
            raise ValueError("名稱或毫秒錯誤")


def ordered(rows, key):
    return sorted(rows, key=key)


rules = {
    "名稱": lambda row: row.name,
    "最快": lambda row: (row.ms, row.name),
    "最慢": lambda row: (-row.ms, row.name),
}
for value in [4, 12]:
    records = [Record("b", 4), Record("a", 9), Record("c", value)]
    print("c 的耗時", value)
    for name, key in rules.items():
        result = ordered(records, key)
        print(name, *(r.name for r in result))
    assert [r.name for r in records] == ["b", "a", "c"]
