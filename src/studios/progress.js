const $ = s => document.querySelector(s), all = s => Array.from(document.querySelectorAll(s));
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const {areas,units,track,runtime} = COURSE;
const ids = Object.keys(units), main = $('#main'), region = id=>areas.find(a=>a.id===id);
const key = 'codetree.'+track+'.v1';
const fresh = () => ({v:1,track,last:'',units:{}});
const emptyUnit = () => ({done:false,practice:false,quiz:false,missed:false,star:false});
let progress = fresh(), stored = null, blocked = false;
const unitState = id => progress.units[id]||emptyUnit();
const done = id => unitState(id).done;
const recommended = () => progress.last && !done(progress.last) ? progress.last : ids.find(k=>!done(k))||ids[0];
const passed = u => u.practice && u.quiz;

function parseProgress(raw) {
  const data = JSON.parse(raw);
  if (data?.track!==track || data.v!==1 || (data.last!=='' && !ids.includes(data.last)) ||
      !data.units || Array.isArray(data.units) || typeof data.units!=='object')
    throw Error('請選擇 '+COURSE.name+' 的進度檔。');
  const next = fresh();
  next.last = data.last;
  const flags = Object.keys(emptyUnit());
  for (const [id,u] of Object.entries(data.units)) {
    if (!ids.includes(id) || flags.some(k=>typeof u?.[k]!=='boolean') || passed(u)!==u.done)
      throw Error('課號或完成紀錄不符。');
    next.units[id] = Object.fromEntries(flags.map(k=>[k,u[k]]));
  }
  return next;
}
function storageInfo(message='') {
  $('#saved').textContent = message || '進度儲存在這個瀏覽器';
  document.body.classList.toggle('unsaved',!!message);
}
function loadProgress() {
  try {
    stored = localStorage.getItem(key);
    progress = stored===null ? fresh() : parseProgress(stored);
    storageInfo();
  } catch {
    blocked = true;
    storageInfo('進度僅暫存，原本的紀錄已保留。請匯出備份。');
  }
}
function saveProgress() {
  if (blocked) return;
  try {
    if (localStorage.getItem(key)!==stored) {
      blocked = true;
      storageInfo('另一分頁已更新進度。本頁暫存，請先匯出備份再重新整理。');
      return;
    }
    const raw = JSON.stringify(progress);
    localStorage.setItem(key,raw);
    stored = raw;
    storageInfo();
  } catch {
    blocked = true;
    storageInfo('進度僅暫存。離開前請匯出備份。');
  }
}
function markUnit(id,delta) {
  const u = {...unitState(id),...delta};
  u.done = passed(u);
  progress.units[id] = u;
  progress.last = id;
  saveProgress();
}
function mergeProgress(raw) {
  const incoming = parseProgress(raw);
  for (const [id,v] of Object.entries(incoming.units)) {
    if (!Object.hasOwn(progress.units,id)) {progress.units[id]=v;continue;}
    const u = unitState(id);
    const next = {practice:u.practice||v.practice,quiz:u.quiz||v.quiz,star:u.star||v.star,
                  missed:(u.missed||v.missed)&&!(u.quiz||v.quiz)};
    progress.units[id] = {...next,done:passed(next)};
  }
  if (!progress.last) progress.last = incoming.last;
  saveProgress();
}
function download(text,filename,type='text/plain;charset=utf-8') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text],{type}));
  a.download = filename;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),20000);
}

// Drafts live outside portable progress files. Imported progress cannot inject programs.
const drafts = new Map();
function draftFor(id,seed,validate) {
  const name = key+'.draft.'+id;
  if (!drafts.has(name)) {
    let raw = null, value = seed, issue = '';
    try {
      raw = localStorage.getItem(name);
      if (raw!==null) {
        const data = JSON.parse(raw);
        if (!validate(data)) throw Error();
        value = data;
      }
    } catch {
      issue = '無法讀取原稿，本頁暫存';
    }
    drafts.set(name,{raw,value,issue});
  }
  const state = drafts.get(name);
  const show = () => {
    if ($('#draft')) $('#draft').textContent = state.issue || (state.raw===null?'起始範例':'草稿已保存在此瀏覽器');
  };
  show();
  return {
    initial:state.value,
    save(value) {
      state.value = value;
      try {
        if (!state.issue && state.raw!==localStorage.getItem(name)) state.issue = '另一分頁已更新草稿，本頁暫存';
        if (!state.issue) {
          const text = JSON.stringify(value);
          localStorage.setItem(name,text);
          state.raw = text;
        }
      } catch { state.issue = '草稿僅暫存，請下載備份'; }
      show();
    }
  };
}
loadProgress();
