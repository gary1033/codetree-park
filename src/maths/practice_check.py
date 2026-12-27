"""執行解壓後自己編輯的數學島練習。"""
from pathlib import Path
import argparse
import csv
import math
import re
import subprocess
import sys
import tempfile


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('unit', help='課號，例如 M01A 或 MR16')
    parser.add_argument('language', choices=['python','cpp'])
    parser.add_argument('--compiler', default='g++')
    parser.add_argument('--reference',action='store_true',help='改用隨附的參考解')
    args=parser.parse_args()
    k=args.unit.upper()
    root=Path(__file__).resolve().parent
    if not re.fullmatch(r'M(?:\d{2}[ABCD]|R\d{2})', k) or not (root/k/'cases.tsv').is_file():
        parser.error('請檢查課號。')
    cpp=args.language=='cpp'
    file=root/k/(('answer' if args.reference else 'starter')+('.cpp' if cpp else '.py'))
    ok=True
    with tempfile.TemporaryDirectory() as tmp:
        cmd=[sys.executable,'-B','-X','utf8',str(file)]
        if cpp:
            binary=Path(tmp)/'exercise.exe'
            compile_cmd=[args.compiler,'-std=c++20','-O2',str(file),'-o',str(binary)]
            if Path(args.compiler).name.lower() in ('cl','cl.exe'):
                compile_cmd=[args.compiler,'/nologo','/EHsc','/utf-8','/std:c++20','/O2',str(file),'/Fe:'+str(binary)]
            subprocess.run(compile_cmd,cwd=tmp,check=True,timeout=60)
            cmd=[str(binary)]
        with (root/k/'cases.tsv').open(encoding='utf8') as f:
            for i,row in enumerate(csv.DictReader(f,delimiter='\t'),1):
                stdin=row['stdin']
                run=subprocess.run(cmd,cwd=file.parent,text=True,input=stdin+'\n',encoding='utf8',
                                   errors='replace',capture_output=True,timeout=10)
                got=run.stdout.strip()
                passed=bool(run.returncode==0 and re.fullmatch(r'[-+]?(?:[0-9]+\.?[0-9]*|\.[0-9]+)(?:[eE][+-]?[0-9]+)?',got)
                            and math.isclose(float(got),float(row['stdout']),rel_tol=5e-10,abs_tol=5e-11))
                print(f"{i} {'通過' if passed else '待修正'}　輸入 {stdin}　預期 {row['stdout']}　實際 {got or '（空）'}")
                if run.stderr: print(run.stderr.rstrip())
                ok &= passed
    return 0 if ok else 1


if __name__=='__main__':
    try: sys.exit(main())
    except (OSError, subprocess.SubprocessError) as error:
        sys.exit('執行失敗，請檢查檔案、編譯器或是否逾時。\n'+str(error))
