# -*- coding: utf-8 -*-
"""Verify the two exercises in isolation, plus the synthetic records and generator."""
from pathlib import Path
from collections import Counter
import csv,sys,subprocess as sp,uuid,re,os,zipfile
ROOT=Path(__file__).resolve().parents[1]
src=ROOT/'practice'
out=ROOT/'.checks'/'practice'/uuid.uuid4().hex
out.mkdir(parents=True,exist_ok=True)
def run(*command, ok=True):
    p=sp.run(command,cwd=out,capture_output=True,encoding='utf-8',errors='replace',timeout=30,
             env={**os.environ,'PYTHONUTF8':'1'})
    assert (p.returncode==0)==ok, (p.returncode,p.stdout,p.stderr)
    return p.stdout+p.stderr
def compile_cpp(path,stem):
    exe=out/(stem+'.exe')
    log=run('g++','-std=c++20','-Wall','-Wextra','-g',path,'-o',exe)
    assert not log,log
    return exe

def check_data(filename):
    with filename.open(encoding='utf-8',newline='') as f:
        rows=list(csv.DictReader(f,delimiter='\t'))
    seen,good,errors=set(),[],[]
    for row in rows:
        reason=''
        if not re.fullmatch('[1-9][0-9]{0,6}',row['id']) or int(row['id'])>1000000:reason='id'
        elif not re.fullmatch('[a-z]+',row['case']):reason='case'
        elif row['status'] not in ('PASS','FAIL'):reason='status'
        elif not re.fullmatch('[0-9]{1,6}',row['ms']):reason='bad ms' if row['ms'] else 'missing'
        elif row['id'] in seen:reason='duplicate'
        if reason: errors.append(reason)
        else:
            good.append(row)
            seen.add(row['id'])
    return good,errors

if __name__=='__main__':
    for track in ['python','cpp']:
        with zipfile.ZipFile(src/f'CodeTree-{track}.zip') as z:
            assert z.testzip() is None
            for name in z.namelist():
                assert '/' not in name and '\\\\' not in name and ':' not in name and '..' not in name
                assert not name.endswith('.cpp' if track=='python' else '.py')
                path=src/('data' if name in ['dirty.tsv','events.tsv'] else track)/name
                assert z.read(name)==path.read_bytes()
            z.extractall(out/track)
    py=out/'python'/'week01.py'
    cpp=out/'cpp'/'week01.cpp'
    exe=compile_cpp(cpp,'demo')
    show=run(sys.executable,py)
    assert show.count('[[1, 9], [2]]')==3
    assert 'AssertionError' in run(sys.executable,py,'--check',ok=False)
    show=run(exe)
    assert 'size() = 1' in show and 'size() = 2' in show
    assert 'FAIL:' in run(exe,'--check',ok=False)
    print('Initial demos correct. Both TODOs fail for the intended reason.')
    refpy=out/'solved.py'
    refpy.write_text(py.read_text('utf-8').replace('return rows.copy()', 'return [row.copy() for row in rows]'),encoding='utf-8')
    refcpp=out/'solved.cpp'
    refcpp.write_text(cpp.read_text('utf-8').replace('return {};','return rows;'),encoding='utf-8')
    assert 'PASS: 5 cases' in run(sys.executable,refpy,'--check')
    assert 'PASS: 5 cases' in run(compile_cpp(refcpp,'solved'),'--check')
    print('Reference fixes pass 5 Python + 5 C++ cases.')
    clean,errors=check_data(out/'cpp'/'events.tsv')
    dirty,bad=check_data(out/'python'/'dirty.tsv')
    assert not errors and len(clean)==12 and clean==dirty
    assert bad==['missing','bad ms','status','duplicate'],bad
    assert Counter(r['case'] for r in clean if r['status']=='FAIL')=={'login':2,'search':2,'save':1}
    path=out/('generated-'+uuid.uuid4().hex+'.tsv')
    run(sys.executable,out/'python'/'generate.py','1000','--seed','42','--out',path)
    generated,errors=check_data(path)
    assert not errors and len(generated)==1000
    assert 'FileExistsError' in run(sys.executable,out/'python'/'generate.py','2','--out',path,ok=False)
    print('Validated 12/16 sample rows, 4 distinct errors, 5 failures, and 1000 generated rows. Existing output preserved.')
    generate=compile_cpp(out/'cpp'/'generate.cpp','generate')
    cpath=out/'input.tsv'
    run(generate,'1000',cpath)
    generated,bad=check_data(cpath)
    assert len(generated)==1000 and not bad
    old=cpath.read_bytes()
    run(generate,'5',cpath,ok=False)
    assert cpath.read_bytes()==old
    run(generate,'1000',out/'other.tsv')
    assert (out/'other.tsv').read_bytes()==old
    run(generate,'-1',out/'bad.tsv',ok=False)
    assert not (out/'bad.tsv').exists()
    with (out/'cpp'/'points.tsv').open(encoding='utf-8') as f:
        pts=csv.DictReader(f,delimiter='\t')
        rank=sorted((int(x['x'])**2+int(x['y'])**2,x['id']) for x in pts)
    assert rank[:3]==[(0,'A'),(1,'B'),(1,'C')]
    print('C++ generator, exclusive create, deterministic results and C21 search example verified.')
