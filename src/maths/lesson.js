let originTag='',desks={},currentDesk=null;
function routeOrigin(){
  const parts=originTag.split('/');
  if(!own(C,parts[2]))return '';
  const id=parts[2],suffix=parts.slice(3).join('/');
  return `<div class="return-bar"><a href="${esc(courseLink(id,suffix))}">${ic('back',17)}回到 ${label(id)} · ${id} ${esc(C[id].title)}</a>
  <a href="#plan/${id}">排到原課程 ${ic('calendar',17)}</a></div>`
}
const choice=(q,kind)=>`<section class="ask" data-kind="${kind}"><div class="eyebrow">${kind==='idea'?'觀念檢查':'推導檢查'} · 三選一</div>
  <h3>${esc(q.q)}</h3><div class="choices">${q.options.map((answer,i)=>`<button data-answer="${i}"><b>${'ABC'[i]}</b>${esc(answer)}</button>`).join('')}</div>
  <div role="status" class="reason"></div></section>`;
function formula(u){
  return `<div class="derive">
    ${u.steps.map(([math,why],i)=>`<div class="eq" ${i?'hidden':''}>
      <span>${i+1}</span><div><div class="math-line" lang="zh-Hant">${esc(math)}</div><p>${esc(why)}</p></div></div>`).join('')}
    <div class="actions">
      <button id="next-step" class="button primary">下一步 ${ic('arrow',15)}</button>
      <button class="link" id="show-steps">展開所有推導</button>
      <span id="step-label" role="status">1 / ${u.steps.length}</span>
    </div></div>`
}
function project(u){
  if(!u.milestones.length)return '';
  return `<section class="sheet" id="project"><h2>${ic('flag',20)} 專題交付</h2>
    <p>網頁測資驗證核心計算。請另外交付作品、核對紀錄與延伸分析，確認實際完成後逐一勾選。</p>
    <div class="test-ideas">
      <h3>專題測試 · ${u.scenarios.length+4} 組</h3>
      <p>在編輯器可一次跑完。先預測新情境的輸出，再展開說明或帶到實驗室。</p>
      ${u.scenarios.map((t,i)=>`<article><div><strong>${i+5} · ${esc(t.title)}</strong>
        <span>輸入 <code>${esc(t.stdin)}</code></span></div>
        <button type="button" class="button light" data-scenario="${i}" aria-label="用${esc(t.title)}的測資做實驗">載入實驗 ${ic('arrow',14)}</button>
        <details><summary>核對輸出與理由</summary><p><code>${esc(t.stdout)}</code>　${esc(t.why)}</p></details></article>`).join('')}
    </div>
    ${u.milestones.map((line,i)=>`<label class="milestone"><input type="checkbox" data-item="${i}" ${(state.projects[u.id]||0)&(1<<i)?'checked':''}>
      <span><b>${['完成作品','獨立驗證','延伸挑戰'][i]}</b>${esc(line)}</span></label>`).join('')}
    <label class="worknote">實作紀錄<textarea id="worknote" maxlength="4096" rows="4" placeholder="檔名、反例、測試結果，以及下一步要改進的地方。">${esc(state.memo[u.id]||'')}</textarea></label>
    <button id="export-project" class="button light">${ic('download',17)} 下載專題紀錄</button>
  </section>`
}
function creditLine(u){
  const flags=state.badges[u.id]||0;
  return Object.keys(skills).map(k=>`<a href="${mathLink(u.id,(k==='idea'||k==='proof')?'quiz':languages.includes(k)?'task':k,languages.includes(k)?k:'')}" class="${flags&bits[k]?'achieved':''}">${flags&bits[k]?ic('check',14):'○'} ${skills[k]}</a>`).join('')+
    (u.milestones.length?`<a href="${mathLink(u.id,'project')}" class="${state.projects[u.id]===7?'achieved':''}">交付 ${[1,2,4].filter(bit=>(state.projects[u.id]||0)&bit).length}/3</a>`:'')
}
function refreshUnit(id){
  if($('#credits')?.dataset.unit!==id)return;
  $('#credits').innerHTML=creditLine(U[id]);
  $('#done-unit').textContent=done(id)?'本課已完成':'完成觀念、推導、實驗，並通過任一語言的挑戰'+(U[id].milestones.length?'與三項專題交付':'');
}
function lesson(u,lang){
  const zone=findRegion(u.area),index=zone.ids.indexOf(u.id);
  const targets=courseKeys.filter(k=>C[k].math.includes(u.id)),tail=keys.filter(k=>U[k].prior.includes(u.id));
  const next=zone.ids[index+1],prev=zone.ids[index-1];
  const favorite=state.stars.includes(u.id);
  return `${routeOrigin()}<div class="trailhead"><a href="#area/${u.area}">${ic('back',16)} ${zone.name}</a>
    <a href="#map/${u.area}">地圖</a><a href="#catalog/${u.area}">課表</a>${note(u.uri)}
    <button class="link" id="star" aria-pressed="${favorite}">${favorite?'★ 已收藏':'☆ 收藏'}</button>
  </div>
  <div class="lesson-title">
    <div><div class="eyebrow">${u.id}　/　${u.topic}　·　${levels[u.level]}　·　${u.minutes} 分</div><h1>${esc(u.title)}</h1>
    <p>${esc(u.lead)}</p></div>${island(+u.area-1)}</div>
  <div class="bridge-list"><b>建議先修</b>${u.prior.map(k=>`<a href="${mathLink(k)}">${done(k)?'✓ ':''}${esc(U[k].title)}</a>`).join('')||'這堂可以直接開始。'}
    <a href="#plan/${u.id}">${ic('calendar',15)} 排到這一課</a></div>
  <div id="credits" data-unit="${u.id}">${creditLine(u)}</div>
  <div class="lesson-grid">
    <article class="sheet reading" id="read">
      <h2><span>01</span>先讀懂問題</h2><p class="teach">${esc(u.teach)}</p>
      <div class="assume"><strong>條件與符號</strong>${esc(u.assume)}</div>
      <h2 id="proof"><span>02</span>一步步推導</h2>${formula(u)}
      <div class="example"><strong>跟著算一次</strong>${esc(u.example)}</div>
      <div class="trap"><strong>容易出錯的地方</strong>${esc(u.trap)}</div>
      <details class="guide-inline"><summary>${u.group?'方向速查與延伸練習':'整理本區三個方向的重點'}</summary>
        ${Object.values(MATH.guides).filter(g=>u.group?+g.key===u.group:g.area===u.area).map(g=>`
          <div class="guide-snippet"><h3>${esc(g.topic)}</h3>${guideBody(g)}</div>`).join('')}
        <a class="link" href="#guide/${u.area}">查看本區的速查表 ${ic('arrow',16)}</a>
      </details>
    </article>
    <aside id="lab" class="sheet experiment-box"><h2><span>03</span>互動實驗</h2>${experiment(u)}</aside>
  </div>
  <section class="sheet" id="quiz"><h2><span>04</span>檢查理解</h2><div class="two-tests">
    ${choice(u.questions[0],'idea')}${choice(u.questions[1],'proof')}</div></section>
  <section class="sheet code-room" id="work">
    <div class="code-title"><h2><span>05</span>同一題，兩種語言</h2>
      <div class="language" role="group" aria-label="選擇實作語言">${languages.map(t=>`<button data-lang="${t}" aria-pressed="${lang===t}">${tracks[t]}</button>`).join('')}</div>
    </div>
    <div class="code-format"><strong>輸入</strong>用空白分開整數，依序為 ${esc(formatParams(u))}。<br>
     <strong>輸出</strong>${esc(u.result)}。只輸出一個數值。<br>
     <small>容許絕對誤差 5×10⁻¹¹ 或相對誤差 5×10⁻¹⁰。數值相同仍須自行檢查計算過程。</small></div>
    <div class="actions practice-bar">
      <div class="language" role="group" aria-label="選擇程式模式"><button data-code="run">執行範例</button><button data-code="task">動手挑戰</button></div>
      <button id="use-point" class="link">${ic('down',16)} 載入實驗測資</button>
      <button id="see-both" class="link" aria-expanded="false">${ic('code',16)} 雙語對照</button></div>
    <div id="side-by-side" hidden>${languages.map(t=>`<div><strong>${tracks[t]} · 參考解</strong><pre tabindex="0">${esc(u.code[t])}</pre></div>`).join('')}</div>
    <div id="task-state" role="status"></div>
    <div id="playground"></div>
  </section>
  ${project(u)}
  <div class="cols"><section class="sheet"><h2>把數學用回程式</h2>
    <p>${targets.length?'這些課直接用到本題的數學。':'本區的相關應用'}</p>${(targets.length?targets.slice(0,6):coursesFor(zone)).map(k=>row(k)).join('')}
    ${targets.length>6?`<details><summary>其他 ${targets.length-6} 堂</summary>${targets.slice(6).map(k=>row(k)).join('')}</details>`:''}</section>
    <section class="sheet"><h2>接下來可以學</h2>
      ${tail.length?tail.slice(0,4).map(k=>row(k)).join(''):`<p>完成這次專題後，可回顧 ${zone.name} 的其他分支。</p>`}
      <details><summary>本區延伸影音與閱讀</summary>${sources(u.area)}</details></section></div>
  <div class="exit-line"><a href="${prev?mathLink(prev):'#area/'+zone.id}">${ic('back',15)} ${prev?'上一課':'本區課表'}</a>
    <span id="done-unit" role="status"></span>
    <a class="button primary" href="${next?mathLink(next):'#map/'+zone.id}">${next?'下一課 '+next:'回地圖'} ${ic('arrow',15)}</a></div>`
}
const formatParams=u=>u.params.map(p=>p.var+' '+p.label+'（'+p.lo+'～'+p.hi+'）').join('、');
function bindReading(u){
  const eq=all('.eq');
  let visible=1;
  function reveal(n){
    visible=n;
    eq.forEach((el,i)=>el.hidden=i>=n);
    $('#next-step').hidden=n>=eq.length;
    $('#show-steps').textContent=n===eq.length?'重新推導':'展開所有推導';
    $('#step-label').textContent=visible+' / '+eq.length
  }
  $('#next-step').onclick=()=>reveal(visible+1);
  $('#show-steps').onclick=()=>reveal(visible===eq.length?1:eq.length);
  $('#star').onclick=e=>{
    const active=!state.stars.includes(u.id);
    state.stars=active?[...state.stars,u.id]:state.stars.filter(k=>k!==u.id);
    e.currentTarget.setAttribute('aria-pressed',String(active));e.currentTarget.textContent=active?'★ 已收藏':'☆ 收藏';save()
  };
  all('.ask').forEach((el,i)=>{
    const q=u.questions[i];
    el.querySelectorAll('[data-answer]').forEach(button=>button.onclick=()=>{
      const yes=+button.dataset.answer===q.answer;
      el.querySelectorAll('[data-answer]').forEach(b=>b.removeAttribute('data-right'));
      button.dataset.right=yes;
      el.querySelector('.reason').textContent=(yes?'答對了。':'再想一想。')+q.why;
      mark(u.id,el.dataset.kind,yes)
    })
  });
  if(!u.milestones.length)return;
  all('[data-item]').forEach(b=>b.onchange=()=>{
    state.projects[u.id]=all('[data-item]:checked').reduce((n,v)=>n+(1<<v.dataset.item),0);save();refreshUnit(u.id)
  });
  $('#worknote').oninput=e=>{state.memo[u.id]=e.target.value;save()};
  $('#export-project').onclick=()=>{
    const text=['# '+u.id+' '+u.title,'',u.lead,'',...u.milestones.map((s,i)=>'- ['+((state.projects[u.id]||0)&(1<<i)?'x':' ')+'] '+s),
      '','## 追加測資與觀察','',...u.scenarios.flatMap(t=>['- '+t.title+'　輸入 '+t.stdin+'　預期 '+t.stdout,'  - 觀察與解釋　']),
      '','## 實作紀錄','',state.memo[u.id]||'','',...languages.map(t=>'- '+tracks[t]+' '+((state.badges[u.id]||0)&bits[t]?'已通過三組課堂測資':'待驗證'))];
    download(text.join('\n'),u.id+'-project.md','text/markdown;charset=utf-8')
  }
}
function bindDesk(u,initial,mode){
  let language=initial,kind=mode==='task'?'task':'run';
  function mount(remember){
    currentDesk?.lab.detach();
    const desk=currentDesk=desks[language]??=makeDesk(language);
    const task=kind==='task',target=language;
    const prompt=task?'補完 solve 函式，按「跑 3 組」核對挑戰。加測第 4 組可另外檢查。':'先跑範例，再切換「動手挑戰」自行實作。兩種模式分開保存草稿。';
    $('#task-state').textContent=prompt;
    all('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===language)));
    all('[data-code]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.code===kind)));
    if(remember)history.replaceState(null,'',mathLink(u.id,kind,language));
    desk.lab.standalone($('#playground'),u.id+'-'+language+'-'+kind,{
      knob:'整數',editor:{code:(task?u.stub:u.code)[language],format:formatParams(u)},challenge:task,
      inputs:u.inputs.slice(0,3),cases:u.answers.slice(0,3).map(v=>[v]),compare:sameNumber,
      extra:{stdin:u.inputs[3],stdout:u.answers[3],why:MathWork(u,coords(u.inputs[3])).slice(1).join(' ')},
      suite:u.scenarios?[...u.inputs.map((stdin,i)=>({
        stdin,stdout:u.answers[i],title:i===3?'加測':'課堂 '+(i+1),why:MathWork(u,coords(stdin)).slice(1).join(' ')
      })),...u.scenarios]:null,
      onBatch(ok,entries){
        if(!task||!entries.length||$('#credits')?.dataset.unit!==u.id||currentDesk!==desk||kind!=='task')return;
        if(!ok&&entries.some(({result:r})=>r.fault||!['compile','link','run'].includes(r.phase)))return;
        mark(u.id,target,ok);
        $('#task-state').textContent=ok?tracks[target]+' 挑戰已通過三組。再試第四組，並說明你的解法為什麼在範圍內成立。':
          '尚未通過。先檢查第一個失敗的輸入與錯誤訊息，修改後再跑三組。'
      }
    })
  }
  all('[data-lang]').forEach(b=>b.onclick=()=>{
    if(language===b.dataset.lang)return;
    language=state.language=b.dataset.lang;save();mount(true)
  });
  all('[data-code]').forEach(b=>b.onclick=()=>{
    if(kind===b.dataset.code)return;
    kind=b.dataset.code;mount(true)
  });
  $('#see-both').onclick=e=>{
    $('#side-by-side').hidden=!$('#side-by-side').hidden;
    e.currentTarget.setAttribute('aria-expanded',String(!$('#side-by-side').hidden))
  };
  $('#use-point').onclick=()=>{
    const el=$('#program-stdin');
    if(el.disabled){say('程式執行中，請等這次結束再載入。');return}
    el.value=currentPoint(u).join(' ');el.dispatchEvent(new Event('input',{bubbles:true}));
    say('已載入實驗測資 '+el.value)
  };
  $('#to-editor').onclick=()=>{$('#use-point').click();$('#work').scrollIntoView()};
  mount(false)
}
function bindUnit(u,page,lang){
  state.last=u.id;save();refreshUnit(u.id);bindReading(u);
  bindDesk(u,lang,page);
  const dispose=bindExperiment(u);
  if(page!=='read'){
    if(page==='proof')$('#show-steps').click();
    const target=page==='task'||page==='run'?'work':page;
    requestAnimationFrame(()=>{if($('#credits')?.dataset.unit===u.id)$('#'+target)?.scrollIntoView()})
  }
  return ()=>{currentDesk?.lab.detach();dispose?.()}
}
