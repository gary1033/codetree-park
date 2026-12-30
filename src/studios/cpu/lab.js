const StudioLab = (()=>{
  const {bin,hex,signed} = Chip;
  const titles = {bits:'八位元燈板',gates:'邏輯閘接線板',alu:'算術邏輯單元',register:'上升緣實驗',
                  bytes:'位元組排列',cache:'直接映射快取',machine:'8 位元教學機'};
  function describe(u,value) {
    switch (u.kind) {
      case 'bits':return bin(value)+'　/　0x'+hex(value);
      case 'gates':return value.join(' → ');
      case 'alu':return `A = ${u.a}　${value[0]}　B = ${value[1]}`;
      case 'register':return Object.entries({...u.signals,[u.edit]:value}).map(([k,v])=>k.padEnd(4)+[...v].join(' ')).join('\n');
      case 'bytes':return '低位址 → 高位址\n'+value.map(v=>'0x'+hex(v)).join(' · ');
      case 'cache':return '位址　'+value.join(' → ');
      default:return value;
    }
  }
  const reference = u=>`<pre>${esc(describe(u,u.answer))}</pre>`;
  const panel = (items)=>`<div class="readouts">${items.map(([name,value,hot])=>
    `<div class="${hot?'lit':''}"><small>${esc(name)}</small><strong>${esc(value)}</strong></div>`).join('')}</div>`;
  const choices = (name,ops,value)=>`<select aria-label="${name}">${ops.map(op=>
    `<option ${value===op?'selected':''}>${op}</option>`).join('')}</select>`;
  const led = n=>`<span class="led level-${n}">${n}</span>`;
  function table(cols,rows,focus=-1) {
    return `<div class="logic-scroll"><table><thead><tr>${cols.map(s=>`<th scope="col">${s}</th>`).join('')}</tr></thead>
      <tbody>${rows.map((row,i)=>`<tr class="${i===focus?'chosen':''}">${row.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  function byteBoard(v,name,interactive=true) {
    return `<div class="bits" role="group" aria-label="${name}">${[...bin(v)].map((bit,i)=>{
      const n=7-i;
      return interactive?`<button data-bit="${name}-${n}" aria-label="${name} 的 b${n}，位權 ${2**n}" aria-pressed="${bit==='1'}">
        <small>b${n}</small><span>${bit}</span><em>${2**n}</em></button>`:led(bit);
    }).join('')}</div>`;
  }
  function bits(v) {
    const terms = [...bin(v)].flatMap((bit,i)=>bit==='1'?[2**(7-i)]:[]);
    return `<p>點選燈號切換 0 和 1。下方數字是無號位權，粗線隔開兩組四位元。</p>
      ${byteBoard(v,'byte')}
      <div class="actions"><button class="button light" data-tool="invert">全部反相</button>
      <button class="button light" data-tool="plus">加 1</button><button class="link" data-tool="zero">全部熄滅</button></div>
      ${panel([['無號整數',v],['二補數',signed(v)],['十六進位','0x'+hex(v)]])}
      <div class="calculation"><strong>無號</strong>　${terms.join(' + ')||0} = ${v}<br>
      <strong>有號</strong>　${v>=128?'−128 + '+(v-128)+' = '+signed(v):'最高位是 0，讀值同為 '+v}</div>
      <p class="muted">加 1 只保留低八位。最高位在二補數中代表 −128，其他位權不變。</p>`;
  }
  function gates(u,v,at,free) {
    const rows = Chip.truth(v), target = Chip.truth(u.answer), selected=rows[at];
    const two = v.length===2;
    const options = v.map((op,i)=>`<label>第 ${i+1} 級 ${choices('第 '+(i+1)+' 級邏輯閘',Chip.gateNames,op)}</label>`).join('');
    const gate = (x,y,n,op,result)=>`<rect x="${x}" y="${y}" width="98" height="64" rx="15" class="block"></rect>
      <text x="${x+49}" y="${y+26}">${op}</text><text class="signal-${result}" x="${x+49}" y="${y+50}">${n} = ${result}</text>`;
    return `<div class="knobs">${options}</div>
      <div class="signal-buttons">${selected.input.map((bit,i)=>`<button data-in="${i}" aria-pressed="${!!bit}">${'ABC'[i]} ${led(bit)}</button>`).join('')}
      <b>Y ${led(selected.out)}</b></div>
      <svg class="circuit" viewBox="0 0 480 ${two?166:116}" role="img" aria-label="${two?'第一級輸出 T 為 '+selected.mid+'，':''}電路輸出 Y 為 ${selected.out}">
        ${selected.input.map((b,i)=>`<text x="39" y="${[42,84,144][i]}">${'ABC'[i]} · ${b}</text>
          <path class="wire-${b}" d="M72 ${[36,78,138][i]} ${i===2?'H262 V100 H286':'H130'}"/>`).join('')}
        ${gate(130,25,two?'T':'Y',v[0],selected.mid)}
        ${two?`<path class="wire-${selected.mid}" d="M228 57 H265 V66 H286"/>${gate(286,51,'Y',v[1],selected.out)}`:''}
        <path class="wire-${selected.out}" d="M${two?'384 83':'228 57'} H424"/><circle class="bulb-${selected.out}" cx="439" cy="${two?83:57}" r="14"/>
      </svg>
      <h3>真值表</h3><p class="muted">點選列號，將那組輸入送到上方的接線板。</p>
      ${table(['輸入',...'ABC'.slice(0,v.length+1),...two?['T']:[], 'Y',...free?[]:['目標','比對']],
          rows.map((r,i)=>[`<button class="link" data-at="${i}">${r.input.join('')}</button>`,...r.input,
          ...two?[r.mid]:[],led(r.out),...free?[]:[target[i].out,r.out===target[i].out?'符合':'不同']]),at)}`;
  }
  function alu(v,a) {
    const [op,b] = v, result = Chip.alu(op,a,b);
    const input = (key,n)=>`<label>${key} <input type="number" min="0" max="255" value="${n}" data-num="${key}" aria-label="運算元 ${key}"></label>`;
    return `<div class="knobs">${input('A',a)}<label>指令 ${choices('ALU 指令',Chip.operations,op)}</label>${input('B',b)}</div>
      <p class="muted">用數字欄或按燈號改值。驗收會固定你的指令與 B，讓 A 走過 0 到 255。</p>
      <div class="alu-board"><div><b>A</b>${byteBoard(a,'A')}</div><div><b>B</b>${byteBoard(b,'B')}</div>
        <div><b>結果</b>${byteBoard(result.out,'out',false)}</div></div>
      ${panel([['無號結果',result.out],['有號結果',signed(result.out)],['十六進位','0x'+hex(result.out)]])}
      <div class="flagrow">${[['C','進位'],['V','有號溢位'],['N','最高位'],['Z','結果為零']].map(([key,name])=>
        `<span>${key} ${led(result[key]??'—')}<small>${name}</small></span>`).join('')}</div>
      <div class="calculation">${result.math===null?`逐位計算　${bin(a)} ${op} ${bin(b)} = ${bin(result.out)}。本模型的邏輯運算不定義 C、V。`:
        `無號輸入　${a} ${op==='ADD'?'+':'−'} ${b} = ${result.raw}　→　${result.out}<br>
         有號輸入　(${signed(a)}) ${op==='ADD'?'+':'−'} (${signed(b)}) = ${result.math}　→　${signed(result.out)}
         ${op==='SUB'?'<br>本機 SUB 的 C=1 表示無須借位。':''}`}</div>`;
  }
  function register(u,v,at,free) {
    const rows = Chip.waveform(u,v), target = Chip.waveform(u,u.answer).map(r=>r.q).join('');
    const r = rows[at];
    const rowsData = {...u.signals,[u.edit]:v,Q:rows.map(s=>s.q).join(''),...free?{}:{'目標':target}};
    const rowLabels = ['CLK','D','EN','RST','Q'];
    const wave = (name,i)=>{
      const y = 22+i*43;
      let path = 'M70 '+(y+17);
      for (let k=0;k<6;k++) {
        const x = 70+k*78;
        if (!i) path+=` H${x+12} V${y-5} H${x+51} V${y+17} H${x+78}`;
        else path+=` H${x+(name==='Q'?12:0)} V${y+(+rowsData[name][k]?-5:17)} H${x+78}`;
      }
      return `<text x="32" y="${y+12}">${name}</text><path class="trace ${name==='Q'?'result-wave':''}" d="${path}"/>`;
    };
    return `<p>改動 <b>${u.edit}</b> 那一列。每欄記錄一次上升緣，Q 顯示該拍更新後的值。</p>
      <div class="wave-inputs"><span>拍</span>${rows.map((_,i)=>`<button data-at="${i}" aria-pressed="${at===i}">${i+1}</button>`).join('')}
        ${Object.entries(rowsData).map(([name,s])=>`<b>${name}</b>${[...s].map((b,i)=>name===u.edit?
          `<button aria-label="第 ${i+1} 拍的 ${name}" data-pulse="${i}" aria-pressed="${b==='1'}">${b}</button>`:led(b)).join('')}`).join('')}</div>
      <svg class="circuit timing" viewBox="0 0 555 230" role="img" aria-label="六拍時序圖，Q 依序為 ${rowsData.Q}">
        <rect x="${70+at*78}" y="4" width="78" height="220" class="pulse-focus"/>
        ${rows.map((_,i)=>`<path d="M${82+i*78} 10 V218" class="tick"/>`).join('')}
        ${rowLabels.map(wave).join('')}</svg>
      ${stepper(at,5,'拍',1)}
      <p class="calculation">第 ${at+1} 拍　RST=${r.rst}，EN=${r.en}，D=${r.d}。${r.reason}，Q 從 ${r.before} 變成 ${r.q}。</p>`;
  }
  function bytes(v) {
    const little=v[1]*256+v[0], big=v[0]*256+v[1];
    return `<p>每個地址儲存八個位元。欄位輸入十六進位，或直接按下方燈號。</p>
      ${v.map((n,i)=>`<div class="knobs"><label>位址 ${i}　0x<input data-hex="${i}" aria-label="位址 ${i} 的十六進位值" maxlength="2" value="${hex(n)}"></label><small>十進位 ${n}</small></div>
        ${byteBoard(n,'M'+i)}`).join('')}
      <div class="actions"><button class="button light" data-tool="swap">交換位元組</button></div>
      ${panel([['小端序','0x'+hex(little,4)],['大端序','0x'+hex(big,4)]])}
      <div class="calculation">小端序　${v[1]} × 256 + ${v[0]} = ${little}<br>
      大端序　${v[0]} × 256 + ${v[1]} = ${big}</div>
      <a href="https://developer.mozilla.org/en-US/docs/Glossary/Endianness" target="_blank" rel="noopener noreferrer" class="link">MDN · 位元組順序 ${ic('out',16)}</a>`;
  }
  function stepper(at,last,unit='步',start=0) {
    return `<div class="stepper"><button class="button light" data-at="0" ${at===0?'disabled':''}>起點</button>
      <button class="button light" data-at="${at-1}" ${at===0?'disabled':''}>上一步</button>
      <span aria-live="polite">${at+start} / ${last+start} ${unit}</span>
      <button class="button primary" data-at="${at+1}" ${at>=last?'disabled':''}>下一步</button>
      <button class="button light" data-at="${last}" ${at>=last?'disabled':''}>末步</button></div>`;
  }
  function cache(u,v,at,free) {
    const rows=Chip.cache(v), r=rows[at], hits=rows.slice(0,at+1).filter(s=>s.hit).length;
    const variableB = !free && u.exercise!=='neighbor';
    const choose = i=>`<label>${variableB?'B':'第 '+(i+1)+' 筆'} <select data-address="${i}" aria-label="第 ${i+1} 筆位址">${Array.from({length:32},(_,j)=>
      variableB && j%2?'':`<option ${v[i]===j?'selected':''}>${j}</option>`).join('')}</select></label>`;
    const b=bin(r.addr,5);
    return `<p>資料區有 32 個位元組。快取共 4 列，每列裝 2 個位元組，初始皆空。</p>
      <div class="knobs">${free?v.map((_,i)=>choose(i)).join(''):u.exercise==='neighbor'?
        choose(1)+choose(3):choose(1)}</div>
      <div class="accesses">${rows.map((s,i)=>`<button data-at="${i}" aria-pressed="${i===at}" aria-label="第 ${i+1} 次讀取位址 ${s.addr}">
        <b>${s.addr}</b><span>${s.hit?'命中':'未中'}</span></button>`).join('')}</div>
      ${stepper(at,rows.length-1,'次',1)}
      <div class="address-parts"><span>標籤 <b>${b.slice(0,2)}</b></span><span>列號 <b>${b.slice(2,4)}</b></span><span>偏移 <b>${b[4]}</b></span></div>
      ${table(['快取列','標籤','區塊','位址範圍'],r.slots.map((block,i)=>[i,...block===null?['—','—','空']:[block>>2,block,block*2+'、'+(block*2+1)]]),r.line)}
      <p class="calculation">讀取 ${r.addr} → 區塊 ${r.block} → 第 ${r.line} 列。${r.hit?'標籤相符，直接命中。':r.old===null?'這一列是空的，載入整塊。':'標籤不同，換出區塊 '+r.old+'，載入區塊 '+r.block+'。'}
      <br>到這一步命中 ${hits} / ${at+1} 次，命中率 ${(100*hits/(at+1)).toFixed(1)}%。</p>`;
  }

  function machineControls(u) {
    return `<div class="machine-rule"><p>PC 是下一條指令的編號，A 為 8 位元累加器。資料從 M[0] 開始，其餘補 0。每步執行一條完整指令，上限 256 步。</p>
      <details><summary>教學機指令速查</summary>
        <p>程式區與 32 個資料位元組分開。指令與標籤不分大小寫，分號後為註解。可用十進位、0x 或 0b，最多 64 條指令。</p>
        ${table(['指令','用途'],runtime.isa)}</details></div>
      <div class="machine-input"><label>測資<select id="vector">${u.cases.map((c,i)=>
        `<option value="${i}">第 ${i+1} 組</option>`).join('')}<option value="custom">自訂</option></select></label>
        <label>初始資料 <input id="memory-input" maxlength="210" value="${u.cases[0].data.join(', ')}" spellcheck="false"></label></div>
      <label for="machine-code" class="muted">教學機指令　·　修改後按「從頭執行」</label>
      <textarea id="machine-code" maxlength="6000" rows="${Math.min(12,Math.max(5,u.starter.split('\n').length))}" spellcheck="false" autocapitalize="off"></textarea>
      <div class="actions"><button id="run" class="button light">${ic('play',16)}從頭執行</button>
      <span class="muted" id="run-state" role="status"></span></div>`;
  }
  function machineView(run,at) {
    const {program,frames,error} = run, end = frames.length-1;
    const s=frames[at], prev=frames[at-1];
    const changes = index=>prev && prev.mem[index]!==s.mem[index];
    const thisOp = s.last===null?'起點':program[s.last].text;
    const lines = program.map((line,i)=>{
      const focus = s.pc===i, last = s.last===i;
      const button = `<span>${focus?s.halted?'■':'▶':last?'✓':''}</span><b>${i}</b><code>${esc(line.text)}</code>`;
      return `<div class="inst ${focus?'next-inst':last?'last-inst':''}">${button}</div>`;
    }).join('');
    return `<div class="time-control">
      ${stepper(at,end)}</div>
      <div class="processor"><div class="program"><h3>PC　指令</h3><div class="listing" tabindex="0">${lines}</div>
        <p class="muted">▶ 下一條　✓ 剛執行　■ 停機</p></div>
        <div class="registers">
          ${panel([['PC',s.pc,prev&&prev.pc!==s.pc],['A',s.a,prev&&prev.a!==s.a],['A 二進位',bin(s.a)]])}
          <div class="step-note" role="status"><b>${esc(thisOp)}</b>　${esc(s.why)}</div>
          <div class="output-line"><b>輸出</b><span>${s.output.join('　')||'尚無輸出'}</span></div>
          <h3>資料記憶體 <small>亮框是本步讀寫的位置</small></h3>
          <div class="memory-grid">${s.mem.map((n,i)=>`<span class="${s.addr===i?'accessed':''} ${changes(i)?'changed':''}">
            <small>${i}</small>${n}</span>`).join('')}</div>
        </div></div>
      ${error?`<p class="notice bad">${esc(error)} 可回看停止前的步驟。</p>`:''}`;
  }
  function mount({u,root,free,draftId,pass}) {
    const machine = u.kind==='machine';
    const checkLabel = machine?'檢查 '+u.cases.length+' 組':u.kind==='alu'?'檢查 256 組':u.kind==='gates'?'檢查真值表':'檢查結果';
    root.innerHTML = `<div class="spread"><h2>${titles[u.kind]}</h2><span id="draft"></span></div>
      ${machine?machineControls(u):''}
      <div id="screen"></div>
      <div class="actions lab-actions">
        ${free?'':`<button class="button primary" id="check">${ic('check',16)}${checkLabel}</button>`}
        <button class="button light" id="starter">還原題目</button>
        <button class="link" id="download-code">${ic('download',16)}${machine?'下載指令':'下載設定'}</button>
      </div><div id="feedback" class="notice" role="status"></div><div id="reports"></div>
      <p class="muted">本島採用自訂的 8 位元教學模型。時序、快取與指令各自獨立，步數不代表真實 CPU 的時脈週期。</p>`;
    const screen = $('#screen'), feedback = $('#feedback'), reports = $('#reports');
    const hasOperand = u.kind==='alu';
    // The graded answer contains only the operation and B. Preserve a chosen test input A as well.
    const valid = d=>Chip.validate(u,d) || (hasOperand && Number.isInteger(d?.a) && d.a>=0 &&
      d.a<=255 && Chip.validate(u,d.value));
    const draft = draftFor(draftId,u.starter,valid);
    const initial = structuredClone(draft.initial);
    let v=hasOperand && !Array.isArray(initial)?initial.value:initial;
    let undo=null, at=0, a=hasOperand?initial.a??u.a:undefined, run=null;
    const code=$('#machine-code'), data=$('#memory-input'), vector=$('#vector');
    function updateFields(html) {
      // A change event can fire while moving to the next field. Keep controls in the DOM
      // so the pending pointer click or Tab key still reaches its destination.
      if (!screen.childElementCount) {screen.innerHTML=html;return;}
      const fresh=document.createElement('template');
      fresh.innerHTML=html;
      const selector='input,select,[data-bit],.knobs small,.readouts,.flagrow,.calculation,.alu-board>div:last-child .bits';
      const next=fresh.content.querySelectorAll(selector);
      screen.querySelectorAll(selector).forEach((el,i)=>{
        const item=next[i];
        if (el.matches('input,select')) el.value=item.value;
        else if (el.hasAttribute('data-bit')) {
          el.setAttribute('aria-pressed',item.getAttribute('aria-pressed'));
          el.querySelector('span').textContent=item.querySelector('span').textContent;
        } else el.replaceChildren(...item.childNodes);
      });
    }
    function draw() {
      const active = document.activeElement;
      const focus = screen.contains(active)?[...screen.querySelectorAll('button,input,select')].indexOf(active):-1;
      switch (u.kind) {
        case 'bits':screen.innerHTML=bits(v);break;
        case 'gates':screen.innerHTML=gates(u,v,at,free);break;
        case 'alu':updateFields(alu(v,a));break;
        case 'register':screen.innerHTML=register(u,v,at,free);break;
        case 'bytes':updateFields(bytes(v));break;
        case 'cache':screen.innerHTML=cache(u,v,at,free);break;
        case 'machine':
          // Keep the range input connected for the full pointer drag.
          if (!run) screen.replaceChildren();
          if (run) {
            if (!$('#scrub')) screen.innerHTML='<input type="range" min="0" aria-label="選擇執行步驟" id="scrub"><div id="frame"></div>';
            $('#scrub').max=run.frames.length-1;
            $('#scrub').value=at;
            $('#frame').innerHTML=machineView(run,at);
            const listing=$('.listing'), next=$('.next-inst')||$('.last-inst');
            if (next) listing.scrollTop=next.offsetTop-listing.clientHeight/2+next.offsetHeight/2;
          }
      }
      if (focus>=0) screen.querySelectorAll('button,input,select')[focus]?.focus({preventScroll:true});
    }
    function outcome(text='',state='') {
      feedback.textContent=text;
      feedback.className='notice '+state;
      if (state) feedback.dataset.verdict=state==='good'?'pass':'retry';
      else delete feedback.dataset.verdict;
    }
    function changed(fromButton=false) {
      if (!fromButton) undo=null;
      $('#starter').textContent=undo===null?'還原題目':'復原帶入前的草稿';
      draft.save(structuredClone(hasOperand?{a,value:v}:v));
      outcome();
      reports.replaceChildren();
      if (machine) {
        run=null;
        $('#run-state').textContent='程式已修改，請從頭執行。';
      }
      draw();
    }
    function replay() {
      run=null;at=0;
      try {
        const values=data.value.trim()?data.value.trim().split(/[,\s，]+/).map(s=>Chip.number(s,255)):[];
        run=Chip.execute(Chip.compile(v),values);
        $('#run-state').textContent=`共 ${run.frames.length-1} 步，${run.error?'尚未正常停機':'可逐步回放'}。`;
      } catch (err) {$('#run-state').textContent=err.message;}
      draw();
    }
    function pickVector(i) {
      vector.value=String(i);
      data.value=u.cases[i].data.join(', ');
      replay();
    }
    if (machine) {
      code.value=v;
      code.oninput=()=>{v=code.value;changed();};
      code.onkeydown=e=>{if (e.key==='Enter' && (e.ctrlKey||e.metaKey)) {e.preventDefault();replay();}};
      vector.onchange=()=>{
        if (vector.value==='custom') {data.focus();data.select();}
        else pickVector(+vector.value);
      };
      data.oninput=()=>{
        vector.value='custom';run=null;draw();
        $('#run-state').textContent='初始資料已修改，請從頭執行。';
      };
      $('#run').onclick=replay;
      replay();
    } else draw();
    screen.onclick=e=>{
      const button=e.target.closest('button');
      if (!button || button.disabled) return;
      const d=button.dataset;
      if (d.at!==undefined) {at=+d.at;draw();return;}
      if (d.in!==undefined) {at^=1<<(v.length-Number(d.in));draw();return;}
      if (d.bit) {
        const [name,n]=d.bit.split('-'),mask=1<<n;
        if (name==='A') {a^=mask;changed();return;}
        if (name==='byte') v^=mask;
        else if (name==='B') v[1]^=mask;
        else v[Number(name[1])]^=mask;
      } else if (d.pulse!==undefined) {
        const i=+d.pulse;
        v=v.slice(0,i)+(v[i]==='0'?'1':'0')+v.slice(i+1);at=i;
      } else if (d.tool==='plus') v=(v+1)&255;
      else if (d.tool==='invert') v^=255;
      else if (d.tool==='zero') v=0;
      else if (d.tool==='swap') v.reverse();
      else return;
      changed();
    };
    screen.oninput=e=>{
      if (e.target.id==='scrub') {at=+e.target.value;draw();}
    };
    screen.onchange=e=>{
      const el=e.target, d=el.dataset;
      if (el.id==='scrub') return;
      if (d.num) {
        if (!/^\d+$/.test(el.value) || +el.value>255) {draw();outcome('A 和 B 請使用 0 到 255 的整數。','bad');return;}
        if (d.num==='A') {a=+el.value;changed();return;}
        v[1]=+el.value;
      } else if (d.hex!==undefined) {
        if (!/^[\da-f]{1,2}$/i.test(el.value)) {draw();outcome('請填一或兩位十六進位數字。','bad');return;}
        v[+d.hex]=parseInt(el.value,16);
      } else if (d.address!==undefined) {
        const i=+d.address;
        if (free || u.exercise==='neighbor') v[i]=+el.value;
        else v=Chip.addresses(u,+el.value);
        at=i;
      } else if (el.matches('select')) v[[...screen.querySelectorAll('select')].indexOf(el)]=el.value;
      else return;
      changed();
    };
    $('#starter').onclick=()=>{
      if (undo===null) {undo=structuredClone({v,a});v=structuredClone(u.starter);a=u.a;}
      else {({v,a}=undo);undo=null;}
      at=0;
      changed(true);
      if (machine) {code.value=v;replay();}
    };
    $('#download-code').onclick=()=>download(describe({...u,a},v)+'\n','CodeTree-'+u.id+(machine?'.asm':'.txt'));
    if (free) return;
    $('#check').onclick=()=>{
      let error='';
      if (machine) {
        reports.replaceChildren();
        try {
          const checks=Chip.verifyProgram(u,Chip.compile(v));
          const count=checks.filter(r=>!r.diff).length;
          error=count===checks.length?'':'通過 '+count+' / '+checks.length+' 組。選擇下方測資回放。';
          reports.innerHTML=checks.map((r,i)=>`<button class="cpu-report" data-test="${i}">
            <b>第 ${i+1} 組</b><span>${u.cases[i].data.join(', ')}</span><span>${esc(r.diff||'通過 · '+r.steps+' 步')}</span>${ic('right',15)}</button>`).join('');
          replay();
        } catch (err) {error=err.message;}
      } else error=Chip.verify(u,v);
      if (error) outcome(error,'bad');
      else {outcome('實作通過！可以接著回答觀察題。','good');pass();}
    };
    reports.onclick=e=>{
      const btn=e.target.closest('[data-test]');
      if (!btn) return;
      pickVector(+btn.dataset.test);
      screen.scrollIntoView({block:'start'});
    };
  }
  return {mount,reference};
})();
