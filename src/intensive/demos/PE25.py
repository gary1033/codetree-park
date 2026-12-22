"""PE25　排序器決定先備，呼叫端決定重試。"""
from collections import Counter, deque
from graphlib import CycleError, TopologicalSorter

depends = {"clean": {"read"}, "left": {"clean"}, "right": {"clean"},
           "merge": {"left", "right"}}


def run(mapping):
    graph = TopologicalSorter(mapping)
    graph.prepare()
    pending, attempts, finished = deque(), Counter(), []
    while graph.is_active():
        pending.extend(sorted(graph.get_ready()))
        if not pending:
            raise RuntimeError("已無工作可供重試")
        task = pending.popleft()
        attempts[task] += 1
        if task == "left" and attempts[task] == 1:
            print("暫時失敗", task)
            pending.append(task)
            continue
        print("完成", task, "第", attempts[task], "次")
        graph.done(task)
        finished.append(task)
    return finished, attempts


order, attempts = run(depends)
assert order == ["read", "clean", "right", "left", "merge"]
assert attempts["left"] == 2 and attempts["right"] == 1
try:
    run({**depends, "read": {"merge"}})
except CycleError:
    print("拒絕執行，發現循環依賴")
else:
    raise AssertionError("沒有發現環")
