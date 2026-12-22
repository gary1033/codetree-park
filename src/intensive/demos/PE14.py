"""PE14　同一交易同時維護庫存與借閱紀錄。"""
import sqlite3

db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE book(id TEXT PRIMARY KEY, qty INTEGER CHECK(qty >= 0))")
db.execute("CREATE TABLE loan(id TEXT PRIMARY KEY, book TEXT)")
db.execute("INSERT INTO book VALUES ('P', 2)")
db.commit()


def borrow(loan):
    with db:
        cur = db.execute("UPDATE book SET qty=qty-1 WHERE id=? AND qty>0", ("P",))
        if cur.rowcount != 1:
            raise ValueError("沒有可借庫存")
        db.execute("INSERT INTO loan VALUES (?, ?)", (loan, "P"))


def state():
    stock = db.execute("SELECT qty FROM book WHERE id='P'").fetchone()[0]
    count = db.execute("SELECT count(*) FROM loan").fetchone()[0]
    return stock, count


print("開始", state())
for loan, expected in [("A", (1, 1)), ("A", (1, 1)), ("B", (0, 2)), ("C", (0, 2))]:
    try:
        borrow(loan)
        status = "成功"
    except sqlite3.IntegrityError:
        status = "重複編號，回復交易"
    except ValueError as error:
        status = str(error)
    print(loan, status, state())
    assert state() == expected
db.close()
