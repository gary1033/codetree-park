function showProgress(){
  const count=keys.filter(done).length,star=state.stars;
  const failed=Object.values(state.review).filter(v=>v.due<=Date.now()).length;
  main.innerHTML=hero('學習進度','只要觀念、推導、實驗和一種語言的動手挑戰通過，就完成一堂課。專題另需確認三個交付項目。','數學島 ／ '+count+' 個單元完成',`<a href="#projects" class="button light">${ic('flag',17)}專題交付 ${keys.filter(k=>state.projects[k]===7).length} / 64</a>`)+
    `<div class="scoreboard">${Object.entries(skills).map(([key,name])=>`<div><span>${name}</span><strong>${keys.filter(k=>(state.badges[k]||0)&bits[key]).length}<small> / ${keys.length}</small></strong></div>`).join('')}
     <a href="#diagnosis/review"><span>到期複習</span><strong>${failed} ${ic('arrow',18)}</strong></a></div>
    <div class="cols"><section class="sheet"><h2>學習地圖</h2>${regions.map(z=>{
      const n=z.ids.filter(done).length;
      return `<a class="progress-item" href="#area/${z.id}"><span>${z.name}</span>
        <progress aria-label="${z.name}完成數" value="${n}" max="13"></progress><small>${n} / 13</small></a>`
    }).join('')}</section><div class="stack">
    <section class="sheet"><h2>備份與轉移</h2>
      <p>下載的 JSON 含數學進度、實驗參數、收藏、診斷、錯題、專題文字和跨島設定。程式草稿請在編輯器另行下載。</p>
      <div class="actions"><button class="button primary" id="export">${ic('download',16)}匯出進度</button>
        <button class="button light" id="import">匯入 JSON</button><input type="file" id="import-file" accept=".json" hidden></div>
      <p id="import-status" role="status"></p>
      <details><summary>離線版與其他三座島如何同步？</summary>
        <p>同一網站和瀏覽器直接讀取 Python、C++ 與 Git 的進度。離線檔或不同瀏覽器可能無法共用，請先在各島匯出，再到此匯入。只保存已完成的課號快照。可讀取即時紀錄時以即時資料優先。</p></details>
      <a id="practice-pack" class="link" download="CodeTree-math.zip">${ic('download',16)}下載雙語實作與測資</a>
    </section>
    <section class="sheet"><h2>我的收藏 · ${star.length}</h2>
      ${star.map(id=>row(id)).join('')||'<p>點課堂上方的星號，把想深入的題目保存在這裡。</p>'}</section>
    <section class="sheet"><h2>四島學習進度</h2>
      <p>數學 ${count} / ${keys.length}　·　Python ${courseKeys.filter(k=>k[0]==='P'&&done(k)).length} / 270　·　C++ ${courseKeys.filter(k=>k[0]==='C'&&done(k)).length} / 354　·　Git ${courseKeys.filter(k=>k[0]==='G'&&done(k)).length} / 40</p>
      <a href="#plan" class="link">每週共 ${state.hours} 小時 · 前往排程 ${ic('arrow',16)}</a></section>
    </div></div>`;
  $('#practice-pack').href=MATH.pack?'data:application/zip;base64,'+MATH.pack:'practice/CodeTree-math.zip';
  $('#export').onclick=()=>download(JSON.stringify(state,null,2),'CodeTree-math-progress.json','application/json');
  $('#import').onclick=()=>$('#import-file').click();
  const status=$('#import-status');
  $('#import-file').onchange=async e=>{
    const input=e.target,file=input.files[0];
    if(!file)return;
    input.value='';
    try{
      if(file.size>6*1024*1024)throw Error('超過 6 MiB，請使用原始進度檔。');
      const data=JSON.parse(await file.text());
      const dialog=$('#confirm-import');
      let apply;
      if(valid(data)){
        dialog.querySelector('p').textContent='將以這份檔案取代本頁的數學進度與跨島計畫。現有程式草稿和程式島進度都會保留。可取消後先匯出備份。';
        apply=()=>state=Object.fromEntries(Object.keys(empty()).map(k=>[k,data[k]]))
      }else{
        const ids=data?.v===2&&languages.includes(data.track)&&data.courses&&typeof data.courses==='object'&&!Array.isArray(data.courses)&&
          Object.entries(data.courses).every(([k,n])=>own(C,k)&&C[k].track===data.track&&bounded(n,3))?
          Object.keys(data.courses).filter(k=>data.courses[k]===3):gitCompleted(data);
        if(!ids)throw Error('無法辨認進度版本或課號。');
        dialog.querySelector('p').textContent=`匯入 ${tracks[data.track]} 已完成的 ${ids.length} 個課號，取代該島舊快照。其他資料維持原狀。`;
        apply=()=>{
          for(const k of Object.keys(state.records))if(C[k].track===data.track)delete state.records[k];
          ids.forEach(k=>state.records[k]=true)
        }
      }
      dialog.returnValue='back';
      dialog.onclose=()=>{
        if(dialog.returnValue!=='ok')return;
        apply();elsewhere=languageHistory();save();showProgress();say('已載入進度')
      };
      dialog.showModal()
    }catch(error){status.textContent='匯入失敗，原紀錄保留。'+(error instanceof SyntaxError?'檔案不是有效的 JSON。':error.message)}
  }
}
