"""P15　只切換工作池，其餘輸入條件維持相同。"""
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor, as_completed
from time import perf_counter, sleep


def work(job_id, fail):
    sleep((5-job_id) * 0.008)  # 模擬不同的等待時間
    if job_id == fail:
        raise ValueError("示範故障")
    return job_id * job_id


def collect(factory, fail):
    results, order = {}, []
    start = perf_counter()
    with factory(max_workers=2) as pool:
        pending = {pool.submit(work, i, fail): i for i in range(1, 5)}
        for future in as_completed(pending):
            i = pending[future]
            order.append(i)
            try:
                results[i] = future.result()
            except ValueError as exc:
                results[i] = str(exc)
    print(factory.__name__, "完成順序", order)
    print("依編號", sorted(results.items()), "秒數", round(perf_counter() - start, 4))
    assert results == {i: ("示範故障" if i == fail else i*i) for i in range(1, 5)}
    return results


if __name__ == "__main__":
    for fail in [None, 3]:
        thread_result = collect(ThreadPoolExecutor, fail)
        process_result = collect(ProcessPoolExecutor, fail)
        assert thread_result == process_result
