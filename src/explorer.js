// Independent electives. Human-readable IDs survive changes of order, name and artwork.
const atlas=DATA.atlas,groups=atlas.groups,topics=atlas.topics,goals=atlas.routes;
const topicsById=new Map(topics.map(t=>[t.id,t]));
const groupById=new Map(groups.map(g=>[g.id,g]));
const topic=id=>topicsById.get(id);
const explorePages=['atlas','branches','routes','journey','elective'];
let fieldX='',projectOrigin=null;
const fieldByKey=k=>atlas.fields.find(f=>f.id===k);
function knowledgeMenu(){
  const selected=fieldByKey(fieldX);
  return '<div class="field-row"><label for="x-field">'+ic('book',17)+'電腦科學領域</label>'+
    '<select id="x-field">'+options({all:'全部 17 個領域',...Object.fromEntries(atlas.fields.map(f=>[f.id,f.id+' · '+f.name]))},fieldX||'all')+'</select>'+
    '<p>'+(selected?esc(selected.question):'想從學科切入，可以先選演算法、軟體工程或人工智慧。')+
    '</p><a href="'+atlas.source+'" target="_blank" rel="noopener noreferrer" title="領域依據 CS2023，練習對應由本地圖整理">CS2023 '+ic('out',15)+'</a></div>'
}
const emptyExplore=()=>({list:[],bits:{}});
let region=0,lastExplorer='atlas',searchX={q:'',hours:'all',status:'all'};
const relatedTopics=k=>topics.filter(t=>t.refs.includes(k));
function goodExplore(x){
  if(x===undefined)return true;
  const ids=a=>Array.isArray(a)&&a.length<=topics.length&&a.every(id=>topicsById.has(id))&&new Set(a).size===a.length;
  return !!x&&typeof x==='object'&&Object.keys(x).length===2&&ids(x.list)&&
    !!x.bits&&typeof x.bits==='object'&&!Array.isArray(x.bits)&&
    Object.entries(x.bits).every(([id,n])=>topicsById.has(id)&&Number.isInteger(n)&&n>=0&&n<=7)
}
function mergeExplore(x){
  if(!x)return;
  const dest=state.ex;
  dest.list=[...new Set([...dest.list,...x.list])];
  for(const [id,mask] of Object.entries(x.bits))dest.bits[id]=(dest.bits[id]||0)|mask
}
const parts=t=>[['先試一個例子',t.first,t.h/5],['動手做作品',t.lab,t.h*3/5],['驗收與回顧',t.check,t.h/5]];
const bits=id=>state.ex.bits[id]||0;
const isComplete=id=>bits(id)===7;
const remaining=t=>parts(t).reduce((n,part,i)=>n+((bits(t.id)&(1<<i))?0:part[2]),0);
const completedTopics=()=>topics.filter(t=>isComplete(t.id)).length;
const isPlanned=id=>state.ex.list.includes(id);
const remainingFor=ids=>ids.reduce((n,k)=>n+remaining(topic(k)),0);
const nChecked=id=>[1,2,4].filter(i=>bits(id)&i).length;
const topicLink=(t,code=false)=>'<a class="topic-link" href="#elective/'+t.id+'">'+(code?t.code+'　':'')+esc(t.title)+'</a>';
const exStatus=id=>isComplete(id)?'已完成':bits(id)?'進行中':isPlanned(id)?'已排入':'選修';
const domainLink=g=>'#atlas/'+g.id;
function groupIcon(g){
  return '<canvas class="badge-art" width="154" height="152" aria-hidden="true" data-badge="'+g.i+'"></canvas>'
}
const badges=new Map();
function landmark(i){
  if(!badges.has(i))badges.set(i,ParkArt.island(track==='cpp',i,true));
  return badges.get(i)
}
function drawBadges(){
  document.querySelectorAll('canvas[data-badge]').forEach(c=>{
    const pic=landmark(+c.dataset.badge);
    const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;
    pic.draw(ctx,.8,-2,-14,.8)
  })
}
function planToggle(t,large=false){
  const on=isPlanned(t.id);
  return '<button data-pick="'+t.id+'" class="'+(large?'button '+(on?'light':'primary'):'pick-btn')+'" aria-pressed="'+on+'" title="'+(on?'從我的路線移出':'加入我的路線')+'" aria-label="'+(on?'移出路線 ':'加入路線 ')+esc(t.title)+'">'+ic(on?'check':'add',large?18:17)+(large?(on?'已加入路線':'加入我的路線'):'')+'</button>'
}
function topicRow(t){
  return '<div class="topic-row"><a href="#elective/'+t.id+'"><span class="x-code '+(isComplete(t.id)?'is-done':'')+'">'+(isComplete(t.id)?ic('check',15):t.code)+'</span><span>'+esc(t.title)+(bits(t.id)?'<small>'+exStatus(t.id)+' · '+nChecked(t.id)+'/3</small>':'')+'</span><small>'+t.h+' 小時</small></a>'+planToggle(t)+'</div>'
}
function exTop(active){
  const where=[['atlas','park','群島地圖'],['branches','tree','分支樹'],['routes','flag','作品路線'],['journey','mark','我的路線']];
  const label=mass=>mass==='journey'?'我的路線':'探索分支';
  return '<div class="explore-top"><div><h1>'+lang+' <span>'+label(active)+'</span></h1><p>12 個領域 · 60 個選修 · '+completedTopics()+' 個已完成</p></div><div class="x-nav" role="navigation" aria-label="選修導覽">'+where.map(([p,i,t])=>'<a '+(active===p?'aria-current="page"':'')+' href="'+(p==='atlas'?domainLink(groups[region]):'#'+p)+'">'+ic(i,17)+t+(p==='journey'?'<b id="selected-num">'+state.ex.list.length+'</b>':'')+'</a>').join('')+'</div></div>'
}
function xSearch(){
  return '<div class="x-tools"><label class="search">'+ic('search',19)+'<input id="x-query" type="search" autocomplete="off" aria-label="搜尋全部選修" placeholder="搜尋 60 個方向，如 '+(track==='python'?'AI、音樂':'遊戲、GPU')+'…" value="'+esc(searchX.q)+'"></label>'+
    '<select id="x-hours" aria-label="依選修時數篩選">'+options({all:'不限時數',s5:'5 小時',s10:'10 小時',s15:'15 小時'},searchX.hours)+'</select>'+
    '<select id="x-status" aria-label="依選修狀態篩選">'+options({all:'全部狀態',new:'未開始',doing:'進行中',done:'已完成',ready:'已具備先備',added:'已排入',lab:'有起步題',mistake:'自測待複習',untested:'自測未作答'},searchX.status)+'</select>'+
    '<button class="text-action" data-x="reset">清除篩選</button></div>'
}
const labObject=URL.createObjectURL(new Blob([Uint8Array.from(atob(labArchive),c=>c.charCodeAt(0))],{type:'application/zip'}));
function labDownload(name='下載選修練習包'){
  return '<a class="lab-download" href="'+labObject+'" download="CodeTree-'+track+'-electives.zip">'+ic('download',16)+name+'</a>'
}
function firstExercise(t){
  if(!t.warmup)return '';
  const w=t.warmup;
  return '<div class="lab-card"><div>'+ic('code',17)+'<strong>起步題 · '+esc(w.name)+'</strong></div>'+
    '<p>'+esc(w.task)+'</p><details><summary>下載與執行 · 5 項檢查</summary><p>將練習包解壓到新資料夾，打開 '+t.code+(track==='python'?'.py':'.cpp')+'。在同一層開啟 PowerShell，先跑一次，預期會看到 0/5。</p>'+labDownload(lang+' 選修練習包 · 12 題')+'<pre>'+esc(w.commands)+'</pre><p>補完 solve 再重跑，通過後新增自己的反例。answers 放有參考解。這一小題只檢查核心觀念。</p></details>'+
    '<details><summary>看一個提示</summary><p>'+esc(w.hint)+'</p></details></div>'
}
function regionPanel(g){
  return '<div class="region-title"><span>領域 '+two(g.i+1)+' / 12</span><a class="text-action" href="#map/area-'+g.id+'">'+ic('route',15)+'沿地圖走</a><a class="iconbtn" href="'+g.uri+'" title="領域筆記" aria-label="開啟'+g.name+'領域筆記">'+ic('note',19)+'</a></div>'+
    '<h2>'+esc(g.name)+'</h2><p>'+esc(g.desc)+'</p><div class="x-lines">'+g.ids.map(id=>topicRow(topic(id))).join('')+'</div>'+
    '<a class="warm-link" href="#elective/'+g.warmup+'">'+ic('code',17)+'<span>起步題 · '+topic(g.warmup).warmup.name+'</span>'+ic('right',16)+'</a><div class="x-panel-bottom"><button class="text-action to-region" data-x="to-map">'+ic('up',16)+'回到小島</button><small>點名稱看任務，按 ＋ 排入路線。</small><a href="#journey">我的路線 '+ic('right',15)+'</a></div>'
}
function regionBoard(){
  return '<div class="atlas-grid"><div class="region-map" role="group" aria-label="十二個選修領域，方向鍵切換，Enter 開啟"><canvas id="discovery-sea" aria-hidden="true"></canvas>'+
    groups.map(g=>'<button class="region-key" type="button" data-region="'+g.i+'" aria-controls="region-detail" aria-pressed="'+(g.i===region)+'" aria-label="'+g.name+'，'+g.ids.filter(isComplete).length+' / 5 個完成"><canvas aria-hidden="true"></canvas><span><i>'+two(g.i+1)+'</i>'+esc(g.name)+(g.ids.every(isComplete)?'<b class="all-star" aria-hidden="true">★</b>':'')+'</span></button>').join('')+
    '<button class="toy round atlas-motion" data-motion aria-label="暫停地圖動畫"></button></div>'+
    '<aside id="region-detail" class="panel" aria-live="polite" tabindex="-1">'+regionPanel(groups[region])+'</aside></div>'+
    '<div class="x-hint"><span>'+ic('info',16)+'選修另計時數，軌道只供導覽。</span>'+labDownload('選修練習包 · 12 題')+rootNote(atlas.uri,'探索地圖筆記')+'</div>'
}
function regionTree(filtered){
  if(!filtered.length)return '<div class="panel blank">'+ic('search',29)+'<h3>沒有符合的選修</h3><p>試試縮短關鍵字，或調整時數和進度。</p><button class="button light" data-x="reset">清除篩選</button></div>';
  return '<div class="x-hint"><strong role="status">找到 '+filtered.length+' 個方向</strong><span>點名稱查看建議先備與實作。</span>'+labDownload('選修練習包 · 12 題')+rootNote(atlas.uri,'探索地圖筆記')+'</div><div class="x-tree">'+
    groups.map(g=>{
      const selected=filtered.filter(t=>t.g===g.i);
      return selected.length?'<section class="panel tree-group"><a href="'+domainLink(g)+'" class="tree-title" data-show-group>'+groupIcon(g)+'<span><small>領域 '+two(g.i+1)+'</small><h2>'+g.name+'</h2></span>'+ic('park',18)+'</a><div class="tree-list">'+selected.map(topicRow).join('')+'</div></section>':''
    }).join('')+'</div>'
}
function normalizeSearch(value){return value.normalize('NFKC').toLowerCase().replaceAll('臺','台').replaceAll('軟體','軟件')}
const topicIndex=topics.map(t=>normalizeSearch([t.code,t.title,t.tags,groups[t.g].name,t.why,t.lab,t.warmup?.name,...t.refs.map(k=>DATA.res[k].title),...t.needs.map(n=>DATA.prefix+String(n).padStart(2,'0'))].join(' ')));
function searchTopics(){
  const subject=fieldByKey(fieldX);
  const query=normalizeSearch(searchX.q.trim()).split(/\s+/).filter(Boolean),s=searchX.status;
  return topics.filter((t,n)=>(!subject||subject.ids.includes(t.id))&&(searchX.hours==='all'||'s'+t.h===searchX.hours)&&
    (s==='all'||s==='ready'&&Trails.direct(t.code).every(Trails.known)||s==='new'&&!bits(t.id)||s==='doing'&&bits(t.id)&&!isComplete(t.id)||s==='done'&&isComplete(t.id)||s==='added'&&isPlanned(t.id)||s==='lab'&&t.warmup||s==='mistake'&&needsReview(t)||s==='untested'&&!answered(t))&&query.every(q=>topicIndex[n].includes(q)))
}
const hasXFilter=()=>!!(fieldX||searchX.q.trim()||searchX.hours!=='all'||searchX.status!=='all');
function clearTopicSearch(){fieldX='';searchX={q:'',hours:'all',status:'all'}}
function showExploreResults(){
  Park.stop();
  const showMap=current==='atlas'&&!hasXFilter();
  $('#explore-results').innerHTML=showMap?regionBoard():regionTree(searchTopics());
  if(showMap)Park.attach($('.region-map'),expeditionRenderer);
  else drawBadges()
}
function explorerPage(arg){
  if(current==='atlas'&&groupById.has(arg))region=groupById.get(arg).i;
  if(current==='branches'&&fieldByKey(arg)&&fieldX!==arg){clearTopicSearch();fieldX=arg}
  if(current==='atlas')fieldX='';
  if(current==='elective')return elective(topic(arg));
  lastExplorer=current;
  if(current==='routes'){
    projectOrigin=goals.findIndex((p,i)=>String(i)===arg);
    return exTop(current)+projectList()
  }
  if(current==='journey')return exTop(current)+journey();
  return exTop(current)+xSearch()+(current==='branches'?knowledgeMenu():'')+'<div id="explore-results"></div>'
}

function expeditionRenderer(el){
  const bg=el.querySelector('#discovery-sea'),ctx=bg.getContext('2d',{alpha:false});
  const signs=[...el.querySelectorAll('[data-region]')];
  const places=signs.map((button,i)=>{
    const c=button.querySelector('canvas');c.width=198;c.height=227;
    return {button,c,ctx:c.getContext('2d'),pic:landmark(i)}
  });
  let sea,cols=4;
  function resize(w,h){
    cols=w<478?2:w<650?3:4;
    const rows=12/cols,cell=w/cols,row=h/rows;
    const pixel=Math.min(1.7,cell/148,row/128);
    const sw=bg.width=Math.round(w/pixel),sh=bg.height=Math.round(h/pixel);
    const scale=Math.min(.92,cell/212,(row-31)/175),points=[];
    for(let i=0;i<12;i++){
      const r=Math.floor(i/cols),c=r%2?cols-1-i%cols:i%cols;
      const x=cell*(c+.5)+[.02,.025,-.025,-.02][c];
      const y=row*(r+.645)+(c%2?1:-1)*Math.min(6,row*.032)+(r===0?8:r===rows-1?-7:0);
      const item=places[i];
      item.button.style.left=x+'px';item.button.style.top=y+'px';
      item.button.style.setProperty('--scale',scale);
      item.button.style.setProperty('--buttonW',(cell*.96)+'px');
      item.button.dataset.cell=r*cols+c;
      points.push([Math.round(x/pixel),Math.round(y/pixel)])
    }
    sea=ParkArt.expedition(sw,sh,track==='cpp',points,cols);
    ctx.imageSmoothingEnabled=false;
  }
  function draw(t){
    if(!sea)return;
    sea.draw(ctx,t);
    for(const item of places){
      item.ctx.clearRect(0,0,item.c.width,item.c.height);
      item.pic.draw(item.ctx,t)
    }
  }
  el.onkeydown=e=>{
    const ds={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols};
    const b=e.target.closest('[data-region]');
    if(!b||!Object.hasOwn(ds,e.key))return;
    e.preventDefault();
    const idx=(+b.dataset.cell+ds[e.key]+12)%12;
    const to=signs.find(s=>+s.dataset.cell===idx);
    to.focus();selectGroup(+to.dataset.region,false)
  };
  return {resize,draw}
}
function selectGroup(i,scroll){
  region=i;
  const g=groups[i],detail=$('#region-detail');
  document.querySelectorAll('[data-region]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.region===i)));
  detail.innerHTML=regionPanel(g);
  if(location.hash!==domainLink(g))history.replaceState(null,'',domainLink(g));
  if(scroll&&matchMedia('(max-width:960px)').matches){
    detail.focus({preventScroll:true});detail.scrollIntoView({block:'start'})
  }
}
function relatedToUnit(n){
  const relevant=topics.filter(t=>t.needs.includes(n));
  if(!relevant.length)return '';
  return '<section class="panel block more after-unit"><h2>接著可以探索</h2><p>這些方向會用到 '+tag(n)+' 的觀念，不列入主線進度。</p><div class="x-lines">'+relevant.slice(0,3).map(topicRow).join('')+'</div>'+(relevant.length>3?'<button class="text-action" data-using="'+n+'">查看 '+relevant.length+' 個相關選修 '+ic('right',16)+'</button>':'')+'</section>'
}
function connections(t){
  const chain=goals.filter(p=>p.ids.includes(t.id));
  const nextIds=[...new Set(chain.map(p=>p.ids[p.ids.indexOf(t.id)+1]).filter(Boolean))];
  return '<section class="panel block more"><h2>延伸路線</h2><p>收錄在下列作品路線。先備單元可依程度選讀。</p><div class="project-links">'+
    chain.map(p=>'<a href="#routes/'+goals.indexOf(p)+'">'+ic('flag',16)+esc(p.title)+ic('right',16)+'</a>').join('')+'</div>'+
    (nextIds.length?'<div class="x-lines">'+nextIds.map(id=>topicRow(topic(id))).join('')+'</div>':'<a class="text-action" href="#week/23">整理成主線專題 '+ic('arrow',16)+'</a>')+'</section>'
}
function electiveNeeds(codes){
  return codes.map(c=>'<a class="extra-need" href="'+Trails.href(c)+'"><b>'+c+'</b><span>'+esc(Trails.title(c))+'</span>'+(Trails.known(c)?ic('check',16):'')+ic('right',16)+'</a>').join('')
}
function prerequisiteNotes(t){
  return Trails.direct(t.code).map(c=>'[['+(Trails.records[c]||W[Trails.num(c)-1]).note.split('/').at(-1)+']]')
}
function elective(t){
  const g=groups[t.g];region=g.i;
  const back=lastExplorer==='review'?reviewLink(t):lastExplorer==='routes'&&goals[projectOrigin]?'#routes/'+projectOrigin:
    lastExplorer==='branches'&&fieldX?'#branches/'+fieldX:['routes','branches','journey'].includes(lastExplorer)?'#'+lastExplorer:domainLink(g);
  const label=({review:'選修自測',journey:'我的路線',routes:'作品路線',branches:'分支樹'})[lastExplorer]||g.name;
  const refs=[...t.refs];
  const video=refs.find(k=>R[k].kind==='影片'),text=refs.find(k=>R[k].kind!=='影片');
  const rest=refs.filter(k=>k!==video&&k!==text);
  const tasks=parts(t).map(([name,desc,h],i)=>'<label class="task"><input type="checkbox" data-skill="'+t.id+'" data-step="'+i+'" '+(bits(t.id)&(1<<i)?'checked':'')+'><span><b>'+name+' · '+h+' 小時</b><span>'+esc(desc)+'</span></span></label>').join('');
  return trailCrumb(t.code,back,label)+
    '<div class="weekhead x-head"><span class="pill t0">'+esc(g.name)+' · 選修 '+t.h+' 小時</span><h1 class="zh">'+esc(t.title)+'</h1><p>'+esc(t.why)+'</p></div>'+
    '<div class="lesson"><div><section class="panel block tasksbox"><div class="row"><h2>實作任務</h2><span id="skill-status" role="status">'+nChecked(t.id)+' / 3 完成</span></div>'+inWorksheet(t)+firstExercise(t)+tasks+
    '<div class="xp-alert"><strong>'+ic('info',17)+'容易忽略的地方</strong><p>'+esc(t.trap)+'</p></div>'+
    '<div id="x-receipt">'+nextSteps(t)+'</div></section>'+
    (rest.length?'<section class="panel block more"><h2>延伸資源</h2>'+rest.map(k=>resCard(k,true)).join('')+'</section>':'')+connections(t)+'</div>'+
    '<div class="side"><section class="panel block prep"><h2>建議先備</h2><p>'+esc(Trails.stations[t.code].ability)+'</p>'+t.needs.map(n=>wRow(n)).join('')+
    electiveNeeds(Trails.direct(t.code).filter(c=>Trails.records[c]))+'<a class="view-route" href="#map/pre-'+t.code+'/'+t.code+'">'+ic('tree',16)+'追溯所有先備 '+ic('right',16)+'</a>'+
    '<div class="x-choices">'+planToggle(t,true)+'<a class="text-action" href="#journey">我的路線 '+ic('arrow',16)+'</a></div><div class="links">'+rootNote(t.uri,'選修筆記')+'<button class="text-action" data-sheet="'+t.id+'">'+ic('download',16)+'下載學習單</button></div></section>'+
    '<section class="panel block reading"><h2>先看這兩份</h2>'+[text,video].map(k=>resCard(k,true)).join('')+'</section></div></div>'
}
function nextSteps(t){
  const ids=state.ex.list.slice(state.ex.list.indexOf(t.id)+1);
  const nextId=isPlanned(t.id)&&ids.find(id=>!isComplete(id));
  return '<div class="x-next">'+(isComplete(t.id)?'<b>'+ic('check',17)+'完成 '+t.code+'</b>':'<span>預估剩餘 '+remaining(t)+' 小時</span>')+
    (nextId?'<a href="#elective/'+nextId+'">下一站 '+topic(nextId).code+' '+ic('arrow',16)+'</a>':'<a href="'+domainLink(groups[t.g])+'" data-show-group>回到群島地圖 '+ic('arrow',16)+'</a>')+'</div>'
}
function projectList(){
  return '<div class="x-info"><div><h2>從想完成的作品出發</h2><p>15 條建議路線，挑一條就能開始。加入時會保留現有順序、略過重複項目。時數不含主線先備。</p></div>'+hoursButton()+'</div>'+
    '<div class="projects">'+goals.map((p,i)=>{
      const rest=p.ids.filter(id=>!isPlanned(id)),h=remainingFor(p.ids);
      const selected=i===projectOrigin;
      return '<article class="panel project" id="p-'+i+'"'+(selected?' aria-current="location" tabindex="-1"':'')+'><div class="project-top">'+groupIcon(groups[topic(p.ids[0]).g])+'<div><small>'+(selected?'目前路線 ':'路線 ')+two(i+1)+'　·　'+p.h+' 小時</small><h2>'+esc(p.title)+'</h2></div></div><p>'+esc(p.goal)+'</p><ol>'+p.ids.map(id=>'<li class="'+(isComplete(id)?'x-finished':'')+'">'+topicLink(topic(id))+'<small>'+topic(id).h+' h</small></li>').join('')+'</ol><div class="row"><small>還需約 '+Math.ceil(h/state.hours)+' 週</small>'+
      (rest.length?'<button class="button light" data-project="'+i+'">'+ic('add',16)+'加入路線</button>':'<a class="text-action" href="#journey">已排入 '+ic('right',16)+'</a>')+'</div><a class="view-route" href="#map/project-'+(i+1)+'">'+ic('route',16)+'沿地圖走這條路線 '+ic('right',15)+'</a></article>'
    }).join('')+'</div><div class="x-hint">'+rootNote(atlas.routesUri,'作品路線筆記')+'</div>'
}

// One-hour granularity. Pack only unfinished tasks, in the learner's selected order.
function itinerary(){
  const weeks=[];
  for(const id of state.ex.list){
    const t=topic(id);
    parts(t).forEach(([name,,h],i)=>{
      if(bits(id)&(1<<i))return;
      while(h){
        let w=weeks.at(-1);
        if(!w||w.h>=state.hours){w={h:0,items:[]};weeks.push(w)}
        let used=Math.min(h,state.hours-w.h);
        w.items.push({t,name,h:used});w.h+=used;h-=used
      }
    })
  }
  return weeks
}
function compactExplore(){
  const route=state.ex.list,first=route.find(id=>!isComplete(id));
  const n=topics.filter(t=>bits(t.id)&&!isComplete(t.id)).length;
  return '<div class="x-summary"><div>'+ic('flag',22)+'<div><strong>探索分支 · 已完成 '+completedTopics()+' 個選修</strong><small>進行中 '+n+' 個　·　已排入 '+route.length+' 個　·　與主線分開計算</small></div></div><a class="text-action" href="#journey">'+(first?'接續 '+topic(first).code+' · ':'')+'我的路線 '+ic('right',16)+'</a></div>'
}
function journey(){
  const list=state.ex.list;
  const totalH=list.reduce((n,id)=>n+topic(id).h,0),left=remainingFor(list),nextId=list.find(id=>!isComplete(id));
  const active=topics.filter(t=>bits(t.id)&&!isPlanned(t.id));
  const need=[...new Set(list.filter(id=>!Trails.known(topic(id).code)).flatMap(id=>Trails.direct(topic(id).code)))].sort();
  const plan=itinerary();
  const intro='<div class="x-info"><div><h2>'+(list.length?list.length+' 個選修 · 共 '+totalH+' 小時':'先選一個想做的作品')+'</h2><p>'+(list.length?'已完成 '+list.filter(isComplete).length+' 個，剩餘約 '+left+' 小時。以每週 '+state.hours+' 小時專攻選修，預估還需 '+plan.length+' 週。':'從作品路線整組加入，或在地圖按 ＋ 自選。這裡的進度與 24 個主線單元分開。')+'</p></div>'+hoursButton()+'</div>';
  const unplanned=active.length?'<section class="panel block more"><h2>未排入的學習紀錄</h2><p>移出路線仍會保留勾選，隨時可再加入。</p>'+active.map(topicRow).join('')+'</section>':'';
  const buttons='<div class="x-choices"><a class="button light" href="#routes">'+ic('flag',17)+'選作品路線</a><a class="text-action" data-show-group href="#atlas">探索地圖 '+ic('arrow',16)+'</a></div>';
  if(!list.length)return intro+'<section class="panel blank journey-empty">'+groupIcon(groups[region])+'<h2>排出第一週</h2><p>從一個 5 小時的小作品開始，加入後就會看到每週任務。</p>'+buttons+'</section>'+unplanned;
  return intro+'<div class="journey-grid"><div><section class="panel block journey-list"><div class="row"><h2>學習順序</h2><a class="text-action" href="#routes">再加一條 '+ic('add',16)+'</a></div><p>上下箭頭調整排程。移出只改變清單，保留已完成的任務。</p><a class="view-route" href="#map/mine">'+ic('route',16)+'沿地圖走我的路線 '+ic('right',15)+'</a>'+
    list.map((id,i)=>{
      const t=topic(id);
      const button=(a,title,icon,disabled=false)=>'<button class="iconbtn" data-move="'+a+'" data-key="'+id+'" aria-label="'+title+' '+t.title+'" title="'+title+'" '+(disabled?'disabled':'')+'>'+ic(icon,16)+'</button>';
      return '<div class="plan-item"><span class="x-code">'+(isComplete(id)?ic('check',16):two(i+1))+'</span><div>'+topicLink(t)+'<small>'+exStatus(id)+' · '+nChecked(id)+'/3　剩 '+remaining(t)+' 小時</small></div><div class="plan-buttons">'+button('up','上移','up',!i)+button('down','下移','down',i===list.length-1)+button('remove','移出','close')+'</div></div>'
    }).join('')+buttons+'</section>'+unplanned+'</div><div class="side"><section class="panel block"><h2>'+(nextId?'下一站 '+topic(nextId).code:'路線已完成')+'</h2><p>'+(nextId?topic(nextId).title+' · '+parts(topic(nextId)).find((p,j)=>!(bits(nextId)&(1<<j)))[0]:'整理成專題，附上驗收紀錄與限制。')+'</p><a class="button primary start" href="'+(nextId?'#elective/'+nextId:'#week/23')+'">'+(nextId?'繼續學習':'整理專題')+ic('arrow')+'</a>'+
    '<div class="links"><button class="text-action" data-action="markdown">'+ic('download',17)+'下載週計畫</button><a href="#progress">備份進度</a></div></section>'+
    (need.length?'<details class="panel block x-prereq"><summary>直接先備 · '+need.filter(Trails.known).length+' / '+need.length+'</summary><p>完成或自評熟悉都算已具備。未排入清單的先備不計入週計畫。</p>'+electiveNeeds(need)+'<a class="view-route" href="#map/plan-mine">'+ic('route',16)+'按先備順序走 '+ic('arrow',15)+'</a></details>':'')+
    (plan.length?'<section class="panel block weeks-x"><h2>接下來的 '+plan.length+' 週</h2><p>只排尚未完成的任務。勾選、移動或改變每週時數後會重新排程。</p>'+plan.map((w,n)=>'<details '+(!n?'open':'')+'><summary>第 '+(n+1)+' 週 · '+w.h+' 小時</summary>'+w.items.map(it=>'<a href="#elective/'+it.t.id+'">'+it.t.code+' '+it.t.title+'<small>'+it.name+'　'+it.h+' 小時</small></a>').join('')+'</details>').join('')+'</section>':'')+'</div></div>'
}
function mdTasks(t){
  return parts(t).map(([a,b,h],i)=>'- ['+(bits(t.id)&(1<<i)?'x':' ')+'] **'+a+' · '+h+' 小時**　'+b)
}
function topicMD(t){
  const rows=['# '+lang+' · '+t.code+' '+t.title,'',t.why,'','## 建議先備','',Trails.stations[t.code].ability,'',...prerequisiteNotes(t).map(v=>'- '+v),'','## 實作任務','',...mdTasks(t),'','> [!warning] 容易忽略的地方','> '+t.trap,'','## 教材','',...t.refs.map(k=>'- ['+R[k].title+']('+R[k].url+') · '+R[k].author+'　'+R[k].note),'','## 實作紀錄','','- 原先的預測與理由','- 輸入、指令與環境','- 預期、實際結果和反例','- 我能證明什麼，哪些尚未驗證',''];
  rows.splice(4,0,...reviewMD(t));
  if(t.warmup)rows.splice(4,0,'## 起步題 · '+t.warmup.name,'',t.warmup.task,'','在選修練習包解壓後的資料夾執行下列指令。','','```powershell',t.warmup.commands,'```','');
  download(rows.join('\n'),'CodeTree-'+track+'-'+t.code+'.md','text/markdown;charset=utf-8')
}
function exploreMD(){
  const list=state.ex.list,plan=itinerary(),others=topics.filter(t=>bits(t.id)&&!isPlanned(t.id));
  const lines=['## 探索分支','','已排入 '+list.length+' 個方向。已完成 '+completedTopics()+' 個選修，與主線分開計算。',''];
  if(list.length)lines.push('### 選修週計畫','','每週 '+state.hours+' 小時，剩餘 '+remainingFor(list)+' 小時，預估 '+plan.length+' 週。只排未完成的選修任務，未含先備複習。','');
  plan.forEach((w,i)=>lines.push('**第 '+(i+1)+' 週 · '+w.h+' 小時**','',...w.items.map(it=>'- [['+it.t.note.split('/').at(-1)+']]　'+it.name+' '+it.h+' 小時'),''));
  function add(t){
    lines.push('### [['+t.note.split('/').at(-1)+']]','','可複習 '+prerequisiteNotes(t).join('、'),'',...mdTasks(t),'')
  }
  list.forEach(id=>add(topic(id)));
  if(others.length){lines.push('## 路線外的學習紀錄','');others.forEach(add)}
  return lines
}

function changeQueue(id,action){
  const list=state.ex.list,n=list.indexOf(id);
  if(action==='toggle'){
    if(n===-1)list.push(id);
    else list.splice(n,1)
  }else if(action==='remove'&&n!==-1)list.splice(n,1);
  else if(n!==-1){
    const j=n+(action==='up'?-1:1);
    if(j<0||j>=list.length)return;
    [list[n],list[j]]=[list[j],list[n]]
  }
  save();
  if(current==='journey'){
    render(false);
    const same=$('[data-key="'+id+'"][data-move="'+action+'"]:not(:disabled)')||$('[data-key="'+id+'"][data-move="remove"]');
    same?.focus({preventScroll:true})
  }else if(current==='elective'){
    const b=$('[data-pick="'+id+'"]');
    b.outerHTML=planToggle(topic(id),!!b.closest('.prep'));
    $('[data-pick="'+id+'"]').focus({preventScroll:true});
    $('#x-receipt').innerHTML=nextSteps(topic($('[data-skill]').dataset.skill))
  }else{
    if(current==='branches'||current==='atlas'&&hasXFilter())showExploreResults();
    else document.querySelectorAll('[data-pick="'+id+'"]').forEach(el=>el.outerHTML=planToggle(topic(id)));
    if($('#selected-num'))$('#selected-num').textContent=list.length;
    $('[data-pick="'+id+'"]')?.focus({preventScroll:true})
  }
  say(action==='up'||action==='down'?'已重新排程':(isPlanned(id)?'已加入路線 · ':'已移出路線，進度保留 · ')+topic(id).title)
}
document.addEventListener('click',e=>{
  const el=e.target.closest('button,a');if(!el)return;
  const d=el.dataset;
  if(el.matches('a.topic-link')&&el.closest('.project'))projectOrigin=Number(el.closest('.project').id.slice(2));
  if(d.region!==undefined)selectGroup(+d.region,true);
  else if(d.showGroup!==undefined||el.matches('.x-nav a[href^="#atlas"],#nav a[href="#atlas"]')){
    clearTopicSearch();
    if(current==='atlas'&&el.getAttribute('href')===location.hash)render(false)
  }else if(d.x==='to-map'){const island=$('[data-region="'+region+'"]');island.focus({preventScroll:true});island.scrollIntoView({block:'center'})}
  else if(d.x==='reset'){clearTopicSearch();if(current==='branches')history.replaceState(null,'','#branches');render(false);$('#x-query').focus({preventScroll:true})}
  else if(d.pick)changeQueue(d.pick,'toggle');
  else if(d.move)changeQueue(d.key,d.move);
  else if(d.using){clearTopicSearch();searchX.q=tag(+d.using);location.hash='branches'}
  else if(d.sheet)topicMD(topic(d.sheet));
  else if(d.project!==undefined){
    const plan=goals[+d.project],list=state.ex.list,n=list.length;
    state.ex.list=[...new Set([...list,...plan.ids])];save();render(false);
    $('#p-'+d.project+' .row a')?.focus({preventScroll:true});say('已加入 '+(state.ex.list.length-n)+' 個方向，略過重複項目')
  }
});
document.addEventListener('input',e=>{
  if(e.target.id==='x-query'){searchX.q=e.target.value;showExploreResults()}
});
document.addEventListener('change',e=>{
  const el=e.target,d=el.dataset;
  if(el.id==='x-field'){
    fieldX=el.value==='all'?'':el.value;
    history.replaceState(null,'','#branches'+(fieldX?'/'+fieldX:''));
    const p=$('.field-row p');
    p.textContent=fieldByKey(fieldX)?.question||'想從學科切入，可以先選演算法、軟體工程或人工智慧。';
    showExploreResults()
  }
  if(el.id==='x-hours'||el.id==='x-status'){searchX[el.id.slice(2)]=el.value;showExploreResults()}
  if(!d.skill)return;
  const id=d.skill,bit=1<<Number(d.step);
  state.ex.bits[id]=el.checked?bits(id)|bit:bits(id)&~bit;
  save();$('#skill-status').textContent=nChecked(id)+' / 3 完成';
  $('#x-receipt').innerHTML=nextSteps(topic(id));
  if(isComplete(id))say('完成選修 · '+topic(id).title)
});
