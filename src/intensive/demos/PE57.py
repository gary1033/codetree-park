"""PE57　讓解析值、理論誤差與實際浮點結果同時可見。"""
import sympy as sp
import matplotlib.pyplot as plt

symbol = sp.Symbol("x")
expr = symbol**3 - 2*symbol
exact = float(sp.diff(expr, symbol).subs(symbol, 2))
print("導數", sp.diff(expr, symbol), "在 2 的值", exact)


def f(x):
    return x**3 - 2*x


steps = [1.0, 0.5, 0.25] + [10.0 ** (-j) for j in range(1, 21)]
answers, errors = [], []
for h in steps:
    a, b = 2.0 - h, 2.0 + h
    estimate = (f(b) - f(a)) / (2*h)
    answers.append(estimate)
    errors.append(abs(estimate - exact))
    print(f"h={h:.3g}  近似={estimate:.12g}  誤差={errors[-1]:.4g}  重合={a==b}")
assert exact == 10 and errors[:3] == [1, 0.25, 0.0625]
assert answers[-1] == 0

fig, (top, bottom) = plt.subplots(2, 1, figsize=(8, 6), layout="constrained")
top.semilogx(steps, answers, "o-", label="Approximation")
top.axhline(exact, linestyle="--", color="orange", label="Symbolic derivative")
top.set_ylabel("Slope")
top.legend()
nonzero = [(h, error) for h, error in zip(steps, errors) if error > 0]
bottom.loglog(*zip(*nonzero), "o-", label="Measured error")
bottom.loglog(steps, [h*h for h in steps], "--", label="Exact arithmetic: h squared")
bottom.set_xlabel("Step h")
bottom.set_ylabel("Absolute error")
bottom.legend()
for ax in (top, bottom):
    ax.invert_xaxis()
if plt.get_backend().lower() == "agg":
    fig.canvas.draw()
else:
    plt.show()
