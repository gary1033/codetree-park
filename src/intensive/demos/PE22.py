"""PE22　以記憶體裡的 Parquet 檔比較 Polars 的延遲查詢和完整讀取。"""
from io import BytesIO

import polars as pl
from polars.testing import assert_frame_equal

frame = pl.DataFrame({
    "month": [1, 2, 2, 3],
    "id": ["A", "B", "C", "D"],
    "amount": [7, 3, 9, 5],
    "memo": ["x"] * 4,
})
buf = BytesIO()
frame.write_parquet(buf)
data = buf.getvalue()
print("Parquet 位元組數", len(data))

lazy = (
    pl.scan_parquet(BytesIO(data))
    .filter(pl.col("month") == 2)
    .select("id", "amount")
)
print("最佳化前", lazy.explain(optimized=False), sep="\n")
print("最佳化後", lazy.explain(), sep="\n")
actual = lazy.collect()
expected = pl.read_parquet(BytesIO(data)).filter(pl.col("month") == 2).select("id", "amount")
assert_frame_equal(actual.sort("id"), expected.sort("id"))
print(actual.rows())
assert actual.sort("id").rows() == [("B", 3), ("C", 9)]
