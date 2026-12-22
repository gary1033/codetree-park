"""PE21　用 DuckDB 對照逐筆累計與每日店別排名。"""
import duckdb
import pandas as pd

data = [
    ("A", 1, 1, 60), ("B", 1, 2, 100), ("A", 1, 3, 60),
    ("B", 2, 4, 20), ("A", 2, 5, 20), ("A", 3, 6, 5)
]
sales = pd.DataFrame(data, columns=["shop", "day", "id", "amount"])
query = """
    SELECT id, SUM(amount) OVER (
        PARTITION BY shop ORDER BY day, id
        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS subtotal
    FROM sales ORDER BY id
"""
with duckdb.connect() as db:
    db.register("sales", sales)
    result = db.execute(query).fetchall()
    ordered = sales.sort_values(["shop", "day", "id"])
    totals = ordered.groupby("shop")["amount"].cumsum()
    expected = sorted(zip(ordered["id"], totals, strict=True))
    print("交易編號、該店累計", result)
    assert result == expected and len(result) == 6
    db.register("sales", sales.iloc[::-1])
    assert db.execute(query).fetchall() == result

    daily = db.execute("""
        WITH amount_by_day AS (
            SELECT shop, day, SUM(amount) AS revenue
            FROM sales GROUP BY shop, day
        )
        SELECT day, shop, revenue,
               RANK() OVER (PARTITION BY day ORDER BY revenue DESC) AS place
        FROM amount_by_day ORDER BY day, place, shop
    """).fetchall()
    print("日期、店別、當日收入、名次", daily)
    assert daily == [(1, "A", 120, 1), (1, "B", 100, 2), (2, "A", 20, 1),
                     (2, "B", 20, 1), (3, "A", 5, 1)]
