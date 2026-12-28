function mapPage(code){
  const area=findRegion(code)||regions[travel.id],last=U[state.last];
  const start=last&&!done(last.id)?last.id:nextTarget()||keys.find(k=>!done(k))||keys[0];
  main.innerHTML=`<div class="arrivals">
    <a class="next-hop" href="${hrefFor(start)}">${ic('play',19)}<span>${state.last?'接著學':'開始第一課'}</span><b>${esc(topicOf(start).title)}</b>${ic('arrow',17)}</a>
    <div><a href="#diagnosis">${ic('compass',16)} 找起點</a><a href="#catalog">${ic('search',16)} 找課程</a>
    </div></div>`;
  main.append($('#ocean').content.cloneNode(true));
  main.insertAdjacentHTML('beforeend',`<div class="land-key">
    ${['離散數學','機率與資料','分析與計算','幾何與工程'].map((name,i)=>`<a href="#area/${regions[i*4].id}"><i style="background:var(--a${i})"></i>${name}</a>`).join('')}
    <small>選地標試玩。體驗路線只列主要大區，完整先修請看週計畫。</small></div>`);
  return mountOcean(regions.indexOf(area))
}
function areaPage(zone){
  const index=regions.indexOf(zone),project=zone.ids.at(-1),first=zone.ids.find(k=>!done(k))||zone.ids[0];
  const needed=[...new Set(zone.ids.flatMap(k=>U[k].prior).filter(k=>U[k].area!==zone.id))];
  const related=coursesFor(zone);
  return `<div class="trailhead"><a href="#map/${zone.id}">${ic('back',16)}回地圖</a>${note(zone.uri)}
      <label class="select-sr">切換大區 <select id="area-list">${regions.map(z=>`<option value="${z.id}" ${z===zone?'selected':''}>${z.id} · ${z.name}</option>`).join('')}</select></label></div>
    <div class="land-cover" style="--tint:var(--a${Math.floor(index/4)})">
      ${island(index)}<div><div class="eyebrow">${zone.family} ／ ${zone.id} · 已完成 ${zone.ids.filter(done).length} / 13</div>
        <h1>${zone.name}</h1><p>${zone.mission}</p></div>
      <div class="actions"><a class="button primary" href="${mathLink(first)}">${zone.ids.every(done)?'重新複習':'接著學'} ${first} ${ic('arrow',16)}</a>
      <a class="button light" href="#plan/area-${zone.id}">${ic('calendar',16)}全區週計畫</a></div></div>
    <div class="bridge-list"><b>跨區基礎</b>${needed.map(k=>`<a href="${mathLink(k)}">${done(k)?'✓ ':''}${U[k].title}</a>`).join('')||'<span>可直接從本區開始。</span>'}
      <a href="#guide/${zone.id}">符號速查 ${ic('books',15)}</a>
      <a href="#projects/${zone.id}">比較本區專題 ${ic('flag',15)}</a>
      <a href="#diagnosis/${zone.id}">測測本區起點 ${ic('arrow',15)}</a></div>
    <div class="forks">${zone.topics.map((topic,j)=>`<section class="sheet"><div class="topic-name"><span>${(j+1).toString().padStart(2,'0')}</span><h2>${topic}</h2></div>
      ${zone.ids.slice(j*4,j*4+4).map(k=>row(k,U[k].params.map(p=>p.var).join(', ')+' → '+U[k].result)).join('')}</section>`).join('')}</div>
    <div class="capstone"><span>${ic('flag',20)} 大區挑戰</span>${row(project,U[project].lead)}</div>
    <div class="cols"><section class="sheet"><h2>接到程式島</h2><p>同樣的觀念在這些課怎麼用？</p>
      ${related.map(k=>row(k)).join('')}</section><section class="sheet"><h2>延伸教材</h2>
      ${sources(zone.id)}<a href="#catalog/${zone.id}" class="link">搜尋本區內容 ${ic('search',16)}</a></section></div>`
}
function coursesFor(zone){
  const focus=MATH.pairs[zone.id]||[];
  return [...new Set([...focus,...courseKeys.filter(k=>C[k].math.some(m=>zone.ids.includes(m))).slice(0,3)])].slice(0,4)
}
function sources(id){
  return (MATH.sources[id]||[]).map(([name,href,why])=>`<a class="ref" target="_blank" rel="noopener noreferrer" href="${esc(href)}">
    <strong>${esc(name)} ${ic('out',16)}</strong><small>${esc(why)}</small></a>`).join('')
}
function catalogPage(code){
  return hero('課程索引','用主題、應用、公式或編號找課。每個方向含三堂分級課和一個專題。','16 大區　/　48 方向',`<div class="actions"><a class="button light" href="#guide${findRegion(code)?'/'+code:''}">${ic('books',17)} 方向速查</a><a class="button light" href="#symbols">符號字典</a><a class="button light" href="#projects${findRegion(code)?'/'+code:''}">${ic('flag',17)} 依作品選課</a></div>`)+
  `<div class="filters">
    <label>搜尋<input type="search" id="query" placeholder="例如 反證、矩陣、M01A"></label>
    <label>大區<select id="zone"><option value="">全部大區</option>${regions.map(r=>`<option value="${r.id}" ${r.id===code?'selected':''}>${r.name}</option>`).join('')}</select></label>
    <label>難度<select id="grade"><option value="">全部階段</option>${Object.entries(levels).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}<option value="projects">所有專題</option></select></label>
    <label>進度<select id="stage"><option value="">全部狀態</option><option value="stars">收藏</option><option value="pending">未完成</option><option value="ready">先修已滿足</option><option value="done">已完成</option></select></label>
    <button class="button light" id="reset">清除篩選</button>
  </div><div id="hitcount" role="status"></div><div id="results"></div>`
}
function bindCatalog(){
  const index=notationIndex();
  const tokens=new Map(keys.map(k=>[k,[...new Set(U[k].steps.flatMap(s=>s.terms))].map(i=>index[i].match)]));
  const update=()=>{
    const needle=spelling($('#query').value),query=$('#query').value.toLowerCase().trim(),zone=$('#zone').value,grade=$('#grade').value,stage=$('#stage').value;
    let n=0;
    $('#results').innerHTML=regions.map(r=>{
      if(zone&&r.id!==zone)return '';
      const hits=r.ids.filter(id=>{
        const u=U[id];
        if(grade&&grade!==u.level&&!(grade==='projects'&&u.milestones.length))return false;
        if(stage==='stars'&&!state.stars.includes(id)||stage==='pending'&&done(id)||stage==='done'&&!done(id)||
          stage==='ready'&&(done(id)||!u.prior.every(done)))return false;
        return !query||tokens.get(id).some(s=>s.includes(needle))||[id,r.name,u.topic,u.title,u.teach,u.lead,u.assume,u.task,u.example,u.steps.map(s=>[s.title,...s.lines,...s.notes,s.why,s.look].join(' ')).join(' '),...u.milestones,...(u.scenarios||[]).map(s=>s.title)].join(' ').toLowerCase().includes(query)
      });
      n+=hits.length;
      return hits.length?`<section class="sheet"><h2><a href="#area/${r.id}">${island(+r.id-1)} ${r.name} ${ic('arrow',17)}</a></h2>${hits.map(k=>row(k)).join('')}</section>`:''
    }).join('');
    $('#hitcount').textContent=n?`符合 ${n} 個單元`:'找不到課程。試試縮短搜尋字，或清除篩選。'
  };
  $('.filters').oninput=update;
  $('#reset').onclick=()=>{all('.filters input,.filters select').forEach(e=>e.value='');update()};
  update()
}
// A project-first view. Prerequisite time reflects current progress, not the cost of an entire region.
function showProjects(code){
  const projects=keys.filter(k=>U[k].milestones.length).map(k=>{
    const u=U[k],zone=findRegion(u.area);
    const prep=itinerary([k]).filter(id=>id!==k&&!done(id));
    const applications=coursesFor(zone);
    const search=[u.title,u.lead,k,u.topic,zone.name,zone.family,...u.milestones,...u.scenarios.map(t=>t.title),
      ...applications.flatMap(c=>[c,C[c].title])].join(' ').toLowerCase();
    const delivered=[1,2,4].filter(bit=>state.projects[k]&bit).length;
    const started=!!(state.badges[k]||delivered||state.memo[k]);
    return {k,u,zone,prep,applications,search,delivered,started}
  });
  main.innerHTML=hero('實作專題','先挑想做的作品，從缺少的先修開始。每題都能切換 Python 和 C++，同一題只需先完成一種語言。','48 個方向專題　／　16 個大區整合',
    `<a class="button light" href="#plan">${ic('calendar',17)}跨島計畫</a>`)+
  `<div class="filters">
    <label>搜尋作品與應用<input type="search" id="pj-search" placeholder="例如 彈簧、排程、主成分、MR16"></label>
    <label>大區<select id="pj-zone"><option value="">全部大區</option>${regions.map(z=>`<option value="${z.id}" ${code===z.id?'selected':''}>${z.id} · ${z.name}</option>`).join('')}</select></label>
    <label>類型<select id="pj-kind"><option value="">所有專題</option><option value="D">方向專題</option><option value="R">整合專題</option></select></label>
    <label>進度<select id="pj-state"><option value="">全部狀態</option><option value="started">進行中</option><option value="ready">先修已完成</option><option value="stars">已收藏</option><option value="sent">交付已勾齊</option><option value="finished">已完成</option></select></label>
    <button id="pj-reset" class="button light">清除篩選</button>
  </div>
  <div class="project-count"><b id="pj-total" role="status"></b><span>先修已扣除完成的課，作品深化另計。測資只檢查核心計算。</span></div>
  <div id="projects"></div>`;
  function card({k,u,zone,prep,applications,delivered,started}){
    const minutes=prep.reduce((s,id)=>s+U[id].minutes,0),regional=u.level==='R';
    return `<article class="project-card sheet" data-project="${k}" style="--tint:var(--a${Math.floor((+zone.id-1)/4)})">
      <header><div><a href="#area/${zone.id}">${esc(zone.name)} ${ic('right',14)}</a>
        <div class="pj-meta"><span class="rank lv${u.level}">${levels[u.level]}</span> ${k} · ${u.minutes} 分</div></div>
        ${island(+zone.id-1)}</header>
      <h2><a href="${mathLink(k)}">${esc(u.title.replace(/^(整合|專題)・/,''))}</a></h2>
      <p>${prose(u.lead)}</p>
      <div class="pj-output"><b>${regional?'整合目標':'完成作品'}</b>${prose(u.milestones[0])}</div>
      <details><summary>${prep.length?'待修 '+prep.length+' 堂 · '+displayTime(minutes):'已具備建議先修'}　/　延伸應用</summary>
        ${prep.length?`<div>${prep.map(id=>`<a href="${mathLink(id)}">${id} · ${esc(U[id].title)}</a>`).join('')}</div>`:''}
        <b>接到程式島</b>${applications.map(id=>`<a href="${courseLink(id)}">${label(id)}　${id} · ${esc(C[id].title)}</a>`).join('')}
      </details>
      <div class="pj-info"><span>${u.scenarios.length+4} 組測資</span><a href="${mathLink(k,'project')}">交付 ${delivered}/3 ${ic('right',14)}</a>
      ${done(k)?'<b>✓ 已完成</b>':started?'<b>進行中</b>':''}</div>
      <div class="actions"><a class="button primary" href="${mathLink(k)}">${started?'繼續專題':'進入專題'} ${ic('arrow',15)}</a>
        <a class="button light" href="#plan/${k}">${ic('calendar',16)}排週計畫</a></div></article>`
  }
  function update(){
    const query=$('#pj-search').value.toLowerCase().trim(),area=$('#pj-zone').value,kind=$('#pj-kind').value,stage=$('#pj-state').value;
    const hits=projects.filter(({k,u,prep,search,delivered,started})=>{
      if(area&&area!==u.area||kind&&kind!==u.level||query&&!search.includes(query))return false;
      if(stage==='ready')return !prep.length&&!done(k);
      if(stage==='started')return started&&!done(k);
      if(stage==='sent')return delivered===3;
      if(stage==='finished')return done(k);
      return stage!=='stars'||state.stars.includes(k)
    });
    $('#pj-total').textContent=hits.length?'符合 '+hits.length+' 個專題':'沒有符合的專題，試試清除篩選。';
    $('#projects').innerHTML=hits.map(card).join('');
    history.replaceState(null,'','#projects'+(area?'/'+area:''))
  }
  $('.filters').oninput=update;
  $('#pj-reset').onclick=()=>{all('.filters input,.filters select').forEach(el=>el.value='');update()};
  update()
}
function guideBody(g){
  return `<div class="math-line">${equation(g.tex)}</div><p>${prose(g.meaning)}</p>
    <p><b>使用時留意　</b>${prose(g.scope)}</p>
    <div class="explain"><strong>試著解釋</strong>${prose(g.question)}
      <details><summary>看解法</summary><p>${prose(g.solution)}</p></details></div>`
}
function showGuides(zone,topic){
  const index=Object.values(MATH.guides).sort((a,b)=>+a.key-+b.key),focus=own(MATH.guides,topic)&&MATH.guides[topic].area===zone;
  main.innerHTML=hero('符號與解題速查','從一個符號讀懂使用條件。先寫下自己的推理，再展開解法，或從下方回到相關實驗。','數學島 ／ 48 個方向',
    `<div class="actions"><a class="button light" href="#symbols">符號字典</a><a class="button light" href="#catalog${findRegion(zone)?'/'+zone:''}">${ic('books',17)}回到課程索引</a></div>`)+
    `<div class="filters">
      <label>找符號或觀念<input type="search" id="guide-search" placeholder="例如 ∀、共變異數、向量、誤差"></label>
      <label>大區<select id="guide-zone"><option value="">全部大區</option>${regions.map(z=>`<option value="${z.id}" ${zone===z.id?'selected':''}>${z.id} · ${z.name}</option>`).join('')}</select></label>
      <button id="guide-reset" class="button light">清除篩選</button>
    </div><div class="project-count"><b id="guide-count" role="status"></b></div><div id="guide-list"></div>`;
  function update(jump){
    const area=$('#guide-zone').value;
    const q=$('#guide-search').value.trim().toLowerCase(),show=index.filter(g=>
      (!area||area===g.area)&&(!q||[findRegion(g.area).name,...Object.values(g)].join(' ').toLowerCase().includes(q)));
    $('#guide-count').textContent=show.length?'符合 '+show.length+' 個方向':'查無資料，請試著換一個詞或清除篩選。';
    $('#guide-list').innerHTML=show.map(g=>`<article class="sheet guide-snippet" data-guide="${g.key}">
      <a class="eyebrow" href="#area/${g.area}">${g.area} · ${findRegion(g.area).name} ${ic('right',14)}</a>
      <h2><a href="#guide/${g.area}/${g.key}">${esc(g.topic)}</a></h2>
      ${guideBody(g)}
      <div class="bridge-list">${['A','B','C','D'].map(level=>{
        const k='M'+g.key+level;
        return `<a href="${mathLink(k,'lab')}" title="${esc(U[k].title)}">${levels[level]} ${k} ${ic('arrow',14)}</a>`
      }).join('')}</div></article>`).join('');
    if(jump&&focus){
      const el=$('[data-guide="'+topic+'"]');
      el.classList.add('selected');requestAnimationFrame(()=>el.scrollIntoView({block:'start'}))
    }else history.replaceState(null,'','#guide'+(area?'/'+area:''))
  }
  $('.filters').oninput=()=>update(false);
  $('#guide-reset').onclick=()=>{$('#guide-zone').value='';$('#guide-search').value='';update(false)};
  update(true)
}
