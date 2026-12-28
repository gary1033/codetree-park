"""Line-event recorder for static examples and an isolated CPython worker.
The same file serves both modes. Only the explicit test tool imports it on the
host. Browser drafts run in the existing short-lived, networkless worker.
"""
import sys
import io
import json
import linecache
import threading
import types
import dis
import argparse
import ast
import functools
from collections import deque, Counter, defaultdict, OrderedDict
from itertools import islice

def _cut(t,n=100):
    return t[:n-1]+'…' if len(t)>n else t

def _type(v):
    return _cut(type(v).__name__,48)

_PRIMITIVE=(str,int,float,bool,bytes,complex,range,type(None),slice)
_CONTAINERS=(dict,Counter,defaultdict,OrderedDict,list,tuple,deque,set,frozenset,bytearray)

def _plain(v):
    kind=type(v)
    if kind in _PRIMITIVE:
        if kind in (str,bytes) and len(v)>86:return _cut(repr(v[:82]))+'…'
        if kind is int and int.bit_length(v)>1900:return '大整數'
        if kind is slice:return 'slice'
        return _cut(repr(v))
    if kind is types.FunctionType:return '函式 '+_cut(v.__name__)
    if kind is types.GeneratorType:return '產生器 '+_cut(v.__name__)
    if kind is types.CoroutineType:return '協程 '+_cut(v.__name__)
    if kind is types.CellType:return '閉包變數'
    if kind is memoryview:
        try:return str(v.nbytes)+' bytes'
        except ValueError:return '已釋放'
    if kind is types.MethodType:return '方法 '+_cut(v.__func__.__name__)
    if kind is type:return '類別 '+_cut(v.__name__)
    if kind is types.ModuleType:return '模組 '+_cut(v.__name__)
    if kind in _CONTAINERS:return str(len(v))+' 項'
    if kind is io.BytesIO:
        return '已關閉' if v.closed else '讀寫位置 '+str(v.tell())+' B'
    if kind is threading.Lock:return '已上鎖' if v.locked() else '未上鎖'
    if kind is threading.Event:return '旗標 '+str(v.is_set())
    if kind is functools._lru_cache_wrapper:
        info=functools._lru_cache_wrapper.cache_info(v)
        return f'命中 {info.hits} / 未命中 {info.misses} / 目前 {info.currsize} 項'
    if kind.__module__=='sqlite3':
        try:
            if kind.__name__=='Connection':return '交易中' if v.in_transaction else '目前沒有交易'
            if kind.__name__=='Cursor':return 'rowcount = '+str(v.rowcount)
        except Exception:return '無法讀取連線狀態'
    if kind.__module__=='unittest.mock' and kind.__name__ in ('Mock','MagicMock'):
        attrs=object.__getattribute__(v,'__dict__')
        return '已呼叫 '+str(attrs.get('_mock_call_count',0))+' 次'
    if kind.__module__=='concurrent.futures._base' and kind.__name__=='Future':
        return {'PENDING':'等候中','FINISHED':'已完成','RUNNING':'執行中','CANCELLED':'已取消'}.get(vars(v).get('_state'),'工作狀態')
    if kind is io.StringIO:return '已關閉' if v.closed else _cut(repr(v.getvalue()))
    if kind.__module__ in ('fractions','decimal','pathlib','pathlib._local','datetime','re'):
        return _cut(str(v))
    return '〈'+_type(v)+'〉'

def _children(v):
    typ=type(v)
    if typ in (dict,Counter,defaultdict,OrderedDict):
        return [(_plain(k),item) for k,item in islice(dict.items(v),10)]
    if typ in (set,frozenset):
        return [('•',val) for val in sorted(islice(v,10),key=_plain)]
    if typ in (list,tuple,bytearray,deque):
        return [(str(i),item) for i,item in enumerate(islice(v,10))]
    # Inspect stored data only. In particular do not execute properties,
    # consume an iterator, take a lock or advance a database cursor.
    if issubclass(typ,tuple) and type(fields:=vars(typ).get('_fields')) is tuple:
        return [(_cut(k),val) for k,val in zip(fields[:10],tuple.__iter__(v)) if type(k) is str]
    if typ is type and v.__module__=='__main__':
        return [(k,val) for k,val in vars(v).items() if not k.startswith('__')
                and type(val) not in (types.MemberDescriptorType,types.FunctionType,classmethod,staticmethod,property)][:10]
    if typ.__module__=='ast':
        return [(key,val) for key,val in vars(v).items() if key in vars(typ).get('_fields',())][:10]
    if typ.__module__=='asyncio.queues' and typ.__name__=='Queue':
        attrs=vars(v)
        return [('等候取出',attrs.get('_queue')),('尚未完成',attrs.get('_unfinished_tasks')),('容量上限',attrs.get('_maxsize'))]
    if typ.__module__=='unittest.result' and typ.__name__=='TestResult':
        return [(k,item) for k,item in vars(v).items() if k in ('testsRun','failures','errors','skipped')]
    if typ.__module__=='concurrent.futures._base' and typ.__name__=='Future':
        attrs=vars(v)
        if attrs.get('_state')=='FINISHED':
            if attrs.get('_exception') is None:return [('交回的結果',attrs.get('_result'))]
            return [('例外',attrs['_exception'])]
    if typ is types.FunctionType:
        if v.__module__!='__main__':return []
        defaults=v.__defaults__ or ()
        names=v.__code__.co_varnames[:v.__code__.co_argcount]
        pairs=[('預設 '+key,item) for key,item in zip(names[len(names)-len(defaults):],defaults)]
        pairs.extend(('預設 '+key,item) for key,item in (v.__kwdefaults__ or {}).items())
        # Cells, not merely their current values, are what two functions share.
        pairs.extend(('記住 '+name,cell) for name,cell in zip(v.__code__.co_freevars,v.__closure__ or ()))
        return pairs[:10]
    if typ is types.CellType:
        try:return [('內容',v.cell_contents)]
        except ValueError:return []
    if typ is types.MethodType:return [('所屬物件',v.__self__)]
    if typ is memoryview:
        try:return [('來源',v.obj),('唯讀',v.readonly)]
        except ValueError:return []
    if typ in (types.GeneratorType,types.CoroutineType):
        frame=v.gi_frame if typ is types.GeneratorType else v.cr_frame
        if frame and frame.f_globals.get('__name__')=='__main__':
            return [(k,val) for k,val in islice(frame.f_locals.items(),10) if not k.startswith(('.', '__'))]
        return []
    if typ is argparse.Namespace or typ not in (types.ModuleType,types.FunctionType,type) and typ.__module__=='__main__':
        try: attrs=object.__getattribute__(v,'__dict__')
        except AttributeError:attrs={}
        pairs=[]
        if type(attrs) is dict:
            pairs=[(k,val) for k,val in islice(dict.items(attrs),10) if type(k) is str and not k.startswith('__')]
        for cls in typ.__mro__:
            if cls.__module__!='__main__' or '__slots__' not in vars(cls):continue
            for k,d in vars(cls).items():
                if len(pairs)>=10:break
                if type(d) is types.MemberDescriptorType:
                    try:pairs.append((k,d.__get__(v,typ)))
                    except AttributeError:pass
        return pairs
    return []

class _Objects:
    """Use identity only for objects visible together or across adjacent stops.
    The displayed index never contains an address or a process-specific id.
    """
    def __init__(self,imported):
        self.imported=imported
        self.next=0
        self.old={}
        self.last={}
        self.stack=None

    def capture(self,frames,returning=None):
        current,seen={},{}
        def visit(v,depth):
            ptr=id(v)
            if ptr in seen:return seen[ptr][0]
            prior=self.old.get(ptr)
            if prior and prior[1] is v:key=prior[0]
            else:
                self.next+=1
                key=self.next
            seen[ptr]=(key,v)
            parts=[]
            current[str(key)]=[_type(v),_plain(v),parts,0]
            if depth<4:
                for label,item in _children(v):
                    if len(seen)>100:break
                    child=visit(item,depth+1)
                    parts.append([_cut(label,60),_plain(item),child])
            return key

        stack=[]
        for fid,name,frame in frames:
            bindings=[]
            stack.append([fid,name,bindings])
            scope=frame.f_locals
            # CPython 3.13 exposes a locals proxy with just the temporary
            # iteration names while inside an inlined module comprehension.
            # Keep the module's existing bindings and overlay shadowing names.
            if frame.f_code.co_name=='<module>' and scope is not frame.f_globals:
                scope={**frame.f_globals,**scope}
            for name,val in list(scope.items()):
                if not isinstance(name,str) or name.startswith(('__','.')):continue
                if type(val) is types.BuiltinFunctionType or type(val) is types.ModuleType and name in self.imported:continue
                if type(val) is types.FunctionType and val.__module__!='__main__':continue
                if type(val) is type and val.__module__!='__main__':continue
                if len(bindings)>=35:break
                bindings.append([_cut(name,64),visit(val,0),''])
        delta={k:v for k,v in current.items() if self.last.get(k)!=v}
        changed=None if self.stack==stack else stack
        # During the synthetic 'leave' stop a returned object may not
        # have a caller-side name yet. Keep only its reachable old IDs
        # across that gap, without making any invisible names visible.
        if returning is not None and (prior:=self.old.get(id(returning))) and prior[1] is returning:
            keep={prior[0]}
            todo=list(keep)
            while todo:
                key=todo.pop()
                for _,_,child in self.last.get(str(key),[0,0,[]])[2]:
                    if child and child not in keep:
                        keep.add(child)
                        todo.append(child)
            for ptr,(key,val) in self.old.items():
                if key not in keep or ptr in seen:continue
                seen[ptr]=(key,val)
                current[str(key)]=self.last[str(key)]
        self.old,self.last,self.stack=seen,current,stack
        return changed,delta

class _Output:
    def __init__(self,stream):
        self.target=stream
        self.size=0
    def write(self,text):
        n=self.target.write(text)
        self.size+=len(text[:n].encode('utf8',errors='replace'))
        return n
    def __getattr__(self,key):
        return getattr(self.target,key)

def record(source,text,filename,live=False):
    lines=source.splitlines()
    linecache.cache[filename]=(len(source),None,source.splitlines(True),filename)
    module=types.ModuleType('__main__')
    module.__file__=filename
    program=compile(source,filename,'exec')
    events,channels,pending,ids,lanes=[],{},{},{},{}
    workers=threading.RLock()
    source_out,source_in=sys.stdout,sys.stdin
    result=source_out if live else io.StringIO()
    stream=_Output(result)
    oldmain=sys.modules['__main__']
    # Hide ordinary 'import math', keep a = import_module(...) and aliases.
    imported=set()
    for node in ast.walk(ast.parse(source,filename)):
        if isinstance(node,(ast.Import,ast.ImportFrom)):
            imported.update(alias.asname or alias.name.partition('.')[0] for alias in node.names)
    tag=0
    budget=4800000 if live else 12000000
    used=0
    limited=False
    maxsteps=14000
    error_at=set()

    def emit(frame,line,kind,hint='',leave=False,returning=None):
        nonlocal used,limited
        if limited:return
        chain=[]
        t=threading.current_thread()
        lane=lanes.setdefault(t,len(lanes)+1)
        f=frame.f_back if leave else frame
        while f and len(chain)<28:
            if f in ids:
                chain.append((ids[f],_cut(f.f_code.co_name),f))
            f=f.f_back
        reader=channels.get(lane)
        if reader is None:reader=channels[lane]=_Objects(imported)
        stack,delta=reader.capture(reversed(chain),returning)
        row=[max(1,min(line,len(lines))),kind,lane,stack,delta,stream.size,_cut(hint)]
        code=json.dumps(row,ensure_ascii=False,separators=(',',':')).encode('utf8','replace')
        used+=len(code)+4
        if tag>maxsteps or used>budget:
            code=b'[0,"limit"]'
            limited=True
            row=[0,'limit']
        if live:sys.stderr.buffer.write(b'\036CT'+code+b'\n')
        else:events.append(row)

    def trace(f,event,arg):
        nonlocal tag,limited
        if f.f_code.co_filename!=filename or limited:return None
        if f.f_code.co_name in ('<listcomp>','<setcomp>','<dictcomp>'):return None
        with workers:
            if limited:return None
            try:
                tag+=1
                name=f.f_code.co_name
                if event=='call':
                    known=f in ids
                    if not known:ids[f]=tag
                    if name=='<module>':emit(f,1,'enter')
                    else:emit(f,f.f_lineno,'resume' if known else 'enter',name)
                elif event=='line':
                    if f in pending:
                        n=pending.pop(f)
                        s=lines[n-1].lstrip()
                        mode='eval'
                        argtext=''
                        if s.startswith(('if ','elif ','while ','for ','async for ','if(','while(')) and s.rstrip().endswith(':'):
                            nxt=lines[f.f_lineno-1]
                            ind=lambda t:len(t)-len(t.lstrip())
                            enters=ind(nxt)>ind(lines[n-1])
                            if not enters and f.f_lineno==n:mode='eval'
                            elif s.startswith(('for ','async for ')):mode='item' if enters else 'done'
                            else:mode='true' if enters else 'false'
                        elif s.startswith(('def ','async def ','class ')):mode='define'
                        elif s.startswith(('from ','import ')):mode='import'
                        elif s.startswith('del '):mode='del'
                        elif s.startswith('print('):mode='write'
                        elif 'input(' in s:mode='read'
                        elif s.startswith(('continue','break')):mode=s.split()[0].rstrip(';')
                        if n==f.f_lineno and f.f_code.co_name=='<module>' and f.f_locals is not f.f_globals:
                            mode='comprehension'
                        emit(f,n,mode,argtext)
                    error_at.discard(f)
                    pending[f]=f.f_lineno
                elif event=='exception':
                    n=pending.pop(f,f.f_lineno)
                    error_at.add(f)
                    # StopIteration is also the normal return path of await.
                    if arg[0] not in (StopIteration,StopAsyncIteration):
                        emit(f,n,'exception',arg[0].__name__)
                elif event=='return':
                    n=pending.pop(f,f.f_lineno)
                    raw=f.f_code.co_code
                    pos=f.f_lasti
                    op=dis.opname[raw[pos]] if 0<=pos<len(raw) else ''
                    # CPython 3.13 can already point at RESUME when the
                    # return event reports a suspended generator/coroutine.
                    yields=(op in ('YIELD_VALUE','YIELD_FROM') or
                            (op=='RESUME' and pos>=2 and dis.opname[raw[pos-2]]=='YIELD_VALUE'))
                    if f in error_at:
                        emit(f,n,'unwind',name,True)
                    elif name=='<module>':
                        emit(f,n,'write' if lines[n-1].lstrip().startswith('print(') else 'eval')
                        emit(f,n,'finish')
                    elif yields:
                        emit(f,n,'yield',_plain(arg))
                    else:
                        emit(f,n,'return',_plain(arg))
                        emit(f,n,'leave',name,True,returning=arg)
                    error_at.discard(f)
                    if not yields:ids.pop(f,None)
            except Exception:
                if not live:raise
                limited=True
                sys.stderr.buffer.write(b'\036CT[0,"limit"]\n')
        return trace
    prior,thread_trace=sys.gettrace(),threading.gettrace()
    try:
        sys.modules['__main__']=module
        if not live:sys.stdin=io.StringIO(text)
        sys.stdout=stream
        threading.settrace(trace)
        sys.settrace(trace)
        exec(program,module.__dict__)
    finally:
        sys.settrace(prior)
        threading.settrace(thread_trace)
        sys.stdout,sys.stdin=source_out,source_in
        sys.modules['__main__']=oldmain
        ids.clear()
        pending.clear()
        channels.clear()
    if not live:return events,result.getvalue()
