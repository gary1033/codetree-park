// The editor owns a separate, local draft. It never alters the recorded
// walkthrough, mastery, progress export or the answer key.
const ProgramLab=(()=>{
  const engine=ProgramRunner;
  const drafts=new Map();
  let current;
  const suffix=bluePark?'.cpp':'.py';
  const storageKey=c=>'codetree.editor.v1.'+c;
  function pageURL(c){
    if(DATA.math)return location.hash;
    const [lesson,mode='run']=c.split('-');
    if(DATA.coursebook&&Object.hasOwn(DATA.coursebook,lesson))return '#learn/'+lesson+'/'+mode;
    return Trails.href(lesson)+'/'+mode
  }
  const preset=(s,i)=>s.inputs[i];
  const cleanInput=text=>text.replace(/\r\n?/g,'\n');
  const stdin=text=>text&&!text.endsWith('\n')?text+'\n':text;
  const same=(value,expected)=>cleanInput(value).replace(/\n$/,'')===expected;
  const statusText={isolate:'準備多執行緒環境',fetch:'載入執行引擎',prepare:'準備執行環境',compile:'編譯 C++',link:'連結程式',run:'執行中'};
  function tabs(guide){
    return `<div class="lab-modes${guide?.demo?.web?' has-project':''}" role="group" aria-label="程式練習方式">
      <button data-mode-tab="trace" aria-pressed="true" aria-controls="lesson-walk">${ic('code',17)}程式推演</button>
      <button data-mode-tab="run" aria-pressed="false" aria-controls="playground">${ic('edit',16)}編輯執行</button>
      ${guide?'<button data-mode-tab="fix" aria-pressed="false" aria-controls="playground">'+ic('target',16)+'除錯練習</button>':''}
      ${guide?.demo?.web?'<button data-mode-tab="project" aria-pressed="false" aria-controls="playground">'+ic('flag',16)+'作品實驗</button>':''}
    </div>`
  }
  function read(c){
    if(drafts.has(c))return drafts.get(c);
    try{
      const d=JSON.parse(localStorage.getItem(storageKey(c)));
      if(typeof d?.source==='string'&&typeof d.input==='string'&&d.source.length<=131072&&d.input.length<=65536)
        return {source:d.source,input:d.input,force:d.force===true};
    }catch{}
    return null;
  }
  function form(c,s){
    const filename=c+suffix;
    const badge=bluePark?'C++20 · Clang 23':'CPython 3.13';
    const keys=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl';
    const isolated=engine.iso()&&new URLSearchParams(location.search).get('threads')==='1';
    const ioHelp=bluePark?'cin 會依序讀取數值或單字，getline(cin, line) 可以讀一整行。':'input() 每次會讀一行。讀取兩個整數可以寫 a, b = map(int, input().split())。';
    return `${s.repair?Intensive.fixInside(s):s.project?Intensive.demoInside(s.project):""}<div class="bench">
      <div class="source-desk">
        <div class="file-top"><strong>${ic('code',17)}${filename}</strong>
          <div>
            <button data-lab="restore" title="還原本章的可執行範例" aria-label="還原範例">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4v6h6M3 10a9 9 0 1 1 1.7 8"/></svg><span>還原</span></button>
            <button data-lab="copy" title="複製目前的程式" aria-label="複製目前的程式">${ic('copy',16)}<span>複製</span></button>
            <button data-lab="download" title="下載目前的程式" aria-label="下載目前的程式">${ic('download',16)}<span>下載</span></button>
            <button data-lab="expand" title="放大編輯區" aria-label="放大編輯區" aria-pressed="false">${ic('expand',17)}</button>
          </div>
        </div>
        <div class="revert-strip" hidden><span>已還原範例和測資。</span><button data-lab="undo">復原我的修改</button></div>
        <div id="code-editor"></div>
        <div class="file-info"><span class="draft-state"></span><span class="cursor-place">第 1 行，第 1 欄</span>
          <button data-lab="wrap" aria-pressed="true">自動換行</button></div>
      </div>
      <section class="console-desk" aria-label="測資與程式執行結果">
        <div class="input-area">
          <div class="io-heading"><label for="program-stdin">標準輸入 <small>stdin</small></label>
            <button data-lab="clear">清空輸入</button></div>
          <div class="input-help">${esc(s.knob)} · ${esc(s.editor.format)}</div>
          <div class="input-presets" ${s.project?'hidden':''} role="group" aria-label="載入範例測資">
            ${s.project?'':s.inputs.map((value,i)=>`<button data-input-case="${i}" aria-label="載入第 ${i+1} 組測資 ${esc(value)}">${esc(value)}</button>`).join('')}
          </div>
          <textarea id="program-stdin" aria-label="標準輸入 stdin" rows="3" maxlength="65536" spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" placeholder="輸入自己的測資，可分多行"></textarea>
          <div class="run-row">
            <button data-lab="execute" class="run-primary" aria-keyshortcuts="Control+Enter Meta+Enter">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="currentColor"><path d="M4 2.7Q4 1.4 5.4 2.1L17 9q1.3 1 0 2L5.4 17.9Q4 18.6 4 17.3Z"/></svg>執行程式<kbd>${keys} ↵</kbd>
            </button>
            <button data-lab="stop" hidden><i></i>停止執行</button>
            <button data-lab="all" ${s.project?'hidden':''} title="${s.repair||s.challenge?'用三組測資核對修正後的預期輸出':'依序執行本章三組測資，與原範例比對'}">${ic('list',17)}跑 3 組</button>
          </div>
          ${DATA.stepLab?`<button class="step-draft" data-lab="diagram" title="另外執行追蹤版，不更動評分或草稿">${ic('fork',17)}圖解我的程式 <small>逐行看變數和記憶體</small></button>`:''}
          ${s.extra?`<div class="unit-extra">
            <button data-lab="extra" title="用同一份程式跑另一組測資，保留自訂輸入">${ic('play',15)}加測一組</button>
            <details><summary>先看加測輸入</summary><pre>${esc(s.extra.stdin)}</pre><p>自訂輸入會保留，加測另行比對。</p></details>
          </div>`:''}
          ${s.suite?`<div class="unit-suite">
            <button data-lab="suite">${ic('list',17)}專題測試 · ${s.suite.length} 組</button>
            <small>含課堂 3 組、加測和 ${s.suite.length-4} 個新情境。只比對核心功能，保留自訂輸入與進度。</small>
          </div>`:''}
          <small class="engine-size"></small>
        </div>
        <div class="result-area" data-state="idle">
          <div class="io-heading"><h3>執行結果</h3><span class="run-status" role="status" aria-live="polite">尚未執行</span></div>
          <progress hidden aria-label="下載引擎"></progress>
          <div class="result-empty">${s.project?'程式已附資料。先按「執行程式」，再改變資料觀察差異。':'改改程式或選一組測資，按「執行程式」看結果。'}</div>
          <div class="result-detail" hidden>
            ${s.extra?`<div class="unit-extra-input" hidden>加測輸入<pre>${esc(s.extra.stdin)}</pre></div>`:''}
            <div class="batch-tabs" hidden role="group" aria-label="各組比對結果"></div>
            ${s.suite?`<div class="suite-input" hidden><b></b><pre></pre></div>`:''}
            <small class="last-run" hidden>程式或測資已修改，下方是上次的結果。</small>
            <div class="stream-head"><strong>標準輸出 <small>stdout</small></strong><button data-lab="copy-output">${ic('copy',14)} 複製輸出</button></div>
            <pre class="run-out" id="program-stdout" tabindex="0" aria-label="標準輸出 stdout"></pre>
            <section class="error-log" hidden>
              <div class="stream-head"><strong>錯誤與診斷 <small>stderr</small></strong><button data-lab="line" hidden></button></div>
              <pre id="program-stderr" tabindex="0" aria-label="錯誤訊息 stderr"></pre>
              <p class="run-advice" hidden></p>
              <button class="compat" data-lab="compat" hidden>切換相容模式</button>
              <a class="online-run" target="_blank" rel="noopener noreferrer" hidden href="${esc(DATA.online+pageURL(c))}">開啟線上課堂 ${ic('out',15)}</a>
            </section>
            <div class="run-summary"></div>
            <details class="reference-out" hidden><summary></summary><pre aria-label="${s.challenge||s.repair?'改寫後預期輸出':'原範例輸出'}"></pre>
              ${s.extra?`<p class="unit-extra-why" hidden>${Classroom.inline(s.extra.why)}</p>`:''}</details>
          </div>
        </div>
      </section>
    </div>
    <div class="editor-foot">
      <details class="run-help"><summary>${ic('info',15)}測資、快捷鍵與執行限制</summary>
        <div>
          <p ${s.project?'hidden':''}>本章程式讀取第一行作為「${esc(s.knob)}」。切換測資只更換輸入欄。${ioHelp} 測資在按下執行前填好，非空文字的最後一行會補換行，讀完就到檔案結尾。</p>
          <p>${s.project?'作品中的資料直接寫在程式內，可在左側改動。若你改成 input()，請在輸入欄逐行提供測資，讀完就到檔案結尾。':'「跑 3 組」會使用目前程式搭配本章的三組測資，逐一比對'+(s.repair||s.challenge?'修正後的預期輸出':'原始輸出')+'。自訂輸入會保留，結果不計入推演進度。'}</p>
          <p id="code-keyboard">${keys} + Enter 執行，${keys} + Z 復原，${keys} + F 尋找。Tab 縮排，按 Esc 再按 Tab 可離開編輯器。</p>
          <p>${badge} 透過 WebAssembly 在瀏覽器內執行，僅支援單檔和內建程式庫。${bluePark?'目標平台是 32 位元 WASI。使用標準標頭，例如 &lt;iostream&gt;，不含 GCC 專屬的 bits/stdc++.h。':'包含 SQLite，無法安裝額外套件。'} 每次都從空白工作目錄開始，無法連外或讀取電腦上的檔案。</p>
          <p>每次執行上限 8 秒，${bluePark?'編譯另計 60 秒，':''}程式記憶體上限 256 MiB，輸出上限約 64 KiB。草稿和測資只存於本機瀏覽器，不含在學習進度匯出檔。請勿輸入密碼或金鑰。</p>
          <label class="force-thread"><input type="checkbox" id="force-threads">手動啟用多執行緒</label>
          <small>自動偵測常見用法。${bluePark?'最多同時開啟 8 個工作執行緒。':'最多同時開啟 4 個工作執行緒。'} 若瀏覽器要求相容模式，切換後請再按執行。</small>
          <div class="run-notices"><button data-lab="licenses" class="text-action">下載編輯器與程式授權</button>
            <a href="${location.protocol==='file:'?new URL('engine/NOTICES.txt',DATA.online).href:'engine/NOTICES.txt'}" target="_blank" rel="noopener noreferrer">執行引擎授權 ${ic('out',14)}</a></div>
        </div>
      </details>
      ${isolated?'<button data-lab="normal" class="text-action">回一般模式看影片</button>':'<span>'+ic('disk',15)+'程式與測資留在瀏覽器</span>'}
    </div>`
  }

  function explain(text) {
    const hints=[
      [/EOFError|EOF when reading/,'程式要讀取的行數比目前的測資多。每呼叫一次 input() 就要提供一行。'],
      [/IndentationError|TabError/,'檢查前一行的冒號和下一行縮排。建議同一層都用 4 個空格。'],
      [/invalid literal for int|could not convert string to float/,'輸入無法轉成數字。請檢查輸入格式，以及是否要用 split() 拆開同一行的數字。'],
      [/ZeroDivisionError|divide by zero/,'檢查分母。先處理它等於 0 的情況，再執行除法。'],
      [/UnboundLocalError/,'同一函式裡有賦值時，這個名稱通常屬於區域變數。檢查是否每條分支都先寫入，再讀取。'],
      [/AttributeError/,'先查點號左邊目前的值與型別。若它是 None，請確認前一步是否把只會修改原物件的方法回傳值拿來用了。'],
      [/not enough values to unpack|too many values to unpack/,'核對右邊有幾個項目，左邊有幾個名字。拆分輸入前，先確認文字有幾欄。'],
      [/TypeError|invalid operands/,'對照運算符或函式兩側的型別。特別留意剛讀進來的文字是否需要轉成數值，以及函式所需的引數數量。'],
      [/RecursionError/,'找出遞迴的停止條件，再檢查每次呼叫是否都讓問題縮小。可以先用較小的測資觀察呼叫堆疊。'],
      [/SyntaxError/,'從箭頭標示的字元往前看，檢查冒號、括號和引號是否完整。'],
      [/NameError|undeclared identifier/,'檢查名稱的拼字、大小寫和宣告位置，以及目前能否使用這個變數。'],
      [/IndexError|out_of_range/,'先印出索引和容器長度。索引從 0 開始時，最後一個有效位置是長度減 1。'],
      [/KeyError/,'這個鍵不在字典裡。先查看 keys()，再決定要處理哪種缺值情況。'],
      [/cannot start a thread|can't start new thread/,'可在「執行限制」手動啟用多執行緒，或減少同時執行的工作數。'],
      [/ModuleNotFoundError/,'檢查匯入名稱。網頁版只提供內建的程式庫，額外套件需在電腦上安裝。'],
      [/expected ';'/,'檢查標示行與上一行的結尾，敘述後可能少了分號。'],
      [/expected expression/,'這個位置需要可以算出值的運算式。檢查等號、逗號或運算符後面是否漏了內容。'],
      [/no matching function/,'沒找到能接受這組引數的函式。對照函式宣告的參數個數與型別，再檢查是否需要參考或常數參考。'],
      [/undefined symbol/,'連結器找不到實作。檢查 main() 或呼叫的函式是否有定義，並核對引數型別。'],
      [/bits\/stdc\+\+\.h/,'請改用標準標頭，例如輸入輸出用 <iostream>，動態陣列用 <vector>。']
    ];
    return hints.find(([pattern])=>pattern.test(text))?.[1]||'';
  }

  function errorLine(c,errorText,source){
    const sourceLine=Number(bluePark
      ? errorText.match(new RegExp(c+'\\.cpp:(\\d+):\\d+: (?:fatal )?error'))?.[1]
      : [...errorText.matchAll(new RegExp(c+'\\.py", line (\\d+)','g'))].pop()?.[1]);
    return Number.isInteger(sourceLine)&&sourceLine>0&&sourceLine<=source.split('\n').length?sourceLine:0
  }
  function results(root,c,s,editor,readDraft){
    const q=selector=>root.querySelector(selector);
    const box=q('.result-area'),status=q('.run-status'),meter=q('progress');
    const out=q('#program-stdout'),err=q('#program-stderr'),summary=q('.run-summary');
    const reference=q('.reference-out'),line=q('[data-lab="line"]'),advice=q('.run-advice');
    const compare=q('.batch-tabs'),copy=q('[data-lab="copy-output"]'),message=q('.last-run');
    let entries=[],start=null,batch=false,extra=false,suite=false,busy=false,stopping=false;
    const batchSize=()=>suite?s.suite.length:s.inputs.length;
    const matches=row=>row.result.code===0&&!row.result.fault&&(s.compare||same)(row.result.stdout,row.expected);
    function clear(){
      entries=[];start=null;
      box.dataset.state='idle';status.textContent='尚未執行';
      q('.result-detail').hidden=true;q('.result-empty').hidden=false;
      meter.hidden=true;compare.hidden=true;compare.replaceChildren();
    }
    function stale(){
      if(!start)return;
      const now=readDraft();
      message.hidden=start.source===now.source&&(batch||extra||start.input===now.input)&&start.force===now.force;
      line.hidden=!line.dataset.errorLine||!message.hidden;
    }
    function streams(result,done){
      const errorText=result.stderr+(result.fault?(result.stderr&&!result.stderr.endsWith('\n')?'\n':'')+result.fault:'');
      q('.error-log').hidden=!errorText;
      err.textContent=errorText;
      out.textContent=result.stdout;
      out.dataset.empty=!result.stdout&&done?'沒有標準輸出':!result.stdout?'等待程式輸出…':'';
      copy.hidden=!result.stdout;
      q('[data-lab="compat"]').hidden=!result.compat;
      q('.online-run').hidden=location.protocol!=='file:'||!result.fault;
      const sourceLine=errorLine(c,errorText,start.source),valid=!!sourceLine;
      line.dataset.errorLine=valid?sourceLine:'';
      line.textContent=valid?'跳到第 '+sourceLine+' 行':'';
      line.hidden=!valid||!message.hidden;
      advice.textContent=done?explain(errorText):'';advice.hidden=!advice.textContent;
    }
    function select(i){
      const row=entries[i];
      if(!row)return;
      const {result,input,expected}=row;
      compare.querySelectorAll('[data-result-case]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
      streams(result,true);
      const info=Number.isInteger(result.code)?'結束碼 '+result.code:'';
      const time=result.elapsed>=1000?(result.elapsed/1000).toFixed(2)+' 秒':Math.ceil(result.elapsed)+' 毫秒';
      summary.textContent=[batch&&!suite?'測資 '+input:'',info,'總計 '+time].filter(Boolean).join('  ·  ');
      reference.hidden=expected===null||result.code!==0||!!result.fault;
      reference.open=false;
      reference.querySelector('summary').textContent=s.repair||s.challenge?
        (matches(row)?'與預期輸出相同':'輸出不同，查看預期值'):(matches(row)?'與原範例輸出相同':'輸出不同，查看原範例');
      if(extra)reference.querySelector('summary').textContent=matches(row)?'加測通過，查看推導':'查看加測預期與推導';
      if(suite){
        const test=s.suite[i];
        const label=q('.suite-input');
        label.hidden=false;
        label.querySelector('b').textContent=(i+1)+' · '+test.title+'　輸入';
        label.querySelector('pre').textContent=test.stdin;
        reference.querySelector('summary').textContent=matches(row)?'比對通過，查看推導':'查看預期輸出與推導';
        q('.unit-extra-why').innerHTML=Classroom.inline(test.why);
      }
      reference.querySelector('pre').textContent=expected||'';
      reference.classList.toggle('different',!matches(row));
      stale();
    }
    function begin(draft,mode){
      clear();start=draft;busy=true;stopping=false;
      suite=mode==='suite';batch=suite||mode==='all';extra=mode==='extra';
      if(s.suite)q('.suite-input').hidden=true;
      if(s.extra){
        q('.unit-extra-input').hidden=!extra;
        q('.unit-extra-why').hidden=!(extra||suite);
        if(extra)q('.unit-extra-why').innerHTML=Classroom.inline(s.extra.why);
        q('.unit-extra details').open=false
      }
      box.dataset.state='busy';status.textContent='準備中';
      q('.result-empty').hidden=true;q('.result-detail').hidden=false;
      reference.hidden=true;summary.textContent='';message.hidden=true;
      compare.hidden=!batch;
      streams({stdout:'',stderr:''},false);
    }
    function update(result,done,total){
      if(!busy||stopping)return;
      const prefix=extra?'加測 · ':batch?'第 '+(entries.length+1)+' / '+batchSize()+' 組 · ':'';
      meter.hidden=!total;
      if(total){meter.max=total;meter.value=done}
      const pct=total?' '+Math.floor(done*100/total)+'%':'';
      const text=prefix+statusText[result.phase]+pct;
      if(status.textContent!==text)status.textContent=text;
      if(!total)streams(result,false);
    }
    function add(input,result) {
      const v=s.project?-1:s.inputs.indexOf(input.replace(/\n$/,''));
      const row={input,result,expected:suite?s.suite[entries.length].stdout:extra?s.extra.stdout:v===-1?null:s.cases[v].join('\n')};
      entries.push(row);
      const index=entries.length-1;
      if(batch){
        const b=document.createElement('button');
        b.dataset.resultCase=index;
        b.dataset.same=matches(row);
        b.textContent=(index+1)+' · '+(matches(row)?'相同':result.fault||result.code?'錯誤':'不同');
        if(suite){
          b.title=s.suite[index].title;
          b.setAttribute('aria-label',b.textContent+'　'+b.title)
        }
        b.disabled=true;compare.appendChild(b);
      }
      select(index);
    }
    function end(cancelled){
      busy=false;
      meter.hidden=true;
      compare.querySelectorAll('button').forEach(b=>b.disabled=false);
      const failed=entries.findIndex(row=>row.result.code!==0||row.result.fault);
      const result=entries.at(-1)?.result;
      const passed=entries.filter(matches).length;
      let text='執行完成',state='ok';
      if(cancelled||!result){text='已停止';state='stopped'}
      else if(failed!==-1){
        const {phase,compat,fault}=entries[failed].result;
        text=compat?'需要相容模式':fault.includes('超過 8 秒')?'執行逾時':({
          compile:'編譯失敗',link:'連結失敗',run:'執行錯誤',fetch:'下載失敗',prepare:'啟動失敗',isolate:'無法啟用多執行緒'
        })[phase]||'執行錯誤';
        state=compat?'notice':'error';
      }else if(extra){
        text=passed?'加測通過':'加測輸出不同';
        state=passed?'ok':'notice'
      }else if(batch){
        text=(suite?'專題測試 ':'')+passed+' / '+batchSize()+' 組相同';
        state=passed===batchSize()?'ok':'notice';
        if(!suite&&state==='ok'&&s.challenge&&root.isConnected)s.onPass?.();
      }else if(result.stderr){text='完成，含診斷訊息';state='notice'}
      if(batch&&entries.length<batchSize())text+=' · 跑完 '+entries.length+' / '+batchSize()+' 組';
      if(batch&&!suite&&root.isConnected&&!cancelled)s.onBatch?.(state==='ok',entries,start.source);
      status.textContent=text;box.dataset.state=state;
      const diff=entries.findIndex(row=>!matches(row));
      select(cancelled?entries.length-1:failed>=0?failed:diff>=0?diff:0);
    }
    return {begin,update,add,end,stale,clear,select,
      cancel(){stopping=true;status.textContent='正在停止'},
      line(){if(line.dataset.errorLine&&message.hidden)editor.line(Number(line.dataset.errorLine))},
      output:()=>out.textContent
    };
  }

  function workspace(root,c,s,variant){
    const q=v=>root.querySelector(v),btn=action=>q('[data-lab="'+action+'"]');
    root.innerHTML=form(c,s);
    if(s.repair||s.challenge){
      btn('restore').title='還原這題的起始程式';
      btn('restore').setAttribute('aria-label',btn('restore').title);
      q('.reference-out pre').setAttribute('aria-label','預期輸出');
      if(s.repair)q('[data-save-solution]').onclick=()=>download(s.solution,c+'-answer.py','text/plain;charset=utf-8');
    }
    if(s.project){
      btn('restore').title='還原這份作品的原始碼';
      btn('restore').setAttribute('aria-label',btn('restore').title);
      q('#program-stdin').placeholder='原作品不需輸入，可改寫成 input() 再在此填測資';
    }
    const stdoutInput=q('#program-stdin'),saved=q('.draft-state'),force=q('#force-threads');
    const format=q('.input-help').textContent;
    const sample=i=>({source:s.editor.code,input:preset(s,i),force:false});
    const previous=read(c),initial=previous||sample(variant());
    stdoutInput.value=initial.input;force.checked=initial.force;
    let control=null,alive=true,backup=null,setting=false,editor,report,changedInput=!!previous;
    const readDraft=()=>({source:editor.read(),input:stdoutInput.value,force:force.checked});
    const busy=b=>{
      btn('execute').hidden=b;btn('stop').hidden=!b;
      if(btn('diagram'))btn('diagram').disabled=b;
      if(s.extra)btn('extra').disabled=b;
      if(s.suite)btn('suite').disabled=b;
      btn('all').disabled=b;btn('restore').disabled=b;btn('undo').disabled=b;
      root.dataset.running=String(b);
    };
    function store(){
      const draft=readDraft();
      drafts.set(c,draft);
      try{
        if(draft.source.length>131072)throw Error();
        localStorage.setItem(storageKey(c),JSON.stringify(draft));
        saved.textContent='草稿已存於本機';
        return true;
      }catch{
        saved.textContent='僅暫存於本頁，請下載';
        return false;
      }
    }
    function paint(){
      root.querySelectorAll('[data-input-case]').forEach((b,i)=>{
        b.setAttribute('aria-pressed',String(stdoutInput.value===preset(s,i)));
      });
      q('.input-help').textContent=editor.read()===s.editor.code?format:s.project?'自訂程式 · 可輸入多行':'自訂程式 · 可輸入多行，或載入本章範例';
      const threads=force.checked||engine.needsThreads(editor.read());
      const size=engine.remaining(threads);
      const note=q('.engine-size');
      const bytes=(size/1e6).toFixed(1);
      note.textContent=[threads?'多執行緒':'',size?'首次執行會載入約 '+bytes+' MB':'引擎已就緒','執行上限 8 秒'].filter(Boolean).join(' · ');
      report.stale();
    }
    function update(){
      if(setting||!alive)return;
      q('.revert-strip').hidden=true;backup=null;
      changedInput=true;
      store();paint();
    }
    function choose(input){
      stdoutInput.value=input;
      update();
    }
    function replace(draft){
      setting=true;
      editor.replace(draft.source);
      stdoutInput.value=draft.input;force.checked=draft.force;
      setting=false;changedInput=true;
      store();report.clear();paint();
    }
    function restore(){
      backup=readDraft();
      replace(sample(variant()));
      q('.revert-strip').hidden=false;
    }
    function undo(){
      if(backup)replace(backup);
      backup=null;q('.revert-strip').hidden=true;
    }
    function switchMode(enabled){
      if(!store()){say('瀏覽器未允許儲存草稿。先下載程式，避免切換時遺失。');return}
      const url=new URL(location.href);
      if(enabled)url.searchParams.set('threads','1');
      else url.searchParams.delete('threads');
      url.hash=pageURL(c);
      location.replace(url.href);
    }
    async function copy(text){
      try{await navigator.clipboard.writeText(text);say('已複製。')}
      catch{
        if(text===editor.read())download(text,c+suffix,'text/plain;charset=utf-8');
        else download(text,c+'-output.txt','text/plain;charset=utf-8');
        say('瀏覽器未允許複製，已將內容下載為文字檔。')
      }
    }
    async function run(mode='single'){
      if(control||!alive||root.hidden)return;
      const draft=readDraft();
      if(!draft.source.trim()){say('請輸入程式碼，或從上方還原範例。');editor.focus();return}
      if(draft.source.length>131072){say('程式過長。請將單一檔案縮短至 131,072 字元內。');return}
      const controller=new AbortController();
      const {signal}=controller;
      control=controller;
      const inputs=mode==='suite'?s.suite.map(item=>item.stdin):mode==='all'?s.inputs:[mode==='extra'?s.extra.stdin:draft.input];
      busy(true);report.begin(draft,mode);
      const mobile=matchMedia('(max-width:800px)').matches;
      if(mobile)btn('stop').scrollIntoView({block:'start'});
      try{
        for(const input of inputs){
          const result=await engine.run({
            source:draft.source,filename:c+suffix,input:stdin(cleanInput(input)),
            threads:draft.force||engine.needsThreads(draft.source),
            signal,update:report.update
          });
          if(!alive)return;
          report.add(input,result);
          if(signal.aborted||result.phase!=='run'||result.fault&&!result.crash)break;
        }
      }catch(error){
        if(alive)report.add(draft.input,{phase:'prepare',stdout:'',stderr:'',fault:error.message,elapsed:0,code:null});
      }finally{
        if(alive){
          report.end(signal.aborted);
          busy(false);
          paint();
          if(!root.hidden&&mobile)q('.run-row').scrollIntoView({block:'start'});
        }
        control=null;
      }
    }
    function stop(){
      if(control){report.cancel();control.abort()}
    }
    function expand(yes){
      const button=btn('expand');
      root.classList.toggle('wide',yes);
      document.body.classList.toggle('editor-open',yes);
      button.setAttribute('aria-pressed',String(yes));
      button.title=yes?'縮回課堂（Esc）':'放大編輯區';
      button.setAttribute('aria-label',button.title);
      button.innerHTML=ic(yes?'shrink':'expand',17);
      editor.measure();
      if(!yes)root.scrollIntoView({block:'nearest'});
    }
    function escape(e){
      if(e.key==='Escape'&&root.classList.contains('wide')&&!e.defaultPrevented&&!document.querySelector('.step-studio[open]'))expand(false)
    }
    const actions={
      diagram:button=>{
        if(!DATA.stepLab||control||!alive||root.hidden)return;
        const d=readDraft();
        if(!d.source.trim()||d.source.length>131072){say('請輸入程式碼並控制在 131,072 字元內。');editor.focus();return}
        StepLab.draft(c,d,stdin(cleanInput(d.input)),button,errorText=>{
          const line=errorLine(c,errorText,d.source);
          return {line,advice:explain(errorText),focus:()=>{
            if(!alive||!line||d.source!==editor.read())return;
            editor.line(line)
          }}
        })
      },
      execute:()=>run(),all:()=>run('all'),extra:()=>s.extra&&run('extra'),
      suite:()=>s.suite&&run('suite'),stop,restore,undo,
      wrap:b=>{const enabled=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(enabled));editor.wrap(enabled)},
      expand:()=>expand(!root.classList.contains('wide')),
      copy:()=>copy(editor.read()),
      'copy-output':()=>copy(report.output()),
      download:()=>download(editor.read(),c+suffix,'text/plain;charset=utf-8'),
      clear:()=>{choose('');stdoutInput.focus()},
      line:()=>report.line(),
      licenses:()=>download(DATA.runtime.notices+(DATA.stepLab?.kit?.notices||''),'CodeTree-LICENSE.txt','text/plain;charset=utf-8'),
      compat:()=>switchMode(true),normal:()=>switchMode(false)
    };
    const handleAction=e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.dataset.lab)actions[b.dataset.lab]?.(b);
      else if(b.dataset.inputCase!==undefined)choose(preset(s,Number(b.dataset.inputCase)));
      else if(b.dataset.resultCase!==undefined)report.select(Number(b.dataset.resultCase));
    };
    root.addEventListener('click',handleAction);
    window.addEventListener('keydown',escape);
    window.addEventListener('pagehide',stop);
    stdoutInput.addEventListener('input',update);
    force.addEventListener('change',update);
    stdoutInput.addEventListener('keydown',e=>{
      if((e.ctrlKey||e.metaKey)&&e.key==='Enter'&&!e.isComposing){e.preventDefault();run()}
    });
    editor=CodeTreeEditor.create({
      parent:q('#code-editor'),doc:initial.source,isCpp:bluePark,onChange:update,run,
      onPosition:(line,col)=>q('.cursor-place').textContent='第 '+line+' 行，第 '+col+' 欄'
    });
    report=results(root,c,s,editor,readDraft);
    saved.textContent=previous?'已載入本章草稿':s.project?'本章作品':s.repair||s.challenge?'起始程式':'本章範例';
    paint();busy(false);
    return {
      open(){
        if(!changedInput)stdoutInput.value=preset(s,variant());
        paint();editor.measure()
      },
      hide(){stop();if(root.classList.contains('wide'))expand(false)},
      destroy(){
        alive=false;stop();engine.forget();
        root.removeEventListener('click',handleAction);
        document.body.classList.remove('editor-open');
        window.removeEventListener('keydown',escape);
        window.removeEventListener('pagehide',stop);
        editor.destroy();
      }
    };
  }
  function mount(el,c,s,variant){
    const panel=el.querySelector('#experiment'),root=panel.querySelector('#playground');
    const walk=panel.querySelector('#lesson-walk');
    let active=null;
    const demo=s.guide?.demo;
    const project=demo?.web?{project:demo,inputs:[''],knob:'內建案例',editor:{code:demo.code,format:'可直接執行，不需填入測資'}}:null;
    function show(mode,jump=false){
      const run=mode!=='trace';
      const id=mode==='fix'||mode==='project'?c+'-'+mode:c;
      panel.dataset.mode=run?'run':'trace';
      walk.hidden=run;root.hidden=!run;
      panel.querySelectorAll('[data-mode-tab]').forEach(button=>{
        button.setAttribute('aria-pressed',String(button.dataset.modeTab===mode))
      });
      if(run){
        if(active!==mode){
          current?.destroy();active=mode;
          current=workspace(root,id,mode==='fix'?s.guide.fix:mode==='project'?project:s,mode==='run'?variant:()=>0);
        }
        current.open();
      }else current?.hide();
      const hash=run?pageURL(id):Trails.href(c);
      if(location.hash!==hash)history.replaceState(history.state,'',hash);
      if(jump)panel.scrollIntoView({block:'start',behavior:'instant'});
    }
    el.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if(!b)return;
      if(b.dataset.modeTab)show(b.dataset.modeTab);
      else if('goRun' in b.dataset)show('run',true);
      else if('goFix' in b.dataset)show('fix',true);
      else if('goProject' in b.dataset&&project)show('project',true);
      else if(b.dataset.scrollTo==='experiment')show('trace');
    },true);
    const openFix=s.guide&&location.hash===pageURL(c+'-fix');
    const openProject=demo&&location.hash===pageURL(c+'-project');
    if(openProject&&!project){
      requestAnimationFrame(()=>{if(el.isConnected)el.querySelector('.local-lab').scrollIntoView({block:'start',behavior:'instant'})})
    }else if(openFix||openProject||location.hash===pageURL(c)){
      show(openFix?'fix':openProject?'project':'run');
      requestAnimationFrame(()=>{if(el.isConnected)panel.scrollIntoView({block:'start',behavior:'instant'})})
    }
  }
  function detach(){current?.destroy();current=null}
  function standalone(root,id,unit){
    detach();
    current=workspace(root,id,unit,()=>0);
    current.open();
  }
  return {tabs,mount,detach,standalone};
})();
