"""Exercise real browser tracing alongside ordinary execution (no grading).
Use --all to sweep all demos, --variants to check each of the three inputs.
"""
import argparse, json
from runner_check import pages, fresh, sync_playwright, ROOT

RUN=r"""async ([id,which,verify,patch])=>{
  const u=DATA.coursebook[id]||DATA.lessons[id];
  const filename=id+(bluePark?'.cpp':'.py');
  const source=patch?.[0]??u.code??u.editor.code;
  const input=(patch?.[1]??u.inputs[which])+'\n';
  const expect=patch?.[2]??(u.sample?.[which]??u.cases?.[which]?.join('\n'))+'\n';
  const phases=[];
  if(verify==='plain'){
    const run=await ProgramRunner.run({source,filename,input,threads:ProgramRunner.needsThreads(source),signal:new AbortController().signal,update:()=>{}});
    return run.code===0&&run.stdout===expect?true:[run.code,run.stdout,expect,run.fault,run.stderr.slice(0,200)]
  }
  const result=await StepEngine.trace({source},filename,input,new AbortController().signal,
    (k,p)=>{if(phases.at(-1)!==k+'/'+p)phases.push(k+'/'+p)},verify);
  const {rows,output,ordinary,errors,cut}=result;
  const ok=rows.length>1&&output===expect&&result.code===0&&(!verify||ordinary.stdout===expect&&ordinary.code===0);
  const valid=rows.every(r=>r[0]>0&&r[0]<=source.split('\n').length);
  if(!valid||!ok||errors.length||cut||!['leave','finish'].includes(rows.at(-1)?.[1])||rows.at(-1)[5]!==new TextEncoder().encode(output).length){
    return {output,expect,exit:result.code,errs:errors.map(e=>e.slice(0,520)),phases,rows:rows.length,first:rows[0]?.slice(0,2),last:rows.at(-1)?.slice(0,3),cursor:rows.at(-1)?.[5],cut}
  }
  // The legacy editor replaces the lesson's numeric placeholder with an
  // input guard. Check what the learner sees at both sides of that guard.
  const guard=bluePark&&u.editor&&source.match(/int\s+(\w+)\s*;\s*if\s*\(\s*!\s*\(\s*cin\s*>>\s*\1\s*\)/);
  if(guard){
    const m=StepModel.model(source,output,rows), name=guard[1];
    const line=source.slice(0,guard.index+guard[0].indexOf('cin')).split('\n').length;
    const at=m.events.findIndex(e=>e.line===line&&e.kind==='false');
    const value=i=>i>=0?[...m.view(i).now.values()].find(v=>v.who===name)?.obj?.[1]:null;
    if(value(at-1)!=='?'||value(at)!==input.trim())return {line,name,input,at,before:value(at-1),after:value(at)};
  }
  return [rows.length,!!cut,rows.at(-1)[1],!!guard]
}"""

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live',action='store_true')
    parser.add_argument('--browser',default='chromium')
    parser.add_argument('--track',choices=['python','cpp','both'],default='both')
    parser.add_argument('--only',nargs='+')
    parser.add_argument('--all',action='store_true')
    parser.add_argument('--variants',action='store_true')
    parser.add_argument('--once',action='store_true',help='Skip the second run of the uninstrumented source')
    parser.add_argument('--grouped',action='store_true',help='Verify original and instrumented inputs in two groups per lesson, to reuse the compiler cache')
    parser.add_argument('--after',type=int,default=0)
    parser.add_argument('--until',type=int,default=1000)
    parser.add_argument('--batch-size',type=int,default=45,
                        help='Use a fresh tab after this many lessons in long test runs (0 keeps one tab)')
    parser.add_argument('--max-failures',type=int,default=8)
    args=parser.parse_args()
    with pages(args.live) as base,sync_playwright() as p:
        browser=getattr(p,args.browser).launch()
        errors,success,limited,guards=[],0,[],0
        for kind in (['python','cpp'] if args.track=='both' else [args.track]):
            page,page_errors,requests=fresh(browser,base)
            page.goto(base+kind+'.html#map',wait_until='networkidle')
            selected=args.only or (page.evaluate('Object.keys(DATA.stepLab.records)') if args.all else (
                ['P01A','P01B','P01C','P02A','P04A','P05A','PE09B','P15A','PE44','PR18','P01'] if kind=='python' else
                ['C01A','C01B','C01C','C04A','C01','C02','C04','CE45B','CE29D','CE55D','C15A','C18C','CR18']))
            if args.only:selected=[s for s in selected if s[0]==kind[0].upper()]
            selected=selected[args.after:args.until]
            print(kind,args.browser,len(selected),'units',flush=True)
            for i,k in enumerate(selected,1):
                if i>1 and args.batch_size>0 and (i-1)%args.batch_size==0:
                    # Limit peak renderer memory during multiple thousands of wasm runs.
                    page.context.close()
                    page,page_errors,requests=fresh(browser,base)
                    page.goto(base+kind+'.html#map',wait_until='networkidle')
                if args.grouped:
                    for v in range(3 if args.variants else 1):
                        outcome=page.evaluate(RUN,[k,v,'plain',None])
                        if outcome is not True:
                            errors.append([k,v,'original'])
                            print('Original failed',k,v,str(outcome)[:425],flush=True)
                for v in range(3 if args.variants else 1):
                    try:
                        result=page.evaluate(RUN,[k,v,not (args.once or args.grouped),None])
                    except Exception as e:
                        if page.is_closed() or 'Target crashed' in str(e):
                            raise RuntimeError(f'Browser stopped at {k}, input {v+1}. Restart with --after {args.after+i-1} to include this lesson.') from e
                        result=str(e)[:800]
                    if isinstance(result,list):
                        if result[1]:limited.append((k,v))
                        if result[3]:guards+=1
                        success+=1
                    else:
                        errors.append([k,v])
                        print('FAIL',k,v,str(result)[:950],flush=True)
                        if len(errors)>=args.max_failures:break
                if page_errors:
                    print('page errors',page_errors[:2],flush=True)
                    errors.append([k,'page'])
                    break
                if len(errors)>=args.max_failures:break
                if i%15==0 or len(selected)<=15 or i==len(selected):
                    print(k,i,'/',len(selected),'cases passed',success,'partial',len(limited),flush=True)
            page.context.close()
        browser.close()
    if guards:print('PASS',guards,'integer input guards change from unknown to the exact input')
    print('Passed',success,'limited',len(limited),limited[:25],'failed',errors)
    assert not errors,errors

if __name__=='__main__':main()
