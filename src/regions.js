// Regional destinations and their smaller paths reuse the original station records.
const Regions=(()=>{
  const T=Trails,A=ParkArt,{lands}=T,coasts=DATA.trails.coasts;
  const number=i=>String(i+1).padStart(2,'0');
  let wasWide=false,zoomTarget='';
  const panorama=()=>location.hash==='#map/panorama';
  const home=i=>T.getLand(i)?(wasWide?'#map/panorama':'#map/near-'+i):i>=1&&i<=4?'#map/land-'+i:'#map';
  const selectedLand=()=>T.getLand(location.hash.split('/')[1]?.replace(/^near-/,''));
  function mode(){
    const [,id,code]=location.hash.slice(1).split('/');
    if(!id||id==='world'&&!T.has(code)||id==='lands'||panorama()||id.startsWith('near-'))return 0;
    if(/^land-[1-4]$/.test(id))return Number(id.at(-1));
    if(id==='network'||id==='world'||id==='locate'&&T.has(code))return null;
    return T.route(id).id==='world'?0:null
  }
  function cards(level){
    if(!level)return lands.map(d=>({...d,link:'#map/'+d.id}));
    // Preserve bookmarks to the original four intermediate choices.
    const ids=['block-'+level,...DATA.trails.districts[level-1].map(k=>'zone-'+k)];
    return ids.map((id,j)=>{
      const r=T.catalog(id);
      return {...r,index:j,icon:j?groups.findIndex(g=>g.id===id.slice(5)):level,field:j>0,link:'#map/'+id}
    })
  }
  function last(){
    const c=T.recalled().split('/').at(-1);
    return T.has(c)?c:tag(next()||1)
  }
  const completed=d=>d.codes.filter(T.complete).length;
  const stats=d=>d.codes.length+' 章 · '+T.time(d.codes)+' 小時';
  const partRoute=(d,i,c)=>'#map/'+d.id+(i?'-'+i:'')+(c?'/'+c:'');
  function strip(r,c){
    const land=T.getLand(r.regional);
    if(!land||r.base)return '';
    const tab=(name,part,codes)=>'<a href="'+partRoute(land,part,codes.includes(c)?c:'')+'" data-part="'+part+'"'+
      (r.part===part?' aria-current="page"':'')+'>'+esc(name)+' <span>'+codes.length+'</span></a>';
    const also=T.catalog(land.featured);
    const tabs=land.parts.length>1?tab('區內全部',0,land.codes)+land.parts.map((p,i)=>tab(p.name,i+1,p.codes)).join(''):
      '<span class="only-path">'+ic('flag',15)+esc(land.parts[0].name)+'</span>';
    return '<nav class="part-bar" aria-label="區內支線"><div>'+(bluePark?'':Courses.districtLink(land))+tabs+'</div>'+
      '<a class="featured-trip" href="#map/'+also.id+'">'+ic('compass',16)+'延伸 · '+esc(also.name)+ic('right',14)+'</a></nav>'
  }
  function onward(r){
    const land=T.getLand(r.regional);
    if(!land||r.base)return '';
    const pathway=(url,name)=>'<a class="trail-branch" href="'+url+'">'+esc(name)+ic('arrow',16)+'</a>';
    if(r.part>0&&land.parts[r.part])return '<div class="next-label">接著探索同區支線</div>'+
      pathway(partRoute(land,r.part+1),land.parts[r.part].name);
    return '<div class="next-label">推薦下一區</div><div class="next-regions">'+land.onward.map(k=>{
      const d=T.getLand(k);
      return pathway(partRoute(d,0),d.name)
    }).join('')+'</div>'
  }
  function directory(show){
    const here=T.homeOf(last());
    const facts=d=>{
      const done=completed(d),main=d.codes.filter(c=>!T.records[c]).length;
      const split=[main?'主線 '+main:'',main<d.codes.length?'選修 '+(d.codes.length-main):''].filter(Boolean).join(' ＋ ');
      const start=d.codes.find(c=>!T.known(c)),s=T.stations[start];
      const remaining=s?s.needs.filter(c=>!T.known(c)).map(T.label):[];
      if(s?.oneOf.length&&!s.oneOf.some(T.known))remaining.push('任一份主線分支作品');
      const info=!start?'已經熟悉全區':!remaining.length?start+' 可直接開始':start+' 可先補 '+remaining.join('、');
      return '<small class="coast-count">'+(bluePark?'':Courses.subtitle(d)+' · ')+split+' 章 · '+T.time(d.codes)+' 小時'+(done?' · 已完成 '+done+' 章':'')+'</small>'+
        '<small class="coast-needs">'+esc(info)+'</small>'
    };
    const columns=coasts.map((name,i)=>'<section><h3>'+esc(name)+'</h3>'+
      lands.filter(d=>d.coast===i).map(d=>{
        const [n,total]=bluePark?[completed(d),d.codes.length]:Courses.tally(d);
        return '<a href="'+partRoute(d,0)+'" data-destination="'+d.key+'"'+(here===d?' aria-current="location"':'')+'>'+
          '<span>'+number(d.index)+'</span><strong>'+esc(d.name)+'</strong>'+ic(n===total?'check':'right',15)+
          facts(d)+'</a>'
      }).join('')+'</section>').join('');
    show(lang+' · '+lands.length+' 大區總覽',
      '<div class="coast-summary"><span id="coast-hint">選擇大區查看支線和章節。金色標記是目前位置。</span>'+
      '<button type="button" aria-pressed="false" id="coast-prereqs">'+ic('tree',16)+'顯示起步先備</button></div>'+
      '<div class="coast-index">'+columns+'</div>'+
      '<div class="coast-actions">'+rootNote(DATA.regionCanvas,'大區 Canvas')+'<a href="#map/network/'+last()+'">'+ic('route',16)+'完整路網</a>'+
      '<a href="#branches">'+ic('tree',16)+'選修分支樹</a><a href="#list">'+ic('list',16)+'主線清單</a></div>',true);
    const toggle=$('#coast-prereqs');
    toggle.onclick=()=>{
      const enabled=$('.coast-index').classList.toggle('show-needs');
      toggle.setAttribute('aria-pressed',String(enabled));
      $('#coast-hint').textContent=enabled?'依目前進度，顯示各區首個未熟悉章節的直接先備。進區後可追溯完整順序。':'選擇大區查看支線和章節。金色標記是目前位置。'
    }
  }
  function sign(d,j,lit,legacy){
    const graded=!legacy&&!bluePark;
    const [n,total]=graded?Courses.tally(d):[completed(d),d.codes.length];
    const here=lit===j,done=n===total;
    const subtitle=!legacy&&!bluePark?Courses.subtitle(d):n?(done?'全區完成':'已完成 '+n+' / '+d.codes.length+' 章'):stats(d);
    return '<a draggable="false" class="land-link'+(here?' suggested':'')+(done?' clear-land':'')+'" href="'+d.link+'" data-land="'+j+'"'+
      (here?' aria-current="location"':'')+' aria-label="進入'+esc(d.name)+'，'+(graded?subtitle+'，延伸案例 '+stats(d):stats(d)+'，完成 '+n+' 章')+'">'+
      '<div class="land-plaque"><div class="land-head"><strong>'+esc(d.name)+'</strong>'+ic(done?'check':'right',15)+'</div>'+
      '<span class="land-sub">'+(legacy?d.kind+' · ':'')+subtitle+'</span>'+
      (n&&!done?'<span class="land-meter"><i style="width:'+n*100/total+'%"></i></span>':'')+
      (!legacy?'<span aria-hidden="true" class="land-number">'+number(j)+'</span>':'')+'</div></a>'
  }
  function compass(){
    const edge=(step,label,icon)=>'<button class="sea-step" data-slide="'+step+'" aria-label="'+label+'" title="'+label+'">'+ic(icon,20)+'</button>';
    const brief=bluePark?['基礎','設計','系統','運算','應用']:['基礎','開發','系統','研究','應用'];
    const targets=coasts.map((n,i)=>{
      const first=lands.find(d=>d.coast===i).index,last=lands.filter(d=>d.coast===i).at(-1).index;
      const range=number(first)+'–'+number(last);
      return '<button data-coast="'+i+'" aria-label="移至'+esc(n)+'，第 '+range+' 區" title="'+esc(n)+' · '+range+' 區">'+
        '<span class="coast-dot"></span><span class="coast-full">'+esc(n)+'</span><span class="coast-short">'+brief[i]+'</span></button>'
    }).join('');
    return '<div class="sea-rail">'+edge(-1,'往左探索','back')+'<nav class="coast-nav" aria-label="地圖分段">'+targets+
      '</nav>'+edge(1,'往右探索','arrow')+'</div>'
  }
  function homeZoom(){
    return '#map/near-'+(zoomTarget||T.homeOf(last()).key)
  }
  function page(i){
    const data=cards(i),c=last(),lit=data.findIndex(k=>k.codes.includes(c));
    const title=i?B[i].name:lang+' 學習地圖';
    const sub=i?B[i].desc:!bluePark?'18 大區 · 252 堂分級課 · 18 個整合專題 · 84 個延伸案例':'從左往右探索 '+data.length+' 個大區，選一座島查看支線與先備知識。';
    const path=i?'<a class="back-zone" href="#map">'+ic('back',16)+lang+' 全區</a>':'';
    const fresh=c===tag(1)&&!pg(1)&&!Classroom.solved(c);
    const resume='<a class="resume-journey" href="'+T.href(c)+'">'+ic(fresh?'book':'pin',17)+
      '<span>'+(!bluePark?(fresh?'讀第一個案例':'繼續案例'):fresh?'直接上第一課':T.complete(c)?'複習上一課':'繼續學習')+' <em>'+esc(T.label(c))+'</em></span>'+ic('arrow',16)+'</a>';
    const wide=panorama();
    const lens=i?'':'<a class="sea-lens" href="'+(wide?homeZoom():'#map/panorama')+'">'+ic(wide?'plus':'minus',16)+
      (wide?'放大':'全景')+'</a>';
    document.title=title+' · CodeTree';
    return '<div class="trail-shell region-shell">'+
      '<div class="trail-toolbar"><div class="trail-title"><div class="region-name">'+path+'<h1>'+esc(title)+'</h1></div><p>'+esc(sub)+'</p></div>'+
      '<div class="trail-tools"><button class="trail-find" data-trail="search" aria-label="搜尋全部課程">'+ic('search',18)+'<span>找課程</span></button>'+
      '<button data-trail="picker" class="region-route">'+ic('route',18)+'選路線</button>'+(i?'':bluePark?resume:Courses.mapLink())+'</div></div>'+
      '<section class="sea-frame'+(i?' inside':wide?' panorama':'')+'" aria-label="'+esc(title)+'。點地標進入下一層。">'+
      '<div class="sea-stage"><div class="region-hud"><div class="sea-tools"><button class="sea-directory" data-trail="directory">'+ic('park',17)+lands.length+' 區總覽'+ic('down',14)+'</button>'+lens+'</div>'+
      '<div class="sea-tools">'+(!i?'<button class="toy round" data-locate aria-label="回到目前大區" title="回到目前大區">'+ic('target',19)+'</button>':'')+
      '<button data-motion class="toy round" aria-label="暫停地圖動畫"></button></div></div>'+
      '<div class="land-sea" tabindex="0" aria-label="'+(i||wide?'':'地圖可以左右拖曳。')+'用方向鍵選區，按 Enter 進入。">'+
      '<div class="island-track"><canvas aria-hidden="true"></canvas><div class="sea-snaps" aria-hidden="true"></div>'+
      data.map((d,j)=>sign(d,j,lit,!!i)).join('')+'</div></div></div>'+(!i?compass():'')+'</section>'+
      '<div class="region-foot"><div>'+ic('compass',17)+'<span id="zone-summary">'+(i?'選一條路線，查看各站的先備。':wide?'點大區進入支線，點下方分段放大。金色招牌是目前位置。':'拖曳地圖或點分段移動。橋是建議走法，金色招牌是目前位置。')+'</span></div>'+
      '<div class="region-extra">'+(!i&&!bluePark?resume:'')+(i?'<a href="#map/main-'+i+'">'+ic('flag',16)+'走完整主線</a>':rootNote(DATA.regionIndex,'大區索引'))+
      '<a href="#list">'+ic('list',16)+'主線清單</a><a class="region-classic" href="#tree/'+selected+'">'+ic('park',16)+'經典地圖</a></div></div>'+
      '<dialog id="trail-dialog" aria-labelledby="trail-pop-title"></dialog></div>'
  }
  // Ten columns form a continuous chart. Only the camera changes on small screens.
  // The western and eastern harbours connect the two rows of islands.
  function geometry(legacy,w,h){
    const columns=w>=1090?4:w>=720?3:2;
    const size=w/columns,total=legacy?w:Math.round(10*size);
    const narrow=w<720;
    const points=[];
    const scale=Math.min(1.7,(size-11)/199,(h-125)/396);
    if(legacy){
      const spots=narrow?[[.254,.31],[.746,.31],[.254,.75],[.746,.75]]:
        [[.17,.53],[.49,.307],[.818,.53],[.49,.75]];
      spots.forEach(([x,y],k)=>points.push({x:x*w,y:h*y,s:scale*(!narrow&&k===0?1.23:1),col:k}));
    }else{
      const position=(col,high)=>{
        const port=col===0||col===9;
        const s=port?Math.min(scale*1.26,(size-6)/186):scale;
        const dx=port?(col===0?.018:-.018):(narrow?.019:.043)*Math.cos(col*2.07+(high?0:3));
        const dy=port?0:Math.sin(col*2.4+(high?0:1.5))*Math.min(16,h*.023);
        const x=(col+.5+dx)*size;
        const zone=port?.5:high?.25:.75;
        const y=45+(h-80)*zone+Math.max(1,22*s-10)+dy;
        points.push({x:Math.round(x),y:Math.round(y),s,col})
      };
      position(0);
      for(let col=1;col<9;col++){position(col,true);position(col,false)}
      position(9)
    }
    return {total,columns,size,h,narrow,points}
  }
  function overview(w,h){
    const narrow=w<620;
    const rows=narrow?[6,6,6]:w<945?[3,4,4,4,3]:[1,2,3,3,3,3,2,1];
    const size=w/rows.length;
    const points=[],bridges=[];
    let prev=[];
    rows.forEach((count,col)=>{
      const column=[],band=(h-61)/count;
      for(let k=0;k<count;k++){
        const index=narrow?k*rows.length+col:points.length;
        const s=Math.min((size-10)/191,(band-40)/153,1.45);
        const x=Math.round(size*(col+.5));
        const y=Math.round(52+(k+.5)*band+Math.max(0,(38*s-14)));
        points[index]={x,y,s,col};
        column.push(index)
      }
      if(prev.length){
        const larger=Math.max(prev.length,count);
        for(let j=0;j<larger;j++){
          const which=group=>group[Math.round(j*(group.length-1)/(larger-1))];
          bridges.push([which(prev),which(column),j%2?4:-4])
        }
      }
      prev=column
    });
    return {total:w,columns:rows.length,size,h,narrow,points,bridges}
  }
  function water(layout,legacy){
    const {points,total,h,size,narrow}=layout;
    const px=Math.max(1,Math.min(2.1,size/189,h/330)),w=Math.ceil(total/px),v=Math.ceil(h/px);
    const unit=size/px;
    const centers=points.map(p=>[p.x/px,p.y/px]);
    const routes=[];
    function link(from,to,offset){
      const [x,y]=centers[from],[u,z]=centers[to];
      const dy=z-y;
      routes.push(A.rail([[x,y],[x+(u-x)*.35,y+dy*.19+offset],[u-(u-x)*.35,z-dy*.19+offset],[u,z]]))
    }
    if(layout.bridges)layout.bridges.forEach(row=>link(...row));
    else if(legacy){
      link(0,1,4);link(2,3,-6);link(0,narrow?2:3,3);link(1,narrow?3:2,-5)
    }else{
      link(0,1,-6);link(0,2,6);
      for(let j=1;j<=14;j++)link(j,j+2,(j%4<2?1:-1)*(j%2?9:13));
      link(15,17,-4);link(16,17,9)
    }
    const background=A.picture(w,v,bluePark?2445:3918,a=>{
      A.coast(a,w,v,-2,bluePark);
      A.shoreline(a,w,v,bluePark,narrow||!!layout.bridges);
      // Shallow reefs follow the shore of each destination.
      for(const [i,[x,y]] of centers.entries()){
        const radius=points[i].s*96/px;
        for(let j=0;j<4;j++){
          const r=radius+(4-j)*4;
          a.oval(x,y+9,r,r*.37+10-j*2,['#63f3df38','#82ffda4a','#85ffee47','#a1f5ed69'][j])
        }
      }
      if(!legacy&&!layout.bridges){
        for(let i=1;i<=9;i++){
          const u=unit*i,low=i%2===0;
          A.outcrop(a,u+(low?10:-10),low?v-7:16,11+a.rnd(8),bluePark);
          A.outcrop(a,u+(low?-14:16),low?v-12:9,6,bluePark,false);
          if(i>1&&i<9&&i%2===0)A.outcrop(a,u+unit*.15,v*.56,11,bluePark)
        }
      }
      A.sparkles(a,0,0,w,v,1900);
      routes.forEach(r=>A.pier(a,r,bluePark));
      a.motion(t=>{
        for(const [i,r] of routes.entries()){
          if(i%4===0||i%4===3)A.tram(a,r,((t*.084+.44+i*.28)%1)*r.length,t,false)
        }
        if(layout.bridges)return;
        if(!legacy){
          for(let i=0;i<4;i++){
            const tick=t*.24+i*1.76;
            A.boat(a,unit*(1.95+i*2+.29*Math.sin(tick)),v*.56+Math.sin(tick*3)*3,Math.cos(tick)<0,t)
          }
        }else if(!narrow)A.boat(a,w*.47,v*.54,false,t)
      })
    });
    return {background,px}
  }
  function mount(i,cleanup){
    const el=$('.land-sea'),scene=$('.island-track'),links=[...scene.querySelectorAll('.land-link')],data=cards(i);
    const art=data.map(d=>i?A.island(bluePark,d.icon,d.field):RegionArt.island(d)),scout=A.guide(bluePark);
    const canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
    const summary=$('#zone-summary'),original=summary.textContent;
    const tabs=Array.from(document.querySelectorAll('.coast-nav button'));
    const wide=wasWide=panorama();
    const left=$('[data-slide="-1"]'),right=$('[data-slide="1"]'),snaps=$('.sea-snaps');
    const here=T.homeOf(last()),target=selectedLand()||here;
    if(!wide)zoomTarget='';
    let current=target.coast,layout,sea,grab,blockClick=0,over=-1;
    const limit=()=>10-layout.columns;
    const anchor=k=>A.clamp(Math.round(k*2-(layout.columns-2)/2),0,limit());
    const at=()=>el.scrollLeft/layout.size;
    const scroll=(n,instant=false)=>{
      if(i||wide)return;
      el.scrollTo({left:Math.round(A.clamp(n,0,limit())*layout.size),
        behavior:instant||Park.paused?'instant':'smooth'});
      if(instant||Park.paused)indicate()
    };
    function indicate(){
      if(i||wide||!layout)return;
      left.disabled=el.scrollLeft<1;
      right.disabled=el.scrollWidth-el.clientWidth-el.scrollLeft<1;
      const pos=at();
      current=coasts.reduce((best,_,k)=>Math.abs(anchor(k)-pos)<Math.abs(anchor(best)-pos)?k:best,0);
      tabs.forEach((button,k)=>{
        if(current===k)button.setAttribute('aria-current','location');else button.removeAttribute('aria-current')
      })
    }
    function keepVisible(j){
      if(i||wide)return;
      const col=layout.points[j].col,a=at();
      if(col<a-.025||col>a+layout.columns-.975)scroll(anchor(data[j].coast))
    }
    function focus(j){
      links[j].focus({preventScroll:true});keepVisible(j)
    }
    const read=j=>{
      over=j;
      summary.textContent=data[j].about;
      if(Park.paused)Park.repaint()
    };
    function leave(){
      over=-1;summary.textContent=original;
      if(Park.paused)Park.repaint()
    }
    links.forEach((a,j)=>{
      a.addEventListener('mouseenter',()=>read(j));
      a.addEventListener('focus',()=>{read(j);keepVisible(j)});
      a.addEventListener('mouseleave',leave);a.addEventListener('blur',leave)
    });
    el.addEventListener('keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||!layout)return;
      const j=links.indexOf(e.target.closest('a'));
      let k=j<0?(i?0:Math.max(0,Math.round(at())*2-1)):j;
      const last=links.length-1;
      if(e.key==='Home')k=0;
      else if(e.key==='End')k=last;
      else if(e.key==='Enter'&&j<0){e.preventDefault();focus(k);return}
      else if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
      else if(wide){
        const n=layout.points[k];
        const dy=e.key==='ArrowDown'?1:e.key==='ArrowUp'?-1:0;
        const dx=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
        const options=layout.points.filter(v=>v.col===n.col+dx&&(!dy||(v.y-n.y)*dy>0));
        options.sort((a,b)=>Math.abs(a.y-n.y)-Math.abs(b.y-n.y));
        if(options.length)k=layout.points.indexOf(options[0])
      }
      else if(i)k=(k+(['ArrowLeft','ArrowUp'].includes(e.key)?-1:1)+links.length)%links.length;
      else if(e.key==='ArrowLeft')k=Math.max(0,k-(k===last?1:2));
      else if(e.key==='ArrowRight')k=Math.min(last,k+(k===0?1:2));
      else if(e.key==='ArrowDown'&&k%2&&k!==last)k++;
      else if(e.key==='ArrowUp'&&k>0&&!(k%2))k--;
      e.preventDefault();focus(k)
    });
    if(!i){
      tabs.forEach((b,k)=>b.onclick=()=>{
        if(wide)location.hash='#map/near-'+lands.find(d=>d.coast===k).key;
        else scroll(anchor(k))
      });
      if(!wide)$('.sea-lens').onclick=()=>{zoomTarget=lands.find(d=>d.coast===current).key};
      const stops=()=>coasts.map((_,k)=>anchor(k));
      left.onclick=()=>scroll(stops().reverse().find(x=>x<at()-.02)??0);
      right.onclick=()=>scroll(stops().find(x=>x>at()+.02)??limit());
      $('[data-locate]').onclick=()=>{scroll(anchor(here.coast));focus(here.index)};
      el.addEventListener('scroll',indicate,{passive:true});
      el.addEventListener('dragstart',e=>e.preventDefault());
      // Horizontal drags follow the pointer and settle on a column at release.
      // Unbounded touch inertia can swallow a tap on the bottom controls.
      // The browser still owns vertical panning, pinch zoom and trackpad scrolling.
      el.addEventListener('pointerdown',e=>{
        if(wide||!e.isPrimary||e.button!==0)return;
        blockClick=0; // A fresh press is intentional, even immediately after panning.
        grab={p:e.pointerId,x:e.clientX,y:e.clientY,start:el.scrollLeft,held:false}
      });
      el.addEventListener('pointermove',e=>{
        if(grab?.p!==e.pointerId||!(e.buttons&1))return;
        const dx=grab.x-e.clientX;
        if(!grab.held){
          if(Math.abs(dx)<6||e.pointerType!=='mouse'&&Math.abs(dx)<Math.abs(e.clientY-grab.y))return;
          grab.held=true;el.setPointerCapture(e.pointerId);el.classList.add('is-dragging')
        }
        el.scrollLeft=grab.start+dx
      });
      // Only cancel a single-finger horizontal drag we've taken over. In Chrome
      // this also keeps the browser from treating the next tap as a fling stop.
      if(!wide)el.addEventListener('touchmove',e=>{
        if(grab?.held&&e.touches.length===1&&e.cancelable)e.preventDefault()
      },{passive:false});
      const finish=e=>{
        if(e.pointerId!==grab?.p||e.type==='lostpointercapture'&&e.target!==el)return;
        const g=grab;grab=null;
        if(!g.held)return;
        blockClick=performance.now()+180;
        const dist=el.scrollLeft-g.start,from=Math.round(g.start/layout.size);
        let to=Math.round(at());
        if(to===from&&Math.abs(dist)>Math.min(56,layout.size*.22))to+=Math.sign(dist);
        el.classList.remove('is-dragging');scroll(to)
      };
      for(const op of ['pointerup','lostpointercapture','pointercancel'])el.addEventListener(op,finish);
      el.addEventListener('click',e=>{
        if(e.detail>0&&performance.now()<blockClick){e.preventDefault();e.stopPropagation()}
      },true)
    }
    function resize(w,h){
      layout=wide?overview(w,h):geometry(i,w,h);
      const {points,size,total,narrow}=layout;
      // Keep a fitted scene on the exact fractional CSS width, including in Firefox.
      scene.style.width=i||wide?'100%':total+'px';
      canvas.width=total;canvas.height=h;
      links.forEach((a,j)=>{
        const {x,y,s}=points[j];
        a.style.left=x+'px';a.style.top=Math.round(y+27*s)+'px';
        a.style.setProperty('--land-width',(wide?size*.97:Math.min(Math.max(154,158*s),size*(narrow?.9:.84),224))+'px');
        a.style.setProperty('--land-height',Math.round(133*s)+'px')
      });
      sea=water(layout,i);
      if(!i&&!wide){
        snaps.innerHTML=Array.from({length:limit()+1},(_,k)=>'<i style="left:'+Math.round(size*k)+'px"></i>').join('');
        scroll(anchor(current),true)
      }
    }
    function draw(t){
      if(!layout||!sea)return;
      const {background,px}=sea;
      ctx.imageSmoothingEnabled=false;
      ctx.save();ctx.scale(px,px);background.draw(ctx,t);ctx.restore();
      layout.points.forEach(({x,y,s},j)=>{
        const pic=art[j],lift=over===j&&!Park.paused?Math.round(5*s):0;
        pic.draw(ctx,t+j*1.7,x-pic.x*s,y-pic.y*s-lift,s);
        if(links[j].classList.contains('suggested')){
          const size=Math.max(wide?.62:1,s*1.04);
          scout.draw(ctx,t,x-18*size,y-28*size-lift,size)
        }
      })
    }
    return Park.attach(el,()=>({resize,draw,dispose:cleanup}))
  }
  return {mode,home,page,mount,cards,last,directory,strip,onward}
})();
