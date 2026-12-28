"""Portable per-lesson trace packets for the CodeTree classrooms."""
import base64
import gzip
from hashlib import sha256
import json
from pathlib import Path
import re

HERE=Path(__file__).parent

def demos(data):
    examples={}
    for key,u in data['coursebook'].items():
        examples[key]=dict(id=key,title=u['title'],sources=[u['code']]*3,inputs=u['inputs'],
                           outputs=[o+'\n' for o in u['sample']])
    for key,u in data['lessons'].items():
        examples[key]=dict(id=key,title=u['name'],
                           sources=[u['source'].replace('@x',v) for v in u['inputs']],
                           inputs=u['inputs'],outputs=['\n'.join(o)+'\n' for o in u['cases']])
    return examples

def signature(d):
    body=json.dumps([d[k] for k in ('id','sources','inputs','outputs')],ensure_ascii=False,separators=(',',':'))
    return sha256(body.encode()).hexdigest()

def encode(logs):
    raw=json.dumps(logs,ensure_ascii=False,separators=(',',':')).encode()
    assert not re.search(rb'0x[0-9a-fA-F]{8,}|[A-Za-z]:\\\\|/Users/|/home/|/mnt/|file:///',raw)
    return base64.b64encode(gzip.compress(raw,mtime=0)).decode('ascii')

def decode(packet):
    return json.loads(gzip.decompress(base64.b64decode(packet,validate=True)))

def validate(d,logs):
    assert len(logs)==3
    for i,log in enumerate(logs):
        n=len(d['sources'][i].splitlines())
        assert len(log)>1 and log[0][1]=='enter' and log[-1][1] in ('leave','finish'),(i,len(log),log[0][:2],log[-1][:2])
        stack,objects={},{}
        prev=0
        for j,row in enumerate(log):
            line,op,lane,frames,delta,cursor,hint=row
            assert isinstance(line,int) and 0<line<=n,(i,j,n,line,op)
            assert isinstance(op,str) and isinstance(hint,str) and isinstance(lane,int)
            if frames is not None:stack[lane]=frames
            assert lane in stack,(i,j)
            values=objects.setdefault(lane,{})
            values.update(delta)
            for uid,label,bindings in stack[lane]:
                assert uid>0 and label
                for name,key,mode in bindings:
                    assert name and str(key) in values,(i,j,name,key)
            for k,(name,text,edges,size) in delta.items():
                assert str(k).isdigit() and name and isinstance(text,str) and isinstance(size,int)
                for label,val,child in edges:
                    assert isinstance(label,str) and isinstance(val,str) and isinstance(child,int)
                    assert child<=0 or str(child) in values,(i,j,lane,label,child)
            assert prev<=cursor,(i,j,prev,cursor)
            prev=cursor
        assert prev==len(d['outputs'][i].encode('utf8')),(i,prev,d['outputs'][i])
def build_data(data):
    """No code execution or compiler during a site build. Validate source digests."""
    track=data['track']
    examples=demos(data)
    packets=json.loads((HERE/(track+'.json')).read_text('utf8'))
    assert packets.keys()==examples.keys()
    records={}
    for k,(digest,packet) in packets.items():
        example=examples[k]
        assert signature(example)==digest,f'Record again with checks/step_record.py {track} --only {k} --record'
        validate(example,decode(packet))
        records[k]=packet
    if track=='cpp':
        root=HERE/'parser'
        kit={f.name.split('.')[0]+('-js' if '.js.' in f.name else ''):base64.b64encode(f.read_bytes()).decode('ascii')
             for f in root.glob('*.gz')}
        kit.update(header=(HERE/'capture.hpp').read_text('utf8').replace('#pragma once',''),
                   insert=(HERE/'insert.mjs').read_text('utf8'))
        kit['notices']=''.join('\n'+f.name+'\n'+f.read_text('utf8') for f in sorted(root.glob('*-LICENSE.txt')))
    else:
        kit={'script':(HERE/'capture.py').read_text('utf8')}
    from . import guidance
    return dict(records=records,kit=kit,guides=guidance.complete(track))

def tour(tracks):
    """The two original and two modified programs in the offline guided tour."""
    examples=json.loads((HERE/'tour.json').read_text(encoding='utf8'))
    for name,key,slug,old,new,out in (
        ('python','P01B','list','gate = desk','gate = desk.copy()','2 宇'),
        ('cpp','C01C','ref','int points,','int& points,','38 38')):
        unit=tracks[name]['coursebook'][key]
        for i,sample in enumerate((unit['code'],unit['code'].replace(old,new))):
            run=examples[slug+str(i)]
            assert run['id']==key and run['source']==sample and run['input']==unit['inputs'][0],key
            assert run['frames'][-1]['output']==(out if i else unit['sample'][0]),key
    return json.dumps(examples,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
