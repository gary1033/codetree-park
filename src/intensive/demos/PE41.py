"""PE41　本機使用 python -m streamlit run PE41.py 執行。"""
from datetime import date

import pandas as pd
import streamlit as st

records = pd.DataFrame([
    (date(2026, 1, 1), "語法", 2),
    (date(2026, 1, 1), "演算法", 4),
    (date(2026, 1, 2), "語法", 1),
    (date(2026, 1, 3), "資料", 0),
], columns=["日期", "主題", "時數"])


def select(data, start, end, topic):
    mask = data["日期"].between(start, end)
    if topic != "全部":
        mask &= data["主題"] == topic
    return data.loc[mask].copy()


st.title("一週的學習時間")
topic = st.selectbox("主題", ["全部", "語法", "演算法", "資料"])
bounds = st.date_input("日期範圍", (date(2026, 1, 1), date(2026, 1, 3)))
if len(bounds) != 2:
    st.info("請選擇結束日期。")
    st.stop()

visible = select(records, *bounds, topic)
daily = visible.groupby("日期", as_index=False, sort=True)["時數"].sum()
assert daily["時數"].sum() == visible["時數"].sum()
st.metric("總時數", f"{visible['時數'].sum()} 小時")
st.caption(f"共 {len(visible)} 筆紀錄")
if visible.empty:
    st.info("沒有符合的紀錄，請改選日期或主題。")
else:
    st.bar_chart(daily, x="日期", y="時數", y_label="小時")
    st.subheader("每日小計")
    st.dataframe(daily, hide_index=True)
    st.subheader("明細")
    st.dataframe(visible, hide_index=True)
