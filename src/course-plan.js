// Resolve the actual skills of the selected unit. A region includes its full
// syllabus; targeting its project alone includes only the necessary lessons.
const CoursePlan=(()=>{
  const U=DATA.coursebook,lands=Trails.lands;
  const ids=Object.keys(U).sort((a,b)=>lands.indexOf(Trails.getLand(U[a].area))-lands.indexOf(Trails.getLand(U[b].area))||U[a].order-U[b].order);
  const hours=[3,5,6,10],pace=()=>state.courseHours||10;
  const validGoal=k=>typeof k==='string'&&(k==='all'||Object.hasOwn(U,k)||!!Trails.getLand(k));
  const valid=s=>(s?.courseHours===undefined||hours.includes(s.courseHours))&&(s?.courseGoal===undefined||validGoal(s.courseGoal));
  const done=k=>state.courses[k]===3;
  const title=k=>k==='all'?'全 18 區':U[k]?U[k].topic+' · '+k:Trails.getLand(k).name+'全區';
  const href=k=>'#path/'+k;
  function route(k){
    if(k==='all')return ids.slice();
    const wanted=new Set();
    function visit(id){
      if(wanted.has(id))return;
      wanted.add(id);
      U[id].prior.forEach(visit)
    }
    if(Object.hasOwn(U,k))visit(k);
    else for(const id of ids)if(U[id].area===k)visit(id);
    return ids.filter(id=>wanted.has(id))
  }
  function current(){
    return state.courseGoal?route(state.courseGoal):[]
  }
  const duration=list=>list.reduce((n,k)=>n+U[k].minutes,0);
  const time=mins=>(mins>=60?Math.floor(mins/60)+' 小時':'')+(mins%60?' '+mins%60+' 分':'')||'0 分';
  function schedule(list){
    const weeks=[];
    let used=0;
    for(const id of list){
      const n=U[id].minutes;
      if(!weeks.length||used+n>pace()*60){weeks.push([]);used=0}
      weeks.at(-1).push(id);used+=n
    }
    return weeks
  }
  function lessonRow(id,area){
    const unit=U[id],r=Trails.getLand(unit.area);
    const active=done(id)?'完成':state.courses[id]?'進行中':'';
    return `<a class="unit-scheduled" data-scheduled="${id}" href="#learn/${id}">
      <span class="unit-stamp lv-${unit.level}">${done(id)?ic('check',14):''}${DATA.courseLevels[unit.level]}</span>
      <div><small>${id} · ${esc(r.name)}${area&&area!==r.key?' · 跨區先修':''}${active?' · '+active:''}</small>
      <strong>${esc(unit.title)}</strong></div><small>${unit.minutes} 分</small>${ic('right',16)}</a>`
  }
  function agenda(goal,unfinished=true){
    const full=route(goal),list=unfinished?full.filter(id=>!done(id)):full;
    const area=U[goal]?.area||Trails.getLand(goal)?.key;
    const weeks=schedule(list);
    const count=full.filter(done).length;
    return `<div class="unit-count"><strong role="status">已完成 ${count} / ${full.length}　·　${unfinished?'剩餘':'全部'} ${time(duration(list))}　·　預排 ${weeks.length} 週</strong></div>
      ${!list.length?'<p class="unit-empty">這條路線已完成。取消「只排未完成」即可回顧完整順序。</p>':''}
      ${weeks.map((week,i)=>`<details class="unit-week" ${i?'':'open'}><summary>
        <b>第 ${i+1} 週</b><span>${esc(U[week[0]].topic)}${U[week[0]].topic!==U[week.at(-1)].topic?' → '+esc(U[week.at(-1)].topic):''}</span>
        <small>${week.length} 堂 · ${time(duration(week))}</small></summary>
        ${week.map(id=>lessonRow(id,area)).join('')}</details>`).join('')}`
  }
  function page(goal){
    const land=Trails.getLand(U[goal]?.area||goal),name=title(goal);
    const list=route(goal),first=list.find(k=>!done(k))||list[0];
    const project=land&&(bluePark?'CR':'PR')+two(land.index+1);
    const isUnit=Object.hasOwn(U,goal);
    const desc=isUnit?U[goal].title+'。先學必要的前置課，最後完成這個目標。':land?
      '本區涵蓋 '+list.filter(k=>U[k].area===goal).length+' 個單元，另帶入 '+list.filter(k=>U[k].area!==goal).length+' 堂跨區先修。已排過的課只會出現一次。':
      '按先備順序走完 252 堂分級課'+(bluePark?'、84 個方向專題':'')+'和 18 個整合專題。也可以只選一個大區，或以專題為終點。';
    document.title=name+' · '+DATA.lang+' 學習計畫 · CodeTree';
    return `<section class="unit-book" data-plan="${goal}">
      <nav class="unit-breadcrumb"><a href="#courses">${ic('back',16)}分級課表</a>
        ${land?`<a href="#courses/${land.key}">${esc(land.name)}課表</a>`:''}
        ${rootNote(DATA.courseIndex,'課程筆記')}</nav>
      <header class="unit-hero"><canvas aria-hidden="true" width="198" height="162" data-islet="${land?.index||0}"></canvas>
        <div><div class="unit-kicker">${DATA.lang.toUpperCase()}　/　學習計畫</div><h1 class="zh">${esc(name)}</h1>
        <p>${esc(desc)}</p></div>
        <a class="unit-resume" href="#learn/${first}"><span>${list.every(done)?'從頭複習':'從這裡繼續'} · ${first}</span><strong>${esc(U[first].title)} ${ic('arrow',17)}</strong></a>
      </header>
      <div class="unit-plan-tools">
        <label>每週安排 <select id="plan-hours" aria-label="分級課每週練習時間">${hours.map(h=>`<option value="${h}" ${h===pace()?'selected':''}>${h} 小時</option>`).join('')}</select></label>
        <label><input type="checkbox" id="plan-pending" checked>只排未完成</label>
        <button class="button primary" data-pin-goal></button>
        <button class="button light" data-plan-export>${ic('download',17)}下載週計畫</button>
      </div>
      <p class="unit-plan-help">入門 30 分、實作 45 分、進階 75 分、${bluePark?'方向專題 90 分、':''}整合專題 150 分。這是讀課與改寫的建議時段，延伸作品和額外除錯另計。這裡的每週安排只用於 ${DATA.lang} 分級課，不會改動原主線設定。</p>
      <div class="unit-plan-nav">${land&&goal!==land.key?`<a href="#path/${land.key}">排本區全部課程</a>`:''}
        ${land&&goal!==project?`<a href="#path/${project}">只排「${esc(bluePark?U[project].title:U[project].topic)}」和先修課</a>`:''}
        <a href="math.html#plan/${isUnit?goal:DATA.track+'-'+(land?.key||'all')}">${ic('calendar',16)}加入跨島計畫</a>
        <a href="#courses">換個方向</a></div>
      <div id="unit-agenda"></div>
    </section>`
  }
  function mount(el){
    const goal=el.dataset.plan,pending=$('#plan-pending'),pin=$('[data-pin-goal]');
    function draw(){
      const marked=state.courseGoal===goal;
      pin.setAttribute('aria-pressed',String(marked));
      pin.textContent=marked?'取消目前目標':'設為我的目標';
      $('#unit-agenda').innerHTML=agenda(goal,pending.checked)
    }
    $('#plan-hours').onchange=e=>{state.courseHours=Number(e.target.value);save();draw()};
    pending.onchange=draw;
    pin.onclick=()=>{
      if(state.courseGoal===goal)delete state.courseGoal;
      else state.courseGoal=goal;
      save();draw();
      say(state.courseGoal?'已設定目標，課表會接著安排這條路線':'已取消目標，完成紀錄不變')
    };
    $('[data-plan-export]').onclick=()=>{
      const chosen=route(goal).filter(id=>!pending.checked||!done(id));
      const out=['# '+DATA.lang+' 學習計畫 · '+title(goal),'','[在網頁開啟這條路線]('+DATA.online+href(goal)+')','',
        '每週安排 '+pace()+' 小時，'+(pending.checked?'只排未完成的單元':'包含已完成的單元')+'。預估時段不含額外除錯與延伸作品。',''];
      if(!chosen.length)out.push('全部完成。');
      schedule(chosen).forEach((week,i)=>{
        out.push('## 第 '+(i+1)+' 週 · '+time(duration(week)),'');
        for(const id of week){
          const u=U[id];
          out.push('- ['+(done(id)?'x':' ')+'] ['+id+' '+u.title+']('+DATA.online+'#learn/'+id+') · '+u.minutes+' 分')
        }
        out.push('')
      });
      download(out.join('\n'),DATA.lang+'-'+goal+'-plan.md','text/markdown;charset=utf-8')
    };
    draw()
  }
  return {page,mount,route,validGoal,current,valid,href,pace,title}
})();
