function reviewRoute(k){
  const [id,skill]=k.split('.');
  return mathLink(id,(skill==='idea'||skill==='proof')?'quiz':languages.includes(skill)?'task':skill,languages.includes(skill)?skill:'')
}
function dueLabel(v){
  return v.due<=Date.now()?'今天複習':new Date(v.due).toLocaleDateString('zh-TW')+' 再試'
}
function reviews(){
  const errors=Object.entries(state.review).sort((a,b)=>a[1].due-b[1].due);
  return `<section class="sheet review"><h2>錯題與複習 · ${errors.length}</h2>
    <p>觀念、推導、實驗與兩種語言各自記錄。出錯後隔 1 天重做，到期答對後再隔 3 天、7 天。連續三次到期通過，就從清單移除。提前練習不會跳過間隔。</p>
    ${errors.map(([key,v])=>{
      const [id,skill]=key.split('.');
      return row(id,skills[skill]+' · '+dueLabel(v)+' · 已通過 '+v.stage+' / 3 · 累計錯 '+v.misses+' 次',reviewRoute(key))
    }).join('')||'<div class="empty-list">還沒有錯題。挑一區診斷，看看哪些觀念值得先複習。</div>'}
    </section>`
}
function showDiagnosis(code){
  const zone=findRegion(code),ids=zone?zone.ids.filter(k=>'ABC'.includes(U[k].level)):regions.flatMap(z=>z.ids.slice(0,1));
  const title=zone?zone.name+'診斷':'全島起點診斷';
  const scored=()=>ids.filter(k=>own(state.assessment,k));
  const first=ids.find(k=>!own(state.assessment,k));
  let index=first?ids.indexOf(first):ids.length;
  main.innerHTML=hero(title,zone?'三個方向各三題。基礎題看理解，應用與進階題檢查推導。':'每區抽一個基礎概念，共 16 題。測完可選單一區做九題深入診斷。','分級診斷　/　間隔複習')+
    `<div class="actions"><label>選擇範圍 <select id="assessment"><option value="all">全島 16 題</option>
      ${regions.map(z=>`<option value="${z.id}" ${zone===z?'selected':''}>${z.name} · 9 題</option>`).join('')}</select></label>
      <a class="link" href="#diagnosis/review">查看複習清單 ${ic('down',16)}</a></div>
    <div class="cols assessment-grid"><section class="sheet" id="test"></section><section class="sheet" id="recommend"></section></div>${reviews()}`;
  $('#assessment').onchange=e=>location.hash='#diagnosis/'+e.target.value;
  function report(){
    const tested=scored(),weak=tested.filter(k=>!state.assessment[k]);
    const advised=weak.length?weak:tested.length?tested.map(k=>U[k].level==='C'?k.slice(0,3)+'D':k.slice(0,3)+(U[k].level==='A'?'B':'C')).filter(k=>own(U,k)&&!tested.includes(k)):[];
    $('#recommend').innerHTML=`<h2>建議起點</h2><p>已作答 ${tested.length} / ${ids.length}　·　最近一次答對 ${tested.length-weak.length} 題</p>
      <p>${weak.length?'先從答錯的單元補起。進到課堂後，可按先修連結回看基礎。':tested.length?'這些題目目前答對了，可以再試下一階。':'作答後會列出對應課程。診斷不會直接標記課程完成。'}</p>
      ${advised.length?`<a class="button primary" href="#plan/${advised[0]}">排到第一項和它的先修 ${ic('calendar',16)}</a>`:''}
      ${advised.map(k=>row(k)).join('')}
      <details><summary>重看已答題目</summary>${tested.map(k=>`<button class="link" data-retry="${k}">${k} ${esc(U[k].title)} · ${state.assessment[k]?'答對':'再練習'}</button>`).join('')}</details>`;
    all('[data-retry]').forEach(b=>b.onclick=()=>{index=ids.indexOf(b.dataset.retry);paint()})
  }
  function paint(){
    const k=ids[index],u=U[k],block=$('#test');
    if(!u){
      block.innerHTML=`<h2>${scored().length===ids.length?'本輪已完成':'本輪已到最後一題'}</h2>
        <p>每題只能反映一個觀念。請再用課堂裡的實驗和實作檢查自己能否應用。</p>
        <button class="button light" id="again">從頭再練</button>`;
      $('#again').onclick=()=>{index=0;paint()};report();return
    }
    const proof=u.level!=='A',q=u.questions[+proof],skill=proof?'proof':'idea';
    block.innerHTML=`<div class="eyebrow">第 ${index+1} 題 ／ ${ids.length} · ${findRegion(u.area).name} · ${levels[u.level]}</div>
      <h2>${esc(u.title)}</h2><p>${prose(u.lead)} ${prose(u.assume)}</p>${choice(q,skill)}
      <div class="actions"><button class="button primary" id="another" disabled>下一題 ${ic('arrow',15)}</button>
      <a class="link" href="${mathLink(u.id)}">回課堂 ${u.id}</a></div>`;
    all('#test [data-answer]').forEach(b=>b.onclick=()=>{
      const result=+b.dataset.answer===q.answer;
      state.assessment[k]=result;state.votes[k]=+b.dataset.answer;
      if(!result){
        mark(k,skill,false);
        $('.review').outerHTML=reviews()
      }else save();
      all('#test [data-answer]').forEach(btn=>btn.disabled=true);
      b.dataset.right=result;
      $('.reason').innerHTML=(result?'答對了。':'正解是「'+prose(q.options[q.answer])+'」。')+prose(q.why);
      $('#another').disabled=false;
      report()
    });
    $('#another').onclick=()=>{index++;paint();block.scrollIntoView({block:'start'})};
    report()
  }
  paint();
  if(code==='review')$('.review').scrollIntoView()
}
