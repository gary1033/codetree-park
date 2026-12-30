// Discrete single-core, memory and persistence models. Every record is a post-step snapshot.
const Engine = (() => {
  const {require:must,numbers,word}=Sim;
  function overlap({pre,io,post,b,policy},step) {
    const log=[],states=[],background=policy==='切換給 B';
    let t=0,left=b;
    while (t<pre+io+post || left) {
      const waiting=t>=pre&&t<pre+io, finished=t>=pre+io+post;
      const cpu=finished || (waiting&&background&&left)?'B':waiting?'閒':'A';
      if (cpu==='B') left--;
      const status=finished?'結束':waiting?'阻塞':'執行';
      states.push(status);
      log.push(cpu);
      step(`時刻 ${t} 到 ${t+1} · ${cpu==='閒'?'CPU 閒置':cpu+' 執行'}`,
        waiting?`A 在等 I/O，於時刻 ${pre+io} 回來。${cpu==='B'?'這格可交給 B。':left?'依設定讓 CPU 等待。':'B 已沒有工作。'}`:
          finished?'A 已經結束，讓 B 用完剩餘時間。':t===pre+io?'A 取得資料，現在優先用 CPU。':'A 執行一格指令。',
        [['CPU 時間線',log,t],['A 的狀態',states,t],['B 剩餘',[left]]]);
      t++;
    }
    return {'總時間':t,'A 結束':pre+io+post,'B 首次執行':log.indexOf('B'),'閒置格數':log.filter(x=>x==='閒').length,
      '忙碌比例 %':100*(pre+post+b)/t};
  }
  function schedule({jobs,arrival,method,slice},step) {
    const parse=(s,min)=>numbers(s,{min,max:10,least:3,limit:3});
    const work=parse(jobs,1),at=parse(arrival,0),rem=[...work],first=[],end=[],ready=[],line=[];
    let current=null,used=0,t=0,sw=0;
    const name=i=>'ABC'[i], order=(a,b)=>rem[a]-rem[b]||at[a]-at[b]||a-b;
    while (rem.some(v=>v)) {
      for(let i=0;i<3;i++) if(at[i]===t) ready.push(i);
      const rotate=current!==null && method==='RR 輪轉' && used===slice;
      if(current!==null && (rotate||method==='SRTF 最短剩餘')) {
        ready.push(current);
        current=null;
      }
      if(current===null) {
        if(method.startsWith('S')) ready.sort(order);
        current=ready.shift()??null;
        used=0;
      }
      const who=current===null?'閒':name(current);
      if(current!==null) {
        first[current]??=t;
        rem[current]--;
        used++;
        if(line.length && line.at(-1)!=='閒' && line.at(-1)!==who) sw++;
        if(!rem[current]) {end[current]=t+1; current=null;}
      }
      line.push(who);
      step(`時刻 ${t} 到 ${t+1} · ${who==='閒'?'等待工作':who+' 使用 CPU'}`,
        (rotate?'時間片到期，原工作排到隊尾。':'')+
        (who==='閒'?'目前沒有就緒工作。':current===null?who+' 已完成。':who+' 還需 '+rem[current]+' 格。'),
        [['CPU 時間線',line,t],['就緒等待',ready.map(name)],['剩餘',rem.map((v,i)=>name(i)+' '+v),rem.findIndex((_,i)=>name(i)===who)]]);
      t++;
    }
    const sum=a=>a.reduce((s,n)=>s+n,0),resp=at.map((v,i)=>first[i]-v),turn=at.map((v,i)=>end[i]-v);
    const wait=turn.map((v,i)=>v-work[i]);
    step('核對三個工作','周轉時間為完成時刻減抵達時刻。此處沒有 I/O，等待時間為周轉減工作量。',
      [['工作',['A','B','C']],['完成',end],['初次回應',resp],['等待',wait],['周轉',turn]]);
    return {'完成順序':[0,1,2].sort((a,b)=>end[a]-end[b]).map(name).join(''),'總等待':sum(wait),'平均周轉':sum(turn)/3,
      '最長回應':Math.max(...resp),'B 初次回應':resp[1],'工作切換':sw,'結束時刻':t};
  }
  function address({size,addresses,slots},step) {
    const pageSize=Number(size),table=[3,6,null,1,4,0,7,2],tlb=[];
    let hits=0,faults=0,vpn,offset,physical;
    for(const v of numbers(addresses,{max:8*pageSize-1,limit:12})) {
      vpn=Math.floor(v/pageSize);offset=v%pageSize;
      const frame=table[vpn],cached=tlb.indexOf(vpn);
      if (cached>=0) {hits++;tlb.splice(cached,1);}
      if(frame===null) {faults++;physical='未映射';}
      else {
        physical=frame*pageSize+offset;
        if(slots) {tlb.push(vpn); if(tlb.length>slots) tlb.shift();}
      }
      step(`虛擬位址 ${v} · ${cached>=0?'TLB 命中':frame===null?'未映射':'查頁表'}`,
        `${v} ÷ ${size} 得頁號 ${vpn}，餘 ${offset}。`+(frame===null?'這頁沒有映射，略過本次存取。':
          `頁框 ${frame} × ${size} ＋ ${offset} ＝ ${physical}。`),
        [['虛擬頁號',table.map((_,i)=>i),vpn],['實體頁框',table.map(x=>x??'—'),vpn],
         ['TLB 舊→新',tlb,tlb.indexOf(vpn)]]);
    }
    return {'配置格數':slots,'末頁號':vpn,'末位移':offset,'末實體位址':physical,'TLB 命中':hits,'查頁表':numbers(addresses,{max:8*pageSize-1}).length-hits,'未映射次數':faults};
  }
  function replace({refs,capacity,rule},step) {
    const seq=numbers(refs,{max:9,limit:20}),slots=[],last=[],entered=[],events=[];
    let faults=0,first='無';
    seq.forEach((p,t)=>{
      let slot=slots.indexOf(p),why='';
      if(slot<0) {
        faults++;
        events.push('缺');
        if(slots.length<capacity) {slot=slots.length;why='還有空框，直接放入。';}
        else {
          const rank=slots.map((v,i)=>{
            if(rule==='FIFO')return entered[i];
            if(rule==='LRU')return last[i];
            const next=seq.indexOf(v,t+1);
            return next<0?-Infinity:-next;
          });
          slot=rank.indexOf(Math.min(...rank));
          if(first==='無')first=slots[slot];
          why=`汰換頁 ${slots[slot]}。`+({FIFO:'它最早進入。',LRU:'距離上次存取最久。',OPT:'未來最晚才需要，或再也不需要。'})[rule];
        }
        slots[slot]=p;entered[slot]=t;
      } else {events.push('中');why='已在頁框內，更新最近使用時間，載入時間不變。';}
      last[slot]=t;
      step(`讀取頁 ${p} · ${events[t]==='缺'?'缺頁':'命中'}`,why,
        [['請求順序',seq,t],['每次結果',events,t],['頁框',slots,slot],['載入步數',entered.map(x=>x+1),slot],['最近存取',last.map(x=>x+1),slot]]);
    });
    return {'缺頁':faults,'命中':seq.length-faults,'首次汰換':first,'最終頁框':slots.join(' ')};
  }
  function race({order,guard,start},step) {
    const turns=word(order,'AB',6);
    must(turns.length===6&&turns.filter(x=>x==='A').length===3,'請安排 A、B 各三次，代表讀取、加一、寫回。');
    function simulate(seq,trace=false) {
      const pc={A:0,B:0},tmp={A:'—',B:'—'},actual=[];
      const queue=[...seq];
      let n=start,lock=null;
      while(queue.length) {
        const index=lock?queue.indexOf(lock):0,who=queue.splice(index,1)[0],op=pc[who]++;
        const before=n;
        if(!op) {tmp[who]=n;if(guard==='整段互斥') lock=who;}
        if(op===1)tmp[who]++;
        if(op===2) {n=tmp[who];lock=null;}
        actual.push(who);
        if(trace)step(who+' · '+['讀取','加一','寫回'][op],
          (index?'另一條執行緒還在等鎖。':'')+
          [`把共享值 ${n} 複製到自己的暫存。`,`只改自己的暫存，現在是 ${tmp[who]}。`,
           `共享值由 ${before} 改寫為 ${n}。`][op],
          [['實際次序',actual,actual.length-1],['暫存',['A '+tmp.A,'B '+tmp.B],who==='A'?0:1],['共享值',[n],0],['鎖持有人',[lock||'無']]]);
      }
      return n;
    }
    let lost=0;
    for(let i=0;i<4;i++)for(let j=i+1;j<5;j++)for(let k=j+1;k<6;k++) {
      if(simulate(Array.from({length:6},(_,t)=>[i,j,k].includes(t)?'A':'B'))!==start+2) lost++;
    }
    const final=simulate(turns,true);
    return {'共享終值':final,'本次遺失':start+2-final,'20 種中遺失':lost};
  }
  function buffer({events,size},step) {
    const seq=word(events,'PC'),q=[],out=[];
    let full=0,empty=0,peak=0,n=0;
    seq.forEach((op,i)=>{
      let note;
      if(op==='P'&&q.length===size) {full++;note='沒有空位，本次生產請求未執行。';}
      else if(op==='C'&&!q.length) {empty++;note='沒有成品，本次消費請求未執行。';}
      else if(op==='P') {q.push(++n);note='空位減一，放入編號 '+n+'。';}
      else {out.push(q.shift());note='取走最早的成品 '+out.at(-1)+'，歸還空位。';}
      peak=Math.max(peak,q.length);
      step((op==='P'?'生產':'消費')+' · '+(i+1),note,
        [['請求',seq,i],['緩衝區',q],['可用計數',['空位 '+(size-q.length),'成品 '+q.length]],['已取走',out]]);
    });
    return {'容量':size,'滿而失敗':full,'空而失敗':empty,'已取走':out.length,'剩餘':q.length,'最大占用':peak};
  }
  function locks({a,b,lead},step) {
    const orders=[a,b],pc=[0,0],holds={X:null,Y:null};
    const seq=[],status=['就緒','就緒'];
    let stalls=0;
    for(let turn=0;turn<16;turn++) {
      const i=turn<lead?0:(turn-lead+1)%2, name='AB'[i];
      if(pc[i]===3)continue;
      let note;
      if(pc[i]===2){
        holds.X=holds.Y=null;
        pc[i]++;status[i]='完成';note='工作結束，同時放開兩把鎖。';
      } else {
        const want=orders[i][pc[i]];
        if(holds[want]===null) {
          holds[want]=name;pc[i]++;status[i]='取得 '+want;note='取得 '+want+'，繼續保有已拿到的鎖。';
        } else {
          stalls++;status[i]='等 '+want;note=want+' 由 '+holds[want]+' 持有，本次沒有前進。';
        }
      }
      seq.push(name);
      const dead=pc[0]===1&&pc[1]===1&&orders[0]!==orders[1];
      step(name+' · '+status[i],note+(dead?'兩者都必須等對方放鎖，形成循環等待。':''),
        [['執行次序',seq,seq.length-1],['持有人',['X '+(holds.X||'—'),'Y '+(holds.Y||'—')]],['進度',status.map((x,j)=>'AB'[j]+' '+x),i]]);
      if(dead||pc.every(x=>x===3))break;
    }
    return {'完成工作':pc.filter(x=>x===3).length,'發生死結':pc.every(x=>x===3)?'否':'是',
      '取鎖失敗':stalls,'順序一致':a===b?'是':'否'};
  }
  function file({ops},step) {
    const seq=word(ops,'ABDOXLUVY'),text='PARK',fd={A:{at:0},B:null},names=new Set(['票']);
    let output='',unnamed='',errors=0;
    seq.forEach((op,i)=>{
      let note;
      const target=op==='X'?'A':'B';
      if(op==='D'&&fd.A) {fd.B=fd.A;note='複製 A 給 B，兩者指向同一份開啟紀錄。';}
      else if(op==='O'&&names.size) {fd.B={at:0};note='從現有名稱再次開啟給 B，位置從零開始。';}
      else if('AB'.includes(op)&&fd[op]){
        const h=fd[op];
        if(h.at<text.length) {output+=text[h.at++];if(!names.size)unnamed+=output.at(-1);note=op+' 讀到 '+output.at(-1)+'，位置加一。';}
        else note='已到檔尾，這次讀到零個字元。';
      } else if('XY'.includes(op)&&fd[target]) {fd[target]=null;note='關閉 '+target+'，其他描述符不變。';}
      else if(op==='L'&&names.has('票')&&!names.has('券')) {names.add('券');note='新增硬連結「券」，兩個名稱指到同一檔案。';}
      else if((op==='U'||op==='V')&&names.delete(op==='U'?'票':'券'))note='移除一個名稱，已開啟的描述符仍可使用。';
      else {errors++;note='找不到指定的名稱或描述符，或名稱已存在。狀態不變。';}
      step('操作 '+op,note,[['指令流',seq,i],['檔名',[...names]],['位置',['A '+(fd.A?.at??'—'),'B '+(fd.B?.at??'—')]],
        ['讀出',output.split('')],['共用位置',[fd.A&&fd.A===fd.B?'是':'否']]]);
    });
    const open=+!!fd.A + +!!fd.B;
    return {'只讀 A':seq.every(k=>k==='A')?'是':'否','讀出':output||'無','無名時讀出':unnamed||'無','保留名稱':[...names].join('、')||'無','名稱數':names.size,'開啟數':open,
      'B 位置':fd.B?.at??'關閉','獨立紀錄':new Set(Object.values(fd).filter(Boolean)).size,'可回收':!names.size&&!open?'是':'否','無效操作':errors};
  }
  function recovery(mode,cut,step) {
    const logged=mode==='完整日誌';
    const ops=logged?['記資料','記索引','提交','寫資料','寫索引','清日誌']:mode==='資料先寫'?['寫資料','寫索引']:['寫索引','寫資料'];
    const count=Math.min(cut,ops.length);
    let data=0,index=0,commit=false,replayed=0;
    const log=[],actions=[];
    function state() {return [['已落盤操作',actions,actions.length-1],['日誌區',log],['正式區',['資料 v'+data,'索引 v'+index]]];}
    step('更新前','資料與索引都是第 0 版。',state());
    for (const op of ops.slice(0,count)) {
      if(op==='寫資料')data=1;
      else if(op==='寫索引')index=1;
      else if(op==='清日誌'){log.length=0;commit=false;}
      else {log.push(op);if(op==='提交')commit=true;}
      actions.push(op);
      step(op,({記資料:'將新資料寫到日誌。',記索引:'將新索引寫到日誌。',提交:'完整記錄已落盤，現在允許重播。',
        寫資料:'把新資料裝入正式區。',寫索引:'把新索引裝入正式區。',清日誌:'兩份正式內容已落盤，回收日誌空間。'})[op],state());
    }
    const torn=data!==index;
    step('斷電',torn?'正式區的兩個版本不同。':'正式區目前版本相同。',state());
    if(commit){data=index=1;replayed=1;}
    const note=commit?'提交標記完整，重做兩次寫入。':log.length?'缺少提交標記，捨棄尚未提交的記錄。':'沒有可重播的記錄，保留正式區。';
    log.length=0;
    step('重啟檢查',note,state());
    return {'斷電前落盤':count,'斷電時混版':torn?'是':'否','重播':replayed,'復原結果':data!==index?'混版':data?'新版':'舊版',
      '落盤上限':ops.length};
  }
  function journal({mode,cut},step) {
    const results=recovery(mode,cut,step);
    const versions=Array.from({length:results['落盤上限']+1},(_,k)=>recovery(mode,k,()=>{})['復原結果']);
    delete results['落盤上限'];
    step('比對每一個斷點','用同一策略從零步重跑到最後，檢查每次重啟是否都得到完整的一版。',
      [['斷電點',versions.map((_,i)=>i),Math.min(cut,versions.length-1)],['重啟後',versions,Math.min(cut,versions.length-1)]]);
    return {...results,'各斷點皆一致':versions.includes('混版')?'否':'是'};
  }
  return {overlap,schedule,address,replace,race,buffer,locks,file,journal};
})();
