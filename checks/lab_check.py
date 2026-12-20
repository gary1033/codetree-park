# -*- coding: utf-8 -*-
"""Compile/test each exercise from the exact ZIP served to learners."""
from pathlib import Path
import zipfile,sys,subprocess as sp,concurrent.futures as cf,uuid,os
root=Path(__file__).resolve().parents[1]
out=root/'.checks'/'electives'/uuid.uuid4().hex
out.mkdir(parents=True)
def run(c,expect=0):
    r=sp.run(c,cwd=out,capture_output=True,timeout=70,encoding='utf8',errors='replace',env={**os.environ,'PYTHONUTF8':'1'})
    assert r.returncode==expect and not r.stderr,(c,r.returncode,r.stdout,r.stderr)
    return r.stdout

def verify(path):
    answer=path.parent.name=='answers'
    if path.suffix=='.py':
        command=[sys.executable,'-X','utf8','-B',path]
    else:
        exe=path.with_suffix('.exe')
        run(['g++','-std=c++20','-Wall','-Wextra','-Werror','-DNDEBUG',path,'-o',exe])
        command=[exe]
    txt=run(command,0 if answer else 1)
    assert txt.strip().endswith('5/5' if answer else '0/5'),(path,txt)
    assert txt.count('PASS' if answer else 'FAIL')==5,(path,txt)
    return 5
for t,ext in [('python','py'),('cpp','cpp')]:
    with zipfile.ZipFile(root/'practice'/f'CodeTree-{t}-electives.zip') as pack:
        assert len(pack.namelist())==25 and pack.testzip() is None
        assert all(name.endswith('.'+ext) or name=='README.md' for name in pack.namelist())
        assert all(not Path(k).is_absolute() and '..' not in Path(k).parts for k in pack.namelist())
        pack.extractall(out/t)
    programs=sorted((out/t).rglob('*.'+ext))
    assert len(programs)==24
    with cf.ThreadPoolExecutor(3) as pool:
        assert sum(pool.map(verify,programs))==120
    print(t, '12 starters flagged, 12 reference solutions pass all 60 cases')
