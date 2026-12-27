"""Original short lessons and deterministic, independently runnable examples."""
import json,hashlib,re
from catalog import ROOT,rows
from playground import prepare

HERE=ROOT/'src'

def expand(lesson,value):
    return lesson['source'].replace('@x',value)

def digest(lesson):
    return hashlib.sha256((lesson['source']+str(lesson['inputs'])).encode()).hexdigest()[:16]

def lessons(track):
    path=HERE/('lessons-'+track+'.txt')
    result={}
    for raw in path.read_text(encoding='utf-8-sig').split('@@ ')[1:]:
        header,explain,ask,exercise,*program=raw.rstrip().splitlines()
        key,name,knob,inputs,*includes=header.split('|')
        inputs=inputs.split(',')
        assert len(set(inputs))==len(inputs)==3 and key not in result,key
        assert key[0]==('P' if track=='python' else 'C') and len(explain)>=38 and len(ask)>4,key
        transfer,solution=exercise.split('|')
        assert len(solution)>12,key
        if track=='cpp':
            headers=['#include <'+h+'>' for h in ['iostream',*includes[0].split()]]
            pos=program.index('---')+1 if '---' in program else 0
            support=program[:pos-1] if pos else []
            program=headers+['using namespace std;','']+support+['int main() {']+['    '+line if line else '' for line in program[pos:]]+['}']
        code,steps=[],[]
        for line in program:
            part,math,detail=line.partition(' #> ')
            code.append(part.rstrip())
            if math:steps.append([len(code),detail.strip()])
        assert len(steps)==3 and all(len(s[1])>6 for s in steps), (key,steps)
        source='\n'.join(code)+'\n'
        assert '@x' in source,key
        result[key]=dict(name=name,knob=knob,inputs=inputs,explain=explain,ask=ask,transfer=transfer,solution=solution,source=source,steps=steps)
    return result

def checkpoints():
    bank={}
    for code,question,answer,b,c,reason in rows('core-checks.psv'):
        assert re.fullmatch(r'[PC][0-9]{2}',code) and code not in bank
        assert len(set([answer,b,c]))==3 and len(reason)>18,code
        # Keep option positions stable across rebuilds and progress exports.
        slot=int(hashlib.sha256(code.encode('ascii')).hexdigest()[:8],16)%3
        choices=[b,c]
        choices.insert(slot,answer)
        bank[code]=dict(question=question,choices=choices,correct=slot,reason=reason)
    assert len(bank)==48
    return bank

def reading_cases(d):
    """One worked application per chapter, with a checked reading from its own bibliography."""
    refs={d['prefix']+format(w['n'],'02d'):w['refs'] for w in d['weeks']}
    refs.update({t['code']:t['refs'] for t in d['atlas']['topics']})
    notes={}
    for k,ref,title,body,verify in rows('cases-'+d['track']+'.psv'):
        assert k not in notes and ref in refs[k] and d['res'][ref]['kind']!='影片',(k,ref)
        assert len(body)>54 and len(verify)>30 and all(s.count(chr(96))%2==0 for s in [body,verify]),k
        notes[k]=dict(ref=ref,title=title,body=body,verify=verify)
    assert set(notes)==set(refs) and len(set(a['title'] for a in notes.values()))==len(notes)
    return notes

def attach_lessons(d):
    sections=lessons(d['track'])
    recorded=json.loads((HERE/('outputs-'+d['track']+'.json')).read_text(encoding='utf-8-sig'))
    assert len(sections)==84 and sections.keys()==recorded.keys()==d['trails']['stations'].keys()
    assert len(set(s['name'] for s in sections.values()))==len(sections)
    questions=checkpoints()
    notes=reading_cases(d)
    players=json.loads((HERE/'players.json').read_text(encoding='utf8'))
    for k,s in sections.items():
        player=players[k]
        assert len(player)==4 and re.fullmatch(r'[A-Za-z0-9_-]{11}',player[0]) and all(player),k
        assert all(a and len(a) <= 64 for a in s['inputs']) and s['source'].count('@x'),k
        s['video']=player
        s['reading']=notes[k]
        if len(k)==3:s['prompt']=questions[k]
        fingerprint,*cases=recorded[k]
        assert digest(s)==fingerprint and len(cases)==3 and all(len(x)==3 for x in cases),k
        assert len(set(x[-1] for x in cases))>1,k
        s['cases']=cases
        s['editor']=prepare(k,s)
    if d['track']=='python':
        from intensive import guides, load_walks
        notes=guides(sections)
        walks=load_walks(sections)
        assert notes.keys()==sections.keys(), notes.keys() ^ sections.keys()
        for key,guide in notes.items():
            sections[key]['guide']=guide
            sections[key]['walks']=walks[key]
    d['lessons']=sections
    if d['track']=='python':
        import coursebook as graded
    else:
        import cpp_coursebook as graded
    from pathways import uri
    d['coursebook']=graded.curriculum(d)
    if d['track']=='cpp':
        from cpp_workshops import connection
        from cpp_syntax import annotate
        d['workshops'] = connection(d['coursebook'])
        d['cppSyntax'] = annotate(d['coursebook'])
        d['syntaxIndex'] = uri(graded.SYNTAX)
    d['courseIndex']=uri(graded.INDEX)
    d['courseLevels']=graded.LEVELS
    d['courseWalks']=graded.recorded_walks(d['coursebook'])
    for unit in d['coursebook'].values():
        unit['uri']=uri(graded.note_name(unit))
        unit.pop('watches',None)
    return d
