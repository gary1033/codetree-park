const $=s=>document.querySelector(s);
const {weeks:W,branches:B,res:R,plan:PL,quiz:Q}=DATA;
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const two=v=>String(v).padStart(2,'0');
const paths={...parkPaths,
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16.5 7.5l-3 6-6 3 3-6Z',add:'M5 12h14M12 5v14',up:'m6 15 6-6 6 6',
 tree:'M9 3h6v5H9zM12 8v5m-7 3v-3h14v3M2 16h6v5H2zM16 16h6v5h-6z',
 list:'M8 5h13M8 12h13M8 19h13M3 5h.1M3 12h.1M3 19h.1',
 books:'M3 4h4v16H3zM10 4v16m3-15 4-1 4 15-4 1z',
 chart:'M4 20V10m6 10V4m6 16v-7m5 7H2',
 quiz:'M9 5H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3M9 3h6v4H9zM9 14l2 2 4-5',
 cog:'M9 4V2h6v2l3 2 2-1 2 5-2 1v3l2 1-3 5-2-1-2 1v2H9v-2l-2-1-2 1-3-5 2-1v-3l-2-1 2-5 2 1zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',
 right:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',
 out:'M6 18 18 6M7 6h11v11', download:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',
 upload:'M12 16V3m-5 5 5-5 5 5M4 16v4h16v-4',
 calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',
 fork:'M6 3v12a4 4 0 0 0 4 4h6M6 8h10M19 5a3 3 0 1 0 0 6 3 3 0 1 0 0-6M19 16a3 3 0 1 0 0 6 3 3 0 1 0 0-6',
 flag:'M5 22V4c6-5 8 4 15-1v11c-7 5-9-4-15 1',
 check:'m4 12 5 5L20 6',close:'M6 6l12 12M6 18 18 6',
 expand:'M4 9V4h5m6 0h5v5m0 6v5h-5M9 20H4v-5',
 shrink:'M9 4v5H4m11-5v5h5m-5 11v-5h5m-11 5v-5H4',
 book:'M12 6C8 3 5 3 2 4v15c3-1 6-1 10 2 4-3 7-3 10-2V4c-3-1-6-1-10 2v15',
 note:'M6 3h13v18H6zM4 7h4m-4 5h4m-4 5h4M11 7h5m-5 4h5',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 6 6',
 mark:'M6 3h12v18l-6-4-6 4z',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6m0-10v.3',
 play:'M21 12A9 9 0 1 1 3 12a9 9 0 1 1 18 0M10 8l6 4-6 4z',
 code:'m7 7-5 5 5 5m10-10 5 5-5 5m-4-13-2 16',
 disk:'M5 3h12l4 4v14H3V3zM8 3v6h8V3M7 21v-7h10v7',
 copy:'M9 9h12v12H9zM5 15H3V3h12v2',
 edit:'M4 16 16 4l4 4L8 20H4zM13 7l4 4',
 pin:'M19 10c0 5-7 12-7 12s-7-7-7-12a7 7 0 0 1 14 0M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
};
function ic(name,size=18,fill='none'){return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="'+fill+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'}
const gem='<svg width="18" height="21" viewBox="0 0 18 21" aria-hidden="true"><path fill="#744bd2" d="M1 15 4 5l7-5 6 9-2 10-7 2Z"/><path fill="#a786fb" d="M4 5 11 0 9 8 1 15Z"/><path fill="#5939ad" d="M9 8 8 21 1 15Z"/><path fill="#9873ec" d="M9 8 17 9 15 19Z"/></svg>';
const {track,lang,prefix,steps}=DATA; const key='codetree.learning.v2.'+track;
const empty=()=>({v:2,track,ex:emptyExplore(),review:{},study:{},familiar:[],hours:5,masks:Array(24).fill(0),saved:[],answers:[],last:1,order:[1,2,3,4]});
function valid(s){
  if(!bluePark&&!Courses.valid(s)||!Classroom.canSave(s?.study)||!Trails.validFamiliar(s?.familiar))return false;
  const arr=(a,n,p)=>Array.isArray(a)&&a.length===n&&a.every(p);
  const num=(min,max)=>n=>Number.isInteger(n)&&n>=min&&n<=max;
  return s&&s.v===2&&s.track===track&&goodExplore(s.ex)&&validReview(s.review)&&[3,5,6,10].includes(s.hours)&&arr(s.masks,24,num(0,15))&&Array.isArray(s.saved)&&s.saved.every(k=>typeof k==='string'&&Object.hasOwn(R,k))&&new Set(s.saved).size===s.saved.length&&Array.isArray(s.answers)&&s.answers.length<=Q.length&&s.answers.every(num(0,2))&&num(1,24)(s.last)&&arr(s.order,4,num(1,4))&&new Set(s.order).size===4
}
let state=empty(),persistent=true,blocked=false;
try{const raw=localStorage.getItem(key);if(raw){const s=JSON.parse(raw);if(valid(s))state=s;else blocked=true}}catch(e){blocked=true}
state.ex??=emptyExplore();
state.review??={};
state.familiar??=[];
state.study??={};
if(!bluePark)state.courses??={};
function save(){
  try{if(blocked)throw Error();localStorage.setItem(key,JSON.stringify(state));persistent=true}catch{persistent=false}
  document.body.classList.toggle('volatile-storage',!persistent);
  $('#storage').innerHTML=ic(persistent?'disk':'info',15)+(persistent?'進度儲存在這個瀏覽器':'目前僅暫存，請在「學習進度」匯出備份');
}
let timer;
function say(msg){let m=$('#message');m.textContent=msg;m.hidden=false;clearTimeout(timer);timer=setTimeout(()=>m.hidden=true,3000)}
const done=n=>state.masks[n-1]===15;
const count=b=>b.ids.filter(done).length;
const total=()=>W.filter(w=>done(w.n)).length;
const sequence=()=>[0,...state.order,5].flatMap(i=>B[i].ids);
const next=()=>sequence().find(n=>!done(n))||0;
const duration=(n=24)=>Math.ceil(n*5/state.hours);
const goWeek=n=>'#week/'+n;
const tag=(n)=>prefix+two(n);

const rootNote=(url,label='開啟 Obsidian')=>'<a class="obs-link" href="'+url+'">'+gem+label+ic('out',15)+'</a>';
const zipLink=()=>'<a class="button light" href="'+$('#pack').href+'" download="CodeTree-'+track+'.zip">'+ic('download',17)+'下載練習包</a>';
const draw=()=>document.querySelectorAll('canvas[data-art]').forEach(c=>drawIsland(c,Number(c.dataset.art)));
const art=i=>'<canvas aria-hidden="true" width="104" height="92" data-art="'+i+'"></canvas>';
const pages=[['tree','park','學習地圖'],['atlas','compass','探索分支'],['library','books','資源庫'],['quiz','quiz','起點測驗'],['progress','chart','學習進度']];
$('#obs').setAttribute('aria-label','開啟 '+lang+' 的 Obsidian 筆記');
$('#obs').innerHTML=gem+'Obsidian '+ic('out',15);$('#obs').href=DATA.home;
$('#settings').innerHTML=ic('cog',20);
$('#pack').innerHTML=ic('download',16)+'下載練習包';
$('#pack').href=URL.createObjectURL(new Blob([Uint8Array.from(atob(archive),c=>c.charCodeAt(0))],{type:'application/zip'}));
let selected=W[(next()||24)-1].b,view='tree',expanded=false,current='';
const meta=(t,i)=>'<span>'+ic(i,17)+t+'</span>';
const hoursButton=()=>'<button class="pace" data-action="settings">'+ic('clock',17)+'每週 '+state.hours+' 小時'+ic('down',14)+'</button>';
function meter(){
  const t=total();
  return '<a class="meter" href="#progress"><div><strong>整體進度</strong><span><b>'+t+'</b> / 24 單元</span><strong>'+Math.round(100*t/24)+'%</strong></div><div class="bars">'+sequence().map(n=>'<i class="'+(done(n)?'full':state.masks[n-1]?'some':'')+'"></i>').join('')+'</div></a>'
}
function treeHead(){
  return '<div class="pagehead"><div><h1>'+lang+' <span class="zh">課程清單</span></h1><div class="metadata">'+meta('約 '+duration()+' 週','calendar')+meta('4 條分支','fork')+hoursButton()+'</div></div>'+meter()+'</div>'
}
function toggle(mode){
  return '<div class="switch"><a '+(mode==='tree'?'aria-current="true"':'')+' href="#tree/'+selected+'">'+ic('park',16)+'地圖</a><a '+(mode==='list'?'aria-current="true"':'')+' href="#list/'+selected+'">'+ic('list',17)+'清單</a></div>'
}
function wRow(n,wide=false){
  const w=W[n-1],active=next()===n;
  return '<a class="weekrow '+(done(n)?'complete':active?'current':state.masks[n-1]?'partial':'')+'" href="'+goWeek(n)+'"><span class="dot">'+(done(n)?ic('check',13):'')+'</span><span class="num">'+tag(n)+'</span><span class="wt">'+esc(w.title)+'</span>'+(wide?'<small>'+w.refs.length+' 份教材</small>':'')+ic('right',16)+'</a>'
}
function renderList(){
  return treeHead()+'<div class="row toolbar">'+toggle('list')+'<span class="muted">依建議順序排列，單元編號為固定索引</span></div><div class="grid2">'+[0,...state.order,5].map(i=>{let b=B[i];return '<section class="panel block"><a class="branchheading" href="#tree/'+i+'">'+art(i)+'<div><small>'+b.tag+' · '+b.ids.length*5+' 小時</small><h2>'+b.name+'</h2></div>'+ic('right')+'</a><p>'+b.need+'</p><div class="weekrows">'+b.ids.map(n=>wRow(n,true)).join('')+'</div></section>'}).join('')+'</div>'
}
const kinds={'影片':'play','文件':'note','教材':'book','書籍':'books','互動':'code','習題':'quiz'};
const filter={query:'',kind:'全部',branch:'all',lang:'all',saved:false,free:false};
const relatedWeeks=k=>W.filter(w=>w.refs.includes(k));
function resCard(k,compact=false){
  const d=R[k],s=state.saved.includes(k),tags=relatedWeeks(k),ext=relatedTopics(k);
  return '<article class="resource '+(compact?'inweek':'panel')+'"><div class="resmeta"><span class="rtype">'+ic(kinds[d.kind],16)+d.kind+'</span><small>'+d.lang+' · '+d.cost+'</small><button class="iconbtn save" data-save="'+k+'" aria-label="收藏 '+esc(d.title)+'" aria-pressed="'+s+'" title="'+(s?'取消收藏':'收藏')+'">'+ic('mark',18,s?'currentColor':'none')+'</button></div><div class="source">'+esc(d.author)+'</div><h3><a href="'+esc(d.url)+'" target="_blank" rel="noopener noreferrer">'+esc(d.title)+' '+ic('out',16)+'</a></h3><p>'+esc(d.note)+'</p>'+(compact?'':'<div class="reltags">'+tags.map(w=>'<a href="#week/'+w.n+'" title="'+w.title+'">'+tag(w.n)+'</a>').join('')+ext.map(t=>'<a class="opt-tag" href="#elective/'+t.id+'" title="'+esc(t.title)+'" aria-label="'+t.code+' '+esc(t.title)+'">'+t.code+'</a>').join('')+'</div>')+'</article>'
}
function sectionHead(title,desc,action=''){
  return '<div class="pagehead"><div><h1 class="zh">'+title+'</h1><p>'+desc+'</p></div>'+action+'</div>'
}
function chips(){
  return ['全部',...Object.keys(kinds)].map(k=>'<button data-kind="'+k+'" aria-pressed="'+(filter.kind===k)+'">'+(k==='全部'?'':ic(kinds[k],16))+k+'</button>').join('')
}
function options(dict,value){return Object.entries(dict).map(([val,title])=>'<option value="'+val+'" '+(value===val?'selected':'')+'>'+title+'</option>').join('')}
function library(){
  const subjects=Object.fromEntries([...B.map(b=>['s'+b.i,'主線 · '+b.name]),...groups.map(g=>['x'+g.i,'選修 · '+g.name])]);
  return sectionHead(lang+' 資源庫','共 '+Object.keys(R).length+' 份教材。可用主線或選修編號、主題和工具名稱搜尋，點教材下方的編號回到課程。',rootNote(DATA.resNote,'教材索引'))+
    '<section class="filters panel"><div class="searchbar"><label class="search">'+ic('search')+'<input type="search" id="query" value="'+esc(filter.query)+'" placeholder="搜尋教材、主題、'+tag(1)+'…" aria-label="搜尋資源"></label><select id="branch" aria-label="依分支篩選">'+options({all:'所有分支',core:'主線單元',extra:'探索分支',...subjects},filter.branch)+'</select><select id="lang" aria-label="依語言篩選">'+options({all:'所有語言',zh:'中文',en:'英文'},filter.lang)+'</select></div><div class="chipline"><div class="chips">'+chips()+'</div><div class="checkgroup"><label><input id="free" type="checkbox" '+(filter.free?'checked':'')+'> 只看免費</label><label><input id="saved" type="checkbox" '+(filter.saved?'checked':'')+'> 已收藏</label></div></div></section><div id="hits"></div>'
}
function results(){
  const words=normalizeSearch(filter.query).trim().split(/\s+/).filter(Boolean);
  const matches=Object.keys(R).filter(k=>{
    const r=R[k],ws=relatedWeeks(k);
    if(filter.saved&&!state.saved.includes(k)||filter.kind!=='全部'&&filter.kind!==r.kind||filter.lang!=='all'&&filter.lang!==(r.lang==='英文'?'en':'zh')||filter.free&&r.cost!=='免費')return false;
    const pool=ws.filter(w=>['all','core','s'+w.b].includes(filter.branch));
    const xp=relatedTopics(k).filter(x=>['all','extra','x'+x.g].includes(filter.branch));
    if(!pool.length&&!xp.length)return false;
    const t=normalizeSearch([r.title,r.author,r.note,r.kind,...pool.map(w=>tag(w.n)+' '+w.title+' '+B[w.b].name),...xp.map(x=>x.code+' '+x.title+' '+groups[x.g].name+' '+x.tags)].join(' '));
    return words.every(q=>t.includes(q))
  }).sort((a,b)=>(relatedWeeks(a)[0]?.n??100)-(relatedWeeks(b)[0]?.n??100));
  $('#hits').innerHTML='<div class="row hits"><strong role="status">'+matches.length+' 份資源</strong><button class="text-action" data-action="clear">清除篩選</button></div>'+(matches.length?'<section class="resources">'+matches.map(k=>resCard(k)).join('')+'</section>':'<div class="panel blank">'+ic('search',30)+'<h3>沒有符合條件的教材</h3><p>試著換個關鍵字，或清除篩選。</p></div>')
}
const packTips='<details class="setup"><summary>如何開始第一個練習？</summary><p>解壓縮後，在含有 README.md 的資料夾開啟 PowerShell。先預測輸出，再執行示範。</p><pre>'+esc(steps[0])+'</pre><p>'+esc(steps[2])+' 初次執行檢查時預期會失敗。請讓 5 組案例都通過。</p><pre>'+esc(steps[1])+'</pre></details>';
const weekTasks=w=>[['釐清觀念',w.concept],[lang+' 實作',w.lab],['測試與除錯',w.check],['回顧與重寫',w.review]];
const pg=(n)=>state.masks[n-1].toString(2).replaceAll('0','').length;
function week(n){
  let w=W[n-1],b=B[w.b],seq=sequence(),j=seq.indexOf(n),prev=seq[j-1],after=seq[j+1];
  let flex=after&&B[W[after-1].b].i!==b.i;
  let checklist=weekTasks(w).map(([title,desc],i)=>'<label class="task"><input type="checkbox" data-bit="'+i+'" data-week="'+n+'" '+((state.masks[n-1]>>i)&1?'checked':'')+'><span><b>'+title+'</b><span>'+esc(desc)+'</span></span></label>').join('');

  return trailCrumb(tag(n),'#'+view+'/'+b.i,b.name)+
    Classroom.article(tag(n))+
    '<div class="lesson"><div><section class="panel block tasksbox"><div class="row"><h2>本單元任務</h2><span id="taskstatus" role="status">'+pg(n)+' / 4 完成</span></div>'+
    (n===1?'<div class="starter"><div class="row"><strong>第一個練習</strong>'+zipLink()+'</div>'+packTips+'</div>':'')+checklist+'<div id="receipt" aria-live="polite">'+souvenir(n)+'</div>'+
    '<details class="extra"><summary>延伸挑戰</summary><p>'+esc(w.extra)+'</p></details></section>'+
    '<section class="panel block more"><h2>延伸資源</h2><p>依卡住的地方選讀，無需全部看完。</p>'+w.refs.slice(2).map(k=>resCard(k,true)).join('')+'</section>'+relatedToUnit(n)+'</div>'+
    '<div class="side"><section class="panel block schedule"><div class="row"><h3>單元時間</h3>'+hoursButton()+'</div>'+PL.map(([t,m])=>'<div class="timeitem"><span>'+t+'</span><span>'+m+' 分鐘</span></div>').join('')+'<p>每單元約 5 小時。'+(state.hours===10?'目前步調為一週兩個單元。':state.hours===5?'目前步調為一週一個單元。':'可以跨週完成，依手邊時間接續。')+'</p>'+'<div class="links">'+rootNote(w.uri,'本單元筆記')+(n!==1?zipLink():'')+'</div></section>'+
    '<section class="panel block reading"><h2>章節參考資料</h2>'+w.refs.slice(0,2).map(k=>resCard(k,true)).join('')+'</section></div></div>'+
    '<div class="row endnav">'+(prev?'<a href="#week/'+prev+'">'+ic('back',16)+'第 '+prev+' 單元</a>':'<a href="#map">回到地圖</a>')+(flex?'<a class="pickbranch" href="#map">切換分支</a>':'')+'<a class="button primary" href="'+(after?'#week/'+after:'#progress')+'">'+(after?'前往 '+tag(after):'查看學習進度')+ic('arrow')+'</a></div>'
}
let quizAt=Math.min(state.answers.length,Q.length);
function quiz(){
  const len=Q.length;
  let html=sectionHead(lang+' 起點測驗','6 題短測驗，找出語言基礎中值得先複習的觀念。作答不會改變學習進度。',goReview());
  if(quizAt===len){
    let wrong=Q.filter((q,i)=>state.answers[i]!==q[4]);
    return html+'<section class="panel block quizbox"><h2>答對 '+(len-wrong.length)+' / '+len+' 題</h2><p>'+(wrong.length?'建議從以下單元開始，先試做驗收題再補觀念。':'語言基礎觀念初步通過。試做第 6 單元驗收，能獨立完成再挑分支。')+'</p>'+wrong.map(q=>wRow(q[0])).join('')+'<div class="row endnav"><button class="button light" data-action="retry">重新測驗</button><a class="button primary" href="#week/'+(wrong[0]?.[0]||6)+'">前往建議單元'+ic('arrow')+'</a></div></section>'
  }
  const [n,title,code,choices,correct,why]=Q[quizAt],picked=state.answers[quizAt],answered=picked!==undefined;
  return html+'<section class="panel block quizbox"><div class="row"><span class="pill t0">第 '+(quizAt+1)+' / '+len+' 題</span><small>'+W[n-1].title+'</small></div><h2>'+esc(title)+'</h2>'+(code?'<pre>'+esc(code)+'</pre>':'')+
    choices.map((t,i)=>'<button data-answer="'+i+'" class="choice '+(answered?i===correct?'good':picked===i?'bad':'':'')+'" '+(answered?'disabled':'')+'><b>'+['A','B','C'][i]+'</b>'+esc(t)+(answered&&i===correct?ic('check'):'')+'</button>').join('')+
    (answered?'<div class="feedback" role="status"><strong>'+(picked===correct?'答對了':'再想一想，正解是 '+['A','B','C'][correct])+'</strong><p>'+why+'</p></div>':'')+
    '<div class="row endnav"><button class="text-action" data-action="prevq" '+(quizAt?'':'disabled')+'>上一題</button><button class="button primary" data-action="nextq" '+(answered?'':'disabled')+'>'+(quizAt===len-1?'看結果':'下一題')+ic('arrow')+'</button></div></section>'
}
function progress(){
  let n=next(),partial=state.masks.filter(m=>m>0&&m<15).length;
  return sectionHead(lang+' 學習進度','已完成 '+total()+' 個單元，進行中 '+partial+' 個，收藏 '+state.saved.length+' 份教材。',hoursButton())+
    passport()+(!bluePark?Courses.stats():'')+Classroom.stats()+compactExplore()+'<div class="x-summary review-summary"><div>'+ic('quiz',22)+'<div><strong>選修自測</strong><small>'+reviewCounts()+'</small></div></div>'+goReview()+'</div>'+'<div class="tracker"><section class="panel block"><div class="row"><h2>我的學習路線</h2><button class="text-action" data-action="settings">'+ic('edit',16)+'調整順序</button></div><p>選好優先分支後，導覽會按新順序跳轉。單元編號固定。</p>'+
    [0,...state.order,5].map(i=>{let b=B[i];return '<div class="track"><a class="branchheading" href="#tree/'+i+'">'+art(i)+'<h3>'+b.name+'</h3><small>'+count(b)+' / '+b.ids.length+'</small></a><div class="trackweeks">'+b.ids.map(m=>'<a class="'+(done(m)?'done':pg(m)?'started':'')+'" href="#week/'+m+'" title="'+W[m-1].title+'" aria-label="'+tag(m)+' '+W[m-1].title+' 已完成 '+pg(m)+' 個任務">'+tag(m)+(done(m)?ic('check',14):pg(m)?' · '+pg(m)+'/4':'')+'</a>').join('')+'</div></div>'}).join('')+'</section>'+
    '<div class="side"><section class="panel block"><h2>'+(n?'下一步':'全部完成')+'</h2><p>'+(n?tag(n)+'　'+W[n-1].title:'從作品中挑一個可以量測的改進，保留原本的基準。')+'</p><a class="button primary start" href="#week/'+(n||24)+'">'+(n?'繼續學習':'複習專案')+ic('arrow')+'</a><div class="links"><a href="#week/'+state.last+'">上次瀏覽 '+tag(state.last)+'</a><button class="text-action" data-action="favorites">我的收藏</button></div></section>'+
    '<section class="panel block"><h2>備份與筆記</h2><p>網頁進度存於本機瀏覽器。更換瀏覽器或移動檔案前，請先匯出 JSON。匯入會合併本課程已勾選的主線與選修任務、路線、站內練習與收藏，保留目前的學習偏好與已有答案。</p><div class="stack"><button class="button light" data-action="export">'+ic('download')+'匯出進度 JSON</button><button class="button light" data-action="import">'+ic('upload')+'匯入進度 JSON</button><input id="file" type="file" accept=".json,application/json" hidden><button class="button light" data-action="markdown">'+ic('note')+'下載 Markdown 進度表</button></div><p>筆記與網頁各自保存。可把進度表貼進 Obsidian，留下當天的紀錄。</p>'+rootNote(DATA.planNote,'學習紀錄')+'</section></div></div>'
}
function render(scroll=true) {
  ProgramLab.detach();
  unmountPark();Park.stop();
  if(dialog.open)dialog.close();
  clearTimeout(timer);$('#message').hidden=true;
  let [page,arg]=location.hash.slice(1).split('/'),i=Number(arg);
  if(!page)page='map';
  if(page==='elective'&&!topicsById.has(arg))page='atlas';
  const bookPage=!bluePark&&['courses','learn','path','terms'].includes(page);
  if(!bookPage&&!['map','tree','list','library','week','quiz','progress','review',...explorePages].includes(page)||page==='week'&&!(Number.isInteger(i)&&i>0&&i<=24))page='tree';
  if(page==='week'||page==='elective'){
    if(!current||current==='map'){
      const code=page==='week'?tag(i):topic(arg).code,last=Trails.recalled();
      trailReturn=last.endsWith('/'+code)?last:Classroom.localMap(code)
    }
  }else trailReturn='';
  if(page==='tree'||page==='list'){view=page;if(Number.isInteger(i)&&B[i])selected=i}
  if(page!=='tree')expanded=false;
  if(page==='week'){selected=W[i-1].b;state.last=i;save()}
  if(page==='review'&&!topicsById.has(arg)){
    arg=(topics.find(v=>!answered(v))||topics.find(needsReview)||topics[0]).id;
    history.replaceState(null,'','#review/'+arg)
  }
  const section=bookPage?'tree':page==='review'?'quiz':explorePages.includes(page)?'atlas':['map','week','list'].includes(page)?'tree':page;
  $('#nav').innerHTML=pages.map(([p,icon,title])=>'<a href="#'+(p==='tree'?'map':p)+'" '+(section===p?'aria-current="page"':'')+'>'+ic(icon,18)+title+'</a>').join('');
  document.title=(page==='review'?lang+' 選修自測 · '+topic(arg).title:page==='elective'?lang+' '+topic(arg).title:page==='week'?lang+' '+tag(i)+' '+W[i-1].title:page==='tree'?lang+' '+parkName+' 學習地圖':lang+' · '+pages.find(e=>e[0]===section)[2])+' · CodeTree';
  if(section!=='atlas')lastExplorer=page==='review'?'review':'atlas';
  current=page;
  document.body.classList.toggle('in-park',page==='tree');
  document.body.classList.toggle('on-trails',page==='map');
  $('#main').innerHTML=bookPage?Courses.page(page,arg):section==='atlas'?explorerPage(arg):({map:TrailUI.page,tree:renderTree,list:renderList,library,week:()=>week(i),review:()=>reviewPage(topic(arg)),quiz,progress})[page]();
  if(page==='map')TrailUI.mount();
  if(page==='week'||page==='elective')Classroom.mount();
  if(page==='tree')mountPark();
  if(page==='atlas'||page==='branches')showExploreResults();else drawBadges();
  draw();
  if(page==='library')results();
  if(scroll){
    const project=page==='routes'&&$('.project[aria-current="location"]');
    if(project){project.focus({preventScroll:true});project.scrollIntoView({block:'center'})}
    else{window.scrollTo(0,0);$('#main').focus({preventScroll:true})}
  }
  if(bookPage)Courses.mount();
}
const dialog=$('#modal');
function settings(){
  dialog.innerHTML='<form id="prefs"><div class="row"><h2 id="dialog-title">學習設定</h2><button type="button" class="iconbtn" data-action="close" aria-label="關閉">'+ic('close')+'</button></div><fieldset><legend>'+lang+' 每週投入時間</legend><div class="paceopts">'+[3,5,6,10].map(h=>'<label><input name="hrs" value="'+h+'" type="radio" '+(state.hours===h?'checked':'')+'><strong>'+h+' 小時</strong><small>約 '+Math.ceil(120/h)+' 週</small></label>').join('')+'</div></fieldset><p>主線共 24 個單元，約 120 小時。兩門並學時建議各 5 小時，專攻一門可設 10 小時。選修週計畫假設本課每週時數全用於選修，與主線分開估算。</p><label class="sort"><b>優先學習的分支</b><select id="priority">'+state.order.map(i=>'<option value="'+i+'">'+B[i].name+'</option>').join('')+'</select></label><p>選定的分支會排在主幹之後，其餘維持原順序。景點位置與單元編號固定。</p><button class="button primary start" type="submit">儲存設定</button></form>';
  $('#prefs').onsubmit=e=>{
    e.preventDefault();state.hours=Number(new FormData(e.target).get('hrs'));
    const first=Number($('#priority').value);state.order=[first,...state.order.filter(i=>i!==first)];
    save();dialog.close();render(false);say('已調整步調與分支順序')
  };
  dialog.showModal()
}
function download(text,name,mime){
  let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
}
function exportMD(){
  const now=new Date().toLocaleDateString('sv-SE');
  const md=['# CodeTree '+lang+' 學習進度 · '+now,'','每週 '+state.hours+' 小時，完成 '+total()+' / 24 個單元。',''];
  [0,...state.order,5].forEach(i=>{
    md.push('## '+B[i].name,'');
    B[i].ids.forEach(n=>{const w=W[n-1];md.push('- ['+(done(n)?'x':' ')+'] [['+w.note.split('/').at(-1)+']]　'+pg(n)+'/4');
      if(pg(n)&&!done(n))weekTasks(w).forEach(([title],bit)=>md.push('    - ['+(state.masks[n-1]&(1<<bit)?'x':' ')+'] '+title))});
    md.push('')
  });
  if(!bluePark)md.push(...Courses.md());
  md.push(...Classroom.md(),...exploreMD(),'## 選修自測','',reviewCounts(),'');
  for(const t of topics.filter(answered))md.push('- [['+t.note.split('/').at(-1)+']]　'+reviewStatus(t)+' · 選了 '+('ABC'[state.review[t.id]]));
  md.push('');
  if(state.familiar.length)md.push('## 自評熟悉（不計入任務）','',...state.familiar.map(c=>'- '+c+' '+Trails.title(c)),'');
  md.push('## 我的收藏','',...state.saved.map(k=>'- ['+R[k].title+']('+R[k].url+')'),'','## 本次心得','','- 下次先完成什麼？','');
  download(md.join('\n'),'CodeTree-'+track+'-'+now+'.md','text/markdown;charset=utf-8')
}
async function loadFile(file){
  if(!file)return;
  try{
    if(file.size>120000)throw Error();
    const s=JSON.parse(await file.text());
    if(s?.v===1||s?.track&&s.track!==track){say('請選擇 '+lang+' 的備份。原有進度未變更。');return}
    if(!valid(s))throw Error();
    state.masks=state.masks.map((m,i)=>m|s.masks[i]);
    state.saved=[...new Set([...state.saved,...s.saved])];
    mergeExplore(s.ex);Classroom.merge(s.study);
    if(!bluePark)Courses.merge(s);
    state.familiar=[...new Set([...state.familiar,...s.familiar||[]])];
    state.review={...s.review,...state.review};
    if(s.answers.length>state.answers.length)state.answers.push(...s.answers.slice(state.answers.length));
    quizAt=state.answers.length;
    save();render(false);say('已合併任務、站內練習、收藏、題目與選修路線')
  }catch{say('這份檔案不是有效的 CodeTree 備份，原進度未變更。')}
}
const actions={
  settings,close:()=>dialog.close(),
  expand:()=>{
    expanded=!expanded;
    if(!expanded)dockStation();
    $('.maplayout').classList.toggle('expanded',expanded);
    const button=$('[data-action="expand"]');
    button.innerHTML=ic(expanded?'shrink':'expand',20);
    button.title=expanded?'還原地圖':'展開地圖';button.setAttribute('aria-label',button.title);
    button.focus({preventScroll:true})
  },
  clear:()=>{Object.assign(filter,{query:'',kind:'全部',branch:'all',lang:'all',saved:false,free:false});render(false);$('#query').focus()},
  favorites:()=>{Object.assign(filter,{query:'',kind:'全部',branch:'all',lang:'all',saved:true,free:false});location.hash='library'},
  prevq:()=>{if(quizAt){quizAt--;render()}},nextq:()=>{if(quizAt<state.answers.length){quizAt++;render()}},
  retry:()=>{quizAt=0;state.answers=[];save();render()},
  export:()=>download(JSON.stringify(state,null,2),'CodeTree-'+track+'-progress.json','application/json'),
  import:()=>$('#file').click(),markdown:exportMD
};
document.addEventListener('click',e=>{
  const el=e.target.closest('button');if(!el)return;
  const d=el.dataset;
  if(d.park)currentMap?.command(d.park);
  else if(d.action)actions[d.action]();
  else if(d.isle!==undefined)setIsle(Number(d.isle),true,e.detail===0);
  else if(d.kind){filter.kind=d.kind;document.querySelectorAll('[data-kind]').forEach(c=>c.setAttribute('aria-pressed',String(c===el)));results()}
  else if(d.save){
    let k=d.save,on=!state.saved.includes(k);
    state.saved=on?[...state.saved,k]:state.saved.filter(x=>x!==k);
    save();el.setAttribute('aria-pressed',String(on));el.title=on?'取消收藏':'收藏';el.innerHTML=ic('mark',18,on?'currentColor':'none');
    if(current==='library'&&filter.saved)results();say(on?'已加入收藏':'已取消收藏')
  }else if(d.answer!==undefined&&quizAt===state.answers.length){state.answers.push(Number(d.answer));save();render(false);$('[data-action="nextq"]').focus({preventScroll:true})}
});
document.addEventListener('change',e=>{
  const el=e.target;
  if(el.dataset.bit!==undefined){const n=Number(el.dataset.week);const bit=1<<Number(el.dataset.bit);state.masks[n-1]=el.checked?state.masks[n-1]|bit:state.masks[n-1]&~bit;save();$('#taskstatus').textContent=pg(n)+' / 4 完成';
  $('#receipt').innerHTML=souvenir(n);
  if(done(n)){
    const stamp=$('#receipt canvas');
    drawIsland(stamp,W[n-1].b);
    const b=B[W[n-1].b];
    say(count(b)===b.ids.length?'已完成「'+b.name+'」！獲得景點印章':'已完成 '+tag(n)+'！')
  }return}
  if(el.id==='file'){loadFile(el.files[0]);el.value='';return}
  if(['branch','lang','saved','free'].includes(el.id)){filter[el.id]=el.type==='checkbox'?el.checked:el.value;results()}
});
document.addEventListener('input',e=>{if(e.target.id==='query'){filter.query=e.target.value;results()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&!$('#station-sheet')?.open&&expanded)actions.expand()});
$('#settings').onclick=settings;
window.addEventListener('hashchange',()=>render());
save();render(location.hash.startsWith('#routes/'));
