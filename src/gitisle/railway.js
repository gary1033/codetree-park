// Only draw local references. In particular a peer's work stays invisible until fetch.
const Railway=(()=>{
  const colors=['#0a745e','#c04916','#6750af','#1664ac'];
  function train(p){
    return `<span class="locomotive" style="left:${p.x}px;top:${p.y-34}px" aria-hidden="true">
      <svg viewBox="0 0 38 24" shape-rendering="crispEdges">
        <path d="M3 20V3h14v8h9V5h7v6h3v9Z" fill="#dd492d" stroke="#20374d" stroke-width="2"/>
        <path d="M6 6h8v6H6Z" fill="#fff3a8"/><path d="M1 2h18v3H1ZM25 3h9v4h-9Z" fill="#20384c"/>
        <path d="M18 14h12v2H18ZM34 12h3v4h-3Z" fill="#ffcf54"/>
        <circle cx="10" cy="20" r="4" fill="#223649"/><circle cx="28" cy="20" r="4" fill="#223649"/>
        <path class="piston" d="M9 19h20v2H9Z" fill="#ffda86"/>
      </svg>
    </span>`
  }

  // A first-parent chain is one continuous track. Name the primary track before
  // walking any other tips, so git switch alone never rearranges the stations.
  function layout(s,previous,trip){
    const ids=GitLab.visible(s).reverse(),lanes=new Map();
    let count=0;
    // A fast-forward only moves a reference. Keep the rails under the train
    // when the same commits are still visible, even if both tips now coincide.
    if(previous?.stops.length===ids.length&&previous.stops.every((p,i)=>p.id===ids[i])){
      count=previous.count;
      for(const p of previous.stops)lanes.set(p.id,p.lane)
    }
    for(let tip of [...Object.values(s.branches),...ids.slice().reverse()]){
      if(!tip||lanes.has(tip))continue;
      while(tip&&!lanes.has(tip)){
        lanes.set(tip,count);
        tip=GitLab.node(s,tip).parents[0]
      }
      count++
    }
    return {count,stops:ids.map(id=>({...GitLab.node(s,id),lane:lanes.get(id),onRoute:trip?.ids.includes(id),
      active:id===GitLab.head(s),refs:GitLab.labels(s,id).sort((a,b)=>+b.startsWith('HEAD →')-a.startsWith('HEAD →'))}))}
  }
  function terrain(w,h){
    const land=`M0 45h${Math.round(w*.16)}v-7H${Math.round(w*.55)}v8H${Math.round(w*.78)}v-6H${w}
      V${h-46}h-27v10h-36v13H${Math.round(w*.72)}v9H${Math.round(w*.25)}v-8H65v-14H38v-10H0Z`;
    const trees=[[.06,55,.78],[.103,56,.5],[.51,58,.56],[.92,h-52,.72],[.96,h-50,.5]];
    if(h>200)trees.push([.08,171,.66],[.13,174,.9],[.26,h-30,.75],[.77,h-34,.64]);
    return `<g shape-rendering="crispEdges">
      <defs>
        <pattern id="ripples" width="109" height="58" patternUnits="userSpaceOnUse">
          <rect width="109" height="58" fill="#96e6f1"/>
          <path fill="#d8fbf1" d="M11 12h12v2H11ZM74 34h18v2H74ZM40 50h7v2h-7Z"/>
        </pattern>
        <pattern id="meadow" width="88" height="61" patternUnits="userSpaceOnUse">
          <rect width="88" height="61" fill="#c8e78e"/>
          <path fill="#80bd63" d="M22 28h3v2h4v-2h3v-2h3v4h-3v2H22ZM62 53h6v2h-6ZM8 2h5v2H8Z"/>
          <path fill="#ebf6a0" d="M48 12h4v3h-4ZM39 14h6v2h-6Z"/>
        </pattern>
        <g id="fir"><ellipse rx="12" ry="3" fill="#70b462"/><path fill="#694139" d="M-3 0v-9h6v9Z"/>
          <path fill="#175245" d="M-11 -6v-5h3v-5h3v-4h-3v-4h4v-6h3v-4h3v4h3v6h3v4h-2v4h3v5h3v5Z"/>
          <path fill="#46b568" d="M-8 -8v-4h3v-5h3v-6h-2v-3h3v-4h2v7h3v2h-4v7h3v4h2v2Z"/>
          <path fill="#acf06c" d="M-5 -10v-3h3v3ZM-2 -20v-4h3v4Z"/>
        </g>
      </defs>
      <rect width="100%" height="100%" fill="url(#ripples)"/>
      <path d="${land}" fill="#60a964" stroke="#fff0be" stroke-width="8" transform="translate(0 6)"/>
      <path d="${land}" fill="url(#meadow)"/>
      ${trees.map(([x,y,k])=>`<use href="#fir" transform="translate(${Math.round(x*w)} ${y}) scale(${k})"/>`).join('')}
    </g>`
  }
  function track(a,b){
    const d=b.x-a.x;
    const bend=a.y<b.y?[.7,.26]:[.9,.58];
    const path=a.y===b.y?`M${a.x} ${a.y}H${b.x}`:
      `M${a.x} ${a.y}C${a.x+d*bend[0]} ${a.y} ${a.x+d*bend[1]} ${b.y} ${b.x} ${b.y}`;
    const color=colors[Math.max(a.lane,b.lane)%colors.length];
    return `<g data-edge="${a.id}-${b.id}" fill="none">
      <path d="${path}" stroke="#654331" stroke-width="14"/>
      <path d="${path}" stroke="#e2a566" stroke-dasharray="3 7" stroke-width="13"/>
      <path d="${path}" stroke="#fff1c1" stroke-width="9"/>
      <path d="${path}" stroke="${color}" stroke-width="4"/></g>`
  }
  // Short station names keep the rails readable. The dialog always gives the
  // full original commit message, including a learner's own free-form text.
  const names=new Map([
    ['新增樂園簡介','建立簡介','簡介'],['標示北門入口','北門入口','北門'],['補上入園地點','入園地點','地點'],
    ['忽略執行紀錄','忽略紀錄','忽略'],['不小心加入紀錄','誤加紀錄','誤加'],['停止追蹤執行紀錄','取消追蹤','停追'],
    ['早上九點開園','九點開園','九點'],['標註入口','標註入口','入口'],['更新開園時間','更新時間','時間'],
    ['開園延後一小時','延後開園','延後'],['恢復九點開園','恢復九點','恢復'],['新增鐘樓路線','新增導覽','導覽'],
    ['更新時間','更新時間','時間'],['合併 tour 到 main','合併導覽','合併'],['標示北門','標示北門','北門'],
    ['標示休園日','公告休園','休園'],['合併入口與休園公告','合併公告','合併'],['整合公告','整合公告','整合'],
    ['建立共享園區資料','園區資料','園區'],['隊友更新開園時間','隊友更新','隊友'],['新增入口','新增入口','入口'],
    ['合併 origin/main 到 main','整合遠端','合併'],['九點關園','九點關園','關園'],['九點開園','九點開園','開園'],
    ['Revert "新增入口"','撤銷入口','撤銷'],['更新營業時間','營業時間','時間']
  ].map(([msg,full,mini])=>[msg,[full,mini]]));
  function station(p,step,width){
    const caption=Math.min(140,step-5,2*Math.min(p.x,width-p.x)-6),compact=caption<70;
    const name=names.get(p.message)?.[+compact]||p.message;
    const label=[`C${p.id}`,p.message,...p.refs,...p.parents.map(id=>'父提交 C'+id),'查看檔案快照'].join('，');
    return `<button type="button" class="rail-stop ${p.active?'here':''} ${p.lane&&!p.active&&!p.onRoute?'above':''}"
      data-node="${p.id}" style="left:${p.x}px;top:${p.y}px;--sign-width:${caption}px"
      aria-label="${esc(label)}" title="${esc(label)}" ${p.active?'aria-current="true"':''}>
      <b>C${p.id}</b><span>${esc(name)}</span></button>`
  }
  // Put labels nearest their stop, shifting them away from the edge or the next
  // label. Long or crowded names are always available in the key and snapshot.
  function signs(stops,width){
    let lines='',tags='',extra=false;
    const occupied=[];
    for(const p of stops.filter(p=>p.refs.length).sort((a,b)=>+b.active-+a.active)){
      let label=p.refs.join(' · ');
      const clear=p.active||p.onRoute;
      const y=p.y+(p.lane?clear?68:45:clear?-65:-46);
      const limit=Math.min(width-12,224);
      if(label.length*7.65+20>limit){label=p.refs[0];extra=true}
      const size=Math.min(limit,Math.ceil(label.length*7.65+20));
      const x=Math.min(width-size/2-5,Math.max(size/2+5,p.x));
      if(occupied.some(q=>Math.abs(y-q.y)<29&&Math.abs(x-q.x)<(size+q.size)/2+5)){
        extra=true;continue
      }
      occupied.push({x,y,size});
      const end=y+(p.lane?-11:11);
      lines+=`<path d="M${p.x} ${p.y}L${x} ${end}" fill="none" stroke="#3a4b43" stroke-width="2"/>`;
      tags+=`<span class="rail-ref ${p.active?'current':p.lane?'rail-branch':''}" style="left:${x}px;top:${y}px;width:${size}px"
        title="${esc(p.refs.join(' · '))}">${esc(label)}</span>`
    }
    return {lines,tags,extra}
  }
  function paint(host,s,diagram){
    const {count,stops}=diagram;
    const view=host.clientWidth,n=stops.length;
    if(!view||!n)return;
    const small=view<485,minStep=small?50:92;
    const w=Math.max(view,(n-1)*minStep+56);
    const pad=Math.min(small?38:62,(w-(n-1)*minStep)/2);
    const step=n===1?150:Math.min(174,(w-2*pad)/(n-1));
    const h=count===1?176:183+115*(count-1);
    const nodes=new Map();
    for(const [i,p] of stops.entries()){
      p.x=Math.round(w/2+(i-(n-1)/2)*step);
      p.y=89+p.lane*115;
      nodes.set(p.id,p)
    }
    const edges=stops.flatMap(p=>p.parents.map(id=>track(nodes.get(id),p)));
    const {lines,tags,extra}=signs(stops,w);
    const active=nodes.get(GitLab.head(s));
    const focused=host.querySelector(':focus')?.dataset.node;
    host.innerHTML=`<div class="rail-world" style="width:${w}px;height:${h}px">
      <svg width="${w}" height="${h}" aria-hidden="true">${terrain(w,h)}<g class="rail-lines">${edges.join('')}${lines}</g></svg>
      ${tags}${stops.map(p=>station(p,step,w)).join('')}${train(active)}</div>`;
    const target=nodes.get(+focused)||active;
    host.scrollLeft=Math.max(0,target.x-view/2);
    host.scrollTop=Math.max(0,target.y-host.clientHeight/2);
    if(focused)host.querySelector(`[data-node="${focused}"]`)?.focus({preventScroll:true});
    if(extra)$('#rail-help').open=true;
    diagram.step=step;
    return {host,nodes,active,step}
  }
  let observer,player,diagram;
  function stop(){
    observer?.disconnect();player?.stop();
    observer=player=diagram=null
  }
  const refs=s=>JSON.stringify([s.branch,s.branches,s.tracking,s.tags]);
  function mount(s,before,op){
    // A query or a file edit must not destroy an in-flight train or its replay.
    if(before&&refs(before)===refs(s))return;
    const previous=before&&diagram;
    stop();
    const trip=RailMotion.describe(before,s,op),help=$('#rail-help')?.open;
    $('#railway').innerHTML=`<div class="history-title"><h3>版本鐵道</h3>
      <small>${GitLab.head(s)?'舊 → 新　點車站看快照':'本機歷史'}</small></div>${view(s,trip)}`;
    const host=$('.rail-scroll');
    if(!host)return;
    diagram=layout(s,previous,trip);
    if(help)$('#rail-help').open=true;
    let width=0;
    function resize(){
      if(!host.clientWidth||host.clientWidth===width)return;
      const autoplay=!player||player.waiting;
      player?.stop();
      width=host.clientWidth;
      const board=paint(host,s,diagram);
      if(trip)player=RailMotion.attach(board,trip,autoplay,previous)
    }
    resize();observer=new ResizeObserver(resize);observer.observe(host)
  }
  function view(s,trip){
    if(!GitLab.head(s))return '<p class="blank">還沒有提交。完成第一次 commit，就會出現第一座車站。</p>';
    return `<div class="rail-scroll" role="region" tabindex="0" aria-label="版本鐵道，由左至右從舊到新。選一站看快照。"></div>
      ${trip?`<div class="rail-trip"><span role="status"><b>${trip.action}</b> ${esc(trip.label)}</span>
        <button class="link" id="rail-play" type="button">${ic('play',16)} 重播</button></div>`:''}
      <details class="explain" id="rail-help"><summary>怎麼看車站和分支？</summary>
      <p>一站是一筆提交，鐵軌連接它和父提交。小火車停在目前的版本 HEAD。分支名稱可以移動，兩個名稱也能指向同一站。點站只會查看快照。</p>
      <p>切換分岔的分支時，火車會經過共同祖先。若兩個分支在同一站，火車會原地冒煙。合併提交會亮起兩條進站線，快轉只沿既有路線前進。重播不會再次執行指令。</p>
      <div class="rail-key">${GitLab.visible(s).map(id=>{
        const refs=GitLab.labels(s,id);
        return refs.length?`<div><b>C${id}</b>　${esc(refs.join(' · '))}</div>`:''
      }).join('')}</div></details>`
  }
  return {mount,stop}
})();
