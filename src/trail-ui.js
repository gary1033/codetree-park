// Reader, route picker and the two-way links between the map and worksheets.
let trailReturn='';
function trailCrumb(c,back,name){
  if(trailReturn){
    const id=trailReturn.split('/')[1],route=Trails.route(id);
    trailReturn=(route.id!=='world'||id==='network')&&route.codes.includes(c)?'#map/'+id+'/'+c:Classroom.localMap(c)
  }
  Trails.visit(trailReturn||Classroom.localMap(c));
  const home=trailReturn||back;
  return '<div class="crumb map-crumb"><a href="'+home+'">'+ic('back',16)+(trailReturn?'回到路線圖':esc(name))+'</a><span>/</span>'+c+
    '<a class="view-prereqs" href="#map/'+Trails.preId(c,Classroom.context(c))+'/'+c+'">'+ic('tree',16)+'看先備地圖</a></div>'
}
const TrailUI=(()=>{
  const T=Trails,{stations,records,label,known,complete}=T;
  const basic=(op,tip,icon,extra='')=>'<button class="toy round '+extra+'" data-trail="'+op+'" aria-label="'+tip+'" title="'+tip+'">'+ic(icon,18)+'</button>';
  const jump=(c,text,cls='')=>'<button data-roam="'+c+'" class="'+cls+'">'+text+'</button>';
  const routeLink=(r,c)=>'#map/'+r+(c?'/'+c:'');
  const codePill=c=>'<b class="way-code">'+c+'</b>';
  const marker=c=>complete(c)?ic('check',16):known(c)?ic('mark',15,'currentColor'):'';
  const codeName=c=>codePill(c)+esc(label(c));
  let journey,focus,graph,cam,trailBack='';
  function page(){
    const level=Regions.mode();
    if(level!==null){
      journey=T.route('world');focus=Regions.last();graph={by:new Map()};
      return Regions.page(level)
    }
    const request=T.requested();
    journey=request.r;focus=request.code;graph=T.layout(journey);
    const r=journey,world=r.id==='world';
    const land=T.getLand(r.regional);
    const banner=land&&!r.base?two(land.index+1)+'　'+land.name:world?lang+' 學習地圖':r.name;
    const controls=basic('out','縮小（−）','minus')+'<button class="zoom-read" data-trail="reset" title="回到 100%" aria-label="重設縮放比例">100%</button>'+basic('in','放大（＋）','plus');
    const total=r.codes.filter(complete).length;
    const graded=land&&!r.base&&!bluePark;
    const sub=graded?lang+' · '+DATA.trails.coasts[land.coast]+'　全區分級 '+Courses.tally(land).join(' / ')+'　'+(r.part?'支線':'')+'案例 '+total+' / '+r.codes.length:world?'主線 '+r.codes.slice(0,24).filter(complete).length+' / 24　選修 '+r.codes.slice(24).filter(complete).length+' / 60':
      lang+' · '+(land&&!r.base?DATA.trails.coasts[land.coast]+' · ':'')+r.kind+'　'+total+' / '+r.codes.length+' 站完成';
    const nav=r.regional>=1&&r.regional<=4?'<a class="region-return" href="'+Regions.home(r.regional)+'">'+ic('back',16)+'選區</a>':'';
    const allZones='<a class="region-return" href="'+(land?Regions.home(land.key):'#map')+'">'+ic('park',17)+'大地圖</a>';
    return '<div class="trail-shell'+(land&&!r.base?' region-trail':'')+'"><div class="trail-toolbar"><div class="trail-title">'+
      '<h1 title="'+esc(banner)+'">'+esc(banner)+'</h1><small>'+sub+'</small></div>'+
      '<div class="trail-tools"><button class="trail-choose" data-trail="picker">'+ic('route',18)+'選路線 <b>'+T.routes.length+'</b>'+ic('down',15)+'</button>'+
      '<button class="trail-find" data-trail="search" aria-label="搜尋所有站點">'+ic('search',18)+'<span>找站點</span></button>'+
      '<div class="trail-views to-regions">'+nav+allZones+'</div></div></div>'+
      Regions.strip(r,focus)+'<div class="trail-layout"><section class="trail-frame" aria-label="橫向地圖">'+
        '<div id="trail-window" tabindex="0" aria-label="可拖曳的地圖。左右鍵沿路線前進或後退，上下鍵切換分支，加減鍵縮放。">'+
          '<canvas class="trail-canvas" aria-hidden="true"></canvas><div id="trail-signs">'+
          graph.nodes.map(n=>'<button tabindex="-1" type="button" class="trail-sign" data-node="'+n.c+'" aria-label="'+n.c+' '+esc(T.title(n.c))+'"><span>'+codeName(n.c)+'<i>'+marker(n.c)+'</i></span></button>').join('')+'</div>'+
        '</div><div class="trail-location"><button data-trail="overview" aria-label="打開全景地圖">'+ic(world?'compass':r.target?'tree':'route',17)+'<span id="where-name"></span>'+ic('down',14)+'</button></div>'+
        '<div class="trail-float">'+basic('help','如何看地圖','help')+'<button class="toy round" data-motion></button>'+basic('wide','展開地圖','expand')+'</div>'+
        '<div class="trail-zoom"><div>'+controls+'</div>'+basic('center','回到目前站點（0）','target')+'</div>'+
        '<div class="trail-prevnext">'+basic('back','上一站（←）','back')+basic('forward','下一站（→）','arrow')+'</div>'+
        '<div id="trail-mini"><canvas aria-label="小地圖，可點選或拖曳移動視野"></canvas><button data-trail="jump" title="依區域快速跳站">'+ic('pin',16)+'跳站</button><button data-trail="info" title="查看本站任務與先備">'+ic('book',15)+'本站</button></div>'+
      '</section><aside id="trail-reader" aria-label="目前站點與先備知識"></aside></div>'+
      '<div class="trail-legend"><span>'+ic('route',16)+(r.target?'箭頭指向下一個需要這項能力的站點。':'沿道路向右探索，先備知識可在站點內查詢。')+'</span>'+
      '<button data-trail="help">'+ic('help',15)+'操作說明</button>'+rootNote(DATA.trailGuide,'路線指南')+'<span class="trail-keys">拖曳移動　← → 換站　＋ − 縮放</span></div>'+
      '<dialog id="trail-dialog" aria-labelledby="trail-pop-title"></dialog></div>'
  }
  function titleFor(c){
    return records[c]?records[c].why:W[T.num(c)-1].q
  }
  function chip(c,active=false){
    const body=marker(c)+codeName(c);
    return graph.by.has(c)?jump(c,body,'need-chip '+(known(c)?'known ':'')+(active?'chosen':'')):
      '<a class="need-chip '+(known(c)?'known':'')+'" href="'+routeLink(T.preId(focus,journey),c)+'">'+body+'</a>'
  }
  function branch(c){
    const n=graph.by.get(c);
    const text=journey.id==='world'&&n.district!==graph.by.get(focus).district?n.district:label(c);
    return jump(c,codePill(c)+'<span>'+esc(text)+'</span>'+marker(c)+ic('arrow',17),'trail-branch')
  }
  function nextChoices(){
    const n=graph.by.get(focus),r=journey;
    const dest=n.to;
    if(!dest.length){
      if(T.getLand(r.regional)&&!r.base)return Regions.onward(r);
      if(r.regional!==undefined&&!r.base)return '<a class="trail-branch" href="'+Regions.home(r.regional)+'">'+ic('flag',17)+(r.regional===0?'挑一個進階方向':r.regional===5?'回到大區':'探索同區路線')+ic('arrow',17)+'</a>';
      if(r.target)return '<a href="'+(trailBack||routeLink('world',r.target))+'" class="trail-branch">'+ic('back',16)+(trailBack?'回到原路線':'回到所屬區域')+'</a>';
      return '<button class="trail-branch" data-trail="picker">'+ic('flag',17)+'探索其他路線'+ic('arrow',17)+'</button>'
    }
    return '<div class="next-label">'+(dest.length>1?'選擇下一站':'下一站')+'</div><div class="trail-options count-'+dest.length+'">'+dest.map(branch).join('')+'</div>'
  }
  function needs(c,short=false){
    const s=stations[c],refs=s.needs;
    const via=T.choice(c,journey.codes,journey.via);
    const option=k=>journey.target&&k!==via?
      '<a class="need-chip" href="'+routeLink('pre-'+journey.target+'-'+k,c)+'">'+marker(k)+codeName(k)+'</a>':chip(k,k===via);
    return (refs.length?'<div class="need-list">'+refs.map(k=>chip(k)).join('')+'</div>':'')+
      (s.oneOf.length?'<p class="one-of">另選一個分支作品即可</p><div class="need-list">'+s.oneOf.map(option).join('')+'</div>':'')+
      (!short&&!refs.length?'<small>這是起點，會基本語法就可以開始。</small>':'')
  }
  function renderReader(){
    const c=focus,s=stations[c],r=journey,t=records[c];
    const isDone=complete(c),skip=known(c),count=t?nChecked(t.id):pg(T.num(c)),max=t?3:4;
    const unmet=T.direct(c,r.codes,r.via).filter(k=>!known(k));
    const n=graph.by.get(c),world=r.id==='world';
    const tagName=t?'選修':'主線';
    const part=T.getLand(r.regional)?.parts.find(p=>p.codes.includes(c));
    const hasPrereq=s.needs.length||s.oneOf.length;
    const preLink=r.target===c?'<button data-trail="summary">先備清單 '+ic('right',15)+'</button>':
      '<a href="'+routeLink(T.preId(c,r),c)+'" data-trace>追溯先備 '+ic('tree',15)+'</a>';
    const header=world?r.name:r.target?'先備地圖 · '+label(r.target):'第 '+(r.codes.indexOf(c)+1)+' / '+r.codes.length+' 站';
    $('#where-name').textContent=header+' · 全景';
    const campaign=r.target?'<button class="route-info" data-trail="summary">'+ic('tree',17)+'先備順序與分支'+ic('right',15)+'</button>':
      !world?'<button class="route-info" data-trail="summary">'+ic('flag',16)+'路線目標與先備'+ic('right',15)+'</button>':'';
    $('#trail-reader').innerHTML=
      '<div class="read-start"><div class="way-meta">'+codePill(c)+'<span>'+tagName+' · '+esc(part?.name||n.district)+'</span><small>'+ic('clock',14)+T.hours(c)+' 小時'+(bluePark?'':'案例')+'</small></div>'+
      '<h2 aria-live="polite">'+esc(T.title(c))+'</h2><p>'+esc(titleFor(c))+'</p>'+
      '<div class="way-action"><a class="button primary" href="'+T.href(c)+'">'+(bluePark?(isDone?'複習本站':count?'繼續學習':'進入課堂'):(isDone?'複習案例':count?'繼續案例':'延伸案例'))+' '+ic('arrow',18)+'</a>'+
      '<span class="way-status">'+(isDone?ic('check',16)+' 已完成':skip?'已熟悉':count+' / '+max+' 任務')+'</span></div></div>'+
      (bluePark?'':Courses.rungs(c))+campaign+'<div class="read-needs"><div class="read-heading"><h3>'+(bluePark?'先備知識':'案例先備知識')+'</h3>'+(hasPrereq?preLink:('<a href="#quiz">起點測驗 '+ic('right',15)+'</a>'))+'</div>'+
      '<p>'+esc(s.ability)+'</p>'+needs(c,true)+
      (hasPrereq?'<small class="need-status">'+(unmet.length?'可先補 '+unmet.length+' 項，或直接挑戰。':ic('check',14)+' 已具備直接先備。')+'</small>':'')+
      (!isDone?'<button class="way-known" data-trail="familiar" aria-pressed="'+skip+'">'+ic(skip?'check':'mark',15)+(skip?'已自評熟悉本站，按此取消':'我已熟悉本站')+'<small>不計入任務</small></button>':'')+'</div>'+
      '<div class="read-next">'+nextChoices()+'<button class="after-here" data-trail="related">'+ic('fork',16)+'學完這站能往哪裡走？'+ic('right',15)+'</button></div>';
    $('#trail-reader').scrollTop=0;
    $('[data-trail="back"]').disabled=!n.from.length;
    $('[data-trail="forward"]').disabled=!n.to.length;
    $('[data-trail="forward"]').title=n.to.length>1?'選擇下一站（→）':'下一站（→）';
    $('[data-trail="forward"]').setAttribute('aria-label',$('[data-trail="forward"]').title);
    document.querySelectorAll('.trail-sign').forEach(el=>{
      const k=el.dataset.node;el.setAttribute('aria-current',k===c?'step':'false');
      el.classList.toggle('way-done',complete(k));el.classList.toggle('way-skip',!complete(k)&&known(k));
      el.querySelector('i').innerHTML=marker(k)
    });
    const list=$('.trail-sign[aria-current="step"]');
    $('#trail-window').setAttribute('aria-label','地圖已選 '+c+' '+T.title(c)+'。方向鍵換站，Enter 進入課堂。');
    list.title=T.title(c);
    for(const link of document.querySelectorAll('[data-part]')){
      const part=Number(link.dataset.part);
      const id='region-'+r.regional+(part?'-'+part:'');
      link.href=routeLink(id,T.catalog(id).codes.includes(c)?c:'')
    }
    T.remember(r,c);
    document.title=lang+' · '+(world?'學習地圖':r.name)+' · '+c+' '+label(c)+' · CodeTree'
  }
  const pop=()=>$('#trail-dialog');
  function sheet(title,html,wide=false){
    const el=pop();
    el.classList.toggle('trail-large',wide);
    el.innerHTML='<div class="pop-head"><h2 id="trail-pop-title">'+esc(title)+'</h2><button class="iconbtn" data-trail="close" aria-label="關閉視窗">'+ic('close',20)+'</button></div>'+html;
    if(!el.open)el.showModal();
    el.scrollTop=0
  }
  function searchBox(placeholder){
    return '<label class="trail-search">'+ic('search',18)+'<input autocomplete="off" type="search" aria-label="'+placeholder+'" placeholder="'+placeholder+'" id="find-trail"></label>'
  }
  function picker(){
    const r=journey;
    const kinds=['全部','主線','跨域','作品','領域'];
    const mine=T.catalog('mine');
    const direct=(target,text,icon)=>'<a class="need-chip" href="'+routeLink(target)+'">'+ic(icon,15)+text+'</a>';
    sheet('選擇一條路線',searchBox('搜尋路線、站點或關鍵詞')+
      '<div class="route-tabs">'+kinds.map(k=>'<button data-category="'+k+'" aria-pressed="'+(k==='全部')+'">'+k+(k==='全部'?'':' '+T.routes.filter(t=>t.kind===k).length)+'</button>').join('')+'</div>'+
      '<div class="route-options">'+'<button class="need-chip" data-trail="directory">'+ic('park',16)+T.lands.length+' 區總覽</button>'+direct('network/'+focus,'完整路網','route')+(mine?direct('mine','我的路線 · '+mine.codes.length+' 站','mark'):'<a class="need-chip" href="#journey">'+ic('add',15)+'自訂路線</a>')+'<small>點路線後可查看完整先備</small></div>'+
      '<div id="route-cards"></div>',true);
    const input=$('#find-trail');
    let kind='全部';
    function show(){
      const q=input.value.trim().toLowerCase();
      const list=T.routes.filter(t=>(kind==='全部'||t.kind===kind)&&
        [t.name,t.about,t.goal,...t.codes.map(searchWords)].join(' ').toLowerCase().includes(q));
      $('#route-cards').innerHTML=list.map(t=>{
        const {extra}=T.trace(t.codes);
        return '<a class="route-card" href="'+routeLink(t.id)+'" '+(r.id===t.id?'aria-current="true"':'')+'>'+
          '<div><b>'+t.kind+'</b><strong>'+esc(t.name)+'</strong>'+ic('right',18)+'</div><p>'+esc(t.about)+'</p>'+
          '<small>'+t.codes.length+' 站 · '+T.time(t.codes)+' 小時<span>'+(extra.length?'另有 '+extra.length+' 站先備':'可直接開始')+'</span></small></a>'
      }).join('')||'<p class="no-trails">沒有符合的路線，試試縮短關鍵字或切換分類。</p>'
    }
    input.oninput=show;
    $('.route-tabs').onclick=e=>{
      const el=e.target.closest('[data-category]');if(!el)return;
      kind=el.dataset.category;
      document.querySelectorAll('[data-category]').forEach(b=>b.setAttribute('aria-pressed',String(b===el)));show()
    };
    show()
  }
  function searchWords(c){
    const t=records[c],w=t?null:W[T.num(c)-1];
    return [c,label(c),T.title(c),T.area(c),T.homeOf(c).name,T.homeOf(c).parts.find(p=>p.codes.includes(c)).name,DATA.lessons[c].name,DATA.lessons[c].reading.title,DATA.lessons[c].explain,DATA.lessons[c].reading.body,DATA.lessons[c].video[2],t?.tags,t?.why,w?.q,stations[c].ability].join(' ')
  }
  function related(){
    const future=T.all.filter(c=>stations[c].needs.includes(focus)||stations[c].oneOf.includes(focus));
    const options=T.routes.filter(r=>r.codes.includes(focus));
    sheet('從「'+label(focus)+'」繼續', '<h3>經過本站的 '+options.length+' 條路線</h3>'+
      '<p>可從目前這站接上另一條路線，原本的進度會保留。</p><div class="route-scroll">'+
      options.map(r=>'<a class="way-row" href="'+routeLink(r.id,focus)+'"><b class="way-code">'+r.kind+'</b><span>'+esc(r.name)+
        '<small>'+esc(r.about)+'</small></span>'+ic('right',16)+'</a>').join('')+'</div>'+
      (future.length?'<h3>這 '+future.length+' 站會用到目前的能力</h3><p>可能還需要其他先備，點進去就可以查。</p><div class="route-scroll">'+
        future.map(c=>row(c)).join('')+'</div>':''))
  }
  function seek(){
    sheet(bluePark?'搜尋 84 個站點':'搜尋站點與分級課程',searchBox(bluePark?'站號、技能或工具，例如 Godot':'站號、技能或工具，例如 FastAPI')+'<div class="route-scroll" id="found-stops"></div>');
    const input=$('#find-trail');
    function show(){
      const q=input.value.trim().toLowerCase();
      const results=T.all.filter(c=>searchWords(c).toLowerCase().includes(q));
      if(q)results.sort((a,b)=>Number((b+label(b)+T.title(b)).toLowerCase().includes(q))-Number((a+label(a)+T.title(a)).toLowerCase().includes(q)));
      const exact=results.indexOf(q.toUpperCase());
      const first=exact<0?'':row(results.splice(exact,1)[0]);
      $('#found-stops').innerHTML=first+(bluePark?'':Courses.find(q))+results.map(c=>row(c)).join('')||'<p class="no-trails">查無站點。可以試試編號、領域名稱或英文關鍵字。</p>'
    }
    input.oninput=show;show();input.focus()
  }
  function row(c,note=T.homeOf(c).name,cls=''){
    const body=codePill(c)+'<span>'+esc(T.title(c))+'<small>'+esc(note)+'</small></span>'+marker(c)+ic('right',17);
    const style='way-row '+cls+(c===focus?' now':'');
    if(graph.by.has(c))return jump(c,body,style);
    return '<a class="'+style+'" href="'+routeLink('locate',c)+'">'+body+'</a>'
  }
  function overview(){
    const {left,right,top,bottom}=graph.bounds;
    const r=journey,world=r.id==='world',span=right-left,rise=bottom-top;
    const space=Math.min(innerWidth*.94-46,1210);
    const width=Math.round(Math.max(space,world?1130:span*.225));
    const height=Math.round(Math.max(264,rise*(world?.298:.32)));
    const sx=(width-38)/span,sy=(height-35)/rise;
    const x0=19-left*sx,y0=30-top*sy,X=u=>Math.round(u*sx+x0),Y=v=>Math.round(v*sy+y0);
    const at=(x,y)=>' style="left:'+X(x)+'px;top:'+Y(y)+'px"';
    let districts='';
    if(world){
      const regions=new Map();
      for(const n of graph.nodes){
        if(!regions.has(n.district))regions.set(n.district,[]);
        regions.get(n.district).push(n)
      }
      for(const [name,ns] of regions){
        const x=(ns[0].x+ns.at(-1).x)*.5;
        const y=ns[0].x>=3650||ns[0].x<400?Math.min(...ns.map(n=>n.y))-110:ns[0].y-109;
        districts+='<span class="survey-area"'+at(x,y)+'>'+esc(name)+'</span>'
      }
    }
    const stops=graph.nodes.map(n=>'<button class="survey-pin'+(known(n.c)?' visited':'')+'" data-roam="'+n.c+'" aria-label="'+n.c+' '+esc(T.title(n.c))+'" title="'+n.c+' · '+esc(T.title(n.c))+'"'+
      (n.c===focus?' aria-current="step"':'')+at(n.x,n.y)+'>'+n.c+(sx>.58&&!world?'<small>'+esc(label(n.c))+'</small>':'')+'</button>').join('');
    sheet('全景 · '+r.name,'<div class="survey-actions"><p>點站號回到詳細地圖。'+(width>space?'左右滑動查看遠處。':'')+'</p><button class="need-chip" data-trail="jump">'+ic('list',15)+'站點清單</button></div>'+
      '<div class="survey-scroll"><div class="survey-picture" style="width:'+width+'px;height:'+height+'px">'+
      '<canvas aria-hidden="true" width="'+width+'" height="'+height+'"></canvas>'+districts+stops+'</div></div>'+
      '<div class="survey-status" aria-live="polite"></div>');
    const box=$('.survey-scroll');
    TrailArt.survey($('.survey-picture canvas'),graph,{sx,sy,x0,y0,X,Y});
    const here=graph.by.get(focus);
    box.scrollLeft=X(here.x)-box.clientWidth*.5;
    box.scrollTop=Y(here.y)-box.clientHeight*.5;
    function detail(c){
      $('.survey-status').innerHTML=codePill(c)+'<b>'+esc(T.title(c))+'</b><small>'+T.hours(c)+' 小時 · '+esc(T.area(c))+'</small>'
    }
    function show(e){const c=e.target.closest('[data-roam]')?.dataset.roam;if(c)detail(c)}
    box.addEventListener('pointerover',show);box.addEventListener('focusin',show);detail(focus)
  }
  function jumps(){
    const r=journey;
    const zones=[...B,...groups];
    sheet('快速跳站',r.id==='world'?'<div class="zone-list">'+zones.map((b,i)=>{
      const codes=i<6?b.ids.map(tag):b.ids.map(id=>topic(id).code);
      return '<div class="zone"><h3>'+esc(b.name)+'</h3><div>'+codes.map(c=>chip(c,c===focus)).join('')+'</div></div>'
    }).join('')+'</div>':'<div class="route-scroll">'+r.codes.map((c,i)=>row(c,'第 '+(i+1)+' 站 · '+T.hours(c)+' 小時')).join('')+'</div>',r.id==='world')
  }
  function routeSummary(){
    const r=journey;
    if(r.id==='world')return jumps();
    const base=r.base||r;
    const {extra,ordered}=T.trace(base.codes);
    const unfinished=ordered.filter(c=>!known(c));
    const addable=base.codes.filter(c=>records[c]&&!isPlanned(records[c].id));
    const list=base.codes.map((c,i)=>row(c,'第 '+(i+1)+' 站 · '+T.hours(c)+' 小時')).join('');
    const include=extra.length?'<a class="button primary" href="'+routeLink('plan-'+base.id)+'">'+ic('route',16)+'連同先備一起走</a>':'';
    const add=addable.length?'<button class="button light" data-trail="add">'+ic('add',16)+'加入 '+addable.length+' 個選修</button>':base.codes.some(c=>records[c])?'<a class="button light" href="#journey">我的路線 '+ic('right',16)+'</a>':'';
    const count='共 '+base.codes.length+' 站 · '+T.time(base.codes)+' 小時';
    if(r.target){
      const target=r.target,any=stations[tag(23)].oneOf;
      const options=r.codes.includes(tag(23))?'<h3>分支作品擇一</h3><div class="need-list">'+any.map(c=>'<a class="need-chip '+(c===r.via?'chosen':'')+'" href="'+routeLink('pre-'+target+'-'+c,target)+'">'+codeName(c)+marker(c)+'</a>').join('')+'</div>':'';
      sheet('追溯到 '+target+' · '+label(target),'<p>'+esc(r.about)+' 為了方便閱讀，已能經其他站抵達的重複連線會省略，站點資料保留所有直接先備。</p>'+
        options+'<h3>依先備順序排列</h3><p>含目標共 '+r.codes.length+' 站。勾號代表任務完成，書籤代表自評熟悉。</p><div class="route-scroll">'+list+'</div>')
    }else{
      const earlier=ordered.filter(c=>base.codes.includes(c)).some((c,i)=>c!==base.codes[i]);
      sheet(base.name,'<p>'+esc(base.about)+'</p>'+(base.goal?'<div class="route-proof"><b>作品驗收</b><p>'+esc(base.goal)+'</p></div>':'')+
        '<h3>全線先備</h3><p>'+(extra.length?'從目前的進度開始，可先補 '+extra.length+' 站，約 '+T.time(extra)+' 小時。':'沿線能力已涵蓋，沒有額外需補的單元。')+(earlier?' 有些後段內容會提前用到，含先備路線已調整順序。':'')+'</p>'+
        '<div class="need-list">'+extra.map(c=>'<a class="need-chip" href="'+routeLink('plan-'+base.id,c)+'">'+codeName(c)+'</a>').join('')+'</div>'+
        '<div class="route-decisions">'+(r.base?'<a class="button primary" href="'+routeLink(base.id)+'">只看原路線</a>':include|| (earlier?'<a class="button primary" href="'+routeLink('plan-'+base.id)+'">依先備排序</a>':''))+add+'</div>'+
        '<h3>'+count+'</h3><p>含待補先備，未熟悉站點合計約 '+T.time(unfinished)+' 小時。以每週 '+state.hours+' 小時估算，約 '+Math.ceil(T.time(unfinished)/state.hours)+' 週。部分完成仍以整站估算。</p><div class="route-scroll">'+list+'</div>')
    }
  }
  function info(){
    sheet(focus+' · '+T.title(focus),'<div class="trail-copy">'+$('#trail-reader').innerHTML+'</div>')
  }
  function help(){
    sheet('如何看這張地圖','<div class="map-help">'+
      '<h3>從左到右，選擇自己的方向</h3><p>拖曳地圖或下方的小地圖移動。點地標選站，再點一次查看本站任務與先備。黃色是目前站點，勾號表示完成，書籤表示自評熟悉。</p>'+
      '<h3>道路與先備知識</h3><p>全圖的道路是建議走法，可以跳站。按「追溯先備」會切換成由基礎通往目標的關係圖。直接先備列在站點內，分支專題只需任選一項成果。</p>'+
      '<h3>從作品反推學習順序</h3><p>按「選路線」挑選方向，再看「路線目標與先備」。選擇「連同先備一起走」會在需要之前補入尚未熟悉的站點。自評只影響建議，完成任務才會累積進度。</p>'+
      '<h3>滑鼠、鍵盤與觸控</h3><p>滾輪或雙指縮放，Shift 加滾輪左右移動。方向鍵 ← → 沿路換站，↑ ↓ 切換平行道路，Home / End 到起終點。按 0 定位，Enter 進入課堂，Esc 收起展開模式。</p>'+
      '<div class="route-decisions"><a class="button light" href="#tree/'+selected+'">經典地圖</a><a class="button light" href="#list">主線清單</a><a class="button light" href="#branches">選修分支樹</a></div></div>')
  }
  function select(c,restore=false){
    if(!graph.by.has(c))return;
    const previous=focus;
    focus=c;renderReader();
    cam.move(previous,c);
    if(restore)$('#trail-window').focus({preventScroll:true})
  }
  function step(action){
    const n=graph.by.get(focus);
    if(action==='back'||action==='forward'){
      const list=action==='back'?n.from:n.to;
      if(list.length===1)return select(list[0],true);
      if(list.length>1)return sheet(action==='back'?'選擇上一站':'選擇下一站','<div class="route-scroll">'+list.map(c=>row(c)).join('')+'</div>');
      return
    }
    if(action==='up'||action==='down'){
      const sign=action==='up'?-1:1;
      const options=graph.nodes.filter(p=>sign*(p.y-n.y)>30&&absDiff(p.x,n.x)<120);
      options.sort((a,b)=>absDiff(a.y,n.y)-absDiff(b.y,n.y));
      if(options.length)select(options[0].c,true);
      else cam.pan(0,sign*150);
      return
    }
    if(action==='first'||action==='last'){
      const r=journey;
      const end=r.id==='world'?graph.nodes.reduce((a,b)=>b.x>=a.x?b:a).c:r.codes.at(-1);
      return select(action==='first'?r.codes[0]:end,true)
    }
    if(action==='open')location.hash=T.href(focus)
  }
  const absDiff=(a,b)=>Math.abs(a-b);
  function wide(force){
    const el=$('.trail-shell'),btn=$('[data-trail="wide"]');
    const on=el.classList.toggle('map-wide',force===undefined?!el.classList.contains('map-wide'):force);
    btn.innerHTML=ic(on?'shrink':'expand',18);
    btn.title=on?'還原地圖':'展開地圖';btn.setAttribute('aria-label',btn.title)
  }
  function add(){
    const r=journey.base||journey;
    const ids=r.codes.map(c=>records[c]?.id).filter(id=>id&&!isPlanned(id));
    state.ex.list.push(...ids);save();routeSummary();
    const bar=$('.route-decisions');
    if(bar)bar.insertAdjacentHTML('afterend','<p role="status" class="added-route">已新增 '+ids.length+' 個選修，原本排好的順序會保留。</p>')
  }
  function mount(){
    const controller=new AbortController(),opts={signal:controller.signal};
    const shell=$('.trail-shell');
    if(!journey.target)trailBack='';
    const level=Regions.mode();
    if(level===null)renderReader();
    const actions={close:()=>pop().close(),directory:()=>Regions.directory(sheet),info,help,picker,related,overview,search:seek,jump:jumps,summary:routeSummary,add,wide,
      back:()=>step('back'),forward:()=>step('forward'),center:()=>cam.move(focus,focus),
      in:()=>cam.zoom(1.25),out:()=>cam.zoom(.8),reset:()=>cam.reset(),
      familiar:()=>{
        if(complete(focus))return;
        const yes=state.familiar.includes(focus);
        state.familiar=yes?state.familiar.filter(c=>c!==focus):[...state.familiar,focus];
        save();renderReader();cam.refresh();
        if(pop().open){info();$('.trail-copy [data-trail="familiar"]')?.focus({preventScroll:true})}
        else $('[data-trail="familiar"]')?.focus({preventScroll:true});
        say(yes?'已取消熟悉標記。':'已標成熟悉，任務進度不變。')
      }
    };
    shell.addEventListener('click',e=>{
      const item=e.target.closest('a,button');
      if(!item)return;
      const d=item.dataset;
      if(item.matches('a[href^="#map/pre-"]')&&!journey.target)trailBack=location.hash;
      if(item.matches('a')&&pop().open)pop().close();
      if(d.trail){actions[d.trail]?.();return}
      const c=d.node||d.roam;
      if(!c)return;
      if(d.node&&cam.skipClick(e))return;
      if(d.node&&c===focus){info();return}
      if(pop().open)pop().close();
      select(c,true)
    },opts);
    pop().addEventListener('click',e=>{
      if(e.target!==pop())return;
      const b=pop().getBoundingClientRect();
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)pop().close()
    },opts);
    document.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||document.querySelector('dialog[open]'))return;
      if(e.key==='Escape'&&level===null){wide(false);return}
      if(e.target.closest('input,select,textarea'))return;
      if(e.key==='/'&&!e.shiftKey){e.preventDefault();seek();return}
      if(level!==null)return;
      if(![document.body,$('#main'),$('#trail-window')].includes(e.target)&&!e.target.closest('#trail-signs'))return;
      const command={ArrowRight:'forward',ArrowLeft:'back',ArrowUp:'up',ArrowDown:'down',Enter:'open',Home:'first',End:'last','+':'in','=':'in','-':'out','0':'center'}[e.key];
      if(command){e.preventDefault();if(actions[command])actions[command]();else step(command)}
    },opts);
    if(level!==null){cam=Regions.mount(level,()=>controller.abort());return}
    cam=Park.attach($('#trail-window'),el=>TrailCamera(el,graph,focus,()=>controller.abort()));
  }
  return {page,mount}
})();
