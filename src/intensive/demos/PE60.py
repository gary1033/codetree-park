"""PE60　把切換工作階段視為獨立事件，舊訊息不能自行切回。"""
from collections import deque

queue = deque([
    (0, "A", 1), (1, "A", 3), (2, "A", 2), (3, "A", 3),
    (5, "A", None), (6, "B", 1), (7, "A", 4)
])
session, last, updated = "A", None, None
accepted = []
try:
    while queue:
        now, source, seq = queue.popleft()
        if now == 6:  # 模擬接收端明確切換工作階段
            session, last, updated = "B", None, None
        if seq is None:
            action = "時間檢查"
        elif source != session:
            action = "舊工作階段"
        elif last is None or seq > last:
            last, updated = seq, now
            accepted.append((source, seq))
            action = "接受"
        else:
            action = "重複" if seq == last else "晚到"
        shown = last if updated is not None and now - updated <= 2 else "未知"
        print("時間", now, action, "顯示", shown)
        if now == 5:
            assert shown == "未知"
finally:
    queue.clear()
    print("接收流程已關閉")
assert accepted == [("A", 1), ("A", 3), ("B", 1)]
