"""Check authored Python material and run both sides of every bug-fix exercise."""
import io
import sys
from contextlib import redirect_stdout
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/"src"))
from classroom import lessons
from intensive import guides


def run(key, source, value):
    out = io.StringIO()
    with patch("sys.stdin", io.StringIO(value + "\n")), redirect_stdout(out):
        exec(compile(source, key+"-fix.py", "exec"), {"__name__": "__main__"})
    return out.getvalue().removesuffix("\n")


def verify():
    bank = lessons("python")
    notes = guides(bank)
    assert notes.keys() == bank.keys() and len(notes) == 84
    detected = tests = 0
    for key, guide in notes.items():
        repair = guide["fix"]
        violations = 0
        for value, (expected,) in zip(repair["inputs"], repair["cases"], strict=True):
            tests += 1
            actual = run(key, repair["solution"], value)
            assert actual == expected, (key, value, expected, actual)
            before = run(key, repair["editor"]["code"], value)
            violations += before != expected
        assert violations, f"{key}: all inputs also pass in the broken version"
        detected += violations
    assert len({g['demo']['variation'][0] for g in notes.values()}) == len(notes)
    for field in ("goal", "mistake", "project", "reasoning"):
        assert len({str(g[field]) for g in notes.values()}) == len(notes), field
    print(len(notes), "lessons,", sum(len(g['concepts']) for g in notes.values()), "concepts,",
          sum(len(g['chunks']) for g in notes.values()), "code segments,",
          tests, "checked outputs,", detected, "cases detecting the seeded faults", flush=True)


if __name__ == "__main__":
    verify()
