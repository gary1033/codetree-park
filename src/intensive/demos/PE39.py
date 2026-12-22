"""PE39　分開儲存實驗設定、指標、逐筆預測與狀態。"""
import json
from pathlib import Path
import platform
from tempfile import TemporaryDirectory
import sklearn
from sklearn.datasets import load_iris
from sklearn.metrics import f1_score
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier

x, y = load_iris(return_X_y=True)
base = dict(dataset="iris", metric="macro F1", seed=4, depth=3)


def run(folder, plan):
    folder.mkdir()
    record = dict(plan=plan, python=platform.python_version(), sklearn=sklearn.__version__)
    stage = 'split'
    try:
        train, val = train_test_split(range(len(y)), test_size=0.25, stratify=y,
                                      random_state=plan["seed"])
        stage = 'train'
        model = DecisionTreeClassifier(random_state=plan["seed"], max_depth=plan["depth"])
        model.fit(x[train], y[train])
        stage = 'evaluate'
        guess = model.predict(x[val])
        record.update(train=train, validation=val, predictions=guess.tolist(), status="ok",
                      f1=float(f1_score(y[val], guess, average="macro")))
    except ValueError as error:
        record.update(status="failed", stage=stage, reason=type(error).__name__)
        raise
    finally:
        (folder / "run.json").write_text(json.dumps(record, indent=2), encoding="utf-8")
    print(folder.name, record["status"], "F1", round(record["f1"], 5))
    return record


with TemporaryDirectory() as tmp:
    root = Path(tmp)
    a = run(root / "baseline", base)
    b = run(root / "candidate", dict(base, depth=6))
    print("設定差異", [k for k in base if a["plan"][k] != b["plan"][k]])
    assert a["validation"] == b["validation"]
    saved = json.loads((root / "baseline" / "run.json").read_text(encoding="utf-8"))
    c = run(root / "repeat", saved["plan"])
    for key in ["train", "validation", "predictions"]:
        assert saved[key] == c[key]
    assert abs(c["f1"] - saved["f1"]) <= 1e-6
    d = run(root / "other-split", dict(base, seed=8))
    if sorted(d["validation"]) != sorted(a["validation"]):
        print("切分改變，需重新檢查")
    else:
        raise AssertionError("反例沒有讓切分改變")

    try:
        run(root / "invalid", dict(base, depth=0))
    except ValueError:
        failed = json.loads((root / "invalid" / "run.json").read_text(encoding="utf-8"))
        assert failed["status"] == "failed" and failed["stage"] == "train"
        assert "f1" not in failed
        print("已保留失敗原因", failed["stage"], failed["reason"])
    else:
        raise AssertionError("應拒絕深度為零的模型")
