// Stack and object views. One shared destination per visible object identity.
const StepMemory=(()=>{
  const {label,summary,identifier:ident,shorten}=StepModel;
  const safe=x=>esc(String(x??''));
  function names(group,state){
    const cells=group.names.filter(n=>!state.focus||state.focus===n.fid);
    return cells.map(n=>'<button class="mem-var'+(n.change?' mem-warm':'')+'" data-pin="'+safe(n.key)+'" aria-pressed="'+!!(state.pin?.key===n.key&&state.pin.lane===state.lane)+'" title="追蹤 '+safe(n.who)+' 的每次變化">'+
      '<small>'+safe(n.owner)+(n.serial>1?' · 內層':'')+'</small><b>'+(n.flag==='&'?'&amp; ':n.flag==='static'?'static ':'')+safe(n.who)+'</b>'+
      (n.change==='bind'?'<span class="mem-previous" title="先前連到 '+safe(ident(n.was.id)+' · '+summary(n.was.obj))+'">原為 '+safe(ident(n.was.id))+'</span>':'')+'</button>').join('')
  }
  function edge(pathIndex,total){
    // Symmetric bezier routes show aliasing without measuring the page on every frame.
    const y=(pathIndex+.5)/total*100;
    return '<path vector-effect="non-scaling-stroke" d="M0 '+y+' C43 '+y+',49 50,95 50"/>'
  }
  function arrow(count){
    return '<svg class="mem-wire" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+
      Array.from({length:count},(_,i)=>edge(i,count)).join('')+'</svg>'
  }
  function contents(v,state,id,seen,depth=0){
    const obj=v.get(id);if(!obj)return '';
    const [type,value,parts,size]=obj;
    const old=v.prior(id),was=old&&old[1]!==value,dirty=v.point.touched.has(id);
    const resourceName=key=>!bluePark||/^欄位 × /.test(value)?key:key==='data'?'資料起點':key==='get'?'管理目標':key;
    const shown=StepModel.display(value);
    const display=shorten(type.replace(/, default_delete<.*> >$/,'>'),56);
    const cells=parts.map(([key,text,to],i)=>{
      const before=old?.[2].find(e=>e[0]===key&&(key!=='•'||e[2]===to)),diff=before?.[1]!==text||before?.[2]!==to;
      const related=to>0?v.get(to):null,nested=(related?.[2]?.length||0)>0;
      const action=nested&&depth<3&&!seen.has(to);
      const tag=action?'button':'div';
      const opened=action&&(state.open.has(to)||v.nested.has(id)&&(v.point.touched.has(to)||v.nested.has(to))&&!state.closed.has(to));
      const content='<small>'+safe(resourceName(key))+'</small>'+
        (text?'<b>'+(before&&diff&&before[1]&&before[1]!==text?'<del>'+safe(shorten(before[1],18))+'</del> → ':'')+safe(shorten(text,52))+'</b>':'')+
        (to?'<i>'+safe(ident(to))+(action?(opened?' ▴':' ▾'):'')+'</i>':'');
      return '<'+tag+' class="mem-cell'+(diff&&dirty||to>0&&v.point.touched.has(to)?' cell-hit':'')+
        (to<0?' resource':'')+'"'+(action?' data-cell="'+to+'" aria-expanded="'+!!opened+'"':'')+
        ' title="'+safe((before&&diff?'原先 '+before[1]+' → ':'')+text+(action?' · 展開內層':'')+(to<0?' · 同一個編號代表相同的目標位置':''))+'">'+content+'</'+tag+'>'
    });
    const children=[];
    if(depth<3)for(const [,text,to] of parts){
      if(to<=0||seen.has(to)||!v.get(to)?.[2].length)continue;
      if(!state.open.has(to)&&(!v.nested.has(id)||(!v.point.touched.has(to)&&!v.nested.has(to))||state.closed.has(to)))continue;
      seen.add(to);
      children.push(contents(v,state,to,seen,depth+1))
    }
    return '<div class="mem-place'+(depth?' mem-inner':'')+'" data-object="'+id+'">'+
      '<div class="mem-meta"><span class="mem-code">'+safe(ident(id))+'</span><span title="'+safe(type)+'">'+safe(display)+'</span>'+
      (size?'<span class="mem-size" title="這次編譯得到的 sizeof，只計物件本身">'+size+' B</span>':'')+'</div>'+
      '<div class="mem-current">'+(was?'<del>'+safe(shorten(StepModel.display(old[1]),42))+'</del><span aria-hidden="true"> → </span>':'')+
      '<b>'+safe(shown)+'</b></div>'+(cells.length?'<div class="mem-cells">'+cells.join('')+'</div>':'')+children.join('')+'</div>'
  }
  function draw(box,v,state){
    const oldTop=box.scrollTop,p=v.point;
    const output=[];
    for(const g of v.groups.values()){
      const count=g.names.filter(n=>!state.focus||n.fid===state.focus).length;
      if(!count)continue;
      const active=g.names.some(n=>n.change);
      const equal=count>1;
      const groupNames=names(g,state);
      const title=equal?'<span class="mem-group">共用 '+ident(g.id)+'</span>':'';
      output.push('<div class="mem-grouping'+(active?' altered':'')+(equal?' shared':'')+(state.motion&&active?' spark':'')+'">'+
        '<div class="mem-labels">'+groupNames+'</div><div class="mem-edges">'+arrow(count)+'</div>'+
        '<div class="mem-object">'+title+contents(v,state,g.id,new Set([g.id]))+'</div></div>')
    }
    if(v.removed.length){
      output.push('<div class="mem-gone"><span>離開視野</span>'+v.removed.slice(0,20).map(n=>
        '<button data-pin="'+safe(n.key)+'" title="看先前的狀態"><del>'+safe(n.who)+'</del> '+ident(n.id)+'</button>').join('')+'</div>')
    }
    if(!output.length){
      output.push('<div class="mem-blank"><span class="mem-placeholder" aria-hidden="true">x <i>→</i> <b>?</b></span><strong>'+
        (p.i===0?'準備建立第一個變數':!v.active?'已退出這一層呼叫':'這一層還沒有可顯示的資料')+'</strong><p>'+
        (!v.active&&p.i?'按「上一步」回到離開前的狀態。':'按「下一步」，對照左側程式和這裡的變化。')+'</p></div>')
    }
    box.innerHTML=output.join('');
    box.scrollTop=oldTop;
    const special=box.querySelector('.altered .mem-inner .mem-inner')||box.querySelector('.altered .mem-inner');
    const target=special||box.querySelector('.altered')||box.querySelector('.mem-gone');
    if(target){
      const outer=box.getBoundingClientRect(),inner=target.getBoundingClientRect();
      if(inner.top<outer.top||inner.bottom>outer.bottom)box.scrollTop+=inner.top-outer.top-Math.max(8,(outer.height-inner.height)/2)
    }
  }
  function trail(root,model,pin,step){
    if(!pin){root.hidden=true;root.replaceChildren();return}
    const changes=model.history(pin.lane,pin.key),name=pin.key.split(' ').slice(2).join(' ');
    const index=changes.findLastIndex(r=>r[0]<=step),start=Math.max(0,index-3);
    root.hidden=false;
    root.innerHTML='<div><b>'+(model.threads>1?'T'+pin.lane+' · ':'')+safe(name)+' 的變化</b><small>共 '+changes.length+' 次 · 點一格回到當時</small>'+
      '<button data-act="unpin" aria-label="關閉追蹤">'+ic('close',16)+'</button></div><div class="mem-track-row">'+
      (start?'<button data-seek="'+changes[0][0]+'">到最初</button>':'')+
      changes.slice(start,start+10).map(([i,line,id,obj,sub])=>'<button data-seek="'+i+'"'+(changes[index]?.[0]===i?' aria-current="step"':'')+'><small>第 '+(i+1)+' 步 · L'+line+'</small>'+
        '<b>'+(id?ident(id)+(sub?' → '+ident(sub[0]):'')+'　'+safe(shorten(summary(sub?.[1]||obj),36)):'離開視野')+'</b></button>').join('')+
      (start+10<changes.length?'<button data-seek="'+changes.at(-1)[0]+'">到最後</button>':'')+'</div>';
    const row=root.querySelector('.mem-track-row'),selected=row.querySelector('[aria-current]');
    if(selected)row.scrollLeft+=selected.getBoundingClientRect().left-row.getBoundingClientRect().left-(row.clientWidth-selected.offsetWidth)/2
  }
  // A fixed reference is independent of the previous chronological event.
  // Compare the two endpoints only, never merge identity numbers across workers.
  function compare(first,last,focus=0){
    const a=first.point,b=last.point;
    const left='第 '+(a.i+1)+' 步 · L'+a.line,right='第 '+(b.i+1)+' 步 · L'+b.line;
    if(a.thread!==b.thread)return {left,right,rows:[],note:'兩步分屬執行緒 '+a.thread+' 與 '+b.thread+'。各自的編號只在同一條執行緒內有效，請把基準移到同一條執行緒。'};
    function difference(id,depth=0,seen=new Set()){
      if(seen.size>=100||depth>4||seen.has(id))return;
      const from=first.get(id),to=last.get(id);
      if(!from||!to)return;
      seen.add(id);
      if(from!==to&&JSON.stringify(from)!==JSON.stringify(to))return {id,from,to};
      for(const [,text,child] of from[2]){
        if(child<=0)continue;
        const result=difference(child,depth+1,seen);
        if(result)return result
      }
    }
    const rows=[];
    const display=(view,n,sub)=>{
      if(!n)return '未顯示';
      const detail=sub&&sub!==n.id;
      const obj=detail?view.get(sub):n.obj;
      return ident(n.id)+(detail?' → '+ident(sub):'')+'　'+summary(obj)
    };
    for(const key of new Set([...last.now.keys(),...first.now.keys()])){
      const x=first.now.get(key),y=last.now.get(key),n=y||x;
      if(focus&&n.fid!==focus)continue;
      const diff=x&&y&&x.id===y.id?difference(x.id):null;
      const sub=diff?.id;
      const status=!x?'出現':!y?'離開':x.id!==y.id?'編號不同':
        diff?(sub===n.id?'內容改變':'內層改變'):'相同';
      let before=display(first,x,sub),after=display(last,y,sub);
      if(diff&&before===after){
        const changedKey=[...diff.to[2],...diff.from[2]].find(([k])=>
          JSON.stringify(diff.from[2].find(r=>r[0]===k))!==JSON.stringify(diff.to[2].find(r=>r[0]===k)))?.[0];
        const part=obj=>{
          const cell=obj[2].find(r=>r[0]===changedKey);
          return changedKey==null?shorten(obj[1],65):shorten(changedKey,24)+' → '+
            (cell?(cell[2]?ident(cell[2])+' ':'')+shorten(cell[1],35):'未顯示')
        };
        before=ident(sub)+'　'+part(diff.from);
        after=ident(sub)+'　'+part(diff.to)
      }
      rows.push({who:(n.flag==='&'?'& ':'')+n.who,frame:n.owner+' #'+n.fid,before,after,status})
    }
    if(!focus&&first.output!==last.output){
      const tail=s=>s.length>48?'…'+s.slice(-47):s;
      rows.push({who:'stdout',frame:'標準輸出',status:'輸出不同',
        before:tail(first.output.replace(/\n/g,'↵'))||'尚未輸出',after:tail(last.output.replace(/\n/g,'↵'))||'尚未輸出'})
    }
    const changes=rows.filter(r=>r.status!=='相同').length;
    rows.sort((x,y)=>Number(x.status==='相同')-Number(y.status==='相同'));
    const note=a.i===b.i?'兩邊是同一步。按「下一步」或拖時間軸，右欄會跟著變。':
      !rows.length?'這兩步都沒有可比較的名稱。':changes?'兩步共 '+changes+' 列不同，優先列出變化。':'兩步顯示的內容相同。中間過程仍可能有變化。';
    return {left,right,rows,note}
  }
  function table(root,report,reset){
    const {left,right,rows,note}=report;
    const top=reset?0:root.scrollTop;
    root.innerHTML=(rows.length?'<table><thead><tr><th scope="col">名稱</th><th scope="col">'+safe(left)+'</th><th scope="col">'+safe(right)+'</th></tr></thead><tbody>'+
      rows.map(r=>'<tr'+(r.status==='相同'?'':' class="mem-diff"')+'><th scope="row"><small>'+safe(r.frame)+'</small><b>'+safe(r.who)+'</b><span>'+r.status+'</span></th><td>'+safe(r.before)+'</td><td>'+safe(r.after)+'</td></tr>').join('')+
      '</tbody></table>':'')+'<p>'+safe(note)+'</p>';
    root.scrollTop=top
  }
  return {draw,trail,compare,table}
})();
