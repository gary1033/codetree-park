"""P05　將解析與錯誤顯示分開，才不會把無效值當成零。"""
def parse_ms(text):
    if not 1 <= len(text) <= 6:
        raise ValueError("毫秒欄位長度須為一至六碼")
    if not text.isascii() or not text.isdecimal():
        raise ValueError("只接受 ASCII 數字")
    return int(text)


for raw, value in [("0", 0), ("000012", 12), ("999999", 999999)]:
    print(repr(raw), parse_ms(raw))
    assert parse_ms(raw) == value

for raw in ("-0", " 12", "12ms", "1000000", "１２", ""):
    try:
        parse_ms(raw)
    except ValueError as error:
        print(repr(raw), "拒絕原因", error)
    else:
        raise AssertionError(f"漏掉不合法的輸入 {raw!r}")
