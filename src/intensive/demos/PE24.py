"""PE24　用暫存資料庫重現「提交後，確認訊息前中斷」的情境。"""
import sqlite3
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory


def deliver(db, key, value):
    # 領到事件後把查重、記錄和加款包成同一筆交易。
    with db:
        db.execute("BEGIN IMMEDIATE")
        row = db.execute("SELECT amount FROM events WHERE id=?", (key,)).fetchone()
        if row:
            if row[0] != value:
                raise ValueError(f"衝突 {key}，原值 {row[0]}，收到 {value}")
            return "重送"
        db.execute("INSERT INTO events VALUES (?, ?)", (key, value))
        db.execute("UPDATE total SET amount = amount + ?", (value,))
        return "入帳"


def snapshot(db):
    count, subtotal = db.execute("SELECT count(*), sum(amount) FROM events").fetchone()
    amount = db.execute("SELECT amount FROM total").fetchone()[0]
    assert amount == subtotal
    return count, amount


events = [("A", 3), ("B", 7), ("C", 11)]
with TemporaryDirectory() as folder:
    path = Path(folder) / "demo.db"
    confirmed = 0
    with closing(sqlite3.connect(path)) as db:
        db.execute("CREATE TABLE events(id TEXT PRIMARY KEY, amount INTEGER)")
        db.execute("CREATE TABLE total(amount INTEGER)")
        db.execute("INSERT INTO total VALUES (0)")
        db.commit()
        try:
            print("第一次收到 A", deliver(db, *events[0]))
            raise ConnectionError("已提交，還未確認")
        except ConnectionError as error:
            print(error, "最後確認的位置", confirmed)
        assert snapshot(db) == (1, 3)

    # 中斷後使用新連線，從上次確認的位置繼續，然後再重播整批。
    with closing(sqlite3.connect(path)) as db:
        for start in [confirmed, 0]:
            for i in range(start, len(events)):
                print(events[i][0], deliver(db, *events[i]))
                confirmed = i + 1
            print("事件數和總額", snapshot(db))
            assert snapshot(db) == (3, 21)
        try:
            deliver(db, "A", 30)
        except ValueError as error:
            print(error)
        else:
            raise AssertionError("應該抓到同一編號的金額衝突")
        assert snapshot(db) == (3, 21)
