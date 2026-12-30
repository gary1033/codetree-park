"""Run every classroom trace in fresh batches, e.g. step_batches.py cpp ui.

ui renders every step at 320 and 1366 px. live runs all input variants using
the local browser engines. Both use the current build in docs/.
"""
import argparse
import json
from pathlib import Path
import subprocess
import sys
from tempfile import mkdtemp

from step_batches_audit import ATTEMPTS, MODES, ROOT, TRACKS, audit, plan

REPORTS = ROOT / '.artifacts' / 'visual' / 'batches'


def command(batch):
    if batch.task == 'live':
        args = ['step_live.py', '--all', '--variants', '--batch-size', '12']
        if batch.track == 'cpp':
            args.append('--grouped')
    else:
        args = ['step_ui.py', '--every', '--widths', batch.task, '--no-model']
    return [sys.executable, '-X', 'utf8', '-B', '-u', str(ROOT / 'checks' / args[0]), *args[1:],
            '--track', batch.track, '--after', str(batch.start), '--until', str(batch.stop)]


def run(batch, folder):
    for n in range(1, ATTEMPTS + 1):
        log = batch.log(folder, n)
        print('RUN', log.name, flush=True)
        with log.open('xb') as output:
            child = subprocess.run(command(batch), cwd=ROOT, stdout=output, stderr=subprocess.STDOUT)
            output.write(f'\nEXIT {child.returncode}\n'.encode())
        if child.returncode == 0 and batch.passed(log):
            return
        print('Failed, see', log, flush=True)
    raise SystemExit(1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('track', choices=TRACKS)
    parser.add_argument('mode', choices=MODES)
    args = parser.parse_args()
    manifest, batches = plan(args.track, args.mode)
    REPORTS.mkdir(exist_ok=True, parents=True)
    # Never reuse earlier successes or overwrite logs from a concurrent run.
    folder = Path(mkdtemp(prefix=f'{args.track}-{args.mode}-', dir=REPORTS))
    print('Report:', folder, flush=True)
    (folder / 'run.json').write_text(json.dumps(manifest, indent=2), encoding='utf8')
    for batch in batches:
        run(batch, folder)
    result = audit(folder)
    (folder / 'totals.json').write_text(json.dumps(result, indent=2), encoding='utf8')
    print('PASS', folder, result)


if __name__ == '__main__':
    main()
