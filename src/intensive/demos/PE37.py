"""PE37　只摘錄已核對的原句，沒有模型或外部請求。"""
notes = {
    "p1": ("借書", "冊數", "一般館藏每次最多三本"),
    "p2": ("借書", "天數", "一般館藏借期七天"),
    "p3": ("還書", "地點", "一樓櫃台"),
}


def lookup(index, topic, field):
    candidates = [pid for pid, (kind, attr, _) in index.items() if kind == topic]
    hits = [pid for pid in candidates if index[pid][1] == field]
    texts = {index[pid][2] for pid in hits}
    if not hits:
        return candidates, "無法判定", []
    if len(texts) != 1:
        return candidates, "規則衝突", hits
    return candidates, index[hits[0]][2], hits


for topic, field in [("借書", "冊數"), ("借書", "天數"), ("影印", "費用")]:
    print(topic, field, lookup(notes, topic, field))
without = {key: item for key, item in notes.items() if key != "p1"}
print("移除後", lookup(without, "借書", "冊數"))
assert lookup(without, "借書", "冊數")[1] == "無法判定"
assert lookup(without, "借書", "天數") == (["p2"], "一般館藏借期七天", ["p2"])
conflicting = {**notes, "p4": ("借書", "冊數", "一般館藏每次最多四本")}
print("新增衝突", lookup(conflicting, "借書", "冊數"))
assert lookup(conflicting, "借書", "冊數")[1] == "規則衝突"
