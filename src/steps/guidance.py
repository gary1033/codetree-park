"""Teaching cue for a specific point and a separate hands-on experiment per example.
Guide files have fields: lesson | source line[@example[.visit]] | question | why | try.
Examples and visits start at one. Store the matching stop, verified against a
real recording. Never infer the arrival order from a function's line numbers.
"""
from pathlib import Path
from functools import lru_cache
import json,re
from . import decode

HERE=Path(__file__).parent
SIMPLE={'enter','resume','leave','finish','unwind','merge','done','scope','advance'}

def anchor(log,n,visit):
    hits=[i for i,row in enumerate(log) if row[0]==n]
    useful=[i for i in hits if log[i][1] not in SIMPLE]
    return (useful or hits)[visit-1]

@lru_cache(maxsize=2)
def load(track):
    prefix=track[0]
    packets=json.loads((HERE/(track+'.json')).read_text('utf8'))
    result={}
    for path in sorted((HERE/'guides').glob(prefix+'*.psv')):
        for row in path.read_text('utf8').splitlines():
            if not row.strip() or row.startswith('#'):continue
            code,loc,ask,why,experiment=row.split('|')
            assert code not in result and code in packets,(code,path)
            m=re.fullmatch(r'([1-9]\d*)(?:@([1-3])(?:\.([1-9]\d*))?)?',loc)
            assert m,(code,loc)
            n=int(m[1])
            idx=int(m[2] or 1)-1
            visit=int(m[3] or 1)
            assert len(ask)>=9 and len(why)>=30 and len(experiment)>=12 and ask.endswith('？'),(code,row)
            assert all(x==x.strip() and x.count(chr(96))%2==0 for x in [ask,why,experiment]),code
            log=decode(packets[code][1])[idx]
            try:at=anchor(log,n,visit)
            except IndexError as e:
                raise ValueError((code,loc,[(r[0],r[1]) for r in log[:80]])) from e
            result[code]=dict(line=n,index=idx,at=at,ask=ask,why=why,experiment=experiment)
    for col in ('ask','why','experiment'):
        assert len({row[col] for row in result.values()})==len(result),col
    return result

@lru_cache(maxsize=2)
def complete(track):
    result=load(track)
    packets=json.loads((HERE/(track+'.json')).read_text('utf8'))
    assert result.keys()==packets.keys(),(track,len(result),list(packets.keys()-result.keys())[:6])
    return result
