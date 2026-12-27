"""Compare the complete C++ grid with the Python grid, plus handwritten answer keys."""
import argparse
import itertools
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

BASE=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(BASE/'src'))
from maths import ROOT, catalog, read_file, equal

def grid_test(units,compiler):
    programs=[]
    expected=[]
    header=''
    for u in units:
        source=u['code']['cpp']
        pre,solve=source.split('using namespace std;',1)
        if not header:header=pre
        assert header==pre
        solve=solve.split('int main()')[0]
        loops=''.join(f"for (int {p['var']}={p['lo']}; {p['var']}<={p['hi']}; ++{p['var']})\n" for p in u['params'])
        args=', '.join(p['var'] for p in u['params'])
        programs.append(f"""namespace {u['id']} {{
using namespace std;
{solve}
void check() {{
{loops}   cout << solve({args}) << '\\n';
}}
}}
""")
        ranges=[range(p['lo'],p['hi']+1) for p in u['params']]
        expected.extend((u['id'],point,n) for point,n in zip(itertools.product(*ranges),u['grid'],strict=True))
    calls='\n'.join(u['id']+'::check();' for u in units)
    body=header+'\n'+'\n'.join(programs)+'\nint main(){std::cout<<std::setprecision(16);\n'+calls+'\n}\n'
    with TemporaryDirectory(prefix='math-grid-') as tmp:
        Path(tmp,'cases.cpp').write_text(body,encoding='utf8')
        cmd=[compiler,'-std=c++20','-Wall','-Wextra','-Werror=return-type','cases.cpp','-o','grid.exe']
        if Path(compiler).name in ('cl','cl.exe'):
            cmd=[compiler,'/nologo','/EHsc','/utf-8','/std:c++20','cases.cpp','/Fe:grid.exe']
        subprocess.run(cmd,cwd=tmp,check=True)
        actual=subprocess.check_output([str(Path(tmp,'grid.exe'))],text=True,cwd=tmp,timeout=90).splitlines()
    errors=[(*row,value) for row,value in zip(expected,actual,strict=True) if not equal(row[-1],value)]
    assert not errors,(len(errors),errors[:12])
    samples=sum(len(u['inputs'])+len(u.get('scenarios',[])) for u in units)
    print(f'{len(units)} units, {samples} author checks, {len(expected)} Python/C++ points agree.')

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--compiler',default=shutil.which('g++') or 'cl')
    parser.add_argument('--areas',nargs='+',type=int,help='Select regions for a focused authoring check')
    args=parser.parse_args()
    if args.areas:
        units=[u for n in args.areas for u in read_file(ROOT/f'{n:02}.ctm')]
    else:
        regions,all_units=catalog()
        assert len(all_units)==208 and len(regions)==16
        units=list(all_units.values())
    grid_test(units,args.compiler)
