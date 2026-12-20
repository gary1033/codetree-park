// Optional concept checks use their own answer set. They never award main or elective progress.
const coreQuestions=Object.fromEntries(Object.entries(DATA.lessons).filter(([,s])=>s.prompt)
  .map(([id,s])=>[id,{id,code:id,prompt:s.prompt,title:DATA.weeks[Number(id.slice(1))-1].title}]));
function validReview(x){
  return x===undefined || !!x && typeof x==='object' && !Array.isArray(x)
    && Object.entries(x).every(([id,n])=>(topicsById.has(id)||Object.hasOwn(coreQuestions,id))&&Number.isInteger(n)&&n>=0&&n<3)
}
const answered=t=>Object.hasOwn(state.review,t.id);
const needsReview=t=>answered(t)&&state.review[t.id]!==t.prompt.correct;
const reviewStatus=t=>!answered(t)?'未作答':needsReview(t)?'待複習':'答對';
const reviewLink=t=>'#review/'+t.id;
const reviewLabel=t=>t.code+'　'+t.title;
function reviewCounts(){
  const n=topics.filter(answered).length,k=topics.filter(needsReview).length;
  return '已答 '+n+' / '+topics.length+' 題　·　答對 '+(n-k)+' 題　·　待複習 '+k+' 題'
}
function goReview(){
  const t=topics.find(v=>!answered(v))||topics.find(needsReview)||topics[0];
  return '<a class="button light review-launch" href="'+reviewLink(t)+'">'+ic('quiz',18)+'選修自測 · 60 題'+ic('arrow',16)+'</a>'
}
function recallQuestion(t,retry=false){
  const q=t.prompt,has=answered(t)&&!retry,choice=state.review[t.id];
  const passed=has&&choice===q.correct;
  return '<div class="recall" data-recall="'+t.id+'"><h3 id="recall-question" tabindex="-1">'+esc(q.question)+'</h3>'+
    '<div role="group" aria-labelledby="recall-question">'+q.choices.map((value,n)=>{
      const yes=has&&n===q.correct,bad=has&&choice===n&&!yes;
      const flag=yes?'正解':bad?'你的選擇':'';
      return '<button class="recall-option '+(yes?'is-right':bad?'is-wrong':'')+'" type="button" data-guess="'+n+'" '+(has?'disabled':'')+'><b>'+('ABC'[n])+'</b><span>'+esc(value)+'</span>'+
        (flag?'<small>'+(yes&&passed?'答對':flag)+'</small>':'')+'</button>'
    }).join('')+'</div>'+
    (has?'<section tabindex="-1" class="recall-answer" aria-label="作答解析"><strong>'+ic(passed?'check':'info',17)+(passed?'答對了':'再想一下，答案是 '+('ABC'[q.correct]))+'</strong><p>'+esc(q.reason)+'</p><button data-recheck class="text-action" type="button">'+ic('play',15)+'再答一次</button></section>':'')+'</div>'
}
function inWorksheet(t){
  return '<details class="recall-inline"><summary>一分鐘自測 <small>'+reviewStatus(t)+'</small></summary>'+
    recallQuestion(t)+(topicsById.has(t.id)?'<a class="text-action" href="'+reviewLink(t)+'">前往這個領域的 5 題 '+ic('arrow',16)+'</a>':'')+'</details>'
}
function reviewPage(t){
  const g=groups[t.g],ix=g.ids.indexOf(t.id),k=topics.indexOf(t);
  const nextTopic=topics[k+1];
  const jump=groups.map(item=>'<option value="'+item.id+'" '+(g===item?'selected':'')+'>'+two(item.i+1)+'　'+item.name+'</option>').join('');
  return sectionHead(lang+' 選修自測','每個方向一題，先預測結果再看解析。作答不會改動實作進度。','<a class="text-action" href="#quiz">'+ic('back',16)+'回到起點測驗</a>')+
    '<div class="review-grid"><aside class="panel block review-topics"><div class="review-cover">'+groupIcon(g)+'<div><label for="review-select">選擇領域</label><select id="review-select" aria-label="選擇自測領域">'+jump+'</select></div></div>'+
    '<div id="review-steps">'+reviewSteps(t)+'</div><div class="review-counts" id="review-counts">'+reviewTotals()+'</div></aside>'+
    '<section class="panel block recall-card"><div class="row recall-title"><strong>'+esc(reviewLabel(t))+'</strong><small>第 '+(ix+1)+' / 5 題</small></div>'+
    recallQuestion(t)+'<div class="row endnav"><a href="#elective/'+t.id+'">'+ic('book',16)+'對應學習單</a>'+
    (nextTopic?'<a class="button primary" href="'+reviewLink(nextTopic)+'">'+(ix===4?'下一島 · '+groups[nextTopic.g].name:'下一題')+ic('arrow',16)+'</a>':'<a class="button primary" href="#progress">查看進度'+ic('arrow',16)+'</a>')+
    '</div></section></div>'
}
function reviewSteps(t){
  return groups[t.g].ids.map((id,i)=>{
    const item=topic(id),flag=reviewStatus(item);
    return '<a class="review-step '+(needsReview(item)?'is-revisit':answered(item)?'is-solved':'')+'" aria-label="'+esc(reviewLabel(item))+'，'+flag+'" href="'+reviewLink(item)+'" '+(t===item?'aria-current="step"':'')+'><b>'+(i+1)+'</b><span>'+esc(item.title)+'</span><i>'+(needsReview(item)?'!':answered(item)?ic('check',16):'')+'</i></a>'
  }).join('')
}
function reviewTotals(){
  const items=topics.filter(needsReview);
  return '<small>'+reviewCounts()+'</small>'+
  (items.length?'<details class="review-wrong"><summary>複習答錯的 '+items.length+' 題</summary>'+items.map(t=>'<a href="'+reviewLink(t)+'">'+esc(reviewLabel(t))+'</a>').join('')+'</details>':'')
}
function reviewMD(t){
  const q=t.prompt;
  const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('_','&#95;');
  return ['## 一分鐘自測','',safe(q.question),'',...q.choices.map((s,i)=>'- '+('ABC'[i])+'　'+safe(s)),'','> [!tip]- 展開答案與解析','> **'+('ABC'[q.correct])+'**　'+safe(q.reason),'']
}
document.addEventListener('change',e=>{
  if(e.target.id!=='review-select')return;
  const g=groupById.get(e.target.value);
  if(g)location.hash=reviewLink(g.ids.map(topic).find(t=>!answered(t))||topic(g.ids[0]))
});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-guess],[data-recheck]');if(!b)return;
  const root=b.closest('[data-recall]'),t=topic(root.dataset.recall)||coreQuestions[root.dataset.recall];
  const retry=b.hasAttribute('data-recheck');
  if(!retry){state.review[t.id]=Number(b.dataset.guess);save()}
  root.outerHTML=recallQuestion(t,retry);
  if(current==='review'){
    $('#review-steps').innerHTML=reviewSteps(t);$('#review-counts').innerHTML=reviewTotals()
  }else $('.recall-inline summary small').textContent=retry?'重新作答':reviewStatus(t);
  const target=retry?$('#recall-question'):$('.recall-answer');
  target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})
});
