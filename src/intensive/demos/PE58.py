"""PE58　記錄每人的開始、等待、完成時間，再以獨立事件表核對容量。"""
from itertools import accumulate
from random import Random
from statistics import mean, pstdev
import simpy


def simulate(arrivals, durations, capacity):
    env = simpy.Environment()
    counter = simpy.Resource(env, capacity=capacity)
    records = {}

    def customer(i, arrival, duration):
        yield env.timeout(arrival)
        with counter.request() as request:
            yield request
            start = env.now
            yield env.timeout(duration)
            records[i] = (start, start - arrival, env.now)

    for i, (arrival, duration) in enumerate(zip(arrivals, durations, strict=True)):
        env.process(customer(i, arrival, duration))
    env.run()
    events = []
    for start, wait, end in records.values():
        assert wait >= 0 and end > start
        events.extend([(start, 1), (end, -1)])
    active = 0
    for _, change in sorted(events):  # 同時刻先處理 -1，再處理 +1。
        active += change
        assert 0 <= active <= capacity
    assert active == 0 and len(records) == len(arrivals)
    return [records[i] for i in range(len(arrivals))]


def waits(rows):
    return [wait for start, wait, end in rows]


for capacity in [1, 2]:
    rows = simulate([0, 1, 3], [2] * 3, capacity)
    print(capacity, "櫃，開始、等待、完成", rows)
    assert waits(rows) == ([0, 1, 1] if capacity == 1 else [0, 0, 0])

diff = []
for seed in [1, 2, 3, 4, 5]:
    rng = Random(seed)
    arrivals = list(accumulate(rng.randint(1, 3) for _ in range(30)))
    durations = [rng.randint(1, 4) for _ in arrivals]
    a, b = [mean(waits(simulate(arrivals, durations, c))) for c in (1, 2)]
    diff.append(a - b)
    print("種子", seed, "平均等候", round(a, 3), round(b, 3))
print("五組等待差平均", round(mean(diff), 3), "這五組的標準差", round(pstdev(diff), 3))
