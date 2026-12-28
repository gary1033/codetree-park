"""Verify runtime delivery with synthetic, local-only interrupted downloads."""
import argparse
from runner_check import fresh, pages, sync_playwright

RUN=r"""async ([target,mode])=>{
  const real=window.fetch, attempts=[],progress=[],phases=[];
  const controller=new AbortController();
  window.fetch=async (url,options)=>{
    if(!String(url).includes('/engine/'+target+'?')){
      // Keep unrelated transfers in flight locally until the test aborts.
      if((mode==='cancel'||mode==='persistent')&&String(url).includes('.gz?')){
        return new Promise((_,reject)=>{
          const stop=()=>reject(new DOMException('stopped','AbortError'));
          if(options.signal.aborted)stop();
          else options.signal.addEventListener('abort',stop,{once:true});
        });
      }
      return real(url,options);
    }
    attempts.push([options.cache,options.credentials,options.referrerPolicy]);
    if(attempts.length>1&&mode!=='persistent')return real(url,options);
    if(mode==='cancel')controller.abort();
    if(mode==='short'||mode==='cancel')return new Response(new Uint8Array([0]));
    const n=DATA.runtime.manifest[target].size;
    // Exact length with invalid content tests the digest independently.
    return new Response(new Uint8Array(n+(mode==='over'?1:0)));
  };
  const filename=bluePark?'probe.cpp':'probe.py';
  const source=bluePark?'#include <iostream>\nint main(){std::cout << "ok\\n";}':'print("ok")';
  try{
    const data=await ProgramRunner.run({filename,source,input:'',threads:false,signal:controller.signal,
      update:(r,done,total)=>{
        if(done!=null)progress.push([done,total]);
        if(phases.at(-1)!==r.phase)phases.push(r.phase)
      }
    });
    return {attempts,progress,phases,code:data.code,fault:data.fault,output:data.stdout}
  }finally{window.fetch=real}
}"""


def check(browser,base,track,mode):
    p,errors,requests=fresh(browser,base)
    name='sysroot.tar.gz' if track=='cpp' else 'python.js.gz'
    p.goto(base+track+'.html#map',wait_until='load')
    result=p.evaluate(RUN,[name,mode])
    attempts=result['attempts']
    assert attempts==[[v,'omit','no-referrer'] for v in (
        ['default'] if mode=='cancel' else ['default','reload'])],(track,mode,attempts)
    assert not errors,errors
    done=0
    for now,total in result.pop('progress'):
        assert done<=now<=total,(track,mode,done,now,total)
        done=now
    if mode in ('persistent','cancel'):
        assert result['code'] is None and not result['output'] and 'run' not in result['phases'],result
        assert ('已停止執行' if mode=='cancel' else '未通過完整性檢查') in result['fault'],result
    else:
        assert result['code']==0 and result['output']=='ok\n' and not result['fault'],result
        assert result['phases'].count('run')==1 and done==total,result
        assert sum('/engine/'+name+'?' in s for s in requests)==1,requests
    p.context.close()
    print('PASS',track,mode,len(attempts),'download attempts',result['phases'],flush=True)


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--browser',choices=['chromium','firefox','webkit'],default='chromium')
    args=cli.parse_args()
    with pages(False) as base, sync_playwright() as pw:
        b=getattr(pw,args.browser).launch()
        for kind in ('short','over','damaged','persistent','cancel'):
            check(b,base,'python',kind)
        check(b,base,'cpp','short')
        b.close()


if __name__=='__main__':
    main()
