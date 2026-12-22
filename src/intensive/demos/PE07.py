"""PE07　同時要求輸出有序和每個元素的數量不變。"""
from collections import Counter
from hypothesis import given, example, find, strategies as st

cases = st.lists(st.integers(-3, 3), max_size=18)


def implementation(xs):
    return sorted(xs)


@given(cases)
@example([])
@example([0, 0])
@example([-1, -3, -1])
def test_order_and_counts(xs):
    before = Counter(xs)
    result = implementation(xs)
    assert all(a <= b for a, b in zip(result, result[1:]))
    assert Counter(result) == before


def test_find_lost_duplicate():
    def broken(xs):
        return sorted(set(xs))

    counterexample = find(cases, lambda xs: Counter(broken(xs)) != Counter(xs))
    print("反例", counterexample, "錯誤輸出", broken(counterexample))
    assert len(set(counterexample)) < len(counterexample)
