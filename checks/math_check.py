"""Verify published course/notes/pack parity. Exercise trusted locally built check.py only with --run."""
import argparse
import csv
import io
import math
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory
from reader_sources import public_notes, reader_targets
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / 'docs'
sys.path.insert(0, str(ROOT/'src'))
from maths import catalog, equal, LEVELS
from maths.markup import text, display, proof
from maths.typesetting import glossary
from maths.links import make_guides, unit_guides

SITE = 'https://gary1033.github.io/codetree-park/'
PACK = DOCS / 'practice/CodeTree-math.zip'
LANGS = {'python':'py', 'cpp':'cpp'}


def read_model(name):
    page = (DOCS / (name+'.html')).read_text(encoding='utf8')
    key = 'MATH' if name=='math' else 'DATA' if name in LANGS else 'COURSE'
    return json.JSONDecoder().raw_decode(page.split('const '+key+'=',1)[1])[0]


def verify_courses(m):
    units,regions,programs=m['units'],m['regions'],m['courses']
    assert not m['pack'] and m['online']==SITE+'math.html' and m['levels']==LEVELS
    expected_zones,expected=catalog()
    assert make_guides(regions)==m['guides'] and m['symbols']==glossary()
    steps=[s for u in units.values() for s in u['steps']]
    assert len(steps)==len({s['why'] for s in steps})==len({s['look'] for s in steps})
    notes=[v for s in steps for v in s['notes']]
    assert len(steps)>=669 and sum(len(s['lines']) for s in steps)==len(notes)==len(set(notes))>=1685
    assert len(regions)==len(expected_zones)==16 and len(units)==len(expected)==208
    assert [k for z in regions for k in z['ids']]==list(units)==list(expected)
    assert len({z['family'] for z in regions})==4 and len({t for z in regions for t in z['topics']})==48
    assert sum(u['minutes'] for u in units.values())==232*60
    for field in ['lead','title','example','trap','teach','task']:
        assert len({u[field] for u in units.values()})==208,field
    for z,original in zip(regions,expected_zones,strict=True):
        assert {k:v for k,v in z.items() if k!='uri'}=={k:v for k,v in original.items() if k!='uri'}
        assert ''.join(units[k]['level'] for k in z['ids'])=='ABCD'*3+'R'
        assert len(m['sources'][z['id']])>=3
        for title,url,why in m['sources'][z['id']]:
            assert title and url.startswith('https://') and why
        assert {programs[k]['track'] for k in m['pairs'][z['id']]}==set(LANGS)
        for k in m['pairs'][z['id']]:
            assert set(programs[k]['math']).intersection(z['ids'])
    seen=set()
    for lang,n in [('python',270),('cpp',354)]:
        payload=read_model(lang)
        book=payload['coursebook']
        assert len(book)==n and payload['runtime']==m['runners'][lang]
        assert not seen.intersection(book)
        seen.update(book)
        links={}
        for k,u in book.items():
            dest=programs[k]
            assert dest['track']==lang and all(u[f]==dest[f] for f in ['title','area','topic','prior','minutes'])
            if 'example' in dest:assert dest['example']==[u['inputs'][0],u['answers'][0]]
            if dest['math']:links[k]=[[key,units[key]['title']] for key in dest['math']]
        assert links==payload['mathLinks']
        print(lang,len(book),'lessons,',len(links),'bridged,',sum(map(len,links.values())),'math links')
    for track in ('git','sql','web','cpu','os','net','algo','ml'):
        payload=read_model(track)
        book=payload['units']
        assert len(book)==40 and not seen.intersection(book)
        seen.update(book)
        topics={a['id']:a['topic'] for a in payload['areas']}
        for k,u in book.items():
            dest=programs[k]
            assert dest['track']==track and dest['math']==[]
            assert all(u[f]==dest[f] for f in ['title','area','prior','minutes']),k
            assert dest['topic']==(topics[u['area']] if track=='git' else u['topic'])
        print(track,len(book),'planner entries match the published lessons')
    assert seen==set(programs) and len(seen)==944 and len(m['plans'])==16
    groups=[{'M','P','C'}]*8+[{'S','P'},{'W','S','G'},{'H','C'},
                               {'O','H'},{'N','W'},{'D','P','C'},{'L','P'},{'O','N','D','L'}]
    assert m['plans'][15][1]==[f'{letter}{i:02}' for letter in 'ONDL' for i in range(1,41)]
    assert sum(programs[k]['minutes'] for k in m['plans'][15][1])==4000
    for (name,goals),letters in zip(m['plans'],groups,strict=True):
        assert name and {k[0] for k in goals}==letters
        assert all(k in units or k in programs for k in goals)
    for k,u in units.items():
        for name,v in expected[k].items():
            if name!='uri':assert v==u[name],(k,name)
        assert len(u['steps'])>=3 and len({s['title'] for s in u['steps']})==len(u['steps']),k
        for index,step in enumerate(u['steps']):
            assert step['title'] and len(step['why'])>=36 and len(step['look'])>=9,k
            assert 2<=len(step['lines'])<=6 and all(step['lines']),(k,index)
            assert len(step['lines'])==len(step['notes']) and all(len(note)>=10 for note in step['notes']),(k,index)
            assert step['point']!=u['steps'][index-1]['point'],(k,index)
            assert all(m['symbols'][i] for i in step['terms']),k
        assert len(u['questions'])==2 and all(len(set(q['options']))==3 and q['answer'] in range(3)
            and q['why'] for q in u['questions']),k
        assert len(u['milestones'])==(3 if u['level'] in 'DR' else 0)
        assert len(u['inputs'])==len(set(u['inputs']))==len(u['answers'])==4,k
        for lang in LANGS:
            assert 'TODO' in u['stub'][lang] and 'TODO' not in u['code'][lang]
        assert len(u['grid'])==math.prod(p['hi']-p['lo']+1 for p in u['params'])
    print('PASS',len(units),'original units,',sum(len(u['steps']) for u in units.values()),'derivation steps,',len(notes),'annotated formulas,',
          sum(len(u['grid']) for u in units.values()),'interactive points')


def check_pack(m):
    notes={name:text for name,text in public_notes().items() if name.startswith('數學島/')}
    targets=reader_targets(notes)
    assert len(notes)==226 and all(targets.get(x['uri']) in notes for x in [m,*m['regions']])
    with ZipFile(PACK) as pack:
        assert pack.testzip() is None
        assert len(pack.namelist())==len(set(pack.namelist()))==1250
        assert 'CodeTree-math/README.md' in pack.namelist()
        assert pack.read('CodeTree-math/check.py')==(ROOT/'src/maths/practice_check.py').read_text('utf8').encode()
        counts={}
        for k,u in m['units'].items():
            prefix='CodeTree-math/'+k+'/'
            def read(path):
                return pack.read(prefix+path).decode('utf8')
            guide=read('README.md')
            note=notes[targets[u['uri']]]
            for g in unit_guides(m,u):
                zone=notes[targets[m['regions'][int(u['area'])-1]['uri']]]
                for field in ('question','solution','meaning','scope'):
                    assert text(g[field]) in guide and text(g[field]) in zone,(k,field)
                assert display(g['tex']) in guide and display(g['tex']) in zone,(k,g['key'])
                if u['group']:
                    assert display(g['tex']).replace('\n','\n> ') in note and '#guide/'+g['area']+'/'+g['key'] in note
            for suffix in ['', '/proof','/lab','/task/python','/task/cpp']:
                assert '('+SITE+'math.html#learn/'+k+suffix+')' in note,(k,suffix)
            assert note.count(']- 查看解釋')==guide.count('核對答案與理由')==2
            assert (SITE+'math.html#learn/'+k+'/lab') in guide
            for v in [u['lead'],u['assume'],u['teach'],u['example'],u['trap'],u['task'],*u['milestones']]:
                assert text(v) in guide and text(v) in note,(k,v)
            copy='\n\n'.join(proof(u,SITE+'math.html'))
            for page in (note,guide):
                assert copy in page,(k,'proof mismatch')
                for i,s in enumerate(u['steps'],1):
                    assert '#learn/'+k+'/proof/'+str(i)+')' in page
                    assert s['title'] in page and text(s['why']) in page and text(s['look']) in page,k
                    for tex,reason in zip(s['lines'],s['notes'],strict=True):
                        assert display(tex)+'\n\n'+text(reason) in page,(k,tex)
                for q in u['questions']:
                    assert all(text(s) in page for s in [q['q'],q['why'],*q['options']]),k
            for t,ext in LANGS.items():
                assert read('answer.'+ext)==u['code'][t] and read('starter.'+ext)==u['stub'][t],(k,t)
            tests=list(zip(u['inputs'],u['answers'],strict=True))
            for scenario in u.get('scenarios',[]):
                for page in (note,guide):
                    assert text(scenario['title']) in page and text(scenario['why']) in page
                tests.append((scenario['stdin'],scenario['stdout']))
            rows=list(csv.DictReader(io.StringIO(read('cases.tsv')),delimiter='\t'))
            assert [(r['stdin'],r['stdout']) for r in rows]==tests
            assert len({x for x,y in tests})==len(tests)
            for stdin,value in tests:
                index=0
                for n,p in zip(map(int,stdin.split()),u['params'],strict=True):
                    assert p['lo']<=n<=p['hi']
                    index=index*(p['hi']-p['lo']+1)+n-p['lo']
                assert equal(value,u['grid'][index]),(k,stdin)
            counts[k]=len(tests)
        assert sum(counts.values())==1023 and sum(n>4 for n in counts.values())==64
        print('PASS 226 notes/map, 1250 practice files, 1023 cases (191 additional project cases)')
        return counts


def exercise(counts,run,compiler):
    with TemporaryDirectory() as temp,ZipFile(PACK) as z:
        # Only unpack the local package after validating its file set and source above.
        z.extractall(temp)
        root=Path(temp)/'CodeTree-math'
        for lang in LANGS if run=='both' else [run]:
            def command(unit):
                return [sys.executable,'-B','-X','utf8','check.py',unit,lang,'--compiler',compiler]
            def check(args):
                return subprocess.run(args,cwd=root,timeout=180,encoding='utf8',capture_output=True,errors='replace')
            fail=check(command('M01A'))
            assert fail.returncode==1 and '待修正' in fail.stdout,(lang,fail.stderr)
            total=0
            for i,(k,n) in enumerate(counts.items(),1):
                result=check(command(k)+['--reference'])
                assert result.returncode==0 and result.stdout.count('通過')==n,(lang,k,result.stdout,result.stderr)
                total+=n
                if not i%13 or i==len(counts): print(lang,k,'cumulative',total,'PASS',flush=True)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--run',choices=['python','cpp','both'],help='Execute locally built answer files')
    parser.add_argument('--compiler',default='g++')
    parser.add_argument('--all',action='store_true',help='Run all exercise files instead of representative areas')
    args=parser.parse_args()
    m=read_model('math')
    verify_courses(m)
    counts=check_pack(m)
    if args.run:
        selected=counts if args.all else {k:counts[k] for k in ['M01A','M07D','MR03','M31D','M40B','MR16']}
        exercise(selected,args.run,args.compiler)


if __name__=='__main__':
    main()
