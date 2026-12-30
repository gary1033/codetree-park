(function library(){
  'use strict';
  const $=id=>document.getElementById(id);
  const el=(tag,text='',cls='')=>{
    const node=document.createElement(tag);
    if(text)node.textContent=text;
    if(cls)node.className=cls;
    return node;
  };
  const link=(url,text,cls)=>{
    const a=el('a',text,cls);a.href=url;return a;
  };
  const route=(track,key='start')=>`#read/${track}/${key}`;
  const fmt=n=>n.toLocaleString('en-US');
  const shelf=$('shelf'), spread=$('spread'), article=$('article'), status=$('status');
  const panel=$('directory'), journal=$('journal-dialog'), nav=$('entries');
  const storageKey='codetree.reader.v1';
  const jobs=new Map(), unpacked=new Map();
  let catalog, current, entries=[], filter='all', serial=0;
  let state={records:{},last:null}, persistent=true;
  function store(){
    try{localStorage.setItem(storageKey,JSON.stringify(state));persistent=true}
    catch{persistent=false}
    $('saved').textContent=persistent?'已自動儲存在此瀏覽器':'目前只保留在這個分頁，請匯出備份。';
  }
  function validRecord(id,item){
    return /^[a-z]+\/[a-zA-Z0-9-]+$/.test(id) && item && typeof item.title==='string' &&
      typeof item.note==='string' && typeof item.star==='boolean' && Array.isArray(item.checks) &&
      item.checks.every(n=>Number.isSafeInteger(n)&&n>=0);
  }
  function restore(raw){
    const data=JSON.parse(raw);
    if(!data?.records || typeof data.records!=='object' || Array.isArray(data.records) ||
       !Object.entries(data.records).every(([k,v])=>validRecord(k,v)))return;
    state=data;
  }
  try{restore(localStorage.getItem(storageKey))}catch{persistent=false}
  window.addEventListener('storage',event=>{
    if(event.key!==storageKey || !persistent)return;
    try{restore(event.newValue)}catch{return}
    if(current){
      controls();
      if(filter==='saved')filterList();
    }
    if(journal.open)listRecords();
    if(!shelf.hidden)showShelf();
  });
  function record(){
    return state.records[current.id]??={title:current.title,note:'',star:false,checks:[]};
  }
  function save(){
    const r=record();
    if(!r.note && !r.star && !r.checks.length)delete state.records[current.id];
    store();
  }
  function resource(name,version=''){
    if(jobs.has(name))return jobs.get(name);
    const job=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=LIBRARY_BASE+name+'.js'+(version?'?v='+version:'');
      const failed=()=>{jobs.delete(name);script.remove();reject(new Error('無法載入教材，請確認網路後重試。'))};
      script.onerror=failed;
      script.onload=()=>{
        if(!Object.hasOwn(CodeTreeLibrary,name)){failed();return}
        const data=CodeTreeLibrary[name];
        delete CodeTreeLibrary[name];
        script.remove();resolve(data);
      };
      document.head.append(script);
    });
    jobs.set(name,job);
    return job;
  }
  async function chapter(name,version){
    if(unpacked.has(name))return unpacked.get(name);
    if(!window.DecompressionStream)throw new Error('需要支援 gzip 解壓縮的瀏覽器，請更新瀏覽器再試一次。');
    const data=await resource(name,version);
    const bytes=Uint8Array.from(atob(data),ch=>ch.charCodeAt(0));
    const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    const pages=await new Response(stream).json();
    if(unpacked.size>=3)unpacked.delete(unpacked.keys().next().value);
    unpacked.set(name,pages);
    jobs.delete(name);
    return pages;
  }
  async function math(root,version){
    const formulas=root.querySelectorAll('.math');
    if(!formulas.length)return;
    const css=await resource('formulas',catalog.formulas);
    if(version!==serial)return;
    if(!$('typesetting')){
      const style=el('style',css);style.id='typesetting';document.head.append(style);
    }
    for(const formula of formulas){
      katex.render(formula.textContent,formula,{displayMode:formula.classList.contains('display'),
        output:'htmlAndMathml',throwOnError:false,trust:false,strict:'ignore'});
    }
  }
  function drawIsland(canvas,index){
    const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
    const item=ParkArt.attractions()[index]?.() ||
      ParkArt.island(true,-1,false,(a,x,y,palette,blue)=>ParkArt.ride('launch',a,x,y,palette,blue));
    item.draw(ctx,3,0,0);
  }
  function drawShelf(){
    let i=0;
    for(const [track,meta] of Object.entries(catalog.islands)){
      const a=link(route(track),'','cover');
      const image=el('canvas');image.width=340;image.height=264;image.setAttribute('aria-hidden','true');
      const picture=el('div','','picture');
      picture.append(image);
      const type=el('span',track==='park'?'指南':String(i+1).padStart(2,'0'),'number');
      const label=el('div','','cover-label');
      label.append(el('strong',meta.name),el('small',`${fmt(meta.count)} 份教材`));
      const arrow=el('b','→');arrow.setAttribute('aria-hidden','true');
      a.append(picture,type,label,arrow);
      $('shelves').append(a);
      drawIsland(image,i++);
    }
  }
  function showShelf(){
    if(!$('shelves').childElementCount)drawShelf();
    current=null;
    shelf.hidden=false;spread.hidden=true;
    document.title='教材圖書館 · CodeTree';
    $('resume').hidden=true;
    if(state.last && /^[a-z]+\/[\w-]+$/.test(state.last.id)){
      $('resume').hidden=false;
      $('resume').href='#read/'+state.last.id;
      $('resume').textContent='繼續閱讀 · '+state.last.title+' →';
    }
  }
  function filterList(reveal=false){
    const query=$('search').value.trim().toLowerCase();
    const groups=new Map();
    let count=0;
    for(const row of entries){
      if(filter==='map' && !row.map)continue;
      if(filter==='saved' && !state.records[current.track+'/'+row.key]?.star)continue;
      if(!(row.title+' '+row.group+' '+row.key).toLowerCase().includes(query))continue;
      if(!groups.has(row.group)){
        const d=el('details');d.append(el('summary',row.group));
        d.open=!!query || filter!=='all' || current.group===row.group;
        groups.set(row.group,d);
      }
      const a=link(route(current.track,row.key),row.title);
      if(row.map)a.className='map-link';
      if(row.key===current.key)a.setAttribute('aria-current','page');
      groups.get(row.group).append(a);
      count++;
    }
    nav.replaceChildren(...groups.values());
    if(!count)nav.append(el('p',filter==='saved'?'這座島還沒有符合的收藏。':'沒有符合的教材。','hint'));
    for(const b of panel.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',String(filter===b.dataset.kind));
    const selected=nav.querySelector('[aria-current]');
    if(selected && reveal)nav.scrollTop+=selected.getBoundingClientRect().top-nav.getBoundingClientRect().top-78;
  }
  function controls(){
    const r=state.records[current.id];
    $('mark').textContent=r?.star?'★ 已收藏':'☆ 收藏';
    $('mark').setAttribute('aria-pressed',String(!!r?.star));
    $('memo').textContent=r?.note?'看筆記':'寫筆記';
    article.querySelectorAll('input[type=checkbox]').forEach((box,n)=>{box.checked=!!r?.checks.includes(n)});
  }
  function menu(open){
    panel.classList.toggle('shown',open);
    $('menu').setAttribute('aria-expanded',String(open));
    if(open){$('search').focus();filterList(true)}
  }
  function goToSection(section){
    const title=Array.from(article.querySelectorAll('[data-heading]')).find(h=>h.dataset.heading===section);
    if(title)title.scrollIntoView({block:'start'});
    else window.scrollTo(0,0);
  }
  async function navigate(){
    const version=++serial;
    menu(false);journal.close();
    const match=/^#read\/([a-z]+)\/([\w-]+)(?:\?(.*))?$/.exec(location.hash);
    status.textContent='正在載入教材…';status.hidden=false;
    try{
      if(!catalog){
        const data=await resource('index');
        if(version!==serial)return;
        catalog=data;
        for(const [track,meta] of Object.entries(catalog.islands))$('islands').add(new Option(meta.name,track));
      }
      if(!match){
        showShelf();status.hidden=true;window.scrollTo(0,0);return;
      }
      const [,track,key,params]=match;
      const meta=catalog.islands[track];
      if(!Object.hasOwn(catalog.islands,track))throw new Error('找不到這座島。');
      const section=new URLSearchParams(params).get('section');
      const id=track+'/'+key;
      if(current?.id===id && current.ready){
        spread.hidden=false;shelf.hidden=true;status.hidden=true;
        goToSection(section);return;
      }
      spread.hidden=true;shelf.hidden=true;
      const dir=await resource(track,meta.version);
      if(version!==serial)return;
      const i=dir.entries.findIndex(row=>row.key===key);
      if(i<0)throw new Error('找不到這份教材，請從圖書館重新選擇。');
      const entry=dir.entries[i];
      const pages=await chapter(entry.part,dir.parts[entry.part]);
      if(version!==serial)return;
      if(current?.track!==track){filter='all';$('search').value=''}
      current={...entry,id,track};
      entries=dir.entries;
      $('islands').value=track;
      document.title=entry.title+' · 教材圖書館';
      $('context').textContent=meta.name+'　/　'+entry.group;
      $('course').textContent=track==='park'?'回樂園':'進入課堂';
      $('course').href=track==='park'?'index.html':track+'.html';
      article.replaceChildren();
      spread.hidden=false;status.hidden=true;
      if(entry.map){
        const container=el('div');container.id='reader-canvas';
        article.className='map-paper';
        article.append(el('h1',entry.title),container);
        CodeTreeCanvas(container,pages[key]);
      }else{
        article.className='prose';
        article.innerHTML=pages[key];
        const start=article.querySelector('a[href^="'+track+'.html#learn/"],a[href^="'+track+'.html#week/"],a[href^="'+track+'.html#atlas/"],a[href^="math.html#plan/"],a[href^="steps.html"]');
        if(start)$('course').href=start.getAttribute('href');
        if(track==='park' && start)$('course').textContent='進入圖解教室';
      }
      const foot=$('neighbours');
      foot.replaceChildren();
      for(const n of [i-1,i+1]){
        const row=entries[n];
        if(!row){foot.append(el('span'));continue}
        const a=link(route(track,row.key),'');
        a.append(el('small',n<i?'← 上一份':'下一份 →'),el('strong',row.title));
        foot.append(a);
      }
      filterList(true);controls();
      state.last={id,title:entry.title};store();
      $('content').focus({preventScroll:true});
      goToSection(section);
      await math(article,version);
      if(version!==serial)return;
      current.ready=true;
      if(section)goToSection(section);
    }catch(err){
      if(version!==serial)return;
      current=null;
      shelf.hidden=spread.hidden=true;status.hidden=false;
      const retry=el('button','重新載入','control');
      retry.onclick=()=>location.reload();
      status.replaceChildren(el('p',err.message),retry,link('#shelf','教材圖書館','control'));
      console.error(err);
    }
  }
  function listRecords(){
    const wrap=$('records');
    wrap.replaceChildren(el('h3','收藏、筆記與練習紀錄'));
    const saved=Object.entries(state.records);
    if(!saved.length)wrap.append(el('p','在講義上按「收藏」或「寫筆記」，就能在這裡找到它。','hint'));
    for(const [id,r] of saved.reverse()){
      const a=link('#read/'+id,'','record');
      a.append(el('b',(r.star?'★ ':'')+r.title),el('small',r.note.slice(0,90)||`已勾選 ${r.checks.length} 項`));
      a.onclick=()=>journal.close();
      wrap.append(a);
    }
  }
  function openJournal(edit){
    $('writing').hidden=!edit;
    if(edit){
      $('draft-title').textContent=current.title;
      $('draft').value=state.records[current.id]?.note||'';
      $('saved').textContent=persistent?'自動儲存在此瀏覽器':'無法在本機保存，請匯出備份。';
    }
    $('feedback').textContent='';listRecords();journal.showModal();
    if(edit)$('draft').focus();
  }
  $('journal').onclick=()=>openJournal(false);
  $('memo').onclick=()=>openJournal(true);
  $('draft').oninput=()=>{record().note=$('draft').value;save();controls();listRecords()};
  $('close').onclick=()=>journal.close();
  $('export').onclick=()=>{
    const blob=new Blob([JSON.stringify({type:storageKey,records:state.records},null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob);
    const a=link(url,'');a.download='CodeTree-reader.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  };
  $('import').onclick=()=>$('file').click();
  $('file').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    e.target.value='';
    try{
      const data=JSON.parse(await file.text());
      if(data.type!==storageKey || !data.records || typeof data.records!=='object' || Array.isArray(data.records))throw Error();
      const items=Object.entries(data.records);
      if(!items.every(([key,r])=>validRecord(key,r) && Object.hasOwn(catalog.islands,key.split('/')[0])))throw Error();
      for(const [id,r] of items){
        const old=state.records[id];
        if(!old){state.records[id]=r;continue}
        old.star=old.star||r.star;
        old.checks=[...new Set([...old.checks,...r.checks])];
        if(r.note && !old.note.includes(r.note))old.note=[old.note,r.note].filter(Boolean).join('\n\n');
      }
      store();listRecords();
      if(current){
        controls();filterList(true);
        $('draft').value=state.records[current.id]?.note||'';
      }
      $('feedback').textContent=persistent?`已合併 ${items.length} 份紀錄，原本的筆記會保留。`:'無法儲存，請匯出備份。';
    }catch{$('feedback').textContent='請選擇從教材圖書館匯出的 JSON 備份。'}
  };
  $('mark').onclick=()=>{const r=record();r.star=!r.star;save();controls();if(filter==='saved')filterList()};
  article.onchange=e=>{
    if(!e.target.matches('input[type=checkbox]'))return;
    const checks=Array.from(article.querySelectorAll('input[type=checkbox]'));
    record().checks=checks.flatMap((box,i)=>box.checked?[i]:[]);
    save();
  };
  $('menu').onclick=()=>menu(!panel.classList.contains('shown'));
  $('shut').onclick=()=>{menu(false);$('menu').focus()};
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && panel.classList.contains('shown'))$('shut').click()});
  $('islands').onchange=()=>{location.hash=route($('islands').value)};
  $('search').oninput=()=>filterList();
  panel.querySelectorAll('[data-kind]').forEach(b=>{b.onclick=()=>{filter=b.dataset.kind;filterList()}});
  panel.addEventListener('click',e=>{if(e.target.closest('a'))menu(false)});
  document.querySelector('.skip').onclick=e=>{e.preventDefault();$('content').focus()};
  window.addEventListener('hashchange',navigate);
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  navigate();
})();
