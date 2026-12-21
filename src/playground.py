"""Turn each fixed walkthrough into an editable program that reads ordinary stdin."""
import ast
import hashlib
import json
import re
from catalog import ROOT

# Keep the sample algorithms inside their actual domains (e.g. indexing, nonzero
# divisors, bounded containers and signed arithmetic). Custom programs can use
# arbitrary input. Validation lives in the visible, editable source itself.
CPP_BOUNDS = {
    "C07": (0, 1000000),
    "C10": (0, None),
    "C12": (0, None),
    "C14": (0, 90),
    "C17": (0, 65535),
    "C18": (1, 8),
    "C21": (1, 3),
    "C22": (1, 5),
    "CE03": (0, None),
    "CE10": (0, None),
    "CE12": (0, 2147483637),
    "CE13": (0, None),
    "CE17": (0, 1000000),
    "CE18": (-2147483648, 2147483640),
    "CE22": (0, 255),
    "CE23": (0, 2147483646),
    "CE24": (1, None),
    "CE25": (0, None),
    "CE28": (0, None),
    "CE36": (-536870912, 536870910),
    "CE37": (1, 100000),
    "CE38": (0, 1000000),
    "CE39": (0, 1000000),
    "CE41": (-2147483648, 2147483646),
    "CE42": (-2147483646, 2147483647),
    "CE43": (-1000000, 1000000),
    "CE44": (1, 100000),
    "CE47": (0, 1000000),
    "CE48": (0, 255),
    "CE49": (1, None),
    "CE50": (0, 4),
    "CE51": (0, None),
    "CE53": (0, 715827882),
    "CE54": (-1073741804, 1073741843),
    "CE55": (0, None),
    "CE58": (-429496729, 429496729),
    "CE60": (0, 2147483645),
}


def python_program(key, lesson):
    src = lesson["source"]
    text = '"@x"' in src or key == "PE16"
    decimal = key in ("PE40", "PE57")
    read = "input()" if text else "float(input())" if decimal else "int(input())"
    hint = "一行文字" if text else "一個數字" if decimal else "一個整數"
    src = src.replace('"feb/@x"', '"feb/" + case_value')
    src = src.replace('"@x"', "case_value").replace("@x", "case_value")
    # Read once before any loops, comprehensions, callbacks, or worker threads.
    block = re.match(r"(?:(?:from |import )[^\n]*\n)*", src).end()
    lines = "case_value = " + read + "\n"
    # Keep direct assignments idiomatic in the editable version. Read once up
    # front when the value is needed inside a function or expression.
    simple = re.search(r"(?m)^([A-Za-z_]\w*) = case_value$", src)
    if simple and src.count("case_value") == 1:
        src = src.replace(simple[0], simple[1] + " = " + read)
        ast.parse(src)
        return src, hint
    if key == "P18":
        lines += 'if case_value < 1:\n    raise ValueError("同時執行的工作數至少要有 1 個")\n'
        hint = "一個正整數"
    src = src[:block] + lines + "\n" + src[block:].lstrip("\n")
    ast.parse(src)
    return src, hint


# The three templates below instantiate each alternative at compile time.
# stdin selects an already compiled expression. No code is interpolated.
SELECTORS = {
    "CE01": ("LessReady<@x>", "LessReady<{}>"),
    "CE02": ("relay(@x)", "relay({})"),
    "CE06": ("is_copy_constructible_v<Selected>", "is_copy_constructible_v<{}>"),
}


def cpp_program(key, lesson):
    src = lesson["source"]
    if key in SELECTORS or '"@x' in src or key in ("CE20", "CE07"):
        if "#include <string>\n" not in src:
            src = src.replace("using namespace std;", "#include <string>\nusing namespace std;")
        read, hint = "string caseValue;", "一行文字"
        check = "!getline(cin, caseValue)"
        if key in SELECTORS:
            values = lesson["inputs"]
            hint = "、".join(values) + " 擇一"
            check += " ||\n        (" + " && ".join(f'caseValue != "{v}"' for v in values) + ")"
            marker, expr = SELECTORS[key]
            choice = (
                "(\n        "
                + "\n        ".join(f'caseValue == "{v}" ? {expr.format(v)} :' for v in values[:2])
                + "\n        "
                + expr.format(values[-1])
                + ")"
            )
            src = src.replace("    using Selected = @x;\n", "").replace(marker, choice)
        if key == "CE07":
            check += " || caseValue.size() != 1"
            hint = "一個 ASCII 字元"
        elif key == "CE56":
            check += " || caseValue.empty()"
            hint = "一行非空文字"
        src = (
            src.replace('"@x\\t30"', 'caseValue + "\\t30"')
            .replace('"aba#@x"', '"aba#" + caseValue')
            .replace("'@x'", "caseValue[0]")
            .replace('"@x"', "caseValue")
        )
    else:
        read, check, hint = "int caseValue;", "!(cin >> caseValue)", "一個整數"
        if key in CPP_BOUNDS:
            low, high = CPP_BOUNDS[key]
            if low > -2147483648:
                check += f" || caseValue < {low}"
            if high is not None and high < 2147483647:
                check += f" || caseValue > {high}"
            hint = f"{low} 至 {high} 的整數" if high is not None else f"至少為 {low} 的整數"
            assert all(int(v) >= low and (high is None or int(v) <= high) for v in lesson["inputs"])
        value = "static_cast<uint8_t>(caseValue)" if key == "CE22" else "caseValue"
        src = src.replace("@x", value)
    if key == "C01":
        # A 32-bit input plus the initial 10 always fits the widened elements.
        src = src.replace("vector<int> a{10, 20}", "vector<long long> a{10, 20}")
    header = "int main() {\n"
    read = (
        f"    {read}\n    if ({check}) {{\n"
        f'        cerr << "請輸入{hint}\\n";\n        return 1;\n    }}\n\n'
    )
    assert src.count(header) == 1 and "@x" not in src, key
    src = src.replace(header, header + read)
    if key == "C01":
        src = src.replace("caseValue", "delta")
    return src, hint


def prepare(key, lesson):
    code, hint = (python_program if key[0] == "P" else cpp_program)(key, lesson)
    assert "@x" not in code and code.endswith("\n"), key
    return {"code": code, "format": hint}


def runtime(track):
    here = ROOT / "src" / "runtime"

    def load(name):
        return (here / name).read_text(encoding="utf-8-sig")

    manifest = json.loads(load("assets.json"))
    names = (
        ("clang.wasm.gz", "sysroot.tar.gz", "wasm-ld.wasm.gz")
        if track == "cpp"
        else ("python.wasm.gz", "python.js.gz", "pthread.wasm.gz", "pthread.js.gz", "python313.zip.gz")
    )
    for name in names:
        data = (ROOT / "docs" / "engine" / name).read_bytes()
        if manifest[name] != {"size": len(data), "sha256": hashlib.sha256(data).hexdigest()}:
            raise ValueError(f"Unexpected runner asset: {name}")
    parts = ["common", "wasi", "tar", "cpp"] if track == "cpp" else ["common", "python"]
    notices = (ROOT / "docs/engine/editor-LICENSE.txt").read_text(encoding="utf-8")
    if track == "cpp":
        notices += "\nCppPlaygroundSelfHosted\n\n" + load("WASI-LICENSE.txt")
    return dict(
        worker="\n".join(load(name + ".js") for name in parts),
        session=load("session.html"),
        notices=notices,
        manifest={name: manifest[name] for name in names},
    )
