"""Repeat a locally compiled C++ trace to diagnose intermittent failures on Windows."""
import argparse
from collections import Counter
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.cache' / 'trace-record'
sys.path.insert(0, str(ROOT / 'src'))
from classroom import attach_lessons
from pathways import make_data
from steps import demos


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('runs', type=int)
    parser.add_argument('units', nargs='+', help='C++ lesson IDs, e.g. C01A')
    args = parser.parse_args()
    if args.runs < 1:
        parser.error('runs must be positive')
    entries = demos(attach_lessons(make_data('cpp')))
    for key in args.units:
        if key not in entries:
            parser.error(f'Unknown C++ lesson {key}')
        app = max(CACHE.glob(f'{key}-*.exe'), key=lambda f: f.stat().st_mtime, default=None)
        if app is None:
            parser.error(f'Build the trace first: python -B checks/step_record.py cpp --only {key}')
        inputs = entries[key]['inputs']
        results = Counter()
        for i in range(args.runs):
            data = (inputs[i % len(inputs)] + '\n').encode('utf8')
            proc = subprocess.run([app], input=data, capture_output=True, timeout=6,
                                  creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
            outcome = 'OK' if proc.returncode == 0 else (proc.returncode, proc.stderr.count(b'\n'), proc.stderr[-90:])
            results[outcome] += 1
        print(app.name, len(results), results.most_common(4), flush=True)
        if results['OK'] != args.runs:
            return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
