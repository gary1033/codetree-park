"""Verify the downloadable Python kit including the actual unzipped learner CLI."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
import ast
import json
import subprocess
import sys
import zipfile

from intensive_check import ROOT, guides, lessons


def test_one(pair):
    folder, key = pair
    for answer in (False, True):
        cmd = [sys.executable, "-X", "utf8", "-B", "check.py", key]
        if answer:
            cmd.append("--answer")
        p = subprocess.run(cmd, cwd=folder, capture_output=True, encoding="utf-8", timeout=45)
        assert p.returncode == (0 if answer else 1), (key, p.stdout[:400], p.stderr[:300])
        assert "第 3 組" in p.stdout and "本次有" in p.stdout and not p.stderr, key
        assert ("3 / 3" in p.stdout) == answer and "超過 8 秒" not in p.stdout, key
    return key


def verify():
    archive = ROOT / "docs/practice/CodeTree-python-projects.zip"
    chapters = guides(lessons("python"))
    with zipfile.ZipFile(archive) as pack, TemporaryDirectory(prefix="Python 學習 ") as tmp:
        assert len(set(pack.namelist())) == len(pack.namelist())
        folders = set()
        for name in pack.namelist():
            assert not Path(name).is_absolute() and ".." not in Path(name).parts
            folders.add(str(Path(name).parent))
            if name.endswith(".py"):
                ast.parse(pack.read(name).decode("utf-8"), filename=name, feature_version=(3,11))
        assert folders == {".","exercises","answers"}
        assert pack.testzip() is None
        pack.extractall(tmp)
        root = Path(tmp)
        for filename in ("events.tsv", "dirty.tsv"):
            assert (root/filename).read_bytes() == (ROOT/"practice"/"data"/filename).read_bytes()
        assert (root/"check.py").read_text("utf-8") == (ROOT/"src/intensive/check_exercise.py").read_text("utf-8-sig")
        instructions = (root/"README.md").read_text("utf-8")
        cases = json.loads((root/"cases.json").read_text("utf-8"))
        assert chapters.keys() == cases.keys() and len(cases) == 84
        assert len(list(root.glob("*.py"))) == 1 + len({v["demo"]["name"] for v in chapters.values()})
        assert instructions.count(chr(96)*3) % 2 == 0
        for k, g in chapters.items():
            f, d = g["fix"], g["demo"]
            assert (root/d["name"]).read_text("utf-8") == d["code"]
            assert (root/"exercises"/f"{k}.py").read_text("utf-8") == f["editor"]["code"]
            assert (root/"answers"/f"{k}.py").read_text("utf-8") == f["solution"]
            assert d["commands"] in instructions and d["check"] in instructions, k
            assert all(text in instructions for text in d["variation"]), k
            assert all(title in instructions and why in instructions for _,_,title,why in d["sections"]), k
            assert f["task"] in instructions and g["goal"] in instructions, k
            assert cases[k] == [[x,y] for x,(y,) in zip(f["inputs"], f["cases"], strict=True)]
        print("OK ZIP content,", len(chapters), "project guides,",
              len(list(root.glob("*.py")))-1, "shared and standalone programs", flush=True)
        if "--run" in sys.argv:
            with ThreadPoolExecutor(max_workers=3) as pool:
                checks = list(pool.map(test_one, [(root,k) for k in chapters]))
            print("OK CLI in unzipped directory,", len(checks), "starters and answers,",
                  6*len(checks), "cases", flush=True)


if __name__ == "__main__":
    verify()
