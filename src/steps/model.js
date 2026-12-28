// Each variable belongs to a call, not merely a function name. Per-lane
// version lists allow scrubbing 10,000+ events without copying entire heaps.
const StepModel=(()=>{
  const shorten=(s,max=65)=>s.length>max?s.slice(0,max-1)+'…':s;
  const label=f=>f==='<module>'?'主程式':f==='<genexpr>'?'產生式':f==='<lambda>'?'匿名函式':f;
  const identifier=id=>(id<0?'R':bluePark?'S':'O')+Math.abs(id);
  function display(v){
    if(v==='...')return '暫停讀取';
    if(v==='?')return '尚未確認初始化';
    if(!bluePark)return v;
    if(v==='owns')return '持有資源';
    if(v==='expired')return '目標已失效';
    if(v==='pointer')return '指標';
    if(/^owns \(\d+\)$/.test(v))return '持有資源 · 計數 '+v.slice(6,-1);
    if(/^nullptr \(\d+\)$/.test(v))return 'nullptr · 計數 '+v.slice(9,-1);
    return v
  }
  const summary=o=>{
    if(!o)return '尚未出現';
    const val=o[1];
    if(!bluePark&&['dict','Counter','OrderedDict','defaultdict','list','tuple','set','frozenset','deque'].includes(o[0])){
      const d=['dict','Counter','OrderedDict','defaultdict'].includes(o[0]);
      const n=parseInt(val),tuple=o[0]==='tuple',set=o[0].includes('set');
      if(!n&&set)return o[0]+'()';
      const brace=d||set;
      let text=(brace?'{':tuple?'(':'[')+o[2].slice(0,4).map(([k,v])=>(d?k+'∶ ':'')+shorten(v,16)).join(', ')+
        (n>Math.min(o[2].length,4)?'…':'')+(brace?'}':tuple?n===1?',)':')':']');
      return ['deque','frozenset'].includes(o[0])?o[0]+'('+text+')':text
    }
    if(bluePark&&o[2].length&&/^owns/.test(val)){
      const [,detail,id]=o[2][0];
      return identifier(id)+(detail?' · '+shorten(detail,30):'')+(val.includes('(')?' × '+val.slice(6,-1):'')
    }
    if(bluePark&&val==='pointer'&&o[2][0]?.[2])return '指向 '+identifier(o[2][0][2]);
    if(o[2].length&&(bluePark?/^欄位 × /.test(val):/^〈.+〉$/.test(val))){
      return '{'+o[2].slice(0,3).map(([k,v])=>k+'='+shorten(v,12)).join(', ')+(o[2].length>3?'…':'')+'}'
    }
    if(o[2].length&&/^size = /.test(val)){
      const xs=o[2].filter(([k])=>k!=='data').map(([,v])=>shorten(v,14));
      if(xs.length)return '['+xs.slice(0,5).join(', ')+(xs.length>5?'…':'')+']'
    }
    return shorten(display(val))
  };
  const lower=(a,x)=>{
    let l=0,r=a.length;
    while(l<r){const i=(l+r)>>1;if(a[i][0]<=x)l=i+1;else r=i}
    return l
  };
  function model(source,output,rows){
    const lines=source.replace(/\n$/,'').split('\n'),lanes=new Map(),events=[],byLine=new Map(),writes=[],important=[];
    const stdout=new TextEncoder().encode(output),decoder=new TextDecoder();
    const read=(n,start=0)=>decoder.decode(stdout.subarray(start,n));
    const all=new Map(),classes=new Set();
    rows.forEach(([line,kind,thread,frames,delta,cursor,hint],i)=>{
      if(!lanes.has(thread))lanes.set(thread,{objects:new Map(),last:null});
      const lane=lanes.get(thread),before=events[i-1]?.cursor||0;
      if(!byLine.has(line))byLine.set(line,[]);
      if(!all.has(kind))all.set(kind,0);
      all.set(kind,all.get(kind)+1);
      const hits=byLine.get(line);
      hits.push(i);
      const stack=frames??lane.last.stack;
      if(!bluePark&&kind==='enter'&&stack.length&&/^\s*class\s+/.test(lines[line-1])){
        const [,label]=stack.at(-1);
        if(label!=='<module>')classes.add(thread+' '+stack.at(-1)[0])
      }
      const touched=new Set();
      for(const [k,obj] of Object.entries(delta)){
        const id=Number(k);
        if(!lane.objects.has(id))lane.objects.set(id,[]);
        lane.objects.get(id).push([i,obj]);
        touched.add(id)
      }
      const atClass=stack.length&&classes.has(thread+' '+stack.at(-1)[0]);
      const point={i,line,kind,thread,stack,hint,touched,cursor,before,atClass,turn:hits.length,prev:lane.last,version:lane.objects};
      events.push(point);lane.last=point;
      if(cursor>before)writes.push(i);
      if(frames!==null||touched.size||cursor>before||['exception','return','yield','true','false'].includes(kind))important.push(i)
    });
    const object=(ev,id)=>{
      const versions=ev?.version.get(id);
      return versions?.[lower(versions,ev.i)-1]?.[1]
    };
    function names(ev){
      const found=new Map();
      if(ev)for(const [fid,name,list] of ev.stack){
        const count=new Map();
        for(const [who,id,flag] of list){
          const serial=(count.get(who)||0)+1;
          count.set(who,serial);
          const key=fid+' '+serial+' '+who;
          found.set(key,{key,fid,owner:label(name),who,id,flag,serial,obj:object(ev,id)})
        }
      }
      return found
    }
    function view(i){
      const point=events[i],previous=point.prev;
      const now=names(point),old=names(previous);
      const groups=new Map(),changes=[],removed=[],nested=new Set();
      function touched(id,seen){
        if(point.touched.has(id))return true;
        if(id<=0||seen.has(id)||seen.size>=120)return false;
        seen.add(id);
        const obj=object(point,id);
        const hit=!!obj?.[2].some(([,v,k])=>k>0&&touched(k,seen));
        if(hit)nested.add(id);
        return hit
      }
      for(const name of now.values()){
        const {key,id,obj}=name,was=old.get(key);
        if(!groups.has(id))groups.set(id,{id,obj,prior:object(previous,id),names:[]});
        groups.get(id).names.push(name);
        if(!was)name.change='new';
        else if(id!==was.id)name.change='bind';
        else if(point.touched.has(id))name.change='write';
        else if(touched(id,new Set())){name.change='inner';nested.add(id)}
        if(name.change){name.was=was;changes.push(name)}
      }
      for(const [key,name] of old)if(!now.has(key))removed.push(name);
      const active=point.stack.at(-1);
      const added=read(point.cursor,point.before);
      return {point,previous,now,old,groups,changes,removed,nested,active,added,
        output:read(point.cursor),get:id=>object(point,id),prior:id=>object(previous,id),
        code:lines[point.line-1]||'',next:events[i+1],lines,number:events.length}
    }
    // Cache only a few requested tracks, not a full copy of each stack
    // at every stop. A write to a member matters even if its parent is stable.
    const paths=new Map();
    function history(thread,key){
      const tag=thread+' '+key;
      if(paths.has(tag))return paths.get(tag);
      const result=[];
      let prior;
      for(const p of events){
        if(p.thread!==thread)continue;
        const val=names(p).get(key);
        const seen=new Set();
        function nestedChange(id,depth=0){
          if(!id||seen.size>100||seen.has(id)||depth>4)return;
          seen.add(id);
          const dst=object(p,id);
          if(p.touched.has(id))return [id,dst];
          for(const [,text,to] of dst?.[2]||[]){
            if(to>0){const found=nestedChange(to,depth+1);if(found)return found}
          }
        }
        const sub=val&&p.touched.size&&nestedChange(val.id);
        if(val?.id!==prior?.id||val?.obj!==prior?.obj||sub){
          result.push([p.i,p.line,val?.id,val?.obj,sub&&sub[0]!==val?.id?sub:null]);prior=val
        }
      }
      if(paths.size>=6)paths.delete(paths.keys().next().value);
      paths.set(tag,result);
      return result
    }
    return {lines,byLine,writes,events,view,history,important,threads:lanes.size,all}
  }
  return {model,label,identifier,shorten,summary,display}
})();
