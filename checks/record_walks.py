"""Record CPython line events for the 84 trusted, published examples only.

The static site replays one real run, with no user code or external data involved.
Use --record to refresh the fixture after editing an example. No execution during build.
"""
import argparse
import ast
import asyncio
from collections import Counter, deque
from concurrent.futures import Future
from contextlib import redirect_stdout
from fractions import Fraction
from io import StringIO
import json
from pathlib import Path, PurePath
import re
import sys
import threading
from types import BuiltinFunctionType, FunctionType, ModuleType
from unittest.mock import Mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from classroom import lessons, digest, expand
from intensive import load_walks

HERE = ROOT / "src" / "intensive" / "walks.json"
IGNORED = (ModuleType, type, FunctionType, BuiltinFunctionType)
SHORT = 108


def cut(text):
    return text[:SHORT-1]+"…" if len(text) > SHORT else text


def describe(v, depth=0):
    """Restrict display to learner data. Never call repr on arbitrary objects."""
    if isinstance(v, (int, float, str, bool, bytes, complex, range, type(None), Fraction, PurePath)):
        return cut(repr(v))
    if depth > 3:
        return "…"
    kind = type(v).__name__
    inner = lambda x: describe(x, depth+1)
    if isinstance(v, (list, tuple, deque, set, frozenset)):
        if isinstance(v, (set, frozenset)) and not v:
            return kind+"()"
        if isinstance(v, (set, frozenset)):
            v = sorted(v, key=inner)
        left, right = {"list": ("[", "]"), "tuple": ("(", ")"), "deque": ("deque([", "])")}.get(kind, ("{", "}"))
        parts = [inner(x) for i, x in zip(range(8), v)]
        if len(v) > 8:
            parts += ["…共 "+str(len(v))+" 項"]
        return cut(left + ", ".join(parts) + ("," if kind=="tuple" and len(v)==1 else "") + right)
    if isinstance(v, dict):
        if any(isinstance(k, Future) for k in v):
            return "工作對照表，共 "+str(len(v))+" 筆"
        parts = [inner(k)+": "+inner(x) for i, (k, x) in zip(range(6), v.items())]
        if len(v) > 6:
            parts.append("…")
        body = "{" + ", ".join(parts) + "}"
        return cut("Counter("+body+")" if kind=="Counter" else body)
    if isinstance(v, StringIO):
        return "StringIO（已關閉）" if v.closed else cut("位置 "+str(v.tell())+"　"+repr(v.getvalue()))
    if isinstance(v, argparse.Namespace) or kind in {"Record", "Item", "Quantity"}:
        return cut(kind+"("+", ".join(k+"="+inner(x) for k,x in vars(v).items())+")")
    if isinstance(v, asyncio.Event):
        return "Event（"+("已設定" if v.is_set() else "未設定")+"）"
    if isinstance(v, asyncio.Task):
        return "已取消" if v.cancelled() else "已結束" if v.done() else "尚未完成"
    if isinstance(v, Mock):
        return "Mock（已呼叫 "+str(v.call_count)+" 次）"
    if isinstance(v, ast.AST):
        return cut(ast.dump(v, include_attributes=False))
    if isinstance(v, threading.Barrier):
        return "Barrier（等待 "+str(v.n_waiting)+" / "+str(v.parties)+"）"
    return "〈"+kind+"〉"


def capture(frame):
    result = {}
    main = frame.f_code.co_name=="<module>"
    values = dict(frame.f_locals)
    if not main:
        for key in frame.f_code.co_names:
            if key in frame.f_globals and key not in values and not key.startswith("__"):
                values[key+"（全域）"] = frame.f_globals[key]
    for name, value in values.items():
        if name.startswith(("__", ".")) or isinstance(value, IGNORED):
            continue
        result[name] = describe(value)
    return result


def trim(events):
    """Keep entry and exit of long loops and announce all omitted line events."""
    if len(events) <= 120:
        return [[*step, 0] for step in events]
    first = []
    for i, event in enumerate(events):
        if 0 < i < len(events)-1 and event[:3] == events[i-1][:3] == events[i+1][:3]:
            continue
        first.append(i)
    if len(first) > 120:
        middle = len(first)//2
        first = first[:45] + first[middle-8:middle+8] + first[-45:]
    rows = []
    last = -1
    for i in first:
        rows.append([*events[i], i-last-1])
        last = i
    return rows


def record(key, source, expected):
    filename = key+"-lesson.py"
    program = compile(source, filename, "exec")
    events, frames, counts = [], {}, Counter()
    stdout = StringIO()
    main_thread = threading.current_thread()
    threads = {}
    lock = threading.RLock()

    def trace(frame, event, arg):
        code = frame.f_code
        if code.co_filename != filename or code.co_name in {"<listcomp>", "<dictcomp>", "<setcomp>", "<genexpr>"}:
            return None
        end = event=="return" and code.co_name=="<module>"
        if event=="line" or end:
            with lock:
                if frame not in frames:
                    name = code.co_name
                    counts[name] += 1
                    label = "主程式" if name=="<module>" else name+" · "+str(counts[name])
                    current = threading.current_thread()
                    if current != main_thread:
                        index = threads.setdefault(current, len(threads)+1)
                        label = "執行緒 "+str(index)+" / "+label
                    frames[frame] = label
                events.append([0 if end else frame.f_lineno, frames[frame], stdout.getvalue().count("\n"), capture(frame)])
        return trace

    previous, workers = sys.gettrace(), threading.gettrace()
    try:
        with redirect_stdout(stdout):
            threading.settrace(trace)
            sys.settrace(trace)
            exec(program, {"__name__": "__main__"})
    finally:
        sys.settrace(previous)
        threading.settrace(workers)
        frames.clear()
    assert stdout.getvalue().splitlines() == expected, (key, stdout.getvalue(), expected)
    rows = trim(events)
    assert rows[-1][:3] == [0, "主程式", len(expected)], key
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--record", action="store_true")
    args = parser.parse_args()
    if sys.version_info[:2] != (3,13):
        parser.error("Use CPython 3.13 to compare line events with this fixture")
    bank = lessons("python")
    expected = json.loads((ROOT/"src"/"outputs-python.json").read_text("utf-8-sig"))
    found = {}
    for key, lesson in bank.items():
        signature, *out = expected[key]
        assert digest(lesson)==signature
        cases = [record(key, expand(lesson,v), rows) for v,rows in zip(lesson["inputs"],out,strict=True)]
        found[key] = [signature, *cases]
    text = "{\n" + ",\n".join("  "+json.dumps(k)+": "+json.dumps(v,ensure_ascii=False,separators=(",",":"))
                                  for k,v in found.items()) + "\n}\n"
    assert not re.search(r"0x[0-9A-Fa-f]{7,}|[A-Za-z]:\\\\|/Users/|/home/", text)
    if args.record:
        HERE.write_text(text, encoding="utf-8", newline="\n")
    prior = load_walks(bank)
    # The thread scheduler and event loop can legitimately interleave work differently.
    for key, (fingerprint,*cases) in found.items():
        if key in ("P15","P17","P18","PE09"):
            for a,b in zip(cases, prior[key],strict=True):
                assert {s[0] for s in a} == {s[0] for s in b}, key
                assert a[-1][2] == b[-1][2], key
        else:
            assert cases == prior[key], key
    print("OK", len(prior), "chapters,", sum(map(len,prior.values())), "replays,",
          sum(len(rows) for cases in prior.values() for rows in cases), "snapshots")


if __name__ == "__main__":
    main()
