// The same authored TeX is used in the web page, Obsidian and lesson downloads.
// Render only our own lesson fragments. Input, code, and personal notes stay plain text.
const typeset=(()=>{
  const cache=new Map();
  return (tex,displayMode=false)=>{
    const key=(displayMode?'D':'I')+tex;
    if(!cache.has(key)){
      const html=katex.renderToString(tex,{displayMode,output:'htmlAndMathml',
        throwOnError:true,trust:false,strict:'error',maxExpand:400});
      if(cache.size>=650)cache.delete(cache.keys().next().value);
      cache.set(key,html)
    }
    return cache.get(key)
  }
})();
function prose(s){
  return s.split('$').map((v,i)=>i%2?typeset(v):esc(v)).join('')
}
function relatedConcepts(s){
  return s.split(/(\bM(?:\d\d[A-D]|R\d\d)\b)/).map((v,i)=>i%2&&own(U,v)?
    `<a class="next-concept" href="${mathLink(v,'proof')}">${v}</a>`:prose(v)).join('')
}
function equation(tex){
  return `<div class="tex-scroll" dir="ltr">${typeset(tex,true)}</div>`
}
const latexBlock=tex=>'$$\n'+tex+'\n$$';
// Only the displayed input moves. Run through legal integer points, never tween answers.
function comparisonRange(u,step,point=step.point,axis=step.motion[0]){
  const {lo,hi,var:name,label}=u.params[axis],target=point[axis];
  const [defaultAxis,start]=step.motion;
  const initial=axis===defaultAxis&&start!==target?start:target-lo>=hi-target?lo:hi;
  const source=point.slice();source[axis]=initial;
  return {axis,name,label,initial,target,source}
}
function compareText(u,step,point,axis){
  const {initial,target,name,label,source}=comparisonRange(u,step,point,axis);
  const first=fmt(valueAt(u,source)),last=fmt(valueAt(u,point));
  return '只改變'+label+'（'+name+'），從 '+initial+' 到 '+target+'。'+
    '起點結果 '+first+'，終點結果 '+last+'。'
}
function proofMarkdown(u){
  const indices=[...new Set(u.steps.flatMap(s=>s.terms))];
  return [...u.steps.flatMap(({title,lines,notes,why,point,look},n)=>[
    '### '+(n+1)+'　'+title,'',...lines.flatMap((s,i)=>[latexBlock(s),'',notes[i],'']),'**為什麼可以這樣做？**　'+why,'',
    '**看圖驗算**　'+describePoint(u,point)+'　·　'+u.result+' '+fmt(valueAt(u,point)),'',look,'',
    '**動手比較**　'+compareText(u,u.steps[n],point),'',
    '[開啟第 '+(n+1)+' 步的動態圖解]('+MATH.online+'#learn/'+u.id+'/proof/'+(n+1)+')',''
  ]),...indices.length?['### 這堂課的符號','',...indices.map(i=>{
    const [tex,name,help]=MATH.symbols[i];return '- $'+tex+'$　**'+name+'**　'+help
  }),'']:[]]
}
function formula(u){
  return `<section class="sheet derive" id="proof" aria-labelledby="proof-title">
    <div class="proof-head">
      <h2 id="proof-title"><span>02</span>一步步推導</h2>
      <div class="actions">
        <button id="explain-proof" class="link" aria-controls="derivation" aria-expanded="true">只看公式</button>
        <button id="play-proof" class="link" aria-pressed="false" aria-controls="follow-bar derivation" title="逐行播放，隨時可暫停、換行或調速">▷ 播放推導</button>
        <button id="show-steps" class="link" aria-pressed="false">${ic('list',17)} 展開全部</button>
      </div>
    </div>
    <div class="proof-rail" role="group" aria-label="推導步驟">
      ${u.steps.map((s,i)=>`<button data-proof-step="${i}" title="${esc(s.title)}" aria-label="步驟 ${i+1}　${esc(s.title)}"><b>${i+1}</b><span>${esc(s.title)}</span></button>`).join('')}
    </div>
    <div id="follow-bar" hidden role="group" aria-label="逐行跟讀控制">
      <div class="follow-nav">
        <button class="link" id="prev-line">← 上一行</button>
        <span id="line-label" role="status" aria-atomic="true"></span>
        <button class="link" id="next-line">下一行 →</button>
      </div>
      <div class="follow-settings">
        <label>每行 <select id="follow-pace"><option value="4">4 秒</option><option value="8" selected>8 秒</option><option value="15">15 秒</option><option value="0">手動</option></select></label>
        <button class="link" id="exit-follow">結束跟讀</button>
      </div>
    </div>
    <div id="derivation">
      ${u.steps.map((_,i)=>`<article class="eq" data-page="${i}" hidden></article>`).join('')}
    </div>
    <div class="proof-foot">
      <button class="button light" id="prev-step">${ic('back',16)} 上一步</button>
      <span id="step-label" role="status"></span>
      <button id="next-step" class="button primary">下一步 ${ic('arrow',16)}</button>
    </div>
  </section>`
}
function notationHelp(step){
  if(!step.terms.length)return '';
  const rows=step.terms.map(j=>MATH.symbols[j]);
  return `<details class="why-terms">
    <summary>符號怎麼讀？ <span>${rows.slice(0,4).map(([tex])=>typeset(tex)).join('　')}</span></summary>
    <dl>${rows.map(([tex,name,help])=>`<div><dt>${typeset(tex)} <b>${esc(name)}</b></dt><dd>${esc(help)}</dd></div>`).join('')}</dl>
    <a class="link" href="#symbols">查其他符號 →</a>
  </details>`
}
function frameBody(u,i){
  const s=u.steps[i],p=s.point;
  return `<div class="proof-copy">
    <h3><span>第 ${i+1} 步</span>${esc(s.title)}</h3>
    <div class="calc">${s.lines.map((tex,j)=>`<div class="math-line" style="--delay:${j*120}ms">
      ${equation(tex)}
      <p class="line-reason">${prose(s.notes[j])}</p>
    </div>`).join('')}</div>
    <h4>為什麼可以這樣做？</h4>
    <p>${prose(s.why)}</p>
    ${notationHelp(s)}
    <details class="tex-source"><summary>查看 LaTeX</summary>
      <pre tabindex="0">${esc(s.lines.map(latexBlock).join('\n\n'))}</pre>
      <button type="button" class="link" data-copy-tex>複製公式</button>
    </details>
  </div>
  <figure class="proof-example">
    <div class="mini-head"><span>圖解範例</span><b>${esc(describePoint(u,p))}</b></div>
    <div class="proof-drawing"></div>
    <figcaption>
      <div class="proof-out"><span>${esc(u.result)}</span><b>${fmt(valueAt(u,p))}</b></div>
      <p class="proof-insight">${relatedConcepts(s.look)}</p>
      <p class="proof-change" hidden></p>
    </figcaption>
    <div class="proof-tune">
      ${u.params.map(({var:k,label,lo,hi},j)=>`<label><span>${k} · ${esc(label)}</span>
        <input type="range" aria-label="第 ${i+1} 步的${esc(label)}" min="${lo}" max="${hi}" value="${p[j]}" step="1" data-tune="${j}">
        <output>${p[j]}</output></label>`).join('')}
    </div>
    <div class="proof-try"><button class="link" data-compare="${i}" aria-pressed="false"></button>
      <button class="link" data-restore disabled>還原</button>
      <button class="link" data-carry="${i}">帶入實驗室 ${ic('down',16)}</button></div>
    <p class="proof-pair" role="status" hidden></p>
  </figure>
  <div class="proof-numbers">
    <h4>把圖中的數字代入</h4><ol></ol>
  </div>`
}
function bindProof(u,start,applyExample){
  const steps=u.steps,frames=all('#derivation .eq'),buttons=all('[data-proof-step]');
  const display=$('#show-steps'),play=$('#play-proof'),box=$('#proof'),label=$('#step-label');
  const back=$('#prev-step'),next=$('#next-step'),views=new Map();
  let idx=Number.isInteger(start)&&start>0&&start<=steps.length?start-1:0;
  let expanded=false,player=null,comparison=null;
  const bar=$('#follow-bar'),pace=$('#follow-pace'),prevLine=$('#prev-line'),nextLine=$('#next-line');
  const lineLabel=$('#line-label'),exit=$('#exit-follow');
  const running=()=>player!==null;
  let cursor=null,finished=false;
  function draw(i,point){
    const el=frames[i],step=steps[i],view=views.get(i),v=valueAt(u,point);
    const live=comparison?.i===i,changed=point.some((x,j)=>x!==step.point[j]);
    const adjusted=view.graph.adjusted?.()||false;
    view.graph.update(point.slice(),v);
    el.querySelector('.mini-head span').textContent=live?'變化中':changed||adjusted?'自行試算':'圖解範例';
    el.querySelector('.mini-head b').textContent=describePoint(u,point);
    el.querySelector('.proof-out b').textContent=fmt(v);
    el.querySelector('.proof-insight').hidden=changed||adjusted||live;
    const notice=el.querySelector('.proof-change');
    notice.hidden=!changed&&!adjusted&&!live;
    if(live){
      const {axis,initial}=comparison;
      notice.textContent='只改變'+u.params[axis].label+'，從 '+initial+' 走到 '+view.point[axis]+'。'+
        '目前是 '+point[axis]+'，結果 '+fmt(v)+'。'
    }else if(changed||adjusted){
      const interval=adjusted?'，'+view.graph.original():'';
      notice.textContent='原例 '+describePoint(u,step.point)+interval+'，結果為 '+fmt(valueAt(u,step.point))+'。按「還原」可對照原本的解釋。'
    }
    view.knobs.forEach((k,j)=>{
      k.value=point[j];k.nextElementSibling.value=point[j]
    });
    const action=el.querySelector('[data-compare]');
    if(!live){
      const {name,label,initial,target}=comparisonRange(u,step,point,view.axis);
      action.textContent='▷ 看 '+name+' 從 '+initial+' 到 '+target;
      action.title='播放圖解，只改變'+label+'（'+name+'）';
      el.querySelector('.proof-pair').hidden=true
    }
    el.querySelector('[data-restore]').disabled=!changed&&!live&&!adjusted;
    el.querySelector('[data-carry]').disabled=live;
    const [, ...lines]=MathWork(u,point);
    el.querySelector('.proof-numbers ol').innerHTML=lines.map(line=>`<li>${prose(line)}</li>`).join('')
  }
  function init(i){
    if(views.has(i))return;
    const frame=frames[i],s=steps[i];
    frame.innerHTML=frameBody(u,i);
    const graph=makeGraphic(u,null,frame.querySelector('.proof-drawing'));
    const knobs=[...frame.querySelectorAll('[data-tune]')];
    const view={graph,knobs,lines:[...frame.querySelectorAll('.calc .math-line')],
      point:s.point.slice(),axis:s.motion[0]};
    views.set(i,view);draw(i,s.point);
    frame.addEventListener('click',e=>{
      if(e.target.closest('[data-probe],[data-fill]')){
        pause();draw(i,view.point)
      }
    });
    frame.querySelector('[data-carry]').onclick=()=>{
      pause();move(i,false,expanded);bookmark();
      applyExample(view.point,graph.snapshot?.());
      $('#lab').scrollIntoView({block:'start'});
      say('已帶入第 '+(i+1)+' 步的數值，程式輸入仍保留。')
    };
    frame.querySelector('[data-compare]').onclick=()=>compare(i);
    frame.querySelector('[data-restore]').onclick=()=>{
      pause();view.point=s.point.slice();view.axis=s.motion[0];graph.reset?.();
      draw(i,view.point)
    };
    knobs.forEach((knob,j)=>{
      knob.oninput=()=>{
        const x=knob.valueAsNumber;
        pause();
        view.point[j]=x;
        view.axis=view.point.every((v,k)=>v===s.point[k])?s.motion[0]:j;
        draw(i,view.point)
      }
    });
    frame.querySelector('[data-copy-tex]').onclick=async()=>{
      const pre=frame.querySelector('pre');
      try{
        await navigator.clipboard.writeText(pre.textContent);say('已複製這一步的 LaTeX 公式。')
      }catch{
        pre.focus();window.getSelection()?.selectAllChildren(pre);
        say('公式已選取，請用裝置的複製功能。')
      }
    }
  }
  function endCompare(complete=false){
    if(!comparison)return;
    const {i,timer}=comparison;
    clearInterval(timer);comparison=null;
    const el=frames[i];el.classList.remove('comparing');
    const action=el.querySelector('[data-compare]');
    action.setAttribute('aria-pressed','false');
    const {point,axis}=views.get(i);
    draw(i,point);
    if(complete){
      const info=el.querySelector('.proof-pair');
      info.hidden=false;
      info.textContent=compareText(u,steps[i],point,axis)
    }
  }
  function compare(i){
    const active=comparison?.i===i;
    pause();
    if(!active)animate(i)
  }
  function animate(i){
    endCompare();
    const {point,axis}=views.get(i);
    const {initial,target}=comparisonRange(u,steps[i],point,axis);
    const size=Math.min(28,Math.abs(target-initial));
    const el=frames[i];el.classList.add('comparing');
    const action=el.querySelector('[data-compare]');
    action.textContent='■ 結束播放';action.title='回到選定的數值';
    el.querySelector('.proof-pair').hidden=true;
    action.setAttribute('aria-pressed','true');
    let k=0;
    function tick(){
      const p=point.slice();
      p[axis]=Math.round(initial+(target-initial)*k/size);
      draw(i,p)
    }
    const timer=setInterval(()=>{
      k++;
      if(k>=size)endCompare(true);else tick()
    },Math.max(120,Math.min(1400,3400/size)));
    comparison={i,axis,initial,timer};tick()
  }
  function pause(){
    clearTimeout(player);player=null;
    endCompare();
    play.setAttribute('aria-pressed','false');
    play.textContent=cursor===null?'▷ 播放推導':finished?'↻ 重新播放':'▷ 繼續播放'
  }
  function stop(){
    cursor=null;finished=false;
    pause();
    bar.hidden=true;
    box.classList.remove('proof-follow','last-line');
    for(const v of views.values())for(const el of v.lines)el.classList.remove('previous-line','current-line')
  }
  function move(n,scroll=false,allSteps=false){
    endCompare();
    idx=n;expanded=allSteps;
    box.classList.toggle('proof-all',expanded);
    frames.forEach((el,i)=>{
      el.hidden=!(expanded||i===n);
      if(!el.hidden)init(i);
      buttons[i].setAttribute('aria-current',i===n?'step':'false');
      buttons[i].classList.toggle('past',i<n)
    });
    back.disabled=n===0;
    next.innerHTML=n===steps.length-1?'做實驗 '+ic('down',16):'下一步 '+ic('arrow',16);
    display.setAttribute('aria-pressed',String(expanded));
    display.innerHTML=ic('list',17)+(expanded?' 逐步閱讀':' 展開全部');
    label.textContent=(n+1)+' / '+steps.length;
    if(scroll)box.scrollIntoView({block:'start'})
  }
  function select(n,scroll=false){
    stop();move(n,scroll);bookmark()
  }
  function bookmark(){
    const anchor=mathLink(u.id,'proof',idx+1);
    if(location.hash!==anchor)history.replaceState(null,'',anchor)
  }
  // A "line" is one authored equation and its explanation, never a DOM wrap.
  // Keep the preceding expression visible so a leading equals sign has context.
  function focusLine(n,line,automatic=false){
    if(expanded||n!==idx){move(n);bookmark()}
    cursor=line;finished=false;
    const rows=views.get(n).lines,last=line===rows.length-1;
    rows.forEach((el,j)=>{
      el.classList.toggle('current-line',j===line);
      el.classList.toggle('previous-line',j===line-1)
    });
    prevLine.disabled=n===0&&line===0;
    nextLine.disabled=n===steps.length-1&&last;
    box.classList.toggle('last-line',last);
    lineLabel.textContent='第 '+(n+1)+' 步　'+(line+1)+' / '+rows.length+' 行';
    if(automatic&&!line&&!Park.paused)animate(n)
  }
  function advanceLine(delta,automatic=false){
    if(delta<0&&cursor===0){
      if(idx>0)focusLine(idx-1,steps[idx-1].lines.length-1)
    }else if(delta>0&&cursor===steps[idx].lines.length-1){
      if(idx===steps.length-1){finished=true;pause();return}
      focusLine(idx+1,0,automatic)
    }else focusLine(idx,cursor+delta,automatic);
    if(automatic)schedule()
  }
  function schedule(){
    clearTimeout(player);
    player=setTimeout(()=>advanceLine(1,true),Number(pace.value)*1000);
    play.setAttribute('aria-pressed','true');play.textContent='Ⅱ 暫停推導'
  }
  function autoplay(){
    if(running()){pause();return}
    endCompare();
    if(cursor===null||finished){
      box.classList.add('proof-follow');
      bar.hidden=false;
      focusLine(expanded||finished?0:idx,0,true);
      bookmark();
      box.scrollIntoView({block:'start'})
    }
    if(+pace.value===0)pace.value='8';
    schedule()
  }
  function stepLine(delta){
    const trigger=document.activeElement;
    if(delta===1&&nextLine.disabled||delta===-1&&prevLine.disabled)return;
    pause();advanceLine(delta);
    finished=nextLine.disabled;
    play.textContent=finished?'↻ 重新播放':'▷ 繼續播放';
    if(trigger===prevLine&&prevLine.disabled||trigger===nextLine&&nextLine.disabled)play.focus({preventScroll:true})
  }
  prevLine.onclick=()=>stepLine(-1);
  nextLine.onclick=()=>stepLine(1);
  pace.onchange=()=>{
    if(+pace.value===0)pause();
    else if(running())schedule()
  };
  exit.onclick=()=>{stop();play.focus({preventScroll:true})};
  box.onkeydown=e=>{
    if(cursor===null||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    if(e.key==='Escape'){exit.click();return}
    if(!e.target.matches('#play-proof,#prev-line,#next-line'))return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();stepLine(e.key==='ArrowLeft'?-1:1)
    }
  };
  box.addEventListener('click',e=>{
    if(e.target.closest('summary,[data-copy-tex]')&&(running()||comparison))pause()
  });
  back.onclick=()=>select(Math.max(idx-1,0),true);
  next.onclick=()=>{
    if(idx<steps.length-1)select(idx+1,true);
    else{stop();$('#lab').scrollIntoView({block:'start'});$('#animate').focus({preventScroll:true})}
  };
  display.onclick=()=>{stop();move(idx,false,!expanded)};
  const explain=$('#explain-proof');
  explain.onclick=()=>{
    stop();
    const hide=box.classList.toggle('proof-compact');
    explain.setAttribute('aria-expanded',String(!hide));
    explain.textContent=hide?'逐行解說':'只看公式'
  };
  play.onclick=autoplay;
  buttons.forEach((el,i)=>{
    el.onclick=()=>select(i);
    el.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
      e.preventDefault();
      const to=e.key==='Home'?0:e.key==='End'?steps.length-1:Math.max(0,Math.min(steps.length-1,i+(e.key==='ArrowRight'?1:-1)));
      select(to);buttons[to].focus()
    }
  });
  const onHide=()=>{if(document.hidden)pause()};
  document.addEventListener('visibilitychange',onHide);
  move(idx);
  return ()=>{stop();document.removeEventListener('visibilitychange',onHide);views.forEach(v=>v.graph.destroy?.())}
}
