// Two levels before the lesson map. Only complete regions are rendered here.
const Regions=(()=>{
  const T=Trails;
  function mode(){
    const [,id,code]=location.hash.slice(1).split('/');
    if(!id||id==='world'&&!T.has(code)||id==='lands')return 0;
    if(/^land-[1-4]$/.test(id))return Number(id.at(-1));
    // Unknown or expired plans fall back to the six lands, never the full network.
    return id!=='network'&&id!=='world'&&T.route(id).id==='world'?0:null
  }
  const home=i=>i>=1&&i<=4?'#map/land-'+i:'#map';
  function cards(i){
    if(!i)return B.map(b=>{
      const keys=DATA.trails.districts[b.i-1]||[];
      const codes=[...b.ids.map(tag),...keys.flatMap(k=>DATA.trails.areas[k])];
      return {name:b.name,icon:b.i,desc:b.desc,tag:b.tag,codes,section:b.i,
        sub:keys.length?'主線 ＋ 3 個選修區':b.ids.length+' 章',
        link:keys.length?home(b.i):'#map/block-'+b.i}
    });
    const ids=['block-'+i,...DATA.trails.districts[i-1].map(k=>'zone-'+k)];
    return ids.map((id,j)=>{
      const r=T.catalog(id);
      return {...r,section:i,icon:j?groups.findIndex(g=>g.id===id.slice(5)):i,desc:r.about,field:j>0,
        sub:j?'選修 · '+r.codes.length+' 章':'主線 · '+r.codes.length+' 章',link:'#map/'+id}
    })
  }
  function last(){
    const memory=T.recalled().split('/'),c=memory.at(-1);
    return T.has(c)?c:tag(next()||1)
  }
  function page(i){
    const data=cards(i),c=last(),lit=data.findIndex(k=>k.codes.includes(c));
    const title=i?B[i].name:lang+' 學習地圖';
    const sub=i?B[i].desc:'從語言基礎出發，挑一個方向深入，再用專題串起來。';
    const path=i?'<a class="back-zone" href="#map">'+ic('back',16)+lang+' 全區</a>':'';
    const routeTarget=T.href(c),fresh=c===tag(1)&&!pg(1)&&!Classroom.solved(c);
    const resume='<a class="resume-journey" href="'+routeTarget+'">'+ic(fresh?'book':'pin',17)+
      '<span>'+(fresh?'直接上第一課':T.complete(c)?'複習上一課':'繼續學習')+' <em>'+esc(T.label(c))+'</em></span>'+ic('arrow',16)+'</a>';
    document.title=title+' · CodeTree';
    return '<div class="trail-shell region-shell">'+
      '<div class="trail-toolbar"><div class="trail-title"><div class="region-name">'+path+'<h1>'+esc(title)+'</h1></div><p>'+esc(sub)+'</p></div>'+
      '<div class="trail-tools"><button class="trail-find" data-trail="search" aria-label="搜尋全部課程">'+ic('search',18)+'<span>找課程</span></button>'+
      '<button data-trail="picker" class="region-route">'+ic('route',18)+'選路線</button>'+(!i?resume:'')+'</div></div>'+
      '<section class="land-sea '+(i?'inside':'')+'" aria-label="'+esc(title)+'。點區域進入下一層。"><canvas aria-hidden="true"></canvas>'+
      '<div class="region-hud"><span>'+ic(i?'fork':'park',16)+(i?'挑選學習區':'六大區域')+'</span>'+
      '<button data-motion class="toy round" aria-label="暫停地圖動畫"></button></div>'+
      data.map((d,j)=>{
        const complete=d.codes.filter(T.complete).length,litHere=j===lit;
        return '<a class="land-link land-'+d.section+(litHere?' suggested':'')+'" href="'+d.link+'" data-land="'+j+'" aria-label="進入'+esc(d.name)+'，'+d.sub+'，已完成 '+complete+' 章">'+
          '<div class="land-plaque"><div class="land-head"><strong>'+esc(d.name)+'</strong>'+ic('right',16)+'</div>'+
          '<span class="land-sub">'+(complete?complete+' / '+d.codes.length+' 完成':d.sub)+'</span>'+
          (complete?'<span class="land-meter"><i style="width:'+complete*100/d.codes.length+'%"></i></span>':'')+'</div></a>'
      }).join('')+'</section>'+
      '<div class="region-foot"><div>'+ic('compass',17)+'<span id="zone-summary">'+(i?'主線帶你做完一個作品，也可以直接選一個感興趣的領域。':'點大區看路線，再選章節。金色招牌是上次的位置或建議起點。')+'</span></div>'+
      '<div class="region-extra">'+(i?'<a href="#map/main-'+i+'">'+ic('flag',16)+'走完整主線</a>':rootNote(DATA.trailGuide,'路線指南'))+
      '<a href="#list">'+ic('list',16)+'主線清單</a><a class="region-classic" href="#tree/'+selected+'">'+ic('park',16)+'經典地圖</a></div></div>'+
      '<dialog id="trail-dialog" aria-labelledby="trail-pop-title"></dialog></div>'
  }
  function geometry(i,w,h){
    const narrow=w<735,small=w<460;
    const anchors=narrow?(i?[[.26,.235],[.74,.235],[.26,.71],[.74,.71]]:
      [[.257,.169],[.743,.169],[.257,.498],[.743,.498],[.257,.814],[.743,.814]]):
      i?[[.165,.485],[.463,.276],[.76,.456],[.462,.741]]:
        [[.132,.485],[.372,.267],[.628,.267],[.372,.716],[.628,.716],[.868,.485]];
    const scale=narrow?Math.min(w/(small?415:460),h/(i?490:720)):Math.min(w/(i?820:930),h/526,1.88);
    return {narrow,scale,points:anchors.map(([x,y])=>[Math.round(x*w),Math.round(y*h)])}
  }
  function mount(i,cleanup){
    const el=$('.land-sea'),links=[...el.querySelectorAll('.land-link')],data=cards(i);
    const A=ParkArt,art=data.map(d=>A.island(bluePark,d.icon,d.field)),scout=A.guide(bluePark);
    const summary=$('#zone-summary'),original=summary.textContent;
    links.forEach((a,j)=>{
      const read=()=>{summary.textContent=data[j].desc};
      const leave=()=>{summary.textContent=original};
      a.addEventListener('mouseenter',read);a.addEventListener('focus',read);
      a.addEventListener('mouseleave',leave);a.addEventListener('blur',leave);
      a.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
        e.preventDefault();
        const step=['ArrowLeft','ArrowUp'].includes(e.key)?-1:1;
        links[(j+step+links.length)%links.length].focus()
      })
    });
    return Park.attach(el,()=>{
      const canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
      let bg,stops,pixel,narrow;
      function resize(w,h){
        let {points,scale,narrow:portrait}=geometry(i,w,h);
        narrow=portrait;
        canvas.width=w;canvas.height=h;
        pixel=Math.max(1,Math.min(2,w/750));
        const bw=Math.ceil(w/pixel),bh=Math.ceil(h/pixel);
        stops=points.map(([x,y],j)=>{
          const a=links[j],s=scale*(!narrow&&i&&!j?1.26:1),base=y+Math.round(16*s);
          a.style.left=x+'px';a.style.top=(base+23*s)+'px';
          a.style.setProperty('--land-width',Math.max(124,Math.min(184*s,w*(narrow?.45:.234)))+'px');
          a.style.setProperty('--land-height',Math.round(132*s)+'px');
          return {x,y:base,s}
        });
        const centers=stops.map(p=>[p.x/pixel,p.y/pixel]);
        const paths=[];
        const connect=(a,b,bends=[])=>{
          const [x,y]=centers[a],[u,v]=centers[b];
          paths.push(A.rail([[x,y],...(bends.length?bends:[[(x+u)/2,(y+v)/2+Math.min(16,(u-x)*.08)]]),[u,v]]))
        };
        if(narrow){
          connect(0,1);connect(0,2);connect(1,3);connect(2,3);
          if(!i){connect(2,4);connect(3,5);connect(4,5)}
        }else if(i){
          connect(0,1);connect(0,3);connect(1,2);connect(3,2);
          connect(0,2,[[bw*.44,bh*.54]])
        }else{
          connect(0,1);connect(0,3);connect(1,2);connect(3,4);connect(2,5);connect(4,5)
        }
        bg=A.picture(bw,bh,bluePark?221:173,a=>{
          A.coast(a,bw,bh,-2,bluePark);A.shoreline(a,bw,bh,bluePark,narrow);
          A.sparkles(a,0,0,bw,bh,1560);
          for(const path of paths)A.pier(a,path,bluePark);
          a.motion(t=>{
            for(const [j,p] of paths.entries()){
              if(j%3===0)A.tram(a,p,(p.length*(t*.065+.16+j*.19))%p.length,t,false)
            }
            if(!narrow){
              A.boat(a,bw*(.46+.145*Math.sin(t*.3)),bh*(i?.9:.535)+Math.sin(t)*1.5,Math.cos(t*.3)<0,t);
              A.boat(a,bw*(.843+.042*Math.sin(t*.36)),bh*.875+Math.sin(t+1)*2,Math.cos(t*.36)<0,t,true)
            }
          })
        })
      }
      function draw(t){
        ctx.imageSmoothingEnabled=false;ctx.save();ctx.scale(pixel,pixel);bg.draw(ctx,t);ctx.restore();
        stops.forEach(({x,y,s},j)=>{
          const a=links[j],pic=art[j],lift=a.matches(':focus-visible,:hover')?Math.round(5*s):0;
          pic.draw(ctx,t+j*1.7,x-pic.x*s,y-pic.y*s-lift,s);
          if(a.classList.contains('suggested')){
            const size=Math.max(1,s*1.04);
            scout.draw(ctx,t,x-18*size,y-28*size-lift,size)
          }
        })
      }
      return {resize,draw,dispose:cleanup}
    })
  }
  return {mode,home,page,mount,cards,last}
})();
