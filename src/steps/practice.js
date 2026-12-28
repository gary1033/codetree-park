// Nothing is loaded from the network. Search text stays in this page.
// A bookmark includes only the language, filter and official lesson code.
const Exercises=(()=>{
  const data=/*CATALOG*/;
  const labels={first:'起步',all:'全部',short:'15 步內',repeat:'同一行再訪',
    branch:'分支與例外',stack:'多層呼叫',shared:'共用資料',output:'新增輸出'};
  const view=$('practice'),choose=$('pr-choose'),search=$('pr-search'),select=$('pr-lesson');
  let track='',category='',rows=[],position=0,groups={},words=new Map();
  let delayed=0,when=-Infinity;
  const title=document.title;
  const normalized=text=>text.normalize('NFKC').toLowerCase().replaceAll(String.fromCharCode(96),'');
  const plain=text=>text.replaceAll(String.fromCharCode(96),'');
  const cpp=()=>track==='cpp';
  const url=(type,id)=>'#practice/'+track+'/'+type+(id?'/'+id:'');
  const line=(name,text)=>{$('pr-'+name).textContent=text};
  function bookmark(){
    clearTimeout(delayed);
    const hash=url(category,rows[position]?.id);
    if(location.hash===hash||view.hidden)return;
    // Coalesce rapid typing and next/previous clicks for browsers that
    // limit History updates. Never copy the typed search to the URL.
    const delay=340-(performance.now()-when);
    if(delay>0){delayed=setTimeout(bookmark,Math.ceil(delay));return}
    try{history.replaceState(null,'',hash);when=performance.now()}catch{}
  }
  function reveal(on){
    $('pr-answer').hidden=!on;
    $('pr-reveal').setAttribute('aria-expanded',String(on));
    line('reveal',on?'收起解說':'揭曉變化')
  }
  function paint(i,remember=true){
    if(i<0||i>=rows.length)return;
    position=i;
    const r=rows[i],which=r.index+1,step=r.at+1;
    const href=track+'.html#'+r.path,trace=href+'/trace/'+which+'/';
    const text=category==='first'?'起步練習':'觀察題';
    line('position',(i+1)+' / '+rows.length);
    $('pr-prev').disabled=i===0;
    $('pr-next').disabled=i===rows.length-1;
    select.selectedIndex=i;
    line('code',r.id);
    line('info',text+'　·　第 '+which+' 組　·　共 '+r.count+' 步');
    line('question',plain(r.ask));
    line('line','下一個停點　·　第 '+r.line+' 行');
    line('statement',r.statement);
    line('input',r.input||'（空白）');
    line('step','第 '+r.at+' 步　·　目前看得到的名字');
    const host=$('pr-bindings');
    host.replaceChildren();
    if(!r.before.length){
      const span=document.createElement('span');
      span.textContent='這一步還沒有可顯示的變數。';
      host.append(span)
    }
    for(const [name,id,value] of r.before){
      const row=document.createElement('div');
      for(const [tag,content] of [['code',name],['b',id],['code',value]]){
        const field=document.createElement(tag);field.textContent=content;row.append(field)
      }
      if(r.before.some(([other,number])=>number===id&&other!==name)){
        row.className='pr-same';
        row.querySelector('b').title='這個編號也出現在另一個名字旁邊';
      }
      host.append(row)
    }
    line('tip',r.switched?'接著會切換執行緒。只比較同一條執行緒內的編號。':
      '先猜第 '+step+' 步的結果，再進課堂走一步。');
    line('key','上方最多列出六個名字。'+(host.querySelector('.pr-same')?'↔ 表示這個編號旁有不只一個名字。':'')+(cpp()?'S 代表這次觀察的物件，R 代表指標目標或資料起點。':'O 代表這次觀察的物件。兩個名字指向相同編號時，會看到同一個物件。')+' 編號限同一次執行、同一條執行緒比較。');
    line('heading','第 '+step+' 步發生了什麼？');
    line('facts',r.facts);
    line('why',(r.tags[category]?r.tags[category]+' ':'')+plain(r.why));
    line('try',plain(r.experiment));
    $('pr-at').href=trace+step;
    $('pr-begin').href=trace+1;
    $('pr-start').href=trace+r.at;
    $('pr-edit').href=href+'/run';
    reveal(false);
    if(remember)bookmark()
  }
  function filter(type,id,remember=true){
    category=Object.hasOwn(groups,type)?type:'first';
    choose.value=category;
    for(const b of $('pr-tabs').children)b.setAttribute('aria-pressed',String(b.dataset.filter===category));
    const terms=normalized(search.value).trim().split(/\s+/).filter(Boolean);
    rows=groups[category].filter(r=>terms.every(t=>words.get(r.id).includes(t)));
    $('pr-result').hidden=rows.length===0;
    $('pr-empty').hidden=rows.length>0;
    const choices=document.createDocumentFragment();
    for(const r of rows)choices.append(new Option(r.id+'　'+r.title,r.id));
    select.replaceChildren(choices);
    const at=rows.findIndex(r=>r.id===id);
    if(rows.length)paint(Math.max(at,0),remember);
    else if(remember)bookmark()
  }
  function enter(){
    const [page,lang,type,id]=location.hash.slice(1).split('/');
    clearTimeout(delayed);
    const on=page==='practice';
    document.title=on?(lang==='cpp'?'C++':'Python')+' 先猜下一步 · CodeTree 練習題庫':title;
    view.hidden=!on;
    document.body.classList.toggle('studying',on);
    if(!on)return false;
    stop();
    track=lang==='cpp'?'cpp':'python';
    document.body.classList.toggle('cpp',cpp());
    $('practice-back').href='#'+track;
    for(const link of $('pr-languages').children){
      if(link.dataset.lang===track)link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current')
    }
    const {first,cards}=data[track];
    const index=new Map(cards.map(c=>[c.id,c]));
    words=new Map(cards.map(r=>[r.id,normalized([r.id,r.title,r.statement,r.ask,r.why,r.experiment].join(' '))]));
    groups={first:first.map(id=>index.get(id)),all:cards};
    for(const tag of Object.keys(labels)){
      if(!groups[tag])groups[tag]=cards.filter(r=>r.tags[tag])
    }
    choose.replaceChildren();
    $('pr-tabs').replaceChildren();
    for(const [key,items] of Object.entries(groups)){
      const button=document.createElement('button'),count=document.createElement('small');
      count.textContent=items.length;
      button.dataset.filter=key;
      button.append(labels[key],count);
      button.onclick=()=>{search.value='';filter(key)};
      $('pr-tabs').append(button);
      choose.append(new Option(labels[key]+' · '+items.length+' 題',key))
    }
    search.value='';
    search.placeholder='搜尋 '+cards.length+' 題的課號、關鍵字或程式碼';
    filter(type,id,false);
    window.scrollTo(0,0);
    return true
  }
  $('pr-reset').onclick=()=>{search.value='';filter('all');search.focus()};
  search.oninput=()=>filter('all');
  choose.onchange=()=>{search.value='';filter(choose.value)};
  select.onchange=()=>paint(select.selectedIndex);
  $('pr-prev').onclick=()=>paint(position-1);
  $('pr-next').onclick=()=>paint(position+1);
  $('pr-reveal').onclick=()=>{
    reveal($('pr-answer').hidden);
    if(!$('pr-answer').hidden&&$('pr-heading').getBoundingClientRect().bottom>innerHeight-120){
      $('pr-reveal').scrollIntoView({block:'start'})
    }
  };
  return {enter}
})();
