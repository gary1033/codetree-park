const StudioLab = (()=>{
  const langs = {html:'HTML',css:'CSS',js:'JavaScript'};
  const reference = u=>Object.entries(u.answer).filter(([,s])=>s).map(([k,s])=>
    `<small>${langs[k]}</small><pre>${esc(s)}</pre>`).join('');
  function frame(parent,code,width,receive,tests=null,index=0,sample=null) {
    const node = document.createElement('iframe');
    node.setAttribute('sandbox','allow-scripts');
    node.setAttribute('title',tests?'作品檢查':'作品預覽');
    node.setAttribute('referrerpolicy','no-referrer');
    if (tests) {
      node.className = 'trial';
      node.tabIndex = -1;
      node.setAttribute('aria-hidden','true');
    }
    node.style.width = width?width+'px':'100%';
    const token = Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('');
    const policy = `default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-${token}'; base-uri 'none'; form-action 'none'`;
    const close = '<'+'/script>';
    const script = src=>`<script nonce="${token}">${src}${close}`;
    node.srcdoc = `<!doctype html><html lang="zh-Hant-TW"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><title>前端練習</title>${script(runtime.parser)}${script(runtime.frame)}</head><body></body></html>`;
    const channel = new MessageChannel();
    let timeout = setTimeout(()=>receive({error:'未能啟動預覽，請重新嘗試。'}),5000);
    node.addEventListener('load',()=>{
      if (!node.isConnected) return;
      // A newly loaded srcdoc can still have a 0 × 0 viewport. Read the host's layout
      // before sending the exercise, especially when replacing successive test frames.
      const viewport = node.clientWidth;
      if (tests && viewport!==width) {
        clearTimeout(timeout);
        receive({error:'無法建立指定寬度的測試畫面，請重新檢查。'});
        return;
      }
      node.contentWindow.postMessage({base:runtime.base,code,tests,index,sample,viewport},'*',[channel.port2]);
    },{once:true});
    channel.port1.onmessage = e=>{
      if (!node.isConnected) return;
      clearTimeout(timeout);
      receive(e.data);
    };
    parent.append(node);
    return {node,close(){clearTimeout(timeout);channel.port1.close();node.remove();}};
  }
  function mount({u,root,free,draftId,pass}) {
    const valid = v=>Object.keys(langs).every(k=>typeof v?.[k]==='string' && v[k].length<=12000);
    root.innerHTML = `<div class="spread"><h2>網頁編輯器</h2><span id="draft"></span></div>
      <div class="editor-tabs" role="group" aria-label="編輯語言">
        ${Object.entries(langs).map(([k,v])=>`<button data-file="${k}">${v}</button>`).join('')}</div>
      ${Object.entries(langs).map(([k,v])=>`<textarea id="code-${k}" aria-label="${v} 編輯器" spellcheck="false" autocapitalize="off" autocorrect="off" maxlength="12000" rows="9" wrap="off"></textarea>`).join('')}
      <div class="actions"><button id="run" class="button ${free?'primary':'light'}" title="Ctrl 或 ⌘ 加 Enter">${ic('play',16)}更新預覽</button>
      ${free?'':`<button class="button primary" id="check">${ic('check',16)}檢查作品</button>`}
      <button class="link" id="starter">還原題目</button><button class="link" id="download-code">${ic('download',15)}下載原始碼</button></div>
      <div id="feedback" role="status" class="notice"></div>
      <div id="reports"></div>
      <div class="spread preview-title"><h3>作品預覽</h3>
        <label>寬度<select id="preview-size"><option value="0">自動</option>
        ${[...new Set([320,...u.widths,640])].sort((a,b)=>a-b).map(w=>`<option value="${w}">${w} px</option>`).join('')}</select></label>
        <span class="muted" id="measure"></span></div>
      <div id="viewport"><div id="sample"></div></div>
      <div id="preview-status" role="status" class="muted"></div>
      <pre id="output" hidden></pre>
      <details class="scope"><summary>支援範圍與操作方式</summary>
        <p>HTML 欄只填頁面內容。支援常用文字、清單、表格、表單與語意元素。連結限頁內，表單不送出。CSS 接在 <button class="link" id="base-toggle" aria-expanded="false">預設樣式</button> 後，預覽不載入外部資源。</p>
        <pre id="base-css" hidden>${esc(runtime.base)}</pre>
        <p>按「更新預覽」或 Ctrl / ⌘ + Enter 執行。調整寬度會保留目前的互動狀態。較寬的預覽會等比例縮小。檢查時會另開獨立畫面，量測實際排版並依題目操作。</p>
        <p>JavaScript 採教學子集。支援變數、條件、函式、陣列方法、基本字串和數字運算、console.log、querySelector、querySelectorAll、文字、類別、表單屬性與事件。請以 forEach、map、filter 取代迴圈。物件字面值、非同步、外部程式庫和完整瀏覽器 API 不在練習範圍內。</p>
        <p>下載的文字檔保留三欄草稿。要在自己的瀏覽器直接開啟完整 HTML 範例，可下載練習包。請勿輸入個人資料。</p>
        <details><summary>Acorn 8.19.2 授權</summary><pre>${esc(runtime.license)}</pre></details>
      </details>`;
    const draft = draftFor(draftId,u.starter,valid);
    const inputs = Object.fromEntries(Object.keys(langs).map(k=>[k,$('#code-'+k)]));
    const sample = $('#sample'), viewport = $('#viewport'), size = $('#preview-size');
    const feedback = $('#feedback'), reports = $('#reports'), note = $('#preview-status');
    let preview, undo = null, trials = [];
    const read = ()=>Object.fromEntries(Object.entries(inputs).map(([k,el])=>[k,el.value]));
    const set = code=>{for (const [k,el] of Object.entries(inputs)) el.value = code[k];};
    function tab(key) {
      for (const b of all('[data-file]')) b.setAttribute('aria-pressed',String(b.dataset.file===key));
      for (const [k,el] of Object.entries(inputs)) el.hidden = key!==k;
    }
    set(draft.initial);
    tab(u.focus);
    for (const b of all('[data-file]')) b.onclick = ()=>tab(b.dataset.file);
    function clearTrials() {
      trials.forEach(t=>t.close());
      trials = [];
      if ($('#check')) $('#check').disabled=false;
    }
    function changed() {
      clearTrials();
      reports.replaceChildren();
      feedback.textContent = '';
      delete feedback.dataset.verdict;
      draft.save(read());
      note.textContent = '已編輯。按「更新預覽」載入新版本。';
      $('#starter').textContent = undo?'復原帶入前的草稿':'還原題目';
    }
    for (const input of Object.values(inputs)) {
      input.oninput = ()=>{undo=null;changed();};
      input.onkeydown = e=>{
        if (e.key==='Enter' && (e.ctrlKey || e.metaKey)) {e.preventDefault();run();}
      };
    }
    $('#starter').onclick = ()=>{
      if (undo) {set(undo);undo=null;}
      else {undo=read();set(u.starter);}
      changed();tab(u.focus);
    };
    $('#download-code').onclick = ()=>download(Object.entries(read()).map(([k,v])=>langs[k]+'\n'+v).join('\n\n'),'CodeTree-'+u.id+'.txt');
    $('#base-toggle').onclick = e=>{
      const el = $('#base-css');
      el.hidden=!el.hidden;
      e.target.setAttribute('aria-expanded',String(!el.hidden));
    };
    function fit() {
      if (!preview) return;
      const available = sample.clientWidth;
      const width = Number(size.value)||available;
      const scale = Math.min(1,available/width);
      preview.node.style.width = width+'px';
      preview.node.style.transform = 'scale('+scale+')';
      preview.node.style.height = Math.round(sample.clientHeight/scale)+'px';
      viewport.classList.toggle('scaled',scale<1);
    }
    const ro = new ResizeObserver(fit);
    ro.observe(sample);
    size.onchange = fit;
    function run(initial=false) {
      preview?.close();
      const output = $('#output');
      output.textContent = '';output.hidden = true;
      $('#measure').textContent = '';
      note.className = 'muted';
      note.textContent = '正在準備預覽…';
      // Reloading a saved draft never runs the learner's JavaScript automatically.
      const code = initial?{...u.starter,js:''}:read();
      preview = frame(sample,code,Number(size.value),data=>{
        if (data.error) {
          note.className = 'notice bad';
          note.textContent = '預覽未完成。'+data.error;
        } else if (data.log!==undefined) {
          output.hidden=false;
          output.textContent += data.log+'\n';
        } else if (data.width) {
          $('#measure').textContent = data.width+' px'+(data.tag?' · '+data.tag+' 外框 '+data.box+' px':'')+(data.overflow?' · 有水平溢出':'');
        } else if (data.checks) {
          note.textContent = initial?'目前顯示起始 HTML 與 CSS。按「更新預覽」載入草稿並執行腳本。':'已更新。可以直接操作上方網頁。';
        }
      });
      fit();
    }
    function check() {
      clearTrials();
      const code = read(), results = [];
      reports.replaceChildren();
      feedback.className = 'notice';
      feedback.textContent = '正在獨立畫面檢查作品…';
      delete feedback.dataset.verdict;
      $('#check').disabled=true;
      const cases = u.widths.map((width,i)=>({width,i,label:u.samples.length?'原題':width+' px'}));
      for (const sample of u.samples) cases.push({width:u.widths[0],i:0,sample,label:sample.label});
      function advance(at) {
        if (at===cases.length) {
          clearTrials();
          const ok = results.every(r=>r.ok);
          const n = results.filter(r=>r.ok).length;
          feedback.className = 'notice '+(ok?'good':'bad');
          feedback.textContent = ok?'作品通過檢查！可以接著回答觀察題。':`通過 ${n} / ${results.length} 組。請核對下方提示。`;
          feedback.dataset.verdict = ok?'pass':'retry';
          reports.innerHTML = results.map(r=>`<div class="trial-report ${r.ok?'matched':''}">
            <b>${esc(r.label)}</b><span>${esc(r.message)}</span></div>`).join('');
          if (ok) pass();
          return;
        }
        const c = cases[at];
        const trial = frame(root,code,c.width,data=>{
          if (!data.error && !data.checks) return;
          trial.close();
          const fail = data.checks?.find(t=>!t.ok);
          results.push({label:c.label,ok:!data.error&&!fail,
            message:data.error || (fail?fail.description+(fail.actual?'，目前為 '+fail.actual:''):'通過 '+data.checks.length+' 項檢查')});
          advance(at+1);
        },c.sample?.tests||u.tests,c.i,c.sample);
        trials.push(trial);
      }
      advance(0);
    }
    $('#run').onclick = ()=>run();
    if (!free) $('#check').onclick = check;
    run(true);
    return ()=>{clearTrials();ro.disconnect();preview?.close();};
  }
  return {mount,reference};
})();
