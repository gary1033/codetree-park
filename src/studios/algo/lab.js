// Count comparisons and moves explicitly. Small bounded inputs keep the trace readable.
const Engine=(()=>{
  const {numbers,require:must}=Sim;
  function bars(values,hot,label='橫軸為索引，深紅柱為本步處理的位置。') {
    return {kind:'bars',values,hot:hot.filter(i=>i>=0),label};
  }
  function array({values,index,add},step) {
    const a=numbers(values,{limit:10,max:30}),size=a.length;
    must(index<=size,'插入位置須介於 0 和目前長度之間。');
    const cells=[...a,'—'];
    step('先預留一格','最右一格尚未使用。從尾端開始搬才不會蓋掉下一筆。',[['陣列',cells,size]],bars(a,[]));
    for(let i=size;i>index;i--) {
      cells[i]=cells[i-1];cells[i-1]='—';
      step(`索引 ${i-1} 移到 ${i}`,`空位現在在索引 ${i-1}。`,[['陣列',cells,i]],bars(cells.map(v=>v==='—'?0:v),[i]));
    }
    cells[index]=add;
    step('放入 '+add,`共搬移 ${size-index} 筆舊資料，最後再寫一筆新資料。`,[['陣列',cells,index]],bars(cells,[index]));
    return {'搬移':size-index,'寫入':size-index+1,'新長度':cells.length,'排列':cells.join(' ')};
  }
  function prefix({values,l,r},step) {
    const a=numbers(values,{min:-20,max:30,limit:12}),p=[0];
    must(l<=r&&r<=a.length,'請讓左界不大於右界，右界最多為資料長度。');
    for(const [i,x] of a.entries()) {
      p.push(p[i]+x);
      step('累積到索引 '+i,`P[${i+1}] = ${p[i]} + (${x}) = ${p.at(-1)}。`,[['值',a,i],['前綴和',p,i+1]],bars(a,[i]));
    }
    const hot=a.map((_,i)=>i).slice(l,r);
    step(`區間 [${l}, ${r})`,`P[${r}] − P[${l}] = ${p[r]} − (${p[l]}) = ${p[r]-p[l]}。`,
      [['值',a,hot],['前綴和',p,[l,r]]],bars(a,hot));
    return {'區間和':p[r]-p[l],'區間長度':r-l,'左側前綴':p[l],'右側前綴':p[r]};
  }
  function linear({ops,kind},step) {
    const tokens=ops.toUpperCase().split(/[\s,，]+/),queue=kind==='佇列',live=[],out=[];
    must(tokens.length<=16&&tokens.every(x=>/^[A-F-]$/.test(x)),'用空格分開，每格填 A 至 F 或 -，最多十六步。');
    let errors=0,peak=0;
    tokens.forEach((v,i)=>{
      let note;
      if(v!=='-') {live.push(v);note=`在尾端加入 ${v}。`;}
      else if(!live.length) {errors++;note='結構為空，本次不取任何項目。';}
      else {out.push(queue?live.shift():live.pop());note=`從${queue?'前端':'尾端'}取出 ${out.at(-1)}。`;}
      peak=Math.max(peak,live.length);
      step('操作 '+(i+1)+' · '+v,note,[['指令',tokens,i],[queue?'前→後':'底→頂',live,queue?0:live.length-1],['已取出',out]]);
    });
    return {'取出':out.join('')||'無','留下':live.join('')||'無','空取':errors,'尖峰長度':peak,
      '加入次序':tokens.filter(t=>t!=='-').join('')||'無'};
  }
  function brackets({expr},step) {
    const tokens=Sim.word(expr,'()[]{}',20),stack=[];
    let peak=0,first=0;
    const expected={'(':')','[':']','{':'}'};
    for(const [i,ch] of tokens.entries()) {
      const end=expected[stack.at(-1)];
      let note;
      if(expected[ch]) {stack.push(ch);note='左括號入堆疊，接下來先完成內層。';}
      else if(end===ch){stack.pop();note='頂端正好配對，移除最內層。';}
      else {first=i+1;note=end?'頂端期待 '+end+'，這裡卻是 '+ch+'。':'目前沒有左括號可以配對。';}
      peak=Math.max(peak,stack.length);
      step('第 '+(i+1)+' 個字元 · '+ch,note,[['輸入',tokens,i],['堆疊',stack,stack.length-1]]);
      if(first)break;
    }
    if(!first&&stack.length){first=tokens.length+1;step('輸入結束','還有左括號沒有配對。',[['剩餘',stack]]);}
    return {'配對成功':first?'否':'是','最大深度':peak,'首錯位置':first||'無','字元數':tokens.length,
      '括號種類':new Set(tokens.filter(c=>expected[c])).size};
  }
  function search({values,goal,method},step) {
    const a=numbers(values,{limit:16,max:50}),linear=method==='循序',seen=[];
    must(linear||a.every((v,i)=>!i||a[i-1]<=v),'二分搜尋的輸入必須已由小到大排列。');
    let left=0,right=a.length-1,answer=-1;
    while(left<=right) {
      const mid=linear?left:Math.floor((left+right)/2),v=a[mid],interval=`[${left}, ${right}]`;
      seen.push(mid);
      if(v===goal)answer=mid;
      else if(linear||v<goal)left=mid+1;
      else right=mid-1;
      step(interval+' · 比索引 '+mid,`${v} ${v===goal?'=':v<goal?'<':'>'} ${goal}。`+(answer>=0?'命中，停止。':
        left<=right?`下一輪搜尋 [${left}, ${right}]。`:'剩餘範圍為空。'),[['資料',a,mid],['查過索引',seen]],bars(a,[mid]));
      if(answer>=0)break;
    }
    return {'找到索引':answer,'比較':seen.length,'經過索引':seen.join(' ')};
  }
  function sort({values,method},step) {
    const a=numbers(values,{limit:10,max:30,least:2}).map((v,i)=>({v,k:String.fromCharCode(65+i)}));
    const valuesNow=()=>a.map(e=>e.v),label=()=>a.map(e=>e.v+e.k);
    let count=0,moves=0;
    function observe(title,note,hot) {
      step(title,note,[['記號',label(),hot],['累計',['比較 '+count,'交換 '+moves]]],bars(valuesNow(),hot));
    }
    for(let i=0;i<a.length-1;i++) {
      if(method==='選擇排序') {
        let small=i;
        for(let j=i+1;j<a.length;j++){
          count++;
          if(a[j].v<a[small].v)small=j;
          observe('找右側最小值',`目前最小的是 ${label()[small]}。`,[small,j]);
        }
        if(i!==small){[a[i],a[small]]=[a[small],a[i]];moves++;}
        observe('固定索引 '+i,i===small?'原位置已最小。':'把選出的項目交換到未排序區最前端。',[i,small]);
      } else {
        for(let j=i+1;j>0;j--) {
          count++;
          if(a[j-1].v<=a[j].v){
            observe('停在正確位置','左邊的值已小於或等於目前項目，保留次序。',[j-1,j]);
            break;
          }
          [a[j-1],a[j]]=[a[j],a[j-1]];moves++;
          observe('往左交換一格','左邊比較大，交換相鄰的一對。',[j-1,j]);
        }
      }
    }
    const stable=a.every((e,i)=>!i||e.v!==a[i-1].v||e.k>a[i-1].k);
    return {'比較':count,'交換':moves,'結果':label().join(' '),'本次同值保序':stable?'是':'否','數值排序':valuesNow().join(' ')};
  }
  function buckets({keys,slots,find},step) {
    const a=numbers(keys,{max:99,limit:12}),table=Array.from({length:slots},()=>[]);
    must(new Set(a).size===a.length,'本題只放不同的整數鍵。');
    let collisions=0;
    const rows=(j,idx)=>table.map((row,i)=>['桶 '+i,row,i===j?idx:-1]);
    for(const v of a){
      const j=v%slots,list=table[j];
      if(list.length)collisions++;
      list.push(v);
      step('放入鍵 '+v,`${v} 除以 ${slots} 餘 ${j}。${list.length>1?'桶內已有其他鍵，接到末端。':'第一次使用此桶。'}`,rows(j,list.length-1));
    }
    const index=find%slots,b=table[index],at=b.indexOf(find),checks=at<0?b.length:at+1;
    if(!checks)step('查詢鍵 '+find,'指定桶是空的，沒有鍵要比較。',rows(index,-1));
    for(let i=0;i<checks;i++) step('查詢桶 '+index,`比較第 ${i+1} 個鍵 ${b[i]}，${at===i?'找到目標。':i===checks-1?'已到鏈尾，沒有符合。':'繼續查看下一個。'}`,rows(index,i));
    return {'插入碰撞':collisions,'最長鏈':Math.max(...table.map(a=>a.length)),'目標桶':index,'查詢比較':checks,
      '找到':at<0?'否':'是','桶數':slots};
  }
  // In-order horizontal positions also keep a skewed tree legible.
  function treePicture(a,links,root,hot,label){
    const nodes=[],edges=[];
    let rank=0,depth=0;
    function layout(i,d) {
      if(i==null||i>=a.length)return;
      depth=Math.max(depth,d);
      const [left,right]=links[i];
      layout(left,d+1);
      nodes[i]=[34+(rank++ + .5)*412/a.length,26+50*d,a[i],hot.includes(i)?2:0];
      layout(right,d+1);
      for(const child of [left,right]) if(child!=null&&child<a.length)edges.push([i,child,null,hot.includes(child)&&hot.includes(i)]);
    }
    if(a.length)layout(root,0);
    return {kind:'network',nodes,edges,height:depth*50+52,label};
  }
  function bst({keys,find},step) {
    const input=numbers(keys,{limit:9,max:99}),a=[],links=[],seen=[];
    must(new Set(input).size===input.length,'二元搜尋樹這組實驗不接受重複鍵。');
    let height=0;
    const plot=hot=>treePicture(a,links,0,hot,'左子樹較小，右子樹較大。深紅圓點代表本次操作。');
    for(const v of input){
      const i=a.length;
      let p=0,d=1,trail=[];
      while(a.length){
        trail.push(a[p]);d++;
        const side=+(v>a[p]),next=links[p][side];
        if(next==null) {links[p][side]=i;break;}
        p=next;
      }
      a.push(v);links.push([null,null]);height=Math.max(height,d);
      step('插入 '+v,trail.length?`比較 ${trail.join(' → ')}，放到第 ${d} 層。`:'第一個鍵成為根節點。',
        [['輸入',input,i]],plot([i]));
    }
    let k=0;
    while(k!=null){
      const v=a[k];seen.push(v);
      const next=links[k][+(find>v)];
      step('查找 '+find,find===v?'相等，停在這裡。':`${find<v?'往左':'往右'}，${next==null?'沒有子節點。':'繼續比較。'}`,
        [['走過',seen]],plot([k]));
      if(v===find)break;
      k=next;
    }
    return {'依序鍵值':[...a].sort((x,y)=>x-y).join(' '),'根':a[0],'層數':height,'查詢比較':seen.length,'路徑':seen.join(' '),'找到':k==null?'否':'是','鍵數':a.length};
  }
  function heap({keys,pops,type},step) {
    const input=numbers(keys,{limit:9,max:99}),a=[],out=[],small=type==='最小堆積';
    must(pops<=input.length,'取出次數不可大於放入的筆數。');
    let swaps=0;
    const priority=(i,j)=>small?a[i]<a[j]:a[i]>a[j];
    function snap(note,hot) {
      const links=a.map((_,i)=>[2*i+1,2*i+2]);
      step(note,`${type} · ${a.length?'目前根為 '+a[0]:'目前為空'}。${note.startsWith('取出')?'若有剩餘，末項補根後再向下調整。':note.startsWith('放入')?'新項目先放在末端，再往上檢查父節點。':'交換之後繼續檢查父子位置。'}`,
        [['層序陣列',a,hot],['取出順序',out]],a.length?treePicture(a,links,0,hot,'深紅代表目前操作的節點，陣列依層排列。'):null);
    }
    function swap(i,j,note) {
      [a[i],a[j]]=[a[j],a[i]];swaps++;
      snap(note+' · 索引 '+i+' 和 '+j,[i,j]);
    }
    for(const v of input) {
      let i=a.push(v)-1;
      snap('放入 '+v,[i]);
      while(i>0) {
        const p=Math.floor((i-1)/2);
        if(!priority(i,p))break;
        swap(i,p,'向上交換');i=p;
      }
    }
    const build=swaps,top=a[0];
    for(let k=0;k<pops;k++) {
      out.push(a[0]);
      const tail=a.pop();
      if(a.length)a[0]=tail;
      snap('取出 '+out.at(-1),[0]);
      let i=0;
      while(i*2+1<a.length) {
        let c=i*2+1;
        if(c+1<a.length&&priority(c+1,c))c++;
        if(!priority(c,i))break;
        swap(c,i,'向下交換');i=c;
      }
    }
    return {'建好時的根':top,'上移交換':build,'下移交換':swaps-build,'取出順序':out.join(' ')||'無',
      '剩餘根':a[0]??'無','根的左子':a[1]??'無','根的右子':a[2]??'無',
      '依序鍵值':[...input].sort((x,y)=>x-y).join(' '),'剩餘陣列':a.join(' ')||'空','筆數':input.length};
  }
  function graph({roads,fromNode:from,to,method},step) {
    const names='ABCDEF',s=names.indexOf(from),t=names.indexOf(to);
    const adj=Array.from(names,()=>[]),edges=[];
    const tokens=roads.trim().toUpperCase().split(/[\s,，]+/);
    must(tokens.length<=12,'最多十二條路。');
    for(const token of tokens) {
      must(/^[A-F][A-F][1-9]$/.test(token),'每條路填兩個 A 到 F 的站名與一位正整數，例如 AB2。');
      const u=names.indexOf(token[0]),v=names.indexOf(token[1]),w=Number(token[2]);
      must(u!==v&&!adj[u].some(([k])=>k===v),'請移除重複道路、反向重複或連向自己的道路。');
      adj[u].push([v,w]);adj[v].push([u,w]);edges.push([u,v,w]);
    }
    for(const next of adj)next.sort((a,b)=>a[0]-b[0]);
    const order=[],parent=Array(6).fill(null),distance=Array(6).fill(Infinity);
    const built=k=>{const route=[];for(;k!==null;k=parent[k])route.unshift(k);return route;};
    const text=seq=>seq.map(i=>names[i]).join(''),weighted=method==='Dijkstra';
    const positions=[[35,106],[170,32],[170,180],[310,32],[310,180],[445,106]];
    function picture(i,hot=[]) {
      return {kind:'network',height:214,label:'線上數字是成本。深紅為當前位置，綠色為已拜訪的站。',nodes:positions.map(([x,y],j)=>
        [x,y,names[j],j===i?2:order.includes(j)?1:0]),edges:edges.map(([u,v,w])=>[u,v,w,hot.some((k,j)=>j>0&&
          ((k===u&&hot[j-1]===v)||(k===v&&hot[j-1]===u)))])};
    }
    distance[s]=0;
    if(weighted) {
      while(true) {
        const choices=Array.from(names,(_,i)=>i).filter(i=>!order.includes(i)&&isFinite(distance[i]));
        choices.sort((i,j)=>distance[i]-distance[j]||i-j);
        if(!choices.length)break;
        const i=choices[0];order.push(i);
        const row=()=>[['暫定成本',distance.map((d,j)=>names[j]+' '+(isFinite(d)?d:'∞')),i],['確定順序',order.map(k=>names[k])]];
        step('確定 '+names[i],`未確定的站中，它的暫定成本 ${distance[i]} 最小。`,row(),picture(i,built(i)));
        for(const [j,w] of adj[i]) {
          if(order.includes(j))continue;
          const candidate=distance[i]+w,old=distance[j],better=candidate<old;
          if(better){parent[j]=i;distance[j]=candidate;}
          step('比較 '+names[i]+' → '+names[j],`${distance[i]} + ${w} = ${candidate}，${better?'小於原本的 '+(isFinite(old)?old:'∞')+'，更新前一站。':'沒有更小，保留原路。'}`,
            row(),picture(j,[i,j]));
        }
      }
    } else if(method==='BFS 廣度') {
      const queue=[s];
      while(queue.length) {
        const i=queue.shift();order.push(i);
        const added=[];
        for(const [j] of adj[i])if(!isFinite(distance[j])){
          queue.push(j);added.push(j);distance[j]=distance[i]+1;parent[j]=i;
        }
        step('取出 '+names[i],added.length?'依序把 '+text(added)+' 放入佇列，入隊時標記。':'相鄰站都已發現，沒有新增。',
          [['佇列',queue.map(k=>names[k])],['取出順序',order.map(k=>names[k])]],picture(i,built(i)));
      }
    } else {
      function visit(i){
        order.push(i);
        step('進入 '+names[i],'先走字母最早的未訪鄰居。若走到底就回上一層。',
          [['呼叫堆疊',built(i).map(k=>names[k])],['走訪',order.map(k=>names[k])]],picture(i,built(i)));
        for(const [j] of adj[i])if(!order.includes(j)){
          parent[j]=i;distance[j]=distance[i]+1;visit(j);
          step('退回 '+names[i],'從 '+names[j]+' 返回，繼續找沒去過的鄰居。',[['呼叫堆疊',built(i).map(k=>names[k])]],picture(i,built(i)));
        }
      }
      visit(s);
    }
    const route=isFinite(distance[t])?built(t):[];
    const cost=route.slice(1).reduce((sum,k,i)=>sum+adj[route[i]].find(([j])=>j===k)[1],0);
    step('回推路線',route.length?'沿著記錄的前一站回推，再反轉得到 '+text(route)+'。':'從起點無法抵達目標。',
      [['路線',route.map(k=>names[k])]],picture(t,route));
    return {'走訪':text(order),'抵達站數':order.length,'路線':text(route)||'無','邊數':route.length?route.length-1:'無',
      '路線成本':route.length?cost:'無','道路數':edges.length,'直達成本':adj[s].find(([v])=>v===t)?.[1]??'無','終點前一站':names[parent[t]]||'無'};
  }
  function coins({money,denoms,method},step) {
    const coins=numbers(denoms,{min:1,max:20,limit:6}).sort((a,b)=>b-a);
    must(new Set(coins).size===coins.length,'面額請勿重複。');
    let left=money;
    const path=[];
    if(method==='貪心') {
      while(left>0) {
        const v=coins.find(x=>x<=left);
        if(v===undefined){step('無法繼續','沒有不超過餘額的面額。',[['餘額',[left]]]);break;}
        left-=v;path.push(v);
        step('取 '+v,'取不超過餘額的最大面額，還差 '+left+'。',[['已取',path,path.length-1]]);
      }
    } else {
      const best=[0],last=[];
      for(let i=1;i<=money;i++){
        best[i]=Infinity;
        const candidates=[];
        for(const v of coins) if(v<=i&&Number.isFinite(best[i-v])) {
          candidates.push(`${v} → ${best[i-v]+1} 枚`);
          if(best[i-v]+1<best[i]){best[i]=best[i-v]+1;last[i]=v;}
        }
        step('湊到 '+i,Number.isFinite(best[i])?`試每個末枚，選 ${last[i]}，接在金額 ${i-last[i]} 的最少枚數之後。`:'沒有可行的前一個金額。',
          [['末枚候選',candidates],['金額',best.map((_,i)=>i),i],['最少枚數',best.map(x=>isFinite(x)?x:'∞'),i]]);
      }
      if(isFinite(best[money]))while(left>0) {path.push(last[left]);left-=last[left];}
    }
    if(!money)step('零元','不需要硬幣就能湊足零元。',[['枚數',[0]]]);
    return {'湊足':left?'否':'是','枚數':left?'無解':path.length,'取用':path.join(' ')||'無','目標金額':money};
  }
  function sack({weights,scores,limit},step) {
    const w=numbers(weights,{min:1,max:12,limit:7}),p=numbers(scores,{min:1,max:50,limit:7});
    must(w.length===p.length,'每個項目都要有對應的重量和分數。');
    let last=Array.from({length:limit+1},()=>({score:0,list:''}));
    for(let i=0;i<w.length;i++) {
      const current=[],name='ABCDEFG'[i];
      for(let j=0;j<=limit;j++) {
        const skip=last[j],use=j>=w[i]?last[j-w[i]]:null,take=use&&use.score+p[i]>skip.score;
        current.push(take?{score:use.score+p[i],list:use.list+name}:skip);
        step(`第 ${i+1} 列 · 容量 ${j}`,
          `不拿 ${name} 是 ${skip.score} 分。`+(use?`拿它可得 ${use.score} + ${p[i]} 分，${take?'選取。':'沒有更高，保留原解。'}`:'它太重，沿用上一列。'),
          [['容量',last.map((_,k)=>k),j],['前列',last.map(v=>v.score),use?[j,j-w[i]]:j],['本列',current.map(v=>v.score),j],['已選',[current[j].list||'無']]]);
      }
      last=current;
    }
    const win=last[limit];
    return {'最高分':win.score,'選擇':win.list||'無','總重量':w.reduce((s,v,i)=>s+(win.list.includes('ABCDEFG'[i])?v:0),0),'容量':limit};
  }
  return {array,prefix,linear,brackets,search,sort,buckets,bst,heap,graph,coins,sack};
})();
