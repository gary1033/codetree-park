"""Check material teaching claims against the actual classroom states.

No figure snapshots and no learner code are run. Links are checked against
the independently built lesson, handout and Obsidian archives.
"""
from pathlib import Path
from collections import Counter
import re,sys,json,base64,gzip,hashlib
from zipfile import ZipFile
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'src'))
from pathways import make_data
from classroom import attach_lessons
from steps import demos,decode,signature,validate
from steps.sheets import observations,packets,routes,complete,md
from site_config import SITE

def parser_kit():
    """Unpacked releases must match the pinned npm distributions, including MIT notices."""
    root=ROOT/'src/steps/parser'
    page=(ROOT/'docs/cpp.html').read_text(encoding='utf8')
    files={
        'tree-sitter.js':(150999,'d4fc466df6358055253bc4cdaab23cdf84fe00741fa5a4ff56506c06c533da42'),
        'tree-sitter.wasm':(205488,'f38dcc4b43b818f9a0785bc1c6d5611a75ac4cdd428ff3f02757c34ca4e46d7f'),
        'tree-sitter-cpp.wasm':(3434931,'174eb0deb75b2ec7881bcacda9f995648d8e683956e5c2267e69ab6dc503fcbf')}
    assert {f.stem for f in root.glob('*.gz')}==files.keys()
    for key,(size,digest) in files.items():
        raw=(root/(key+'.gz')).read_bytes()
        buf=gzip.decompress(raw)
        assert len(buf)==size and hashlib.sha256(buf).hexdigest()==digest,key
        assert base64.b64encode(raw).decode('ascii') in page,key
    for name,digest in [('tree-sitter-cpp','2e0110e07abef7c2548b26ec9d6969775617ca539a0dc8dbeeb14d6452c711d1'),
                        ('web-tree-sitter','5f9cf9fb6acb1972b35ae29119ce563bb60ec097656bc4b69b9bac2d04c7a147')]:
        license=(root/(name+'-LICENSE.txt')).read_text(encoding='utf8')
        assert hashlib.sha256(license.encode()).hexdigest()==digest,name
        assert json.dumps(license,ensure_ascii=False)[1:-1] in page,name
    print('PASS tree-sitter parser, C++ grammar, MIT notices and bundled bytes')

def track(key):
    return 'python' if key[0]=='P' else 'cpp'

def records(key,case=0):
    return decode(packets(track(key))[key][1])[case]

def cue(key):
    return complete(track(key))[key]

class State:
    def __init__(self,key,index=None):
        guide=cue(key)
        self.stop=guide['at'] if index is None else index
        self.rows=records(key,guide['index'])
        self.row=self.rows[self.stop]
        self.values={}
        for row in self.rows[:self.stop+1]:
            if row[2]!=self.row[2]:continue
            if row[3]!=None:self.stack=row[3]
            self.values.update({int(k):v for k,v in row[4].items()})
        self.ids={name:i for fid,title,names in self.stack for name,i,_ in names}
    def value(self,name):
        return self.values[self.ids[name]][1]
    def member(self,name,*fields):
        no=self.ids[name]
        for field in fields:
            row=next(e for e in self.values[no][2] if e[0]==str(field))
            no=row[2]
        return row[1],no
    def group(self,who):
        return [ref for _,_,names in self.stack for name,ref,_ in names if name==who]

def semantics():
    p=State('P01A')
    assert [p.value(k) for k in ('raw','count','total')]==["'3'",'3','360']
    assert p.row[5]==0
    p=State('P01B')
    assert p.stop==4 and p.ids['desk']==p.ids['gate']
    assert p.value('desk')=='3 項' and State('P01B',p.stop-1).value('gate')=='2 項'
    assert p.member('desk',2)==("'宇'",p.ids['name'])
    p=State('P01C')
    assert p.member('trial',0)==p.member('trial',1)!=p.member('orders',1)
    assert p.member('trial',0,"'qty'")==p.member('trial',1,"'qty'")
    assert p.member('orders',0,"'qty'",0)[0]=='2'
    assert p.member('trial',1,"'qty'",0)[0]=='7'
    p=State('P02A')
    assert p.row[1]=='return' and p.row[6]=='100' and p.row[5]==0
    assert 'amount' not in p.ids and 'rides' in p.ids
    rows=records('P03B')
    visits=[i for i,r in enumerate(rows) if r[1]=='comprehension']
    assert visits and all(State('P03B',i).ids['values']==State('P03B',1).ids['values'] for i in visits)
    assert 'x' not in State('P03B',len(rows)-1).ids
    p=State('PE01B')
    assert [r[6] for r in p.rows if r[1]=='yield']==['5','3','7']
    assert len({State('PE01B',i).stack[-1][0] for i,r in enumerate(p.rows) if r[1] in ('yield','resume')})==1
    assert '命中 1 / 未命中 3' in State('PE02C').value('lookup')
    p=State('PE03A')
    assert p.member('a','sold')[0]=='2' and p.member('b','sold')[0]=='3'
    assert p.member('Booth','price')[0]=='30'
    p=State('PE14B')
    assert State('PE14B',p.stop-1).value('db')=='交易中' and p.value('db')=='目前沒有交易'
    assert State('P18B').member('q','尚未完成')[0]=='1'
    assert State('PE55C').member('new','id')[0]=="'fresh'"

    c=State('C01C')
    assert c.stop==9 and c.ids['points']!=c.ids['balance'] and c.ids['recorded']==c.ids['receipt']
    assert [c.value(n) for n in ('points','balance','receipt','recorded')]==['38','50','38','38']
    assert State('C01C',8).value('recorded')=='0' and 'receipt' not in State('C01C',11).ids
    assert len(set(State('C02A').group('amount')))==2
    c=State('C04B')
    x,y=c.member('ticket','get'),c.member('desk','get')
    assert x[0]==y[0]=='42' and x[1]<0 and y[1]<0 and x[1]!=y[1]
    c=State('C11D')
    assert c.value('right')=='3' and State('C11D',c.stop-1).value('left')=='2' and c.value('left')=='1'
    c=State('CE20A')
    assert c.row[1]=='false' and c.value('i')=='2'
    c=State('C23B')
    assert State('C23B',c.stop-1).member('w','values')[0]=='[1, 2]'
    assert c.member('w','sum')[0]=='3' and c.member('w','values')[0]=='[]'
    c=State('C23D')
    assert c.member('recent','head')[0]=='0' and c.member('recent','ring')[0]=='[3, 2]'
    c=State('CE45D')
    assert c.ids['a']!=c.ids['b'] and c.value('a')==c.value('b')=='owns (2)'
    assert c.member('a','get')==c.member('b','get')
    c=State('CE45D',next(i for i,row in enumerate(c.rows) if row[0]==10 and row[1]=='eval'))
    assert c.member('a','get')==c.member('b','get') and c.member('b','get')[0]=='{pos=3}'
    c=State('CE26B')
    assert any(r[6]=='held' for r in c.rows) and not c.row[6]
    assert c.member('slot','amount')[0]=='-3' and c.member('result','amount')[0]=='0'
    c=State('CE31A')
    assert c.member('buf',0)[0]=="'h'" and c.member('buf',2)[0]=="'_'"
    print('PASS Python/C++ semantics, shared and separate storage, nested writes, scopes, visit numbers')

def archives():
    with ZipFile(ROOT/'docs/CodeTree-Obsidian.zip') as z:
        notes={}
        for filename in z.namelist():
            if not filename.endswith('.md'):continue
            raw=z.read(filename).decode()
            if '## 逐行圖解與記憶體' in raw:
                key=re.search('(?m)^chapter: "([^"]+)"',raw)[1]
                assert key not in notes,key
                notes[key]=raw
        assert len(notes)==792
    for name in ('python','cpp'):
        d=attach_lessons(make_data(name))
        route=routes(d)
        refs=demos(d)
        totals=Counter()
        assert refs.keys()==packets(name).keys()==route.keys()
        with ZipFile(ROOT/'docs/practice'/f'CodeTree-{name}-coursebook.zip') as z:
            sheets={p.split('/')[-2]:z.read(p).decode('utf8') for p in z.namelist() if p.endswith('/lesson.md')}
            assert sheets.keys()==d['coursebook'].keys()
            for key,sample in refs.items():
                digest,packet=packets(name)[key]
                rows=decode(packet)
                validate(sample,rows)
                assert digest==signature(sample)
                totals['runs']+=len(rows)
                totals['events']+=sum(map(len,rows))
                for run in rows:
                    for line,kind,lane,frames,delta,n,hint in run:
                        assert 0<line and n>=0 and len(hint)<=1024
                        assert all(no>0 and name and len(items)<=120 for no,name,items in (frames or []))
                        for label,val,parts,size in delta.values():
                            assert len(label)<=1024 and len(val)<=1024 and len(parts)<=40
                            assert size>=0 if name=='cpp' else size==0
                            assert all(len(k)<=1024 and len(v)<=1024 for k,v,_ in parts)
                g=cue(key)
                i=g['index']
                assert rows[i][g['at']][0]==g['line']
                focus=SITE+name+'.html#'+route[key]+'/trace/'+str(i+1)+'/'+str(g['at']+1)
                text=sample['sources'][i].splitlines()[g['line']-1].strip()
                proof=observations(name,key,d['coursebook'].get(key) or d['lessons'][key])
                assert proof and text,(key,g['line'])
                for raw in [notes.pop(key)]+([sheets[key]] if key in sheets else []):
                    assert raw.count('## 逐行圖解與記憶體')==1,key
                    assert all(v in raw for v in (focus,md(g['ask']),md(g['why']),md(g['experiment']),text)),key
                    assert proof in re.sub(r'(?m)^> ?','',raw),key
        print('PASS',name,len(refs),'units',dict(totals),'course sheets',len(sheets),'and all Obsidian links')
    assert not notes
if __name__=='__main__':
    semantics()
    if '--quick' not in sys.argv:
        parser_kit()
        archives()
