"""List code lines and inputs for a unit, district or 12-unit lesson window."""
import argparse
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'src'))
from classroom import attach_lessons
from pathways import make_data
from steps import decode


def listing(track, where):
    course = attach_lessons(make_data(track))
    data = {**course['coursebook'], **course['lessons']}
    if where.isdigit():
        keys = [k for k, v in data.items() if v.get('district', '').startswith(where.zfill(2))]
    elif where.startswith('x') and where[1:].isdigit():
        offset = int(where[1:]) - 1
        keys = list(course['lessons'])[offset:offset + 12]
    else:
        keys = where.split(',')
    if not keys or not set(keys) <= data.keys():
        raise SystemExit(f'Unknown selection for {track}: {where}')
    packets = json.loads((ROOT / 'src/steps' / (track + '.json')).read_text('utf8'))
    for key in keys:
        unit = data[key]
        codes = (unit.get('code') or unit['source']).splitlines()
        samples = unit['sample'] if 'sample' in unit else [' '.join(row) for row in unit['cases']]
        first = decode(packets[key][1])[0]
        hits = {row[0] for row in first if row[1] not in {'enter', 'leave', 'merge', 'return', 'done'}}
        lines = []
        for n, code in enumerate(codes, 1):
            text = code.strip().replace('std::', '')
            if not text or text.startswith(('#', 'using namespace', 'cerr << "Expected', 'return 1;')):
                continue
            if text in ('}', 'int main() {', '{'):
                continue
            if (track == 'cpp' and 'code' in unit and 'Expected ' in str(codes[n - 1:n + 7])
                    and 'int main() {' in codes[:n - 1]):
                continue
            lines.append(str(n) + ('' if n in hits else '*') + text)
        examples = ','.join(f'{i}→{o}' for i, o in list(zip(unit['inputs'], samples))[:2])
        print(key, unit.get('title', unit.get('name')), examples)
        print(' '.join(lines))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('track', choices=['python', 'cpp', 'p', 'c'])
    parser.add_argument('where', help='Unit IDs (P01A,P01B), district (01) or lesson offset (x1)')
    args = parser.parse_args()
    listing({'p': 'python', 'c': 'cpp'}.get(args.track, args.track), args.where)
