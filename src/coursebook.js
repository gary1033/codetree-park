// The coursebook has its own progress. A station's case, quiz and schedule
// continue to use their original identifiers and independent completion rules.
const Courses=(()=>{
  const Plan=PythonPlan,T=Trails,U=DATA.coursebook,ids=Object.keys(U),levels=['入門','實作','進階','整合專題'];
  const {inline,tokens}=Classroom;
  const has=id=>typeof id==='string'&&Object.hasOwn(U,id);
  const trio=c=>['A','B','C'].map(s=>c+s).filter(has);
  const project=d=>'PR'+two(d.index+1);
  const region=id=>U[id].parent?T.homeOf(U[id].parent):T.lands[Number(id.slice(2))-1];
  const units=d=>[...d.codes.flatMap(trio),project(d)].filter(has);
  const finished=id=>state.courses[id]===3;
  const status=id=>['未開始','已答對觀念題','已通過改寫','已完成'][state.courses[id]||0];
  const totals=list=>list.filter(finished).length+' / '+list.length;
  const link=id=>'#learn/'+id;
  const catalog=d=>'#courses'+(d?'/'+d.key:'');
  const map=(d,c)=>'#map/'+d.id+(c?'/'+c:'');
  const icon=d=>`<canvas aria-hidden="true" width="198" height="162" data-islet="${d.index}"></canvas>`;
  const stamp=id=>`<span class="unit-stamp lv-${U[id].level}">${finished(id)?ic('check',14):''}${levels[U[id].level]}</span>`;
  const search=(id,q)=>{
    const u=U[id],c=u.parent,d=region(id);
    const searchable=[id,u.topic,u.title,u.term.name,u.term.text,u.lead,u.task,u.extension,...u.sections.flat(),u.worked.question,u.code,d.name,c&&T.label(c),c&&T.title(c)].join(' ').toLowerCase();
    return q.toLowerCase().split(/\s+/).every(k=>searchable.includes(k))
  };
  function valid(s){
    const x=s?.courses;
    return Plan.valid(s)&&(!s||s.courseLast===undefined||has(s.courseLast))&&
      (x===undefined||x!==null&&typeof x==='object'&&!Array.isArray(x)&&
       Object.entries(x).every(([id,n])=>has(id)&&[1,2,3].includes(n)))
  }
  function merge(s){
    for(const [id,n] of Object.entries(s.courses||{}))state.courses[id]=(state.courses[id]||0)|n;
    if(!state.courseLast&&s.courseLast)state.courseLast=s.courseLast
    if(!state.courseGoal&&s.courseGoal)state.courseGoal=s.courseGoal;
    if(!state.courseHours&&s.courseHours)state.courseHours=s.courseHours
  }
  function md(){
    const out=['## Python 分級課程','',totals(ids)+' 完成。觀念題和改寫各計一項。',''];
    if(!state.courseLast&&!state.courseGoal&&!Object.keys(state.courses).length)return out;
    if(state.courseGoal)out.push('[我的目標 · '+Plan.title(state.courseGoal)+']('+DATA.online+Plan.href(state.courseGoal)+')　·　每週 '+Plan.pace()+' 小時','');
    for(const d of T.lands){
      const list=itinerary(d);
      out.push('### '+d.name+'　'+totals(list),'');
      for(const id of list){
        const u=U[id];
        out.push('- ['+(finished(id)?'x':' ')+'] [['+u.noteLabel+'|'+id+' '+u.title+']]　'+status(id))
      }
      out.push('')
    }
    return out
  }
  function stats(){
    return `<div class="x-summary"><div>${ic('books',22)}<div><strong>Python 分級課程</strong>
      <small>課程 ${totals(ids.filter(k=>U[k].parent))}　整合專題 ${totals(ids.filter(k=>!U[k].parent))} · 觀念題答對並通過三組改寫測試即完成</small></div></div>
      <a class="button light" href="#courses">查看課表 ${ic('right',16)}</a></div>`
  }
  const districtLink=d=>`<a class="unit-enter" href="${catalog(d)}">${ic('books',16)}本區課表 <span>${units(d).length-1} 堂 ＋ 專題</span></a>`;
  function mapLink(){
    const {id,list}=nextLesson();
    const title=list.every(finished)?'重溫課程':state.courseLast||state.courseGoal?'繼續上課':'開始上課';
    return `<a class="unit-enter" href="#courses">${ic('books',17)}分級課表</a>
      <a class="unit-continue" href="${link(id)}" aria-label="${title}，${id} ${esc(U[id].title)}">${title}<span>${id}</span>${ic('arrow',16)}</a>`
  }
  const tally=d=>{const list=units(d);return [list.filter(finished).length,list.length]};
  const subtitle=d=>units(d).some(finished)?'分級進度 '+totals(units(d)):d.codes.length*3+' 堂 · 1 專題';
  function rungs(c,wide=false,active=''){
    const d=T.homeOf(c),list=trio(c),next=list.find(id=>!finished(id));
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
  function planActions(d){
    const target=state.courseGoal;
    return `<div class="unit-plan-nav">
      ${target?`<a href="${Plan.href(target)}">${ic('flag',16)}我的目標 · ${esc(Plan.title(target))}</a>`:''}
      ${(!d&&target==='all')||(d&&d.key===target)?'':`<a href="${Plan.href(d?.key||'all')}">${ic('calendar',16)}${d?'排本區與先修課':'排全部大區'} · 每週 ${Plan.pace()} 小時</a>`}
      ${d&&project(d)!==target?`<a href="${Plan.href(project(d))}">${ic('route',16)}只排專題「${esc(U[project(d)].topic)}」與先修課</a>`:''}
      <a href="#terms${d?'/'+d.key:''}">${ic('book',16)}${d?'本區名詞':'名詞速查'}</a>
      <button data-get-coursebook>${ic('download',16)}下載 Python 練習包</button></div>`
  }
  function islandShelf(){
    return T.lands.map(d=>{
      const list=units(d),n=list.filter(finished).length;
      return `<a class="unit-isle" href="${catalog(d)}">${icon(d)}
        <div><small>大區 ${two(d.index+1)}　·　${list.length-1} 堂 ＋ 專題</small><h3>${esc(d.name)} ${ic('right',17)}</h3>
        <p>${esc(d.parts.map(p=>p.name).join('、'))}</p><div><progress max="${list.length}" value="${n}"></progress> ${totals(list)}</div></div>
      </a>`
    }).join('')
  }
  function tile(id){
    const u=U[id];
    return `<a class="unit-tile" href="${link(id)}" data-unit="${id}">
       <div>${stamp(id)} <small>${id}</small> ${ic('right',16)}</div>
       <strong>${esc(u.title)}</strong><small>${status(id)}</small></a>`
  }
  function grid(d,ok){
    const parts=d.parts.map((p,i)=>{
      const rows=p.codes.map(c=>{
        const list=trio(c).filter(ok);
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
    document.title=(d?d.name+' · ':'')+'Python 分級課表 · CodeTree';
    return `<div class="unit-book" data-collection="${d?.key||''}">
      <nav class="unit-breadcrumb"><a href="#map">${ic('back',16)}Python 地圖</a>${d?'<a href="#courses">全部大區</a>':''}${rootNote(DATA.courseIndex,'課程筆記')}</nav>
      <header class="unit-hero">
        ${icon(d||T.lands[0])}
        <div><div class="unit-kicker">PYTHON　/　${d?'第 '+two(d.index+1)+' 區':'18 個大區'}　·　已完成 ${totals(list)}</div>
        <h1 class="zh">${d?esc(d.name):'Python 分級課表'}</h1>
        <p>${d?esc(d.about):'252 堂課從入門、實作走到進階，每個大區最後有一份整合專題。挑選一個方向，或從語言基礎開始。'}</p></div>
        ${resume(d)}
      </header>
      ${planActions(d)}
      <div class="unit-controls">
        <label>${ic('search',18)}<input id="unit-search" type="search" placeholder="搜尋課名、名詞、程式碼" aria-label="搜尋分級課和專題"></label>
        <select aria-label="選擇大區" id="unit-region"><option value="">全部大區</option>${T.lands.map(l=>`<option value="${l.key}" ${l===d?'selected':''}>${two(l.index+1)}　${esc(l.name)}</option>`).join('')}</select>
        <select aria-label="選擇程度" id="unit-level"><option value="">全部程度</option>${levels.map((s,i)=>`<option value="${i}">${s}</option>`).join('')}</select>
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
    if(key==='search'&&searchTerm){try{field.value=decodeURIComponent(searchTerm)}catch{}}
    const initial=history.state?.bookFilter;
    if(initial){field.value=initial.q;byLevel.value=initial.level;pending.checked=initial.pending;region.value=initial.key}
    function fill(){
      const q=field.value.trim(),level=byLevel.value,d=T.getLand(region.value);
      history.replaceState({bookFilter:{q,level,pending:pending.checked,key:region.value}},'',catalog(d));
      const matches=new Set((d?units(d):ids).filter(id=>(!pending.checked||!finished(id))&&(!level||U[id].level===Number(level))&&(!q||search(id,q))));
      reset.hidden=!(q||level||pending.checked);
      const compact=!d&&reset.hidden;
      $('#unit-summary').textContent=compact?'選一座島，展開分級課表':matches.size+' 筆課程與專題';
      box.className=compact?'unit-islands':'';
      box.innerHTML=compact?islandShelf():!matches.size?'<p class="unit-empty">找不到符合條件的課程。換個關鍵字，或放寬大區和程度限制。</p>':
        (d?[d]:T.lands).map(l=>grid(l,id=>matches.has(id))).join('');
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
    document.title='Python 名詞速查 · CodeTree';
    return `<div class="unit-book" data-dictionary>
      <nav class="unit-breadcrumb"><a href="#courses">${ic('back',16)}分級課表</a><a href="#map">${ic('compass',16)}Python 地圖</a></nav>
      <header class="unit-hero">
        ${icon(d||T.lands[0])}
        <div><div class="unit-kicker">PYTHON　/　${T.lands.length} 個大區　·　${ids.length} 則解說</div>
        <h1 class="zh">名詞速查</h1>
        <p>打開名詞看小例子，點課名就能動手試。可以輸入中文、英文、語法或課號。</p></div>
      </header>
      <div class="unit-controls term-controls">
        <label>${ic('search',18)}<input id="term-search" type="search" placeholder="試試看「閉包」、「BFS」或「PE34C」" aria-label="查詢名詞與課號"></label>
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

  function prereqs(u,d){
    const jumps=u.prior.map(id=>`<a href="${link(id)}">${finished(id)?ic('check',15):''}${id} ${esc(U[id].title)}</a>`).join('');
    return `<div class="unit-prior"><div><strong>${ic('tree',16)}${u.parent?'建議先修':'先練過這幾題'}</strong>
      ${jumps||'<span>從這一堂開始即可。</span>'}</div>
      <div class="unit-plan-nav"><a href="${Plan.href(u.id)}">${ic('calendar',16)}排到這一課的完整路線</a>
      ${state.courseGoal&&state.courseGoal!==u.id?`<a href="${Plan.href(state.courseGoal)}">${ic('flag',16)}我的目標 · ${esc(Plan.title(state.courseGoal))}</a>`:''}</div></div>`
  }
  function annotated(u){
    const lines=u.code.trimEnd().split('\n');
    let offset=0;
    return u.steps.map(([end,description],i)=>{
      const start=offset+1;
      const code=lines.slice(offset,end).map((l,j)=>`<span class="unit-src"><i aria-hidden="true">${j+start}</i><span>${tokens(l,'')}</span></span>`).join('');
      offset=end;
      return `<div class="unit-step"><pre><code>${code}</code></pre><p><b>${two(i+1)}</b>${inline(description)}</p></div>`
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
           rows="${Math.max(1,expected.split('\n').length)}" placeholder="依照 print 的格式填寫"></textarea></div>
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
    const prepare=PythonReplay.mount(el,record,()=>v,tokens,inline,index=>{v=index;prepare()});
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
        <details><summary>需要提示</summary><p>${inline(u.tip)}</p></details>`:''}
    </div><div id="playground"></div>
    ${task?`<details class="unit-answer"><summary>展開參考解法與推導</summary><p>${inline(u.why)}</p>
      <button class="text-action" data-unit-download>${ic('download',16)}下載解答 .py</button><pre><code>${esc(u.solution)}</code></pre></details>`:''}`
  }
  function more(d,c){
    const parent=k=>{
      const l=DATA.lessons[k],video=l.video,r=R[l.reading.ref];
      return `<div class="unit-read"><a href="${T.href(k)}">${ic('books',16)}${k} · ${esc(l.name)} ${ic('right',15)}</a>
        <a href="${T.href(k)}/project">${ic('edit',16)}延伸實作 · ${esc(l.guide.demo.title)} ${ic('right',15)}</a>
        <a target="_blank" rel="noopener noreferrer" href="${esc(l.guide.reference[1])}">${ic('book',16)}${esc(l.guide.reference[0])} ${ic('out',13)}</a>
        <a target="_blank" rel="noopener noreferrer" href="${esc(r.url)}">${ic('book',16)}${esc(r.title)} ${ic('out',13)}</a>
        <a target="_blank" rel="noopener noreferrer" href="https://www.youtube.com/watch?v=${video[0]}">${ic('play',16)}${esc(video[1])} · ${esc(video[2])} ${ic('out',13)}</a><small>${esc(video[3])}</small></div>`
    };
    return `<details class="unit-more"><summary>延伸案例、實作、教材與影片</summary>${(c?[c]:d.codes).map(parent).join('')}</details>`
  }
  function lesson(u){
    const {id,parent:c,quiz}=u,d=region(id),goal=Plan.current(),onPlan=goal.includes(id);
    const list=onPlan?goal:itinerary(d),i=list.indexOf(id);
    const step=(k,desc,button)=>k?`<a class="unit-pager" href="${link(k)}"><small>${desc} · ${k}</small>
      <strong>${esc(U[k].title)} ${ic(button?'arrow':'back',17)}</strong></a>`:`<a class="unit-pager" href="${catalog(d)}">回到本區課表 ${ic('books',16)}</a>`;
    const back=step(list[i-1],'上一堂',false);
    const ahead=i===list.length-1?`<a class="unit-pager" href="${onPlan?Plan.href(state.courseGoal):'#courses'}">${onPlan?'查看目標進度':'探索其他大區'} ${ic('compass')}</a>`:step(list[i+1],'下一堂',true);
    document.title=id+' '+u.title+' · Python · CodeTree';
    return `<article class="unit-book" data-current-unit="${id}">
      <nav class="unit-breadcrumb"><a href="#courses">${ic('back',16)}分級課表</a>
        <a href="${catalog(d)}">${two(d.index+1)}　${esc(d.name)}</a>
        <a href="${map(d,c)}">${ic('compass',16)}回地圖</a>${rootNote(u.uri,'本課筆記')}</nav>
      <header class="unit-hero">
        ${icon(d)}<div><div class="unit-kicker">${stamp(id)} <span>${id}　/　${esc(c?u.topic:d.name)}</span><span>${onPlan?'目標':'本區'}第 ${i+1} / ${list.length} 堂</span><span>${u.minutes} 分</span></div>
        <h1 class="zh">${esc(u.title)}</h1><p>${inline(u.lead)}</p></div>
        <div class="unit-actions"><a href="${link(id)}/run" class="button primary" data-pick-mode="run">${ic('play',17)}執行範例</a>
        <a href="${link(id)}/task" class="button light" data-pick-mode="task">${ic('edit',16)}挑戰改寫</a></div>
      </header>
      ${c?rungs(c,true,id):`<section class="unit-milestones"><h2>專題驗收</h2><ol>${u.milestones.map(m=>`<li>${inline(m)}</li>`).join('')}</ol></section>`}
      ${prereqs(u,d)}
      <section class="unit-lesson">
        <h2><small>01</small>理解原理</h2>
        <aside class="unit-term">
          <div><h3>${esc(u.term.name)}</h3><a href="#terms">${ic('search',15)}名詞速查</a></div>
          ${termText(u)}
        </aside>
        <div class="unit-columns">${u.sections.map(([t,p])=>`<div><h3>${inline(t)}</h3><p>${inline(p)}</p></div>`).join('')}</div>
        <aside class="unit-trap"><b>${ic('info',17)}容易出錯的地方</b><p>${inline(u.error)}</p></aside>
      </section>
      <section class="unit-lesson">
        <h2><small>02</small>逐段讀程式</h2>
        <div class="unit-walk">${annotated(u)}</div>
        ${prediction(u)}
        ${PythonReplay.render({knob:"原始範例測資",inputs:u.inputs,showInput:true},c||id)}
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
      ${more(d,c)}
      <div role="status" id="unit-credits"></div>
      <nav class="unit-turn" aria-label="本區學習順序">${back}${ahead}</nav>
    </article>`
  }
  function teach(el){
    const id=el.dataset.currentUnit,u=U[id];
    state.courseLast=id;save();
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
        ProgramLab.standalone($('#playground'),task?id+'-task':id,record);
        if(task)$('[data-unit-download]').onclick=()=>download(u.solution,id+'-answer.py','text/plain;charset=utf-8')
      }
      if(remember)history.replaceState(null,'',link(id)+'/'+mode);
      if(scroll)$('#unit-practice').scrollIntoView({block:'start'})
    }
    el.querySelectorAll('[data-pick-mode],[data-mode-unit]').forEach(b=>b.onclick=e=>{
      if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
      e.preventDefault();
      setMode(b.dataset.modeUnit||b.dataset.pickMode,true,true)
    });
    const mode=location.hash.split('/')[2];
    setMode(mode==='task'?'task':'run',mode==='run'||mode==='task',false);
    if(mode==='predict')$('#unit-predict')?.scrollIntoView({block:'start'});
    if(mode==='replay'){
      el.querySelector('.replay').open=true;
      el.querySelector('.replay').scrollIntoView({block:'start'})
    }
    drawIsles()
  }
  function page(p,arg){
    if(p==='learn'&&has(arg))return lesson(U[arg]);
    if(p==='terms')return dictionary(T.getLand(arg));
    if(p==='path'&&Plan.validGoal(arg))return Plan.page(arg);
    return overview(T.getLand(arg))
  }
  function mount(){
    const el=$('.unit-book');
    if(el.dataset.currentUnit)teach(el);
    else if(el.hasAttribute('data-dictionary'))mountDictionary();
    else if(el.dataset.plan){drawIsles();Plan.mount(el)}
    else {
      shelves(el);
      el.querySelector('[data-get-coursebook]').onclick=()=>{
        download(Uint8Array.from(atob(DATA.coursePack),c=>c.charCodeAt(0)),'CodeTree-python-coursebook.zip','application/zip')
      }
    }
  }
  return {page,mount,valid,merge,md,stats,districtLink,mapLink,subtitle,tally,rungs,find}
})();
