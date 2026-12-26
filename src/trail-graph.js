// A scenic road suggests a direction. Only the study graph defines prerequisites.
const Trails=(()=>{
  const {stations,routes,districts}=DATA.trails;
  const records=Object.fromEntries(topics.map(t=>[t.code,t]));
  const byId=new Map(routes.map(r=>[r.id,r]));
  // A chapter has one home in the new map. The classic branches and itineraries
  // remain separate views of exactly the same station and progress records.
  const homes=new Map(),districtRoutes=new Map(),landsById=new Map();
  const lands=DATA.trails.lands.map((item,i)=>{
    const codes=item.parts.flatMap(p=>p.codes);
    const land={...item,codes,index:i,id:'region-'+item.id,key:item.id};
    const make=(id,name,group,part)=>{
      const n=group.filter(c=>records[c]).length;
      const kind=n===0?'主線':n===group.length?'選修':'主線與選修';
      districtRoutes.set(id,{id,name,kind,codes:group,about:land.about,regional:item.id,part})
    };
    make(land.id,land.name,codes,0);
    item.parts.forEach((p,j)=>make(land.id+'-'+(j+1),p.name,p.codes,j+1));
    codes.forEach(c=>homes.set(c,land));
    landsById.set(land.key,land);
    return land
  });
  const homeOf=c=>homes.get(c);
  const getLand=k=>landsById.get(k);
  const all=Object.keys(stations);
  const has=c=>typeof c==='string'&&Object.hasOwn(stations,c);
  const validFamiliar=a=>a===undefined||Array.isArray(a)&&a.length<=all.length&&a.every(has)&&new Set(a).size===a.length;
  const num=c=>Number(c.slice(1));
  const title=c=>records[c]?.title||W[num(c)-1].title;
  const label=c=>stations[c].label;
  const area=c=>records[c]?groups[records[c].g].name:B[W[num(c)-1].b].name;
  const href=c=>records[c]?'#elective/'+records[c].id:goWeek(num(c));
  const complete=c=>records[c]?isComplete(records[c].id):done(num(c));
  const known=c=>complete(c)||state.familiar.includes(c);
  const hours=c=>records[c]?.h||5;
  const time=codes=>codes.reduce((s,c)=>s+hours(c),0);
  const memKey='codetree.map.v1.'+DATA.track;
  let lastMap='';
  function visit(hash){
    lastMap=hash;
    try{localStorage.setItem(memKey,hash)}catch{}
  }
  function remember(r,c){
    const hash='#map/'+(r.id==='world'?'network':r.id)+'/'+c;
    visit(hash);
    if(location.hash!==hash)history.replaceState(null,'',hash)
  }
  function recalled(){
    if(lastMap)return lastMap;
    try{const s=localStorage.getItem(memKey);if(/^#map\/[a-zA-Z0-9-]+\/[PC]E?\d\d$/.test(s))return s}catch{}
    return '#map/world/'+tag(next()||24)
  }
  function choice(c,context=[],via=''){
    const ors=stations[c].oneOf;
    if(!ors.length)return '';
    // One finished branch is enough to enter the final project.
    const onRoute=ors.filter(id=>context.includes(id));
    return ors.includes(via)?via:onRoute.length===1?onRoute[0]:ors.find(known)||onRoute[0]||ors[state.order[0]-1]
  }
  function preId(c,r){
    if(!r||![tag(23),tag(24)].includes(c))return 'pre-'+c;
    const one=stations[tag(23)].oneOf.filter(id=>r.codes.includes(id));
    // A shared prerequisite link must retain an explicitly chosen branch.
    return 'pre-'+c+(one.length===1?'-'+one[0]:'')
  }
  function direct(c,context,via){
    const either=choice(c,context,via);
    return either?[...stations[c].needs,either]:stations[c].needs
  }
  // Expand only unmastered prerequisites, once and before their first use.
  // The full trace intentionally retains mastered steps and the original order of edges.
  function trace(codes,full=false,via=''){
    const seen=new Set(),ordered=[],extra=[],adj=new Map();
    function add(c,requested){
      if(seen.has(c)||!full&&!requested&&known(c))return;
      seen.add(c);
      const refs=full||!known(c)?direct(c,codes,via):[];
      adj.set(c,refs);
      refs.forEach(n=>add(n,false));
      ordered.push(c);
      if(!codes.includes(c))extra.push(c)
    }
    codes.forEach(c=>add(c,true));
    return {ordered,extra,adj}
  }
  function catalog(id){
    if(districtRoutes.has(id))return districtRoutes.get(id);
    if(/^block-[0-5]$/.test(id)){
      const i=Number(id.at(-1)),b=B[i];
      return {id,regional:i,kind:'主線',codes:b.ids.map(tag),name:b.name,about:b.desc,goal:b.project}
    }
    if(id.startsWith('zone-')){
      const k=id.slice(5),g=groupById.get(k),i=districts.findIndex(trio=>trio.includes(k));
      if(g&&i>=0)return {id,regional:i+1,kind:'選修',codes:DATA.trails.areas[k],name:g.name,about:g.desc}
    }
    if(id==='world')return {id,kind:'全圖',codes:all,name:bluePark?'雪嶺大陸':'青森大陸',about:'自由探索主線、專題與十二個選修區。'};
    if(id==='mine'&&state.ex.list.length)return {id,kind:'自選',codes:state.ex.list.map(k=>topic(k).code),name:'我的選修路線',about:'沿用「我的路線」的選修順序。'};
    return byId.get(id)
  }
  function route(id){
    if(id==='network')return catalog('world');
    if(/^pre-[PC]E?\d\d(-[PC]\d\d)?$/.test(id)){
      const [,target,via]=id.split('-');
      if(has(target)&&(!via||[tag(23),tag(24)].includes(target)&&stations[tag(23)].oneOf.includes(via))){
        const dag=trace([target],true,via),codes=dag.ordered;
        return {id,kind:'先備',name:label(target)+'的先備',target,codes,dag,via:choice(tag(23),codes,via),about:'沿箭頭從左往右讀。匯合處需要多項能力，已掌握的站可以略過。'}
      }
    }
    if(id.startsWith('plan-')){
      const base=catalog(id.slice(5));
      if(base&&base.id!=='world')return {...base,id,kind:'補強',name:base.name+' · 含先備',base,codes:trace(base.codes).ordered}
    }
    return catalog(id)||catalog('world')
  }
  function district(c){
    return records[c]?'zone-'+groups[records[c].g].id:'block-'+W[num(c)-1].b
  }
  function requested(){
    let [,id,code]=location.hash.slice(1).split('/');
    if(id==='world'&&has(code))id=district(code);
    if(id==='locate'&&has(code))id=homeOf(code).id;
    const r=route(id||'world');
    if(!r.codes.includes(code))code=r.target||r.codes.find(c=>!known(c))||r.codes[0];
    return {r,code}
  }
  function layout(r){
    const nodes=[],by=new Map(),roads=[];
    function put(c,x,y,district=area(c)){
      const n={c,x,y,district,from:[],to:[]};nodes.push(n);by.set(c,n);return n
    }
    function link(s,t,bends=[]){
      const a=by.get(s),b=by.get(t);
      a.to.push(t);b.from.push(s);
      const dx=b.x-a.x,dy=b.y-a.y;
      if(!bends.length){
        const wave=dy===0?(roads.length%2===0?1:-1)*20:0;
        bends=[[a.x+dx*.36,a.y+dy*.19+wave],[b.x-dx*.36,b.y-dy*.19+wave]]
      }
      const rail=ParkArt.rail([[a.x,a.y],...bends,[b.x,b.y]]);
      roads.push({a,b,rail})
    }
    function line(codes){for(let i=1;i<codes.length;i++)link(codes[i-1],codes[i])}
    if(r.id==='world'){
      [[140,0],[314,-91],[450,92],[598,-88],[744,94],[933,0]].forEach(([x,y],i)=>put(tag(i+1),x,y));
      line(B[0].ids.map(tag));
      put(tag(23),2080,0);put(tag(24),2320,0);link(tag(23),tag(24));
      districts.forEach((trio,j)=>{
        const y=[-354,-119,119,354][j];
        const path=B[j+1].ids.map(tag);
        path.forEach((c,i)=>put(c,1180+i*218,y+[0,-19,19,0][i]));
        line([tag(6),...path]);link(path.at(-1),tag(23));
        const [upper,lower,east]=trio.map(k=>DATA.trails.areas[k]);
        for(const [row,chain] of [upper,lower].entries()){
          const yy=[-808,-585,-368,-156,156,368,585,808][2*j+row];
          chain.forEach((c,i)=>put(c,2510+i*225,yy+[0,18,-18,4,0][i]));
          link(path.at(-1),chain[0],[[1980,y+(yy-y)*.55],[2150,yy],[2350,yy+(row?12:-12)]]);
          line(chain)
        }
        const ty=[-669,-238,238,669][j];
        east.forEach((c,i)=>put(c,3660+232*i,ty+[0,46,-21,-55,25][i]));
        line(east);[upper,lower].forEach(source=>link(source.at(-1),east[0]))
      })
    }else if(r.dag){
      const depth=new Map(),columns=[];
      for(const c of r.codes){
        const level=Math.max(0,...r.dag.adj.get(c).map(x=>1+depth.get(x)));
        depth.set(c,level);(columns[level]??=[]).push(c)
      }
      columns.forEach((column,i)=>column.forEach((c,j)=>put(c,146+i*257,(j-(column.length-1)*.5)*190)));
      // Hide transitive shortcuts from the drawing while retaining every direct reference in the reader.
      const ancestors=new Map();
      for(const to of r.codes){
        const refs=r.dag.adj.get(to),prior=new Set(refs.flatMap(c=>[...ancestors.get(c)]));
        refs.filter(c=>!prior.has(c)).forEach(c=>{
          const a=by.get(c),b=by.get(to);
          if(b.x-a.x>260){
            // Route a long edge around intervening columns. Leave a clear
            // approach on both sides, even when several stops share a column.
            const mid=nodes.filter(n=>n.x>a.x&&n.x<b.x).map(n=>n.y);
            const lower=Math.max(...mid)+140,upper=Math.min(...mid)-152;
            const distance=y=>Math.abs(a.y-y)+Math.abs(b.y-y);
            const row=distance(lower)<=distance(upper)?lower:upper;
            const path=[[a.x+88,a.y],[a.x+164,row]];
            const count=Math.ceil((b.x-a.x-328)/85);
            for(let i=1;i<count;i++)path.push([a.x+164+(b.x-a.x-328)*i/count,row]);
            path.push([b.x-164,row],[b.x-88,b.y]);
            link(c,to,path)
          }else link(c,to)
        });
        ancestors.set(to,new Set([...refs,...prior]))
      }
    }else{
      r.codes.forEach((c,i)=>put(c,140+i*228,[0,-78,66,8,-67,78][i%6]));
      line(r.codes)
    }
    const xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y);
    // Keep room for signs and station sprites. Extend the backdrop at either edge.
    const bounds={left:Math.min(...xs)-122,right:Math.max(...xs)+130,top:Math.min(...ys)-154,bottom:Math.max(...ys)+96};
    if(r.dag)for(const {rail} of roads)for(const [,y] of rail.samples){
      bounds.top=Math.min(bounds.top,y-40);bounds.bottom=Math.max(bounds.bottom,y+40)
    }
    return {nodes,by,roads,bounds,world:r.id==='world'}
  }
  return {all,stations,routes,records,lands,homeOf,getLand,has,validFamiliar,num,title,label,area,href,complete,known,hours,time,visit,remember,recalled,choice,preId,direct,trace,route,requested,layout,catalog,district}
})();
