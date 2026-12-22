"""PE15　每個收件者保有自己的信箱，容量滿時丟掉最舊項。"""
from collections import deque

capacity = 10
mailboxes = {name: deque(maxlen=capacity) for name in ("快", "慢")}
lost = {name: 0 for name in mailboxes}


def broadcast(seq):
    for name, box in mailboxes.items():
        if len(box) == box.maxlen:
            lost[name] += 1
        box.append(seq)


received = []
try:
    for seq in range(1, 16):
        broadcast(seq)
        received.append(mailboxes["快"].popleft())
    slow = list(mailboxes["慢"])
    print("慢端", slow, "丟棄", lost["慢"])
    assert slow == list(range(1, 16))[-capacity:]
    assert lost["慢"] == max(15-capacity, 0)
finally:
    mailboxes.pop("慢")
broadcast(16)
received.append(mailboxes["快"].popleft())
print("快端", received)
assert received == list(range(1, 17))
assert list(mailboxes) == ["快"]
