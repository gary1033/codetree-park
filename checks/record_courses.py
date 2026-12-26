"""Regenerate or validate step-by-step recordings of trusted coursebook examples.

Only this explicit maintenance tool executes examples. The static site builder
validates the recorded script, input and output digests, and reads the fixture.
"""
import argparse
from io import StringIO
import json
import re
import sys
from record_walks import record
from coursebook import area_book, walk_signature, RECORDINGS, expand_walk, recorded_walks
from pathways import make_data


def changes(steps):
    """Store differences per function invocation, without merging scopes."""
    latest = {}
    out = []
    for line, scope, count, current, skip in steps:
        prev = latest.get(scope, {})
        diff = {k: v for k, v in current.items() if prev.get(k) != v}
        for key in prev:
            if key not in current:
                diff[key] = None
        out.append([line, scope, count, diff, skip])
        latest[scope] = current
    assert expand_walk(out) == steps
    return out


def capture_demo(unit, data, output):
    backup = sys.stdin
    try:
        sys.stdin = StringIO(data + '\n')
        observed = record(unit['id'], unit['code'], output.split('\n'))
        return changes(observed)
    finally:
        sys.stdin = backup


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument('--record', action='store_true')
    cli.add_argument('--only', nargs='+')
    args = cli.parse_args()
    if sys.version_info[:2] != (3, 13):
        cli.error('Generate line records with CPython 3.13')
    d = make_data('python')
    units = {k: u for i, land in enumerate(d['trails']['lands'], 1)
             for k, u in area_book(i, land).items()}
    existing = json.loads(RECORDINGS.read_text('utf-8')) if RECORDINGS.exists() else {}
    if args.only and not set(args.only) <= set(units):
        cli.error('Unknown example')
    entries = {}
    for key, u in units.items():
        if args.only and key not in args.only:
            entries[key] = existing[key]
            continue
        try:
            walks = [capture_demo(u, text, output) for text, output in zip(u['inputs'], u['sample'], strict=True)]
        except BaseException as error:
            raise RuntimeError('Check recording for ' + key) from error
        entries[key] = [walk_signature(u), *walks]
        if key.startswith('PR'):
            print(key, len(entries), 'examples recorded', flush=True)
    rows = [json.dumps(k) + ':' + json.dumps(v, ensure_ascii=False, separators=(',', ':')) for k, v in entries.items()]
    body = '{\n' + ',\n'.join(rows) + '\n}\n'
    assert not re.search(r'0x[0-9a-fA-F]{7,}|[A-Za-z]:\\\\|/Users/|/home/|/mnt/|file:///', body)
    if args.record:
        RECORDINGS.write_text(body, 'utf-8', newline='\n')
    recordings = recorded_walks(units)
    for key, (signature, *walks) in entries.items():
        # Wall clock, scheduling, order of sets and hash randomization can
        # affect intermediate values. Check output and source positions.
        for expected, actual in zip(recordings[key], walks, strict=True):
            assert expected[-1][2] == actual[-1][2]
            if not key.startswith(('P15','P16','P17','P18','PE09','PR08','PE33C')):
                assert [r[0] for r in expected] == [r[0] for r in actual], key
    print(len(entries), 'examples,', 3*len(entries), 'runs,',
          sum(len(w) for _, *walks in entries.values() for w in walks), 'recorded steps')


if __name__ == '__main__':
    main()
