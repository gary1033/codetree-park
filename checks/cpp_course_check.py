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


def execute(unit, args):
    uid = unit['id']
    traces = [cxx.signature(unit)]
    total = 0
    for mode, code in [('demo', unit['code']), ('answer', unit['solution']), ('trace', instrument(unit))]:
        exe = build(uid, mode, code, args)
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
    return total, traces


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
    print(args.version, len(units), 'units', flush=True)
    with ThreadPoolExecutor(args.jobs) as pool:
        work = {pool.submit(execute, u, args): uid for uid, u in units.items()}
        for future in as_completed(work):
            uid = work[future]
            try:
                count, traces = future.result()
            except Exception as e:
                errors.append(uid)
                print('FAIL', uid, str(e)[:1250], flush=True)
            else:
                results[uid] = traces
                total += count
                if len(results) % 10 == 0:
                    print(len(results), 'units OK,', total, 'runs', flush=True)
    expected = sum(7 + len(u.get('scenarios', [])) for u in units.values())
    print(f'{len(results)}/{len(units)} units, {total}/{expected} runs, {len(results)*3} traces, failed: {errors}')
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
