"""P17　TaskGroup 等待所有子任務結束，才讓外層檢查結果。"""
import asyncio


async def experiment(mode):
    started, cleaned, tasks = [], [], []
    ready = asyncio.Event()
    never = asyncio.Event()

    async def job(i):
        try:
            started.append(i)
            if len(started) == 3:
                ready.set()
            await ready.wait()
            if mode == "正常":
                return i
            if mode == "失敗" and i == 2:
                raise ValueError("第三項失敗")
            await never.wait()
        finally:
            cleaned.append(i)

    try:
        async with asyncio.timeout(0.2):
            try:
                async with asyncio.TaskGroup() as group:
                    tasks = [group.create_task(job(i)) for i in range(3)]
            except* ValueError as failures:
                print("原始例外", failures.exceptions[0])
    except TimeoutError:
        print("到達整組時間上限")
    assert all(t.done() for t in tasks)
    outcomes = []
    for t in tasks:
        if t.cancelled():
            outcomes.append("取消")
        elif t.exception() is not None:
            outcomes.append(type(t.exception()).__name__)
        else:
            outcomes.append("成功")
    print(mode, outcomes, "清理", sorted(cleaned))
    assert sorted(cleaned) == [0, 1, 2]
    return outcomes


async def main():
    cases = {"正常": ["成功"] * 3, "失敗": ["取消", "取消", "ValueError"], "逾時": ["取消"] * 3}
    for mode, expected in cases.items():
        actual = await experiment(mode)
        assert actual == expected


asyncio.run(main())
