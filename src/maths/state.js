const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const {regions,units:U,courses:C,levels}=MATH;
const keys=Object.keys(U), courseKeys=Object.keys(C), findRegion=id=>regions.find(a=>a.id===id);
const main=$('#main'), own=(ob,k)=>typeof k==='string'&&Object.hasOwn(ob,k);
const studioList=Object.entries(MATH.studios);
const labels={M:'數學',P:'Python',C:'C++',G:'Git',...Object.fromEntries(studioList.map(([,v])=>[v.prefix,v.short]))};
const label=k=>labels[k[0]];
const mKey='codetree.math.v1', languages=['python','cpp'];
const tracks={python:'Python',cpp:'C++',git:'Git',...Object.fromEntries(studioList.map(([k,v])=>[k,v.short]))};
const practiceTracks=Object.keys(tracks).filter(k=>!languages.includes(k));
const practiceKey=t=>'codetree.'+t+'.v1';
const modes=['read','lab','proof','quiz','run','task','project'];
const skills={idea:'觀念',proof:'推導',lab:'實驗',python:'Python',cpp:'C++'};
const bits={idea:1,proof:2,lab:4,python:8,cpp:16};
const keyOf=t=>'codetree.learning.v2.'+t;
const empty=()=>({v:1,badges:{},projects:{},review:{},last:'',language:'python',goals:[],hours:10,bridge:true,
    stars:[],assessment:{},memo:{},records:{},votes:{},samples:{}});
const validGoal=k=>own(U,k)||own(C,k)||k==='all'||(/^area-\d\d$/.test(k)&&!!findRegion(k.slice(5)));
const bounded=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
function valid(s){
  const entries=(obj,test)=>!!obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.entries(obj).every(([k,v])=>test(k,v));
  const list=(arr,test)=>Array.isArray(arr)&&arr.every(v=>typeof v==='string'&&test(v))&&arr.length===new Set(arr).size;
  return s?.v===1&&languages.includes(s.language)&&[3,5,6,10].includes(s.hours)&&typeof s.bridge==='boolean'&&
    list(s.goals,validGoal)&&list(s.stars,k=>own(U,k))&&(s.last===''||own(U,s.last))&&
    entries(s.badges,(k,v)=>own(U,k)&&bounded(v,31))&&
    entries(s.projects,(k,v)=>own(U,k)&&U[k].milestones.length&&bounded(v,7))&&
    entries(s.memo,(k,v)=>own(U,k)&&typeof v==='string'&&v.length<=4096)&&
    entries(s.samples,(k,v)=>own(U,k)&&Array.isArray(v)&&v.length===U[k].params.length&&
      v.every((x,i)=>Number.isInteger(x)&&x>=U[k].params[i].lo&&x<=U[k].params[i].hi))&&
    entries(s.records,(k,v)=>own(C,k)&&v===true)&&
    entries(s.review,(k,v)=>{
      const [id,skill,extra]=k.split('.');
      return extra===undefined&&own(U,id)&&own(skills,skill)&&v&&bounded(v.due,8640000000000000)&&bounded(v.stage,2)&&bounded(v.misses,999999)
    })&&entries(s.assessment,(k,v)=>own(U,k)&&typeof v==='boolean')&&
    entries(s.votes,(k,v)=>own(U,k)&&bounded(v,2))
}
function download(text,name,mime='text/plain;charset=utf-8'){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),20000)
}
let state=empty(),blocked=false,cache=null,noticeTimer;
try{
  cache=localStorage.getItem(mKey);
  if(cache!==null){
    const obj=JSON.parse(cache);
    if(valid(obj))state=obj;else blocked=true
  }
}catch{blocked=true}
function showSaved(ok){
  $('#saved').textContent=ok?'進度存於此瀏覽器':'僅暫存，請匯出進度，原紀錄仍保留';
  document.body.classList.toggle('volatile-storage',!ok)
}
function say(msg){
  const el=$('#message');
  el.textContent=msg;el.hidden=false;clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>el.hidden=true,3400)
}
function save(){
  try{
    if(blocked)throw Error();
    // Preserve concurrent edits made in a second tab.
    if(localStorage.getItem(mKey)!==cache){
      blocked=true;say('另一個分頁已有修改，請先匯出本頁進度，再重新整理。');throw Error()
    }
    const text=JSON.stringify(state);
    localStorage.setItem(mKey,text);cache=text;showSaved(true)
  }catch{showSaved(false)}
}
function practiceCompleted(data,track=data?.track){
  if(data?.v!==1||!practiceTracks.includes(track)||data.track!==track||!data.units||typeof data.units!=='object'||Array.isArray(data.units))return null;
  const pairs=Object.entries(data.units);
  return pairs.every(([k,u])=>own(C,k)&&C[k].track===track&&typeof u?.done==='boolean'&&
    (track==='git'||(typeof u.practice==='boolean'&&typeof u.quiz==='boolean'&&u.done===(u.practice&&u.quiz))))?
    pairs.filter(([,u])=>u.done).map(([k])=>k):null
}
function languageHistory(){
  const completed=new Set(),available=new Set();
  for(const t of languages){
    try{
      const data=JSON.parse(localStorage.getItem(keyOf(t)));
      if(data?.track!==t||data.v!==2||!data.courses)continue;
      available.add(t);
      for(const [k,flags] of Object.entries(data.courses)){
        if(flags===3&&own(C,k)&&C[k].track===t)completed.add(k)
      }
    }catch{}
  }
  for(const t of practiceTracks){
    try{
      const ids=practiceCompleted(JSON.parse(localStorage.getItem(practiceKey(t))),t);
      if(ids){available.add(t);ids.forEach(k=>completed.add(k))}
    }catch{}
  }
  for(const k of Object.keys(state.records))if(!available.has(C[k].track))completed.add(k);
  return completed
}
let elsewhere=languageHistory();
function done(k){
  if(!own(U,k))return elsewhere.has(k);
  const flags=state.badges[k]||0;
  return (flags&7)===7&&!!(flags&24)&&(!U[k].milestones.length||state.projects[k]===7)
}
function mark(id,skill,correct){
  const name=id+'.'+skill,v=state.review[name],now=Date.now();
  if(correct){
    state.badges[id]=(state.badges[id]||0)|bits[skill];
    if(v&&now>=v.due){
      if(v.stage===2)delete state.review[name];
      else{v.stage++;v.due=now+(v.stage===1?3:7)*86400000}
    }
  }else{
    state.review[name]={stage:0,due:now+86400000,misses:Math.min(999999,(v?.misses||0)+1)}
  }
  save();refreshUnit(id)
}
function courseLink(id,mode=''){
  return C[id].track+'.html#learn/'+id+(mode?'/'+mode:'')
}
const topicOf=id=>own(U,id)?U[id]:C[id];
function goalTitle(k){
  if(k==='all')return '數學島全課表';
  if(k.startsWith('area-'))return findRegion(k.slice(5)).name+'全區';
  return label(k)+' '+k+' · '+topicOf(k).title
}
function mathLink(id,page='read',lang=''){
  return '#learn/'+id+(page==='read'&&!lang?'':'/'+page)+(lang?'/'+lang:'')+originTag
}
function hrefFor(id){return own(U,id)?mathLink(id):courseLink(id)}
const displayTime=m=>[m>=60?Math.floor(m/60)+' 小時':'',m%60?m%60+' 分':''].filter(Boolean).join(' ')||'0 分';
function note(url){return `<a class="link" href="${esc(url)}">${ic('note',16)}教材</a>`}
function badge(id){
  return done(id)?`<span class="ok">${ic('check',14)} 已完成</span>`:state.badges[id]?'<span class="part">學習中</span>':''
}
function row(id,desc='',href=hrefFor(id)){
  const u=topicOf(id),m=own(U,id);
  return `<a class="m-row" href="${esc(href)}" data-row="${id}"><span class="rank ${m?'lv'+u.level:u.track}">${m?levels[u.level]:label(id)}</span>
    <span><strong>${esc(u.title)}</strong><small>${id} · ${m?prose(desc||u.topic):esc(desc||u.topic)}</small></span>
    <span class="m-time">${badge(id)} ${u.minutes} 分</span>${ic('right',17)}</a>`
}
function hero(title,sub,kicker='數學島',right=''){
  return `<div class="sheet-title"><div><div class="eyebrow">${esc(kicker)}</div><h1>${esc(title)}</h1><p>${esc(sub)}</p></div>${right}</div>`
}
function sameNumber(raw,expected){
  const s=raw.trim();
  if(expected===null||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s))return false;
  const a=Number(s),b=Number(expected);
  return Number.isFinite(a)&&Math.abs(a-b)<=Math.max(5e-11,5e-10*Math.max(Math.abs(a),Math.abs(b)))
}
