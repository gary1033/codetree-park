"""PE29　傳給兩個預測器的資料只到前一天。"""
from statistics import mean

import pandas as pd


def replay(values):
    rows = []
    for day in range(3, len(values)):
        history = values[:day]
        average = mean(history[-3:])
        baseline = history[-1]
        actual = values[day]  # 預測完成才取真值
        rows.append((day, len(history) - 1, average, baseline, actual,
                     abs(average - actual), abs(baseline - actual)))
    return pd.DataFrame(rows, columns=[
        "目標日", "最後歷史日", "平均", "昨天", "實際", "平均絕對誤差", "昨天絕對誤差"
    ])


orders = [6, 9, 12, 15, 12, 16]
report = replay(orders)
print(report.to_string(index=False))
assert (report["最後歷史日"] < report["目標日"]).all()
for key in ["平均", "昨天"]:
    print(key, "MAE", round(report[key + "絕對誤差"].mean(), 3))

features = pd.Series(orders).shift(1).rolling(3).mean()
assert features.iloc[3:].tolist() == report["平均"].tolist()
revised = replay(orders[:-1] + [160])
for name in ("平均", "昨天"):
    pd.testing.assert_series_equal(report[name], revised[name])
print("最後一天改成 160，預測維持不變。")
print("更正後的最後一列")
print(revised.tail(1).to_string(index=False))
