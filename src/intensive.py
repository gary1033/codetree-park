"""Read Python lesson notes, checked ranges, worked cases and repair exercises.

Each block covers the unmodified prediction listing. A line with two alternatives
holds the reference implementation first and the student's starting line second.
The expected outputs are written independently and verified in checks/intensive_check.py.
"""
import ast
from pathlib import Path
from urllib.parse import urlsplit

HERE = Path(__file__).resolve().parent / "intensive"


def fields(line, count):
    values = line.split("|")
    assert len(values) == count and all(v.strip() == v and v for v in values), line
    assert all(v.count(chr(96)) % 2 == 0 for v in values), line
    return values


def examples(key, body):
    initial, fixed = [], []
    for line in body.splitlines():
        right, sep, wrong = line.partition("  ## ")
        indent = line[:len(line) - len(line.lstrip())]
        fixed.append(right)
        initial.append(indent + wrong if sep else line)
    items = ["\n".join(lines) + "\n" for lines in (initial, fixed)]
    assert items[0] != items[1], key
    for code in items:
        tree = ast.parse(code, filename=key+"-fix.py", feature_version=(3, 11))
        assert any(isinstance(n, ast.Call) and isinstance(n.func, ast.Name)
                   and n.func.id == "input" for n in ast.walk(tree)), key
    return items


def parse(block, lessons, sources):
    info, source = block.strip().split("\n---\n")
    header, *lines = info.splitlines()
    key, aim = fields(header, 2)
    data = dict(goal=aim, reference=sources[key], concepts=[], chunks=[])
    lesson = lessons[key]
    listing = lesson["source"].splitlines()
    start = 1
    for line in lines:
        tag, body = line.split(" ", 1)
        if tag == "*":
            title, detail = fields(body, 2)
            data["concepts"].append([title, detail])
        elif tag == "-":
            number, why = fields(body, 2)
            end = int(number)
            while start <= len(listing) and not listing[start-1].strip():
                start += 1
            assert start <= end <= len(listing) and listing[end-1].strip(), (key,start,end)
            data["chunks"].append([start, end, why])
            start = end+1
        elif tag == "=":
            data["reasoning"] = fields(body, 3)
        elif tag == "!":
            data["mistake"] = fields(body, 2)
        elif tag == "+":
            data["project"] = fields(body, 2)
        elif tag == "?":
            title, task = fields(body, 2)
        elif tag == ">":
            tip, why_fixed = fields(body, 2)
        elif tag == "%":
            tests = fields(body, 6)
        else:
            raise ValueError((key, tag, body))
    assert set(data) == {"goal","reference","concepts","chunks","mistake","project","reasoning"}, key
    assert len(data["concepts"])>=3 and len(data["chunks"])>=3 and start==len(listing)+1, key
    assert len(set(tests[::2])) == 3 and len(set(tests[1::2])) > 1, key
    starter, solution = examples(key, source)
    data["fix"] = dict(repair=True, title=title, task=task, hint=tip, why=why_fixed, solution=solution,
                       editor=dict(code=starter, format="依題意輸入一行"),
                       knob="除錯測資", inputs=tests[::2], cases=[[x] for x in tests[1::2]])
    return key, data


def workshops(guides):
    """Each line closes one annotated span in the distributed project file."""
    seen = set()
    for block in (HERE/"workshops.txt").read_text(encoding="utf-8-sig").split("@@ ")[1:]:
        key, *steps, variation = block.strip().splitlines()
        assert key not in seen, key
        seen.add(key)
        demo = guides[key]["demo"]
        listing = demo["code"].splitlines()
        start = 1
        sections = []
        for line in steps:
            number, title, why = fields(line, 3)
            end = int(number)
            while start <= len(listing) and not listing[start-1].strip():
                start += 1
            assert start <= end <= len(listing) and listing[end-1].strip(), (key, start, end)
            assert len(why) >= 32, (key, why)
            sections.append([start, end, title, why])
            start = end+1
        marker, question, answer = fields(variation, 3)
        assert len(sections)>=3 and start == len(listing)+1 and marker=="+", key
        demo.update(sections=sections, variation=[question,answer])
    return seen


def guides(lessons):
    sources = {}
    for line in (HERE/"sources.psv").read_text(encoding="utf-8-sig").splitlines():
        if line:
            key, label, url = fields(line, 3)
            assert key not in sources and urlsplit(url).scheme == "https", key
            sources[key] = [label, url]
    result = {}
    for path in sorted(HERE.glob("[0-9][0-9]-*.txt")):
        for block in path.read_text(encoding="utf-8-sig").split("@@ ")[1:]:
            key, guide = parse(block, lessons, sources)
            assert key not in result, key
            result[key] = guide
    assert result.keys() == sources.keys(), result.keys() ^ sources.keys()
    for line in (HERE/"demos.psv").read_text(encoding="utf-8-sig").splitlines():
        web = line.endswith("|web")
        keys, name, title, prep, commands, check = fields(line.removesuffix("|web"), 6)
        assert Path(name).name == name and name.endswith(".py")
        code = (HERE/"demos"/name).read_text(encoding="utf-8-sig")
        ast.parse(code, feature_version=(3, 11))
        for key in keys.split(","):
            assert "demo" not in result[key], key
            result[key]["demo"] = dict(name=name, code=code, title=title, prep=prep, web=web,
                                       commands=commands.replace("\\n","\n"), check=check)
    files = {p.name for p in (HERE / "demos").glob("*.py")}
    assert result.keys() == lessons.keys(), result.keys() ^ lessons.keys()
    assert files == {g["demo"]["name"] for g in result.values()}
    annotated = workshops(result)
    assert annotated == result.keys(), annotated ^ result.keys()
    return result


def load_walks(lessons):
    """Validate line references and sample identity without running examples at build time."""
    import json
    from classroom import digest
    data = json.loads((HERE/"walks.json").read_text("utf-8"))
    assert data.keys()==lessons.keys()
    result = {}
    for key, (signature, *cases) in data.items():
        lines = lessons[key]["source"].splitlines()
        assert signature==digest(lessons[key]) and len(cases)==3, key
        for rows in cases:
            assert rows[0][0] > 0 and rows[0][2]==0 and rows[-1][:3]==[0,"主程式",3], key
            assert {s[2] for s in rows} == {0,1,2,3}, key
            printed = 0
            for index, (n, scope, count, variables, skip) in enumerate(rows):
                if index+1 < len(rows):
                    assert 1<=n<=len(lines) and lines[n-1].strip(), (key, n)
                assert scope and count>=printed and skip>=0, key
                assert all(k and isinstance(v,str) for k,v in variables.items()), key
                printed = count
        result[key] = cases
    return result


def project_guide(demo, obsidian=True):
    lines = ["### 作品逐段拆解", "", f"行號依原始的 `{demo['name']}` 計算，包含空白行。", ""]
    for a, b, title, body in demo["sections"]:
        span = str(a) if a == b else f"{a}–{b}"
        lines.extend([f"#### 第 {span} 行　{title}", "", body, ""])
    prompt, answer = demo["variation"]
    lines.extend(["### 換個條件試試", "", prompt, ""])
    if obsidian:
        lines.extend(["> [!tip]- 對照推理", "> " + answer, ""])
    else:
        lines.extend(["<details><summary>對照推理</summary>", "", answer, "", "</details>", ""])
    return lines


def workbook(data, key, route):
    """The same lesson is readable in the generated Obsidian workbook offline."""
    from notes import web
    from site_config import site_path
    lesson = data.get("lessons", {}).get(key, {})
    if not lesson.get("guide"):
        return ""
    guide = lesson["guide"]
    exercise = guide["fix"]
    source_title, source = guide["reference"]
    lines = ["## 觀念精讀", "", guide["goal"], ""]
    for i, (title, text) in enumerate(guide["concepts"], 1):
        lines.extend([f"### {i}　{title}", "", text, ""])
    title, explanation = guide["mistake"]
    lines.extend(["> [!warning] " + title, "> " + explanation, "",
                  f"本課依據　[{source_title}]({source})", "",
                  "## 逐段讀碼", "", web(data,"逐步查看變數和輸出",route+"/replay"), "", lesson["name"], "", lesson["explain"], "",
                  f"下方使用第一組輸入 `{lesson['inputs'][0]}`，行號從第一行程式開始，包含空白行。", "",
                  "```python", lesson["source"].replace("@x", lesson["inputs"][0]).rstrip(), "```", ""])
    for start, end, body in guide["chunks"]:
        numbers = str(start) if start == end else f"{start}–{end}"
        lines.append(f"- **第 {numbers} 行**　{body}")
    lines.extend(["", lesson["ask"], "", "> [!tip]- 三組輸出怎麼算？"])
    for v, case, why in zip(lesson["inputs"],lesson["cases"],guide["reasoning"]):
        values = " → ".join(f"`{x}`" for x in case)
        lines.extend([f"> - 輸入 `{v}`　{values}", ">   " + why])
    lines.extend(["", "## 除錯練習 · " + exercise["title"], "",
                  web(data,"開啟獨立除錯練習",route+"/fix"), "", exercise["task"], "",
                  "以下是刻意留有錯誤的起始程式，請先試算三組輸入。", "",
                  "```python", exercise["editor"]["code"].rstrip(), "```", ""])
    for value, (expected,) in zip(exercise["inputs"], exercise["cases"]):
        lines.append(f"- 輸入 `{value}`，預期輸出 `{expected}`")
    lines.extend(["", "> [!hint]- 想一想", "> " + exercise["hint"], "",
                  "> [!tip]- 參考解法與原因", "> " + exercise["why"], ">", "> ```python"])
    lines.extend("> " + line if line else ">" for line in exercise["solution"].splitlines())
    lines.extend(["> ```", "", "## 實作指引", "", guide["project"][0], "",
                  "### 驗收方式", "", guide["project"][1], ""])
    if demo := guide.get("demo"):
        label, link = ("作品實驗", "開啟作品編輯器") if demo["web"] else ("本機實作", "查看實作步驟")
        lines.extend(["### " + label + " · " + demo["title"], "", web(data, link, route+"/project"),
                      "", f"[下載全套作品與除錯檔]({site_path('practice/CodeTree-python-projects.zip')})", "", demo["prep"], "",
                      "把下方原始碼另存為 `" + demo["name"] + "`。", "",
                      "```powershell", demo["commands"], "```", "",
                      "> [!example]- 展開完整程式", "> ```python"])
        lines.extend("> " + line if line else ">" for line in demo["code"].splitlines())
        lines.extend(["> ```", "", "> [!tip]- 核對執行結果", "> " + demo["check"], ""])
        lines.extend(project_guide(demo))
    return "\n".join(lines) + "\n"

def project_pack(data):
    """Keep scripts together so relative imports and the two TSV examples work offline."""
    from io import BytesIO
    import json
    from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
    from site_config import ROOT

    code = {}
    tests = {}
    intro = [
        "# Python 作品與除錯練習", "",
        "從 P01 物件、別名與複製開始。P01 至 P24 是主線，PE01 至 PE60 是選修。"
        "每章的實作說明連回網站，可先閱讀觀念與逐段解說。", "",
        "## 第一次使用", "",
        "先解壓縮整包，在這一層開啟 PowerShell。先用 Python 3.13 執行第一個作品。"
        "作品會比較四種備份方式，試著解釋為什麼深複製後兩列仍會連動。", "",
        "```powershell", "python P01.py", "python check.py P01", "```", "",
        "第二行會先跑一份刻意留有錯誤的程式。打開 `exercises/P01.py`，依下方題目修改，"
        "存檔後再跑一次。`python check.py P01 --answer` 可核對 `answers/P01.py` 的參考解。"
        "所有題目使用 `cases.json` 中列出的三組測資。只執行你信任的程式，本機執行可以存取電腦檔案。", "",
        "## 需要額外套件的課", "",
        "每堂的安裝命令寫在該章。可用不同虛擬環境隔開套件。以下以 PE26 為例，無須修改 PowerShell 執行原則。", "",
        "```powershell", "python -m venv .venv", r".\.venv\Scripts\python.exe -m pip install numpy",
        r".\.venv\Scripts\python.exe PE26.py", "```", "",
        "下方命令中的 `python` 都可以替換為虛擬環境裡的解譯器。套件下載、視窗與系統支援視環境而定。"
        "含 Python 3.11 以上語法，實測以 Windows、Python 3.13 為主。兩份 TSV 是合成教材。"
        "P19 與 P20 共用一個程式，P21 與 P22 共用另一個程式。P24 會匯入 P23，請保留目錄結構。", "",
    ]
    titles = {f"P{w['n']:02d}": (w["title"], f"week/{w['n']}") for w in data["weeks"]}
    titles.update({t["code"]: (t["title"], "elective/"+t["id"]) for t in data["atlas"]["topics"]})
    for key, (title, route) in titles.items():
        g = data["lessons"][key]["guide"]
        demo, f = g["demo"], g["fix"]
        tests[key] = list(zip(f["inputs"], [x[0] for x in f["cases"]], strict=True))
        assert code.setdefault(demo["name"], demo["code"]) == demo["code"]
        code[f"exercises/{key}.py"] = f["editor"]["code"]
        code[f"answers/{key}.py"] = f["solution"]
        url = data["online"]+"#"+route
        intro.extend([
            f"## {key}　{title}", "", f"[課堂]({url}) · [逐步回放]({url}/replay) · [除錯練習]({url}/fix) · [作品]({url}/project)", "",
            g["goal"], "", "### 除錯練習 · "+f["title"], "", f["task"], "",
            f"執行 `python check.py {key}` 檢查自己的版本。", "",
            *[f"- 輸入 `{v}`，預期 `{out}`" for v, out in tests[key]], "",
            "### 作品 · "+demo["title"], "", g["project"][0], "", demo["prep"], "",
            "```powershell", demo["commands"], "```", "", "### 驗收", "",
            demo["check"], "", g["project"][1], "", *project_guide(demo, obsidian=False),
        ])
    code["check.py"] = (HERE/"check_exercise.py").read_text(encoding="utf-8-sig")
    code["cases.json"] = json.dumps(tests, indent=2, ensure_ascii=False)+"\n"
    code["README.md"] = "\n".join(intro)
    for name in ("dirty.tsv", "events.tsv"):
        code[name] = (ROOT/"practice"/"data"/name).read_bytes()
    buffer = BytesIO()
    with ZipFile(buffer, "w") as archive:
        for name, content in sorted(code.items()):
            info = ZipInfo(name, date_time=(2026,12,22,0,0,0))
            archive.writestr(info, content, compress_type=ZIP_DEFLATED)
    return buffer.getvalue()
