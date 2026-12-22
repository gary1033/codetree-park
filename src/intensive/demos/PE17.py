"""PE17　用記憶體中的 Excel 工作簿測試跨表去重和前置零，不修改本機檔案。"""
from io import BytesIO
from openpyxl import Workbook, load_workbook


def roundtrip(book):
    # 真正經過 XLSX 編碼與解碼，避免只檢查存檔前的 Python 值。
    stream = BytesIO()
    book.save(stream)
    stream.seek(0)
    return load_workbook(stream)


def source():
    book = Workbook()
    first = book.active
    first.title = "一月"
    second = book.create_sheet("二月")
    for sheet in book:
        sheet.append(["單號", "員工", "金額"])
    first.append(["t1", "007", 30])
    second.append(["t2", "7", 20])
    second.append(["t1", "007", 30])
    second.append(["t3", "007", None])
    second.append(["t4", "001", 0])
    return roundtrip(book)


if __name__ == "__main__":
    report = Workbook()
    summary = report.active
    summary.title = "合計"
    summary.append(["員工", "金額"])
    log = report.create_sheet("明細")
    log.append(["來源", "列號", "單號", "員工", "金額", "處理"])
    totals, seen = {}, set()
    for sheet in source():
        for n, (ticket, employee, amount) in enumerate(sheet.iter_rows(min_row=2, values_only=True), 2):
            if not isinstance(employee, str):
                status = "員工編號型別需確認"
            elif amount is None:
                status = "缺值"
            elif ticket in seen:
                status = "重複"
            else:
                seen.add(ticket)
                totals[employee] = totals.get(employee, 0) + amount
                status = "採用"
            log.append([sheet.title, n, ticket, employee, amount, status])
    for row in sorted(totals.items()):
        summary.append(row)
    output = roundtrip(report)
    actual = dict(output["合計"].iter_rows(min_row=2, values_only=True))
    print(actual)
    assert actual == {"001": 0, "007": 30, "7": 20}
    assert output["合計"]["A2"].data_type == "s"
    for row in output["明細"].iter_rows(min_row=2, values_only=True):
        print(*row)
    assert output["明細"].max_row == 6
