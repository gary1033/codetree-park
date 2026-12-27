// A Python reading desk. The prediction listing is the only source of line numbers.
const Intensive=(()=>{
  const fmt=s=>s.split('\x60').map((part,i)=>i%2?'<code>'+esc(part)+'</code>':esc(part)).join('');
  const place=(a,b)=>'第 '+a+(a===b?'':'–'+b)+' 行';
  const ticks='\x60\x60\x60';
  function aliasLesson(){
    return '<div class="alias-lesson"><div><strong>沿著第 0 格找第一列</strong>'+
      '<button aria-pressed="false"></button></div><div aria-live="polite"></div></div>'
  }
  function paintAlias(root,v,after){
    const button=root.querySelector('button'),view=root.lastElementChild;
    const shared=v<2,same=v===0,original=after&&shared?'[1, 9]':'[1]';
    const bValue=after?'[1, 9]':'[1]';
    const aOuter=same?50:27,bOuter=same?50:75,aRow=shared?50:27,bRow=shared?50:75;
    const rect=(x,y,w,text,hit=false)=>'<g'+(hit?' class="touched"':'')+'><rect x="'+x+'" y="'+(y-17)+'" width="'+w+'" height="34" rx="9"/>'+
      '<text x="'+(x+w/2)+'" y="'+(y+6)+'">'+text+'</text></g>';
    const path=(from,y,to,z)=>'<path d="M '+from+' '+y+' C '+(from+32)+' '+y+' '+(to-32)+' '+z+' '+(to-6)+' '+z+'" marker-end="url(#to-object)"/>';
    const outer=(y,name)=>rect(91,y,84,'外層 '+name)+'<text x="201" y="'+(y>60?y+19:y-7)+'" class="alias-index">[0]</text>';
    const relationship=['兩個名字都指向外層 A，讀到的第一列都是 X。','外層有 A 和 B 兩份，第一列仍是同一個 X。','A 的第一列是 X，B 的第一列是新建的 X′。'][v];
    const note=relationship+(after?'修改後，從 a 讀到 '+original+'，從 b 讀到 '+bValue+'。':'');
    button.textContent=after?'回到修改前':'執行 append(9)';
    button.setAttribute('aria-pressed',String(after));
    view.innerHTML='<svg viewBox="0 0 358 102" aria-hidden="true"><defs><marker id="to-object" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><polygon points="0,0 10,5 0,10"/></marker></defs>'+
      path(40,27,91,aOuter)+path(40,75,91,bOuter)+path(175,aOuter,230,aRow)+(same?'':path(175,bOuter,230,bRow))+
      rect(1,27,39,'a')+rect(1,75,39,'b')+outer(aOuter,'A')+(same?'':outer(bOuter,'B'))+
      rect(230,aRow,127,'X  '+original,shared&&after)+(shared?'':rect(230,bRow,127,'X′  '+bValue,after))+
      '</svg><p>'+esc(note)+'</p>'
  }
  function reading(s,key){
    const g=s.guide;
    const [mistake,example]=g.mistake;
    const [title,url]=g.reference;
    return '<section class="desk" aria-label="精讀與逐段讀碼"><div class="prose">'+
      '<h2 class="section-name">'+ic('book',19)+'觀念精讀</h2>'+
      g.concepts.map(([name,body],i)=>'<section><h3><span aria-hidden="true">'+(i+1)+'</span>'+esc(name)+'</h3><p>'+fmt(body)+'</p></section>').join('')+
      '<aside class="counterexample"><div>'+ic('info',18)+'常見誤解</div><h3>'+esc(mistake)+'</h3><p>'+fmt(example)+'</p></aside>'+
      '<div class="guide-ref">本課依據<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+' '+ic('out',14)+'</a></div></div>'+
      '<section id="segments" class="segments" aria-label="逐段讀碼">'+
      '<div class="rail-title"><h2>'+ic('code',20)+'逐段讀碼</h2><small class="rail-range"></small></div>'+
      '<div class="rail-steps" role="group" aria-label="程式段落">'+g.chunks.map(([a,b],i)=>'<button data-segment="'+i+'" aria-label="第 '+(i+1)+' 段，'+place(a,b)+'">'+(i+1)+'</button>').join('')+'</div>'+
      '<div class="rail-input">'+LessonReplay.selector(s)+'</div><div aria-live="polite" aria-atomic="true" class="rail-body"></div>'+
      '<div class="rail-foot"><button data-move="-1" aria-label="上一段">'+ic('back',16)+'上一段</button><button data-focus-range>對照完整程式</button><button data-move="1" aria-label="下一段">下一段'+ic('arrow',16)+'</button></div>'+
      '<div class="rail-supplement"><button data-open-replay>'+ic('play',15)+'逐步看變數</button><button data-open-all>'+ic('list',15)+'所有段落解說</button></div>'+
      (key==='P01'?aliasLesson():'')+'</section></section>'+
      '<details class="all-segments" id="all-segments"><summary>'+ic('book',17)+'全部 '+g.chunks.length+' 段解說</summary><div class="segment-list"></div></details>'
  }
  function alternatives(s){
    const g=s.guide;
    return '<details class="comparisons"><summary>'+ic('list',16)+'三組輸出怎麼算？<small>含最後一行解答</small></summary>'+
      '<div class="routes-why">'+s.inputs.map((input,i)=>'<div><div><b>'+esc(input)+'</b><pre>'+esc(s.cases[i].join('\n'))+'</pre></div><p>'+fmt(g.reasoning[i])+'</p></div>').join('')+'</div></details>'
  }
  function fixIntro(f){
    return '<section id="repair" class="repair-intro"><div><div class="eyebrow">'+ic('edit',17)+'除錯練習</div>'+
      '<h3>'+esc(f.title)+'</h3><p>'+fmt(f.task)+'</p></div><div class="repair-action"><button class="button primary" data-go-fix>開始除錯 '+ic('arrow',16)+'</button>'+
      '<small>練習與範例的草稿分開儲存。</small></div></section>'
  }
  function fixInside(f){
    return '<section class="fix-brief"><h3>'+esc(f.title)+'</h3><p>'+fmt(f.task)+'</p>'+
      '<p class="fix-how">起始程式刻意留了一個錯誤。先按「跑 3 組」，點選不同的結果，找出原因後修改再跑。通過三組後，再用自己的邊界值測一次。</p>'+
      '<div class="fix-notes"><details><summary>看提示</summary><p>'+fmt(f.hint)+'</p></details>'+
      '<details><summary>參考解法與原因</summary><p>'+fmt(f.why)+'</p><pre tabindex="0"><code>'+esc(f.solution.trimEnd())+'</code></pre>'+
      '<button class="text-action" data-save-solution>'+ic('download',15)+'下載參考解法 .py</button></details></div></section>'
  }
  function demoInside(d){
    return '<section class="fix-brief project-brief"><h3>'+esc(d.title)+'</h3><p>'+fmt(d.prep)+'</p>'+
      '<div class="fix-notes"><details><summary>核對原作品結果</summary><p>'+fmt(d.check)+'</p></details>'+
      '<button class="text-action" data-scroll-to="workshop">'+ic('book',16)+'作品逐段拆解</button>'+
      '<button class="text-action" data-scroll-to="project-steps">'+ic('flag',15)+'回實作指引</button></div></section>'
  }
  function workshop(d){
    return '<section class="workshop" id="workshop"><div class="workshop-head">'+
      '<h4>'+ic('book',18)+'作品逐段拆解</h4><button class="text-action" data-expand-steps>全部展開</button></div>'+
      '<small>行號依原始的 '+esc(d.name)+' 計算，包含空白行。展開段落可對照說明和程式。</small>'+
      '<div class="workshop-list">'+d.sections.map(([a,b,title,text],i)=>
        '<details'+(i===0?' open':'')+'><summary><span>'+place(a,b)+'</span>'+esc(title)+'</summary>'+
        '<div class="workshop-study"><pre class="rail-snippet" tabindex="0" aria-label="作品'+place(a,b)+'"><code></code></pre>'+
        '<p>'+fmt(text)+'</p></div></details>').join('')+'</div>'+
      '<div class="adapt"><h4>'+ic('target',18)+'換個條件試試</h4><p>'+fmt(d.variation[0])+'</p>'+
      '<details><summary>對照推理</summary><p>'+fmt(d.variation[1])+'</p></details>'+
      (d.web?'<button class="text-action" data-edit-variation>'+ic('edit',16)+'到作品編輯器試試</button>':'')+'</div></section>'
  }
  function demoCard(d){
    if(!d)return '';
    return '<section class="local-lab"><div class="eyebrow">'+ic('code',17)+(d.web?'作品實驗 · 可在網頁執行':'本機實作 · 另開 Python 環境')+'</div><h3>'+esc(d.title)+'</h3>'+
      '<p>'+fmt(d.prep)+'</p><div class="lab-project-actions">'+
      (d.web?'<button class="button primary" data-go-project>'+ic('play',16)+'開啟作品編輯器</button>':'')+
      '<button class="button '+(d.web?'':'primary')+'" data-local-demo>'+ic('download',16)+'下載 '+esc(d.name)+'</button>'+
      '<button type="button" class="text-action" data-all-projects>'+ic('download',15)+'全套作品與除錯檔 .zip</button></div>'+
      '<small>下載後，在檔案所在的資料夾開啟 PowerShell。'+(d.web?'這份作品只使用標準函式庫。':'安裝套件前，建議先開啟專案的虛擬環境。')+'</small>'+
      '<pre tabindex="0" aria-label="PowerShell 執行方式"><code>'+esc(d.commands)+'</code></pre>'+
      '<details><summary>閱讀完整程式</summary><pre tabindex="0"><code>'+esc(d.code.trimEnd())+'</code></pre></details>'+
      '<details><summary>核對執行結果</summary><p>'+fmt(d.check)+'</p></details>'+workshop(d)+'</section>'
  }
  function project(g){
    return '<section class="project-steps" id="project-steps" aria-label="實作指引">'+g.project.map((t,i)=>'<section><h3>'+ic(i?'target':'flag',18)+(i?'用什麼證明做對了':'從哪一步開始做')+'</h3><p>'+fmt(t)+'</p></section>').join('')+'</section>'+demoCard(g.demo)
  }
  function mount(el,s,readVariant,tokens,locate,scroll,choose){
    const root=el.querySelector('#segments'),g=s.guide;
    const lines=s.source.trimEnd().split('\n');
    if(g.demo)el.querySelector('[data-local-demo]').onclick=()=>download(g.demo.code,g.demo.name,'text/plain;charset=utf-8');
    el.querySelector('[data-all-projects]').onclick=()=>{
      const binary=Uint8Array.from(atob(DATA.projectPack),c=>c.charCodeAt(0));
      download(binary,'CodeTree-python-projects.zip','application/zip')
    };
    const prepare=LessonReplay.mount(el,s,readVariant,tokens,fmt,choose);
    const overview=el.querySelector('.all-segments');
    const diagram=el.querySelector('.alias-lesson');
    let active=0,current=-1;
    function listing(from,to,value,source=lines){
      return source.slice(from-1,to).map((line,j)=>'<span class="code-row"><span class="ln" data-count="'+(from+j)+'" aria-hidden="true"></span><span class="code-text">'+tokens(line,value)+'</span></span>').join('\n')
    }
    const lab=el.querySelector('.workshop-list'),parts=Array.from(lab.querySelectorAll('details'));
    const source=g.demo.code.trimEnd().split('\n'),expand=el.querySelector('[data-expand-steps]');
    function updateWorkshop(){
      expand.textContent=parts.every(x=>x.open)?'全部收合':'全部展開'
    }
    parts.forEach((item,i)=>{
      const [a,b]=g.demo.sections[i];
      item.querySelector('code').innerHTML=listing(a,b,'',source);
      item.ontoggle=updateWorkshop
    });
    expand.onclick=()=>{
      const open=!parts.every(x=>x.open);
      parts.forEach(x=>x.open=open);
      updateWorkshop()
    };
    if(g.demo.web)el.querySelector('[data-edit-variation]').onclick=()=>el.querySelector('[data-go-project]').click();
    function all(){
      if(overview.open)overview.querySelector('.segment-list').innerHTML=g.chunks.map(([a,b,why])=>
        '<section><h3>'+place(a,b)+'</h3><pre class="rail-snippet" tabindex="0"><code>'+listing(a,b,s.inputs[readVariant()])+'</code></pre><p>'+fmt(why)+'</p></section>').join('')
    }
    overview.ontoggle=all;
    if(diagram)diagram.querySelector('button').onclick=()=>{
      paintAlias(diagram,readVariant(),diagram.querySelector('button').getAttribute('aria-pressed')!=='true')
    };
    root.querySelector('[data-open-all]').onclick=()=>{
      overview.open=true;all();scroll('all-segments')
    };
    function update(){
      const [from,to,why]=g.chunks[active],input=s.inputs[readVariant()];
      root.querySelector('.rail-range').textContent=place(from,to)+' / 共 '+lines.length+' 行';
      root.querySelectorAll('[data-segment]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===active)));
      root.querySelector('[data-move="-1"]').disabled=!active;
      root.querySelector('[data-move="1"]').disabled=active===g.chunks.length-1;
      if(current!==readVariant()){
        current=readVariant();prepare();all();
        if(diagram)paintAlias(diagram,current,false)
      }
      const html=listing(from,to,input);
      root.querySelector('.rail-body').innerHTML=
        '<pre class="rail-snippet" tabindex="0" aria-label="'+place(from,to)+'"><code>'+html+'</code></pre><p>'+fmt(why)+'</p>'
    }
    function jump(index){
      active=index;update()
    }
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      if(b.hasAttribute('data-segment'))jump(Number(b.dataset.segment));
      else if(b.dataset.move)jump(active+Number(b.dataset.move));
      else if(b.hasAttribute('data-focus-range')){
        el.querySelector('[data-mode-tab="trace"]').click();
        locate(...g.chunks[active])
      }
    });
    el.addEventListener('click',e=>{
      const b=e.target.closest('[data-read-line]');
      if(b){
        const line=Number(b.dataset.readLine);
        const idx=g.chunks.findIndex(([a,z])=>a<=line&&line<=z);
        if(idx>=0){jump(idx);scroll('segments')}
      }
    });
    return update
  }
  function md(s,part,url){
    const g=s.guide;if(!g)return [];
    const f=g.fix;
    const fold=(label,lines)=>['> [!tip]- '+label,...lines.map(v=>v?'> '+v:'>'),''];
    const py=t=>[ticks+'python', t.trimEnd(), ticks];
    const code=s=>'\x60'+s+'\x60';
    if(part==='concepts')return [
      '## 本課目標','',g.goal,'',
      ...g.concepts.flatMap(([heading,body],i)=>['### '+(i+1)+'　'+heading,'',body,'']),
      '### 常見誤解 · '+g.mistake[0],'',g.mistake[1],'','本課依據　['+g.reference[0]+'](<'+g.reference[1]+'>)',''];
    if(part==='chunks')return ['### 逐段讀碼','','[逐步查看變數和輸出](<'+url+'/replay>)','',...g.chunks.flatMap(([a,b,body])=>['- **'+place(a,b)+'**　'+body,''])];
    if(part==='cases')return fold('三組輸出怎麼算？',s.inputs.map((input,i)=>'- '+code(input)+'　'+g.reasoning[i]));
    if(part==='fix')return [
      '## 除錯練習 · '+f.title,'',f.task,'','[開啟獨立除錯練習](<'+url+'/fix>)','',
      '以下是刻意留有錯誤的起始程式。請先跑過三組，再動手修改。','',...py(f.editor.code),'',
      ...f.inputs.map((v,i)=>'- 輸入 '+code(v)+'，預期輸出 '+code(f.cases[i][0])),'',
      ...fold('看提示',[f.hint]),...fold('參考解法與原因',[f.why,'',ticks+'python',...f.solution.trimEnd().split('\n'),ticks])];
    const d=g.demo;
    return ['### 實作指引','',g.project[0],'','### 驗收方式','',g.project[1],'',
      ...(d?['### '+(d.web?'作品實驗':'本機實作')+' · '+d.title,'','['+(d.web?'開啟作品編輯器':'查看實作步驟')+'](<'+url+'/project>)','', '[下載全套作品與除錯檔](<'+new URL('practice/CodeTree-python-projects.zip',DATA.online).href+'>)','',d.prep,'','另存為 '+code(d.name)+'，執行以下命令。','',
        ticks+'powershell',d.commands,ticks,'',...py(d.code),'',...fold('核對執行結果',[d.check]),
        '### 作品逐段拆解','','行號依原始的 '+code(d.name)+' 計算，包含空白行。','',
        ...d.sections.flatMap(([a,b,name,why])=>['#### '+place(a,b)+'　'+name,'',why,'']),
        '### 換個條件試試','',d.variation[0],'',...fold('對照推理',[d.variation[1]])]:[])]
  }
  return {reading,alternatives,fixIntro,fixInside,demoInside,mount,project,md};
})();
