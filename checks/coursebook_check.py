"""Run the authored Python examples and task solutions in separate local interpreters."""
from argparse import ArgumentParser
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'src'))
from pathways import make_data
from coursebook import area_book


def verify(unit, field, expected, i):
    test = unit['inputs'][i] if i < 3 else unit['extra']['stdin']
    answer = unit[expected][i] if i < 3 else unit['extra']['stdout']
    name = f"{unit['id']} {field} {test!r}"
    with tempfile.TemporaryDirectory(prefix='codetree-example-') as wd:
        result = subprocess.run([sys.executable, '-I', '-B', '-X', 'utf8', '-c', unit[field]], cwd=wd,
                                input=test + '\n', text=True, encoding='utf-8', capture_output=True, timeout=10)
    actual = result.stdout.removesuffix('\n')
    if result.returncode or result.stderr or actual != answer:
        return (name, answer, actual, result.stderr[-450:])


if __name__ == '__main__':
    cli = ArgumentParser(description=__doc__)
    cli.add_argument('--area', type=int, choices=range(1, 19))
    cli.add_argument('--partial', action='store_true')
    cli.add_argument('--only', nargs='+')
    cli.add_argument('--jobs', type=int, default=5)
    args = cli.parse_args()
    data = make_data('python')
    if args.area:
        entries = area_book(args.area, data['trails']['lands'][args.area - 1], args.partial)
    else:
        from classroom import attach_lessons
        entries = attach_lessons(data)['coursebook']
    if args.only:
        entries = {k: entries[k] for k in args.only}
    assert entries
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        runs = [pool.submit(verify, unit, column, oracle, i) for unit in entries.values()
                for column, oracle in (('code', 'sample'), ('solution', 'answers')) for i in range(4 if column == 'solution' else 3)]
        failures = []
        for job in runs:
            issue = job.result()
            if issue:
                failures.append(issue)
                print(issue, flush=True)
    print(f"{len(entries)} units, {len(runs)-len(failures)}/{len(runs)} exact executions, {len(failures)} failures")
    if failures:sys.exit(1)
