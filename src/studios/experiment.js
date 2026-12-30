const StudioLab = (() => {
  const {show}=Sim;
  const print=value=>esc(show(value));
  function reference(u) {
    return '<p>'+esc(u.context)+'</p><pre>'+u.knobs.map(k=>esc(u.fields[k].label)+'　'+esc(u.answer[k])).join('\n')+'</pre>';
  }
  const palette=['#16756a','#a94558','#4456a5','#b86a09','#5c418a','#527083'];
  function drawing(d) {
    if (!d) return '';
    const svg=(height,inner)=>`<svg class="sim-plot" role="img" viewBox="0 0 480 ${height}" aria-label="${esc(d.label)}">${inner}</svg>`;
    const ink='#20374b';
    const line=(x,y,r,s,color='#bbccda',width=1,dashed='')=>
      `<line x1="${x}" y1="${y}" x2="${r}" y2="${s}" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dashed||'none'}"/>`;
    const circle=(x,y,r,color,edge='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" stroke="${edge}" stroke-width="2"/>`;
    const text=(x,y,value,size=14,color=ink,align='middle')=>
      `<text x="${x}" y="${y}" text-anchor="${align}" font-size="${size}" fill="${color}">${print(value)}</text>`;
    if (d.kind==='bars') {
      const max=Math.max(1,...d.values.map(Math.abs)),w=448/d.values.length;
      const bottom=d.values.some(v=>v<0)?87:142;
      const scale=(bottom-32)/max;
      let html=line(12,bottom,468,bottom);
      d.values.forEach((v,i)=>{
        const x=16+(i+.5)*w,h=Math.abs(v)*scale,active=d.hot.includes(i);
        html+=`<rect x="${x-w*.38}" y="${bottom-(v>0?h:0)}" width="${w*.76}" height="${Math.max(2,h)}" rx="3" fill="${active?palette[1]:palette[0]}"/>`;
        html+=text(x,bottom+(v>=0?-h-6:h+16),v,Math.min(16,w*.55));
        html+=text(x,171,d.labels?.[i]??i,13);
      });
      return svg(181,html);
    }
    if (d.kind==='network') {
      const hubs=d.nodes,labels=[];
      const segments=d.edges.map(([a,b,weight,hot])=>{
        const [x,y]=hubs[a],[r,s]=hubs[b];
        return {x,y,r,s,weight,hot:!!hot};
      });
      let html='';
      // Paint active edges on top, then place weights away from intersections.
      for (const {x,y,r,s,hot} of [...segments].sort((a,b)=>a.hot-b.hot))
        html+=line(x,y,r,s,hot?palette[1]:'#9db4c4',hot?5:2);
      function distance(px,py,{x,y,r,s}) {
        const dx=r-x,dy=s-y;
        const f=Math.min(1,Math.max(0,((px-x)*dx+(py-y)*dy)/(dx*dx+dy*dy)));
        return Math.hypot(px-x-f*dx,py-y-f*dy);
      }
      for (const edge of segments) {
        const {x,y,r,s,weight,hot}=edge;
        if (weight==null) continue;
        let best=-Infinity,point;
        for (const t of [.5,.35,.65,.25,.75,.42,.58,.18,.82]) {
          const a=x+t*(r-x),b=y+t*(s-y);
          const score=Math.min(16,
            ...hubs.map(([u,v])=>Math.hypot(a-u,b-v)-20),
            ...labels.map(([u,v])=>Math.hypot(a-u,b-v)-12),
            ...segments.filter(seg=>seg!==edge).map(seg=>distance(a,b,seg)));
          if (score>best) {best=score;point=[a,b];}
          if (best===16) break;
        }
        labels.push(point);
        const [a,b]=point;
        html+=circle(a,b,11,'#f6f9fc')+text(a,b+5,weight,14,hot?palette[1]:ink);
      }
      for (const [x,y,label,mark=0] of hubs) {
        const fill=mark?palette[mark-1]:'#fff';
        html+=circle(x,y,19,fill,mark?fill:'#8da5b5')+text(x,y+5,label,15,mark?'#fff':ink);
      }
      return svg(d.height||190,html);
    }
    if (d.kind==='scatter') {
      const [x0,x1,y0,y1]=d.bounds, X=x=>48+406*(x-x0)/(x1-x0), Y=y=>184-158*(y-y0)/(y1-y0);
      let html='';
      for (let i=0;i<=4;i++) {
        const x=x0+i*(x1-x0)/4,y=y0+i*(y1-y0)/4;
        html+=line(X(x),26,X(x),184)+line(48,Y(y),454,Y(y));
        if (!(i%2)) {
          const tick=Number(y.toFixed(1));
          html+=text(X(x),205,x,13)+text(42,Y(y)+4,tick,Math.min(13,60/String(tick).length),ink,'end');
        }
      }
      html+='<defs><clipPath id="plot-bounds"><rect x="48" y="26" width="406" height="158"/></clipPath></defs><g clip-path="url(#plot-bounds)">';
      for(const [x,y,r,s,color=0,dash] of d.lines||[]) html+=line(X(x),Y(y),X(r),Y(s),palette[color],dash?2:3,dash);
      html+='</g>';
      for(const [x,y,color=0,type] of d.points) {
        const a=X(x),b=Y(y),c=palette[color];
        html+=type==='square'?`<rect x="${a-5}" y="${b-5}" width="10" height="10" fill="${c}" stroke="#fff"/>`:
          type==='cross'?line(a-6,b-6,a+6,b+6,c,3)+line(a-6,b+6,a+6,b-6,c,3):
          circle(a,b,type==='ring'?9:5.8,type==='ring'?'none':c,type==='ring'?c:'#fff');
      }
      return svg(216,html);
    }
    return '';
  }
  function frameBody(f) {
    return `<h3>${esc(f.title)}</h3><p>${esc(f.note)}</p>${drawing(f.diagram)}
      ${f.diagram?'<small>'+esc(f.diagram.label)+'</small>':''}
      ${f.rows.map(([name,cells,hot])=>`<div class="sim-lane"><strong>${esc(name)}</strong>
        <div>${cells.length?cells.map((v,i)=>`<span class="${hot.includes(i)?'sim-hot':''}">${print(v)}</span>`).join(''):'<span>空</span>'}</div></div>`).join('')}`;
  }
  function field(u,k,free) {
    const f=u.fields[k],guess=f.kind==='guess';
    if (guess && free) return '';
    const attr=`data-knob="${k}"${free||u.knobs.includes(k)?'':' disabled'}`;
    let control;
    if (f.kind==='choice') control=`<select ${attr}>${f.options.map(v=>`<option>${esc(v)}</option>`).join('')}</select>`;
    else if (f.kind==='number') control=`<input type="number" min="${f.min}" max="${f.max}" step="${f.step}" ${attr}>`;
    else control=`<input type="text" autocomplete="off" maxlength="200" ${attr} ${guess?'placeholder="填入預測"':''}>`;
    const guide=f.kind==='number'?`${f.min} 至 ${f.max}，每次 ${f.step}`:f.guide;
    return `<label class="sim-field sim-${f.kind}"><span>${esc(f.label)}</span>${control}${guide?'<small>'+esc(guide)+'</small>':''}</label>`;
  }
  function mount({u,root,free,draftId,pass}) {
    const keys=Object.keys(u.fields), predict=keys.some(k=>k.startsWith('?'))&&!free;
    const fixed=keys.filter(k=>!free&&!u.knobs.includes(k));
    const knobs=keys.filter(k=>!fixed.includes(k));
    root.innerHTML=`<div class="spread"><h2>${esc(u.topic)}</h2><span id="draft"></span></div>
      <p class="sim-context">${esc(u.context)}</p>
      ${fixed.length?`<div class="sim-fixed">${fixed.map(k=>`<span>${esc(u.fields[k].label)} <b>${esc(u.starter[k])}</b></span>`).join('')}</div>`:''}
      <div class="sim-fields">${knobs.map(k=>field(u,k,free)).join('')}</div>
      <div class="actions"><button class="button primary" data-execute id="${free?'run':'check'}">${free?'執行實驗':predict?'核對預測':'執行並檢查'}</button>
      <button class="button light" id="reset">還原起點</button><button class="link" id="undo" hidden>復原變更</button>
      ${predict?'':'<button class="link" id="hold">保留結果比較</button>'}
      <button class="link" id="download">下載實驗紀錄</button></div>
      <div id="basis" hidden role="status"></div>
      <div id="feedback" role="status" class="notice"></div>
      <section class="sim-trace" aria-label="逐步回放" hidden>
        <div class="sim-head"><span>逐步回放</span><b id="frame-count"></b></div>
        <div class="sim-controls"><button id="prev" aria-label="上一步">◀</button>
        <input type="range" min="0" step="1" id="frame" aria-label="選擇步驟">
        <button id="next" aria-label="下一步">▶</button><button id="play">播放</button></div>
        <div id="stage" aria-live="polite"></div>
      </section>
      <div id="results"></div>
      <details id="record" hidden><summary>完整過程與計算</summary><ol></ol></details>`;
    const inputs=all('[data-knob]');
    const draft=draftFor(draftId,u.starter,data=>!!data && keys.every(k=>{
      const v=data[k],f=u.fields[k];
      return (typeof v==='string'||Number.isFinite(v)) && String(v).length<=200 &&
        (f.kind!=='choice'||f.options.includes(v));
    }));
    let previous,runner,baseline=null,pos=0,timer=null;
    const read=()=>({...u.starter,...Object.fromEntries(inputs.map(el=>[el.dataset.knob, el.value]))});
    const put=data=>inputs.forEach(el=>{el.value=data[el.dataset.knob]});
    const stop=()=>{clearInterval(timer); timer=null; root.querySelector('#play').textContent='播放';};
    function move(index) {
      const frames=runner.frames;
      pos=Math.max(0,Math.min(frames.length-1,index));
      $('#frame').value=pos;
      $('#frame-count').textContent=(pos+1)+' / '+frames.length;
      $('#stage').innerHTML=frameBody(frames[pos]);
      $('#prev').disabled=!pos;
      $('#next').disabled=pos===frames.length-1;
      if ($('#next').disabled) stop();
    }
    function notice(s,kind='') {
      $('#feedback').dataset.verdict=kind==='bad'?'retry':kind==='good'?(free?'run':'pass'):'';
      $('#feedback').className='notice '+kind;
      $('#feedback').textContent=s;
    }
    function results() {
      const hold=$('#hold');
      if (hold) {
        hold.disabled=!runner&&!baseline;
        hold.textContent=baseline?'取消比較':'保留結果比較';
      }
      const basis=$('#basis');
      basis.hidden=!baseline;
      if (baseline) {
        const before=baseline.inputs;
        const changed=runner?Object.keys(before).filter(k=>before[k]!==runner.settings[k]):[];
        basis.textContent=changed.length?'與保留結果比較　'+changed.map(k=>
          u.fields[k].label+' '+before[k]+' → '+runner.settings[k]).join('　'):
          '已保留這次結果。改變條件再執行，就能對照前後差異。離開本題會結束比較。';
      }
      if (!runner) {$('#results').replaceChildren();return;}
      const cards=Object.entries(runner.metrics).map(([k,v])=>{
        const prev=baseline?.results[k],different=baseline && prev!==v;
        const diff=typeof prev==='number' && typeof v==='number'?v-prev:null;
        const suffix=diff==null?'':`（${diff>0?'+':''}${print(diff)}）`;
        const note=different?`<small>原為 ${print(prev)}${suffix}</small>`:'';
        return `<div${different?' class="sim-changed"':''}>${esc(k)}<strong>${print(v)}</strong>${note}</div>`;
      });
      $('#results').innerHTML=`<h3>完整執行結果</h3><div class="sim-metrics">${cards.join('')}</div>`;
    }
    if (!predict) $('#hold').onclick=()=>{
      baseline=baseline?null:{inputs:runner.settings,results:runner.metrics};
      results();
    };
    function clear(message) {
      stop();
      runner=null;
      $('.sim-trace').hidden=$('#record').hidden=true;
      results();
      notice(message);
    }
    function run(check=true) {
      clear('');
      try {
        runner=Sim.run(u,read(),free);
        const {frames,tests,ok}=runner;
        $('.sim-trace').hidden=$('#record').hidden=false;
        $('#frame').max=frames.length-1;
        $('#play').disabled=$('#frame').disabled=frames.length===1;
        move(0);
        results();
        $('#record ol').innerHTML=frames.map((f,i)=>`<li><button class="link" data-step="${i}">${esc(f.title)}</button>　${esc(f.note)}</li>`).join('');
        if (!check) return;
        if (!free) {
          notice(ok?'全部條件通過。':'請再調整，以下是這次的結果。',ok?'good':'bad');
          $('#feedback').insertAdjacentHTML('beforeend',`<div class="sim-checks">${tests.map(t=>`<span>${t.ok?'✓':'✗'} ${esc(t.label)}　實際 ${print(t.actual)}</span>`).join('')}</div>`);
          if (ok) pass();
        } else notice('已執行。可以拖動滑桿或點選步驟查看結果。','good');
      } catch(e) {clear('');notice(e.message,'bad');}
    }
    function onEdit() {
      draft.save(read());
      clear('條件已變更，請重新執行。');
    }
    for (const el of inputs) {
      el.oninput=onEdit;
      el.onkeydown=e=>{if (e.key==='Enter' && !e.isComposing && el.tagName==='INPUT') run();};
    }
    $('[data-execute]').onclick=()=>run();
    $('#reset').onclick=()=>{
      previous=read();$('#undo').hidden=false;
      put(u.starter);onEdit();
      if (!predict) run(false);
    };
    $('#undo').onclick=()=>{
      put(previous);$('#undo').hidden=true;onEdit();
    };
    $('#download').onclick=()=>download(JSON.stringify({course:track,id:u.id,title:u.title,task:u.task,
      context:u.context,inputs:read(),baseline,results:runner?.metrics||null,frames:runner?.frames||[]},null,2),
      'CodeTree-'+u.id+'-lab.json','application/json');
    $('#frame').oninput=e=>{stop();move(Number(e.target.value));};
    $('#prev').onclick=()=>{stop();move(pos-1);};
    $('#next').onclick=()=>{stop();move(pos+1);};
    $('#play').onclick=()=>{
      if (timer!==null) return stop();
      if (pos===runner.frames.length-1) move(0);
      $('#play').textContent='暫停';
      timer=setInterval(()=>move(pos+1),1450);
    };
    $('#record').onclick=e=>{
      const b=e.target.closest('[data-step]');
      if (b) {stop();move(Number(b.dataset.step));$('.sim-trace').scrollIntoView({block:'center'});}
    };
    put(draft.initial);
    if (!predict) run(false);
    else notice('先填入預測。執行後可逐步回放計算過程，數值最多取小數四位。');
    return stop;
  }
  return {mount,reference};
})();
