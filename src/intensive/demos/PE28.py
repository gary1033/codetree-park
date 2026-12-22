"""PE28　比較無界、有界、雙谷和提早停止。"""
import numpy as np
from scipy.optimize import minimize


def loss(v):
    return (v[0] - 3) ** 2


def valleys(v):
    return (v[0] ** 2 - 1) ** 2


def solve(fn, start, **options):
    result = minimize(fn, [float(start)], method="L-BFGS-B", **options)
    print(fn.__name__, "起點", start, "終點", round(float(result.x[0]), 5),
          "分數", round(float(result.fun), 6), "成功", result.success)
    print(result.message)
    return result


free = solve(loss, 0)
bounded = solve(loss, 0, bounds=[(0, 2)])
assert free.success and bounded.success
np.testing.assert_allclose([free.x[0], bounded.x[0]], [3, 2], atol=1e-4)
np.testing.assert_allclose([free.fun, bounded.fun], [0, 1], atol=1e-4)

# 提供解析梯度，讓正中央的梯度確實等於零。
def gradient(v):
    x = v[0]
    return np.array([4 * x * (x ** 2 - 1)])


a, b, c = [solve(valleys, x, jac=gradient) for x in (-2, 0, 2)]
assert b.fun > a.fun and b.fun > c.fun
solve(loss, -10, options={"maxiter": 1})
