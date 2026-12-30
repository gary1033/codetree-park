// One time budget, eleven independently owned progress stores. Math bridges are optional.
function itinerary(goals,bridge=state.bridge){
  const visited=new Set(),ordered=[];
  const visit=id=>{
    if(visited.has(id))return;
    visited.add(id);
    if(id==='all'){keys.forEach(visit);return}
    if(id.startsWith('area-')){findRegion(id.slice(5)).ids.forEach(visit);return}
    const unit=topicOf(id);
    unit.prior.forEach(visit);
    if(bridge&&own(C,id))unit.math.forEach(visit);
    ordered.push(id)
  };
  goals.forEach(visit);
  return ordered
}
const nextTarget=()=>itinerary(state.goals).find(k=>!done(k));
function weeksFor(ids,hours){
  const weeks=[];
  for(const k of ids){
    const minutes=topicOf(k).minutes;
    if(!weeks.length||weeks.at(-1).used+minutes>hours*60)weeks.push({used:0,ids:[]});
    const w=weeks.at(-1);w.ids.push(k);w.used+=minutes
  }
  return weeks
}
function availablePlans(){
  const selected=[];
  for(const track of languages){
    try{
      const t=JSON.parse(localStorage.getItem(keyOf(track)));
      if(t?.track!==track||t.v!==2)continue;
      const goal=t.courseGoal;
      const ids=courseKeys.filter(k=>C[k].track===track&&(goal==='all'||C[k].area===goal||goal===k));
      if(ids.length)selected.push([tracks[track]+' 原計畫',ids])
    }catch{}
  }
  return selected
}
function programGoals(target){
  const [t,...parts]=(target||'').split('-'),area=parts.join('-');
  return own(tracks,t)&&area?courseKeys.filter(k=>C[k].track===t&&(area==='all'||C[k].area===area)):[]
}
function showPlan(preview){
  const shared=availablePlans();
  const sets=[...shared,...MATH.plans||[]].filter(([,ids])=>ids.every(k=>own(C,k)||own(U,k)));
  let goals=state.goals.slice(),hours=state.hours,bridge=state.bridge,full=false;
  if(validGoal(preview)&&!goals.includes(preview))goals.push(preview);
  if(!validGoal(preview))goals=[...new Set(goals.concat(programGoals(preview)))];
  const route=/^route-(\d\d)$/.exec(preview||'');
  const preset=route&&MATH.plans[+route[1]-1];
  if(preset)goals=[...new Set(goals.concat(preset[1]))];
  function add(ids){goals=[...new Set(goals.concat(ids))];update()}
  main.innerHTML=hero('跨島計畫','選想完成的課或作品。系統先排先修，同一堂只排一次，十一座島共用每週時數。',`11 座島 · ${MATH.plans.length} 條推薦路線`)+
    `<section class="sheet plan">
      <div class="filters">
        <label>選擇課表<select id="plan-scope"><option value="math">數學 · 大區與課程</option><option value="python">Python</option><option value="cpp">C++</option><option value="git">Git 時光島</option>${studioList.map(([t,v])=>`<option value="${t}">${esc(v.short)}</option>`).join('')}</select></label>
        <label>搜尋目標<input type="search" id="goal-search" placeholder="輸入課名或編號"></label>
        <label>目標<select id="candidate"></select></label>
        <button class="button light" id="add">${ic('add',16)} 加入</button>
      </div>
      <div class="bridge-list"><b>快速加入</b>${sets.map(([name,ids],i)=>`<button class="link" data-preset="${i}">${esc(name)} ＋</button>`).join('')}</div>
      <div id="goals"></div>
      <div class="actions plan-settings">
        <label>每週共 <select id="pace">${[3,5,6,10].map(h=>`<option value="${h}" ${h===hours?'selected':''}>${h} 小時</option>`).join('')}</select></label>
        <label><input type="checkbox" id="bridge" ${bridge?'checked':''}>納入程式課的建議數學先修</label>
        <label><input type="checkbox" id="full">包含已完成</label>
      </div>
      <div class="actions"><button id="apply" class="button primary">儲存跨島計畫</button>
       <button id="save-plan" class="button light">${ic('download',16)}下載週計畫</button><button id="undo-plan" class="link">取消變更</button><span id="changed" role="status"></span></div>
      <p class="help">保留十一座島原本的學習紀錄和單島計畫。時間為建議讀課與實作時數，進一步完善作品另計。週次按目前剩餘量重排。</p>
      ${location.protocol==='file:'?'<p class="help">離線單檔可能無法讀到其他頁的進度。請到「進度」匯入程式島的備份。</p>':''}
    </section><div id="schedule"></div>`;
  function filter(){
    const scope=$('#plan-scope').value,query=$('#goal-search').value.trim().toLowerCase();
    const ids=scope==='math'?[...regions.map(a=>'area-'+a.id),'all',...keys]:courseKeys.filter(k=>C[k].track===scope);
    const options=ids.filter(k=>(goalTitle(k)+' '+(topicOf(k)?.topic||'')).toLowerCase().includes(query));
    $('#candidate').innerHTML=options.map(k=>`<option value="${k}">${esc(goalTitle(k))}</option>`).join('')||'<option value="">沒有符合的結果</option>';
    $('#add').disabled=!options.length
  }
  function plan(){
    const sequence=itinerary(goals,bridge),list=full?sequence:sequence.filter(k=>!done(k));
    return {sequence,list,weeks:weeksFor(list,hours)}
  }
  function update(){
    const wasOpen=$('#goals details')?.open;
    const tags=goals.length?goals.map(k=>`<button data-remove="${k}" aria-label="移除 ${esc(goalTitle(k))}">${esc(goalTitle(k))} ${ic('close',15)}</button>`).join(''):'<p>尚未加入目標。可以從上面選一組，或直接從課堂帶入。</p>';
    const small=goals.length<=6;
    const brief=Object.keys(labels).map(prefix=>[prefix,goals.filter(k=>(own(U,k)||!own(C,k)?'M':k[0])===prefix).length])
        .filter(([,n])=>n).map(([k,n])=>label(k)+' '+n).join('　·　');
    $('#goals').innerHTML=(small?tags:`<details ${wasOpen?'open':''}><summary>管理目標　${brief}</summary>
      <div class="goal-tags">${tags}</div></details>`)+(goals.length>1?'<button id="empty-plan" type="button">清空預覽</button>':'');
    const changed=state.hours!==hours||bridge!==state.bridge||goals.join()!==state.goals.join();
    $('#changed').textContent=changed?'預覽中，儲存後會保留此次設定。':goals.length?'使用已儲存的設定':'';
    $('#apply').disabled=!changed;
    $('#undo-plan').hidden=!changed;
    $('#save-plan').disabled=!goals.length;
    const {sequence,list,weeks}=plan();
    const counts=Object.keys(labels).map(prefix=>[prefix,list.filter(k=>k[0]===prefix).length]).filter(([,n])=>n).map(([k,n])=>label(k)+' '+n).join('　·　');
    $('#schedule').innerHTML=!goals.length?'':`<div class="sheet-title"><div><div class="eyebrow">已完成 ${sequence.filter(done).length} / ${sequence.length}　·　${full?'總計':'剩餘'} ${displayTime(weeks.reduce((m,w)=>m+w.used,0))}</div>
      <h2>${weeks.length?'預排 '+weeks.length+' 週':'選定路線已完成'}</h2><p>${counts}</p></div>
      ${list.length?`<a class="button primary" href="${hrefFor(list[0])}">前往 ${list[0]} ${ic('arrow',16)}</a>`:''}</div>
      ${weeks.map(({ids,used},i)=>`<details class="sheet week" data-minutes="${used}" ${i===0?'open':''}>
        <summary>第 ${i+1} 週　·　${ids.length} 堂　·　${displayTime(used)} <small>${ids[0]} → ${ids.at(-1)}</small></summary>
        ${ids.map(k=>row(k)).join('')}</details>`).join('')}`
  }
  $('#goal-search').oninput=filter;
  $('#plan-scope').onchange=()=>{$('#goal-search').value='';filter()};
  $('#add').onclick=()=>{const v=$('#candidate').value;if(validGoal(v))add([v])};
  all('[data-preset]').forEach(b=>b.onclick=()=>add(sets[+b.dataset.preset][1]));
  $('#undo-plan').onclick=()=>{history.replaceState(null,'','#plan');showPlan()};
  $('#goals').onclick=e=>{
    if(e.target.closest('#empty-plan')){goals=[];update();return}
    const b=e.target.closest('[data-remove]');if(!b)return;
    goals=goals.filter(k=>k!==b.dataset.remove);update()
  };
  $('#pace').onchange=e=>{hours=+e.target.value;update()};
  $('#bridge').onchange=e=>{bridge=e.target.checked;update()};
  $('#full').onchange=e=>{full=e.target.checked;update()};
  $('#apply').onclick=()=>{
    Object.assign(state,{goals:goals.slice(),hours,bridge});save();history.replaceState(null,'','#plan');update();say('已更新跨島計畫')
  };
  $('#save-plan').onclick=()=>{
    const {weeks}=plan();
    const lines=['# CodeTree 跨島週計畫','','每週共 '+hours+' 小時。'+(bridge?'已納入建議數學先修。':'只排指定的數學目標與程式島先修。'),'',
      ...goals.map(k=>'- '+goalTitle(k)),''];
    weeks.forEach(({ids,used},i)=>{
      lines.push('## 第 '+(i+1)+' 週 · '+displayTime(used),'');
      for(const id of ids){
        const u=topicOf(id),link=new URL(hrefFor(id),MATH.online).href;
        lines.push('- ['+(done(id)?'x':' ')+'] ['+goalTitle(id)+']('+link+') · '+u.minutes+' 分')
      }
      lines.push('')
    });
    download(lines.join('\n'),'CodeTree-plan.md','text/markdown;charset=utf-8')
  };
  filter();update()
}
