"""先預測，再執行。加上 --check 可檢查自己的 snapshot。"""
import sys


def snapshot(rows: list[list[int]]) -> list[list[int]]:
    """建立獨立的快照，每列都要能分開修改。"""
    # TODO 這是刻意保留的淺層複製，請修正這一行。
    return rows.copy()


def demo() -> None:
    a = [[1], [2]]
    b = a
    b[0].append(9)
    print("b = a             ->", a)
    a = [[1], [2]]
    b = a.copy()
    b[0].append(9)
    print("b = a.copy()      ->", a)
    a = [[1], [2]]
    b = snapshot(a)
    b[0].append(9)
    print("b = snapshot(a)   ->", a)


def check() -> None:
    cases = [[], [[]], [[1], [2]], [[7], [7]], [[1, 2], [], [4]]]
    for case in cases:
        rows = [list(row) for row in case]
        got = snapshot(rows)
        if got != case or got is rows or rows != case:
            raise AssertionError(f"快照內容或身分不正確，輸入為 {case!r}")
        for i, row in enumerate(got):
            row.append(9)
            if rows != case:
                raise AssertionError(f"第 {i} 列仍與原資料共用，輸入為 {case!r}")
            if any(got[j] != case[j] for j in range(i + 1, len(got))):
                raise AssertionError("不同列互相影響")
        got.append([])
        if rows != case:
            raise AssertionError("外層串列仍與原資料共用")
    print("PASS: 5 cases")


if __name__ == "__main__":
    check() if "--check" in sys.argv else demo()
