"""Verify one or more complete step_batches.py run directories without editing logs."""
import argparse
from dataclasses import dataclass
from hashlib import sha256
import json
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'src'))
from steps import decode

TRACKS = ('python', 'cpp')
MODES = ('ui', 'live')
ATTEMPTS = 3
GUARD = re.compile(r'int\s+(\w+)\s*;\s*if\s*\(\s*!\s*\(\s*cin\s*>>\s*\1\s*\)')


@dataclass(frozen=True)
class Batch:
    track: str
    task: str
    start: int
    stop: int
    events: int
    guards: int

    def log(self, folder, attempt):
        return folder / f'{self.track}-{self.task}-{self.start:03}-{self.stop:03}.{attempt}.log'

    def passed(self, path):
        text = path.read_text('utf8', errors='replace')
        units = self.stop - self.start
        if not text.endswith('\nEXIT 0\n'):
            return False
        lines = text.splitlines()
        if self.task == 'live':
            guards = sum(int(n) for n in re.findall(r'^PASS (\d+) integer input guards ', text, re.M))
            return (guards == self.guards and f'{self.track} chromium {units} units' in lines
                    and f'Passed {units*3} limited 0 [] failed []' in lines)
        return (f'PASS {self.track} {self.task} width {units} units {units*3} runs '
                f'{self.events} stops') in lines


def plan(track, mode):
    if track not in TRACKS or mode not in MODES:
        raise ValueError('Invalid track or test mode')
    # step_ui.py and step_live.py slice records in the order served by docs/.
    page = (ROOT / 'docs' / f'{track}.html').read_bytes()
    data, _ = json.JSONDecoder().raw_decode(page.decode('utf8').split('const DATA=', 1)[-1])
    records = data['stepLab']['records']
    packets = json.loads((ROOT / 'src' / 'steps' / f'{track}.json').read_text('utf8'))
    if not records or list(records.items()) != [(key, buf) for key, (_, buf) in packets.items()]:
        raise ValueError(f'Rebuild docs/{track}.html before testing. Records differ from src/steps.')
    events, guards = [], []
    for key, buf in records.items():
        samples = decode(buf)
        if len(samples) != 3:
            raise ValueError(f'{key} needs three input variants')
        events.append(sum(map(len, samples)))
        editor = data['lessons'].get(key, {}).get('editor', {})
        guards.append(3 if track == 'cpp' and GUARD.search(editor.get('code', '')) else 0)

    size = 24 if mode == 'live' else 36
    batches = []
    for task in (('live',) if mode == 'live' else ('320', '1366')):
        for start in range(0, len(events), size):
            stop = min(start + size, len(events))
            batches.append(Batch(track, task, start, stop, sum(events[start:stop]), sum(guards[start:stop])))
    return dict(track=track, mode=mode, units=len(events), page_sha256=sha256(page).hexdigest()), batches


def audit(folder):
    manifest = json.loads((folder / 'run.json').read_text('utf8'))
    current, batches = plan(manifest['track'], manifest['mode'])
    if current != manifest:
        raise ValueError(f'{folder}: tested page differs from the current build')
    for batch in batches:
        attempts = [batch.log(folder, n) for n in range(1, ATTEMPTS + 1)]
        logs = [p for p in attempts if p.is_file()]
        if not logs or not logs[-1].stat().st_size or not batch.passed(logs[-1]):
            raise ValueError(f'Incomplete or failed batch: {logs[-1] if logs else attempts[0]}')
    live = current['mode'] == 'live'
    return dict(**current, batches=len(batches), runs=sum(3*(b.stop-b.start) for b in batches),
                stops=0 if live else sum(b.events for b in batches),
                guards=sum(b.guards for b in batches) if live else 0)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folders', nargs='+', type=Path, help='Run directories printed by step_batches.py')
    args = parser.parse_args()
    for folder in args.folders:
        try:
            result = audit(folder)
        except (OSError, ValueError, KeyError, TypeError) as exc:
            parser.exit(1, f'{folder}: {exc}\n')
        print('PASS', folder, result)


if __name__ == '__main__':
    main()
