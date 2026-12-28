"""Build the practice index from the observation the learner will actually reach."""
from collections import defaultdict, Counter
import json
import re
from .sheets import brief, complete, packets, routes, observations, decode

START={
    'python':('P01A','P05A','P04A','P03A','P02A','P01B','P01C','P05B'),
    'cpp':('C01A','C01B','C03A','C02A','C03B','C01C','C04A','C04B')
}

def witnesses(log,stop,cpp):
    """Classify the selected stop, never the title or a keyword in the example."""
    line,op,lane,_,_,cursor,_=log[stop]
    frames,objects=[],{}
    for row in log[:stop+1]:
        if row[2]!=lane:continue
        if row[3] is not None:frames=row[3]
        objects.update(row[4])
    tags={}
    if len(log)<=15:
        tags['short']=f'這組範例共 {len(log)} 步，可以從頭走一遍。'
    if op in ('true','false','continue','break','catch','exception'):
        tags['branch']='先找這一步的條件或例外，再看程式接下來會去哪一行。'
    visit=sum(r[0]==line and r[1]==op and r[2]==lane for r in log[:stop+1])
    if visit>1:
        tags['repeat']=f'同一條執行緒在第 {line} 行第 {visit} 次走到這個動作。看看上次留下的值。'
    if len(frames)>1:
        tags['stack']=f'呼叫堆疊有 {len(frames)} 層。點一層，只看那次呼叫裡的名字。'
    if cursor>log[stop-1][5]:
        tags['output']='這一步有新輸出。先猜印出什麼，再核對換行和空格。'
    names=defaultdict(list)
    targets=defaultdict(list)
    for fid,caller,items in frames:
        for name,num,flag in items:
            kind,val,parts,_=objects[str(num)]
            if not cpp and kind in ('int','bool','str','NoneType','float','bytes','complex'):continue
            names[num].append(name)
            if cpp and val.startswith('owns'):
                for prop,_,pid in parts:
                    if prop=='get' and pid<0:targets[-pid].append(name)
    for table,mark in ((names,'S' if cpp else 'O'),(targets,'R')):
        for n,group in table.items():
            unique=list(dict.fromkeys(group))
            if len(unique)>=2:
                tags['shared']=f'{unique[0]} 和 {unique[1]} 同時連到 {mark}{n}。順著圖上的編號找共用的地方。'
                return tags
    if not cpp:
        # Strings or equal numbers may be interned. Only use shared mutable
        # children with distinct list positions for this particular exercise.
        for num,group in reversed(names.items()):
            kind,_,parts,_=objects[str(num)]
            if kind not in ('list','tuple'):continue
            seen={}
            for idx,_,ref in parts:
                if ref<=0 or objects[str(ref)][0] not in ('list','dict','set'):continue
                if ref in seen:
                    tags['shared']=f'{group[0]}[{seen[ref]}] 和 {group[0]}[{idx}] 連到同一個 O{ref}。展開內層物件，對照兩個索引。'
                    return tags
                seen[ref]=idx
    return tags


def before(log,stop,cpp,statement):
    """Show a few relevant names on the previous screen, never future values."""
    lane=log[stop-1][2]
    objects,frames={},[]
    for _,_,thread,stack,delta,_,_ in log[:stop]:
        if thread==lane:
            objects.update(delta)
            if stack is not None:frames=stack
    names=[]
    keys=set(re.findall(r'\w+',statement))
    calls=Counter(caller for _,caller,_ in frames)
    for fid,caller,refs in reversed(frames):
        count=Counter(name for name,_,_ in refs)
        for name,num,_ in reversed(refs):
            prefix='' if caller in ('<module>','main') else caller+'.'
            if calls[caller]>1:prefix=caller+' #'+str(fid)+'.'
            suffix='（內層）' if count[name]>1 else ''
            count[name]-=1
            names.append((name,num,prefix+name+suffix))
    targets={num for name,num,_ in names if name in keys}
    items=[]
    for name,num,label in sorted(names,key=lambda s:(s[1] not in targets,s[0] not in keys)):
        value=brief(objects[str(num)],cpp)
        if len(value)>64:value=value[:63]+'…'
        items.append([label,('S' if cpp else 'O')+str(num),value])
        if len(items)==6:break
    return items

def catalog(tracks):
    data={}
    for track,first in START.items():
        t=tracks[track]
        paths=routes(t)
        guides=complete(track)
        cards=[]
        assert len(set(first))==8 and all(s in guides for s in first)
        for key,guide in guides.items():
            u=t['coursebook'].get(key) or t['lessons'][key]
            group,stop=guide['index'],guide['at']
            log=decode(packets(track)[key][1])[group]
            source=u.get('code') or u['source'].replace('@x',u['inputs'][group])
            excerpt=observations(track,key,u)
            assert stop>0 and excerpt.startswith('~~~text\n') and excerpt.endswith('\n~~~')
            assert log[stop][0]==guide['line']
            line=source.splitlines()[guide['line']-1].strip()
            cards.append(dict(
                id=key,title=u.get('title') or u['name'],path=paths[key],
                input=u['inputs'][group],statement=line,before=before(log,stop,track=='cpp',line),
                switched=log[stop-1][2]!=log[stop][2],
                count=len(log),facts=excerpt[8:-4],tags=witnesses(log,stop,track=='cpp'),
                **guide))
        assert len(cards)==len(paths)
        data[track]=dict(first=first,cards=cards)
    return json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
