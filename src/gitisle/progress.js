const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const {areas,units,scenes,guide}=COURSE, ids=Object.keys(units), main=$('#main');
const progressKey='codetree.git.v1', fresh=()=>({v:1,track:'git',last:'',units:{}});
const blankUnit=()=>({step:0,done:false,passed:false,missed:false,star:false});
const unitState=id=>progress.units[id]||blankUnit();
const done=id=>unitState(id).done;
const region=id=>areas.find(a=>a.id===id);
const recommended=()=>progress.last&&!done(progress.last)?progress.last:ids.find(k=>!done(k))||ids[0];
const timeText=m=>(m>=60?Math.floor(m/60)+' 小時 ':'')+(m%60?m%60+' 分':'');
function parseProgress(raw){
  const obj=JSON.parse(raw);
  if(obj?.v!==1||obj.track!=='git'||(obj.last!==''&&!ids.includes(obj.last))||
     !obj.units||typeof obj.units!=='object'||Array.isArray(obj.units))throw Error('不是 Git 時光島的進度檔。');
  const result=fresh();result.last=obj.last;
  for(const [k,v] of Object.entries(obj.units)){
    if(!ids.includes(k)||!Number.isInteger(v?.step)||v.step<0||v.step>units[k].steps.length||
       !['done','passed','missed','star'].every(p=>typeof v[p]==='boolean')||
       (v.passed&&(!v.done||v.step!==units[k].steps.length)))throw Error('進度中有無效的課號或步驟。');
    result.units[k]=Object.fromEntries(Object.keys(blankUnit()).map(p=>[p,v[p]]))
  }
  return result
}
let progress=fresh(),stored=null,blocked=false;
function storageInfo(message=''){
  $('#saved').textContent=message||'進度儲存在這個瀏覽器';
  document.body.classList.toggle('unsaved',!!message)
}
function readProgress(){
  try{
    stored=localStorage.getItem(progressKey);
    if(stored!==null)progress=parseProgress(stored);
    storageInfo()
  }catch{
    blocked=true;storageInfo('進度僅暫存。請匯出備份，原紀錄已保留。')
  }
}
function saveProgress(){
  if(blocked)return;
  try{
    if(localStorage.getItem(progressKey)!==stored){
      blocked=true;storageInfo('其他分頁已修改紀錄。請先匯出本頁進度，再重新整理。');return
    }
    const next=JSON.stringify(progress);
    localStorage.setItem(progressKey,next);stored=next;storageInfo()
  }catch{
    blocked=true;storageInfo('進度僅暫存。離開前請到進度頁匯出。')
  }
}
function updateUnit(id,delta){
  progress.units[id]={...unitState(id),...delta};
  progress.last=id;saveProgress()
}
function mergeBackup(raw){
  const other=parseProgress(raw);
  for(const [k,r] of Object.entries(other.units)){
    const v=unitState(k);
    progress.units[k]={step:Math.max(r.step,v.step),done:r.done||v.done,passed:r.passed||v.passed,
      missed:(r.missed||v.missed)&&!(r.passed||v.passed),star:r.star||v.star}
  }
  if(!progress.last)progress.last=other.last;
  saveProgress()
}
function exportProgress(){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(progress,null,2)],{type:'application/json'}));
  a.download='CodeTree-git-progress.json';a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
readProgress();
