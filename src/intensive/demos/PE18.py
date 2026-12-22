"""PE18　只處理內嵌的兩套 HTML 版型，將 CSV 內容輸出到畫面。"""
import csv
from io import StringIO

from bs4 import BeautifulSoup


def extract(html):
    soup = BeautifulSoup(html, "html.parser")
    cards = soup.select("article.product")
    if not cards:
        raise ValueError("沒有符合預期的商品卡片")
    result = []
    for card in cards:
        heading = card.select_one("h2")
        title = heading.get_text(strip=True) if heading else ""
        if not title:
            raise ValueError("商品缺少標題")
        node = card.select_one(".price")
        value = node.get_text(strip=True) if node else ""
        result.append((title, value, value == ""))
    return result


if __name__ == "__main__":
    html = """
    <article class="product"><h2>A</h2><span class="price">0</span></article>
    <article class="product"><h2>B</h2></article>
    <article class="product"><h2>C</h2><span class="price">5</span></article>
    """
    plain = extract(html)
    nested = extract(html.replace("<span", "<div><span").replace("</span>", "</span></div>"))
    assert plain == nested == [("A", "0", False), ("B", "", True), ("C", "5", False)]
    out = StringIO()
    writer = csv.writer(out)
    writer.writerow(["title", "price", "missing"])
    writer.writerows(plain)
    print(out.getvalue())
    for malformed in ["<div>無法辨識的版型</div>", '<article class="product"></article>']:
        try:
            extract(malformed)
        except ValueError as err:
            print(err)
        else:
            raise AssertionError("應回報版型不符或缺標題")
