"""P09　自動建立可閱讀的 pyproject.toml 和兩個套件檔案。"""
from pathlib import Path

root = Path("reportkit-demo")
root.mkdir(exist_ok=False)  # 不覆蓋之前的作品。
package = root / "src" / "reportkit"
package.mkdir(parents=True)
(root / "pyproject.toml").write_text('''[build-system]
requires = ["setuptools>=68"]
build-backend = "setuptools.build_meta"

[project]
name = "codetree-reportkit-demo"
version = "0.1.0"
requires-python = ">=3.11"

[tool.setuptools.packages.find]
where = ["src"]
''', encoding="utf-8")

(package / "__init__.py").write_text('''def add(values):
    return sum(values)
''', encoding="utf-8")

(package / "__main__.py").write_text('''import argparse
import sys
import reportkit

parser = argparse.ArgumentParser(description="合計輸入的整數")
parser.add_argument("values", type=int, nargs="+")
args = parser.parse_args()
print("執行環境", sys.executable)
print("套件來源", reportkit.__file__)
print(reportkit.add(args.values))
''', encoding="utf-8")
for path in sorted(root.rglob("*.py")):
    print(path)
print("下一步，建立虛擬環境並從上層目錄安裝這份套件。")
