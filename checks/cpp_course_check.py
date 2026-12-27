"""Build and run the C++ examples, answers and a separate, instrumented replay.
Normal site builds never invoke a compiler or execute course snippets.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from hashlib import sha256
import json
from pathlib import Path
import os
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'src'))
import cpp_coursebook as cxx
from pathways import make_data

OUT = ROOT / '.checks/cxx'
FLAGS = ['-std=c++20', '-pthread', '-Wall', '-Wextra', '-pedantic-errors', '-O0']
NO_WIN = getattr(subprocess, 'CREATE_NO_WINDOW', 0)


def instrument(u):
    # Checkpoints are after the marked statement. Do not evaluate calls with
    # side effects here. All examples emit their answer at the end of main.
    out = []
    for n, line in enumerate(u['code'].splitlines(), 1):
        out.append(line)
        if n in u['watches']:
            exprs = u['watches'][n]
            out += ['    std::clog << ' + str(n) +
                    ''.join(r" << '\t' << (" + expr + ')' for expr in exprs) + r" << '\n';"]
    return '\n'.join(out) + '\n'


def run(args, binary, *, stdin='', timeout=12):
    ret = subprocess.run(args, input=stdin, capture_output=True, cwd=OUT, encoding='utf8',
                         errors='replace', timeout=timeout, creationflags=NO_WIN)
    if ret.returncode:
        raise RuntimeError(f'{binary} [{ret.returncode}] {stdin.strip()!r}\n{ret.stderr[:1600]} {ret.stdout[:1600]}')
    return ret.stdout, ret.stderr


def build(uid, name, source, args):
    suffix = '.exe' if os.name == 'nt' else ''
    full = (['/std:c++20', '/EHsc', '/utf-8', '/nologo', '/W4', '/permissive-', '/Od']
            if args.msvc else FLAGS + (['-D_GLIBCXX_ASSERTIONS'] if args.assertions else []))
    fingerprint = sha256(str((args.compiler, args.version, full, source)).encode()).hexdigest()[:18]
    key = f'{uid}-{name}-{fingerprint}'
    target = OUT / (key + suffix)
    if not args.fresh and target.is_file():
        return target
    src = OUT / (key+'.cpp')
    src.write_text(source, encoding='utf-8', newline='\n')
    command = [args.compiler, *full, src.name]
    command += ['/Fe:' + target.name] if args.msvc else ['-o', target.name]
    stdout, warnings = run(command, key, timeout=180)
    if args.msvc:
        warnings += stdout.partition('\n')[2]
    if warnings:
        print(uid, name, warnings[:480], flush=True)
    return target


def input_rules(unit):
    """The human-readable input caption is the contract for the editor and handout."""
    fields = unit['format'].split('以空白分隔，依序讀取 ')[-1].removesuffix('。').split(', ')
    rules = {}
    for part in fields:
        name, spec = part.split(' ', 1)
        assert name.isidentifier() and name not in rules, (unit['id'], part)
        if spec == '(1 至 256 位元組)':
            rules[name] = None
        else:
            assert spec.startswith('= '), (unit['id'], part)
            lo, hi = map(int, spec[2:].split(' 至 '))
            assert lo <= hi
            rules[name] = lo, hi
    return rules


def probe_inputs(exe, unit):
    """Probe the generated extraction guard separately from grading the algorithm."""
    rules = input_rules(unit)
    example = unit['inputs'][0].split()
    assert len(example) == len(rules)
    low, high = example.copy(), example.copy()
    rejected = ['']
    expected = []
    for j, (name, limits) in enumerate(rules.items()):
        if limits is None:
            expected.append(f'{name} (1..256 bytes)')
            outside = ['x' * 257]
        else:
            a, b = limits
            expected.append(f'{name} = {a}..{b}')
            low[j], high[j] = str(a), str(b)
            outside = [str(a - 1), str(b + 1)]
        for value in outside:
            one = example.copy()
            one[j] = value
            rejected.append(' '.join(one))
    diagnostic = 'Expected ' + ', '.join(expected) + '\n'
    for stdin in rejected:
        result = subprocess.run([str(exe)], cwd=OUT, input=stdin+'\n', capture_output=True,
                                encoding='utf8', errors='replace', timeout=12, creationflags=NO_WIN)
        if result.returncode != 1 or result.stdout or result.stderr != diagnostic:
            raise ValueError(f'{exe.name} expected rejection for {stdin!r}, got {result!r}')
    # Keep valid sample strings. The two rows coincide for string-only examples.
    accepted = {' '.join(low), ' '.join(high)}
    for stdin in accepted:
        out, err = run([str(exe)], exe.name, stdin=stdin+'\n')
        if not out or err:
            raise ValueError(f'{exe.name} unexpected stream for {stdin!r}: {out!r}, {err!r}')
    return len(accepted), len(rejected)


def execute(unit, args):
    uid = unit['id']
    traces = [cxx.signature(unit)]
    total = accepted = rejected = 0
    for mode, code in [('demo', unit['code']), ('answer', unit['solution']), ('trace', instrument(unit))]:
        exe = build(uid, mode, code, args)
        if args.bounds and mode != 'trace':
            good, bad = probe_inputs(exe, unit)
            accepted += good
            rejected += bad
        pairs = list(zip(unit['inputs'], unit['answers' if mode == 'answer' else 'sample']))
        if mode == 'answer':
            pairs.extend((case['stdin'], case['stdout'])
                         for case in [unit['extra'], *unit.get('scenarios', [])])
        for stdin, expected in pairs:
            out, err = run([str(exe)], exe.name, stdin=stdin+'\n')
            if out != expected + '\n' or (mode != 'trace' and err):
                raise ValueError(f'{uid} {mode} {stdin!r} got {out!r} expected {expected!r}, stderr={err[:180]}')
            if mode != 'trace':
                total += 1
                continue
            walk, state = [], {}
            for line in err.splitlines():
                n, *values = line.split('\t')
                n = int(n)
                # Each row is a snapshot of selected, currently observed expressions.
                snapshot = dict(zip(unit['watches'][n], values, strict=True))
                delta = {k: None for k in state.keys() - snapshot.keys()}
                delta.update({k: v for k,v in snapshot.items() if state.get(k) != v})
                walk.append([n, '主程式', 0, dict(sorted(delta.items())), 0])
                state = snapshot
            assert len(walk) >= 2 and len(walk) <= 150, (uid, stdin, walk[:2])
            walk.append([0,'主程式',len(expected.splitlines()),{},0])
            traces.append(walk)
    return total, traces, accepted, rejected


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--area', nargs='+', type=int, choices=range(1,19))
    cli.add_argument('--only', nargs='+')
    cli.add_argument('--compiler', default='g++')
    cli.add_argument('--jobs', type=int, default=3)
    cli.add_argument('--record', action='store_true', help='Refresh the verified snapshots for the selected examples')
    cli.add_argument('--partial', action='store_true', help='Allow an unfinished area while authoring')
    cli.add_argument('--fresh', action='store_true')
    cli.add_argument('--assertions', action='store_true')
    cli.add_argument('--bounds', action='store_true', help='Also check input limits, empty input and diagnostics')
    args = cli.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    args.msvc = Path(args.compiler).stem.lower() == 'cl'
    if args.assertions and args.msvc:
        cli.error('--assertions requires libstdc++')
    version = run([args.compiler, '/?'] if args.msvc else [args.compiler, '--version'], args.compiler)
    args.version = (version[1] if args.msvc and version[1] else version[0]).splitlines()[0]
    data = make_data('cpp')
    if args.area:
        units = {uid: u for i in args.area for uid,u in
                 cxx.area_book(i, data['trails']['lands'][i-1], data, args.partial).items()}
    else:
        units = cxx.curriculum(data)
    if args.only:
        units = {uid: units[uid] for uid in args.only}
    results, total, errors = {}, 0, []
    accepted = rejected = 0
    print(args.version, len(units), 'units', flush=True)
    with ThreadPoolExecutor(args.jobs) as pool:
        work = {pool.submit(execute, u, args): uid for uid, u in units.items()}
        for future in as_completed(work):
            uid = work[future]
            try:
                count, traces, good, bad = future.result()
            except Exception as e:
                errors.append(uid)
                print('FAIL', uid, str(e)[:1250], flush=True)
            else:
                results[uid] = traces
                total += count
                accepted += good
                rejected += bad
                if len(results) % 10 == 0:
                    print(len(results), 'units OK,', total, 'runs', flush=True)
    expected = sum(7 + len(u.get('scenarios', [])) for u in units.values())
    print(f'{len(results)}/{len(units)} units, {total}/{expected} runs, {len(results)*3} traces, failed: {errors}')
    if args.bounds:
        print(f'Input contract: {accepted} accepted, {rejected} rejected with exact diagnostics.')
    if errors or not results or total != expected:
        raise SystemExit(1)
    output = cxx.RECORDINGS
    records = json.loads(output.read_text(encoding='utf-8')) if output.exists() else {}
    if args.record:
        records.update(results)
        output.write_text('{\n' + ',\n'.join(f'"{k}":'+json.dumps(records[k],ensure_ascii=False,separators=(',',':'))
                                              for k in sorted(records)) + '\n}\n', encoding='utf-8', newline='\n')
    else:
        diffs = [k for k in units if records.get(k) != results[k]]
        assert not diffs, ('Replay differs', diffs)
    if not args.area and not args.only:
        cxx.recorded_walks(units)


if __name__ == '__main__':
    main()
