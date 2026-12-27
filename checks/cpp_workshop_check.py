"""Build portable C++ projects twice. Require the original to pass and the one-edit variant to fail in a test."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import os
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'src'))
from cpp_workshops import portable_projects


def verify(spec):
    name, p, compiler = spec
    exe = 'verify.exe' if os.name == 'nt' else 'verify'
    flags = (['/std:c++20','/nologo','/utf-8','/W4','/EHsc','/permissive-','/Fe:'+exe] if compiler=='cl'
             else ['-std=c++20','-Wall','-Wextra','-pedantic','-pthread','-o',exe])
    sources = [file for file in p['files'] if file.endswith('.cpp')]
    reports = []
    with TemporaryDirectory(prefix='ct-lab-') as temp:
        for bad in (False,True):
            # A just-terminated Windows binary can still be locked during a rapid rebuild.
            # Separate directories also rule out stale objects in a multi-file project.
            root = Path(temp) / ('modified' if bad else 'original')
            root.mkdir()
            f = p['fault']
            for file, text in p['files'].items():
                if bad and file == f['file']:
                    text = text.replace(f['before'],f['after'],1)
                (root/file).write_text(text,encoding='utf-8',newline='\n')
            process = subprocess.run([compiler, *flags, *sources], cwd=root, capture_output=True,
                                     timeout=100,encoding='utf-8',errors='replace')
            log = (process.stdout+process.stderr).strip()
            if process.returncode:
                return f'FAIL {name} compile bad={bad} {log[:1600]}'
            if process.stderr or 'warning ' in process.stdout:
                reports.append('WARN '+log[:400])
            # A build error, signal, exception or timeout is not a successful negative test.
            r = subprocess.run([str(root/exe)],cwd=root, input='',capture_output=True,timeout=25,
                               encoding='utf-8',errors='replace')
            if r.returncode != int(bad) or (bad and 'FAIL' not in r.stderr) or (not bad and (r.stderr or not r.stdout)):
                return f'FAIL {name} fault={bad} code={r.returncode} {r.stdout[:500]} {r.stderr[:200]}'
            reports.append(repr((r.stderr if bad else r.stdout).strip()[:220]))
    return f"OK {p['entry']} {name}: "+' / '.join(reports)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--only', nargs='+')
    parser.add_argument('--compiler', choices=['g++','clang++','cl'], default='g++')
    parser.add_argument('--jobs', type=int, default=3)
    args = parser.parse_args()
    assert shutil.which(args.compiler), args.compiler
    all_labs = portable_projects()
    selected = [(k,p,args.compiler) for k,p in all_labs.items() if not args.only or p['entry'] in args.only or k in args.only]
    assert selected and (not args.only or len(selected)==len(args.only))
    failures = []
    with ThreadPoolExecutor(max_workers=args.jobs) as pool:
        for message in pool.map(verify,selected):
            print(message, flush=True)
            if message.startswith('FAIL'):
                failures.append(message.split()[1])
    print(args.compiler,len(selected),'projects, positive and negative tests, failures:', failures)
    return int(bool(failures))


if __name__ == '__main__':
    raise SystemExit(main())
