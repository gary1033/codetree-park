const tabs = [['map','地圖','compass'],['catalog','課程','books'],['guide','觀念速查','book'],
              ['lab','自由練習','code'],['progress','進度','chart']];
const link = (id,label) => `<a class="link" href="#learn/${id}">${label||esc(id+' '+units[id].title)}</a>`;
const planner = id => 'math.html#plan/'+id;
const statusOf = id => {
  const v = unitState(id);
  return v.done?'已完成':v.practice?'待作答':v.quiz?'待實作':v.missed?'待複習':units[id].minutes+' 分';
};
function courseRow(id) {
  const u = units[id];
  return `<a class="course-row ${u.project?'challenge':''} ${done(id)?'complete':''}" href="#learn/${id}">
    <span class="unit-no">${done(id)?ic('check',16):id}</span><span>${u.project?'<small>實作挑戰</small>':''}${esc(u.title)}</span>
    <small>${statusOf(id)}</small>${ic('right',15)}</a>`;
}
function title(heading,desc) {
  return `<div class="page-title"><div><h1>${esc(heading)}</h1><p>${esc(desc)}</p></div></div>`;
}
function meter() {
  const n = ids.filter(done).length;
  return `<a class="island-total" href="#progress"><span>全島進度 <b>${n} / ${ids.length}</b></span>
    <progress aria-label="全島完成單元" max="${ids.length}" value="${n}"></progress></a>`;
}
function mapPage(area,scroll) {
  const next = recommended(), z = region(area)||region(units[next].area);
  if (!$('.isle-map')) {
    main.innerHTML = `<div class="map-intro">
      <div><h1>${COURSE.name}</h1><p>${COURSE.lead}</p></div>${meter()}</div>
      <div class="map-layout">
        <section class="isle-map" aria-label="${COURSE.name}，選擇大區">
          <canvas aria-hidden="true"></canvas>
          <div class="map-toolbar"><span>${ic('compass',17)} 8 大區 · 32 堂課 · 8 挑戰</span>
            <button class="toy round" data-motion aria-label="暫停地圖動畫"></button></div>
          ${areas.map(a=>`<a class="station" data-area="${a.id}" href="#area/${a.id}"
             aria-label="第 ${a.id} 區 ${a.name}，${esc(a.topic)}"><span class="station-art"></span>
             <b>${a.ids.every(done)?ic('check',14):a.id}</b>${a.name}</a>`).join('')}
        </section>
        <section class="paper area-sheet" aria-label="本區課程" tabindex="-1"></section>
      </div>
      <div class="route-help"><span>${ic('info',16)}選地標看課程，每一課都有獨立的練習環境。</span>
        <a href="#learn/${next}">${ids.every(done)?'重溫第一堂':progress.last?'接著學':'從這裡開始'}　${next} · ${esc(units[next].title)} ${ic('arrow',16)}</a></div>`;
    Park.attach($('.isle-map'),stations);
  }
  for (const a of all('.station')) {
    if (a.dataset.area===z.id) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  }
  const id = z.ids.includes(next)?next:z.ids.find(k=>!done(k))||z.ids[0];
  const n = z.ids.filter(done).length;
  const sheet = $('.area-sheet');
  sheet.innerHTML = `<div class="eyeline">第 ${z.id} 區　／　${z.name}<span>${n} / 5 完成</span></div>
    <h2>${esc(z.topic)}</h2><p>${esc(z.goal)}</p>
    <div class="course-list">${z.ids.map(courseRow).join('')}</div>
    <a class="button primary start-unit" href="#learn/${id}">${n===5?'重新複習':progress.units[id]?'繼續練習':'開始學習'}　${id} ${ic('arrow')}</a>
    <div class="sheet-links"><a href="${planner(track+'-'+z.id)}">${ic('calendar',16)}排入週計畫</a>
    <a href="#catalog/${z.id}">查看課表 ${ic('right',15)}</a></div>`;
  if (scroll && innerWidth<=970) {
    sheet.focus({preventScroll:true});
    sheet.scrollIntoView({block:'start'});
  }
}
function catalog(area) {
  main.innerHTML = title(COURSE.short+' 課程','依課號、主題或關鍵字找練習。各區最後一堂是實作挑戰。')+
    `<section class="paper filters"><label>搜尋課程<input type="search" id="find" placeholder="課號或關鍵字"></label>
      <label>大區<select id="area"><option value="">全部大區</option>
      ${areas.map(a=>`<option value="${a.id}">${a.id} ${a.name}</option>`).join('')}</select></label>
      <label>類別<select id="status"><option value="">全部課程</option><option value="project">實作挑戰</option>
        <option value="todo">未完成</option><option value="done">已完成</option>
        <option value="missed">待複習</option><option value="star">已收藏</option></select></label></section>
      <p id="count" role="status"></p><div class="catalog-grid"></div>`;
  $('#area').value = region(area)?.id||'';
  function update() {
    const words = $('#find').value.trim().toLowerCase().split(/\s+/);
    const status = $('#status').value;
    let n = 0;
    $('.catalog-grid').innerHTML = areas.map(a=>{
      if ($('#area').value && a.id!==$('#area').value) return '';
      const list = a.ids.filter(id=>{
        const u = units[id], v = unitState(id);
        const text = [a.name,id,u.title,u.topic,u.task,u.idea].join(' ').toLowerCase();
        return (!status || (status==='project'?u.project:status==='todo'?!v.done:v[status])) && words.every(w=>text.includes(w));
      });
      n+=list.length;
      return !list.length?'':`<section class="paper"><div class="eyeline"><a href="#area/${a.id}">${a.id} ${a.name} ${ic('right',15)}</a>
        <span>${list.reduce((sum,k)=>sum+units[k].minutes,0)} 分鐘</span></div><h2>${esc(a.topic)}</h2>${list.map(courseRow).join('')}</section>`;
    }).join('');
    $('#count').textContent = n?'找到 '+n+' 個單元':'沒有符合的結果。可以縮短關鍵字或切換類別。';
  }
  $('.filters').oninput = update;
  update();
}
function guidePage(id) {
  main.innerHTML = title(COURSE.short+' 觀念速查','挑一個觀念，展開看解釋與範例，再動手改一次。')+
    `<div class="tags">${areas.map(a=>`<a class="button ${a.id===id?'primary':'light'}" href="#guide/${a.id}">${a.name}</a>`).join('')}
      <a class="link" href="#guide">看全部</a></div>
    <div class="catalog-grid">${areas.filter(a=>!region(id)||a.id===id).map(a=>`<section class="paper guide">
      <h2>${a.id} ${a.name}</h2>
      ${a.ids.map(k=>`<details><summary>${k}　${esc(units[k].topic)}</summary>
        <p>${esc(units[k].idea)}</p>${StudioLab.reference(units[k])}
        <p>${link(k)} ${ic('arrow',15)}</p></details>`).join('')}
      <a class="link" target="_blank" rel="noopener noreferrer" href="${esc(a.url)}">${esc(a.reading)} ${ic('out',16)}</a>
    </section>`).join('')}</div>`;
}
function progressPage(message='') {
  const missed = ids.filter(k=>unitState(k).missed), stars = ids.filter(k=>unitState(k).star);
  main.innerHTML = title('學習進度','完成實作並答對觀察題，即可完成一課。兩項可以分開練習。')+
    `<div class="progress-layout"><section class="paper">
      <div class="spread"><h2>${COURSE.name}</h2><b>${ids.filter(done).length} / 40</b></div>
      ${areas.map(a=>`<a class="area-progress" href="#area/${a.id}">${a.id} ${a.name}
        <progress aria-label="${a.name}完成數" value="${a.ids.filter(done).length}" max="5"></progress>
        <small>${a.ids.filter(done).length} / 5</small></a>`).join('')}
      <a class="button primary" href="#learn/${recommended()}">${ids.every(done)?'重新複習':'接著學'}　${recommended()} ${ic('arrow')}</a>
      </section><div class="stack"><section class="paper"><h2>備份與轉移</h2>
      <p>匯出實作、觀察題、收藏與待複習紀錄。匯入同一座島的檔案會合併進度。程式與實驗草稿僅保存在此瀏覽器，請在課堂另行下載。</p>
      <div class="actions"><button class="button primary" id="export">${ic('download',16)} 匯出進度</button>
      <button class="button light" id="import">${ic('upload',16)} 匯入 JSON</button><input type="file" id="backup" accept=".json" hidden></div>
      <p id="import-result" role="status">${esc(message)}</p></section>
      <section class="paper"><h2>跨島練習 · ${esc(COURSE.route.name)}</h2>
        <p>${esc(COURSE.route.description)}</p>
        <a class="link" href="math.html#${COURSE.route.path}">預覽每週計畫 ${ic('arrow',16)}</a></section>
      ${COURSE.series?`<section class="paper"><h2>${esc(COURSE.series.name)}</h2>
        <p>${esc(COURSE.series.description)}</p>
        <a class="link" href="math.html#${COURSE.series.path}">預覽四島課表 ${ic('arrow',16)}</a></section>`:''}
      <section class="paper"><h2>待複習 · ${missed.length}</h2>${missed.map(courseRow).join('')||'<p>答錯的觀察題會留在這裡。答對後會移出。</p>'}</section>
      <section class="paper"><h2>收藏 · ${stars.length}</h2>${stars.map(courseRow).join('')||'<p>可以在課堂上方收藏想重練的內容。</p>'}</section>
      </div></div>`;
  $('#export').onclick = ()=>download(JSON.stringify(progress,null,2),'CodeTree-'+track+'-progress.json','application/json');
  $('#import').onclick = ()=>$('#backup').click();
  $('#backup').onchange = async e=>{
    const field = e.target, file = field.files[0];
    if (!file) return;
    field.value = '';
    try {
      if (file.size>128*1024) throw Error('請選擇原始進度檔。');
      const raw = await file.text();
      if (!field.isConnected) return;
      mergeProgress(raw);
      progressPage('已合併 '+COURSE.short+' 進度。');
    } catch (err) {
      if (field.isConnected) $('#import-result').textContent = '匯入失敗，保留原進度。'+(err instanceof SyntaxError?'檔案格式不正確。':err.message);
    }
  };
}

function checkpoint(u) {
  const current = unitState(u.id);
  $('#milestones').innerHTML = [['practice','動手實作'],['quiz','觀察題']].map(([field,text])=>
    `<span class="${current[field]?'met':''}">${current[field]?ic('check',16):ic('clock',15)}${text}${current[field]?'通過':'待完成'}</span>`).join('');
  $('#complete').hidden = !current.done;
}
function quizPanel(u) {
  return `<section class="paper observe"><h2>觀察題</h2><p>${esc(u.quiz.q)}</p>
    <div id="answers" role="group" aria-label="觀察題選項">${u.quiz.options.map((s,i)=>
      `<button type="button" data-answer="${i}"><b>${String.fromCharCode(65+i)}</b>${esc(s)}</button>`).join('')}</div>
    <p id="why" role="status"></p></section>`;
}
let unmount;
function classroom(u,free) {
  const id = u.id, z = region(u.area), index = ids.indexOf(id), next = ids[index+1], before = ids[index-1];
  const onward = COURSE.following;
  const follow = next?`<a href="#learn/${next}">下一課　${next} ${ic('arrow',16)}</a>`:
    onward?`<a href="${onward.track}.html#learn/${onward.id}">下一島　${esc(onward.title)} ${ic('arrow',16)}</a>`:
    '<a href="#progress">查看進度</a>';
  main.innerHTML = `<div class="crumbs">
      <a href="#area/${z.id}">${ic('back',16)}${z.name}</a><span>／</span>
      <span>${free?'自由練習':id+' · '+(u.project?'實作挑戰':'引導課')+' · '+u.minutes+' 分鐘'}</span>
      ${free?link(id,'回原課程'):'<button id="star"></button>'}</div>
      <div class="lesson-title"><h1>${free?COURSE.lab:esc(u.title)}</h1>
        ${free?`<label>挑選範例<select id="lab-unit">${areas.map(a=>`<optgroup label="${a.name}">${a.ids.map(k=>`<option value="${k}" ${k===id?'selected':''}>${k} · ${esc(units[k].title)}</option>`).join('')}</optgroup>`).join('')}</select></label>`:'<div id="milestones"></div>'}
      </div>
      <div class="classroom"><div class="paper mission">
        <div class="eyeline">${free?'範例 '+id:u.project?'獨立挑戰':'本課任務'}<span>${esc(u.topic)}</span></div>
        <p class="brief">${esc(u.task)}</p>
        ${u.project?'<details><summary>複習觀念</summary>':'<h2>先想一想</h2>'}
        <p>${esc(u.idea)}</p>${u.project?'</details>':''}
        <details><summary>看提示</summary><p>${esc(u.hint)}</p></details>
        <details class="reference"><summary>參考做法</summary>${StudioLab.reference(u)}</details>
      </div>
      <section id="workbench" class="paper" aria-label="互動實驗室"></section>
      <div class="stack review">
        ${free?'':quizPanel(u)}
        <section class="paper more-practice"><h2>換個條件再試</h2><p>${esc(u.experiment)}</p>
        ${!free && u.prior.length?`<div class="prior">建議先修　${u.prior.map(k=>link(k)).join('、')}</div>`:''}
        ${u.related?`<div class="prior related"><a class="link" href="${u.related.track}.html#learn/${u.related.id}">跨島延伸 · ${u.related.id} ${ic('arrow',15)}</a>${esc(u.related.description)}</div>`:''}
        <a class="link" href="${esc(z.url)}" target="_blank" rel="noopener noreferrer">${esc(z.reading)} ${ic('out',15)}</a>
        ${free?'<p>自由練習不計入進度，草稿與課堂分開保存。</p>':`<a class="link" href="#lab/${id}">${ic('code',16)} 用本題開啟自由練習</a>
        <a class="link" href="${planner(id)}">${ic('calendar',16)} 排到這一課</a>`}</section>
      </div></div>
      ${free?'':`<div id="complete" hidden><b>${ic('check')} ${id} 實作與觀察題都已完成</b>${follow}</div>
      <div class="lesson-nav">${before?`<a href="#learn/${before}">${ic('back',16)} ${before}　上一課</a>`:'<a href="#map">學習地圖</a>'}
        <a href="#catalog/${z.id}">本區課表</a>${follow}</div>`}`;
  if (free) {
    $('#lab-unit').onchange = e=>location.hash='lab/'+e.target.value;
  } else {
    function star() {
      const marked = unitState(id).star;
      $('#star').setAttribute('aria-pressed',String(marked));
      $('#star').innerHTML = ic('mark',17,marked?'currentColor':'none')+(marked?'已收藏':'收藏');
    }
    $('#star').onclick = ()=>{markUnit(id,{star:!unitState(id).star});star();};
    star();
    checkpoint(u);
    $('#answers').onclick = e=>{
      const button = e.target.closest('[data-answer]');
      if (!button) return;
      const ok = Number(button.dataset.answer)===u.quiz.answer;
      markUnit(id,{quiz:unitState(id).quiz||ok,missed:!ok});
      all('[data-answer]').forEach(b=>b.className='');
      button.className = ok?'correct':'retry';
      $('#why').textContent = (ok?'答對了。':'再試一次。')+u.quiz.why;
      checkpoint(u);
    };
  }
  const root = $('#workbench');
  unmount = StudioLab.mount({u,root,free,draftId:(free?'lab.':'learn.')+id,
    pass(){
      if (free || !root.isConnected) return;
      markUnit(id,{practice:true});
      checkpoint(u);
    }
  });
}
function route() {
  const [view,id] = location.hash.slice(1).split('/');
  const lesson = view==='learn' && ids.includes(id);
  const tab = lesson?'catalog':tabs.some(t=>t[0]===view)?view:'map';
  const sameMap = tab==='map' && $('.isle-map');
  if (!sameMap) {
    unmount?.(); unmount = null;
    Park.stop();
    main.replaceChildren();
    window.scrollTo(0,0);
    main.focus({preventScroll:true});
  } else if (view==='map') window.scrollTo(0,0);
  const title = lesson?units[id].title:tabs.find(t=>t[0]===tab)[1];
  document.title = (tab==='map'?'':title+' · ')+COURSE.name+' · CodeTree';
  $('#nav').innerHTML = tabs.map(([k,name,icon])=>`<a href="#${k}" ${tab===k?'aria-current="page"':''}>${ic(icon,17)}${name}</a>`).join('');
  const note = lesson && units[id].note || COURSE.note;
  $('#notelink').hidden = !note;
  if (note) $('#notelink').href = note;
  if (lesson) {
    progress.last = id;
    saveProgress();
    classroom(units[id],false);
  } else if (tab==='map') mapPage(view==='area'?id:null,view==='area');
  else if (tab==='catalog') catalog(id);
  else if (tab==='guide') guidePage(id);
  else if (tab==='lab') classroom(units[ids.includes(id)?id:COURSE.focus],true);
  else progressPage();
}
document.body.classList.add(track);
$('.backhome').innerHTML = COURSE.name+' '+ic('back',16);
$('#notelink').innerHTML = ic('note',16)+' 教材';
$('#planner').href = planner(track+'-all');
$('#pack').download = 'CodeTree-'+track+'.zip';
$('#pack').href = COURSE.pack?'data:application/zip;base64,'+COURSE.pack:'practice/CodeTree-'+track+'.zip';
$('.skip').onclick = e=>{e.preventDefault();main.focus();main.scrollIntoView();};
main.addEventListener('click',e=>{
  const a = e.target.closest('.station');
  if (a && location.hash===a.hash) mapPage(a.dataset.area,true);
});
window.addEventListener('hashchange',route);
window.addEventListener('pageshow',e=>{
  if (e.persisted && !blocked) {
    loadProgress();
    if ($('.isle-map')) { Park.stop();main.replaceChildren(); }
    route();
  }
});
route();
