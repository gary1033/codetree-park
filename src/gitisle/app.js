function catalog(area){
  main.innerHTML=`<div class="page-title"><div><h1>全部課程</h1><p>每區四堂引導課和一個實作挑戰，可從任何一堂開始。</p></div>
    <a class="button light" href="math.html#plan/git-all">${ic('calendar',16)} 排跨島週計畫</a></div>
    <div class="finder"><label for="search">${ic('search',17)} 搜尋</label>
      <input id="search" type="search" placeholder="輸入課號、關鍵字或 git 指令">
      <label for="area-select">大區</label><select id="area-select"><option value="">全部大區</option>
      ${areas.map(z=>`<option value="${z.id}" ${area===z.id?'selected':''}>${z.id} ${z.name}</option>`).join('')}</select>
      <label for="filter">顯示</label><select id="filter"><option value="">全部單元</option><option value="challenge">實作挑戰</option>
      <option value="todo">尚未完成</option><option value="review">答錯待練</option><option value="star">我的收藏</option></select>
    </div><p class="result-count" role="status"></p><div class="catalog-grid"></div>`;
  function refresh(){
    const text=$('#search').value.trim().toLowerCase(),zone=$('#area-select').value,filter=$('#filter').value;
    let count=0;
    $('.catalog-grid').innerHTML=areas.map(z=>{
      if(zone&&zone!==z.id)return '';
      const list=z.ids.filter(id=>{
        const u=units[id],v=unitState(id);
        return (!filter||({challenge:u.project,todo:!v.done,review:v.missed,star:v.star})[filter])
          &&[id,u.title,u.lead,u.idea,z.name,z.topic,...u.docs,...u.steps.map(s=>s.action.file||s.action)].join(' ').toLowerCase().includes(text)
      });
      if(!list.length)return '';
      count+=list.length;
      return `<section class="paper"><h2><a href="#area/${z.id}">${z.id}　${z.name} ${ic('right',16)}</a> <small>${z.topic}</small></h2>
        <div class="course-list">${list.map(courseRow).join('')}</div></section>`
    }).join('');
    $('.result-count').textContent=count?'找到 '+count+' 個單元':'沒有符合的課程，試試其他關鍵字或顯示全部單元。'
  }
  $('#search').oninput=refresh;$('#area-select').onchange=refresh;$('#filter').onchange=refresh;
  refresh()
}
function commands(){
  main.innerHTML=`<div class="page-title"><div><h1>指令速查</h1><p>查用途、看範例，或開啟已準備好檔案的課堂試做。</p></div>
    <a href="#lab" class="button primary">${ic('code',17)} 自由練習</a></div>
    <details class="paper guide-intro"><summary>第一次在電腦上使用 Git</summary>
      <p>先在 PowerShell 輸入 <code>git --version</code> 檢查安裝。若找不到指令，可到
        <a class="link" href="https://git-scm.com/downloads" target="_blank" rel="noopener noreferrer">Git 官網</a> 取得安裝程式。</p>
      <p>用專案以外的新資料夾練習。建立版本庫後，在第一次提交前設定這個版本庫的作者署名。正式使用請換成適合公開的姓名與信箱，這兩項會留在提交中。</p>
      <pre>git init -b main
git config --local user.name "Park Student"
git config --local user.email "student@example.invalid"</pre>
      <p>練習站內已設定作者。要用真正的 Git，可以下載頁尾練習包，從 README.md 開始。</p>
    </details>
    <details class="paper guide-intro"><summary>練習站支援的範圍</summary>
      <p>瀏覽器只模擬下方範例中的 Git 操作與單行文字檔。可用 git status -s、git diff --cached、git add .、git checkout -b tour 等常見寫法。練習站不執行 shell、連線或讀取電腦檔案。</p>
      <p>一個情境最多 16 個檔案、80 筆提交。簡化輸出、標籤和忽略規則，以 C1、C2 表示提交。切換分支前需整理已追蹤的修改。合併只示範單一共同祖先的情境，重播、撤銷和取回暫存工作僅支援無衝突情況。</p>
      <p>引導課按指定操作前進，也可隨時檢查狀態。想自由嘗試其他順序，請開啟「自由練習」。</p>
    </details>
    <div class="finder"><label for="query">${ic('search',17)} 搜尋</label>
      <input type="search" id="query" placeholder="例如 暫存、merge、--ff-only"></div>
    <p class="result-count" role="status"></p><div class="reference-grid"></div>`;
  function refresh(){
    const query=$('#query').value.trim().toLowerCase();
    const entries=Object.entries(guide).filter(([k,g])=>[k,g.meaning,...Object.keys(g.examples)].join(' ').toLowerCase().includes(query));
    $('.reference-grid').innerHTML=entries.map(([k,g])=>{
      const label=k==='ignore'?'.gitignore':k==='revisions'?'HEAD 與版本名稱':'git '+k;
      const choices=Object.entries(g.examples);
      const examples=choices.filter(([cmd])=>cmd.toLowerCase().includes(query)).slice(0,3);
      if(!examples.length)examples.push(...choices.slice(0,2));
      return `<section class="paper"><h2>${label}</h2><p>${esc(g.meaning)}</p>
        ${examples.map(([cmd,id])=>`<a class="guide-cmd" href="#learn/${id}"><code>${esc(cmd)}</code> ${ic('right',15)}</a>`).join('')}
        <div class="sheet-links"><a href="#learn/${g.lesson}">練習 ${g.lesson} ${ic('arrow',15)}</a>
        <a href="${g.url}" target="_blank" rel="noopener noreferrer">官方手冊 ${ic('out',15)}</a></div></section>`
    }).join('');
    $('.result-count').textContent=entries.length?'找到 '+entries.length+' 項':'沒有符合的項目。請試試其他指令或用途。'
  }
  $('#query').oninput=refresh;refresh()
}
function progressPage(message=''){
  const complete=ids.filter(done),next=recommended();
  const review=ids.filter(k=>unitState(k).missed);
  const stars=ids.filter(k=>unitState(k).star);
  const rest=ids.filter(k=>!done(k)).reduce((sum,k)=>sum+units[k].minutes,0);
  main.innerHTML=`<div class="page-title"><div><h1>學習進度</h1><p>完成操作並答對觀察題，就能完成一個單元。重新練習會保留完成紀錄。</p></div>
    <a href="#learn/${next}" class="button primary">${rest?'接著學':'重新複習'} ${next} ${ic('arrow',16)}</a></div>
    <div class="stats"><div>引導課<b>${complete.filter(k=>!units[k].project).length} / 32</b></div>
      <div>實作挑戰<b>${complete.filter(k=>units[k].project).length} / 8</b></div>
      <div>剩餘建議時間<b>${timeText(rest)||'已完成'}</b></div></div>
    <div class="progress-layout"><div class="paper"><h2>分區進度</h2>
      ${areas.map(a=>{
        const n=a.ids.filter(done).length;
        return `<a class="progress-line" href="#area/${a.id}"><b>${a.name}</b>
          <progress aria-label="${a.name}完成數" value="${n}" max="5"></progress><span>${n} / 5</span>${ic('right',16)}</a>`
      }).join('')}
      <a class="link" href="math.html#plan/git-all">在跨島計畫安排剩餘課程 ${ic('arrow',16)}</a></div>
      <div class="side-panels"><section class="paper"><h2>進度備份</h2>
        <p>保存通關、步驟、收藏和待練課號。匯入會合併紀錄並保留較遠的步驟。重新開啟時以範例重建練習庫，自訂訊息、指令歷史與自由練習只留在本頁。</p>
        <div class="cmd-actions"><button id="export" class="button primary">${ic('download',16)} 匯出進度</button>
          <button id="import" class="button light">${ic('upload',16)} 匯入 JSON</button><input type="file" id="backup" accept=".json" hidden></div>
        <p role="status" id="result">${esc(message)}</p></section>
        <section class="paper"><h2>答錯待練 · ${review.length}</h2>${review.map(courseRow).join('')||'<p>答錯的觀察題會留在這裡，答對後移出。</p>'}</section>
        <section class="paper"><h2>我的收藏 · ${stars.length}</h2>${stars.map(courseRow).join('')||'<p>點課堂上方的「收藏」，把想重練的課放在這裡。</p>'}</section>
      </div></div>`;
  $('#export').onclick=exportProgress;
  $('#import').onclick=()=>$('#backup').click();
  $('#backup').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    e.target.value='';
    try{
      if(file.size>128*1024)throw Error('請選擇原始的進度檔。');
      const raw=await file.text();
      if(!$('#backup'))return;
      mergeBackup(raw);
      ids.forEach(k=>sessions.delete(k));
      progressPage('已合併 Git 進度。')
    }catch(err){
      if($('#result'))$('#result').textContent='匯入失敗，原進度保留。'+(err instanceof SyntaxError?'無效的 JSON。':err.message)
    }
  }
}

const tabs=[['map','地圖','compass'],['catalog','課程','books'],['guide','指令速查','book'],['lab','自由練習','code'],['progress','進度','chart']];
function route(){
  const [view,id]=location.hash.slice(1).split('/');
  const u=view==='learn'&&ids.includes(id)?units[id]:null;
  const tab=u?'catalog':tabs.some(t=>t[0]===view)?view:'map';
  const sameMap=!!$('.git-map')&&tab==='map';
  for(const dlg of all('dialog[open]'))dlg.close();
  if(!sameMap){
    Railway.stop();Park.stop();main.replaceChildren();window.scrollTo(0,0)
  }else if(view==='map')window.scrollTo(0,0);
  const title=u?.title||tabs.find(t=>t[0]===tab)[1];
  document.title=(tab==='map'?'':title+' · ')+'Git 時光島 · CodeTree';
  $('#nav').innerHTML=tabs.map(([key,label,icon])=>`<a href="#${key}" ${tab===key?'aria-current="page"':''}>${ic(icon,17)}${label}</a>`).join('');
  const note=u?.note||COURSE.note;
  $('#notelink').hidden=!note;
  if(note){
    $('#notelink').href=note;
    $('#notelink').innerHTML=ic('note',16)+' Obsidian'
  }
  if(!sameMap)main.focus({preventScroll:true});
  if(u){
    progress.last=id;saveProgress();classroom(u)
  }else if(tab==='map')mapPage(view==='area'?id:null,view==='area');
  else if(tab==='catalog')catalog(id);
  else if(tab==='guide')commands();
  else if(tab==='lab')classroom(null,samples.some(([k])=>k===id)?id:'first');
  else progressPage()
}
$('#git-pack').href=COURSE.pack?'data:application/zip;base64,'+COURSE.pack:'practice/CodeTree-git.zip';
$('.skip').onclick=e=>{e.preventDefault();main.focus();main.scrollIntoView()};
document.addEventListener('click',e=>{
  e.target.closest('[data-dismiss]')?.closest('dialog').close();
  const a=e.target.closest('.station');
  if(a&&a.hash===location.hash)mapPage(a.dataset.area,true)
});
window.addEventListener('hashchange',route);
window.addEventListener('pageshow',e=>{
  if(e.persisted&&!blocked){readProgress();ids.forEach(id=>sessions.delete(id));route()}
});
route();
