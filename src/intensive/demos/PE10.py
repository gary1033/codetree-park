"""PE10　記錄每個命令的結果，缺項、失敗和成功要有不同標示。"""
from pathlib import Path
import os
import subprocess
import sys
from tempfile import TemporaryDirectory


def run(name, *args):
    result = subprocess.run([sys.executable, "-m", *args], cwd=folder, env=env,
                            text=True, encoding="utf-8", errors="replace", capture_output=True)
    print(name, "結束碼", result.returncode)
    if result.returncode:
        print((result.stdout + result.stderr)[-520:])
    return result.returncode


def summary(records):
    return {name: ("缺失" if name not in records else "失敗" if records[name] else "成功")
            for name in ("install", "lint", "test", "docs")}


with TemporaryDirectory() as tmp:
    folder = Path(tmp)
    env = dict(os.environ, PYTHONUTF8="1", PIP_DISABLE_PIP_VERSION_CHECK="1",
               PYTHONPATH=str(folder / "installed"))
    lib = folder / "src"
    lib.mkdir()
    source = lib / "score.py"
    good = "def double(x):\n    return 2 * x\n"
    source.write_text(good, encoding="utf-8")
    (folder / "pyproject.toml").write_text('''[build-system]
requires = ["setuptools"]
build-backend = "setuptools.build_meta"
[project]
name = "codetree-sample-score"
version = "0.1.0"
[tool.setuptools]
py-modules = ["score"]
package-dir = {"" = "src"}
''', encoding="utf-8")
    test = folder / "test_demo.py"
    test.write_text("from score import double\n\ndef test_value():\n    assert double(3) == 6\n",
                    encoding="utf-8")
    docs = folder / "docs"
    docs.mkdir()
    (docs / "conf.py").write_text('project = "Score"\n', encoding="utf-8")
    (docs / "index.rst").write_text("Score\n=====\n\nDouble a number.\n", encoding="utf-8")

    checks = {
        "install": run("安裝", "pip", "install", "--no-deps", "--no-index",
                       "--no-build-isolation", "--target", "installed", "."),
        "lint": run("靜態檢查", "ruff", "check", "src"),
        "test": run("測試", "pytest", "-q", "test_demo.py"),
        "docs": run("文件", "sphinx", "-W", "-b", "html", "docs", "html"),
    }
    print(summary(checks))
    assert all(value == "成功" for value in summary(checks).values())

    source.write_text("import os\n" + good, encoding="utf-8")
    assert run("未使用的 import", "ruff", "check", "src") == 1
    source.write_text(good, encoding="utf-8")
    test.write_text(test.read_text(encoding="utf-8").replace("== 6", "== 99"), encoding="utf-8")
    assert run("錯誤的預期", "pytest", "-q", "test_demo.py") == 1
    checks.pop("docs")
    print(summary(checks))
    assert summary(checks)["docs"] == "缺失"
