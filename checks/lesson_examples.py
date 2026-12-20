"""Run each published example with all three inputs. Only --record writes new results."""
from pathlib import Path
from tempfile import TemporaryDirectory
import os,sys,json,subprocess as sp,re
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'src'))
from classroom import lessons,digest,expand,HERE

def run(args,work,timeout=75):
    r=sp.run(args,cwd=work,encoding='utf-8',errors='replace',capture_output=True,timeout=timeout,
             env={**os.environ,'PYTHONUTF8':'1','PYTHONDONTWRITEBYTECODE':'1'})
    if r.returncode or r.stderr:
        raise RuntimeError(' '.join(map(str,args))[:220]+'\n'+r.stderr[:1500]+'\n'+r.stdout[:350])
    return r.stdout.strip('\n').splitlines()

def python_jobs(data,work):
    for k,lesson in data.items():
        for x in lesson['inputs']:
            path=work/(k+'.py')
            path.write_text(expand(lesson,x),encoding='utf8')
            yield k,x,run([sys.executable,'-I','-X','utf8','-B',path],work,15)

def cpp_jobs(data,work,solo):
    # Small batches keep memory usage bounded. Every translation unit can also
    # be compiled and executed standalone with --solo (one build per input).
    items=[(k,x,expand(l,x)) for k,l in data.items() for x in l['inputs']]
    size=1 if solo else 24
    for j in range(0,len(items),size):
        chunk=items[j:j+size]
        if solo:body=chunk[0][2]
        else:
            includes=sorted(set(q for _,_,src in chunk for q in src.splitlines() if q.startswith('#include')))
            parts=['\n'.join(includes)]
            calls=[]
            for i,(key,x,src) in enumerate(chunk):
                unit='\n'.join(q for q in src.splitlines() if not q.startswith('#include'))
                unit=unit.replace('int main() {','void demo() {')
                # Distinct names keep C-linkage demonstrations independent in a batch.
                for name in re.findall(r'extern "C"\s+\w+\s+(\w+)\(',unit):
                    unit=re.sub(r'\b'+name+r'\b',f'{name}_case{i}',unit)
                parts.append(f'namespace chapter{i} {{\n{unit}\n}}')
                calls.append(f'  {{ auto flags=std::cout.flags(); auto prec=std::cout.precision(); chapter{i}::demo(); std::cout.flags(flags); std::cout.precision(prec); }}')
            body='\n'.join(parts+['int main() {',*calls,'}'])
        source=work/'chapter.cpp'
        source.write_text(body,encoding='utf8')
        try:
            run(['g++','-std=c++20','-Wall','-Wextra','-Werror','-O0','-pthread',source,'-o',work/'chapter.exe'],work,150)
            output=run([work/'chapter.exe'],work,15)
            assert len(output)==len(chunk)*3,output
        except Exception:
            print('Batch starting at',chunk[0][:2],flush=True)
            raise
        for i,(key,x,_) in enumerate(chunk):
            yield key,x,output[3*i:3*i+3]

def verify(track):
    data=lessons(track)
    path=HERE/('outputs-'+track+'.json')
    output={k:[digest(v)] for k,v in data.items()}
    with TemporaryDirectory(prefix='codetree-examples-') as tmp:
        jobs=python_jobs(data,Path(tmp)) if track=='python' else cpp_jobs(data,Path(tmp),'--solo' in sys.argv)
        for code,x,lines in jobs:
            assert len(lines)==3 and all(v.strip() and v==v.strip() and len(v)<88 for v in lines),(code,x,lines)
            output[code].append(lines)
    for k,v in output.items():
        assert len(v)==4 and len(set(case[-1] for case in v[1:]))>1,(k,v)
    if '--record' in sys.argv:
        path.write_text('{\n'+',\n'.join('  '+json.dumps(k)+': '+json.dumps(v,ensure_ascii=False) for k,v in output.items())+'\n}\n',encoding='utf8',newline='\n')
    else:
        previous=json.loads(path.read_text(encoding='utf-8-sig'))
        assert len(data)==84 and output==previous, [k for k in output if output[k]!=previous.get(k)]
    print('OK',track,len(data),'programs,',len(data)*3,'executions,',len(data)*9,'observations')

if __name__=='__main__':
    for name in ['python','cpp']:
        if '--'+name in sys.argv or not set(sys.argv).intersection({'--python','--cpp'}):verify(name)
