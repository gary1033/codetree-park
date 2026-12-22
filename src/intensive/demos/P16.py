"""P16　兩種測試分開，避免以同一把鎖包住會合點。"""
from concurrent.futures import ThreadPoolExecutor
from threading import Barrier, Lock


def lost_update():
    value = 10
    both_read = Barrier(2, timeout=3)

    def unsafe():
        nonlocal value
        before = value
        both_read.wait()
        value = before + 1
        return before

    with ThreadPoolExecutor(2) as pool:
        jobs = [pool.submit(unsafe) for _ in range(2)]
        reads = [f.result() for f in jobs]
    print("讀取", reads, "最後", value)
    assert reads == [10, 10] and value == 11


def protected():
    value = 0
    gate = Lock()
    ready = Barrier(2, timeout=3)

    def increment():
        nonlocal value
        ready.wait()  # 等待發生在臨界區外
        for _ in range(10000):
            with gate:
                value += 1

    with ThreadPoolExecutor(2) as pool:
        jobs = [pool.submit(increment) for _ in range(2)]
        for job in jobs:
            job.result()
    print("受保護的計數", value)
    assert value == 20000


lost_update()
protected()
