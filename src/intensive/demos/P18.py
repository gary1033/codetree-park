"""P18　將實驗的數量、業務狀態與時間分開記錄。"""
import asyncio
import csv
from pathlib import Path
from statistics import median
from time import perf_counter


async def run(rows, limit):
    gate = asyncio.Semaphore(limit)
    active = peak = 0

    async def worker(row):
        nonlocal active, peak
        key = int(row["id"])
        async with gate:
            active += 1
            peak = max(peak, active)
            try:
                await asyncio.sleep(int(row["ms"]) / 1000)
                if row["status"] == "FAIL":
                    raise ValueError("模擬失敗")
                return key, "ok", ""
            except ValueError as error:
                return key, "failed", str(error)
            finally:
                active -= 1

    start = perf_counter()
    results = await asyncio.gather(*(worker(row) for row in rows))
    elapsed = perf_counter() - start
    assert sorted(key for key, _, _ in results) == list(range(1, 13))
    failed = [key for key, state, _ in results if state == "failed"]
    assert failed == [2, 4, 6, 9, 10]
    assert active == 0 and 0 < peak <= limit
    print("上限", limit, "峰值", peak, "離場後", active, "失敗", failed)
    return elapsed


async def main():
    with Path(__file__).with_name("events.tsv").open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f, delimiter="\t"))
    for limit in [1, 2, 4]:
        times = [await run(rows, limit) for _ in range(5)]
        print("本輪秒數", [round(t, 3) for t in times], "中位數", round(median(times), 3))


asyncio.run(main())
