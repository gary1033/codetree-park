"""PE34　用同時保留位置的切分器找出資訊在哪一步消失。"""
def tokenize(text, vocab):
    pos = 0
    while pos < len(text):
        choices = [word for word in vocab if word and text.startswith(word, pos)]
        match = max(choices, key=len, default="")
        end = pos + (len(match) or 1)
        yield match or "?", pos, end
        pos = end


base = ["AI", "讀", "資料", "資"]
sentences = ["AI讀資料快", "AI讀資料慢"]
for extra, limit in [([], 4), (["快", "慢"], 4), (["快", "慢"], 3)]:
    kept = []
    print("新增詞", extra, "上限", limit)
    for sentence in sentences:
        tokens = list(tokenize(sentence, base + extra))
        visible = tokens[:limit]
        stop = tokens[limit][1] if limit < len(tokens) else len(sentence)
        kept.append([word for word, start, end in visible])
        print(sentence, "長度", len(sentence), "完整切分", tokens)
        print("保留", kept[-1], "截斷範圍", (stop, len(sentence)))
    print("還能分辨嗎", kept[0] != kept[1])
    assert (kept[0] != kept[1]) == (bool(extra) and limit == 4)
assert not list(tokenize("", base))
assert len(list(tokenize("不認得", base))) == 3
