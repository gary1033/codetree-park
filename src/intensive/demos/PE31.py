"""PE31　先固定訓練與保留資料，再按群檢查混淆矩陣。"""
import numpy as np
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import confusion_matrix
from sklearn.model_selection import GridSearchCV, StratifiedKFold, train_test_split
from sklearn.pipeline import make_pipeline

rng = np.random.default_rng(2026)
x = rng.normal(size=(240, 3))
group = np.where(np.arange(len(x)) % 3 == 0, "B", "A")
# B 的未觀察偏移會影響真值。群別保留給評估，不加入訓練特徵。
y = (x[:, 0] + 0.5 * x[:, 1] + (group == "B") * 0.9 > 0.5).astype(int)
x[::9, 1] = np.nan
train, test = train_test_split(np.arange(len(y)), test_size=0.25, random_state=7,
                               stratify=y)
assert not set(train) & set(test)

pipeline = make_pipeline(SimpleImputer(strategy="median"), LogisticRegression())
cv = StratifiedKFold(n_splits=3, shuffle=True, random_state=10)
search = GridSearchCV(pipeline, {"logisticregression__alpha": [10, 1, 0.1]},
                      cv=cv, scoring="balanced_accuracy")
search.fit(x[train], y[train])
print("訓練集內的選擇", search.best_params_)

pred = search.predict(x[test])
truth = y[test]


def report(label, actual, guess):
    matrix = confusion_matrix(actual, guess, labels=[0, 1])
    tn, fp, fn, tp = matrix.ravel()
    recall = tp / (tp + fn) if tp + fn else "NA"
    print(label, "樣本", len(actual), "TP", tp, "FN", fn, "召回率", recall)
    print(matrix)
    return matrix


overall = report("整體", truth, pred)
parts = np.zeros((2, 2), dtype=int)
for name in ["A", "B"]:
    mask = group[test] == name
    parts += report(name, truth[mask], pred[mask])
np.testing.assert_array_equal(parts, overall)
report("邊界測試，沒有正例", [0, 0], [0, 1])
