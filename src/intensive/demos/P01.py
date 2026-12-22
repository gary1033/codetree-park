"""P01　要達成兩個條件，先分別量出兩種連動。"""
from copy import deepcopy


def snapshot(rows):
    # 即使原始的兩列相同，每一輪仍建立一份新清單。
    return [row.copy() for row in rows]


def probe(copy_rows, value):
    row = [0]
    original = [row, row]
    backup = copy_rows(original)
    backup[0][0] = value
    return original[0][0], backup[1][0], backup[0][0]


value = 9
print("方式　原表首格　備份第二列　備份第一列")
for name, copy_rows in [
    ("指定", lambda rows: rows),
    ("淺複製", list.copy),
    ("深複製", deepcopy),
    ("逐列複製", snapshot),
]:
    print(name, *probe(copy_rows, value))

assert probe(snapshot, 7) == (0, 0, 7)
empty = []
assert snapshot(empty) == [] and snapshot(empty) is not empty
