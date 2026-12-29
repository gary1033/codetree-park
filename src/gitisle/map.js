// Canvas terrain sits behind real HTML links, so the full route works with a keyboard.
function stations(el){
  const art=ParkArt,canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const stops=all('.station');
  const isles=areas.map((z,i)=>art.island(i===5||i===6,i%6,false,
    (a,x,y,pal,blue)=>art.ride(z.ride,a,x,y,pal,blue)));
  let world;
  function resize(width,height){
    const slim=matchMedia('(max-width:660px)').matches,cols=slim?2:4;
    const w=canvas.width=slim?480:960,h=canvas.height=Math.round(height*w/width);
    const rows=8/cols,cw=w/cols,ch=(h-30)/rows;
    const scale=Math.min(cw/216,ch/262);
    ctx.imageSmoothingEnabled=false;
    const points=areas.map((z,i)=>{
      const row=Math.floor(i/cols),col=row%2?cols-1-i%cols:i%cols;
      const x=cw*(col+.5),y=24+ch*(row+.56+(col%2?.04:-.04));
      Object.assign(stops[i].style,{left:x/w*100+'%',top:(y+50*scale)/h*100+'%'});
      stops[i].style.setProperty('--sprite',177*scale/w*width+'px');
      stops[i].style.setProperty('--art-height',190*scale/w*width+'px');
      return [x,y]
    });
    world=art.picture(w,h,2191,a=>{
      art.coast(a,w,h,-2,false);art.shoreline(a,w,h,false,slim);
      art.sparkles(a,0,0,w,h,1700);
      const path=[];
      points.forEach(([x,y],i)=>{
        path.push([x,y]);
        if(i+1<points.length&&(i+1)%cols===0)path.push([x+(x<w/2?-1:1)*cw*.31,y+ch*.53])
      });
      const railway=art.rail(path);
      art.pier(a,railway,false);
      a.motion(t=>{
        const u=(t*.038+.09)%1;
        art.tram(a,railway,railway.length*(1-Math.cos(2*Math.PI*u))*.5,t,u>.5);
        art.boat(a,w*(.39+Math.sin(t*.13)*.12),24+ch*(slim?2:1)+Math.sin(t*1.6)*2,Math.cos(t*.13)<0,t)
      });
      a.motion(t=>{
        points.forEach(([x,y],i)=>{
          const pic=isles[i];
          a.place(pic,x-pic.x*scale,y-pic.y*scale,scale,t)
        })
      })
    })
  }
  return {resize,draw(t){world?.draw(ctx,t)}}
}

function courseRow(id){
  const u=units[id],v=unitState(id);
  const suffix=v.done?'已完成':v.step===u.steps.length?'待作答':v.step?'第 '+(v.step+1)+' 步':u.minutes+' 分';
  return `<a class="course-row ${u.project?'challenge':''} ${v.done?'complete':''}" href="#learn/${id}">
    <span class="unit-no">${v.done?ic('check',15):u.project?ic('flag',16):id}</span>
    <span>${u.project?'<small>實作挑戰 · '+id+'</small>':''}${esc(u.title)}</span>
    <small>${suffix}</small>${ic('right',15)}</a>`
}
function areaSheet(z){
  const n=z.ids.filter(done).length,id=z.ids.includes(recommended())?recommended():z.ids.find(k=>!done(k))||z.ids[0];
  return `<div class="eyeline">第 ${z.id} 區　／　${z.name}<span>${n} / 5 完成</span></div>
    <h2>${z.topic}</h2><p>${z.goal}</p>
    <div class="course-list">${z.ids.map(courseRow).join('')}</div>
    <a class="button primary start-unit" href="#learn/${id}">${n===5?'重新複習':unitState(id).step?'繼續練習':'開始學習'}　${id} ${ic('arrow')}</a>
    <div class="sheet-links"><a href="math.html#plan/git-${z.id}">${ic('calendar',16)}排入週計畫</a>
      <a href="#catalog/${z.id}">查看課表 ${ic('right',15)}</a></div>`
}
function mapPage(area,scrollToPanel){
  const next=recommended(),z=region(area)||region(units[next].area);
  const n=ids.filter(done).length;
  if(!$('.git-map')){
    main.innerHTML=`<div class="map-intro">
      <div><h1>Git 時光島</h1><p>從第一次提交到團隊發版，直接在瀏覽器練習版本控制。</p></div>
      <a class="island-total" href="#progress"><span>全島進度 <b>${n} / 40</b></span>
        <progress aria-label="Git 全島完成單元" max="40" value="${n}"></progress></a>
    </div>
    <div class="map-layout">
      <section class="git-map" aria-label="Git 時光島，選擇大區">
        <canvas aria-hidden="true"></canvas>
        <div class="map-toolbar"><span>${ic('compass',17)} 8 大區 · 32 堂課 · 8 挑戰</span><button class="toy round" data-motion aria-label="暫停地圖動畫"></button></div>
        ${areas.map(a=>`<a class="station" data-area="${a.id}" href="#area/${a.id}" aria-label="第 ${a.id} 區 ${a.name}，${a.topic}">
          <span class="station-art"></span><b>${a.ids.every(done)?ic('check',14):a.id}</b>${a.name}</a>`).join('')}
      </section>
      <section class="paper area-sheet" aria-label="本區課程" tabindex="-1"></section>
    </div>
    <div class="route-help"><span>${ic('info',16)} 選地標看課程。每課都有獨立的練習庫，可以自由跳選。</span>
      <a href="#learn/${next}">${n===40?'複習第一課':progress.last?'接著學':'從這裡開始'}　${next} · ${units[next].title} ${ic('arrow',16)}</a></div>`;
    Park.attach($('.git-map'),stations)
  }
  for(const el of all('.station')){
    if(el.dataset.area===z.id)el.setAttribute('aria-current','location');
    else el.removeAttribute('aria-current')
  }
  const sheet=$('.area-sheet');
  sheet.innerHTML=areaSheet(z);
  if(scrollToPanel&&innerWidth<=970){
    sheet.focus({preventScroll:true});sheet.scrollIntoView({block:'start'})
  }
}
