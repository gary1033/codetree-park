"""PE38　八題固定題庫。兩版回應都在本機建立，不呼叫模型。"""
import json

book = ("3", "p1")
location = ("一樓", "p2")
unknown = ("無法判定", "UNKNOWN")
expected = [book, book, book, location, location, location, unknown, unknown]


def reply(pair):
    return json.dumps(dict(zip(("answer", "source"), pair, strict=True)), ensure_ascii=False)


v1 = [
    reply(book), reply(("3", "p2")), "{}", "broken",
    "[]", reply(unknown), reply(unknown), reply(("5 元", "p1"))
]
v2 = [
    reply(book), reply(book), reply(("", "p1")), reply(location),
    reply(("一樓", "p1")), reply(location), reply(book), reply(unknown)
]


def check(raw, truth):
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        return (False,) * 5
    if not isinstance(data, dict):
        return True, False, False, False, False
    a, s = data.get("answer"), data.get("source")
    shape = isinstance(a, str) and isinstance(s, str)
    answer, source = a == truth[0], s == truth[1]
    return True, shape, answer, source, shape and answer and source


def evaluate(version, responses):
    rows = []
    print(version, "題號 解析 格式 答案 來源 整題")
    for i, (text, truth) in enumerate(zip(responses, expected, strict=True), 1):
        flags = check(text, truth)
        rows.append(flags)
        print(i, *map(int, flags), text)
    print("各項通過數", [sum(col) for col in zip(*rows, strict=True)], "分母", len(rows))
    return {i for i, row in enumerate(rows, 1) if row[-1]}


before, after = evaluate("v1", v1), evaluate("v2", v2)
print("改善", sorted(after - before), "退步", sorted(before - after))
assert before == {1, 7} and after == {1, 2, 4, 6, 8}
