// Recorded Python line events and C++ checkpoints never read the learner's draft.
const LessonReplay=(()=>{
  function selector(s){
    return '<label class="walk-input"><span>'+esc(s.knob)+'</span><select data-walk-input>'+
      s.inputs.map((input,i)=>'<option value="'+i+'">'+(s.showInput?'第 '+(i+1)+' 組':esc(input))+'</option>').join('')+'</select></label>'
  }
  function render(s,key){
    const concurrent=['P15','P16','P17','P18','PE09','PR08'].includes(key);
    return '<details class="replay" id="replay"><summary>'+ic('play',19)+'<span>逐步看變數怎麼變</span>'+
      '<small>點行號跳到那一步，也能一次走到下一次輸出</small></summary>'+
      '<div class="walk-panel"><div class="walk-controls">'+selector(s)+
      '<div class="walk-actions"><button data-walk-start>重頭看</button><button data-walk-prev>'+ic('back',15)+'上一步</button>'+
      '<button data-walk-next>下一步'+ic('arrow',15)+'</button><button data-walk-print>下一次輸出</button></div></div>'+
      (s.showInput?'<div class="walk-case"><span>輸入</span><pre aria-live="polite"></pre></div>':'')+
      '<div class="walk-seek"><span></span><input type="range" min="0" step="1" value="0" aria-label="移到執行步驟"></div>'+
      '<div class="walk-grid"><div class="walk-code"><div class="walk-line" role="status"></div>'+
      '<pre tabindex="0" aria-label="範例程式，按行號跳到該行"><code></code></pre></div>'+
      '<div class="walk-vars"><h3>目前的變數 <small></small></h3><div class="walk-values" tabindex="0"></div>'+
      '<div class="walk-terminal"><h3>已印出的內容</h3><pre></pre></div></div></div>'+
      '<div class="walk-notes"><p></p><small>'+(bluePark?'這是用 GCC 13 在原始範例加入觀察點後的執行紀錄。標示行已經跑完，只顯示這個觀察點選取的值。多執行緒的先後順序可能不同。':'這是 CPython 3.13 跑原始範例的一次紀錄。停在標示行執行前，省略函式庫內部步驟。')+
      '綠底標出新出現或顯示值改變的項目。長值與部分物件只顯示摘要。'+
      (concurrent?'這堂課有多個工作，其他次執行時順序可能不同。':'')+'</small></div></div></details>'
  }
  function mount(el,s,variant,tokens,fmt,choose){
    const root=el.querySelector('.replay'),q=sel=>root.querySelector(sel);
    const lines=s.source.trimEnd().split('\n'),code=q('.walk-code code'),pre=code.parentElement;
    const slider=q('input[type=range]'),feed=q('.walk-values'),status=q('.walk-line');
    const selectors=el.querySelectorAll('[data-walk-input]');
    let index=0,v=-1,rows=[],positions,previousByScope;
    for(const input of selectors)input.onchange=()=>choose(Number(input.value));
    function position(){
      const line=code.querySelector('[aria-current]');
      if(!line||!root.open)return;
      const y=line.offsetTop,height=pre.clientHeight;
      if(y<pre.scrollTop+6 || y+line.offsetHeight>pre.scrollTop+height-6)
        pre.scrollTop=Math.max(0,y-Math.max(0,(height-line.offsetHeight)/2))
    }
    const fit=new ResizeObserver(()=>{
      if(el.isConnected)position();else fit.disconnect()
    });
    if(root.open)fit.observe(pre);
    function draw(){
      if(!root.open)return;
      const [n,scope,count,values,skipped]=rows[index];
      slider.value=String(index);
      const progress='第 '+(index+1)+' / '+rows.length+' 步';
      q('.walk-seek span').textContent=progress;
      slider.setAttribute('aria-valuetext',progress+(n?(bluePark?'，已執行第 ':'，即將執行第 ')+n+' 行':'，執行結束'));
      q('[data-walk-start]').disabled=q('[data-walk-prev]').disabled=!index;
      q('[data-walk-next]').disabled=index===rows.length-1;
      q('[data-walk-print]').disabled=count>=s.cases[v].length;
      const at=positions.get(n);
      const visits=at?.length>1?' · 第 '+(at.indexOf(index)+1)+' 次停在這行':'';
      status.textContent=n?(bluePark?'已執行第 '+n+' 行':'下一行　'+n)+visits:'執行結束';
      code.querySelector('[aria-current]')?.removeAttribute('aria-current');
      const line=code.children[n-1];
      if(line){
        line.setAttribute('aria-current','step');
        position()
      }
      const previous=previousByScope[index];
      const recent=k=>!Object.hasOwn(previous,k)||previous[k]!==values[k];
      const names=Object.keys(values).sort((a,b)=>Number(recent(b))-Number(recent(a)));
      const plain=t=>'<code>'+esc(t)+'</code>';
      q('.walk-vars h3 small').textContent=scope;
      feed.innerHTML=names.length?'<dl>'+names.map(k=>{
        const changed=recent(k), was=Object.hasOwn(previous,k);
        const before=changed&&was?'<del>'+plain(previous[k])+'</del> → ':'';
        return '<div'+(changed?' class="just-changed"':'')+'><dt>'+esc(k)+'</dt><dd>'+before+plain(values[k])+'</dd></div>'
      }).join('')+'</dl>':'<small>還沒有可顯示的變數。</small>';
      feed.scrollTop=0;
      q('.walk-terminal pre').textContent=count?s.cases[v].slice(0,count).join('\n'):'尚未輸出';
      q('.walk-terminal pre').classList.toggle('empty',!count);
      const chunk=s.guide.chunks.find(([from,to])=>from<=n&&n<=to);
      const note=chunk?chunk[2]:s.guide.reasoning[v];
      q('.walk-notes p').innerHTML=(skipped?'<strong>前面略過 '+skipped+' 個重複步驟。</strong> ':'')+
        '<b>'+(chunk?'這段在做什麼':'為什麼得到這個結果')+'</b>　'+fmt(note)
    }
    function prepare(){
      const next=variant();
      selectors.forEach(x=>x.value=String(next));
      if(next===v)return;
      v=next;index=0;rows=s.walks[v];
      const example=q('.walk-case pre');
      if(example)example.textContent=s.inputs[v];
      positions=new Map();
      const prior=new Map();
      previousByScope=rows.map(([line,scope,count,values],i)=>{
        if(!positions.has(line))positions.set(line,[]);
        positions.get(line).push(i);
        const previous=prior.get(scope)||{};
        prior.set(scope,values);
        return previous
      });
      slider.max=String(rows.length-1);
      code.innerHTML=lines.map((line,i)=>{
        const n=i+1,visits=positions.get(n);
        const num=visits?'<button class="ln" data-count="'+n+'" data-walk-line="'+n+'" aria-label="跳到第 '+n+' 行，這行有 '+visits.length+' 個停靠點"></button>':
          '<span class="ln" data-count="'+n+'" aria-hidden="true"></span>';
        return '<span class="code-row">'+num+'<span class="code-text">'+tokens(line,s.inputs[v])+'</span></span>'
      }).join('\n');
      pre.scrollTop=0;
      draw()
    }
    function set(i){
      index=Math.max(0,Math.min(rows.length-1,i));draw()
    }
    slider.oninput=()=>set(Number(slider.value));
    root.ontoggle=()=>{
      if(!el.isConnected||!root.open){fit.disconnect();return}
      fit.observe(pre);
      draw()
    };
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      const d=b.dataset;
      if('walkStart' in d)set(0);
      else if('walkNext' in d)set(index+1);
      else if('walkPrev' in d)set(index-1);
      else if('walkPrint' in d)set(rows.findIndex(step=>step[2]>rows[index][2]));
      else if(d.walkLine){
        const hits=positions.get(Number(d.walkLine));
        set(hits.find(i=>i>index)??hits[0])
      }
    });
    const jump=el.querySelector('[data-open-replay]');
    if(jump)jump.onclick=()=>{
      root.open=true;draw();
      q('summary').focus({preventScroll:true});
      root.scrollIntoView({block:'start'})
    };
    return prepare
  }
  return {selector,render,mount}
})();
