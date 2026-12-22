"""PE48　只寫出模擬編號、區段、狀態與時間，不保存請求內容。"""
from contextlib import contextmanager
from time import perf_counter_ns, sleep

records = []


@contextmanager
def span(trace, name, parent=None):
    start = perf_counter_ns()
    status = "ok"
    try:
        yield
    except Exception:
        status = "error"
        raise
    finally:
        end = perf_counter_ns()
        records.append(dict(trace=trace, span=name, parent=parent,
                            status=status, start=start, end=end, ms=(end-start)/1e6))


for number in range(1, 21):
    trace = f"demo-{number:02d}"
    try:
        with span(trace, "request"):
            with span(trace, "catalog", "request"):
                sleep(0.001)
            with span(trace, "stock", "request"):
                sleep(0.05 if number == 7 else 0.001)
                if number == 12:
                    raise TimeoutError("模擬逾時")
    except TimeoutError:
        pass

assert len(records) == 60
parents = [item for item in records if item["parent"] is None]
slow = max(parents, key=lambda row: row["ms"])
print("最慢請求", slow["trace"])
for row in records:
    if row["trace"] in {slow["trace"], "demo-07", "demo-12"}:
        print(row["trace"], row["span"], row["status"], round(row["ms"], 3), "ms")
    assert row["end"] >= row["start"]
assert {(r["trace"], r["span"]) for r in records if r["status"] == "error"} == {
    ("demo-12", "request"), ("demo-12", "stock")}
