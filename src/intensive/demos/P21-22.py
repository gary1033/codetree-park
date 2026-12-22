"""P21–22　先跑 python P21-22.py，比較驗證分數，再加 --test 做最終評估。"""
import argparse

import numpy as np
import sklearn
from sklearn.datasets import load_iris
from sklearn.dummy import DummyClassifier
from sklearn.metrics import confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler


def split_ids(y):
    # 切索引以保留原始 ID，每次都用正在切分的那一份標籤分層。
    train, rest = train_test_split(
        np.arange(len(y)), test_size=0.4, stratify=y, random_state=42
    )
    valid, test = train_test_split(
        rest, test_size=0.5, stratify=y[rest], random_state=42
    )
    assert np.array_equal(np.sort(np.concatenate([train, valid, test])), np.arange(len(y)))
    for ids, per_class in zip((train, valid, test), (30, 10, 10), strict=True):
        assert list(np.bincount(y[ids])) == [per_class] * 3
    return train, valid, test


def choose(x, y, train, valid):
    baseline = DummyClassifier(strategy="most_frequent").fit(x[train], y[train])
    print("基準驗證準確率", baseline.score(x[valid], y[valid]))
    models, scores = {}, {}
    for k in (3, 5):
        # 只使用訓練索引。驗證資料沿用訓練時的平均與尺度。
        model = make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=k))
        model.fit(x[train], y[train])
        scores[k] = model.score(x[valid], y[valid])
        models[k] = model
        assert np.allclose(model[0].mean_, x[train].mean(axis=0))
        print(f"k={k} 的驗證準確率 {scores[k]:.4f}")
    # 先比準確率，再偏好較小的 k。決策過程無法取用測試索引。
    winner = max(scores, key=lambda k: (scores[k], -k))
    print("選定 k", winner)
    return models[winner]


def evaluate(model, x, y, test):
    truth = y[test]
    predicted = model.predict(x[test])
    matrix = np.zeros((3, 3), dtype=int)
    print("ID 真值 預測")
    for i, actual, guess in zip(test, truth, predicted, strict=True):
        matrix[actual, guess] += 1
        print(i, actual, guess)
    reference = confusion_matrix(truth, predicted, labels=[0, 1, 2])
    assert np.array_equal(matrix, reference)
    assert matrix.sum() == len(test) == 30
    assert matrix.trace() == (truth == predicted).sum()
    print("列為真值，欄為預測")
    print(matrix)
    print("測試準確率", matrix.trace() / len(test))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--test", action="store_true", help="方案凍結後才檢視測試集")
    args = parser.parse_args()
    print("scikit-learn", sklearn.__version__, "NumPy", np.__version__)
    x, y = load_iris(return_X_y=True)
    train, valid, test = split_ids(y)
    print("訓練、驗證與測試筆數", len(train), len(valid), len(test))
    chosen = choose(x, y, train, valid)
    if args.test:
        evaluate(chosen, x, y, test)
