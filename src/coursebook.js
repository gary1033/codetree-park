// The coursebook has its own progress. A station's case, quiz and schedule
// continue to use their original identifiers and independent completion rules.
const Courses=(()=>{
  const Plan=CoursePlan,T=Trails,U=DATA.coursebook,ids=Object.keys(U),levels=DATA.courseLevels;
  const lang=DATA.lang,ext=bluePark?'.cpp':'.py';
  const {inline,tokens}=Classroom;
  const packName='CodeTree-'+DATA.track+'-coursebook.zip';
  function fullDownload(label,style=''){
    const body=ic('download',style?17:16)+label;
    return DATA.coursePack
      ? `<button class="${style}" data-get-coursebook>${body}</button>`
      : `<a class="${style}" data-get-coursebook href="practice/${packName}" download="${packName}">${body}</a>`
  }
  const has=id=>typeof id==='string'&&Object.hasOwn(U,id);
  const stages=c=>[...(bluePark?'ABCD':'ABC')].map(s=>c+s).filter(has);
  const project=d=>(bluePark?'CR':'PR')+two(d.index+1);
  const region=id=>U[id].parent?T.homeOf(U[id].parent):T.lands[Number(id.slice(2))-1];
  const units=d=>[...d.codes.flatMap(stages),project(d)].filter(has);
  const finished=id=>state.courses[id]===3;
  const status=id=>['未開始','已答對觀念題','已通過改寫','已完成'][state.courses[id]||0];
  const totals=list=>list.filter(finished).length+' / '+list.length;
  const link=id=>'#learn/'+id;
  const catalog=d=>'#courses'+(d?'/'+d.key:'');
  const map=(d,c)=>'#map/'+d.id+(c?'/'+c:'');
  const icon=d=>`<canvas aria-hidden="true" width="198" height="162" data-islet="${d.index}"></canvas>`;
  const stamp=id=>`<span class="unit-stamp lv-${U[id].level}">${finished(id)?ic('check',14):''}${levels[U[id].level]}</span>`;
  const search=(id,q)=>{
    const u=U[id],c=u.parent,d=region(id),lab=DATA.workshops?.[u.workshop];
    const guide=DATA.stepLab.guides[id];
    const searchable=normalized([id,guide.ask,guide.why,guide.experiment,u.topic,u.title,u.term.name,u.term.text,u.lead,u.task,u.extension,...u.sections.flat(),...u.milestones,...(u.scenarios||[]).map(t=>t.title),u.worked.question,u.code,d.name,c&&T.label(c),c&&T.title(c),lab?.title,lab?.tools].join(' '));
    return normalized(q).split(/\s+/).every(k=>searchable.includes(k))
  };
  const projectKind=u=>bluePark&&u.milestones.length>0;
  const builds=id=>state.builds?.[id]||0;
  const checks=id=>[1,2,4].filter(bit=>builds(id)&bit).length;
  const portfolio=()=>ids.filter(id=>projectKind(U[id]));
  function valid(s){
    const builds=s?.builds;
    if(builds!==undefined&&(!bluePark||!builds||typeof builds!=='object'||Array.isArray(builds)||
      !Object.entries(builds).every(([id,mask])=>has(id)&&projectKind(U[id])&&Number.isInteger(mask)&&mask>=1&&mask<=7)))return false;
    const x=s?.courses;
    return Plan.valid(s)&&(!s||s.courseLast===undefined||has(s.courseLast))&&
      (x===undefined||x!==null&&typeof x==='object'&&!Array.isArray(x)&&
       Object.entries(x).every(([id,n])=>has(id)&&[1,2,3].includes(n)))
  }
  function merge(s){
    for(const [id,n] of Object.entries(s.courses||{}))state.courses[id]=(state.courses[id]||0)|n;
    if(bluePark&&s.builds){
      state.builds??={};
      for(const [id,mask] of Object.entries(s.builds))state.builds[id]=builds(id)|mask
    }
    if(!state.courseLast&&s.courseLast)state.courseLast=s.courseLast
    if(!state.courseGoal&&s.courseGoal)state.courseGoal=s.courseGoal;
    if(!state.courseHours&&s.courseHours)state.courseHours=s.courseHours
  }
  function md(){
    const out=['## '+lang+' 分級課程','',totals(ids)+' 完成。觀念題和改寫各計一項。',''];
    if(!state.courseLast&&!state.courseGoal&&!Object.keys(state.courses).length&&!state.builds)return out;
    if(state.courseGoal)out.push('[我的目標 · '+Plan.title(state.courseGoal)+']('+DATA.online+Plan.href(state.courseGoal)+')　·　每週 '+Plan.pace()+' 小時','');
    for(const d of T.lands){
      const list=itinerary(d);
      out.push('### '+d.name+'　'+totals(list),'');
      for(const id of list){
        const u=U[id];
        out.push('- ['+(finished(id)?'x':' ')+'] [['+u.noteLabel+'|'+id+' '+u.title+']]　'+status(id));
        if(builds(id))u.milestones.forEach((m,j)=>out.push('  - ['+(builds(id)&(1<<j)?'x':' ')+'] '+m))
      }
      out.push('')
    }
    return out
  }
  function totalsForBuilds(){return portfolio().filter(k=>checks(k)===3).length+' / '+portfolio().length}
  function stats(){
    return `<div class="x-summary"><div>${ic('books',22)}<div><strong>${lang} 分級課程</strong>
      <small>${bluePark?'專題驗收 '+totalsForBuilds()+'　':''}分級課 ${totals(ids.filter(k=>U[k].level<3))}${bluePark?'　方向專題 '+totals(ids.filter(k=>U[k].level===3)):''}　整合專題 ${totals(ids.filter(k=>!U[k].parent))} · 觀念題答對並通過三組改寫測試即完成</small></div></div>
      <a class="button light" href="#courses">查看課表 ${ic('right',16)}</a></div>`
  }
  const overviewCount=d=>d.codes.length*3+' 堂 ＋ '+(bluePark?d.codes.length+1:1)+' 專題';
  const districtLink=d=>`<a class="unit-enter" href="${catalog(d)}">${ic('books',16)}本區課表 <span>${overviewCount(d)}</span></a>`;
  function mapLink(){
    const {id,list}=nextLesson();
    const title=list.every(finished)?'重溫課程':state.courseLast||state.courseGoal?'繼續上課':'開始上課';
    return `<a class="unit-enter" href="#courses">${ic('books',17)}分級課表</a>
      <a class="unit-continue" href="${link(id)}" aria-label="${title}，${id} ${esc(U[id].title)}">${title}<span>${id}</span>${ic('arrow',16)}</a>`
  }
  const tally=d=>{const list=units(d);return [list.filter(finished).length,list.length]};
  const subtitle=d=>units(d).some(finished)?'分級進度 '+totals(units(d)):overviewCount(d);
  function rungs(c,wide=false,active=''){
    const d=T.homeOf(c),list=stages(c),next=list.find(id=>!finished(id));
    return `<nav class="unit-rungs ${wide?'unit-horizontal':''}" aria-label="同一主題的分級課">
      <a class="unit-rungs-top" href="${catalog(d)}">${ic('books',16)}<b>${esc(d.name)}課表</b>${ic('right',15)}${wide?'':`<small>本站 ${totals(list)}</small>`}</a>
      ${list.map(id=>`<a href="${link(id)}" ${!wide&&id===next?'class="unit-suggested"':''} ${id===active?'aria-current="page"':''}
        aria-label="${id} ${levels[U[id].level]} ${esc(U[id].title)}，${status(id)}">${stamp(id)}<span>${esc(U[id].title)}</span></a>`).join('')}</nav>`
  }
  function find(q){
    if(!q)return `<a class="unit-match" href="#courses">${ic('books',17)}查看全部分級課和專題 ${ic('arrow',16)}</a>`;
    const matches=ids.filter(id=>search(id,q)).sort((a,b)=>Number((b+U[b].title).toLowerCase().includes(q))-Number((a+U[a].title).toLowerCase().includes(q)));
    return matches.slice(0,10).map(id=>`<a class="unit-match" href="${link(id)}">${stamp(id)}<span>${id} · ${esc(U[id].title)}</span>${ic('right',15)}</a>`).join('')+
      (matches.length>10?`<a class="unit-match" href="#courses/search/${encodeURIComponent(q)}">查看全部 ${matches.length} 筆分級結果 ${ic('arrow',16)}</a>`:'')
  }
  function itinerary(d){
    return units(d).sort((a,b)=>U[a].order-U[b].order)
  }
  function nextLesson(d){
    const route=Plan.current(),pinned=!d&&route.length;
    const last=state.courseLast,list=d?itinerary(d):pinned?route:T.lands.flatMap(itinerary);
    let id=last&&list.includes(last)&&!finished(last)?last:'';
    // Keep learning along the selected topic, even after its previous lesson is complete.
    if(!id&&last&&list.includes(last)){
      const nearby=d||pinned?list:itinerary(region(last));
      id=nearby.find((k,i)=>i>nearby.indexOf(last)&&!finished(k))||nearby.find(k=>!finished(k))
    }
    id=id||list.find(k=>!finished(k))||list[0];
    return {id,list}
  }
  function resume(d){
    const {id,list}=nextLesson(d),last=state.courseLast;
    return id?`<a class="unit-resume" href="${link(id)}">
      <span>${list.every(finished)?'重溫課程':id===last?'繼續上課':list.some(k=>state.courses[k])?'下一堂未完成':'從這裡開始'} · ${id}</span>
      <strong>${esc(U[id].title)} ${ic('arrow')}</strong></a>`:''
  }
  const libraries=DATA.workshops||{};
  const libraryLink=d=>'#courses/native'+(d?'/'+d.key:'');
  const localZip=(name,label='下載專案')=>`<button type="button" data-get-native="${name}" aria-label="${esc(label+' · '+libraries[name].title)}">${ic('download',15)}${label}</button>`;
  const nativeFor=d=>Object.entries(libraries).filter(([,lab])=>lab.area===d.key);
  const nativeJump=w=>`<a href="${link(w.entry)}/native">${esc(w.title)} ${ic('right',15)}</a>`;
  const normalized=s=>s.normalize('NFKC').trim().toLowerCase();
  function directory(){
    const groups=new Set(Object.values(libraries).map(w=>w.group));
    document.title='C++ 本機實作 · CodeTree';
    return `<div class="unit-book" data-native-directory>
      <nav class="unit-breadcrumb"><a href="#courses">${ic('back',16)}分級課表</a><a href="#courses/projects">專題清單</a>
        <a href="#map">${ic('compass',16)}C++ 地圖</a>${rootNote(DATA.courseIndex,'課程筆記')}</nav>
      <header class="unit-hero">${icon(T.lands[1])}
        <div><div class="unit-kicker">C++　/　18 個大區　·　${Object.keys(libraries).length} 份實作</div>
          <h1 class="zh">本機專案</h1>
          <p>每份專題都有獨立專案。先選大區，或用手邊的工具篩選。其中 62 份只需 C++20 編譯器，附可重現的除錯挑戰。套件與硬體需另備。</p></div>
        ${fullDownload('下載全套練習包','button primary')}
      </header>
      <div class="unit-controls native-controls">
        <label>${ic('search',18)}<input id="native-search" type="search" placeholder="輸入課號或工具，例如 Qt、CUDA" aria-label="查詢本機專案與工具"></label>
        <select aria-label="本機專案大區" id="native-region"><option value="">全部大區</option>${T.lands.map(d=>`<option value="${d.key}">${two(d.index+1)}　${esc(d.name)}</option>`).join('')}</select>
        <select aria-label="本機專案工具類別" id="native-tools"><option value="">全部工具</option><option value="fault">附除錯挑戰 · C++20</option>${Array.from(groups,g=>`<option>${esc(g)}</option>`).join('')}</select>
      </div>
      <div class="unit-count"><strong id="native-total" role="status"></strong><span><button data-native-expand>展開全部</button><button data-native-reset>清除篩選</button></span></div>
      <div id="native-catalog"></div>
    </div>`
  }
  function mountDirectory(){
    const field=$('#native-search'),select=$('#native-region'),tools=$('#native-tools'),reset=$('[data-native-reset]');
    const toggle=$('[data-native-expand]'),collection=$('#native-catalog');
    const shelves=()=>Array.from(collection.querySelectorAll('.native-area'));
    function updateToggle(){
      toggle.hidden=shelves().length<2;
      toggle.textContent=shelves().every(el=>el.open)?'收合全部':'展開全部'
    }
    toggle.onclick=()=>{
      const open=shelves().some(el=>!el.open);
      for(const row of shelves())row.open=open;
      updateToggle()
    };
    const old=history.state?.nativeFilter;
    field.value=old?.text||'';
    select.value=T.getLand(location.hash.split('/')[2])?.key||'';
    tools.value=old?.group||'';
    function update(){
      const target=T.getLand(select.value),text=field.value,group=tools.value;
      const query=normalized(text).split(/\s+/);
      const matches=Object.entries(libraries).filter(([k,w])=>{
        if((target&&target.key!==w.area)||(group==='fault'?!w.fault:group&&group!==w.group))return false;
        const index=normalized([k,w.title,w.tools,w.group,w.units.join(' '),w.steps[0],T.getLand(w.area).name,U[w.entry].topic].join(' '));
        return query.every(s=>index.includes(s))
      });
      history.replaceState({nativeFilter:{text,group}},'',libraryLink(target));
      reset.hidden=!target&&!text&&!group;
      $('#native-total').textContent=matches.length+' 份本機專案';
      function card([key,w]){
        const uid=w.entry;
        return `<article class="build-card" data-workshop="${key}">
          <div class="build-meta"><a href="${link(uid)}">${uid} · ${esc(U[uid].topic)}</a><span>${w.fault?'除錯挑戰':levels[U[uid].level]}</span></div>
          <h3>${nativeJump(w)}</h3><p>${esc(w.tools)}</p>
          <div class="build-links"><a href="${link(uid)}/native">${ic('code',15)}步驟與原始碼</a>${localZip(key)}</div></article>`
      }
      collection.innerHTML=matches.length?T.lands.map(d=>{
        const labs=matches.filter(([,w])=>w.area===d.key);
        if(!labs.length)return '';
        return `<details class="native-area" ${!reset.hidden||d.index===0?'open':''}>
          <summary>${icon(d)}<span><b>${two(d.index+1)}　${esc(d.name)}</b><small>${esc(d.parts.map(p=>p.name).join('、'))}</small></span>
          <strong>${labs.length} 份</strong>${ic('right',18)}</summary>
          <div class="build-grid">${labs.map(card).join('')}</div>
        </details>`
      }).join(''):'<p class="unit-empty">這個範圍內找不到專案。試試其他工具，或切換到全部大區。</p>';
      shelves().forEach(row=>row.ontoggle=updateToggle);
      updateToggle();drawIsles()
    }
    field.oninput=select.onchange=tools.onchange=update;
    reset.onclick=()=>{field.value=select.value=tools.value='';update();field.focus()};
    update()
  }

  function projectCards(d,ok){
    const list=itinerary(d).filter(ok);
    if(!list.length)return '';
    return `<section class="unit-district build-district"><h2><a href="${catalog(d)}">${two(d.index+1)}　${esc(d.name)}</a>
      <a class="unit-return" href="${map(d)}">${ic('compass',16)}區域地圖</a></h2>
      <div class="build-grid">${list.map(id=>{
        const u=U[id],isCap=!u.parent,pass=checks(id)===3;
        return `<article class="build-card${isCap?' build-cap':''}">
          <div class="build-meta">${stamp(id)} <b>${id}</b><span>${esc(u.topic)}</span></div>
          <h3><a href="${link(id)}" data-unit="${id}">${esc(u.title)} ${ic('right',15)}</a></h3>
          <p>${inline(u.milestones[0])}</p>
          <div class="build-steps"><span>${status(id)} · ${u.minutes} 分</span>
            <span>${pass?ic('check',14)+' 已驗收':'驗收 '+checks(id)+'/3'}</span></div>
          <div class="build-links"><a href="${Plan.href(id)}">${ic('route',16)}排先修與專題</a>
            <a href="${link(id)}/native">本機專案</a>
            <a href="${link(id)}/task">開始實作 ${ic('arrow',15)}</a></div></article>`
      }).join('')}</div>
    </section>`
  }

  function planActions(d){
    const target=state.courseGoal;
    return `<div class="unit-plan-nav">
      ${target?`<a href="${Plan.href(target)}">${ic('flag',16)}我的目標 · ${esc(Plan.title(target))}</a>`:''}
      ${(!d&&target==='all')||(d&&d.key===target)?'':`<a href="${Plan.href(d?.key||'all')}">${ic('calendar',16)}${d?'排本區與先修課':'排全部大區'} · 每週 ${Plan.pace()} 小時</a>`}
      ${d&&project(d)!==target?`<a href="${Plan.href(project(d))}" title="${esc(U[project(d)].title)}">${ic('route',16)}${bluePark?'只排整合專題與先修':'只排專題「'+esc(U[project(d)].topic)+'」與先修課'}</a>`:''}
      <a href="math.html#map">${ic('compass',16)}數學島</a><a href="math.html#plan">${ic('calendar',16)}跨島計畫</a>
      <a href="#terms${d?'/'+d.key:''}">${ic('book',16)}${d?'本區名詞':'名詞速查'}</a>
      ${bluePark?`<a href="#courses/projects">${ic('flag',16)}專題清單 · 已驗收 ${totalsForBuilds()}</a>
        <a href="${libraryLink(d)}">${ic('code',16)}${d?'本區實作':'本機專案'} · ${d?nativeFor(d).length:Object.keys(libraries).length}</a>`:''}
      ${fullDownload('下載 '+lang+' 練習包')}</div>`
  }
  function islandShelf(){
    return T.lands.map(d=>{
      const list=units(d),n=list.filter(finished).length;
      return `<a class="unit-isle" href="${catalog(d)}">${icon(d)}
        <div><small>大區 ${two(d.index+1)}　·　${overviewCount(d)}</small><h3>${esc(d.name)} ${ic('right',17)}</h3>
        <p>${esc(d.parts.map(p=>p.name).join('、'))}</p><div><progress max="${list.length}" value="${n}"></progress> ${totals(list)}</div></div>
      </a>`
    }).join('')
  }
  function tile(id){
    const u=U[id];
    return `<a class="unit-tile" href="${link(id)}" data-unit="${id}">
       <div>${stamp(id)} <small>${id}</small> ${ic('right',16)}</div>
       <strong>${esc(u.title)}</strong><small>${status(id)}${projectKind(u)?' · 驗收 '+checks(id)+'/3':''}</small></a>`
  }
  function grid(d,ok){
    const parts=d.parts.map((p,i)=>{
      const rows=p.codes.map(c=>{
        const list=stages(c).filter(ok);
        return list.length?`<div class="unit-row">
          <div class="unit-label"><b>${esc(U[c+'A'].topic)}</b><a href="${T.href(c)}">${c} 延伸案例 ${ic('right',13)}</a></div>
          ${list.map(tile).join('')}</div>`:''
      }).join('');
      return rows?`<section class="unit-group"><h3><span>${two(d.index+1)}.${i+1}</span>${esc(p.name)}</h3>${rows}</section>`:''
    }).join('');
    const id=project(d),u=U[id],cap=u&&ok(id)?`<div class="unit-cap">${tile(id)}<ol>${u.milestones.map(m=>`<li>${inline(m)}</li>`).join('')}</ol></div>`:'';
    return parts||cap?`<section class="unit-district"><h2><a href="${catalog(d)}">${two(d.index+1)}　${esc(d.name)}</a>
      <a class="unit-return" href="${map(d)}">${ic('compass',16)}區域地圖</a></h2>${parts}${cap}</section>`:''
  }
  function overview(d){
    const list=d?units(d):ids;
    const demo=d?list[0]:bluePark?'C01C':'P01B';
    document.title=(d?d.name+' · ':'')+lang+' 分級課表 · CodeTree';
    return `<div class="unit-book" data-collection="${d?.key||''}">
      <nav class="unit-breadcrumb"><a href="#map">${ic('back',16)}${lang} 地圖</a>${d||bluePark?`<a data-all-districts href="#courses" ${d?'':'hidden'}>全部大區</a>`:''}<a data-step-trial href="${StepLab.focusURL(demo)}">${ic('play',15)}試看逐行圖解</a>${rootNote(DATA.courseIndex,'課程筆記')}</nav>
      <header class="unit-hero">
        ${icon(d||T.lands[0])}
        <div><div class="unit-kicker">${lang.toUpperCase()}　/　${d?'第 '+two(d.index+1)+' 區':'18 個大區'}　·　已完成 ${totals(list)}</div>
        <h1 class="zh">${d?esc(d.name):lang+' 分級課表'}</h1>
        <p>${d?esc(d.about):bluePark?'84 個方向各有入門、實作、進階和一份方向專題。可從第一支 C++ 程式開始，或挑一個區末整合專題，先排出需要的課。':'252 堂課從入門、實作走到進階，每個大區最後有一份整合專題。挑選一個方向，或從語言基礎開始。'}</p></div>
        ${resume(d)}
      </header>
      ${planActions(d)}
      <div class="unit-controls">
        <label>${ic('search',18)}<input id="unit-search" type="search" placeholder="搜尋課名、名詞、程式碼" aria-label="搜尋分級課和專題"></label>
        <select aria-label="選擇大區" id="unit-region"><option value="">全部大區</option>${T.lands.map(l=>`<option value="${l.key}" ${l===d?'selected':''}>${two(l.index+1)}　${esc(l.name)}</option>`).join('')}</select>
        <select aria-label="選擇程度" id="unit-level"><option value="">全部程度</option>${bluePark?'<option value="projects">全部專題</option>':''}${levels.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select>
        <label><input type="checkbox" id="unit-open">未完成</label>
      </div>
      <div class="unit-count"><strong id="unit-summary" role="status"></strong><button data-clear-courses>清除篩選</button></div>
      <div id="unit-table"></div></div>`
  }
  function drawIsles(){
    document.querySelectorAll('[data-islet]').forEach(c=>RegionArt.island(T.lands[Number(c.dataset.islet)]).draw(c.getContext('2d'),0,0,-49))
  }
  function shelves(el){
    const field=$('#unit-search'),byLevel=$('#unit-level'),region=$('#unit-region'),pending=$('#unit-open');
    const box=$('#unit-table'),reset=$('[data-clear-courses]');
    const [,key,searchTerm]=location.hash.split('/');
    if(bluePark&&key==='projects')byLevel.value='projects';
    if(key==='search'&&searchTerm){try{field.value=decodeURIComponent(searchTerm)}catch{}}
    const heading=el.querySelector('.unit-hero h1'),explain=el.querySelector('.unit-hero p'),kicker=el.querySelector('.unit-kicker');
    const resumeLink=el.querySelector('.unit-hero .unit-resume');
    const original=[heading.textContent,explain.textContent,kicker.textContent,document.title];
    const initialLink=resumeLink&&[resumeLink.innerHTML,resumeLink.getAttribute('href')];
    const initial=history.state?.bookFilter;
    if(initial){field.value=initial.q;byLevel.value=initial.level;pending.checked=initial.pending;region.value=initial.key}
    function fill(){
      const q=field.value.trim(),level=byLevel.value,d=T.getLand(region.value);
      const trial=el.querySelector('[data-step-trial]');
      trial.href=StepLab.focusURL(d?units(d)[0]:bluePark?'C01C':'P01B');
      const projectFilter=bluePark&&['projects','3','4'].includes(level);
      history.replaceState({bookFilter:{q,level:byLevel.value,pending:pending.checked,key:region.value}},'',!d&&level==='projects'?'#courses/projects':catalog(d));
      $('#unit-open').parentNode.lastChild.textContent=projectFilter?'未驗收':'未完成';
      if(bluePark){
        el.querySelector('[data-all-districts]').hidden=!d&&!projectFilter;
        if(projectFilter){
          const projects=(d?units(d):ids).filter(id=>projectKind(U[id])&&(level==='projects'||U[id].level===Number(level)));
          heading.textContent=(d?d.name+' · ':'C++ ')+(level==='projects'?'專題清單':levels[Number(level)]);
          document.title=heading.textContent+' · CodeTree';
          kicker.textContent='C++　/　作品驗收　·　已驗收 '+projects.filter(id=>checks(id)===3).length+' / '+projects.length;
          explain.textContent='選一份作品，先排出需要的課。每份專題都能在網頁寫 C++，用 7 組測資核對核心功能。做完後再逐項確認 3 個驗收條件。'
        }else{
          [heading.textContent,explain.textContent,kicker.textContent,document.title]=original
        }
      }
      const matches=new Set((d?units(d):ids).filter(id=>(!pending.checked||(projectFilter?checks(id)!==3:!finished(id)))&&(!level||(level==='projects'?projectKind(U[id]):U[id].level===Number(level)))&&(!q||search(id,q))));
      if(bluePark&&resumeLink){
        const list=[...matches],open=k=>checks(k)<3;
        const id=projectFilter&&(list.find(k=>open(k)&&(k===state.courseLast||builds(k)))||list.find(open)||list[0]);
        resumeLink.hidden=projectFilter&&!id;
        resumeLink.setAttribute('href',id?link(id):initialLink[1]);
        resumeLink.innerHTML=id?`<span>${!open(id)?'重溫專題':builds(id)||id===state.courseLast?'繼續實作':'開始專題'} · ${id}</span>
          <strong>${esc(U[id].title)} ${ic('arrow')}</strong>`:initialLink[0]
      }
      reset.hidden=!(q||level||pending.checked);
      const compact=!d&&reset.hidden;
      $('#unit-summary').textContent=compact?'選一座島，展開分級課表':matches.size+(projectFilter?' 份專題':' 筆課程與專題');
      box.className=compact?'unit-islands':'';
      box.innerHTML=compact?islandShelf():!matches.size?'<p class="unit-empty">找不到符合條件的課程。換個關鍵字，或放寬大區和程度限制。</p>':
        (d?[d]:T.lands).map(l=>(projectFilter?projectCards:grid)(l,id=>matches.has(id))).join('');
      drawIsles()
    }
    field.oninput=fill;byLevel.onchange=pending.onchange=fill;
    region.onchange=()=>{
      const d=T.getLand(region.value);
      history.pushState({bookFilter:{q:field.value,level:byLevel.value,pending:pending.checked,key:region.value}},'',catalog(d));
      render()
    };
    reset.onclick=()=>{field.value='';pending.checked=false;byLevel.value='';fill();field.focus()};
    fill()
  }

  function termText(u){
    return `<p>${inline(u.term.text)}</p>
      <div class="term-sources">${u.term.readings.map(([title,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${ic('book',15)}${esc(title)} ${ic('out',13)}</a>`).join('')}</div>`
  }
  function dictionary(d){
    document.title=lang+' 名詞速查 · CodeTree';
    return `<div class="unit-book" data-dictionary>
      <nav class="unit-breadcrumb"><a href="#courses">${ic('back',16)}分級課表</a><a href="#map">${ic('compass',16)}${lang} 地圖</a>
        ${bluePark?`<a href="#terms/syntax">${ic('code',16)}查 C++ 語法</a>`:''}</nav>
      <header class="unit-hero">
        ${icon(d||T.lands[0])}
        <div><div class="unit-kicker">${lang.toUpperCase()}　/　${T.lands.length} 個大區　·　${ids.length} 則解說</div>
        <h1 class="zh">名詞速查</h1>
        <p>打開名詞看小例子，點課名就能動手試。可以輸入中文、英文、語法或課號。</p></div>
      </header>
      <div class="unit-controls term-controls">
        <label>${ic('search',18)}<input id="term-search" type="search" placeholder="${bluePark?'試試看「借用」、「RAII」或「C03D」':'試試看「閉包」、「BFS」或「PE34C」'}" aria-label="查詢名詞與課號"></label>
        <select aria-label="選擇名詞大區" id="term-region"><option value="">全部大區</option>${T.lands.map(l=>`<option value="${l.key}" ${l===d?'selected':''}>${two(l.index+1)}　${esc(l.name)}</option>`).join('')}</select>
      </div>
      <div class="unit-count"><strong id="term-count" role="status"></strong><button data-reset-terms>顯示全部名詞</button></div>
      <div id="term-list"></div>
    </div>`
  }
  function mountDictionary(){
    const field=$('#term-search'),reg=$('#term-region'),reset=$('[data-reset-terms]'),box=$('#term-list');
    const norm=s=>s.normalize('NFKC').toLowerCase().trim(),stored=history.state?.termFilter;
    const hashKey=location.hash.split('/')[1];
    field.value=stored?.q||(has(hashKey)?hashKey:'');
    function fill(){
      const q=norm(field.value),words=q.split(/\s+/),d=T.getLand(reg.value);
      const openId=has(q.toUpperCase())?q.toUpperCase():'';
      const matches=new Set((d?itinerary(d):ids).filter(k=>{
        if(openId)return k===openId;
        const u=U[k],s=norm([k,u.term.name,u.term.text,u.title,u.topic].join(' '));
        return words.every(w=>s.includes(w))
      }));
      const suffix=d?'/'+d.key:openId?'/'+openId:'';
      history.replaceState({termFilter:{q:field.value}},'','#terms'+suffix);
      reset.hidden=!q&&!d;
      $('#term-count').textContent=matches.size+' 則名詞解說';
      box.innerHTML=matches.size?(d?[d]:T.lands).map(l=>{
        const keys=itinerary(l).filter(k=>matches.has(k));
        if(!keys.length)return '';
        return `<section class="term-area">
          <h2><a href="${catalog(l)}">${two(l.index+1)}　${esc(l.name)} ${ic('right',16)}</a></h2>
          <div>${keys.map(k=>`<details data-term="${k}" ${matches.size<=3?'open':''}>
            <summary><span>${esc(U[k].term.name)}</span> <small>${k}</small></summary>
            ${termText(U[k])}
            <a class="term-unit" href="${link(k)}">${stamp(k)} <span>${esc(U[k].title)}</span> ${ic('arrow',16)}</a>
          </details>`).join('')}</div></section>`
      }).join(''):'<p class="unit-empty">這個範圍找不到名詞。試試較短的關鍵字，或改查全部大區。</p>'
    }
    field.oninput=reg.onchange=fill;
    reset.onclick=()=>{field.value=reg.value='';fill();field.focus()};
    drawIsles();fill()
  }

  function mathHref(k,id){
    const hash=location.hash.split('/');
    const mode=hash[0]==='#learn'&&hash[1]===id?hash.slice(2).filter(t=>/^[A-Za-z0-9_.-]+$/.test(t)):[];
    return 'math.html#learn/'+k+'/read/'+DATA.track+'/from/'+[id,...mode].join('/')
  }
  function prereqs(u,d){
    const math=DATA.mathLinks?.[u.id]||[];
    const jumps=u.prior.map(id=>`<a href="${link(id)}">${finished(id)?ic('check',15):''}${id} ${esc(U[id].title)}</a>`).join('');
    return `<div class="unit-prior"><div><strong>${ic('tree',16)}${u.parent?'建議先修':'先練過這幾題'}</strong>
      ${jumps||'<span>從這一堂開始即可。</span>'}</div>
      ${math.length?`<div class="math-bridges"><strong>${ic('compass',16)}數學先修 · 選讀</strong>
        ${math.map(([k,title])=>`<a data-math="${k}" href="${mathHref(k,u.id)}">${k} ${esc(title)}</a>`).join('')}</div>`:''}
      <div class="unit-plan-nav">${u.workshop||(bluePark&&!u.parent)?`<a href="${link(u.id)}/native">${ic('code',16)}本機專案與原始碼</a>`:''}<a href="${Plan.href(u.id)}">${ic('calendar',16)}排到這一課的完整路線</a>
      <a href="math.html#plan/${u.id}">${ic('route',16)}跨島計畫</a>
      ${bluePark&&u.parent&&u.level<3?`<a href="${Plan.href(u.parent+'D')}">${ic('flag',16)}排到本方向專題</a>`:''}
      ${bluePark&&u.parent&&u.level===3?`<a href="${link(project(d))}">${ic('flag',16)}本區整合專題 · ${esc(U[project(d)].title)}</a>`:''}
      ${state.courseGoal&&state.courseGoal!==u.id?`<a href="${Plan.href(state.courseGoal)}">${ic('flag',16)}我的目標 · ${esc(Plan.title(state.courseGoal))}</a>`:''}</div></div>`
  }
  function annotated(u){
    const lines=u.code.trimEnd().split('\n');
    let offset=0;
    return u.steps.map(([end,description],i)=>{
      const start=offset+1;
      const code=lines.slice(offset,end).map((l,j)=>{
        const n=start+j;
        const num=bluePark?CppSyntax.number(u,n):`<i aria-hidden="true">${n}</i>`;
        return `<span class="unit-src" ${bluePark?'data-cpp-line="'+n+'"':''}>${num}<span>${tokens(l,'')}</span></span>`
      }).join('');
      offset=end;
      const text=`<p><b>${two(i+1)}</b>${inline(description)}</p>`;
      const side=bluePark?`<div class="syntax-side">${text}${CppSyntax.section(u,start,end)}</div>`:text;
      return `<div class="unit-step"><pre><code>${code}</code></pre>${side}</div>`
    }).join('')
  }
  function prediction(u){
    const {index,question,steps}=u.worked,expected=u.sample[index];
    return `<section class="unit-predict" id="unit-predict">
      <div class="unit-kicker">先猜輸出　·　原始範例第 ${index+1} 組</div>
      <h3>${inline(question)}</h3>
      <div class="unit-prediction">
        <div><b>輸入</b><pre>${esc(u.inputs[index])}</pre></div>
        <div><label for="unit-guess">你預測的輸出</label>
          <textarea id="unit-guess" autocomplete="off" spellcheck="false" maxlength="512"
           rows="${Math.max(1,expected.split('\n').length)}" placeholder="依照 ${bluePark?'std::cout':'print'} 的格式填寫"></textarea></div>
        <button class="button primary" data-predict>核對預測</button>
      </div>
      <p role="status" id="unit-verdict"></p>
      <details><summary>看三步推導與答案</summary>
        <ol>${steps.map(s=>`<li>${inline(s)}</li>`).join('')}</ol>
        <b>原始輸出</b><pre>${esc(expected)}</pre></details>
      <button class="text-action" data-predict-walk>${ic('play',16)}用這一組逐步看變數</button>
    </section>`
  }
  function mountPrediction(el,u){
    const {index}=u.worked,expected=u.sample[index],input=$('#unit-guess'),note=$('#unit-verdict');
    const panel=$('#unit-predict details');
    input.oninput=()=>{note.textContent='';delete note.dataset.match};
    $('[data-predict]').onclick=()=>{
      const answer=input.value.replace(/\r?\n$/,'');
      const match=answer===expected;
      note.dataset.match=String(match);
      if(!answer.trim()){
        note.textContent='先試著填一個答案，也可以直接展開下方推導。';
        input.focus();
        return
      }
      const spacing=s=>s.trim().replace(/\s+/g,' ');
      note.textContent=match?'預測正確。對照下面的推導，看看每一步是否一樣。':
        spacing(answer)===spacing(expected)?'數值或文字相同，請檢查空格和換行。':
        '預測和原始輸出不同。從第一步開始對照，找出差異。';
      panel.open=true
    };
    $('[data-predict-walk]').onclick=()=>{
      const root=el.querySelector('.replay'),select=root.querySelector('[data-walk-input]');
      root.open=true;
      select.value=String(index);
      select.dispatchEvent(new Event('change'));
      root.querySelector('[data-walk-start]').click();
      root.querySelector('summary').focus({preventScroll:true});
      root.scrollIntoView({block:'start'})
    }
  }
  function mountReplay(el,u){
    const walks=DATA.courseWalks[u.id].map(recording=>{
      const prior=new Map();
      return recording.map(([n,scope,count,diff,skip])=>{
        const vars={...prior.get(scope),...diff};
        for(const key of Object.keys(diff))if(diff[key]===null)delete vars[key];
        prior.set(scope,vars);
        return [n,scope,count,vars,skip]
      })
    });
    const chunks=u.steps.map(([n,why],i)=>[i?u.steps[i-1][0]+1:1,n,why]);
    const record={source:u.code,inputs:u.inputs,cases:u.sample.map(s=>s.split('\n')),walks,
      guide:{chunks,reasoning:u.inputs.map((input,i)=>u.worked.index===i?u.worked.steps.at(-1):u.steps.at(-1)[1])}};
    let v=0;
    const prepare=LessonReplay.mount(el,record,()=>v,tokens,inline,index=>{v=index;prepare()});
    prepare()
  }
  function sampleTable(u,task){
    return `<div class="unit-cases">${u.inputs.map((input,i)=>`<div><small>第 ${i+1} 組</small>
      <div>輸入 <code>${esc(input)}</code></div><div>${task?'預期':'輸出'} <code>${esc((task?u.answers:u.sample)[i])}</code></div></div>`).join('')}</div>`
  }
  function exercise(u,task){
    return `<div class="unit-contract">
      <h3>${task?'你的改寫任務':'先執行，再改變輸入'}</h3>
      <p>${task?inline(u.task):'先用第一組測資手算，再按「執行程式」核對。你可以改寫這份範例，練習題會另存一份草稿。'}</p>
      <p><b>輸入格式</b>　${inline(u.format)}</p>
      ${sampleTable(u,task)}
      ${task?`<p class="unit-test-help">從 TODO 註解處改寫。按「跑 3 組」全部相同即記錄通過。按「加測一組」另試新情境並看推導。加測不改變進度，也可以再試自己的邊界值。</p>
        ${u.scenarios?`<details class="unit-scenarios"><summary>專題測試還會遇到哪些情境？</summary>
          <p>試著先預測結果。用下方的「專題測試」執行全部七組，再點各組的比對結果看推導。測試不會代勾作品驗收。</p>
          <ol start="5">${u.scenarios.map(test=>`<li><b>${esc(test.title)}</b><pre>${esc(test.stdin)}</pre></li>`).join('')}</ol></details>`:''}
        <details><summary>需要提示</summary><p>${inline(u.tip)}</p></details>`:''}
    </div><div id="playground"></div>
    ${task?`<details class="unit-answer"><summary>展開參考解法與推導</summary><p>${inline(u.why)}</p>
      <button class="text-action" data-unit-download>${ic('download',16)}下載解答 ${ext}</button>${bluePark?CppSyntax.solution(u):`<pre><code>${esc(u.solution)}</code></pre>`}</details>`:''}`
  }
  function more(d,c){
    const parent=k=>{
      const l=DATA.lessons[k],video=l.video,r=R[l.reading.ref];
      return `<div class="unit-read"><a href="${T.href(k)}">${ic('books',16)}${k} · ${esc(l.name)} ${ic('right',15)}</a>
        ${l.guide?`<a href="${T.href(k)}/project">${ic('edit',16)}延伸實作 · ${esc(l.guide.demo.title)} ${ic('right',15)}</a>
        <a target="_blank" rel="noopener noreferrer" href="${esc(l.guide.reference[1])}">${ic('book',16)}${esc(l.guide.reference[0])} ${ic('out',13)}</a>`:
        `<a href="${T.href(k)}/run">${ic('edit',16)}動手改寫延伸案例 ${ic('right',15)}</a>`}
        <a target="_blank" rel="noopener noreferrer" href="${esc(r.url)}">${ic('book',16)}${esc(r.title)} ${ic('out',13)}</a>
        <a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v=${video[0]}">${ic('play',16)}${esc(video[1])} · ${esc(video[2])} ${ic('out',13)}</a><small>${esc(video[3])}</small></div>`
    };
    return `<details class="unit-more"><summary>延伸案例、實作、教材與影片</summary>${(c?[c]:d.codes).map(parent).join('')}</details>`
  }
  function debugChallenge(f){
    if(!f)return '';
    return `<section class="native-debug">
      <h3>除錯挑戰</h3>
      <p>確認原版能通過測試，再複製一份專案。到 <code>${esc(f.file)}</code> 找出下面的片段。</p>
      <pre><code>${esc(f.before)}</code></pre>
      <p>把它換成下一段。先預測哪筆會失敗，再用同樣命令編譯與執行。</p>
      <pre><code>${esc(f.after)}</code></pre>
      <p>改錯版仍可編譯，執行時應印出 <code>FAIL</code>，結束碼為 1。記下失敗原因，再還原並重跑。</p>
      <details><summary>對照推導</summary><p>${esc(f.why)}</p></details>
    </section>`
  }
  function companion(u){
    if(!bluePark)return '';
    const w=libraries[u.workshop],d=region(u.id);
    const more=nativeFor(d).filter(([key])=>key!==u.workshop&&(!u.parent||u.relatedLabs?.includes(key)));
    const related=more.length?`<div class="native-related"><h3>${w?'本區其他實作':'用本區專案練習整合'}</h3>
      ${more.map(([,item])=>`<div>${nativeJump(item)}<small>${esc(item.tools)}</small></div>`).join('')}</div>`:'';
    if(!w)return related?`<section id="native" class="unit-lesson unit-native"><h2><small>05</small>本機實作</h2>${related}</section>`:'';
    return `<section id="native" class="unit-lesson unit-native"><h2><small>05</small>本機實作 · ${esc(w.title)}</h2>
      <p class="native-tools"><b>主要工具</b>　${esc(w.tools)}${w.entry===u.id?'':`　·　<a href="${link(w.entry)}">前往 ${w.entry} 專題 ${ic('right',14)}</a>`}</p>
      ${u.relatedLabs?.length?`<div class="native-connected">相關實作　${u.relatedLabs.map(k=>nativeJump(libraries[k])).join('　')}</div>`:''}
      <p>專案解壓縮後，在 <code>native/${esc(u.workshop)}</code> 開啟終端機。下方可展開每份原始碼。</p>
      <div class="build-links native-links">${localZip(u.workshop,'只下載這份專案')}<a href="${libraryLink(d)}">本區專案 ${ic('right',15)}</a></div>
      <ol>${w.steps.map(line=>`<li>${inline(line)}</li>`).join('')}</ol>
      <div class="native-reading"></div>
      <details open><summary>PowerShell 操作步驟</summary><pre><code>${esc(w.commands)}</code></pre></details>
      ${Object.entries(w.files).map(([name,code])=>`<details><summary>${esc(name)}</summary><pre><code>${esc(code)}</code></pre></details>`).join('')}
      <p><b>怎麼驗收</b>　${inline(w.expected)}</p>
      ${debugChallenge(w.fault)}
      ${fullDownload('下載含本機專案的 C++ 練習包','button light')}${u.parent?'':related}</section>`
  }
  function rubric(u){
    if(!u.milestones.length)return '';
    if(!bluePark)return `<section class="unit-milestones"><h2>專題驗收</h2><ol>${u.milestones.map(m=>`<li>${inline(m)}</li>`).join('')}</ol></section>`;
    return `<section class="unit-milestones" aria-labelledby="milestone-title">
      <div><h2 id="milestone-title">專題驗收</h2><strong id="build-status" role="status"></strong></div>
      <div><p>先完成作品，再逐項勾選。執行 7 組專題測試可核對程式的輸出，作品驗收由你確認。</p>
        ${u.milestones.map((m,j)=>`<label><input type="checkbox" data-build-check="${1<<j}" ${builds(u.id)&(1<<j)?'checked':''}><span>${inline(m)}</span></label>`).join('')}
        <a href="#courses/projects">查看專題清單 ${ic('right',14)}</a></div></section>`
  }
  function lesson(u){
    const {id,parent:c,quiz}=u,d=region(id),goal=Plan.current(),onPlan=goal.includes(id);
    const list=onPlan?goal:itinerary(d),i=list.indexOf(id);
    const step=(k,desc,button)=>k?`<a class="unit-pager" href="${link(k)}"><small>${desc} · ${k}</small>
      <strong>${esc(U[k].title)} ${ic(button?'arrow':'back',17)}</strong></a>`:`<a class="unit-pager" href="${catalog(d)}">回到本區課表 ${ic('books',16)}</a>`;
    const back=step(list[i-1],'上一堂',false);
    const ahead=i===list.length-1?`<a class="unit-pager" href="${onPlan?Plan.href(state.courseGoal):'#courses'}">${onPlan?'查看目標進度':'探索其他大區'} ${ic('compass')}</a>`:step(list[i+1],'下一堂',true);
    document.title=id+' '+u.title+' · '+lang+' · CodeTree';
    return `<article class="unit-book" data-current-unit="${id}">
      <nav class="unit-breadcrumb"><a href="#courses">${ic('back',16)}分級課表</a>
        <a href="${catalog(d)}">${two(d.index+1)}　${esc(d.name)}</a>
        <a href="${map(d,c)}">${ic('compass',16)}回地圖</a>${rootNote(u.uri,'本課筆記')}</nav>
      <header class="unit-hero">
        ${icon(d)}<div><div class="unit-kicker">${stamp(id)} <span>${id}　/　${esc(c?u.topic:d.name)}</span><span>${onPlan?'目標':'本區'}第 ${i+1} / ${list.length} 堂</span><span>${u.minutes} 分</span></div>
        <h1 class="zh">${esc(u.title)}</h1><p>${inline(u.lead)}</p></div>
        <div class="unit-actions"><a href="${link(id)}/run" class="button primary" data-pick-mode="run">${ic('play',17)}執行範例</a>
        <button class="button light" data-diagram="${id}">${ic('fork',17)}逐行圖解</button>
        <a href="${link(id)}/task" class="button light" data-pick-mode="task">${ic('edit',16)}挑戰改寫</a></div>
      </header>
      ${c?rungs(c,true,id):''}${rubric(u)}
      ${prereqs(u,d)}
      <section class="unit-lesson">
        <h2><small>01</small>理解原理</h2>
        <aside class="unit-term">
          <div><h3>${esc(u.term.name)}</h3><a href="#terms${bluePark?'/'+id:''}">${ic('search',15)}名詞速查</a></div>
          ${termText(u)}
        </aside>
        <div class="unit-columns">${u.sections.map(([t,p])=>`<div><h3>${inline(t)}</h3><p>${inline(p)}</p></div>`).join('')}</div>
        <aside class="unit-trap"><b>${ic('info',17)}容易出錯的地方</b><p>${inline(u.error)}</p></aside>
      </section>
      <section class="unit-lesson">
        <h2><small>02</small>逐段讀程式${bluePark?`<a href="#terms/syntax/${u.id}" class="syntax-home">${ic('code',16)}本課語法</a>`:''}</h2>
        ${bluePark?'<p class="syntax-tip">點藍色行號或展開「本段語法」，查看每個寫法第一次出現的位置和用途。</p>':''}
        ${StepLab.teaser(id)}
        <div class="unit-walk">${annotated(u)}</div>
        ${prediction(u)}
        ${LessonReplay.render({knob:"原始範例測資",inputs:u.inputs,showInput:true},c||id)}
      </section>
      <section class="unit-lesson unit-question">
        <h2><small>03</small>觀念自測 <span data-credit="1"></span></h2>
        <h3>${inline(quiz.question)}</h3>
        <div class="unit-picks">${quiz.choices.map((choice,i)=>`<button data-choice-unit="${i}" aria-pressed="false"><b>${'ABC'[i]}</b><span>${inline(choice)}</span></button>`).join('')}</div>
        <p id="unit-feedback" role="status" aria-live="polite"></p>
      </section>
      <section class="unit-lesson" id="unit-practice">
        <h2><small>04</small>動手寫程式 <span data-credit="2"></span></h2>
        <div class="lab-modes" role="group" aria-label="切換程式與測資">
          <button data-mode-unit="run">${ic('play',16)}範例實驗</button><button data-mode-unit="task">${ic('edit',16)}改寫任務</button>
        </div>
        <div id="unit-work"></div>
        <button data-pick-mode="task" class="button primary unit-try">換我寫改寫題 ${ic('arrow',17)}</button>
      </section>
      ${u.extension?`<section class="unit-extension"><h2>${ic('flag',20)}${c?'延伸實驗':'把專題做成作品'}</h2><p>${inline(u.extension)}</p><small>這是自主實作。請把做法、實際輸出和限制記在本課筆記，網頁只會自動核對上方三組測資。</small></section>`:''}
      ${companion(u)}
      ${more(d,c)}
      <div role="status" id="unit-credits"></div>
      <nav class="unit-turn" aria-label="本區學習順序">${back}${ahead}</nav>
    </article>`
  }
  function teach(el){
    const id=el.dataset.currentUnit,u=U[id];
    state.courseLast=id;save();
    if(projectKind(u)){
      const show=()=>$('#build-status').textContent=checks(id)+' / 3 項'+(checks(id)===3?'　已驗收':'');
      show();
      el.querySelectorAll('[data-build-check]').forEach(box=>box.onchange=()=>{
        const bit=Number(box.dataset.buildCheck),mask=box.checked?builds(id)|bit:builds(id)&~bit;
        state.builds??={};
        if(mask)state.builds[id]=mask;else delete state.builds[id];
        save();show()
      })
    }
    const home=region(id),station=u.parent||home.codes.at(-1);
    if(!T.recalled().endsWith('/'+station))T.visit(map(home,station));
    mountReplay(el,u);
    mountPrediction(el,u);
    const work=$('#unit-work'),feedback=$('#unit-feedback');
    function credit(bit=0){
      if(bit){state.courses[id]=(state.courses[id]||0)|bit;save()}
      const n=state.courses[id]||0;
      for(const bit of [1,2]){
        const mark=el.querySelector('[data-credit="'+bit+'"]');
        mark.textContent=n&bit?'✓ '+(bit===1?'已答對':'已通過改寫'):'尚未通過';
        mark.classList.toggle('awarded',!!(n&bit))
      }
      $('#unit-credits').textContent=[
        '答對觀念題，並按「跑 3 組」通過改寫題，即完成本課。',
        '已答對觀念題。再通過改寫題的三組測試就完成了。',
        '已通過改寫題。回到觀念自測，答對後就完成本課。',
        '本課已完成。你可以繼續試自己的測資，或前往下一堂。'
      ][n];
      const badge=el.querySelector('[aria-current] .unit-stamp');
      if(badge)badge.outerHTML=stamp(id)
    }
    function answer(i){
      const ok=i===u.quiz.correct;
      el.querySelectorAll('[data-choice-unit]').forEach((button,n)=>{
        button.setAttribute('aria-pressed',String(i===n));
        button.dataset.verdict=i!==n?'':ok?'right':'retry'
      });
      feedback.innerHTML=(ok?'答對了。':'再想想。')+inline(u.quiz.reason);
      if(ok)credit(1)
    }
    el.querySelectorAll('[data-choice-unit]').forEach((b,i)=>b.onclick=()=>answer(i));
    credit();
    if(state.courses[id]&1)answer(u.quiz.correct);
    let active='';
    function setMode(mode,scroll,remember){
      const task=mode==='task';
      if(mode!==active){
        ProgramLab.detach();active=mode;
        el.querySelectorAll('[data-mode-unit]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.modeUnit===mode)));
        el.querySelector('.unit-try').hidden=task;
        work.innerHTML=exercise(u,task);
        const record={knob:'測資',editor:{code:task?u.stub:u.code,format:u.format},inputs:u.inputs,
          cases:(task?u.answers:u.sample).map(v=>v.split('\n')),challenge:task,extra:task?u.extra:null,onPass:()=>credit(2)};
        if(task&&u.scenarios)record.suite=[
          ...u.inputs.map((stdin,i)=>({title:'課堂測資 '+(i+1),stdin,stdout:u.answers[i],why:u.why})),
          {title:'加測',...u.extra},...u.scenarios
        ];
        ProgramLab.standalone($('#playground'),task?id+'-task':id,record);
        if(task)$('[data-unit-download]').onclick=()=>download(u.solution,id+'-answer'+ext,'text/plain;charset=utf-8')
      }
      if(remember)history.replaceState(null,'',link(id)+'/'+mode);
      el.querySelectorAll('[data-math]').forEach(a=>a.href=mathHref(a.dataset.math,id));
      if(scroll)$('#unit-practice').scrollIntoView({block:'start'})
    }
    el.querySelectorAll('[data-pick-mode],[data-mode-unit]').forEach(b=>b.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      setMode(b.dataset.modeUnit||b.dataset.pickMode,true,true)
    });
    const [,,mode,word]=location.hash.split('/');
    const cue=bluePark&&mode==='syntax'?word:'';
    setMode(mode==='task'||(cue&&CppSyntax.isExtra(u,cue))?'task':'run',mode==='run'||mode==='task',false);
    if(bluePark)CppSyntax.mount(el,u,cue);
    if(bluePark)CppSyntax.mountReading(el,u,mode==='native'?word:'');
    if(mode==='native'&&!/^[1-3]$/.test(word))$('#native')?.scrollIntoView({block:'start'});
    if(mode==='predict')$('#unit-predict')?.scrollIntoView({block:'start'});
    if(mode==='replay'){
      el.querySelector('.replay').open=true;
      el.querySelector('.replay').scrollIntoView({block:'start'})
    }
    drawIsles()
  }
  function page(p,arg){
    if(p==='learn'&&has(arg))return lesson(U[arg]);
    if(bluePark&&p==='courses'&&arg==='native')return directory();
    if(bluePark&&p==='terms'&&arg==='syntax')return CppSyntax.page(icon(T.lands[0]),rootNote(DATA.syntaxIndex,'語法筆記'));
    if(p==='terms')return dictionary(T.getLand(arg));
    if(p==='path'&&Plan.validGoal(arg))return Plan.page(arg);
    return overview(T.getLand(arg))
  }
  function mount(){
    const el=$('.unit-book');
    if(el.dataset.currentUnit)teach(el);
    else if(el.hasAttribute('data-native-directory'))mountDirectory();
    else if(el.hasAttribute('data-syntax-directory')){drawIsles();CppSyntax.catalog()}
    else if(el.hasAttribute('data-dictionary'))mountDictionary();
    else if(el.dataset.plan){drawIsles();Plan.mount(el)}
    else shelves(el);
    if(bluePark)el.addEventListener('click',event=>{
      const key=event.target.closest('[data-get-native]')?.dataset.getNative;
      if(key&&Object.hasOwn(DATA.workshopPacks,key)){
        download(Uint8Array.from(atob(DATA.workshopPacks[key]),c=>c.charCodeAt(0)),'CodeTree-cpp-'+key+'.zip','application/zip')
      }
    });
    el.querySelectorAll('button[data-get-coursebook]').forEach(button=>button.onclick=()=>{
      download(Uint8Array.from(atob(DATA.coursePack),c=>c.charCodeAt(0)),packName,'application/zip')
    })
  }
  return {page,mount,valid,merge,md,stats,districtLink,mapLink,subtitle,tally,rungs,find}
})();
