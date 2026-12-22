"""PE56　nbconvert 每輪執行新讀入的原始筆記，不沿用上一次的核心。"""
from pathlib import Path
from tempfile import TemporaryDirectory
import nbformat
from nbconvert.preprocessors import ExecutePreprocessor


def execute(folder, name):
    doc = nbformat.read(folder / "study.ipynb", as_version=4)
    executor = ExecutePreprocessor(timeout=45, kernel_name="python3")
    executor.preprocess(doc, {"metadata": {"path": str(folder)}})
    output = folder / f"{name}.ipynb"
    nbformat.write(doc, output)
    rerun = nbformat.read(output, as_version=4)
    lines = rerun.cells[-1].outputs[0].text.strip().splitlines()
    print(name, *lines, sep="\n")
    return lines


def main():
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        (root / "analysis.py").write_text(
            "def analyze(rows):\n    return [x*2 for x in rows]\n", encoding="utf-8")
        template = nbformat.v4.new_notebook(cells=[
            nbformat.v4.new_markdown_cell("## 讀取資料，將數字加倍"),
            nbformat.v4.new_code_cell(
                'from pathlib import Path\nfrom analysis import analyze\n'
                'file = Path("data.txt")\n'
                'if not file.is_file():\n    raise FileNotFoundError("請建立含整數的 data.txt")\n'
                'rows = list(map(int, file.read_text(encoding="utf-8").split()))'),
            nbformat.v4.new_code_cell(
                'result = analyze(rows)\nprint(result)\nfor n in result:\n    print("#" * n)'),
        ])
        source = root / "study.ipynb"
        nbformat.write(template, source)
        original = source.read_bytes()
        data = root / "data.txt"
        data.write_text("2 3", encoding="utf-8")
        first = execute(root, "run-a")
        second = execute(root, "run-b")
        assert first == second == ["[4, 6]", "####", "######"]
        data.write_text("2 5", encoding="utf-8")
        changed = execute(root, "run-c")
        assert changed == ["[4, 10]", "####", "##########"]
        assert source.read_bytes() == original
        print("原始筆記未被改動")


if __name__ == "__main__":
    main()
