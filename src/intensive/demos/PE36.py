"""PE36　字元 TF-IDF 和手製主題向量的對照。"""
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

texts = ["呼叫函式", "函式參數", "單元測試", "測試斷言", "函式與測試"]
topics = np.array([[1, 0], [1, 0], [0, 1], [0, 1], [1, 1]])
vectorizer = TfidfVectorizer(analyzer="char", ngram_range=(1, 2))
matrix = vectorizer.fit_transform(texts)


def top(scores):
    # 分數為零時不拿無關文件湊滿三篇。平手以文件序號排。
    indices = [i for i, score in enumerate(scores) if score > 0]
    return sorted(indices, key=lambda i: (-scores[i], i))[:3]


def report(name, hits, truth):
    recall = len(set(hits) & truth) / len(truth) if truth else "NA"
    print(name, [texts[i] for i in hits], "召回率", recall)


queries = [
    ("呼叫函式", [1, 0], {0, 1, 4}),
    ("檢驗品質", [0, 1], {2, 3, 4}),
    ("星球", [0, 0], set()),
]
for query, handmade, gold in queries:
    q = vectorizer.transform([query])
    char_hits = top(cosine_similarity(q, matrix)[0]) if q.nnz else []
    topic_hits = top(cosine_similarity([handmade], topics)[0]) if any(handmade) else []
    print("查詢", query)
    report("字元", char_hits, gold)
    report("主題", topic_hits, gold)
    if query == "檢驗品質":
        assert not char_hits and set(topic_hits) == gold
