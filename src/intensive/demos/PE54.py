"""PE54　將位元組切片當參數，對照只傳共用區名稱和界線。"""
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import get_context, shared_memory


def subtotal(name, a, b, fail):
    block = shared_memory.SharedMemory(name=name)
    try:
        if fail:
            raise ValueError("模擬子行程失敗")
        with block.buf[a:b] as view:
            return sum(view)
    finally:
        block.close()


def compare(data, workers=3, fail=False):
    if workers <= 0:
        raise ValueError("需要正的工作者數")
    if not data:
        return 0
    cuts = [i * len(data) // workers for i in range(workers+1)]
    ranges = list(zip(cuts, cuts[1:]))
    print("切點", cuts)
    block = shared_memory.SharedMemory(create=True, size=len(data))
    name = block.name
    try:
        block.buf[:] = data
        with ProcessPoolExecutor(workers, mp_context=get_context("spawn")) as pool:
            pieces = [data[a:b] for a, b in ranges]
            direct = sum(pool.map(sum, pieces))
            jobs = [pool.submit(subtotal, name, a, b, fail and i == 1)
                    for i, (a, b) in enumerate(ranges)]
            shared = sum(job.result() for job in jobs)
            assert direct == shared == sum(data)
            return shared
    finally:
        block.close()
        block.unlink()
        try:
            old = shared_memory.SharedMemory(name=name)
        except FileNotFoundError:
            print("已回收共用區段")
        else:
            old.close()
            raise AssertionError("區段仍可連接")


if __name__ == "__main__":
    for n in [0, 1, 11]:
        print(n, "筆，總和", compare(bytes(range(n))))
    try:
        compare(bytes(range(11)), fail=True)
    except ValueError as exc:
        assert str(exc) == "模擬子行程失敗"
        print("主行程收到", exc)
    else:
        raise AssertionError("沒有收到預期例外")
