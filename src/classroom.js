// Original classroom. The optional player and local code runner load on demand.
// Output traces are recorded from the downloadable programs at build time.
const Classroom=(()=>{
  const T=Trails,sections=DATA.lessons;
  const bitsFor=c=>state.study[c]||0;
  const bitCount=n=>(n&1)+((n>>1)&1)+((n>>2)&1);
  const solved=c=>bitCount(bitsFor(c));
  const canSave=study=>study===undefined||study!==null&&typeof study==='object'&&!Array.isArray(study)&&
    Object.entries(study).every(([code,v])=>T.has(code)&&Number.isInteger(v)&&v>0&&v<=7);
  const station=c=>T.records[c]||W[T.num(c)-1];
  const localMap=c=>'#map/'+T.homeOf(c).id+'/'+c;
  const version=()=>bluePark?'C++20':'Python 3.11+';
  function merge(study={}){
    for(const [c,value] of Object.entries(study))state.study[c]=bitsFor(c)|value
  }
  function md(){
    const keys=T.all.filter(solved);
    const questions=Object.values(coreQuestions).filter(answered);
    return [
      ...keys.length?['## 站內練習','',...keys.map(c=>'- '+c+' '+T.title(c)+' · 預測答對 '+solved(c)+' / 3 組'), '']:[],
      ...questions.length?['## 主線自測','',...questions.map(t=>'- '+t.id+' '+t.title+' · '+reviewStatus(t)),'']:[]
    ]
  }
  function handout(c,v=0){
    const s=sections[c],t=station(c),record=T.records[c],story=s.reading,ref=R[story.ref];
    const url=DATA.online+T.href(c),[id,author,title,tip]=s.video;
    const inlineCode=value=>'`'+value+'`',safe=value=>esc(value).replaceAll('_','&#95;').replaceAll('[','&#91;').replaceAll(']','&#93;');
    const tasks=record?parts(t):weekTasks(t);
    const cue=DATA.stepLab.guides[c],target=url+'/trace/'+(cue.index+1)+'/';
    const quote=(label,text)=>['> [!tip]- '+label,...text.split('\n').map(line=>line?'> '+line:'>'),''];
    const variant=i=>s.knob+' '+inlineCode(s.inputs[i]);
    const answer=i=>s.cases[i].map(inlineCode).join(' → ');
    const link=(name,url)=>'['+safe(name)+'](<'+url+'>)';
    const needs=T.stations[c],route=context(c);
    const expand=part=>s.guide?Intensive.md(s,part,url):[];
    const lines=['# '+lang+' · '+c+' '+safe(t.title),'',
      link('回到線上課堂',url)+' · '+link('編輯執行本章程式',url+'/run')+' · '+link('看先備地圖',DATA.online+'#map/'+T.preId(c,route)+'/'+c),'','## 學習起點','',safe(needs.ability),'',
      ...T.direct(c,route.codes,route.via).map(k=>'- '+link(k+' '+T.title(k),DATA.online+T.href(k))),
      ...(needs.oneOf.length?['','分支作品擇一即可。']:[]),'',
      '## '+safe(s.name),'',safe(s.explain),'',safe(record?t.why:t.concept),'',
      ...expand('concepts'),
      '## 程式推演','','使用 '+version()+'，'+variant(v)+'。','',
      '```'+track,s.source.replaceAll('@x',s.inputs[v]).trimEnd(),'```','',
      ...expand('chunks'),
      ...s.steps.slice(0,2).map(([n,why],i)=>'- 第 '+n+' 行印出 '+inlineCode(s.cases[v][i])+'。'+safe(why)),'',
      '**預測最後一行**　'+safe(s.ask),'',
      ...quote('看解答與三種輸入的完整輸出',safe(s.steps[2][1])+'\n\n'+s.inputs.map((_,i)=>'- '+variant(i)+'　'+answer(i)).join('\n')),
      '## 逐行圖解與記憶體','',link('從頭逐行看',target+'1')+'　·　'+link('第 '+(cue.index+1)+' 組第 '+(cue.at+1)+' 步 · 第 '+cue.line+' 行',target+(cue.at+1)),'',
      '**先猜一步**　'+safe(cue.ask),'',...quote('展開看這一步的原因',safe(cue.why)),'**換你試試**　'+safe(cue.experiment),'',
      ...expand('cases'),...expand('fix'),
      '## 換題想想','',safe(s.transfer),'',...quote('解法與原因',safe(s.solution)),
      ...reviewMD(record||coreQuestions[c]).map(line=>line.replaceAll('[[','&#91;&#91;').replaceAll(']]','&#93;&#93;')),
      '## 教材實例 · '+safe(story.title),'',story.body,'',...quote('怎麼驗證',story.verify),
      '參考 '+link(ref.author+' · '+ref.title,ref.url),'',
      '## 搭配影片','',link(author+' · '+title,'https://www.youtube.com/watch?v='+id),'',safe(tip),'',
      '## 動手實作','',...expand('project'),...tasks.map(([label,description])=>'- [ ] **'+safe(label)+'**　'+safe(description)),'',
      '## 其他資料','',...t.refs.filter(k=>k!==story.ref).map(k=>'- '+link(R[k].title,R[k].url)+' · '+safe(R[k].author)),'',
      '## 我的紀錄','','- 我原先的預測和理由','- 觀察到的結果','- 下一個想驗證的例子',''];
    return lines.join('\n')
  }
  function stats(){
    const touched=T.all.filter(solved),total=touched.reduce((sum,c)=>sum+solved(c),0);
    const next=touched.find(c=>solved(c)<3)||T.all.find(c=>!solved(c))||tag(1);
    const quiz=Object.values(coreQuestions),attempts=quiz.filter(answered),missed=attempts.filter(needsReview);
    return '<div class="x-summary class-stats"><div>'+ic('code',22)+'<div><strong>站內練習</strong><small>輸出預測答對 '+total+' / '+T.all.length*3+' 組 · '+touched.filter(c=>solved(c)===3).length+' 章全對</small><small>主線自測答對 '+(attempts.length-missed.length)+' / 24 題'+(missed.length?' · 待複習 '+missed.map(t=>'<a href="'+T.href(t.code)+'">'+t.code+'</a>').join('、'):'')+'</small></div></div>'+
      '<a class="text-action" href="'+T.href(next)+'">'+(total?'繼續練習 ':'試第一題 ')+next+ic('arrow',17)+'</a></div>'
  }
  function context(c){
    const route=trailReturn?T.route(trailReturn.split('/')[1]):null;
    return route&&route.id!=='world'&&route.codes.includes(c)?route:T.catalog(T.homeOf(c).id)
  }
  function nextLink(c){
    const r=context(c),i=r.codes.indexOf(c),next=r.codes[i+1];
    if(next)return '<a class="lesson-next" data-next="'+next+'" href="'+T.href(next)+'"><small>下一課</small>'+esc(T.label(next))+ic('arrow',16)+'</a>';
    const land=T.getLand(r.regional);
    if(!r.base&&r.part>0&&land?.parts[r.part]){
      const nextPart=T.catalog(land.id+'-'+(r.part+1));
      return '<a class="lesson-next" href="#map/'+nextPart.id+'"><small>下一條支線</small>'+esc(nextPart.name)+ic('arrow',16)+'</a>'
    }
    return '<a class="lesson-next" href="'+Regions.home(r.regional)+'">'+ic('park',17)+'回地圖選區'+ic('arrow',16)+'</a>'
  }
  // Only inline code is allowed in authored walkthroughs, never arbitrary HTML.
  const inline=s=>s.split('`').map((part,i)=>i%2?'<code>'+esc(part)+'</code>':esc(part)).join('');
  function notes(c){
    const s=sections[c];
    const story=s.reading,reading=R[story.ref];
    const [id,author,title,tip]=s.video;
    return '<section id="watch" class="watch-board" aria-label="章節影音與參考資料">'+
      '<div class="watch"><div class="movie-brief"><span class="eyebrow">'+ic('play',18)+'搭配影片</span><h3>'+esc(title)+'</h3><small>'+esc(author)+'</small>'+
      '<p>'+esc(tip)+'</p></div><div class="movie-frame" hidden></div>'+
      '<button class="movie-still" data-watch aria-expanded="false"><canvas aria-hidden="true" width="460" height="124"></canvas>'+
      '<span>'+ic('play',21)+'開啟播放器</span><span>'+ic('close',18)+'關閉播放器</span></button>'+
      '<div class="movie-links"><a rel="noreferrer noopener" target="_blank" href="https://www.youtube.com/watch?v='+id+'">原影片 '+ic('out',14)+'</a>'+
      '<small class="player-note">開啟後才連線至 YouTube，無法播放時可看原影片。</small></div></div>'+
      '<div class="watch reading-guide"><span class="eyebrow">'+ic('book',18)+'教材實例</span><h3>'+esc(story.title)+'</h3>'+
      '<p>'+inline(story.body)+'</p><details><summary>怎麼驗證</summary><p>'+inline(story.verify)+'</p></details>'+
      '<div class="reading-origin"><small>延伸閱讀 · '+esc(reading.author)+' · '+esc(reading.lang)+'</small>'+
      '<a rel="noreferrer noopener" target="_blank" href="'+esc(reading.url)+'">'+esc(reading.title)+' '+ic('out',14)+'</a>'+
      '<button data-scroll-to="materials" class="text-action">查看本章資料 '+ic('down',15)+'</button></div></div></section>'
  }
  function article(c){
    const s=sections[c],record=T.records[c],t=station(c),land=T.homeOf(c);
    const related=T.stations[c],route=context(c),direct=T.direct(c,route.codes,route.via),concept=record?t.why:t.concept;
    const intro=two(land.index+1)+' '+land.name,g=s.guide;
    const jump=(id,icon,title)=>'<button data-scroll-to="'+id+'">'+ic(icon,16)+title+'</button>';
    return '<article class="classroom" data-lesson="'+c+'">'+
      '<div class="weekhead lesson-head'+(record?' x-head':'')+'"><div class="lesson-landmark"><canvas width="198" height="162" aria-hidden="true"></canvas></div>'+
      '<div class="title-copy"><a class="lesson-place" href="'+localMap(c)+'">'+esc(intro)+' '+ic('right',15)+'</a><span>'+c+' · '+(record?'選修':'主線')+' · 含實作 '+T.hours(c)+' 小時</span>'+
      '<h1 class="zh">'+esc(t.title)+'</h1></div>'+nextLink(c)+'</div>'+
      '<div class="learn-nav" role="group" aria-label="本課導覽">'+jump('foundation','book',g?'觀念精讀':'觀念')+(g?jump('segments','list','逐段讀碼'):'')+jump('experiment','code','程式推演')+'<button class="go-editor" data-go-run>'+ic('edit',16)+'編輯執行</button>'+(g?jump('repair','edit','除錯練習'):'')+jump('transfer','target','換題想想')+jump('watch','play','案例與影音')+jump(g?'project-steps':'assignment','flag','實作任務')+'</div>'+
      Courses.rungs(c,true)+
      '<section id="foundation" class="foundation"><div><h2>'+esc(s.name)+'</h2><p>'+esc(s.explain)+'</p>'+(g?'<div class="read-goal"><b>本課目標</b>'+esc(g.goal)+'</div>':'')+
      '<details class="theory"><summary>'+ic('books',16)+'補充觀念</summary><p>'+esc(concept)+'</p></details></div>'+
      '<aside class="start-here"><h3>'+ic('tree',17)+'開始前先會</h3><p>'+esc(related.ability)+'</p>'+
      (direct.length?'<div class="class-prereqs">'+direct.map(k=>'<a href="'+T.href(k)+'">'+(T.known(k)?ic('check',13):'')+k+' '+esc(T.label(k))+'</a>').join('')+'</div>':'')+
      (related.oneOf.length?'<small>分支作品擇一即可，可在先備圖改選。</small>':'')+'</aside></section>'+
      StepLab.teaser(c)+(g?Intensive.reading(s,c)+LessonReplay.render(s,c):'')+
      '<section id="experiment" class="experiment" data-mode="trace" aria-label="程式推演與編輯執行"><div class="lab-bar"><div>'+ProgramLab.tabs(g)+'<div class="walk-options">'+
      '<strong>'+esc(s.knob)+'</strong><div class="lab-variants" role="group" aria-label="'+esc(s.knob)+'">'+
      s.inputs.map((v,i)=>'<button class="lab-option" data-variant="'+i+'"><span>'+esc(v)+'</span><i></i></button>').join('')+'</div></div>'+
      '</div><span class="lab-score" role="status"></span><span class="engine-badge">'+ic('code',16)+(bluePark?'C++20 · Clang 23':'Python 3.13')+'<span>本機執行</span></span></div><div id="lesson-walk">'+
      '<div class="lab-layout"><div class="snippet"><div class="file-top"><strong>'+ic('code',17)+c+(bluePark?'.cpp':'.py')+'<small>'+version()+'</small></strong>'+
      '<div><button data-source-copy aria-label="複製完整程式" title="複製完整程式">'+ic('copy',16)+'<span>複製</span></button>'+
      '<button data-source-download title="下載完整程式" aria-label="下載完整程式">'+ic('download',16)+'<span>下載</span></button></div></div>'+
      '<pre tabindex="0" aria-label="可複製的完整範例"><code id="lesson-source"></code></pre>'+
      '<div class="file-info"><span>'+(g?'點行號讀解說，底線標出輸入':'底線標出可切換的輸入')+'</span><button class="text-action" data-wrap aria-pressed="false">自動換行</button></div></div>'+
      '<div id="trace" class="trace-wrap"></div></div>'+
      (g?Intensive.alternatives(s):'')+
      '<div class="lab-caption"><span>'+ic('info',15)+'這裡顯示原始範例的輸出。切換到「編輯執行」可修改程式、自訂測資。</span>'+
      '<button data-lesson-note class="text-action" title="下載 Markdown，含本組程式、三組輸出、案例與自測">'+ic('note',17)+'下載本課講義 .md</button></div></div><div id="playground" hidden></div></section>'+
      (g?Intensive.fixIntro(g.fix):'')+
      '<section id="transfer" class="transfer"><div class="eyebrow">'+ic('target',18)+'換題想想</div>'+
      '<h3>'+esc(s.transfer)+'</h3><details><summary>看解法與原因</summary><p>'+esc(s.solution)+'</p></details></section>'+
      inWorksheet(record||coreQuestions[c])+notes(c)+(g?Intensive.project(g):'')+'<div class="to-assignment" id="assignment"><h2>動手實作</h2><span>完成實作後再勾選任務</span>'+nextLink(c)+'</div></article>'
  }
  const words=new Set(('from import as in break continue while for if else elif try except finally raise with async await return yield def class not and or is pass None True False '+
    'auto void using static constexpr const namespace int int32_t int64_t uint32_t uint8_t size_t char bool long unsigned double float struct enum private public virtual template class concept requires return explicit throw noexcept true false catch extern static_assert').split(' '));
  function tokens(line,value){
    // Keep emphasis on the exact substituted input, even inside a string literal.
    const re=/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|#include|\b[a-zA-Z_]\w*\b|\b\d+(?:\.\d+)?\b)/g;
    return line.split('@x').map(piece=>piece.split(re).map((part,i)=>{
      if(!(i%2))return esc(part);
      let cls=words.has(part)||part==='#include'?'kw':/^['"]/.test(part)?'str':/^\d/.test(part)?'num':'';
      return cls?'<span class="tok-'+cls+'">'+esc(part)+'</span>':esc(part)
    }).join('')).join('<mark>'+esc(value)+'</mark>')
  }
  function source(s,v){
    return s.source.trimEnd().split('\n').map((line,i)=>{
      const step=s.steps.findIndex(([number])=>number===i+1);
      const number=s.guide&&line.trim()?'<button class="ln" data-count="'+(i+1)+'" data-read-line="'+(i+1)+'" aria-label="看第 '+(i+1)+' 行解說"></button>':
        '<span class="ln" aria-hidden="true" data-count="'+(i+1)+'"></span>';
      return '<span class="code-row" data-lno="'+(i+1)+'"'+(step===-1?'':' data-output="'+step+'"')+'>'+number+'<span class="code-text">'+tokens(line,s.inputs[v])+'</span></span>'
    }).join('\n')
  }
  const normalized=a=>a.trim().normalize('NFKC').replaceAll('−','-').replaceAll('–','-');
  function matches(answer,actual){
    const got=normalized(answer);
    if(!got)return false;
    if(got===actual)return true;
    const number=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
    if(number.test(actual)&&number.test(got))return Number(got)===Number(actual);
    return /^(true|false)$/i.test(actual)&&got.toLowerCase()===actual.toLowerCase()
  }
  function trace(s,v){
    const steps=s.steps.map(([line,why],i)=>{
      const last=i===2;
      return '<section class="trace-row" data-trace-step="'+i+'"><div class="trace-head"><button data-step-line="'+line+'" title="定位到程式第 '+line+' 行">'+
        '<b>'+(i+1)+'</b><span>'+(last?'預測最後一行':'第 '+line+' 行')+'</span></button>'+
        (last?'<span>第 '+line+' 行</span>':'<code>'+esc(s.cases[v][i])+'</code>')+'</div>'+
        (!last?'<p>'+esc(why)+'</p>':'<form id="forecast"><label for="forecast-text">'+esc(s.ask)+'</label>'+
          '<div class="guess-box"><input type="text" maxlength="96" id="forecast-text" spellcheck="false" autocomplete="off" placeholder="輸入預測結果">'+
          '<button class="button primary" type="submit">核對</button></div>'+
          '<div class="guess-extra"><button type="button" data-hint>'+ic('info',15)+'提示</button><button type="button" data-reveal>看解答</button></div></form>'+
          '<div id="forecast-message" role="status"></div>')+
        '</section>'
    }).join('');
    return '<div class="trace-inner"><div class="trace-title"><h3>跟著輸出想一遍</h3><small>點步驟找程式行</small></div>'+steps+'</div>'
  }
  function mount(){
    const el=$('.classroom');
    if(!el)return;
    const c=el.dataset.lesson,s=sections[c],outputs=s.cases;
    const pic=RegionArt.island(T.homeOf(c));
    pic.draw(el.querySelector('canvas').getContext('2d'),0,0,-49);
    const cover=el.querySelector('.movie-still canvas').getContext('2d');
    cover.imageSmoothingEnabled=false;
    ParkArt.picture(460,124,72,a=>{
      ParkArt.coast(a,460,124,-2,bluePark);
      ParkArt.sparkles(a,0,0,460,124,900);
      ParkArt.boat(a,223,53,true,2,true);
      ParkArt.boat(a,433,98,false,3,true)
    }).draw(cover,0,0,0);
    pic.draw(cover,2,255,-45,.86);
    let v=[0,1,2].find(i=>!(bitsFor(c)&1<<i))??0;
    const material=$('.lesson .reading')||$('.lesson .more');
    if(material)material.id='materials';
    const code=$('#lesson-source'),pre=code.parentElement;
    pre.classList.add('wrapped');
    el.querySelector('[data-wrap]').setAttribute('aria-pressed','true');
    const text=()=>s.source.replaceAll('@x',s.inputs[v]);
    const follow=()=>!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'instant';
    function paint(){
      const score=solved(c);
      el.querySelector('.lab-score').innerHTML=ic(score===3?'check':'target',16)+' 已答對 <b>'+score+' / 3</b>';
      el.querySelectorAll('[data-variant]').forEach((b,i)=>{
        const yes=!!(bitsFor(c)&1<<i);
        b.setAttribute('aria-pressed',i===v?'true':'false');
        b.querySelector('i').innerHTML=yes?ic('check',13):'';
        b.setAttribute('aria-label',s.knob+' '+s.inputs[i]+(yes?'，已答對':''))
      })
    }
    function focusLine(n,scroll=false){
      const row=code.querySelector('[data-lno="'+n+'"]');
      code.querySelector('.highlight')?.classList.remove('highlight');
      code.querySelectorAll('.range-hit').forEach(b=>b.classList.remove('range-hit'));
      row.classList.add('highlight');
      if(scroll){
        pre.scrollTop=Math.max(0,row.offsetTop-pre.clientHeight*.5);
        if(pre.getBoundingClientRect().top<0||pre.getBoundingClientRect().bottom>innerHeight)
          pre.scrollIntoView({behavior:follow(),block:'center'})
      }
    }
    const updateDesk=s.guide?Intensive.mount(el,s,()=>v,tokens,(a,b)=>{
      focusLine(a);
      for(let n=a;n<=b;n++)code.querySelector('[data-lno="'+n+'"]').classList.add('range-hit');
      pre.scrollTop=Math.max(0,code.querySelector('[data-lno="'+a+'"]').offsetTop-14);
      scrollToSection('experiment')
    },scrollToSection,show):null;
    function show(i){
      v=i;paint();updateDesk?.();
      code.innerHTML=source(s,v);
      pre.scrollTop=0;pre.scrollLeft=0;
      $('#trace').innerHTML=trace(s,v);
      focusLine(s.steps[0][0]);
      $('#forecast').onsubmit=e=>{
        e.preventDefault();
        const input=$('#forecast-text'),area=$('#forecast-message');
        if(matches(input.value,outputs[v][2])){
          state.study[c]=bitsFor(c)|1<<v;save();paint();reveal(true)
        }else{
          input.setAttribute('aria-invalid','true');
          area.className='guess-note';
          area.textContent=input.value.trim()?'再試一次。'+s.steps[2][1]:'請先寫下你的預測，或選「看解答」。';
          focusLine(s.steps[2][0]);input.select();showFeedback(area)
        }
      }
    }
    function showFeedback(area){
      const box=area.getBoundingClientRect();
      if(box.bottom>innerHeight-8||box.top<0)area.scrollIntoView({behavior:follow(),block:'nearest'})
    }
    function reveal(earned){
      const area=$('#forecast-message'),todo=[0,1,2].find(i=>i!==v&&!(bitsFor(c)&1<<i));
      $('#forecast').hidden=true;
      area.className=earned?'guess-good':'guess-peek';
      area.innerHTML='<div><b>'+(earned?ic('check',16)+' 答對了':'範例解答')+'</b><code>'+esc(outputs[v][2])+'</code></div>'+
        '<p>'+esc(s.steps[2][1])+'</p>'+(s.guide?'<p class="case-explain">'+inline(s.guide.reasoning[v])+'</p>':'')+(!earned?'<small>直接看解答不增加答對組數。</small>':'')+
        '<div class="after-guess">'+(todo!==undefined?'<button data-another="'+todo+'">換一組輸入 '+ic('arrow',15)+'</button>':'<button data-scroll-to="transfer">挑戰下一題 '+ic('arrow',15)+'</button>')+
        '<button data-again>再試一次</button></div>';
      focusLine(s.steps[2][0]);
      area.querySelector('button')?.focus({preventScroll:true});showFeedback(area)
    }
    function watch(b){
      const frame=el.querySelector('.movie-frame');
      frame.hidden=!frame.hidden;
      b.setAttribute('aria-expanded',String(!frame.hidden));
      frame.replaceChildren();
      if(frame.hidden)return;
      const [id,author,title]=s.video;
      if(ProgramRunner.iso()&&new URLSearchParams(location.search).get('threads')==='1'){
        const link=document.createElement('a');
        link.href=location.pathname+T.href(c)+'/watch';
        link.className='text-action';link.target='_blank';link.rel='noopener noreferrer';
        link.textContent='在一般模式開啟這一課的影片';
        frame.append('多執行緒相容模式會限制嵌入影片。',link);
        return
      }
      const video=document.createElement('iframe');
      video.allowFullscreen=true;
      video.title=author+' · '+title;
      video.allow='encrypted-media; picture-in-picture; fullscreen';
      video.referrerPolicy='strict-origin-when-cross-origin';
      video.src='https://www.youtube-nocookie.com/embed/'+id+'?rel=0';
      frame.appendChild(video)
    }
    function scrollToSection(id){
      const target=document.getElementById(id);if(!target)return;
      target.tabIndex=-1;
      target.focus({preventScroll:true});
      target.scrollIntoView({behavior:follow(),block:'start'})
    }
    el.addEventListener('click',async e=>{
      const a=e.target.closest('[data-next]');
      if(a&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){
        const route=trailReturn?.split('/')[1],next=a.dataset.next;
        if(route&&T.route(route).codes.includes(next))trailReturn='#map/'+route+'/'+next
      }
      const b=e.target.closest('button');if(!b)return;
      const d=b.dataset;
      if(d.variant!==undefined)show(Number(d.variant));
      else if(d.stepLine)focusLine(d.stepLine,true);
      else if('hint' in d){
        const area=$('#forecast-message');area.className='guess-note';area.textContent=s.steps[2][1];focusLine(s.steps[2][0]);showFeedback(area)
      }
      else if('reveal' in d)reveal(false);
      else if('again' in d){show(v);$('#forecast-text').focus({preventScroll:true})}
      else if('another' in d){show(Number(d.another));scrollToSection('experiment')}
      else if(d.scrollTo)scrollToSection(d.scrollTo);
      else if('watch' in d)watch(b);
      else if('wrap' in d)b.setAttribute('aria-pressed',String(pre.classList.toggle('wrapped')));
      else if('lessonNote' in d)download(handout(c,v),'CodeTree-'+c+'-lesson.md','text/markdown;charset=utf-8');
      else if('sourceDownload' in d)download(text(),c+(bluePark?'.cpp':'.py'),'text/plain;charset=utf-8');
      else if('sourceCopy' in d){
        try{await navigator.clipboard.writeText(text());say('已複製完整程式。')}
        catch{
          const range=document.createRange();range.selectNodeContents(code);
          const sel=getSelection();sel.removeAllRanges();sel.addRange(range);
          say('已選取程式，可使用系統的複製指令或下載原始檔。')
        }
      }
    });
    el.addEventListener('pointerover',e=>{
      const item=e.target.closest('[data-trace-step]');
      if(item)focusLine(s.steps[Number(item.dataset.traceStep)][0])
    });
    el.addEventListener('keydown',e=>{
      if(e.target.matches('.lab-option')&&['ArrowLeft','ArrowRight'].includes(e.key)){
        e.preventDefault();show((v+(e.key==='ArrowRight'?1:2))%3);
        el.querySelector('[data-variant="'+v+'"]').focus()
      }
    });
    show(v);
    ProgramLab.mount(el,c,s,()=>v);
    if(s.guide&&location.hash===T.href(c)+'/replay')requestAnimationFrame(()=>{
      if(el.isConnected)el.querySelector('[data-open-replay]').click()
    });
    if(location.hash===T.href(c)+'/watch')requestAnimationFrame(()=>{
      if(el.isConnected)scrollToSection('watch')
    })
  }
  return {article,mount,md,handout,context,stats,merge,canSave,solved,localMap,inline,tokens}
})();
