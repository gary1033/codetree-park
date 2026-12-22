"""PE26　比較最小平方解、秩和實際殘差。"""
import numpy as np

x = np.array([0, 1, 2], dtype=float)
A = np.column_stack([np.ones_like(x), x])


def fit(matrix, y):
    coef, rss, rank, singular = np.linalg.lstsq(matrix, y, rcond=None)
    prediction = matrix @ coef
    residual = y - prediction
    error = residual @ residual
    print("係數", coef.round(5), "矩陣秩", rank, "欄數", matrix.shape[1])
    print("奇異值", singular.round(5), "回傳的平方和陣列", rss.round(5))
    print("預測", prediction.round(5), "重算的平方和", round(float(error), 5))
    if rss.size:
        np.testing.assert_allclose(rss[0], error, atol=1e-10)
    return coef, rank, error


clean, _, loss = fit(A, np.array([1, 3, 5]))
np.testing.assert_allclose(clean, [1, 2])
assert np.isclose(loss, 0)

noisy = np.array([1, 6, 5])
coef, _, loss = fit(A, noisy)
np.testing.assert_allclose(coef, [2, 2])
assert np.isclose(loss, 6)

B = np.column_stack([A, x])
other, rank, loss = fit(B, noisy)
assert rank == 2 and np.isclose(loss, 6)
# 一個斜率加一，另一個減一，預測不會變。
np.testing.assert_allclose(B @ (other + [0, 1, -1]), A @ coef)
