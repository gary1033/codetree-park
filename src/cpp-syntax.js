// The line numbers always point to the published example or reference solution.
const CppSyntax=(()=>{
  const list=DATA.cppSyntax,entries=Object.entries(list);
  const groups=Array.from(new Set(entries.map(([,v])=>v.group)));
  const {inline,tokens}=Classroom;
  const norm=value=>value.normalize('NFKC').trim().toLowerCase();
  const isExtra=(u,key)=>u.answerSyntax.some(([,w])=>w===key);
  const directory='#terms/syntax';
  const jump=(id,key)=>'#learn/'+id+'/syntax/'+key;

  function page(icon,note){
    document.title='C++ 語法速查 · CodeTree';
    return `<div class="unit-book" data-syntax-directory>
      <nav class="unit-breadcrumb"><a href="#terms">${ic('back',16)}名詞速查</a><a href="#courses">分級課表</a>
        <a href="#map">${ic('compass',16)}C++ 地圖</a>${note}</nav>
      <header class="unit-hero">${icon}
        <div><div class="unit-kicker">C++　/　${groups.length} 類　·　${entries.length} 則解說</div>
        <h1 class="zh">語法速查</h1>
        <p>輸入寫法或中文意思，點選例子就能跳到程式中的那一行。也可輸入課號查看該堂的全部語法，例如「C15A」或「C15A thread」。只在解答出現的寫法會先標示。</p></div>
      </header>
      <div class="unit-controls term-controls">
        <label>${ic('search',18)}<input id="syntax-search" type="search" autocomplete="off" placeholder="例如 auto、std::vector、借用、C15A" aria-label="查詢 C++ 語法或範例課號"></label>
        <select aria-label="語法類別" id="syntax-group"><option value="">全部類別</option>${groups.map(t=>`<option>${esc(t)}</option>`).join('')}</select>
      </div>
      <div class="unit-count"><strong id="syntax-count" role="status"></strong><button data-clear-syntax>顯示全部語法</button></div>
      <div id="syntax-list"></div></div>`
  }

  function catalog(){
    const field=$('#syntax-search'),group=$('#syntax-group'),reset=$('[data-clear-syntax]');
    const initial=history.state?.syntaxFilter,[,,wanted,term]=location.hash.split('/');
    const unitKey=Object.hasOwn(DATA.coursebook,wanted)?wanted:'';
    const query=unitKey?unitKey+(Object.hasOwn(list,term)?' '+list[term].label:''):
      (Object.hasOwn(list,wanted)?list[wanted].label:'');
    field.value=initial?.text??query;
    group.value=initial?.kind||'';
    function update(){
      const words=norm(field.value).split(/\s+/);
      const id=words.find(part=>Object.hasOwn(DATA.coursebook,part.toUpperCase()))?.toUpperCase();
      const parts=words.filter(part=>part.toUpperCase()!==id);
      const q=parts.join(' '),selected=group.value;
      // When filtering by lesson, each result must link to that user's current example.
      const uses=new Map(),unit=DATA.coursebook[id];
      if(unit){
        for(const [n,k] of unit.syntax)uses.set(k,[id,n,'code']);
        for(const [n,k] of unit.answerSyntax)uses.set(k,[id,n,'solution'])
      }
      const pool=unit?Array.from(uses.keys(),k=>[k,list[k]]):entries;
      const exact=pool.find(([k,v])=>(!selected||selected===v.group)&&[k,v.label].some(s=>norm(s)===q));
      const matches=pool.filter(([k,v])=>{
        if(selected&&selected!==v.group)return false;
        if(exact)return exact[0]===k;
        const index=norm([k,v.label,v.title,v.group,v.text,id||v.use[0]].join(' '));
        return parts.every(s=>index.includes(s))
      });
      const suffix=(id?'/'+id:'')+(exact?'/'+exact[0]:'');
      history.replaceState({syntaxFilter:{text:field.value,kind:selected}},'',directory+suffix);
      reset.hidden=!q&&!id&&!selected;
      $('#syntax-count').textContent=(id?id+' · ':'')+matches.length+' 則語法解說';
      function item([key,v]){
        const [id,n,field]=uses.get(key)||v.use,answer=field==='solution',u=DATA.coursebook[id];
        const example=u[field].split('\n')[n-1].trim();
        return `<details data-syntax-entry="${esc(key)}" ${matches.length<4?'open':''}>
          <summary><code>${esc(v.label)}</code><span>${esc(v.title)}</span></summary>
          <p>${inline(v.text)}</p>
          ${answer?'<small>這個寫法出現在參考解法。點下方連結會展開解答。</small>':
            `<pre><code>${tokens(example,'')}</code></pre>`}
          <a class="syntax-origin" href="${jump(id,key)}">${id} · ${esc(u.topic)} · ${answer?'參考解法':'範例'}第 ${n} 行 ${ic('right',15)}</a>
        </details>`
      }
      $('#syntax-list').innerHTML=matches.length?groups.map(title=>{
        const items=matches.filter(([,v])=>v.group===title);
        return items.length?`<section class="syntax-group"><h2>${esc(title)}</h2><div>${items.map(item).join('')}</div></section>`:''
      }).join(''):'<p class="unit-empty">沒有符合的寫法。可試較短的名稱，或移除類別限制。</p>'
    }
    field.oninput=group.onchange=update;
    reset.onclick=()=>{field.value=group.value='';update();field.focus()};
    update()
  }

  function note(u,n,key,answer=false){
    const v=list[key],line=(answer?u.solution:u.code).split('\n')[n-1].trim();
    return `<div class="syntax-note-title"><strong>${esc(v.title)}</strong><small>${answer?'解法':'範例'}第 ${n} 行</small></div>
      <div class="syntax-fragment"><code>${esc(line)}</code></div>
      <div>${inline(v.text)}</div>
      <a class="syntax-ref" href="${directory}/${key}">到語法速查看例子 ${ic('right',14)}</a>`
  }
  function panel(u,cues,answer=false){
    if(!cues.length)return '';
    const [n,key]=cues[0];
    return `<details class="syntax-panel" ${answer?'data-answer-cues':''}>
      <summary>${answer?'解法新增的語法':'本段語法'} <span>${cues.length}</span></summary>
      <div class="syntax-keys" role="group" aria-label="按寫法查語法">
        ${cues.map(([line,w],i)=>`<button type="button" aria-pressed="${i===0}" data-syntax-key="${w}" data-at="${line}" title="${esc(list[w].title)}">${esc(list[w].label)}</button>`).join('')}
      </div>
      <div class="syntax-note" aria-live="polite">${note(u,n,key,answer)}</div>
    </details>`
  }
  function section(u,start,end){
    return panel(u,u.syntax.filter(([n])=>start<=n&&n<=end))
  }
  function number(u,n){
    const found=u.syntax.find(([i])=>i===n);
    return found?`<button class="syntax-line" data-open-cue="${found[1]}" aria-label="查看第 ${n} 行的語法" title="查看第 ${n} 行的語法">${n}</button>`:`<i aria-hidden="true">${n}</i>`
  }
  function solution(u){
    const before=u.code.trimEnd().split('\n'),after=u.solution.trimEnd().split('\n');
    const highlights=new Set();
    const changes=u.edits.map(([a,b,c,d])=>{
      const range=(start,end)=>start+1===end?end:twoRange(start+1,end);
      function twoRange(i,j){return i+'–'+j}
      const block=(lines,start,end,old)=>{
        if(start===end)return '';
        const label=(old?'原始範例':'參考解法')+'第 '+range(start,end)+' 行';
        return `<div class="${old?'diff-before':'diff-after'}">
          <strong>${old?'−':'＋'}　${label}</strong><code>${esc(lines.slice(start,end).join('\n'))}</code></div>`
      };
      for(let i=c;i<d;i++)highlights.add(i);
      return `<div class="syntax-compare">${block(before,a,b,true)}${block(after,c,d,false)}</div>`
    }).join('');
    const lines=after.map((line,i)=>`<span data-cpp-line="${i+1}" class="unit-src ${highlights.has(i)?'solution-new':''}"><i aria-hidden="true">${i+1}</i><span>${tokens(line,'')}</span></span>`).join('');
    return `<div class="syntax-diff"><strong>改了哪些地方</strong>
      <small>和課堂的原始範例比對，行號不含改寫題的 TODO 提示。減號表示移除，加號表示加入。</small>
      ${changes}
      <strong>完整參考解法</strong></div><pre class="solution-lines"><code>${lines}</code></pre>${panel(u,u.answerSyntax,true)}`
  }
  function mark(panel){
    const section=panel.closest('.unit-step,.unit-answer');
    if(!section)return;
    const line=panel.open?panel.querySelector('[data-syntax-key][aria-pressed=true]')?.dataset.at:'';
    section.querySelectorAll('[data-cpp-line]').forEach(span=>span.classList.toggle('cue-line-on',span.dataset.cppLine===line))
  }
  function select(button,u,focus){
    const panel=button.closest('.syntax-panel');
    const {syntaxKey:key,at}=button.dataset;
    panel.open=true;
    panel.querySelectorAll('[data-syntax-key]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    const message=panel.querySelector('.syntax-note');
    message.innerHTML=note(u,Number(at),key,panel.hasAttribute('data-answer-cues'));
    mark(panel);
    if(focus)button.focus({preventScroll:true});
    if(focus||message.getBoundingClientRect().top>innerHeight-90){
      const rect=button.getBoundingClientRect();
      if(rect.top<0||message.getBoundingClientRect().bottom>innerHeight-12)button.scrollIntoView({block:'center'})
    }
  }
  function mount(el,u,target){
    const find=key=>Array.from(el.querySelectorAll('[data-syntax-key]')).find(b=>b.dataset.syntaxKey===key);
    el.addEventListener('toggle',e=>{if(e.target.matches('.syntax-panel'))mark(e.target)},true);
    el.addEventListener('click',e=>{
      const btn=e.target.closest('[data-syntax-key]'),num=e.target.closest('[data-open-cue]');
      if(btn)select(btn,u,false);
      if(num)select(find(num.dataset.openCue),u,true)
    });
    if(target&&Object.hasOwn(list,target)){
      const button=find(target);
      if(!button)return;
      if(isExtra(u,target))el.querySelector('.unit-answer').open=true;
      select(button,u,true);
      button.scrollIntoView({block:'center'})
    }
  }
  // Only original project files appear here. The exercise editor keeps its own draft.
  function mountReading(el,u,index){
    const root=el.querySelector('.native-reading'),lab=DATA.workshops[u.workshop];
    if(!root||!lab)return;
    const selected=/^[1-3]$/.test(index);
    let current=selected?Number(index)-1:0,full=false;
    root.innerHTML=`<div class="native-reading-top"><h3>專案讀碼練習</h3>
      <div role="group" aria-label="切換專案讀碼題">${lab.guide.map(({question},i)=>
        `<button type="button" data-reading-pick="${i}" aria-label="第 ${i+1} 題　${esc(question)}">第 ${i+1} 題</button>`).join('')}</div></div>
      <h4 aria-live="polite" class="native-question"></h4>
      <div class="native-reading-place"><span></span>
        <div><button type="button" data-reading-wrap aria-pressed="true">自動換行</button>
          <button type="button" data-reading-context></button></div></div>
      <pre tabindex="0" aria-label="專案原始碼片段"></pre>
      <details><summary>對照解說</summary><p></p></details>
      <div class="native-reading-foot"><button type="button" data-reading-top>回到專案說明</button>
        <button type="button" data-reading-next>下一題 ${ic('right',15)}</button></div>`;
    const find=s=>root.querySelector(s),pre=find('pre'),context=find('[data-reading-context]');
    const questions=Array.from(root.querySelectorAll('[data-reading-pick]'));
    const back=find('[data-reading-top]'),next=find('[data-reading-next]'),wrap=find('[data-reading-wrap]');
    function locate(){
      const mark=find('.reading-mark');
      pre.scrollLeft=0;
      pre.scrollTop=mark?Math.max(0,mark.getBoundingClientRect().top-pre.getBoundingClientRect().top+pre.scrollTop-35):0
    }
    function showCode(){
      const {file,start,end}=lab.guide[current],lines=lab.files[file].split('\n');
      if(lines.at(-1)==='')lines.pop();
      const first=full?1:start,last=full?lines.length:end;
      const isCxx=/\.(?:cpp|hpp|h|cu|ino)$/.test(file);
      const slice=lines.slice(first-1,last);
      const indent=full?0:Math.min(...slice.filter(s=>s.trim()).map(s=>s.length-s.trimStart().length));
      pre.innerHTML=slice.map((line,i)=>{
        const n=i+first,marked=full&&n>=start&&n<=end;
        const prefix=indent?`<span class="reading-indent">${esc(line.slice(0,indent))}</span>`:'';
        const rest=line.slice(indent);
        return `<span data-native-line="${n}" class="${marked?'reading-mark':''}"><span>${prefix}${isCxx?tokens(rest,''):esc(rest)}</span></span>`
      }).join('\n');
      pre.classList.toggle('reading-full',full);
      pre.setAttribute('aria-label',file+(full?' 完整檔案':' 程式片段'));
      context.textContent=full?'只看這一段':'看完整檔案';
      context.setAttribute('aria-pressed',String(full));
      locate()
    }
    function pick(i,move){
      current=i;full=false;
      questions.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(i===j)));
      const {file,start,end,question,answer}=lab.guide[i];
      find('.native-question').textContent=question;
      find('.native-reading-place span').textContent=file+' · 第 '+start+(end===start?'':'–'+end)+' 行';
      find('details').open=false;
      find('details p').textContent=answer;
      next.hidden=i===lab.guide.length-1;
      showCode();
      if(move){
        history.replaceState(history.state,'','#learn/'+u.id+'/native/'+(i+1));
        questions[i].focus({preventScroll:true});
        root.scrollIntoView({block:'start'})
      }
    }
    questions.forEach((btn,i)=>btn.onclick=()=>pick(i,true));
    context.onclick=()=>{full=!full;showCode()};
    wrap.onclick=()=>{
      const off=pre.classList.toggle('reading-nowrap');
      wrap.setAttribute('aria-pressed',String(!off));
      locate()
    };
    next.onclick=()=>pick(current+1,true);
    back.onclick=()=>{
      history.replaceState(history.state,'','#learn/'+u.id+'/native');
      el.querySelector('#native').scrollIntoView({block:'start'});
      el.querySelector('#native [data-get-native]').focus({preventScroll:true})
    };
    pick(current,false);
    if(selected)root.scrollIntoView({block:'start'})
  }
  return {page,catalog,section,number,mount,isExtra,solution,mountReading}
})();
