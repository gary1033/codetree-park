"""PE46　建立可檢查的建置內容。沒有連線或啟動 Docker 的步驟。"""
import argparse
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

files = {
    "app.py": '''import json
from pathlib import Path

settings = Path(__file__).with_name("defaults.json")
config = json.loads(settings.read_text(encoding="utf-8"))
print(sum(s == config["failure"] for s in config["events"]))
''',
    "defaults.json": '{"failure": "FAIL", "events": ["FAIL", "PASS", "FAIL"]}\n',
    "Dockerfile": '''FROM python:3.13-slim
WORKDIR /app
COPY app.py defaults.json ./
CMD ["python", "-I", "app.py"]
''',
    ".dockerignore": "*\n!app.py\n!defaults.json\n!Dockerfile\n!.dockerignore\n",
}


def create(folder):
    folder.mkdir(exist_ok=False)
    for name, text in files.items():
        (folder / name).write_text(text, encoding="utf-8")
    assert {p.name for p in folder.iterdir()} == set(files)


parser = argparse.ArgumentParser()
parser.add_argument("--emit", action="store_true", help="另存獨立的建置範例")
args = parser.parse_args()
for i in range(2):
    with TemporaryDirectory() as tmp:
        parent = Path(tmp)
        package = parent / "clean"
        create(package)
        result = subprocess.run([sys.executable, "-I", str(package / "app.py")],
                                cwd=parent, check=True, text=True, capture_output=True)
        print("第", i+1, "輪，隔離 Python 結果", result.stdout.strip())
        assert result.stdout.strip() == "2"
if args.emit:
    create(Path("codetree-build"))
    print("已另存建置目錄，可先檢查 Dockerfile 和 .dockerignore。")
