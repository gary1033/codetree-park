"""Run the interactive studio in three engines and check every shipped packet.
Built site first. --live uses the deployed build. No external learning links.
"""
from runner_check import pages,fresh,sync_playwright
import argparse

MODEL=r"""async ids=>{
 let stats=[0,0,0,0,0,0], longest=[0,''];
 for(const id of ids){
  const runs=await StepEngine.records(id),u=DATA.coursebook[id]||DATA.lessons[id];
  if(runs.length!==3)throw Error(id+' missing variants');
  for(const [idx,rows] of runs.entries()){
   const src=u.code??u.source.replaceAll('@x',u.inputs[idx]);
   const out=(u.sample?.[idx]??u.cases[idx].join('\n'))+'\n';
   const m=StepModel.model(src,out,rows);
   const test=StepPredict.select(m,0);
   if(!test)throw Error(id+' no prediction '+idx);
   if(m.view(rows.length-1).output!==out)throw Error(id+' output');
   stats[0]++;stats[1]+=rows.length;
   if(rows.length>longest[0])longest=[rows.length,id];
   for(let i=0;i<rows.length;i++){
    const v=m.view(i),story=StepExplain.story(v);
    const q=StepPredict.choices(v);
    if(q&&(!q.options.includes(q.actual)||q.options.length<2||new Set(q.options).size!==q.options.length||q.line!==v.point.line||q.i!==i))throw Error(id+' prediction '+[idx,i]);
    if(!v.code.trim()&&v.point.kind!=='enter')throw Error([id,idx,i,v.point.line,v.point.kind,'blank'].join(' '));
    if(!story.name||!story.why||story.why.length<10||story.name==='沿著執行順序閱讀')throw Error(id+' explanation '+i+' '+v.code);
    if(i===0||i===Math.floor(rows.length/2)||i===rows.length-2){
      const first=m.view(Math.max(0,i-3)),r=StepMemory.compare(first,v);
      if(!r.note||r.rows.some(s=>!s.before||!s.after||!s.status||!s.frame))throw Error(id+' comparison '+i);
      if(first.point.thread!==v.point.thread&&r.rows.length)throw Error(id+' different lanes');
    }
    if(v.added)stats[2]++;
    if(v.changes.length)stats[3]++;
    for(const g of v.groups.values()){
      if(!g.obj||!g.obj[0])throw Error([id,idx,i,g.id].join(' '));
      if(g.names.length>1)stats[4]++;
      for(const [text,value,to] of g.obj[2])if(to>0&&!v.get(to))throw Error(id+' orphan');
    }
    if(v.removed.length)stats[5]++;
   }
  }
 }
 return [stats,longest]
}"""
SWEEP=r"""async ([series,deep])=>{
  const q=sel=>document.querySelector('.step-studio '+sel);
  const all=sel=>Array.from(document.querySelectorAll('.step-studio '+sel));
  const next=()=>new Promise(resolve=>setTimeout(resolve,5));
  const route=k=>DATA.coursebook[k]?'#learn/'+k:Trails.href(k);
  const check=(v,e)=>{if(!v)throw Error(id+' '+e)};
  const move=i=>{const slider=q('[data-position]');slider.value=String(i);slider.dispatchEvent(new Event('input'))};
  const layout=()=>{
    const dialog=document.querySelector('.step-studio');
    check(dialog.clientWidth+2>=dialog.scrollWidth,'dialog horizontal '+[dialog.scrollWidth,dialog.clientWidth]);
    check(dialog.getBoundingClientRect().right<=innerWidth+1,'dialog edge');
    check(document.documentElement.scrollWidth<=innerWidth+2,'document width');
    const list=q('.step-lines'),cur=q('[data-code-line][aria-current]'),a=list.getBoundingClientRect(),b=cur.getBoundingClientRect();
    check(a.top<b.bottom+1&&b.top<a.bottom+1,'current line off canvas '+[a.top,a.bottom,b.top,b.bottom]);
    for(const sel of ['.step-lines','.step-toolbar','.step-deck','.step-objects','.step-params','.step-story','.step-bottom']){
      const box=q(sel);check(box.scrollWidth<=box.clientWidth+2,'width '+sel+':'+box.scrollWidth+'/'+box.clientWidth)
    }
  };
  let id='',cases=0,checks=0;
  for(id of series){
    const target=route(id);
    history.replaceState(null,'',target+'/trace/1/1');
    render();
    for(let j=0;j<350&&!q('.step-body:not([hidden])');j++)await next();
    check(q('.step-body:not([hidden])'),'did not load '+q('.step-status')?.textContent);
    const unit=DATA.coursebook[id]||DATA.lessons[id];
    check(document.querySelector('[data-diagram="'+id+'"][data-focus-step]'),'missing focus shortcut');
    check(!all('.step-params button').some(b=>b.scrollWidth>b.clientWidth+1||b.getBoundingClientRect().height>44),'wrapped control');
    const runs=await StepEngine.records(id);
    const note=document.querySelector('.step-studio');
    check(note.open&&document.querySelector('[data-diagram="'+id+'"]'),'missing door');
    for(const [idx,rows] of runs.entries()){
      const sel=q('[data-variants]');
      if(idx){sel.value=String(idx);sel.dispatchEvent(new Event('change'))}
      const slider=q('[data-position]'),max=rows.length-1;
      check(+slider.max===max&&+slider.value===0,'timeline');
      check(q('.step-input code').textContent===(unit.inputs[idx]||'（空白）'),'stdin');
      const code=unit.code??unit.source.replaceAll('@x',unit.inputs[idx]);
      check(all('.step-src').map(x=>x.textContent).join('\n')+'\n'===code,'program');
      const out=(unit.sample?.[idx]??unit.cases[idx].join('\n'))+'\n';
      const m=StepModel.model(code,out,rows);
      const inspect=deep==='all'||deep&&rows.length<120?m.events.map(s=>s.i):[0,1,Math.floor(rows.length/2),max-1,max];
      for(const i of new Set(inspect)){
        if(i&&i%120===0&&deep==='all')await next();
        move(i);
        const v=m.view(i);
        check(+q('[data-code-line][aria-current]').dataset.codeLine===v.point.line,'wrong line');
        check(all('.mem-labels button').length===v.now.size,'binding labels');
        check(all('.mem-grouping').length===v.groups.size,'storage groups');
        for(const group of v.groups.values()){
          const box=q('.mem-object>.mem-place[data-object="'+group.id+'"]');check(box,'object '+group.id)
        }
        check(q('.step-terminal pre').textContent===(v.output?v.output.replace(/\n$/,'')||'↵':'尚未輸出'),'output');
        check(q('.step-explain h3').textContent===StepExplain.story(v).name,'reason '+[idx,i,q('.step-explain h3').textContent,StepExplain.story(v).name]);
        check(q('[data-act=copy]').dataset.link===target+'/trace/'+(idx+1)+'/'+(i+1),'share target');
        if(i===0||i===max-1||i===Math.floor(rows.length/2)||deep)layout();
        checks++
      }
      check(q('[data-act="next"]').disabled,'not at end');
      q('[data-act="start"]').click();
      check(q('[data-act="prev"]').disabled&&+slider.value===0,'rewind');
      if(m.writes.length){
        q('[data-act="print"]').click();
        check(+slider.value===m.writes[0],'next output')
      }
      cases++;
    }
    q('[data-act="lesson"]').click();
    check(!q('.step-lesson').hidden,'focus');
    const guide=DATA.stepLab.guides[id];
    check(guide,'missing guide');
    if(guide){
      check(+q('[data-position]').value===guide.at&&+q('[data-variants]').value===guide.index,'wrong anchor');
      check(+q('[data-code-line][aria-current]').dataset.codeLine===guide.line,'focus line');
      for(const key of ['ask','why','experiment'])check(q('.step-lesson').textContent.includes(guide[key].replaceAll('`','')),'lesson '+key)
    }
    q('[data-act="hide-why"]').click();
    q('[data-act="compare"]').click();
    check(!q('.step-compare').hidden&&q('.step-objects').hidden,'comparison');
    const prior=Math.max(0,guide.at-1);
    check(+q('[data-base]').value===prior+1,'wrong basis');
    for(const s of ['.step-compare','.step-table','.step-subhead']){
      const node=q(s);check(node.scrollWidth<=node.clientWidth+2,'comparison overflow '+s+' '+node.scrollWidth+' / '+node.clientWidth)
    }
    const current=q('[data-position]');
    q('[data-act=swap]').click();
    check(+current.value===prior&&+q('[data-base]').value===guide.at+1,'swap positions');
    q('[data-act=swap]').click();
    q('[data-act="compare"]').click();
    check(q('.step-compare').hidden&&!q('.step-objects').hidden,'restore diagram');
    q('[data-act="guess"]').click();
    check(all('[data-predict]').length>=2,'prediction');layout();
    const before=+q('[data-position]').value;
    q('[data-predict]').click();
    check(+q('[data-position]').value===before+1&&!q('.step-guess').hidden,'verify');
    q('[data-act="guessAgain"]').click();
    check(before===+q('[data-position]').value,'retry');
    q('[data-act="hideGuess"]').click();
    check(q('.step-guess').hidden,'dismiss');
    const share=q('[data-act=copy]').dataset.link;
    for(let j=0;j<200&&location.hash!==share;j++)await next();
    check(location.hash===share,'last bookmark '+location.hash+' '+share);
    q('[data-act="close"]').click();
    check(!document.querySelector('.step-studio')&&location.hash===target,'cleanup');
  }
  return [cases,checks]
}"""

def run(browser,base,args,track):
    p,err,req=fresh(browser,base)
    p.goto(base+track+'.html#map',wait_until='networkidle')
    ids=p.evaluate('Object.keys(DATA.stepLab.records)')
    assert len(ids)==(354 if track=='python' else 438)
    if args.only:ids=[k for k in ids if k in args.only]
    ids=ids[args.after:args.until]
    if not ids:
        p.context.close()
        return
    def groups(keys):
        for a in range(0,len(keys),12):yield keys[a:a+12]
    if not args.no_model:
        report=[0]*6
        longest=[0,'']
        for group in groups(ids):
            nums,high=p.evaluate(MODEL,group)
            longest=max(longest,high)
            for i,n in enumerate(nums):report[i]+=n
        print('PASS model',track,report,'runs,events,writes,changes,aliases,removed; longest',longest,flush=True)
    for w in args.widths:
        p.set_viewport_size({'width':w,'height':820 if w>500 else 750})
        checks=cases=0
        for group in groups(ids):
            # Large sweeps can render over 100k independent DOM snapshots. Use
            # bounded tabs and report exact checkpoints for interrupted runs.
            if args.every and (cases%108==0):
                assert not err and not any('/engine/' in s for s in req),err
                p.context.close()
                p,err,req=fresh(browser,base)
                p.set_viewport_size({'width':w,'height':820 if w>500 else 750})
                p.goto(base+track+'.html#map',wait_until='load')
            try:nums=p.evaluate(SWEEP,[group,'all' if args.every else args.deep])
            except Exception:
                print('Stopped in',group,'retry from',args.after+cases//3,'width',w,flush=True)
                if err:print('Browser error',err[:2],flush=True)
                raise
            cases+=nums[0]
            checks+=nums[1]
            assert not err,err[:2]
            if args.every or not cases%216:
                print(track,w,cases//3,'/',len(ids),'units',checks,'stops',flush=True)
        assert cases==len(ids)*3
        print('PASS',track,w,'width',len(ids),'units',cases,'runs',checks,'stops',flush=True)
    assert not err,err[:3]
    assert not any('/engine/' in s for s in req)
    p.context.close()

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--browser',choices=['chromium','webkit','firefox'],default='chromium')
    cli.add_argument('--live',action='store_true')
    cli.add_argument('--no-model',action='store_true')
    cli.add_argument('--track',choices=['both','cpp','python'],default='both')
    cli.add_argument('--widths',type=int,nargs='*',default=[320,1366])
    cli.add_argument('--only',nargs='+')
    cli.add_argument('--deep',action='store_true',help='Visit all steps of runs shorter than 120 events and sample 5 in longer runs')
    cli.add_argument('--every',action='store_true',help='Also render every event of long loops, including multi-thousand step traces')
    cli.add_argument('--after',type=int,default=0)
    cli.add_argument('--until',type=int,default=None)
    args=cli.parse_args()
    with pages(args.live) as base,sync_playwright() as pw:
        b=getattr(pw,args.browser).launch()
        print(args.browser,b.version,base,flush=True)
        for track in (('python','cpp') if args.track=='both' else [args.track]):
            run(b,base,args,track)
        b.close()

if __name__=='__main__':main()
