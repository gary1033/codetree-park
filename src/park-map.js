// The map is an enhancement of the original routes (#tree/i and #week/n).
// DOM buttons, not bitmap hit-testing, carry the labels, focus and lesson links.
const bluePark=DATA.track==='cpp';
const parkName=bluePark?'機械島':'森林島';
const parkPaths={
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2.3c-1.4 1-2 1.4-2 2.7M12 17h.01',
  park:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  target:'M12 4a8 8 0 1 0 .01 0M12 1v5M12 18v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  homeView:'M8 3H3v5m13-5h5v5M8 21H3v-5m13 5h5v-5M6 14l4-4 3 3 2-2 3 3M9 7h.1',
  cup:'M6 3h12v5a6 6 0 0 1-12 0V3zm6 11v6M7 21h10M6 5H2v2q0 5 6 5m10-7h4v2q0 5-6 5',
  ticket:'M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4V5zM15 5v2m0 4v2m0 4v2',
  route:'M5 7a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm14 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM7 5h8a3.5 3.5 0 0 1 0 7H8a3.5 3.5 0 0 0 0 7h9'
};
let currentMap=null;
const branchBadge=i=>i===0?ic('flag',15):i===5?ic('cup',16):'ABCD'[i-1];
const shortCode=b=>b.i===0?'主幹':b.i===5?'專題':b.tag;
function control(cmd,title,icon,text=''){
  return '<button class="toy '+(text?'':'round')+'" type="button" data-park="'+cmd+'" aria-label="'+title+'" title="'+title+'">'+ic(icon,19)+(text?'<span>'+text+'</span>':'')+'</button>'
}
function mapLabel(b){
  const i=b.i,n=count(b),all=b.ids.length,complete=n===all;
  return '<button class="isle'+(complete?' earned':'')+'" type="button" aria-pressed="'+(selected===i)+'" data-isle="'+i+'" aria-label="'+shortCode(b)+' '+b.name+'，完成 '+n+' / '+all+'，檢視課程">'+
    '<canvas class="ride" aria-hidden="true"></canvas><span class="isle-info"><span class="isle-label"><b>'+branchBadge(i)+'</b>'+b.name+'</span>'+
    '<span class="isle-count">'+(complete?ic('check',16):n+'/'+all)+'</span></span></button>'
}
function parkMeta(){
  const t=total();
  return '<section class="map-panel pagehead" aria-label="課程概覽"><div class="park-name"><h1>'+lang+' <span>'+parkName+'</span></h1>'+
    '<button class="pace" data-action="settings" title="調整學習步調">每週 '+state.hours+' 小時 · 約 '+duration()+' 週 '+ic('down',13)+'</button></div>'+
    '<a class="meter" href="#progress"><div><span>已完成 <b>'+t+'</b> / 24</span><strong>'+Math.round(t*100/24)+'%</strong></div><div class="bars">'+
    sequence().map(n=>'<i class="'+(done(n)?'full':state.masks[n-1]?'some':'')+'"></i>').join('')+'</div></a></section>'
}
function mapView(){
  return '<div class="world" role="region" aria-label="'+lang+' '+parkName+'學習地圖" aria-describedby="mapTips">'+
    '<div class="maptools">'+parkMeta()+'<div class="mode-group">'+toggle('tree')+'<button class="toy round expand" data-action="expand" aria-label="'+(expanded?'還原地圖':'展開地圖')+'" title="'+(expanded?'還原地圖':'展開地圖')+'">'+ic(expanded?'shrink':'expand',20)+'</button></div></div>'+
    '<div class="mapspace" tabindex="0" aria-label="探索地圖，方向鍵移動，加減鍵縮放，數字 0 回到全景">'+
    '<div class="terrain"><canvas class="lagoon" aria-hidden="true"></canvas>'+B.map(mapLabel).join('')+
    '<canvas class="scout" aria-hidden="true" width="38" height="48"></canvas></div></div>'+
    '<div class="park-tools"><div class="map-scale">'+control('minus','縮小','minus')+control('fit','顯示全圖','homeView')+control('plus','放大','plus')+
    '</div>'+control('locate',next()?'定位下一個待學單元':'定位最後的專題','target',next()?'定位進度':'回顧專題')+control('guide','地圖指南','help')+'<button class="toy round" data-motion aria-label="暫停地圖動畫"></button></div>'+
    '<div id="mapTips" class="visually-hidden">點選任一景點查看單元。可拖曳、雙指或滾輪縮放。用 Tab 選擇景點，Enter 開啟課程。先完成語言基礎，接著任選一條分支，就能挑戰專題。</div>'+
    '<span id="map-status" class="visually-hidden" role="status"></span></div>'
}
function detail(){
  const b=B[selected],first=b.ids.find(n=>!done(n)),pct=count(b);
  const label=first?(state.masks[first-1]?'繼續':'開始')+' '+tag(first):'複習這個階段';
  const stateLabel=pct===b.ids.length?'全數完成':b.tag;
  const artIcon=(pct===b.ids.length?'cup':'flag');
  return '<aside class="detail" id="detail" aria-labelledby="branch-title">'+
    '<div class="detailtag"><span class="pill t'+selected+'">'+ic(artIcon,16)+stateLabel+'</span>'+
    '<a href="'+b.uri+'" class="iconbtn branch-note" aria-label="開啟分支筆記" title="開啟分支筆記">'+ic('note',21)+'</a>'+
    '<button class="iconbtn close-sheet" type="button" aria-label="回到地圖" data-park="close">'+ic('close',22)+'</button></div>'+
    '<h2 id="branch-title">'+b.name+'</h2><p>'+b.desc+'</p><div class="metadata">'+meta(b.ids.length+' 個單元','book')+meta(b.ids.length*5+' 小時','clock')+'</div>'+
    '<div class="detailbody"><div class="subh"><h3>學習順序</h3><span>'+pct+' / '+b.ids.length+'</span></div><div class="weekrows">'+b.ids.map(n=>wRow(n)).join('')+'</div>'+
    (selected?'<div class="outcome"><b>'+ic('cup',16)+' 完成作品</b> '+b.project+'</div>':'')+
    '</div><div class="station-cta"><a class="button primary start" href="'+goWeek(first||b.ids[0])+'">'+label+ic('arrow',19)+'</a>'+
    '<div class="station-links"><a href="#quiz">'+ic('quiz',16)+'起點測驗</a><a href="'+$('#pack').href+'" download="CodeTree-'+track+'.zip">'+ic('download',16)+'練習包</a></div></div></aside>'
}
function preview(){
  const b=B[selected],n=b.ids.find(id=>!done(id))||b.ids[0];
  return '<button type="button" class="mini-detail" data-park="browse"><span class="mini-tag">'+branchBadge(selected)+'</span><span><strong>'+b.name+'</strong><small>'+tag(n)+' '+W[n-1].title+'</small></span><span class="more-lessons">查看課程 '+ic('right',16)+'</span></button>'
}
function renderTree(){
  return '<section class="maplayout '+(expanded?'expanded':'')+'">'+mapView()+'<div class="station-panel">'+detail()+'</div>'+preview()+'</section>'+
    '<dialog id="station-sheet" aria-labelledby="branch-title"></dialog>'
}
function openStation(){
  const pane=$('#station-sheet');
  if(!pane||!currentMap?.compact||pane.open)return;
  pane.append($('#detail'));pane.showModal();pane.scrollTop=0
}
function dockStation(){
  const pane=$('#station-sheet'),detail=$('#detail');
  if(!pane||!detail)return;
  if(pane.open)pane.close();
  if(detail.parentElement===pane)$('.station-panel').append(detail)
}
function setIsle(i,open=true,keyboard=false){
  if(current!=='tree'||!Number.isInteger(i)||!B[i])return;
  const prior=selected;
  selected=i;
  history.replaceState(null,'','#tree/'+i);
  $('#nav a').href='#tree/'+i;
  document.querySelectorAll('.isle').forEach((node,j)=>node.setAttribute('aria-pressed',String(i===j)));
  $('#detail').outerHTML=detail();
  $('.mini-detail').outerHTML=preview();
  $('.station-panel').scrollTop=0;
  currentMap.visit(prior,i);
  $('#map-status').textContent=B[i].name+'，已完成 '+count(B[i])+' 個單元';
  const dest=$('[data-isle="'+i+'"]');
  if(open){
    dest.focus({preventScroll:true});
    if(currentMap.compact)openStation();
    else if(keyboard)$('#detail .weekrow').focus({preventScroll:true})
  }
}
function parkHelp(){
  dialog.innerHTML='<div class="row"><h2 id="dialog-title">地圖指南</h2><button class="iconbtn" data-action="close" aria-label="關閉">'+ic('close')+'</button></div>'+
    '<div class="map-guide"><h3>'+ic('route')+' 先從哪裡開始？</h3><p>從「語言基礎」開始。已經熟悉的話，可以先做六題起點測驗。四條分支可以自由選，一條做完就能挑戰專題。</p>'+
    '<h3>'+ic('target')+' 找到下一課</h3><p>點景點看課程，黃色招牌與小機器人標示目前選擇。用「定位進度」找到依學習順序排在最前面的未完成單元。上方的設定可更改優先分支。</p>'+
    '<h3>'+ic('park')+' 探索地圖</h3><p>使用滑鼠滾輪、雙指或加減按鈕縮放，放大後可拖曳。按中間的全圖按鈕還原，右下角可暫停動畫。</p>'+
    '<h3>'+ic('ticket')+' 收集印章</h3><p>每個單元有 4 項任務。完成景點內所有單元，該處就會亮起勾號，在「學習進度」也能看到印章。</p>'+
    '<details><summary>鍵盤操作</summary><p>Tab 移到地圖，方向鍵切換景點，Enter 開啟。用 ＋ 或 − 縮放，放大後方向鍵可移動畫面，0 回全圖。Esc 關閉彈窗或離開展開模式。</p></details>'+
    '<a class="button primary start" href="#quiz">先做起點測驗 '+ic('arrow')+'</a></div>';
  dialog.querySelector('a').addEventListener('click',()=>dialog.close());
  dialog.showModal()
}
function mountPark(){
  const sheet=$('#station-sheet');
  sheet.addEventListener('close',()=>{if(!sheet.open)dockStation()});
  sheet.addEventListener('click',e=>{
    if(e.target!==sheet)return;
    const r=sheet.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dockStation()
  });
  currentMap=Park.attach($('.world'),parkRenderer);
}
function unmountPark(){
  if(currentMap){dockStation();Park.stop();currentMap=null}
}

// Distances and input points here are CSS pixels in the unzoomed map.
// Both portrait and landscape arrangements keep the six signposts in reach.
function parkRenderer(el){
  const {clamp}=ParkArt;
  const viewport=el.querySelector('.mapspace'),terrain=el.querySelector('.terrain');
  const icons=Array.from(terrain.querySelectorAll('.isle'));
  const islandArt=B.map((_,i)=>ParkArt.island(bluePark,i));
  const rides=icons.map(e=>e.querySelector('canvas').getContext('2d'));
  const water=el.querySelector('.lagoon').getContext('2d',{alpha:false});
  const scout=el.querySelector('.scout'),robot=scout.getContext('2d'),guide=ParkArt.guide(bluePark);
  const fit=el.querySelector('[data-park=fit]'),minus=el.querySelector('[data-park=minus]'),plus=el.querySelector('[data-park=plus]');
  let w=0,h=0,z=1,tx=0,ty=0,compact=false,tall=false,spots,unit,pixel,sea,courseMotion=null,camera=null;
  let press=null,blockClick=false,dragDistance=0,obstacles=[];
  const pointers=new Map();
  const abort=new AbortController(),signal=abort.signal;
  const on=(node,event,callback,opts={})=>node.addEventListener(event,callback,{...opts,signal});
  const stop=e=>{e.preventDefault();e.stopPropagation()};
  const round=Math.round,lerp=(a,b,t)=>a+(b-a)*t;
  const ease=f=>f*f*(3-2*f);
  function resize(width,height){
    compact=expanded||matchMedia('(max-width: 979px)').matches;
    if(!compact)dockStation();
    w=width;h=height;tall=w<610||w/h<.905;
    const narrow=w<=500;
    el.classList.toggle('tall',tall);
    el.classList.toggle('allow-scroll',document.documentElement.scrollHeight>innerHeight+1);
    const labelH=narrow?33:39;
    terrain.style.setProperty('--tag-h',labelH+'px');
    // Top and bottom clearances include the floating map controls.
    const top=el.querySelector('.map-panel').getBoundingClientRect().bottom-el.getBoundingClientRect().top+4;
    const base=h-(narrow?84:94);
    const cropY=[36,57,50,71,53,18];
    let pos;
    if(tall){
      // The castle is the tallest sprite. Reserve its own line first, then use
      // the remaining space for the shorter rows without burying their signs.
      const available=base-top-labelH*2.5-14;
      unit=Math.min(w/425,available/(182+168+200));
      const gap=(available-unit*550)/3;
      const y0=top+182*unit+labelH*.5+5+gap;
      const y1=y0+168*unit+labelH+5+gap;
      const y2=y1+200*unit+labelH+4+gap;
      pos=[[.259,y0],[.741,y0],[.741,y1],[.259,y1],[.259,y2],[.741,y2]]
    }else{
      const upper=Math.max(top+128,h*.468),lower=h-100;
      const finish=h*.40,entry=h-52;
      unit=Math.min(w/672,(finish-36)/200,(upper-top-labelH/2-5)/168,(lower-upper-labelH-7)/161);
      pos=[[.5,entry],[.18,lower],[.18,upper],[.82,upper],[.82,lower],[.5,finish]]
    }
    unit=clamp(unit,.35,2.7);
    pixel=Math.max(.94,unit*1.17);
    const W=water.canvas.width=round(w/pixel),H=water.canvas.height=round(h/pixel);
    water.imageSmoothingEnabled=false;
    spots=pos.map(([portion,y],i)=>{
      const x=round(portion*w);
      const crop=cropY[i];
      const ctx=rides[i],ico=icons[i];
      const baseY=218;
      ctx.canvas.width=islandArt[i].w;ctx.canvas.height=baseY-crop;
      ctx.canvas.style.width=round(ctx.canvas.width*unit)+'px';
      ctx.canvas.style.height=round(ctx.canvas.height*unit)+'px';
      ctx.imageSmoothingEnabled=false;
      ico.style.left=x+'px';ico.style.top=round(y)+'px';
      const label=ico.querySelector('.isle-info');
      return {x,y:round(y),ground:round(y-labelH/2-(baseY-islandArt[i].y)*unit),crop,
        label,sw:label.offsetWidth,sh:label.offsetHeight,dy:0}
    });
    const bounds=el.getBoundingClientRect();
    obstacles=Array.from(el.querySelectorAll('.map-panel,.mode-group,.map-scale,.park-tools>.toy'),btn=>{
      const r=btn.getBoundingClientRect();
      return {l:r.left-bounds.left,r:r.right-bounds.left,t:r.top-bounds.top,b:r.bottom-bounds.top}
    });
    sea=ParkArt.lagoon(W,H,bluePark,spots.map(p=>[round(p.x/pixel),round(p.ground/pixel)]),tall);
    scout.style.width=round(38*clamp(unit*1.16,.85,2.5))+'px';
    camera=courseMotion=null;resetDrag();setView(1,0,0)
  }
  // Reposition the sign, not the user's camera, when the controls occupy
  // the same part of a zoomed map. Do not pin unrelated, offscreen labels.
  function floatSigns(){
    const scale=Math.min(w<=760?1:1.15,z);
    terrain.style.setProperty('--label-scale',scale/z);
    for(const s of spots){
      const cx=tx+z*s.x,top=ty+z*(s.y-s.sh/2);
      const hw=(s.sw+1)*scale*.5,hh=s.sh*scale;
      const hide=cx<0||cx>w||top<-hh*.65||ty+z*(s.ground-39*unit)>h;
      s.label.style.visibility=hide?'hidden':'visible';
      let left=cx,y=top;
      if(!hide&&z>1.00001){
        left=clamp(cx,hw+5,w-hw-5);
        y=clamp(top,5,h-hh-9);
        for(const r of obstacles){
          if(left+hw<r.l-4||left-hw>r.r+4||y+hh<r.t-6||y>r.b+7)continue;
          y=r.t<h*.5?r.b+8:r.t-hh-9
        }
      }
      s.dy=(y-top)/z;
      s.label.style.translate=((left-cx)/z)+'px '+s.dy+'px'
    }
  }
  function setView(zoom,x,y){
    z=clamp(zoom,1,2.65);
    tx=clamp(x,w*(1-z),0);ty=clamp(y,h*(1-z),0);
    terrain.style.transform='translate3d('+tx+'px,'+ty+'px,0) scale('+z+')';
    floatSigns();
    viewport.classList.toggle('can-pan',z>1);
    minus.disabled=z<=1.00001;plus.disabled=z>=2.64999;
    fit.title='顯示全圖 · '+round(z*100)+'%';
    fit.dataset.zoom=round(z*100);
    if(Park.paused)moveGuide(performance.now())
  }
  function glide(zoom,x,y,smooth=true){
    camera=null;
    const destX=clamp(x,w*(1-zoom),0),destY=clamp(y,h*(1-zoom),0);
    if(Park.paused||!smooth)setView(zoom,destX,destY);
    else {camera={at:performance.now(),from:[z,tx,ty],to:[zoom,destX,destY]};Park.request()}
  }
  function zoomBy(factor,x=w*.5,y=h*.5,smooth=true){
    const base=smooth&&camera?camera.to[0]:z;
    const dest=clamp(base*factor,1,2.65);
    glide(dest,x-(x-tx)*dest/z,y-(y-ty)*dest/z,smooth)
  }
  function frameIsland(i,zoom=z){
    const p=spots[i],midY=(p.y+p.ground-103*unit)*.5;
    glide(zoom,w*.5-p.x*zoom,h*.5-midY*zoom)
  }
  function visit(from,to){
    if(!Park.paused&&to!==from){
      courseMotion={from,at:performance.now(),ms:tall?540:660}
    }else courseMotion=null;
    if(z>1.01)frameIsland(to);
    Park.repaint()
  }
  function companion(i){
    const p=spots[i],side=i===2&&tall||i===3&&!tall?-1:1;
    return [p.x+side*48*unit,Math.min(p.ground+10*unit,p.y-p.sh*.5+p.dy-5/z)]
  }
  function draw(t,now){
    if(!sea)return;
    if(camera){
      const k=clamp((now-camera.at)/300,0,1);
      setView(...camera.to.map((end,j)=>lerp(camera.from[j],end,ease(k))));
      if(k===1)camera=null
    }
    sea.art.draw(water,t);
    for(let i=0;i<icons.length;i++){
      const c=rides[i];c.clearRect(0,0,c.canvas.width,c.canvas.height);
      islandArt[i].draw(c,t,0,-spots[i].crop)
    }
    robot.clearRect(0,0,38,48);guide.draw(robot,t);
    moveGuide(now)
  }
  function moveGuide(now){
    let [x,y]=companion(selected);
    if(courseMotion){
      const {from,at,ms}=courseMotion,k=clamp((now-at)/ms,0,1);
      const [x0,y0]=companion(from);
      x=lerp(x0,x,ease(k));y=lerp(y0,y,ease(k))-Math.sin(k*Math.PI)*Math.min(66,h*.084);
      if(k===1)courseMotion=null
    }
    scout.style.transform='translate('+round(x)+'px,'+round(y)+'px) translate(-50%,-91%)'
  }
  function changeMotion(paused){
    if(paused){
      if(camera)setView(...camera.to);
      camera=courseMotion=null
    }
  }
  function point(e){
    const r=viewport.getBoundingClientRect();
    return {x:e.clientX-r.left,y:e.clientY-r.top}
  }
  function resetDrag(){
    pointers.clear();press=null;
    viewport.classList.remove('grabbing')
  }
  function pinchData(){
    const [a,b]=[...pointers.values()];
    return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,d:Math.max(1,Math.hypot(b.x-a.x,b.y-a.y))}
  }
  function startDrag(e){
    if(e.button!==0||pointers.size>=2)return;
    if(!pointers.size){blockClick=false;dragDistance=0}
    pointers.set(e.pointerId,point(e));camera=null;
    // Capture the actual button, preserving an ordinary tap/click on a station.
    const hit=e.target.closest('.isle')||viewport;
    hit.setPointerCapture?.(e.pointerId);
    if(pointers.size===1)press={...point(e),tx,ty};
    else{press={...pinchData(),tx,ty,z};blockClick=true}
  }
  function moveDrag(e){
    if(!pointers.has(e.pointerId)||!press)return;
    const p=point(e);pointers.set(e.pointerId,p);
    if(pointers.size===2){
      const pinch=pinchData(),dest=clamp(press.z*pinch.d/press.d,1,2.65);
      setView(dest,pinch.x-(press.x-press.tx)*dest/press.z,pinch.y-(press.y-press.ty)*dest/press.z);
      blockClick=true;return
    }
    const dx=p.x-press.x,dy=p.y-press.y;
    dragDistance=Math.max(dragDistance,Math.hypot(dx,dy));
    if(dragDistance>6){
      blockClick=true;
      if(z>1){
        viewport.classList.add('grabbing');
        setView(z,press.tx+dx,press.ty+dy)
      }
    }
  }
  function endDrag(e){
    if(!pointers.delete(e.pointerId))return;
    if(!pointers.size)resetDrag();
    else press={...pointers.values().next().value,tx,ty}
  }
  on(viewport,'pointerdown',startDrag);
  on(viewport,'pointermove',moveDrag);
  for(let name of ['pointerup','pointercancel','lostpointercapture'])on(viewport,name,endDrag);
  on(viewport,'click',e=>{if(e.detail&&blockClick){stop(e);blockClick=false}},{capture:true});
  on(viewport,'dblclick',e=>{
    if(e.target.closest('button'))return;
    const p=point(e);zoomBy(z>1.5?1/z:1.72,p.x,p.y)
  });
  on(viewport,'wheel',e=>{
    if(e.ctrlKey||e.metaKey)return;
    if(z===1&&document.documentElement.scrollHeight>innerHeight+1&&!(e.shiftKey||e.altKey))return;
    stop(e);
    const pos=point(e);
    zoomBy(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?18:1),-160,160)*.0018),pos.x,pos.y,false)
  },{passive:false});
  on(viewport,'keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key==='Enter'&&e.target===viewport){stop(e);setIsle(selected,true,true);return}
    let dx=0,dy=0;
    if(e.key==='+'||e.key==='=')zoomBy(1.35);
    else if(e.key==='-')zoomBy(1/1.35);
    else if(e.key==='0')glide(1,0,0);
    else if(e.key.startsWith('Arrow')){
      dx=e.key==='ArrowLeft'?96:e.key==='ArrowRight'?-96:0;
      dy=e.key==='ArrowUp'?96:e.key==='ArrowDown'?-96:0;
      if(z===1){
        const curr=Number(e.target.closest('[data-isle]')?.dataset.isle??selected);
        const index=spots.map(({x,y},i)=>{
          const u=x-spots[curr].x,v=y-spots[curr].y;
          return {i,cost:u*dx+v*dy<-4000?(dx?Math.abs(v)*2.4+Math.abs(u):Math.abs(u)*2.4+Math.abs(v)):Infinity}
        }).sort((a,b)=>a.cost-b.cost)[0];
        if(isFinite(index.cost))icons[index.i].focus({preventScroll:true})
      }else glide(z,tx+dx,ty+dy)
    }else return;
    stop(e)
  });
  on(viewport,'focusin',e=>{
    const target=e.target.closest('[data-isle]');
    if(target&&!pointers.size&&z>1.01)frameIsland(Number(target.dataset.isle))
  });
  function command(cmd){
    if(cmd==='plus')zoomBy(1.35);
    if(cmd==='minus')zoomBy(1/1.35);
    if(cmd==='fit')glide(1,0,0);
    if(cmd==='locate'){
      const n=next()||24,idx=W[n-1].b;
      setIsle(idx,false);
      frameIsland(idx,Math.max(z,1.52));
      $('#map-status').textContent=next()?'下一站 · '+tag(n)+' '+W[n-1].title:'全島完成！可以回顧最後的專題'
    }
    if(cmd==='guide')parkHelp();
    if(cmd==='browse')openStation();
    if(cmd==='close')dockStation()
  }
  return {resize,visit,draw,command,changeMotion,get compact(){return compact},
    moving:()=>!!(camera||courseMotion),
    dispose(){abort.abort();resetDrag()}
  }
}
