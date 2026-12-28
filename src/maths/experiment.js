// Values are precomputed with each lesson's Python solve, finite and in row-major order.
function valueAt(u,point){
  let index=0;
  u.params.forEach((p,i)=>index=index*(p.hi-p.lo+1)+point[i]-p.lo);
  return u.grid[index]
}
const fmt=n=>Number(Number(n).toPrecision(10)).toString().replace('-','−');
const coords=s=>s.split(' ').map(Number);
function currentPoint(u){return (state.samples[u.id]||coords(u.inputs[0])).slice()}
function experiment(u){
  const p=currentPoint(u);
  return `<p>${prose(u.task)}</p>
    <div class="lab-values"><div><small>${esc(u.result)}</small><strong id="reading" aria-live="polite"></strong></div><div id="difference"></div></div>
    <div id="special"></div>
    <div class="animate-row"><button id="animate" aria-pressed="false" class="link">▷ 逐格播放</button>
      <select id="play-axis" aria-label="播放哪個參數">${u.params.map((p,i)=>`<option value="${i}">${p.var} · ${esc(p.label)}</option>`).join('')}</select>
      <button id="one-step" aria-label="往後一格" class="link">下一格</button></div>
    <div class="knobs">${u.params.map(({var:k,label,lo,hi},i)=>`<label><span>${k} · ${esc(label)}<output id="v${i}">${p[i]}</output></span>
      <input aria-label="${esc(label)}" type="range" data-knob="${i}" min="${lo}" max="${hi}" step="1" value="${p[i]}">
      <small><span>${lo}</span><span>${hi}</span></small></label>`).join('')}</div>
    <div class="actions">
      <button id="keep" class="link">${ic('pin',15)} 固定比較點</button><button id="lab-reset" class="link">還原起點</button>
      <button id="to-editor" class="link">送到程式 ${ic('down',15)}</button></div>
    <details class="typed-input">
      <summary>直接輸入數值或載入課堂測資</summary>
      <form id="try-values">
        <div class="sample-buttons">${u.inputs.map((v,i)=>`<button type="button" data-trial="${i}">${i===3?'加測':'測資 '+(i+1)}</button>`).join('')}</div>
        <label for="trial-input">${esc(u.params.map(q=>q.var).join('　'))}　·　以空白分隔整數</label>
        <div><input type="text" id="trial-input" required autocomplete="off" spellcheck="false" placeholder="${u.inputs[0]}">
          <button class="button light" type="submit">套用</button></div>
        <small id="trial-status" role="status"></small>
      </form>
    </details>
    <div class="live-math">
      <div class="working-title"><strong>把這組數字代回去</strong><button class="link" id="sheet-md" title="下載 Markdown 實驗紀錄">${ic('download',15)}實驗紀錄</button></div>
      <div id="live-point"></div>
      <ol id="live-steps"></ol>
      <div class="live-answer"><span>${esc(u.result)}</span><b id="live-result"></b></div>
    </div>
    <div class="graph-head"><label>橫軸 <select aria-label="選擇橫軸" id="axis">${u.params.map((p,i)=>`<option value="${i}">${p.var} · ${esc(p.label)}</option>`).join('')}</select></label>
      <button class="link" id="csv">${ic('download',16)} CSV</button></div>
    <div id="sweep"></div>
    <details class="table-values"><summary>查看逐點數值</summary><div id="values"></div></details>
    <section class="objective"><h3>實驗任務</h3><p id="target"></p>
      <div class="actions"><button class="button primary" id="confirm-point">檢查這組輸入</button>
      <button class="link" id="tip">給我提示</button></div>
      <div role="status" id="feedback"></div>
    </section>`
}
function svgPlot(series,chosen,caption){
  const w=420,h=175,left=58,right=400,top=23,bottom=144;
  const values=series.map(p=>p[1]);
  let low=Math.min(...values),high=Math.max(...values);
  if(low===high){low-=1;high+=1}
  const x=i=>left+(right-left)*i/Math.max(series.length-1,1),y=v=>bottom-(bottom-top)*(v-low)/(high-low);
  const path=series.map(([,v],i)=>(i?'L':'M')+x(i).toFixed(2)+' '+y(v).toFixed(2)).join(' ');
  const tick=n=>Number(n.toPrecision(3)).toString().replace('-','−');
  const dots=series.length<61?series.map(([,v],i)=>`<circle cx="${x(i)}" cy="${y(v)}" r="2.5" fill="#137265"/>`).join(''):'';
  return `<svg aria-label="${esc(caption)}" role="img" viewBox="0 0 ${w} ${h}">
    ${[low,(low+high)/2,high].map(v=>`<path d="M${left} ${y(v)}H${right}" stroke="#c1d9d5" stroke-dasharray="4 4"/>
      <text x="${left-7}" y="${y(v)+4}" text-anchor="end">${tick(v)}</text>`).join('')}
    <path d="${path}" stroke="#137265" fill="none" stroke-linejoin="round" stroke-width="2.5"/>${dots}
    ${[0,series.length-1].map(i=>`<text x="${x(i)}" y="165" text-anchor="middle">${series[i][0]}</text>`).join('')}
    <line x1="${x(chosen)}" x2="${x(chosen)}" y1="${top}" y2="${bottom}" stroke="#a44926" stroke-dasharray="4 3"/>
    <circle cx="${x(chosen)}" cy="${y(values[chosen])}" r="6" fill="#f39849" stroke="#743311" stroke-width="1.8"/>
  </svg>`
}
function bindExperiment(u){
  const knobs=all('[data-knob]'),axis=$('#axis');
  let p=currentPoint(u),reference=p.slice(),rows=[];
  const targetPoint=coords(u.inputs.find(v=>!sameNumber(String(valueAt(u,coords(v))),u.answers[0])));
  const target=valueAt(u,targetPoint);
  $('#target').textContent='調整參數，讓「'+u.result+'」等於 '+fmt(target)+'。符合目標的輸入可能有好幾組。';
  const graphic=makeGraphic(u,setPoint);
  const play=$('#animate'),sel=$('#play-axis');
  let timer=null;
  sel.value=String(graphic?.animate??(u.params.length-1));
  axis.value=sel.value;
  function stop(){
    if(timer===null)return;
    clearInterval(timer);timer=null;
    play.setAttribute('aria-pressed','false');play.textContent='▷ 逐格播放';save()
  }
  function advance(auto=false){
    const next=p.slice(),i=+sel.value,{lo,hi}=u.params[i];
    next[i]=next[i]>=hi?lo:next[i]+1;
    setPoint(next,auto);
    if(auto&&next[i]>=hi)stop()
  }
  play.onclick=()=>{
    if(timer!==null)return stop();
    const {lo,hi}=u.params[+sel.value];
    play.textContent='Ⅱ 暫停';play.setAttribute('aria-pressed','true');
    timer=setInterval(()=>advance(true),Math.max(45,Math.min(600,8500/(hi-lo))));
    if(p[+sel.value]===hi)advance(true)
  };
  sel.onchange=()=>{stop();axis.value=sel.value;paint()};
  $('#one-step').onclick=()=>advance();
  const pauseOnHide=()=>{if(document.hidden)stop()};
  document.addEventListener('visibilitychange',pauseOnHide);
  function paint(){
    const v=valueAt(u,p),base=valueAt(u,reference),diff=v-base;
    $('#reading').textContent=fmt(v);
    $('#difference').innerHTML=`<small>比較點 (${reference.join(', ')})</small><b>差 ${diff>0?'+':''}${fmt(diff)}</b>`;
    knobs.forEach((knob,i)=>{knob.value=p[i];$('#v'+i).textContent=p[i]});
    const j=+axis.value,{lo,hi,label}=u.params[j];
    rows=Array.from({length:hi-lo+1},(_,i)=>{
      const point=p.slice();point[j]=lo+i;return [lo+i,valueAt(u,point),point]
    });
    $('#sweep').innerHTML=svgPlot(rows,p[j]-lo,label+'與'+u.result+'的關係，詳見逐點數值')+
      `<small>固定其他參數，橘點是目前值。連線只協助閱讀整數取樣。</small>`;
    if($('.table-values').open)paintTable();
    const [derived,...steps]=MathWork(u,p);
    $('#live-point').textContent=describePoint(u,p);
    $('#live-steps').innerHTML=steps.map(line=>`<li>${prose(line)}</li>`).join('');
    $('#live-result').textContent=sameNumber(String(derived),String(v))?fmt(v):'請重新核對';
    graphic?.update(p.slice(),v)
  }
  function paintTable(){
    $('#values').innerHTML=`<table><thead><tr><th>輸入</th><th>${esc(u.result)}</th></tr></thead><tbody>
      ${rows.map(([x,v,point])=>`<tr ${x===p[+axis.value]?'class="here"':''}><td>${point.join(' ')}</td><td>${fmt(v)}</td></tr>`).join('')}</tbody></table>`
  }
  function setPoint(next,auto=false){
    if(!auto)stop();
    if(next.some((v,i)=>!Number.isInteger(v)||v<u.params[i].lo||v>u.params[i].hi))return;
    p=next.slice();state.samples[u.id]=p.slice();$('#feedback').textContent='';
    if($('.typed-input').open){trial.value=p.join(' ');message.textContent=''}
    paint();if(!auto)save()
  }
  knobs.forEach((knob,i)=>knob.oninput=()=>{const next=p.slice();next[i]=+knob.value;setPoint(next)});
  axis.onchange=()=>{stop();sel.value=axis.value;paint()};
  $('.table-values').ontoggle=e=>{if(e.currentTarget.open&&e.currentTarget.isConnected)paintTable()};
  const trial=$('#trial-input'),message=$('#trial-status');
  $('.typed-input').ontoggle=e=>{
    if(e.currentTarget.isConnected&&e.currentTarget.open){stop();trial.value=p.join(' ');message.textContent=''}
  };
  all('[data-trial]').forEach(b=>b.onclick=()=>{
    const value=u.inputs[+b.dataset.trial];
    trial.value=value;setPoint(coords(value));message.textContent='已套用 '+value
  });
  all('[data-scenario]').forEach(b=>b.onclick=()=>{
    const test=u.scenarios[+b.dataset.scenario];
    setPoint(coords(test.stdin));
    $('#lab').scrollIntoView();say('已載入「'+test.title+'」的實驗測資，程式輸入仍保留。')
  });
  $('#try-values').onsubmit=e=>{
    e.preventDefault();stop();
    const fields=trial.value.trim().split(/\s+/),next=fields.map(Number);
    const ok=fields.length===u.params.length&&fields.every((v,i)=>/^[+-]?\d+$/.test(v)&&
      next[i]>=u.params[i].lo&&next[i]<=u.params[i].hi);
    if(!ok){message.textContent='請依序輸入 '+formatParams(u)+'。';trial.focus();return}
    setPoint(next);message.textContent='已套用 '+next.join(' ')
  };
  $('#sheet-md').onclick=()=>{
    stop();exportLab(u,reference,p,graphic?.describe?.())
  };
  $('#keep').onclick=()=>{stop();reference=p.slice();paint();say('已固定比較點。現在調整參數就能看到差值。')};
  $('#lab-reset').onclick=()=>{reference=coords(u.inputs[0]);graphic?.reset?.();setPoint(reference)};
  $('#sweep').onclick=e=>{
    const rect=$('#sweep svg').getBoundingClientRect(),j=+axis.value;
    if(e.clientY>rect.bottom||rect.width===0)return;
    const i=Math.round(((e.clientX-rect.x)*420/rect.width-58)/342*(rows.length-1));
    if(rows[i])setPoint(rows[i][2])
  };
  $('#tip').onclick=()=>{stop();$('#feedback').textContent='可從這組輸入驗算　'+targetPoint.join(' ')+'。試著用推導式說明原因。'};
  $('#use-point').addEventListener('click',stop);
  $('#csv').addEventListener('click',stop);
  $('#confirm-point').onclick=()=>{
    stop();const yes=sameNumber(String(valueAt(u,p)),String(target));
    $('#feedback').textContent=yes?'達成目標。將這組測資送到程式，檢查輸出。':'目前值與目標差 '+fmt(valueAt(u,p)-target)+'。試試切換橫軸，查找目標的高度。';
    mark(u.id,'lab',yes)
  };
  $('#csv').onclick=()=>{
    const lines=[u.params.map(p=>p.var).concat('result').join(','),...rows.map(([,v,pt])=>pt.concat(v).join(','))];
    download(lines.join('\r\n'),u.id+'-'+u.params[+axis.value].var+'.csv','text/csv;charset=utf-8')
  };
  paint();
  return {
    applyExample(point,settings){
      // Probe controls illustrate the limit and are independent of program stdin.
      setPoint(point);
      if(settings)graphic.restore(settings);
      trial.value=p.join(' ');message.textContent='已載入推導範例。'
    },
    destroy(){stop();document.removeEventListener('visibilitychange',pauseOnHide);graphic?.destroy?.()}
  }
}
function describePoint(u,point){
  return u.params.map(({var:k},i)=>k+' = '+point[i]).join('　·　')
}
function exportLab(u,reference,current,figure){
  const tick=String.fromCharCode(96),code=v=>tick+v+tick,raw=s=>String(s).split('$').map((v,i)=>i%2?v:v.replace(/([\\\[\]*_<>])/g,'\\$1')).join('$');
  const report=(name,point)=>{
    const [, ...steps]=MathWork(u,point);
    return ['### '+name,'',describePoint(u,point),'',
      ...steps.map((s,i)=>(i+1)+'. '+raw(s)),'',
      u.result+'　'+code(valueAt(u,point)),'','程式輸入　'+code(point.join(' ')),'']
  };
  const change=valueAt(u,current)-valueAt(u,reference);
  const lines=['# '+u.id+' '+u.title+' · 實驗紀錄','',
    '[回到互動實驗]('+MATH.online+'#learn/'+u.id+'/lab)　·　[開啟推導]('+MATH.online+'#learn/'+u.id+'/proof)','',
    '## 問題與條件','',raw(u.lead),'',raw(u.assume),'',raw(u.task),'',
    ...u.params.map(p=>'- '+code(p.var)+'　'+raw(p.label)+'　'+p.lo+' 到 '+p.hi),'',
    '## 公式與理由','',...proofMarkdown(u),
    '## 比較兩組輸入','',...report('固定比較點',reference),...report('目前的輸入',current),
    ...(figure?['圖解設定　'+figure+'。這個設定只影響圖解，程式輸入維持上方的整數。','']:[]),
    '目前值減比較值　'+code(fmt(change)),'','## 自己驗證','',
    '- [ ] 說明哪個參數改變了，結果為何有此差異。','- [ ] 換一個邊界值，先預測再實測。',
    '- [ ] 用 Python 或 C++ 輸入相同測資核對結果。','','### 觀察與疑問',''];
  download(lines.join('\n'),u.id+'-lab.md','text/markdown;charset=utf-8')
}
