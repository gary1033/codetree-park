"""PE50　欄位和值都必須符合輸出契約，只用合成測試資料。"""
import json

marker = "DEMO_PRIVATE"


def encode(row, seq, failed=False):
    status = row.get("status")
    if not isinstance(status, str) or status not in ("ok", "failed"):
        status = "invalid"
    event = {
        "time": f"2026-01-01T00:00:{seq:02d}Z",
        "event": "save",
        "trace": "demo-7",
        "status": "failed" if failed else status,
    }
    return json.dumps(event, sort_keys=True)


messages = [
    encode({"status": "ok", "unknown": marker}, 1),
    encode({"status": {"note": marker}}, 2),
]
try:
    raise ValueError(marker)
except ValueError:
    # 不把例外原文交給紀錄函式。
    messages.append(encode({}, 3, failed=True))

for line in messages:
    assert marker not in line
    assert set(json.loads(line)) == {"time", "event", "trace", "status"}
    print(line)
assert [json.loads(line)["status"] for line in messages] == ["ok", "invalid", "failed"]
