"""PE09　用事件控制交錯，另用鎖保護正確版本。"""
from concurrent.futures import ThreadPoolExecutor
from threading import Event, Lock


def trial(protect):
    flags = [Event(), Event()]
    gate = Lock()
    value = 0

    def meet(i):
        flags[i].set()
        if not flags[1-i].wait(3):
            raise TimeoutError("另一個工作者未抵達，沒有可判定的結果")

    def task(i):
        nonlocal value
        if protect:
            meet(i)
            with gate:
                old = value
                value = old + 1
        else:
            old = value
            meet(i)
            value = old + 1
        return i, old, old+1

    with ThreadPoolExecutor(2) as pool:
        jobs = [pool.submit(task, i) for i in range(2)]
        results = [job.result() for job in jobs]
    print("有鎖", protect, "編號、讀、寫", results, "最後", value)
    return sorted(r[1] for r in results), value


assert trial(False) == ([0, 0], 1)
assert trial(True) == ([0, 1], 2)
