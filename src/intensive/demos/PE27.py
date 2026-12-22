"""PE27　用配對差做百分位重抽。先手動建立索引，再與 SciPy 核對。"""
import numpy as np
from scipy.stats import bootstrap

old = np.array([10., 100., 40.])
new = np.array([7., 100., 46.])
seed = 2026
samples = 5000
rng = np.random.default_rng(seed)
indices = rng.integers(0, len(old), size=(samples, len(old)))
means = (new[indices] - old[indices]).mean(axis=1)
reverse = (old[indices] - new[indices]).mean(axis=1)
np.testing.assert_allclose(means, -reverse)

limits = np.quantile(means, [0.025, 0.975])
print("平均變化", (new - old).mean(), "毫秒，百分位區間", limits)
print("每列從三個工作中有放回抽三次，星號約代表 50 次")
values, counts = np.unique(means, return_counts=True)
for value, count in zip(values, counts, strict=True):
    print(f"{value:4.0f} ms {count:4d} {'*' * round(count / 50)}")


def difference(a, b, axis):
    return np.mean(b - a, axis=axis)


result = bootstrap(
    (old, new), difference, paired=True, vectorized=True,
    n_resamples=samples, method="percentile", rng=np.random.default_rng(seed)
)
np.testing.assert_allclose(result.confidence_interval, limits)
print("SciPy 配對區間", result.confidence_interval)
print("只觀察三項工作，這是重抽示範。")
