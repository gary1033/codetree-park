"""Check subject figures at range corners, presets and project cases in an actual browser."""
from pathlib import Path
import argparse
import sys

from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT))
from math_check import read_model
import build
from maths import page

RENDER=r"""([ids,dense,exhaustive])=>{
 const data=[],errors=[];
 main.innerHTML='<div id="special" style="max-width:470px"></div>';
 const root=$('#special');
 for(const id of ids){
   root.replaceChildren();
   const u=U[id],fig=makeGraphic(u,()=>{});
   if(!fig){errors.push([id,'no figure']);continue}
   const flags=new Set();
   function error(note,p,...args){
     if(flags.has(note))return;
     flags.add(note);errors.push([id,note,p,...args])
   }
   const points=new Set([...u.inputs,...(u.scenarios||[]).map(s=>s.stdin)]);
   function add(d){
     if(d.length===u.params.length){points.add(d.join(' '));return}
     const {lo,hi}=u.params[d.length];
     if(exhaustive){for(let i=lo;i<=hi;i++)add([...d,i])}
     else for(const i of [lo,Math.floor((hi+lo)/2),hi])add([...d,i])
   }
   add([]);
   if(dense)for(const [i,t] of u.params.entries())for(let v=t.lo;v<=t.hi;v++){
     const p=coords(u.inputs[0]);p[i]=v;points.add(p.join(' '))
   }
   for(const input of points){
     const p=coords(input),v=valueAt(u,p);
     fig.update(p,v);
     const markup=root.innerHTML;
     if(/undefined|NaN|Infinity|\[object|r="-\d|width="-\d|height="-\d/.test(markup))error('malformed',p);
     if(!root.querySelector('svg'))error('missing figure',p);
     for(const svg of root.querySelectorAll('svg')){
       if(!svg.getAttribute('aria-label')){error('no chart label',p);continue}
       const before=svg.getBoundingClientRect(),labels=[];
       if(!before.width||!before.height)error('size',p);
       for(const el of svg.querySelectorAll('text')){
         if(!el.textContent)continue;
         const rect=el.getBoundingClientRect();
         if(rect.left<before.left-3||rect.right>before.right+3||rect.top<before.top-4||rect.bottom>before.bottom+4)
           error('clip',p,el.textContent);
         const collision=labels.find(([r])=>Math.min(rect.right,r.right)-Math.max(rect.left,r.left)>2
           &&Math.min(rect.bottom,r.bottom)-Math.max(rect.top,r.top)>2);
         if(collision)error('overlap',p,el.textContent,collision[1]);
         labels.push([rect,el.textContent])
       }
     }
   }
   fig.destroy?.();data.push([id,points.size])
 }
 return [data,errors]
}"""


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--areas',nargs='+',type=int,default=range(1,17))
    cli.add_argument('--source',action='store_true',help='Read latest JS/CSS with the built model')
    cli.add_argument('--dense',action='store_true',help='Also sweep every axis independently')
    cli.add_argument('--all',action='store_true',help='Exercise the entire integer grid')
    cli.add_argument('--browser',choices=('chromium','firefox','webkit'),default='chromium')
    args=cli.parse_args()
    rows=read_model('math')
    source=page(rows,rows['runners'],build.load,build.render,'') if args.source else None
    errors=[]
    count=figures=0
    with sync_playwright() as pw:
        b=getattr(pw,args.browser).launch()
        p=b.new_page(viewport={'width':1240,'height':960},reduced_motion='reduce')
        p.on('pageerror',lambda e:errors.append(str(e)))
        if source:
            p.route('http://math.local/',lambda r:r.fulfill(body=source,content_type='text/html; charset=utf-8'))
            p.goto('http://math.local/')
        else:
            p.goto((ROOT/'docs/math.html').as_uri())
        p.wait_for_selector('#ct-trip')
        p.evaluate('document.fonts.ready')
        for i in args.areas:
            ids=rows['regions'][i-1]['ids']
            data,issues=p.evaluate(RENDER,[ids,args.dense,args.all])
            if args.all:
                assert sum(n for _,n in data)==sum(len(rows['units'][key]['grid']) for key in ids)
                print('Area',i,'done',flush=True)
            for err in issues:print(*err)
            count+=sum(n for _,n in data)
            figures+=len(data)
            errors.extend(issues)
        b.close()
    print(args.browser,figures,'figures,',count,'draws,',len(errors),'issues')
    assert not errors,errors[:3]


if __name__=='__main__':main()
