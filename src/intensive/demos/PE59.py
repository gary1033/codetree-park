"""PE59　用桌面 Python 模擬感測器，板端需另外替換計時與讀取函式。"""
from collections import deque

samples = [None, 0, 20, 50, 51, None, None, 25]


def monitor(read, age, count, ttl):
    recent = deque(maxlen=3)
    last = None
    for now in range(1, count+1):
        value = read(now)
        if value is None:
            status = "缺值"
        elif not 0 <= value <= 50:
            status = "越界"
        else:
            status = "有效"
            recent.append(value)
            last = now
        if last is None:
            result = "尚無資料"
        elif age(now, last) > ttl:
            result = "過期"
        else:
            result = round(sum(recent) / len(recent), 2)
        yield now, status, list(recent), last, result


rows = list(monitor(lambda t: samples[t-1], lambda a, b: a-b, len(samples), 2))
print("秒數　本次狀態　視窗　最後更新　平均值")
for row in rows:
    print(*row)
assert rows[0][-1] == "尚無資料"
assert rows[5][-1] == 23.33 and rows[6][-1] == "過期"
assert rows[-1][2] == [20, 50, 25]
