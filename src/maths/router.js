let leave=null;
const tabs=[['map','地圖','compass'],['catalog','課程','books'],['projects','專題','flag'],['diagnosis','診斷複習','quiz'],['plan','跨島計畫','calendar'],['progress','進度','chart']];
function route(){
  leave?.();leave=null;originTag='';
  const [path,origin='']=location.hash.slice(1).split('/from/');
  const [ref,...suffix]=origin.split('/');
  if(own(C,ref)&&languages.includes(C[ref].track)&&origin.length<128&&suffix.every(part=>/^[a-zA-Z0-9_.-]+$/.test(part)))originTag='/from/'+origin;
  let [page,id,step,t]=path.split('/');
  if(page==='learn'&&!own(U,id)||page==='area'&&!findRegion(id)||!['area','learn','guide','symbols',...tabs.map(row=>row[0])].includes(page))page='map';
  const selected=page==='area'?'map':['learn','guide','symbols'].includes(page)?'catalog':page;
  $('#tabs').innerHTML=tabs.map(([k,name,icon])=>`<a href="#${k}" ${selected===k?'aria-current="page"':''}>${ic(icon,17)}${name}</a>`).join('');
  document.title=(page==='symbols'?'符號字典':page==='guide'?'符號與解題速查':page==='learn'?U[id].title:page==='area'?findRegion(id).name:tabs.find(r=>r[0]===selected)[1])+' · 數學島 · CodeTree';
  main.dataset.view=page;main.replaceChildren();window.scrollTo(0,0);
  if(page==='map')leave=mapPage(id);
  if(page==='area'){
    main.innerHTML=areaPage(findRegion(id));
    $('#area-list').onchange=e=>location.hash='#area/'+e.target.value
  }
  if(page==='catalog'){main.innerHTML=catalogPage(id);bindCatalog()}
  if(page==='learn'){
    const lang=languages.includes(t)?t:originTag?C[ref].track:state.language;
    main.innerHTML=lesson(U[id],lang);leave=bindUnit(U[id],modes.includes(step)?step:'read',lang,t)
  }
  if(page==='guide')showGuides(id,step);
  if(page==='symbols')showSymbols();
  if(page==='projects')showProjects(id);
  if(page==='plan')showPlan(id);
  if(page==='diagnosis')showDiagnosis(id);
  if(page==='progress')showProgress();
  main.focus({preventScroll:true})
}
function refreshHistory(){
  elsewhere=languageHistory();
  if(['plan','progress'].includes(main.dataset.view))route();
}
function watchState(){
  try{
    const raw=localStorage.getItem(mKey);
    if(raw===cache||blocked)return;
    const newer=JSON.parse(raw);
    if(!valid(newer)){blocked=true;showSaved(false);return}
    cache=raw;state=newer;
    if(main.dataset.view==='learn')refreshUnit($('#credits').dataset.unit);
    else route()
  }catch{blocked=true;showSaved(false)}
}
window.addEventListener('storage',e=>{
  if(practiceTracks.some(k=>practiceKey(k)===e.key)||languages.some(k=>keyOf(k)===e.key))refreshHistory();
  if(e.key===mKey)watchState()
});
window.addEventListener('pageshow',e=>{if(e.persisted){watchState();refreshHistory()}});
window.addEventListener('hashchange',route);
$('.skip').onclick=e=>{e.preventDefault();main.focus();main.scrollIntoView()};
$('#book').href=MATH.uri;
showSaved(!blocked);
Park.motionButton();
route();
