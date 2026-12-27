"""Exercise each delivered demo in the same WebAssembly engine as the editor."""
import argparse
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright
from runner_check import pages, fresh

CHECK = r"""async ([id,t])=>{
 const u=U[id],engine=(desks[t]??=makeDesk(t)).engine;
 const source=u.code[t],filename=id+'-'+t+'-run.'+(t==='cpp'?'cpp':'py');
 const outputs=[];
 const cases=u.inputs.map((stdin,i)=>({stdin,stdout:u.answers[i]})).concat(u.scenarios||[]);
 for (const [i,test] of cases.entries()){
   const control=new AbortController();
   const r=await engine.run({filename,source,threads:false,input:test.stdin+'\n',signal:control.signal,update(){}});
   if(r.fault||r.code!==0||r.stderr||!sameNumber(r.stdout,test.stdout))
     return {i,why:r.fault||r.stderr||'incorrect answer',phase:r.phase,actual:r.stdout,expected:test.stdout};
   outputs.push(r.stdout.trim())
 }
 return outputs
}"""

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    target=parser.add_mutually_exclusive_group()
    target.add_argument('--live',action='store_true')
    target.add_argument('--preview',type=Path)
    parser.add_argument('--units',nargs='+')
    parser.add_argument('--after',type=int,default=0)
    parser.add_argument('--through',type=int,default=16)
    parser.add_argument('--browser',choices=('chromium','firefox','webkit'),default='chromium')
    parser.add_argument('--track',choices=('python','cpp','both'),default='both')
    args=parser.parse_args()
    failures=[]
    with pages(args.live) as base,sync_playwright() as pw:
        b=getattr(pw,args.browser).launch()
        p,errors,requests=fresh(b,base)
        if args.preview:
            p.route(base+'math.html',lambda r:r.fulfill(path=args.preview,content_type='text/html; charset=utf-8'))
        p.goto(base+'math.html#map',wait_until='networkidle')
        units=args.units or p.evaluate('([a,b])=>keys.filter(k=>+U[k].area>a&&+U[k].area<=b)',[args.after,args.through])
        if not args.units:assert len(units)==(args.through-args.after)*13
        assert units and not errors,errors
        count=p.evaluate('Object.fromEntries(keys.map(k=>[k,4+(U[k].scenarios?.length||0)]))')
        attempts=0
        for track in (['python','cpp'] if args.track=='both' else [args.track]):
            for n,k in enumerate(units,1):
                result=p.evaluate(CHECK,[k,track])
                if not isinstance(result,list) or len(result)!=count[k]:
                    failures.append([k,track,str(result)[:600]])
                    print('FAIL',failures[-1],flush=True)
                else:attempts+=count[k]
                if n%13==0 or n==len(units):print(f'{track} {k} {n}/{len(units)} ({attempts} checks passed)',flush=True)
                if errors or len(failures)>=10:break
            if errors or len(failures)>=10:break
        b.close()
    assert not errors,errors[:5]
    assert not failures,failures
    print('PASS',attempts,'WASM outputs across',len(units),'units',args.browser)
if __name__=='__main__':main()
