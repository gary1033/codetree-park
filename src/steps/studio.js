// A single viewer for course recordings and ephemeral runs of the local draft.
const StepLab=(()=>{
  const livePhase={isolate:'啟用多執行緒',prepare:'載入工具',fetch:'下載執行引擎',compile:'編譯中',link:'連結中',run:'執行中',instrument:'讀取語法'};
  let active=null,lastBookmark=-Infinity;
  const units=k=>DATA.coursebook[k]||DATA.lessons[k];
  const route=k=>DATA.coursebook[k]?'#learn/'+k:Trails.href(k);
  const button=(act,icon,word,attr='')=>'<button type="button" data-act="'+act+'" '+attr+'>'+(icon?ic(icon,17):'')+word+'</button>';
  const clip=(s,n=48)=>esc(StepModel.shorten(s,n));
  const packet=id=>DATA.stepLab.guides?.[id];
  function teaser(id){
    const u=units(id),guide=packet(id);
    const ask=guide?.ask||u.worked?.question||u.ask;
    return '<section class="step-door" aria-label="逐行執行圖解"><div class="sd-graphic" aria-hidden="true"><span>x</span><i></i><b>'+ (bluePark?'S':'O') +'1</b></div>'+
      '<div><small>逐行圖解　·　'+(bluePark?'變數與記憶體':'名字與物件')+'</small><strong>'+esc(ask)+'</strong></div>'+
      '<div class="sd-start"><button data-diagram="'+id+'">'+ic('play',18)+'從頭看圖解</button>'+
      (guide?'<button data-diagram="'+id+'" data-focus-step>'+ic('pin',16)+'看第 '+guide.line+' 行</button>':'')+'</div></section>'
  }
  const html=(id,title,live)=>'<div class="step-head">'+
    '<div class="step-ident"><span>'+ic('fork',18)+' '+(bluePark?'C++':'Python')+'　'+esc(id)+'</span><h2 id="step-title">'+esc(title)+'</h2></div>'+
    '<div class="step-top-actions">'+(!live?button('copy','copy','分享此步'): '')+button('note','note','下載筆記')+
    button('close','close','<span>'+(live?'回編輯器':'回課堂')+'</span>','aria-label="'+(live?'回編輯器':'回課堂')+'"')+'</div></div>'+
    '<div class="step-status" role="status"><span></span><p>正在開啟圖解</p>'+button('cancel','close','取消')+'</div>'+
    '<div class="step-body" hidden>'+
    '<div class="step-params">'+
    (live?'<strong class="step-receipt">我的程式</strong>':'<label class="step-variants">範例<select aria-label="選擇範例測資" data-variants><option value="0">第 1 組</option><option value="1">第 2 組</option><option value="2">第 3 組</option></select></label>')+
    '<div class="step-input"><small>輸入</small><code dir="auto"></code></div>'+
    button('guess','quiz','猜下一步')+(!live?button('lesson','pin','本課重點')+button('edit','edit','帶入測資'):'<span>只在本機追蹤 · 不計分</span>')+'</div>'+
    '<section class="step-debug" hidden aria-label="回到原稿修正"></section>'+
    '<div class="step-alert" role="status" hidden></div>'+
    '<div class="step-toolbar"><div class="step-controls">'+
    button('start','back','<span>重頭</span>','title="回到開頭" aria-label="回到開頭"')+button('prev','','上一步','aria-keyshortcuts="ArrowLeft"')+
    button('play','play','播放','aria-keyshortcuts="Space"')+button('next','','下一步','aria-keyshortcuts="ArrowRight"')+
    '<label><select data-speed aria-label="每步停留時間"><option value="900">0.9 秒</option><option value="2400" selected>2.4 秒</option><option value="5000">5 秒</option><option value="9000">9 秒</option></select></label></div>'+
    '<div class="step-progress"><b></b><input type="range" step="1" min="0" aria-label="選擇執行步驟" value="0" data-position></div>'+
    '<div class="step-jump">'+button('change','','下次變化')+button('print','','下次輸出')+'</div>'+
    button('detail','','<strong></strong><span></span><small>解說 ↓</small>','class="step-short"')+'</div>'+
    '<section class="step-guess" aria-live="polite" hidden></section>'+
    '<div class="step-deck">'+
    '<section class="step-editor"><div class="step-filename"><strong></strong><small></small>'+button('break','flag','在此暫停','title="在目前行設定或移除暫停點"')+'</div>'+
    '<div class="step-lines" tabindex="0" aria-label="程式行，點行號可跳至該行的下一次執行"></div>'+
    '<div class="step-terminal"><div><small>標準輸出</small><span>stdout</span></div><pre tabindex="0"></pre></div></section>'+
    '<section class="step-memory"><div class="step-stack"></div>'+
    '<div class="step-subhead"><strong>'+(bluePark?'名稱與儲存位置':'名稱與物件')+'</strong><span>點名稱追蹤變化</span>'+button('compare','','比較兩步','aria-pressed="false"')+button('guide','info','圖例')+'</div>'+
    '<div class="step-legend" hidden></div><div class="step-objects" tabindex="0" aria-label="記憶體關係圖"></div>'+
    '<section class="step-compare" hidden aria-label="兩步比較">'+
    '<div><label>基準 <input type="number" min="1" step="1" data-base aria-label="基準步數"> 步</label>'+
    button('setBase','','固定目前','title="把目前步驟設為基準"')+button('swap','','互換','title="互換基準與目前步驟"')+'</div>'+
    '<div class="step-table" tabindex="0" aria-label="可見名稱與輸出對照"></div></section>'+
    '<div class="mem-trail" hidden></div></section></div>'+
    '<section class="step-story" aria-live="polite" aria-atomic="true"><div class="step-explain"></div><div class="step-changes"></div></section>'+
    '<div class="step-lesson" hidden></div>'+
    '<div class="step-bottom"><span class="step-cue"></span><span class="step-hint"></span>'+button('how','book','如何閱讀')+'</div>'+
    '<section class="step-help" hidden></section>'+
    '<div class="step-original"></div><div class="step-notice" role="status" hidden></div>'+
    '</div>';
  function legend(){
    return (bluePark?
      '<b>S1、S2</b> 是這次觀察到的物件編號。兩個名字連到同一格，代表透過它們存取同一物件。<b>&amp;</b> 標示參考。<b>B</b> 是這次編譯的 sizeof 位元組數，只計物件本身，與配置在別處的內容分開。<b>R</b> 只標記指標或資料起點的位置，相同位置可能在不同時間重用。':
      '<b>O1、O2</b> 是這次觀察到的物件編號。兩個名字連到同一格，代表它們共用物件。內容相等不一定共用。點格子上的小箭頭可以看內層。離開畫面只代表這裡看不到它，不能推論已被回收。')+
      '<br>金色和刪除線標示前後變化。圖中的編號用於這次執行、這條執行緒內的比較，不是真實位址。'
  }
  function help(live){
    return '<h3>怎麼讀這張圖</h3><ol><li>先讀輸入。按「下一步」或鍵盤 →，橘色箭頭指向本步處理的位置。← 可往回看。空白鍵播放或暫停。</li>'+
      '<li>看說明和標準輸出，再順著名稱連線找物件。點名稱會列出賦值或內容變化。點呼叫名稱只看那一層，點「全部」恢復。</li>'+
      '<li>按「比較兩步」對照基準和目前步驟。先輸入基準步數，或按「固定目前」，再拖時間軸。左欄保留基準，右欄跟著走。按「互換」回看基準時的程式行。# 後的編號辨認不同次呼叫。只比較兩個停點可見的摘要，同值不代表過程從未變動。</li>'+
      '<li>點行號跳到實際經過該行的下一次。按「在此暫停」可在迴圈的同一行反覆停下來。沒有執行點的行可以點開語法說明。切換測資會重設進度。</li>'+
      '<li>一行可以包含多個動作。各步以觀察事件為單位，函式進出、跳轉和計算後的狀態都可能停一次。'+
      (bluePark?'C++ 會在進入函式、條件求值、可觀察的敘述結束和作用域交界記錄。return、throw、break 在跳轉前停。物件大小和容器容量會隨編譯環境改變。':'Python 根據 CPython 行事件，通常在下一行開始前記錄上一行的結果。跨行運算或同一行的多個運算可能共用一個停點。')+
      '</li><li>這是教學用的部分狀態。函式庫內部、部分暫存值與自訂型別不展開，容器只顯示前幾項。並行程式顯示一次觀察，執行順序可能改變。'+
      (live?'自訂圖解在本機先執行原稿，再獨立執行追蹤版。追蹤會增加時間和記憶體開銷，可能影響排程或物件存活時間。圖解不會改動草稿、評分或課堂進度。':'原始課程圖解保存在網站內。使用「帶入測資」把輸入送至編輯器，再按「圖解我的程式」即可看自己的版本，原有程式碼不會被覆蓋。')+
      '</li></ol><p>'+legend()+'</p><p><a class="step-tour-link" href="steps.html#'+(bluePark?'cpp':'python')+
      '" target="_blank" rel="noopener">開啟圖解教室 · '+(bluePark?'傳值與參考':'共用與複製')+' ↗</a></p>'
  }
  function lesson(id){
    const item=units(id),guide=packet(id);
    return {ask:guide?.ask||item.worked?.question||item.ask,explain:guide?.why||item.worked?.steps.join('')||item.explain,
      at:guide?.at,tryIt:guide?.experiment||item.transfer||item.task,line:guide?.line||item.steps[0][0],case:guide?.index??item.worked?.index??0}
  }
  function open({id,title,live=false,source='',input='',idx=0,position=0,link='',controller,job,trigger,edit,diagnose}){
    active?.dispose(false);
    const root=document.createElement('dialog');
    root.className='step-studio';
    root.setAttribute('aria-labelledby','step-title');
    root.innerHTML=html(id,title,live);
    document.body.append(root);
    const q=s=>root.querySelector(s),buttonAt=s=>q('[data-act="'+s+'"]');
    const bar=q('[data-position]'),list=q('.step-lines'),status=q('.step-status'),viewer=q('.step-body');
    const base=live?null:route(id),cleanURL=link||(live?'':base),unit=live?null:units(id),guide=live?null:lesson(id);
    const jump=()=>base+'/trace/'+(idx+1)+'/'+(i+1);
    const idText=live?'我的程式':id;
    const state={open:new Set(),closed:new Set(),focus:0,pin:null,motion:false,lane:null};
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    let i=0,timer=0,playing=false,model,loaded,marked=new Set(),disposed=false;
    let rep,shown,observer,countdown,showWhy=false,puzzle=null;
    let reference=null,comparison=null,diagnostic=null;
    const baseInput=q('[data-base]');
    let bookmarkTimer,latest='';
    function replace(hash){
      if(hash===location.hash)return;
      try{
        history.replaceState(history.state,'',hash);
        lastBookmark=performance.now()
      }catch(error){
        // A browser can limit address changes. Always let the student close the dialog.
        if(error.name!=='SecurityError')throw error;
        if(disposed)location.replace(hash)
      }
    }
    function bookmark(){
      // A slider drag (or a held arrow key) can generate hundreds of inputs.
      // Draw immediately, keep the share target current and coalesce history writes.
      latest=jump();
      buttonAt('copy').dataset.link=latest;
      clearTimeout(bookmarkTimer);
      if(latest===location.hash)return;
      const wait=370-(performance.now()-lastBookmark);
      if(wait<=0){replace(latest);return}
      const origin=location.href;
      bookmarkTimer=setTimeout(()=>{
        if(!disposed&&location.href===origin)replace(latest)
      },wait)
    }
    function dispose(back=true){
      if(disposed)return;
      disposed=true;clearTimeout(countdown);clearTimeout(bookmarkTimer);stop();controller?.abort();observer?.disconnect();
      document.removeEventListener('visibilitychange',visibility);
      window.removeEventListener('pagehide',visibility);
      if(back&&!live&&location.hash.startsWith(base+'/trace'))replace(cleanURL);
      if(root.open)root.close();
      root.remove();document.body.classList.remove('step-on');
      if(active?.root===root)active=null;
      if(back&&trigger?.isConnected)trigger.focus({preventScroll:true})
    }
    active={root,dispose};
    document.body.classList.add('step-on');
    root.showModal();
    root.addEventListener('cancel',e=>{e.preventDefault();dispose()});
    root.addEventListener('close',()=>dispose());
    const visibility=()=>stop();
    window.addEventListener('pagehide',visibility);
    document.addEventListener('visibilitychange',visibility);
    function notice(s){
      const node=q('.step-notice');
      node.textContent=s;node.hidden=false;
      clearTimeout(countdown);countdown=setTimeout(()=>{if(!disposed)node.hidden=true},2400)
    }
    function showStatus(s){status.hidden=false;q('.step-status p').textContent=s}
    function failure(s){
      stop();showStatus(s);status.classList.add('problem');
      buttonAt('cancel').textContent='關閉'
    }
    function start(){
      if(playing||!model)return;
      hideGuess();
      if(i===model.events.length-1)seek(0);
      playing=true;syncPlay();
      schedule()
    }
    function stop(){
      clearTimeout(timer);
      playing=false;
      if(model)syncPlay()
    }
    function schedule(){
      clearTimeout(timer);
      timer=setTimeout(()=>{
        if(!playing||!root.open)return;
        const prev=model.events[i].line;
        i=Math.min(i+1,model.events.length-1);
        const ev=model.events[i];
        const pause=marked.has(ev.line)&&(prev!==ev.line||ev.kind==='true'||ev.kind==='item'||ev.kind==='advance');
        if(pause||i===model.events.length-1){stop();if(pause)notice('到達暫停點 · 第 '+ev.line+' 行')}
        draw();
        if(playing)schedule()
      },Number(q('[data-speed]').value))
    }
    function syncPlay(){
      const b=buttonAt('play');
      b.innerHTML=playing?'Ⅱ 暫停':ic('play',17)+(i===model.events.length-1?'重播':'播放');
      b.setAttribute('aria-pressed',String(playing));
      q('.step-story').setAttribute('aria-live',playing?'off':'polite')
    }
    function seek(k){
      stop();
      if(puzzle)hideGuess();
      i=Math.max(0,Math.min(Number(k)||0,model.events.length-1));
      draw()
    }
    function lineMarkup(line,n){
      const hits=model.byLine.get(n),word=hits?'跳到第 '+n+' 行，共 '+hits.length+' 個停點':'讀第 '+n+' 行的語法';
      const row='<span class="step-ln" aria-hidden="true">'+n+'</span><span class="step-src">'+
        line.split(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b(?:int|auto|char|size_t|bool|long|double|float|return|if|elif|else|class|const|import|from|as|for|in|try|except|while|def|async|break|continue|yield|void|struct|using|true|false|True|False|None|lambda|and|or|not|is|throw|catch|await)\b|\b\d+(?:\.\d+)?\b|#include)/g)
          .map((s,j)=>j%2?'<i class="'+(/^["']/.test(s)?'literal':/^\d/.test(s)?'constant':'word')+'">'+esc(s)+'</i>':esc(s)).join('')+'</span>';
      return '<button data-code-line="'+n+'" class="'+(hits?'seen':'unseen')+'" aria-label="'+esc(word+' '+line)+'" title="'+word+'"'+(!line.trim()?' disabled':'')+'>'+row+'</button>'
    }
    function center(){
      const chosen=list.querySelector('[aria-current]');
      if(!chosen)return;
      const outer=list.getBoundingClientRect(),current=chosen.getBoundingClientRect();
      if(current.bottom>outer.bottom-10||current.top<outer.top+10)
        list.scrollTop+=current.top-outer.top-Math.max(7,(outer.height-current.height)*.4)
    }
    function switchCase(k,pos,showFocus=false){
      stop();hideGuess();idx=k;showWhy=false;reference=null;
      q('.step-help').hidden=q('.step-legend').hidden=true;
      for(const key of ['how','guide'])buttonAt(key).setAttribute('aria-expanded','false');
      const ev=live?rep.rows:loaded[k],out=live?rep.output:unit.sample?unit.sample[k]+'\n':unit.cases[k].join('\n')+'\n';
      if(!live){
        source=unit.code||unit.source.replaceAll('@x',unit.inputs[k]);
        input=unit.inputs[k];q('[data-variants]').value=String(k)
      }
      Object.assign(state,{open:new Set(),closed:new Set(),focus:0,pin:null,motion:false});
      q('.step-input code').textContent=input||'（空白）';
      q('.step-input code').title=input;
      model=StepModel.model(source,out,ev);
      list.innerHTML=model.lines.map((s,k)=>lineMarkup(s,k+1)).join('');
      list.scrollTop=0;q('.step-objects').scrollTop=0;
      bar.max=String(model.events.length-1);
      baseInput.max=String(model.events.length);
      q('.step-filename strong').textContent=idText+(bluePark?'.cpp':'.py');
      q('.step-hint').textContent=(live?'瀏覽器 · 追蹤版':bluePark?'範例紀錄 · GCC 13':'範例紀錄 · CPython 3.13')+
        (model.threads>1?' · 本次排程':'')+' · '+(bluePark?'S 為物件編號':'O 為物件編號');
      status.hidden=true;
      viewer.hidden=false;
      q('.step-lesson').hidden=true;
      if(showFocus&&guide)pos=pointOfInterest();
      seek(pos);
      if(showFocus){reveal();draw()}
      paintBreaks();
      if(!observer){
        observer=new ResizeObserver(()=>requestAnimationFrame(()=>{if(!disposed)center()}));
        // A fast decompression can finish during another panel's layout delivery.
        requestAnimationFrame(()=>{if(!disposed)observer.observe(list)})
      }
    }
    function pointOfInterest(){
      if(Number.isInteger(guide.at))return guide.at;
      const candidates=model.byLine.get(guide.line)||[];
      const prefer=candidates.find(k=>['eval','write','declare','read','return','item','true','false','yield'].includes(model.events[k].kind));
      return prefer??candidates[0]??model.writes[0]??1
    }
    function reveal(){
      if(!guide)return;
      const box=q('.step-lesson');
      showWhy=true;
      box.hidden=false;
      box.innerHTML='<div><b>第 '+(guide.case+1)+' 組 · 第 '+(pointOfInterest()+1)+' 步 · L'+guide.line+'</b>'+button('hide-why','close','收起')+'</div>'+
        '<strong>'+Classroom.inline(guide.ask)+'</strong><p>'+
        Classroom.inline(guide.explain)+'</p><p><b>換你試試</b>　'+Classroom.inline(guide.tryIt)+'</p>';
      buttonAt('lesson').setAttribute('aria-pressed','true');
      box.scrollIntoView({block:'nearest'})
    }
    function paintBreaks(){
      for(const b of list.querySelectorAll('[data-code-line]'))b.classList.toggle('breakpoint',marked.has(+b.dataset.codeLine));
    }
    function draw(){
      if(!model||disposed)return;
      const v=model.view(i),p=v.point;
      state.motion=!reduced.matches&&shown!==p;
      shown=p;
      if(state.lane!==p.thread){
        state.focus=0;state.open.clear();state.closed.clear();state.lane=p.thread
      }
      if(state.focus&&!p.stack.some(f=>f[0]===state.focus))state.focus=0;
      bar.value=String(i);
      q('.step-progress b').textContent=(i+1)+' / '+model.events.length;
      bar.setAttribute('aria-valuetext','第 '+(i+1)+' 步，第 '+p.line+' 行');
      buttonAt('start').disabled=buttonAt('prev').disabled=!i;
      buttonAt('next').disabled=i===model.events.length-1;
      buttonAt('change').disabled=(model.important.at(-1)??-1)<=i;
      buttonAt('print').disabled=(model.writes.at(-1)??-1)<=i;
      if(!live){
        buttonAt('lesson').setAttribute('aria-pressed',String(showWhy));
        bookmark()
      }
      syncPlay();
      list.querySelector('[aria-current]')?.removeAttribute('aria-current');
      const row=list.children[p.line-1];
      row?.setAttribute('aria-current','step');
      const visits=model.byLine.get(p.line).length;
      q('.step-filename small').textContent='第 '+p.line+' 行'+(visits>1?' · '+p.turn+'/'+visits+' 次停靠':'');
      buttonAt('break').innerHTML=ic('flag',15)+(marked.has(p.line)?'取消暫停點':'在此暫停');
      buttonAt('break').setAttribute('aria-pressed',String(marked.has(p.line)));
      const pre=q('.step-terminal pre');
      pre.classList.toggle('not-yet',!v.output);
      pre.classList.toggle('just-out',!!v.added&&state.motion);
      pre.textContent=v.output?v.output.replace(/\n$/,'')||'↵':'尚未輸出';
      pre.scrollTop=pre.scrollHeight;
      q('.step-stack').innerHTML='<strong>'+(model.threads>1?'執行緒 '+p.thread:'呼叫堆疊')+'</strong><button data-frame="0" aria-pressed="'+(!state.focus)+'">全部</button>'+
        p.stack.map(([fid,name],j)=>'<i>›</i><button data-frame="'+fid+'" aria-pressed="'+(fid===state.focus)+'"'+(j+1===p.stack.length?' class="top-frame"':'')+'>'+esc(StepModel.label(name))+'</button>').join('');
      q('.step-stack').scrollLeft=q('.step-stack').scrollWidth;
      const comparing=reference!==null;
      q('.step-objects').hidden=comparing;
      q('.step-compare').hidden=!comparing;
      buttonAt('compare').setAttribute('aria-pressed',String(comparing));
      buttonAt('compare').textContent=comparing?'回關係圖':'比較兩步';
      q('.step-subhead span').textContent=comparing?'調整基準，拖曳時間軸':'點名稱追蹤變化';
      if(comparing){
        if(document.activeElement!==baseInput)baseInput.value=String(reference.point.i+1);
        comparison=StepMemory.compare(reference,v,state.focus);
        q('.mem-trail').hidden=true;
        StepMemory.table(q('.step-table'),comparison,state.motion||!playing)
      }else{
        comparison=null;
        StepMemory.draw(q('.step-objects'),v,state);
        StepMemory.trail(q('.mem-trail'),model,state.pin,i)
      }
      const story=StepExplain.story(v);
      q('.step-short strong').textContent='L'+p.line;
      const through=story.path&&/^[OS]\d+$/.test(story.path[1]);
      q('.step-short span').textContent=story.path?story.path[0]+(through?' → ':' ')+story.path[1]+' → '+story.path[2]:story.name;
      q('.step-explain').innerHTML='<div><small>L'+p.line+'</small><h3>'+esc(story.name)+'</h3></div>'+
        (story.path?'<div class="step-flow'+(through?' step-through':'')+'" aria-label="本步數值">'+story.path.map((t,n)=>'<code>'+esc(t)+'</code>').join('')+'</div>':'')+
        '<p>'+esc(story.why)+'</p>';
      const note=!live&&idx===0&&unit.steps.find(([n])=>n===p.line);
      const focus=!live&&idx===guide.case&&i===pointOfInterest();
      const details=story.details.length?story.details:[
        p.kind==='enter'?'從這個呼叫開始，先觀察變數怎麼出現。':
        p.kind==='finish'||p.kind==='leave'&&!v.active?'這次的輸出已經留在「標準輸出」，可以回看任一步。':
        p.kind==='true'||p.kind==='false'?'這次選擇了執行路徑，沒有讀到新的變數值。':
        '這個停點沒有觀察到名稱或顯示值的變化。'];
      q('.step-changes').innerHTML='<div><b>這一步的變化</b><small>'+(story.next?'下一步 · L'+story.next:rep?.cut?'記錄到此':'最後一步')+'</small></div>'+
        details.slice(0,3).map(t=>'<p>'+esc(t)+'</p>').join('')+
        (details.length>3?'<details><summary>還有 '+(details.length-3)+' 項</summary><p>'+details.slice(3).map(esc).join('<br>')+'</p></details>':'')+
        (focus&&!showWhy?'<details open class="step-reason"><summary>'+Classroom.inline(guide.ask)+'</summary><p>'+Classroom.inline(guide.explain)+'</p></details>':
          note?'<details><summary>結合第一組範例看原因</summary><p>'+Classroom.inline(note[1])+'</p></details>':'');
      if(focus&&q('.step-lesson').hidden&&!playing)q('.step-cue').textContent='★ 本課觀察點 · L'+p.line;
      else if(q('.step-cue').textContent.startsWith('★'))q('.step-cue').textContent='';
      // Terminal and panels can resize the source pane, even within one paint.
      center()
    }
    function hideGuess(){
      puzzle=null;
      q('.step-guess').hidden=true;
      list.querySelector('[data-pending]')?.removeAttribute('data-pending')
    }
    function guess(){
      stop();
      const r=StepPredict.select(model,i);
      if(!r){notice('這段沒有適合的預測題。');return}
      seek(r.i-1);
      puzzle=r;
      const pane=q('.step-guess');
      pane.hidden=false;
      const line=list.children[r.line-1];
      line?.setAttribute('data-pending','');
      pane.innerHTML='<header><strong>先預測 · '+esc(r.question)+'</strong>'+button('hideGuess','close','略過')+'</header>'+
        '<code>'+esc(model.lines[r.line-1].trim())+'</code>'+
        '<div>'+r.options.map((x,n)=>'<button data-predict="'+n+'">'+esc(x)+'</button>').join('')+'</div>';
      pane.querySelector('button[data-predict]').focus({preventScroll:true});root.scrollTop=0
    }
    function choosePrediction(n){
      if(!puzzle)return;
      const r=puzzle,correct=r.actual===r.options[n],node=q('.step-guess');
      seek(r.i);
      puzzle=r;
      node.hidden=false;
      node.innerHTML='<header><strong>'+(correct?'答對了':'再觀察一次')+' · '+esc(r.question)+'</strong>'+button('hideGuess','close','收起')+'</header>'+
        '<p>你選了 <b>'+esc(r.options[n])+'</b>。'+(correct?'':'這一步會顯示 <b>'+esc(r.actual)+'</b>。')+esc(r.why)+'</p>'+
        '<div>'+button('guessAgain','back','再試一次')+button('guess','quiz','下一題')+'</div>';
      buttonAt('guessAgain').focus({preventScroll:true})
    }
    function snapshot(){
      const v=model.view(i),story=StepExplain.story(v),p=v.point;
      const ticks=String.fromCharCode(96);
      function block(code,language=''){
        let max=2;
        for(const m of code.matchAll(/`+/g))max=Math.max(max,m[0].length);
        const fence=ticks.repeat(max+1);
        return fence+language+'\n'+code+'\n'+fence
      }
      const bindings=[...v.groups.values()].map(g=>g.names.map(n=>n.owner+'.'+n.who).join('、')+
        ' → '+StepModel.identifier(g.id)+'　'+g.obj[0]+'　'+StepModel.summary(g.obj)).join('\n');
      const mdText=text=>esc(String(text)).replaceAll('[','&#91;').replaceAll(']','&#93;').replaceAll('*','&#42;').replaceAll('_','&#95;').replaceAll(ticks,'&#96;');
      const page=live?'我的程式，僅存於本機':'[回到這一步]('+(DATA.online||location.href.split('#')[0])+jump()+')';
      const compareNote=comparison?['### 兩步比較',mdText(comparison.left+' → '+comparison.right),mdText(comparison.note),
        ...(!live?['[回到基準步驟]('+(DATA.online||location.href.split('#')[0])+base+'/trace/'+(idx+1)+'/'+(reference.point.i+1)+')']:[]),
        block(comparison.rows.map(r=>r.frame+' '+r.who+'　'+r.status+'　'+r.before+' → '+r.after).join('\n')||'沒有可比較的名稱')]:[];
      const md=['# '+mdText(title),page,'## 第 '+(i+1)+' 步 · 第 '+p.line+' 行',block(v.code,bluePark?'cpp':'python'),
        '## '+mdText(story.name),mdText(story.why),...(story.path?[block(story.path.join(' → '))]:[]),...story.details.map(t=>block(t)),'### 測資',block(input),
        '### 名稱與物件'+(model.threads>1?' · 執行緒 '+p.thread:''),block(bindings||'目前沒有可見變數'),'### 目前輸出',block(v.output||'尚未輸出'),...compareNote,
        ...(!live?['### 觀察任務 · 第 '+(guide.case+1)+' 組第 '+(pointOfInterest()+1)+' 步',mdText(guide.ask),mdText(guide.explain),mdText(guide.tryIt)]:['### 我執行的程式',block(source,bluePark?'cpp':'python'),...(rep.errors.length?['### 追蹤訊息',block(rep.errors.join('\n'))]:[])]),'### 我的推測與驗證','- 下一步會改變什麼？','- 換一組輸入試試。',''].join('\n\n');
      download(md,'CodeTree-'+id+'-L'+p.line+'-'+(i+1)+'.md','text/markdown;charset=utf-8')
    }
    const updateShort=()=>{
      const here=q('.step-short small');
      const lower=root.scrollTop>Math.min(280,root.clientHeight*.32);
      const label=lower?'回圖 ↑':'解說 ↓';
      if(here.textContent!==label)here.textContent=label
    };
    root.addEventListener('scroll',updateShort,{passive:true});
    const handlers={
      detail:()=>{
        stop();
        if(root.scrollTop>Math.min(280,root.clientHeight*.32))root.scrollTop=0;
        else q('.step-story').scrollIntoView({block:'start'});
        updateShort()
      },
      guess,hideGuess,guessAgain:()=>{if(puzzle)seek(puzzle.i-1);guess()},
      close:()=>dispose(),cancel:()=>dispose(),start:()=>seek(0),prev:()=>seek(i-1),next:()=>seek(i+1),
      play:()=>playing?stop():start(),
      change:()=>seek(model.important.find(k=>k>i)??i),
      print:()=>seek(model.writes.find(k=>k>i)??i),
      break:()=>{
        stop();
        const n=model.events[i].line;
        if(marked.has(n))marked.delete(n);else marked.add(n);
        paintBreaks();draw();
        notice((marked.has(n)?'暫停點已加入':'已取消暫停點')+' · L'+n)
      },
      compare:()=>{
        stop();
        reference=reference?null:model.view(Math.max(0,i-1));
        draw()
      },
      setBase:()=>{stop();reference=model.view(i);baseInput.value=String(i+1);draw()},
      swap:()=>{
        if(!reference)return;
        const dest=reference.point.i;
        reference=model.view(i);baseInput.value=String(i+1);seek(dest)
      },
      unpin:()=>{state.pin=null;draw()},
      guide:()=>{stop();q('.step-legend').hidden=!q('.step-legend').hidden;buttonAt('guide').setAttribute('aria-expanded',String(!q('.step-legend').hidden))},
      how:()=>{stop();const node=q('.step-help');node.hidden=!node.hidden;
        buttonAt('how').setAttribute('aria-expanded',String(!node.hidden));if(!node.hidden)node.scrollIntoView({block:'nearest'})},
      edit:()=>{dispose();edit(idx)},
      lesson:()=>switchCase(guide.case,0,true),
      'hide-why':()=>{showWhy=false;q('.step-lesson').hidden=true;draw()},
      compat:()=>{dispose();trigger?.closest('#playground')?.querySelector('[data-lab=compat]')?.click()},
      note:snapshot,
      copy:async()=>{
        const url=(DATA.online||location.href.split('#')[0])+buttonAt('copy').dataset.link;
        try{await navigator.clipboard.writeText(url);notice('已複製這一步的網址')}
        catch{notice('可複製此連結　'+url)}
      }
    };
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;
      const d=b.dataset;
      if(d.act==='close'||d.act==='cancel'){dispose();return}
      if(d.act==='compat'){handlers.compat();return}
      if(d.act==='fixLine'&&diagnostic?.line){dispose();diagnostic.focus();return}
      if(!model)return;
      if(d.act==='beforeError'&&diagnostic?.at>0){
        seek(diagnostic.at-1);
        q('.step-toolbar').scrollIntoView({block:'start'});
        notice('下一步在第 '+diagnostic.line+' 行遇到例外');
        return
      }
      if(d.act&&handlers[d.act]){handlers[d.act]();return}
      stop();
      if(d.predict!==undefined){choosePrediction(+d.predict);return}
      if(d.codeLine){
        const n=Number(d.codeLine),hits=model.byLine.get(n);
        if(hits)seek(hits.find(t=>t>i)??hits[0]);
        else {
          showWhy=false;
          buttonAt('lesson')?.setAttribute('aria-pressed','false');
          const [title,reason]=StepExplain.concept(model.lines[n-1]);
          const el=q('.step-lesson');el.hidden=false;
          el.innerHTML='<div><b>第 '+n+' 行 · '+esc(title)+'</b>'+button('hide-why','close','收起')+'</div><p>這組測資沒有在此停靠，可能是未走到的分支、跨行語句、宣告或編譯階段的處理。</p><p>'+esc(reason)+'</p>';
          el.scrollIntoView({block:'nearest'})
        }
      }else if(d.frame){
        state.focus=state.focus===+d.frame?0:+d.frame;
        draw()
      }else if(d.cell){
        const target=+d.cell;
        if(b.getAttribute('aria-expanded')==='true'){state.open.delete(target);state.closed.add(target)}
        else{state.closed.delete(target);state.open.add(target)}
        draw();
        const again=q('[data-cell="'+target+'"]');
        again?.focus({preventScroll:true});
        const child=q('.mem-inner[data-object="'+target+'"]');
        if(child)child.scrollIntoView({block:'nearest'})
      }else if(d.pin){
        const p=model.events[i];
        state.pin=state.pin?.key===d.pin&&state.pin?.lane===p.thread?null:{key:d.pin,lane:p.thread};
        draw()
      }else if(d.seek!==undefined)seek(+d.seek)
    });
    root.addEventListener('keydown',e=>{
      if(!model||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target.closest('input,select,textarea'))return;
      if(e.key==='ArrowLeft'){e.preventDefault();seek(i-1)}
      if(e.key==='ArrowRight'){e.preventDefault();seek(i+1)}
      if(e.key===' '&&!e.repeat&&!e.target.closest('summary,button:not([data-act=play])')){e.preventDefault();handlers.play()}
    });
    bar.oninput=()=>seek(Number(bar.value));
    baseInput.onfocus=stop;
    baseInput.onchange=()=>{
      if(!reference)return;
      stop();
      const n=baseInput.valueAsNumber;
      const idx=Number.isInteger(n)?Math.max(1,Math.min(n,model.events.length)):reference.point.i+1;
      baseInput.value=String(idx);
      reference=model.view(idx-1);
      draw()
    };
    q('[data-speed]').onchange=()=>{if(playing)schedule()};
    q('.step-legend').innerHTML=legend();
    q('.step-help').innerHTML=help(live);
    buttonAt('copy')?.setAttribute('aria-label','分享此步');
    buttonAt('note').setAttribute('aria-label','下載筆記');
    buttonAt('note').title=live?'儲存這一步、輸入與完整草稿到本機 Markdown 筆記':'儲存這一步的程式行、輸入、變數及本課觀察題';
    buttonAt('note').disabled=true;
    if(!live){
      buttonAt('copy').disabled=true;
      q('[data-variants]').onchange=e=>switchCase(+e.target.value,0)
    }
    async function prepare(){
      try{
        if(live){
          rep=await job((k,p)=>{if(!disposed)showStatus(k+' · '+(livePhase[p]||p))});
          if(disposed)return;
          if(rep.ordinary){
            const data=rep.ordinary;
            if((data.code!==0||data.fault)&&diagnose){
              diagnostic=diagnose([data.fault,data.stderr].filter(Boolean).join('\n'));
              const {line,advice}=diagnostic;
              const at=rep.rows.findLastIndex(r=>r[0]===line&&r[1]==='exception');
              diagnostic.at=at;
              if(line||advice){
                const panel=q('.step-debug');
                panel.hidden=false;
                panel.innerHTML='<div><strong>'+(line?'原稿第 '+line+' 行':'檢查原稿')+'</strong>'+
                  (at>0?button('beforeError','back','看出錯前一步'):'')+
                  (line?button('fixLine','edit','回到第 '+line+' 行修改'):'')+'</div>'+
                  (advice?'<p>'+esc(advice)+'</p>':'')
              }
            }
            q('.step-original').innerHTML='<details'+(data.code!==0||rep.errors.length?' open':'')+'><summary>原稿輸出'+
              (data.code!=null?'　·　結束碼 '+data.code:'')+'</summary><pre>'+esc(data.stdout||'（沒有標準輸出）')+'</pre>'+
              (data.fault||data.stderr?'<pre>'+esc([data.fault,data.stderr].filter(Boolean).join('\n'))+'</pre>':'')+'</details>'
          }
          if(rep.ordinary?.compat)q('.step-original').insertAdjacentHTML('beforeend',button('compat','play','保留草稿，切換相容模式'));
          if(rep.errors.length){
            const alert=q('.step-alert');alert.hidden=false;alert.textContent=rep.errors.join('\n')
          }
          if(!rep.rows.length){
            root.classList.add('step-no-trace');viewer.hidden=false;status.hidden=true;return
          }
        }else{
          loaded=await StepEngine.records(id);
          if(disposed)return;
          buttonAt('copy').disabled=false
        }
        switchCase(idx,position);
        buttonAt('note').disabled=false;
        buttonAt('play').focus({preventScroll:true});
        root.scrollTop=0
      }catch(e){if(!disposed)failure('圖解未完成。'+e.message)}
    }
    prepare()
  }
  function focusURL(id){
    const g=packet(id);
    return route(id)+'/trace/'+(g.index+1)+'/'+(g.at+1)
  }
  function attach(el,id){
    if(!el||!id||!Object.hasOwn(DATA.stepLab.records,id))return;
    const u=units(id),base=route(id);
    const edit=idx=>{
      el.querySelector('[data-pick-mode="run"],[data-go-run]')?.click();
      const chosen=el.querySelector('[data-input-case="'+idx+'"]');
      chosen?.click();
      chosen?.scrollIntoView({block:'center'});
      if(chosen)say('已載入第 '+(idx+1)+' 組測資，保留編輯器中的程式。')
    };
    const launch=(trigger,link,idx=0,position=0)=>open({id,title:u.title||u.name,trigger,link,idx,position,edit});
    const triggers=el.querySelectorAll('[data-diagram="'+id+'"]');
    for(const b of triggers)b.addEventListener('click',()=>{
      const focus=b.hasAttribute('data-focus-step')&&packet(id);
      launch(b,location.hash,focus?focus.index:0,focus?focus.at:0)
    });
    if(location.hash.startsWith(base+'/trace')){
      const [v,p]=location.hash.slice((base+'/trace/').length).split('/');
      const idx=/^[123]$/.test(v)?+v-1:0,position=/^\d{1,7}$/.test(p)?Math.max(0,+p-1):0;
      launch(triggers[0],base,idx,position)
    }
  }
  function draft(c,draft,input,trigger,diagnose){
    const id=c.split('-')[0],unit=units(id),controller=new AbortController();
    const job=notify=>StepEngine.trace(draft,c+(bluePark?'.cpp':'.py'),input,controller.signal,notify);
    open({id,title:unit?.title||unit?.name||'自訂程式',live:true,source:draft.source,input:draft.input,trigger,job,controller,diagnose})
  }
  return {teaser,attach,draft,focusURL,dispose:()=>active?.dispose(false)}
})();
