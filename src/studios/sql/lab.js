const StudioLab = (()=>{
  const fields = {rides:['id','name','zone','price','wait'],guests:['id','name','points'],
    sales:['id','guest_id','ride_id','qty'],stock:['id','qty'],reservations:['id','guest_id']};
  function table(cols,rows,label) {
    return `<div class="sql-scroll" role="region" aria-label="${esc(label)}" tabindex="0"><table>
      <caption>${esc(label)}　·　${rows.length} 列</caption>
      <thead><tr>${cols.map(c=>`<th scope="col">${esc(c)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(row=>`<tr>${row.map(v=>`<td>${v===null?'<i>NULL</i>':esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function help(message) {
    const hints = [
      [/no such table/i, '找不到資料表。先檢查 FROM 或 JOIN 後面的表名，以及同一段指令是否已經建表。'],
      [/no such column/i, '找不到欄位。對照上方資料表，檢查拼字與別名。文字值請用單引號包住。'],
      [/ambiguous column name/i, '不同資料表都有這個欄名。請加上表名或別名，例如 sales.id。'],
      [/no such function/i, 'SQLite 找不到這個函數。請確認拼字，並查閱這一區的延伸閱讀。'],
      [/misuse of aggregate/i, '彙總是在分組後計算。檢查分組的條件是否應放在 HAVING，或需要先用子查詢算出結果。'],
      [/foreign key constraint/i, '外鍵找不到對應資料。請核對遊客或設施的編號。'],
      [/unique constraint/i, '鍵值重複。請先找出已存在的編號或名稱，再決定要新增還是更新。'],
      [/not null constraint/i, '必填欄位收到 NULL。請對照表格結構和傳入值的順序。'],
      [/check constraint/i, '資料未通過 CHECK。對照表格結構，查看數值是否超出允許範圍。'],
      [/syntax error|incomplete input|unrecognized token/i, '請從錯誤附近往前找，檢查逗號、引號、括號和關鍵字的先後順序。'],
      [/readonly database/i, '這一題驗收的是查詢，請改用 SELECT 讀取結果。'],
    ];
    const hint = hints.find(([pattern])=>pattern.test(message))?.[1];
    return `<p class="notice bad">${hint?esc(hint)+'<br>':''}${esc(message)}</p>`;
  }
  const reference = u => `<pre>${esc(u.answer)}</pre>`;
  function mount({u,root,free,draftId,pass}) {
    const tabs = [...new Set(u.tables.concat(Object.keys(runtime.tables)))];
    root.innerHTML = `<div class="spread sql-top"><h2>${ic('disk',19)} SQLite 實驗室</h2>
      <label>資料集<select id="day">${runtime.days.map((d,i)=>`<option value="${i}">${d.name}</option>`).join('')}</select></label></div>
      <p class="muted">${free?'每次執行都從原始資料開始。可以一次輸入多句 SQL，最後用 SELECT 查出改動。':COURSE.intro}</p>
      <div class="source-row" role="group" aria-label="原始資料表">
      ${tabs.map(name=>`<button data-table="${name}">${name} <span>${runtime.tables[name][0]}</span></button>`).join('')}
      <button data-table="schema">表格結構</button></div>
      <div id="source"></div>
      <div class="spread editor-head"><label for="sql-editor">SQL 編輯器</label><span id="draft"></span></div>
      <textarea id="sql-editor" dir="ltr" spellcheck="false" autocorrect="off" autocapitalize="off" maxlength="12000" rows="${Math.max(4,Math.min(11,u.starter.split('\n').length+2))}"></textarea>
      <div class="actions">
        <button id="run" class="button ${free?'primary':'light'}" title="Ctrl 或 ⌘ 加 Enter">${ic('play',16)}執行 SQL</button>
        ${free?'':`<button id="check" class="button primary">${ic('check',16)}檢查三組</button>`}
        <button id="explain" class="link">查詢計畫</button>
        <button id="stop" class="link" hidden>停止</button>
        <button id="starter" class="link">還原題目</button>
        <button id="download-code" class="link">${ic('download',15)}下載 SQL</button>
      </div>
      <div id="feedback" class="notice" role="status"></div>
      <div id="reports"></div>
      <details class="sql-note"><summary>怎麼讀結果與查詢計畫？</summary>
        <p>查詢題以最後一個結果的值和欄序驗收，除非題目指定，欄名可不同。寫入題會核對資料表，交易題另核對步驟。三組結果相同仍無法證明所有資料都正確。</p>
        <p>「查詢計畫」適用單一 SELECT。找出 SCAN 或 SEARCH，看看 SQLite 決定如何讀表。有索引也可能掃描整張表。
        <a class="link" href="https://www.sqlite.org/eqp.html" target="_blank" rel="noopener noreferrer">讀計畫說明 ↗</a></p>
        <p>每次用新的記憶體資料庫，練習指令不會改動電腦上的檔案。每次上限 24 句、每張結果表 120 列與 40 欄，逾時會停止。</p>
        <details><summary>sql.js 1.17.0 授權</summary><pre>${esc(runtime.license)}</pre></details>
      </details>`;
    const input = $('#sql-editor'), day = $('#day'), feedback = $('#feedback'), reports = $('#reports');
    let worker, timer, tab = tabs[0], undo = null;
    const draft = draftFor(draftId,u.starter,v=>typeof v==='string' && v.length<=12000);
    input.value = draft.initial;
    function source() {
      const d = runtime.days[Number(day.value)];
      for (const b of all('[data-table]')) b.setAttribute('aria-pressed',String(b.dataset.table===tab));
      $('#source').innerHTML = tab==='schema'?`<pre>${esc(runtime.schema)}</pre>`:
        `<p class="muted">${esc(runtime.tables[tab][1])}</p>`+table(fields[tab],d.rows[tab],d.name+' · '+tab);
    }
    source();
    function stop() {
      clearTimeout(timer);
      worker?.terminate();
      worker = null;
      $('#stop').hidden = true;
      for (const b of all('#run,#check,#explain')) b.disabled = false;
    }
    function notice(text,state='') {
      feedback.className = 'notice '+state;
      feedback.textContent = text;
    }
    function reset() {
      stop();
      notice('');
      reports.replaceChildren();
      delete feedback.dataset.verdict;
    }
    function changed() {
      reset();
      draft.save(input.value);
      $('#starter').textContent = undo===null?'還原題目':'復原帶入前的草稿';
    }
    for (const b of all('[data-table]')) b.onclick = ()=>{tab = b.dataset.table;source();};
    day.onchange = ()=>{reset();source();};
    input.oninput = ()=>{undo=null;changed();};
    $('#starter').onclick = ()=>{
      if (undo===null) {undo=input.value;input.value=u.starter;}
      else {input.value=undo;undo=null;}
      changed();
      input.focus();
    };
    $('#download-code').onclick = ()=>download(input.value,'CodeTree-'+u.id+'.sql');
    function report(r,check) {
      if (r.error) return help(r.error);
      const {results,trace,saved} = r.result;
      const tx = trace.filter(t=>t.points);
      let html = r.diff?`<p class="notice bad">${esc(r.diff)}</p>`:'';
      if (tx.length) {
        const guests = runtime.days.find(d=>d.name===r.name).rows.guests;
        html+=table(['交易動作',...guests.map(g=>'遊客 '+g[0])],
          [['原始點數',...guests.map(g=>g[2])],...tx.map(t=>[t.verb,...t.points])],'每步之後的點數');
      }
      if (u.write && saved[u.write]) html+=table(fields[u.write],saved[u.write],u.write+' 執行後');
      results.forEach((t,i)=>html+=table(t.cols,t.rows,'結果 '+(i+1)));
      if (!results.length && !u.write) html+='<p>沒有輸出資料列。可在同一段 SQL 最後加上 SELECT，查看修改結果。</p>';
      return html+`<p class="muted">${esc(trace.map(t=>t.verb+(t.count===null?'':' · '+t.count+' 列')).join(' → '))}</p>`;
    }
    function run(check=false,explain=false) {
      reset();
      const code = input.value.trim();
      if (!code) return notice('請先輸入 SQL。','bad');
      if (explain && !/^(SELECT|WITH)\b/i.test(code)) return notice('請用單一 SELECT 或 WITH 查詢看計畫。','bad');
      const url = URL.createObjectURL(new Blob([runtime.script],{type:'text/javascript'}));
      try { worker = new Worker(url); }
      catch { notice('瀏覽器無法啟動 SQLite 工作執行緒。可以下載練習包。','bad');return; }
      finally { URL.revokeObjectURL(url); }
      $('#stop').hidden = false;
      for (const b of all('#run,#check,#explain')) b.disabled = true;
      notice(check?'正在三組資料上驗收…':'執行中…');
      const active = worker;
      const fail = message=>{if (worker===active) {stop();notice(message,'bad');feedback.dataset.verdict='error';}};
      timer = setTimeout(()=>fail('已停止超過 5 秒的查詢。請先縮小資料量。'),5000);
      worker.onerror = ()=>fail('SQLite 執行失敗。請縮短指令或重新開啟課堂。');
      worker.onmessage = ({data})=>{
        if (active!==worker || !root.isConnected) return;
        if (data.error) return fail(data.error);
        stop();
        const list = data.reports;
        const count = list.filter(r=>!r.error && !r.diff).length;
        const ok = count===list.length;
        const first = list.findIndex(r=>r.error||r.diff);
        notice(check?ok?'三組都通過了！可以接著回答觀察題。':`通過 ${count} / 3 組。展開各天的結果找出差異。`:
          ok?(explain?'查詢計畫已產生，還未執行這份查詢。':'執行完成。'+(free?'':'再按「檢查三組」驗收。')):'請依錯誤訊息調整 SQL。',
          ok?check?'good':'':'bad');
        feedback.dataset.verdict = ok?(check?'pass':'run'):'retry';
        reports.innerHTML = list.map((r,i)=>`<details ${i===(first>=0?first:check?Number(day.value):0)?'open':''}>
          <summary>${r.name}　${r.error?'執行失敗':r.diff?'再試一次':check?'通過':explain?'計畫':'執行結果'}</summary>
          ${report(r,check)}</details>`).join('');
        if (check && ok) pass();
      };
      worker.postMessage({code,check,explain,days:check?runtime.days:[runtime.days[Number(day.value)]],
                          unit:u,wasm:runtime.wasm});
    }
    $('#stop').onclick = ()=>{stop();notice('已停止。原始資料和草稿都保留。');};
    $('#run').onclick = ()=>run();
    if (!free) $('#check').onclick = ()=>run(true);
    $('#explain').onclick = ()=>run(false,true);
    input.onkeydown = e=>{
      if (e.key==='Enter' && (e.ctrlKey||e.metaKey)) {e.preventDefault();run();}
    };
    return stop;
  }
  return {reference,mount};
})();
