"""P19–20　將本檔與練習包的 dirty.tsv、events.tsv 放在同一個資料夾。"""
import re
from collections import Counter
from pathlib import Path

import numpy as np
import pandas as pd


def clean(path):
    accepted, rejected = {}, []
    with path.open(encoding="utf-8") as stream:
        if stream.readline().rstrip("\n") != "id\tcase\tstatus\tms":
            raise ValueError("首列缺少欄名或順序不符")
        for line_no, line in enumerate(stream, start=2):
            # 只移除換行。strip() 還會吃掉結尾的定位字元，讓缺值看似少一欄。
            fields = line.rstrip("\n").split("\t")
            if len(fields) != 4:
                rejected.append((line_no, "欄數"))
                continue
            identifier, name, status, ms = fields
            if not re.fullmatch(r"[1-9][0-9]{0,6}", identifier) or int(identifier) > 1_000_000:
                reason = "ID"
            elif not re.fullmatch("[a-z]+", name):
                reason = "名稱"
            elif status not in {"PASS", "FAIL"}:
                reason = "狀態"
            elif not ms:
                reason = "缺值"
            elif re.fullmatch("-[0-9]+", ms):
                reason = "負號"
            elif not re.fullmatch("[0-9]{1,6}", ms):
                reason = "格式"
            elif identifier in accepted:
                reason = "重複"
            else:
                accepted[identifier] = fields
                continue
            rejected.append((line_no, reason))
    return list(accepted.values()), rejected


if __name__ == "__main__":
    here = Path(__file__).resolve().parent
    rows, rejected = clean(here / "dirty.tsv")
    df = pd.DataFrame(rows, columns=["id", "case", "status", "ms"])
    expected = pd.read_csv(here / "events.tsv", sep="\t", dtype=str, keep_default_na=False)
    assert df.equals(expected)
    assert len(df) == 12 and len(rejected) == 4
    assert Counter(reason for _, reason in rejected) == Counter(["缺值", "負號", "狀態", "重複"])
    print("拒收的原檔行號與原因", rejected)

    df["ms"] = df["ms"].astype(int)
    df["failed"] = df["status"].eq("FAIL")
    per_group = df.groupby("case")
    print(per_group.agg(n=("ms", "size"), failures=("failed", "sum"),
                        rate=("failed", "mean"), mean_ms=("ms", "mean")))
    assert df["failed"].sum() == 5
    print("每筆等權的失敗率", df["failed"].mean())
    print("每組等權的失敗率", per_group["failed"].mean().mean())
    times = df["ms"].to_numpy()
    means = per_group["ms"].transform("mean").to_numpy()
    assert times.shape == means.shape == (12,)
    df["delta"] = times - means
    print(df[["id", "case", "ms", "delta"]])
    assert np.allclose(df.groupby("case")["delta"].sum(), 0)
