"""Shared excerpts for course packs and offline Obsidian worksheets."""
from functools import lru_cache
from html import escape
import json
import re
from site_config import SITE, site_path
from . import decode
from .guidance import HERE, complete

def routes(data):
    result={u:'learn/'+u for u in data['coursebook']}
    result.update({data['prefix']+f"{w['n']:02}":'week/'+str(w['n']) for w in data['weeks']})
    result.update({t['code']:'elective/'+t['id'] for t in data['atlas']['topics']})
    assert result.keys()==complete(data['track']).keys()
    return result

def md(value):
    return (escape(value,quote=False).replace('[[','&#91;&#91;').replace(']]','&#93;&#93;')
            .replace('*','&#42;').replace('__','&#95;&#95;'))

def fence(text,kind='text'):
    return '~~~'+kind+'\n'+text.rstrip('\n')+'\n~~~'

@lru_cache(maxsize=2)
def packets(track):
    return json.loads((HERE/(track+'.json')).read_text('utf8'))

def brief(obj,cpp):
    kind,val,fields,_=obj
    if val=='?':return '尚未確認初始化'
    if val=='...':return '暫停讀取'
    if cpp:
        if val.startswith('owns') and fields:
            _,describe,ptr=fields[0]
            extra=(' · 計數 '+val[6:-1]) if val.startswith('owns (') else ''
            return '持有 R'+str(-ptr)+extra+('　'+describe if describe else '')
        if val=='pointer' and fields:
            n=fields[0][2]
            return '指向 '+('R' if n<0 else 'S')+str(abs(n))
        if val.startswith('size = ') and fields:
            cells=[v for name,v,_ in fields if name!='data']
            if cells:return val+'　['+', '.join(cells[:5])+(', …' if len(cells)>5 else '')+']'
    if fields and (val.startswith(('欄位 × ','〈')) or not cpp and val.endswith(' 項')):
        return val+'　'+', '.join(k+'='+v for k,v,_ in fields[:4])+(', …' if len(fields)>4 else '')
    return val

def observations(track,key,unit):
    """Only display observed state. A multithreaded recording compares like lanes."""
    guide=complete(track)[key]
    idx,stop=guide['index'],guide['at']
    log=decode(packets(track)[key][1])[idx]
    _,op,lane,_,_,cursor,hint=log[stop]
    cpp=track=='cpp'
    label='S' if cpp else 'O'
    current={}
    frames=[]
    prior={}
    previous={}
    def lookup(stack,values):
        out={}
        for fid,caller,refs in stack:
            for pos,(name,num,flag) in enumerate(refs):
                who=(caller+'.' if caller not in ('<module>','main') else '')+name
                out[fid,pos,who]=(num,values[str(num)])
        return out
    for i,(_,_,thread,stack,delta,_,_) in enumerate(log[:stop+1]):
        if lane!=thread:continue
        if i==stop:
            prior=lookup(frames,current)
            previous=current.copy()
        current.update(delta)
        if stack is not None:frames=stack
    names=lookup(frames,current)
    def describe(ref):
        no,val=ref
        s=brief(val,cpp)
        if len(s)>75:s=s[:74]+'…'
        return label+str(no)+'  '+s
    lines=[]
    def changed_fields(oid,path,depth=0):
        # Preserve the path from an unchanged outer name to an inner write.
        if depth>=3 or str(oid) not in previous or len(lines)>=4:return
        old_fields=previous[str(oid)][2]
        for field,_,child in current[str(oid)][2]:
            if child<=0 or not any(k==field and n==child for k,_,n in old_fields):continue
            before=previous.get(str(child))
            if not before:continue
            after=current[str(child)]
            name=path+('['+field+']' if field[:1] in "'\"0123456789" else '.'+field)
            if before!=after:
                prior_value=describe((child,before))
                new_value=describe((child,after))
                if prior_value!=new_value:lines.append(name+'　'+prior_value+' → '+new_value)
            elif child!=oid:changed_fields(child,name,depth+1)
            if len(lines)>=4:break

    for token,after in names.items():
        old=prior.get(token)
        if old==after:
            if not cpp:changed_fields(after[0],token[2])
            continue
        new_value=describe(after)
        before=describe(old) if old else '尚未顯示'
        if before!=new_value:lines.append(token[2]+'　'+before+' → '+new_value)
    if op in ('true','false'):lines.insert(0,'判斷結果　'+('成立' if op=='true' else '不成立'))
    if op in ('yield','return') and not cpp and hint:lines.insert(0,('暫時交出' if op=='yield' else '回傳')+'　'+hint)
    before=log[stop-1][5] if stop else 0
    if cursor>before:
        out=(unit['sample'][idx] if 'sample' in unit else '\n'.join(unit['cases'][idx]))+'\n'
        chunk=out.encode()[before:cursor].decode('utf-8','replace').replace('\n','↵')
        lines.insert(0,'新增輸出　'+chunk[:95]+('…' if len(chunk)>95 else ''))
    if not lines:
        source=unit.get('code') or unit['source'].replace('@x',unit['inputs'][idx])
        row=source.splitlines()[guide['line']-1]
        words=set(re.findall(r'\w+',row))
        if op=='exception':lines.append('例外　'+hint)
        elif op=='catch':lines.append('控制流程　進入 catch')
        elif op=='continue':lines.append('控制流程　略過本輪剩餘的敘述')
        elif op=='break':lines.append('控制流程　準備跳出迴圈或選擇區塊')
        elif op=='return':lines.append('控制流程　準備回傳')
        if hint=='held':lines.append('共享資料暫停讀取，保留上次觀察')
        mentions=[(who,ref) for (_,_,who),ref in names.items()
                  if who.split('.')[-1] in words or any(f[0] in words for f in ref[1][2])]
        selected=mentions or [(who,ref) for (_,_,who),ref in names.items()][-2:]
        if selected:
            lines+=['畫面上的值']+[who+'　'+describe(ref) for who,ref in selected[:3]]
        if not lines:return ''
    if any(r[2]!=lane for r in log):lines.insert(0,'本次紀錄 · 執行緒 '+str(lane))
    return fence('\n'.join(lines[:5])+('\n…' if len(lines)>5 else ''))

def worksheet(track,key,unit,route=None,obsidian=True):
    g=complete(track)[key]
    idx,stop=g['index'],g['at']
    route=route or 'learn/'+key
    online=SITE+track+'.html'
    page=(site_path(track+'.html') if obsidian else online)+'#'+route+'/trace/'+str(idx+1)+'/'
    source=unit.get('code') or unit['source'].replace('@x',unit['inputs'][idx])
    statement=source.splitlines()[g['line']-1].strip()
    links=[f'[從頭逐行看]({page}1)']
    if stop>1:links.append(f'[先看前一步]({page}{stop})')
    links.append(f"[第 {idx+1} 組第 {stop+1} 步 · 第 {g['line']} 行]({page}{stop+1})")
    if page.startswith('file:'):
        links.append(f'[線上圖解]({online}#{route}/trace/{idx+1}/{stop+1})')
    info=observations(track,key,unit)
    detail=md(g['why'])
    if info:detail+='\n\n'+info
    if obsidian:
        why='> [!example]- 展開看這一步的原因\n'+'\n'.join('> '+s if s else '>' for s in detail.splitlines())
    else:
        why='<details><summary>看這一步的原因</summary>\n\n'+detail+'\n\n</details>'
    legend=('在同一條執行緒內，相同的 S 編號代表同一個物件。R 標示目標位置。' if track=='cpp' else
            '在同一條執行緒內，相同的 O 編號代表同一個物件。請分開比較編號和內容。')
    return '\n\n'.join([
        '## 逐行圖解與記憶體',
        '　·　'.join(links),
        '**先猜一步**　'+md(g['ask']),
        fence(statement,track),
        why,
        '**換你試試**　'+md(g['experiment']),
        legend+'在編輯器按「圖解我的程式」，就能對照改寫後的步驟。'])
