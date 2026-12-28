"""Record the shipped classroom demos only. Never run by the site build.
Examples: python -B -X utf8 checks/step_record.py cpp --only C01A C01C
          python -B -X utf8 checks/step_record.py python --record
"""
import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import statistics
import subprocess
import sys
import time

ROOT=Path(__file__).resolve().parents[1]
SRC=ROOT/'src'
OBS=SRC/'steps'
CACHE=ROOT/'.checks'/'trace-record'
sys.path.insert(0,str(SRC))
from pathways import make_data
from classroom import attach_lessons
from steps import demos,signature,encode,validate

def invoke(argv,stdin='',bad=False,seconds=90):
    result=subprocess.run(argv,cwd=CACHE,capture_output=True,input=stdin.encode(),
                          timeout=seconds,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    out=result.stdout.decode('utf8',errors='replace').replace('\r\n','\n')
    err=result.stderr.decode('utf8',errors='replace').replace('\r\n','\n')
    if result.returncode and not bad:
        short='\n'.join(l[:200] for l in err.splitlines() if l.strip() and 'base64,' not in l)[:1000]
        raise ValueError(f'{argv[0]} returned {result.returncode}\n{short}')
    return out,err,result.returncode

def unpack(log):
    events=[]
    for line in log.split('\n'):
        if not line:continue
        if not line.startswith('\036CT'):
            raise ValueError(line[:180])
        events.append(json.loads(line[3:]))
    return events

def cpp(items,args):
    units={item['id']:item for item in items}
    sources={key+'-'+str(i):code for key,item in units.items() for i,code in enumerate(item['sources']) if i==0 or code!=item['sources'][0]}
    js=ROOT/'checks'/'step_cpp.mjs'
    out,_,_=invoke(['node',str(js)],json.dumps(sources))
    modified=dict(json.loads(line) for line in out.splitlines())
    assert modified.keys()==sources.keys()
    print(len(sources),'source variants, parse warnings',[k for k,v in modified.items() if v['uncertain']],flush=True,file=sys.__stderr__)
    base=['g++','-std=c++20','-pthread','-O0','-Wall','-Wextra','-fmax-errors=6','-DCTV_BATCH']
    version=invoke(['g++','--version'])[0].splitlines()[0]
    print(version,flush=True,file=sys.__stderr__)
    include={}
    for worker in {x['worker'] for x in modified.values()}:
        flags=base+(['-DCTV_WORKERS'] if worker else [])
        header=(OBS/'capture.hpp').read_text('utf8').replace('#pragma once','')
        digest=sha256((version+str(flags)+header).encode()).hexdigest()[:13]
        name=digest+'.hpp'
        (CACHE/name).write_text(header,'utf8',newline='\n')
        if not (CACHE/(name+'.gch')).is_file():
            invoke(flags+['-x','c++-header',name])
        include[worker]=(flags+['-include',name],digest)
    def run(item):
        key=item['id']
        rows=[]
        for i,(text,expected) in enumerate(zip(item['inputs'],item['outputs'],strict=True)):
            result=modified.get(f'{key}-{i}',modified[key+'-0'])
            flags,digest=include[result['worker']]
            source=result['text']
            h=sha256(('verified-2'+source+digest).encode()).hexdigest()[:16]
            path=key+'-'+h
            exe=CACHE/(path+('.exe' if os.name=='nt' else ''))
            if not exe.is_file():
                (CACHE/(path+'.cpp')).write_text(source,'utf8',newline='\n')
                temp=exe.with_name(path+f'-{os.getpid()}.tmp'+exe.suffix)
                o,warnings,_=invoke(flags+[path+'.cpp','-o',temp.name])
                temp.rename(exe)
                if warnings:(CACHE/(path+'.warnings')).write_text(warnings,'utf8')
            answer,err,_=invoke([str(exe)],text+'\n',seconds=12)
            assert answer==expected,(i,answer[:160],expected[:160])
            log=unpack(err)
            rows.append(log)
        return rows
    return run

def python(items,args):
    from steps.capture import record
    if sys.version_info[:2]!=(3,13):raise RuntimeError('Use CPython 3.13')
    def run(item):
        cases=[]
        for i,(text,expected) in enumerate(zip(item['inputs'],item['outputs'],strict=True)):
            code=item['sources'][i]
            events,answer=record(code,text+'\n',item['id']+'.py')
            assert answer==expected,(i,answer[:160],expected[:160])
            cases.append(events)
        return cases
    return run

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('language',choices=['python','cpp'])
    cli.add_argument('--only',nargs='+')
    cli.add_argument('--record',action='store_true')
    cli.add_argument('--jobs',type=int,default=5)
    opts=cli.parse_args()
    # Progress goes to the host's stderr, not the observed example's stdout.
    lang=opts.language
    data=attach_lessons(make_data(lang))
    entries=demos(data)
    items=[entries[k] for k in opts.only] if opts.only else list(entries.values())
    CACHE.mkdir(parents=True,exist_ok=True)
    target=OBS/(lang+'.json')
    old=json.loads(target.read_text('utf8')) if target.is_file() else {}
    values={}
    started=time.monotonic()
    run=(python if lang=='python' else cpp)(items,opts)
    failed=[]
    counts={}
    def work(d):
        k=d['id']
        logs=run(d)
        path=CACHE/(k+'.json')
        path.write_text(json.dumps(logs,ensure_ascii=False,separators=(',',':')),'utf8',newline='\n')
        validate(d,logs)
        return [signature(d),encode(logs)],list(map(len,logs))
    with ThreadPoolExecutor(1 if lang=='python' else opts.jobs) as pool:
        pending={pool.submit(work,d):d['id'] for d in items}
        for f in as_completed(pending):
            k=pending[f]
            try:
                values[k],counts[k]=f.result()
            except BaseException as e:
                import traceback
                print('FAIL',k,repr(e)[:580],flush=True,file=sys.__stderr__)
                (CACHE/(k+'.err')).write_text(traceback.format_exc(),'utf8')
                failed.append(k)
            if (len(values)+len(failed))%25==0:
                print('verified',len(values),'failed',len(failed),'elapsed',round(time.monotonic()-started,1),flush=True,file=sys.__stderr__)
    all_sizes=[v for c in counts.values() for v in c]
    print(len(values),'/',len(items),'passed',len(all_sizes),'runs,',sum(all_sizes),'events, max',max(all_sizes,default=0),
          'median',statistics.median(all_sizes) if all_sizes else 0,'encoded',sum(len(v[1]) for v in values.values()),'failed',failed,flush=True,file=sys.__stderr__)
    if failed:return 1
    if opts.record:
        old.update(values)
        assert set(old)==set(entries)
        text='{\n'+',\n'.join(json.dumps(k)+':'+json.dumps(old[k],separators=(',',':')) for k in entries)+'\n}\n'
        target.write_text(text,'utf8',newline='\n')
    elif old:
        for k in values:assert old[k][0]==values[k][0],k
    return 0

if __name__=='__main__':
    raise SystemExit(main())
