function inspect(s,id,trail=[]){
  const n=GitLab.node(s,id),dialog=$('#snapshot');
  const parents=n.parents.map(k=>GitLab.node(s,k));
  const keys=GitLab.names(n.tree,...parents.map(p=>p.tree));
  const value=v=>v===undefined?'<span class="dash">未收錄</span>':esc(v);
  const rows=keys.map(k=>{
    const last=n.tree[k],changed=parents.some(p=>p.tree[k]!==last);
    return `<tr><th scope="row">${esc(k)}</th>${parents.map(p=>`<td>${value(p.tree[k])}</td>`).join('')}
      <td class="${changed?'changed':''}">${value(last)}</td></tr>`
  }).join('');
  dialog.innerHTML=`<div class="row"><h2 id="snap-title">C${id} 檔案快照</h2>
      <button type="button" class="iconbtn" data-dismiss aria-label="關閉快照">${ic('close')}</button></div>
    <p><b>${esc(n.message)}</b></p>
    <div class="snap-refs">${GitLab.labels(s,id).map(k=>`<code>${esc(k)}</code>`).join('')}</div>
    <p>${!parents.length?'這是第一筆提交，沒有父提交。':parents.length===2?
      '這一站合併了兩條歷史。點父提交可回看合併前的快照。':'點父提交可回看上一版。'}</p>
    <table class="versions snapshot-files"><thead><tr><th scope="col">檔案</th>
      ${parents.map(p=>`<th scope="col"><button class="link" data-parent="${p.id}" title="${esc(p.message)}">父提交 C${p.id}</button></th>`).join('')}
      <th scope="col">${parents.length===2?'合併後':'本版'} C${id}</th></tr></thead>
      <tbody>${rows||`<tr><td colspan="${parents.length+2}">空快照</td></tr>`}</tbody>
    </table>
    ${parents.length?'<div class="version-key"><span>底色表示與至少一個父提交不同</span></div>':''}
    <div class="snapshot-back">${trail.length?`<button class="link" data-return>${ic('back',16)} 回到 C${trail.at(-1)}</button>`:''}
      <span>查看快照不會移動 HEAD</span></div>`;
  dialog.onclick=e=>{
    const b=e.target.closest('button');
    if(b?.dataset.parent)inspect(s,+b.dataset.parent,[...trail,id]);
    else if(b?.hasAttribute('data-return'))inspect(s,trail.at(-1),trail.slice(0,-1))
  };
  if(!dialog.open)dialog.showModal();
  else dialog.querySelector('[data-dismiss]').focus({preventScroll:true});
  dialog.scrollTop=0
}
function fileView(s,free){
  const base=GitLab.tree(s),keys=GitLab.names(s.work,s.index,base);
  if(!keys.length)return '<p class="blank">目前資料夾是空的。可以複製範例倉庫，或在自由練習新增檔案。</p>';
  const cell=(value,changed)=>`<td class="${changed?'changed':''}">${value===undefined?'<span class="dash" aria-label="沒有檔案">—</span>':esc(value)}</td>`;
  return `<table class="versions"><thead><tr><th scope="col">檔案</th><th scope="col">工作目錄</th>
    <th scope="col">暫存區</th><th scope="col">HEAD</th></tr></thead>
    <tbody>${keys.map(k=>{
      const unresolved=s.pending?.unresolved.includes(k);
      const flags=GitLab.codes(s,k),ignored=GitLab.ignored(s,k);
      return `<tr><th scope="row">${free?`<button data-edit="${esc(k)}">${esc(k)} ${ic('edit',13)}</button>`:esc(k)}
        ${s.branch&&ignored?'<small>已忽略</small>':s.branch&&flags?`<small>${flags==='??'?'未追蹤':esc(flags.replaceAll(' ','·'))}</small>`:''}</th>
        ${cell(s.work[k],!ignored&&!!s.branch&&s.work[k]!==s.index[k])}
        ${cell(unresolved?'待解決':s.index[k],unresolved||s.index[k]!==base[k])}${cell(base[k],false)}</tr>`
    }).join('')}</tbody></table>`
}
function repositoryView(s,free){
  const id=GitLab.head(s),pending=s.pending;
  const status=pending?pending.unresolved.length?'衝突待解':'等待合併提交':s.branch?'目前分支':'尚未初始化';
  return `<div class="state-title"><h2>${ic('fork',20)} 練習庫</h2>
    <span>${status} ${s.branch?`<b>${esc(s.branch)}</b>`:''} ${id?'· C'+id:''}</span></div>
    ${pending?`<p class="warning">${pending.unresolved.length?'先整理 '+esc(pending.unresolved.join('、'))+' 的衝突，再用 git add 標記已解決。':'衝突已處理。確認暫存內容後，還需要提交。'}</p>`:''}
    ${fileView(s,free)}
    <div class="version-key"><span>底色標示與右欄不同的內容</span>${free?`<button class="link" data-new>${ic('add',15)} 新增檔案</button>`:''}</div>
    <details class="explain"><summary>這三欄怎麼看？</summary>
      <p>工作目錄是編輯器裡的檔案，暫存區是準備提交的版本，HEAD 是目前的提交。橫線表示這裡沒有該檔案。表內狀態碼用「·」顯示空白欄。</p>
      <p><code>git add</code> 把工作目錄的內容放進暫存區，<code>git commit</code> 把暫存區記成一筆新提交。</p>
    </details>
    ${s.stash.length?`<div class="stash-note">暫存工作 ${s.stash.length} 筆　${esc(s.stash[0].message)}</div>`:''}`
}
function remoteView(s){
  if(!s.remote)return '';
  const chips=refs=>Object.entries(refs).map(([name,n])=>`<code>${esc(name)} → C${n}</code>`).join(' ');
  return `<div class="remote-state"><b>模擬遠端 · origin</b>${chips(s.remote.refs)}${chips(s.remote.tags)}
    <small>${s.upstream[s.branch]?'目前上游為 '+esc(s.upstream[s.branch])+'。':''}上圖的 origin/… 是本機上次得知的位置。</small></div>`
}

const samples=[
  ['first','初次提交後'],['blank','空資料夾'],['twice','暫存後又改檔'],['diverged','兩條分支'],
  ['split','合併前'],['conflict','解決衝突'],['online','團隊專案'],['behind','遠端有更新'],['rejected','推送被拒絕']
];
const sessions=new Map();
function sessionFor(name,u){
  const key=u?.id||'lab/'+name;
  if(!sessions.has(key)){
    const s={repo:GitLab.setup(scenes[name]),records:[],undo:[],history:[]};
    if(u){
      const count=unitState(u.id).step;
      for(const step of u.steps.slice(0,count)){
        const r=GitLab.run(s.repo,step.action);
        s.undo.push({repo:s.repo,size:s.records.length});
        s.repo=r.repo;s.records.push({...r,raw:step.action})
      }
    }
    sessions.set(key,s)
  }
  return sessions.get(key)
}

function classroom(u,sample){
  const free=!u,scene=u?.scene||sample,session=sessionFor(scene,u);
  const area=u&&region(u.area),num=u?ids.indexOf(u.id):0;
  let cursor=session.history.length,hint=false;
  const current=()=>u?.steps[unitState(u.id).step];
  const links=u?u.docs.map(key=>`<a href="${guide[key].url}" target="_blank" rel="noopener noreferrer">${guide[key].url.split('/').at(-1)} ${ic('out',14)}</a>`).join(''):'';
  main.innerHTML=`
    ${free?`<div class="page-title"><div><h1>自由練習</h1>
      <p>在模擬版本庫嘗試指令。可以切換情境、返回上一步，也可以編輯檔案。</p></div>
      <label>練習情境<select id="scene">${samples.map(([k,name])=>`<option value="${k}" ${scene===k?'selected':''}>${name}</option>`).join('')}</select></label>
    </div>`:`<div class="crumbs">
      <a href="#area/${u.area}">${ic('back',16)} ${area.name}</a><span>${u.project?'實作挑戰':'引導課'} · ${u.id} · ${u.minutes} 分鐘</span>
      <button id="bookmark" aria-pressed="${unitState(u.id).star}">${ic('mark',16)} 收藏</button></div>
      <div class="lesson-heading"><h1>${esc(u.title)}</h1><p>${esc(u.lead)}</p></div>`}
    <div class="work-grid">
      <div class="left-desk">
        ${free?'':`<section class="concept"><h2>${ic('book',17)} 先讀懂這一步</h2><p>${esc(u.idea)}</p></section>`}
        <section class="paper control" aria-label="指令練習">
          <div id="task"></div>
          <form id="command-form">
            <label for="command">${free?'輸入 Git 指令':'自己試一次'}</label>
            <div class="input-row"><span aria-hidden="true">$</span>
            <input id="command" type="text" maxlength="256" placeholder="git status" autocomplete="off" autocapitalize="off" spellcheck="false">
            <button class="button primary" type="submit">執行</button></div>
          </form>
          <div id="terminal" aria-live="polite" aria-atomic="true"></div>
          <details id="past"><summary>操作紀錄</summary><div></div></details>
          <div class="desk-links"><button id="undo">${ic('back',15)} 上一步</button><button id="restart">從頭練習</button>
            <button class="link" id="jump-state">看練習庫 ${ic('down',14)}</button></div>
        </section>
        <div id="self-test"></div>
      </div>
      <div class="right-desk">
        <section id="repo" class="paper repo" tabindex="-1" aria-label="檔案與提交狀態">
          <div id="repo-files"></div><div id="railway"></div><div id="repo-remote"></div>
        </section>
        ${free?`<div class="lab-tips"><p>只在本分頁暫存自由練習，重新整理後回到初始狀態。使用單行小檔案，無須安裝、不會連線。</p>
          <a class="link" href="#guide">支援哪些指令？ ${ic('right',16)}</a></div>`:
          `<aside class="heads-up"><b>${ic('info',16)} 留意</b> ${esc(u.trap)}</aside>`}
        <button class="link" id="jump-command">回練習區 ${ic('up',15)}</button>
      </div>
    </div>
    ${free?'':`<div class="lesson-links"><span>Git 官方手冊</span>${links}
      <a href="math.html#plan/${u.id}">${ic('calendar',15)} 排入週計畫</a></div>
      <div class="lesson-nav">${num?`<a href="#learn/${ids[num-1]}">${ic('back',16)} 上一課</a>`:'<a href="#map">學習地圖</a>'}
      <a href="#catalog">全部課程</a>${num+1<ids.length?`<a href="#learn/${ids[num+1]}">下一課 ${ic('arrow',16)}</a>`:'<a href="#progress">查看進度</a>'}</div>`}`;

  const input=$('#command'),task=$('#task'),editor=$('#editor');
  const refocus=el=>el?.focus({preventScroll:true});
  if(free)$('#scene').onchange=e=>location.hash='#lab/'+e.target.value;
  else $('#bookmark').onclick=e=>{
    const star=!unitState(u.id).star;
    updateUnit(u.id,{star});e.currentTarget.setAttribute('aria-pressed',String(star))
  };
  function taskView(){
    if(free){
      task.innerHTML=`<div class="eyeline">模擬終端機<span>本機練習</span></div>
        <div class="shortcuts">${(session.repo.branch?['git status','git diff','git diff --staged','git log --oneline --graph --all','git branch']:
          ['git init -b main','git clone ../park.git .']).map(cmd=>`<button data-quick="${cmd}">${cmd}</button>`).join('')}</div>`;
      return
    }
    const v=unitState(u.id),step=current(),total=u.steps.length;
    const edit=step&&typeof step.action!=='string',hide=step&&u.project&&!hint;
    const count=step?v.step+1:total;
    task.innerHTML=`<div class="eyeline" role="status">${step?'步驟 '+count+' / '+total:'操作完成 · '+total+' / '+total}
      <span>${u.project?'實作挑戰':'引導練習'}</span></div>
      <div class="segments" aria-hidden="true">${u.steps.map((_,i)=>`<i class="${i<v.step?'filled':i===v.step?'active':''}"></i>`).join('')}</div>
      <h2>${step?esc(step.tip):v.passed?'這一課已完成，可以繼續試指令。':'完成操作了，請回答下方的觀察題。'}</h2>
      ${!step?'':hide?`<div class="task-options">${edit?`<button class="button primary" id="open-editor">編輯 ${step.action.file}</button>`:''}
        <button class="link" id="hint">看這一步的提示 ${ic('down',15)}</button></div>`:edit?
        `<button class="suggest" id="open-editor"><span>編輯 ${step.action.file}<code>${esc(step.action.text)}</code></span>${ic('edit',18)}</button>`:
        `<button class="suggest" id="try-command"><code>${esc(step.action)}</code><span>${ic('play',16)} 執行範例</span></button>`}`;
    $('#command-form label').textContent=!step?'查看結果，例如 git status':edit?'也可以輸入查詢指令':hide?'輸入你的指令':'也可以自己輸入';
    if(step&&!edit&&!hide)input.placeholder=step.action;
    else input.placeholder='git status'
  }
  function renderQuiz(choice){
    if(free)return;
    const el=$('#self-test'),v=unitState(u.id);
    if(current()){el.innerHTML='';return}
    const q=u.quiz,wrong=choice!==undefined&&!v.passed;
    const next=ids[num+1];
    el.innerHTML=`<section class="paper question" aria-label="觀察題">
      <div class="eyeline">${ic('quiz',17)} 觀察題 ${v.passed?'<span>已完成</span>':''}</div>
      <h2>${esc(q.q)}</h2>
      ${q.options.map((o,i)=>`<button class="option ${v.passed&&q.answer===i?'right':wrong&&choice===i?'wrong':''}" data-answer="${i}" ${v.passed?'disabled':''}>
        <b>${String.fromCharCode(i+65)}</b> ${esc(o)} ${v.passed&&q.answer===i?ic('check',17):''}</button>`).join('')}
      <div class="verdict" role="status">${v.passed?`<p><b>答對了！</b>${esc(q.why)}</p>
        <a class="button primary" href="${next?'#learn/'+next:'#progress'}">${next?'下一課 · '+units[next].title:'查看全島進度'} ${ic('arrow',16)}</a>`:
        wrong?`<p class="retry">再試一次。${esc(u.trap)}</p>`:''}</div></section>`;
    if(choice!==undefined)refocus(v.passed?$('.verdict a'):$('.option.wrong'))
  }
  function recordHtml(r){
    if(!r)return `<div class="console idle">${ic('code',16)} 教學模擬，不會操作電腦上的檔案或遠端。</div>`;
    const cmd=typeof r.raw==='string'?'$ '+r.raw:'編輯 '+r.raw.file;
    const graph=typeof r.raw==='string'&&/^git\s+log\s+.*--graph\b/.test(r.raw);
    const msg=r.status==='error'?'請檢查':r.status==='reject'?'操作被拒絕':r.status==='conflict'?'需要整合':'';
    return `<div class="console ${r.status}"><code>${esc(cmd)}</code>
      ${msg?`<strong>${msg}</strong>`:''}
      ${r.output?`<pre${graph?' class="text-graph" tabindex="0" aria-label="提交圖，從新到舊"':''}>${esc(r.output)}</pre>`:'<small>（沒有輸出）</small>'}
      ${r.note?`<p>${esc(r.note)}</p>`:''}</div>`
  }
  function refresh(before,op){
    const details=$('#repo-files details')?.open;
    taskView();renderQuiz();
    $('#repo-files').innerHTML=repositoryView(session.repo,free);
    $('#repo-remote').innerHTML=remoteView(session.repo);
    if(details)$('#repo-files details').open=true;
    Railway.mount(session.repo,before,op);
    $('#terminal').innerHTML=recordHtml(session.records.at(-1));
    $('#undo').disabled=!session.undo.length;
    $('#past').hidden=session.records.length<2;
    $('#past summary').textContent='之前的操作（'+Math.max(0,session.records.length-1)+'）';
    $('#past div').innerHTML=session.records.slice(0,-1).slice(-25).reverse().map(recordHtml).join('')
  }
  function run(raw){
    const before=session.repo,r=GitLab.run(before,raw);
    const step=current();
    const pass=step&&GitLab.matches(r,step.action);
    if(r.status!=='error'&&!free&&!pass&&!GitLab.readOnly(r.op)){
      r.status='error';
      r.output=step?'目前的任務是「'+step.tip+'」':'這一課的操作已完成。想換個做法，可以選「自由練習」。';
      r.note='引導模式保留了原本的練習庫。'
    }
    if(r.status!=='error'&&step&&!pass&&GitLab.readOnly(r.op)){
      r.note=(r.note?r.note+' ':'')+'這次查詢不計入目前步驟，請依上方任務繼續。'
    }
    if(r.status!=='error'){
      if(pass||free&&!GitLab.readOnly(r.op)&&r.status!=='reject'){
        session.undo.push({repo:session.repo,size:session.records.length});
        if(session.undo.length>100)session.undo.shift()
      }
      session.repo=r.repo;
      if(pass){
        updateUnit(u.id,{step:unitState(u.id).step+1});
        hint=false
      }
    }
    if(typeof raw==='string'){
      if(session.history.at(-1)!==raw)session.history.push(raw);
      if(session.history.length>100)session.history.shift();
      cursor=session.history.length;
      input.value=r.status==='error'?raw:''
    }
    if(pass&&r.status==='reject')r.note='符合這一步的預期。'+r.note;
    session.records.push({raw,output:r.output,note:r.note,status:r.status});
    if(session.records.length>150){
      session.records.shift();
      session.undo.forEach(v=>v.size=Math.max(0,v.size-1))
    }
    refresh(before,r.op?.[0]);
    if(r.status==='error'){refocus(input);input.select()}
    else if(pass&&!current()){
      const question=$('.question');question.scrollIntoView({block:'nearest'});
      refocus($('.option'))
    }else if(document.activeElement!==input)refocus($('#try-command')||$('#open-editor')||input)
  }
  function openEditor(path){
    const target=current()?.action;
    const text=$('#file-text'),name=$('#file-path');
    name.value=path||'';name.readOnly=!!path;
    text.value=session.repo.work[path]||'';
    $('#edit-alert').textContent='';
    $('#edit-help').textContent=free?'編輯一行文字，最多 160 字。這裡只修改模擬檔案。':
      '請將整份檔案改為「'+target.text+'」，只保留這一行。';
    $('#fill-edit').hidden=free;
    $('#fill-edit').onclick=()=>{text.value=target.text;text.focus()};
    editor.showModal();
    if(path){text.focus();text.select()}else name.focus()
  }
  $('#edit-form').onsubmit=e=>{
    e.preventDefault();
    const raw={file:$('#file-path').value.trim(),text:$('#file-text').value.replace(/\r?\n$/,'')};
    const result=GitLab.run(session.repo,raw);
    if(result.status==='error'){$('#edit-alert').textContent=result.output;return}
    if(!free&&!GitLab.matches(result,current().action)){
      $('#edit-alert').textContent='請檢查檔案內容和空格，或按「帶入範例」後再核對。';return
    }
    editor.close();run(raw)
  };
  task.onclick=e=>{
    const el=e.target.closest('button');
    if(!el)return;
    if(el.id==='try-command')run(current().action);
    if(el.id==='open-editor')openEditor(current().action.file);
    if(el.id==='hint'){hint=true;taskView();refocus($('#try-command')||$('#open-editor'))}
    if(el.dataset.quick)run(el.dataset.quick)
  };
  $('#command-form').onsubmit=e=>{e.preventDefault();run(input.value.trim())};
  input.onkeydown=e=>{
    if(e.isComposing||!['ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();cursor=Math.max(0,Math.min(session.history.length,cursor+(e.key==='ArrowUp'?-1:1)));
    input.value=session.history[cursor]||''
  };
  $('#undo').onclick=()=>{
    const prev=session.undo.pop();if(!prev)return;
    session.repo=prev.repo;session.records.length=prev.size;input.value='';hint=false;
    if(u)updateUnit(u.id,{step:unitState(u.id).step-1,passed:false});
    refresh()
  };
  $('#restart').onclick=()=>{
    const dlg=$('#confirm-reset');
    $('#reset-text').textContent=free?'此情境的練習內容會回到初始狀態。其他情境與課程進度會保留。':
      '這次的練習庫將回到第一步，已取得的完成紀錄與收藏會保留。';
    dlg.returnValue='back';
    dlg.onclose=()=>{
      if(dlg.returnValue!=='ok')return;
      sessions.delete(u?.id||'lab/'+scene);
      if(u)updateUnit(u.id,{step:0,passed:false});
      classroom(u,scene);refocus($('#try-command')||$('#open-editor')||input)
    };
    dlg.showModal()
  };
  $('#repo').onclick=e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.node)inspect(session.repo,+b.dataset.node);
    if(free&&(b.dataset.edit||b.hasAttribute('data-new')))openEditor(b.dataset.edit)
  };
  $('#jump-state').onclick=()=>{$('#repo').scrollIntoView({block:'start'});refocus($('#repo'))};
  $('#jump-command').onclick=()=>{$('.control').scrollIntoView({block:'start'});refocus(input)};
  $('#self-test').onclick=e=>{
    const b=e.target.closest('[data-answer]');if(!b)return;
    const n=+b.dataset.answer,ok=n===u.quiz.answer;
    updateUnit(u.id,{missed:!ok,passed:ok,done:ok||done(u.id)});renderQuiz(n)
  };
  refresh()
}
