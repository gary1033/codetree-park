// A closed packet model. All labels, hosts, clocks and responses are local values.
const Engine=(()=>{
  const {numbers,require:must,show}=Sim;
  function path(labels,active,focus=active+1) {
    const space=390/(labels.length-1);
    return {kind:'network',height:85,label:labels.join(' → '),
      nodes:labels.map((v,i)=>[45+i*space,42,v,i===focus?1:0]),
      edges:labels.slice(1).map((_,i)=>[i,i+1,null,i===active])};
  }
  function wire({bytes,mbps,km,hops,parts,header},step) {
    must(bytes%parts===0,'請讓資料量可以平均分給所有封包。');
    const bits=(bytes/parts+header)*8,tx=bits/(mbps*1000),prop=km/200;
    const free=Array(hops).fill(0),nodes=['起',...Array.from({length:hops-1},(_,i)=>'R'+(i+1)),'終'];
    let end=0;
    for (let i=0;i<parts;i++) {
      end=0;
      for (let j=0;j<hops;j++) {
        const start=Math.max(free[j],end);
        free[j]=start+tx;
        end=free[j]+prop;
        step(`封包 ${i+1} · 第 ${j+1} 段`,
          `從 ${show(start)} ms 起傳送 ${bits} 位元，序列化需 ${show(tx)} ms。訊號再傳播 ${show(prop)} ms，末位元於 ${show(end)} ms 抵達。`,
          [['各段可再傳 ms',free,j]],path(nodes,j));
      }
    }
    return {'每包位元':bits,'單段傳送 ms':tx,'單段傳播 ms':prop,'全到 ms':end,
      '首段總位元組':bytes+parts*header,'有效率 %':bytes/(bytes+parts*header)*100};
  }
  function queue({arrivals,capacity,rate},step) {
    const seq=numbers(arrivals,{max:9,limit:12});
    const delays=[],waiting=[],left=[];
    let drops=0,peak=0,serial=0,t=0;
    while(t<seq.length || waiting.length) {
      const start=drops,now=seq[t]||0,served=[];
      for(let j=0;j<now;j++) {
        serial++;
        if(waiting.length>=capacity)drops++;
        else waiting.push({id:serial,t});
      }
      peak=Math.max(peak,waiting.length);
      for(let j=0;j<rate && waiting.length;j++){
        const p=waiting.shift();
        delays.push(t-p.t);
        served.push(p.id);
      }
      left.push(waiting.length);
      step(`時槽 ${t} · 抵達 ${now} 包`,`先入隊，滿時捨棄新到的 ${drops-start} 包。接著送出 ${served.length} 包，格末還有 ${waiting.length} 包。`,
        [['送出編號',served],['等待編號',waiting.map(p=>p.id)],['格末積壓',left,t]]);
      t++;
    }
    return {'已送出':delays.length,'捨棄':drops,'尖峰占用':peak,'最長等候':Math.max(0,...delays),
      '總等候':delays.reduce((a,b)=>a+b,0),'時槽數':t,'每槽上限':rate,'容量':capacity};
  }
  function bridge({pairs},step) {
    const data=pairs.trim().toUpperCase().split(/[\s,，]+/),ports={A:1,B:2,C:3,D:3},table={};
    must(data.length<=12 && data.every(x=>/^[A-D]{2}$/.test(x)&&x[0]!==x[1]),'每筆請輸入兩個不同的 A 到 D 字母，最多十二筆，如 AB BA。');
    let flood=0,one=0,filter=0,copies=0,last;
    data.forEach(([src,dst],i)=>{
      const input=ports[src];
      table[src]=input;
      const out=table[dst]===input?[]:table[dst]?[table[dst]]:[1,2,3].filter(k=>k!==input);
      if(!out.length){filter++;last='過濾';}
      else if(out.length===1){one++;last='單埠';}
      else {flood++;last='泛送';}
      copies+=out.length;
      step(`${src} → ${dst} · ${last}`,`從來源學到 ${src} 在埠 ${input}。`+
        (last==='過濾'?'目的也在原埠，不轉送回去。':last==='泛送'?'目的尚未學到，送往其餘埠。':'目的已知，只送到該埠。'),
        [['訊框',data,i],['已學到',Object.keys(table).sort().map(k=>k+'→'+table[k])],['輸出埠',out]],
        {kind:'network',label:'埠 1 接 A，埠 2 接 B，埠 3 接 C 與 D。粗線標出輸出埠。',height:145,
          nodes:[[240,38,'橋'],[60,111,'A',input===1?1:0],[240,111,'B',input===2?1:0],[420,111,'CD',input===3?1:0]],
          edges:[1,2,3].map(k=>[0,k,k,out.includes(k)])});
    });
    return {'泛送':flood,'單埠轉送':one,'同埠過濾':filter,'輸出份數':copies,'已學來源':Object.keys(table).length,'末筆動作':last};
  }
  function forward({host,ttl,detail},step) {
    const rows=[[0,24,'北',2],[128,25,'東',3],[192,26,'南',1]];
    if(detail==='加入 /28')rows.push([208,28,'西',4]);
    let best;
    const matches=[];
    for(const [base,bits,where,hops] of rows) {
      const end=base+2**(32-bits)-1;
      const ok=host>=base&&host<=end;
      if(ok) {matches.push(where);best={bits,where,hops};}
      step(`檢查 192.0.2.${base}/${bits}`,
        `末段範圍 ${base} 到 ${end}，${host} ${ok?'符合':'不在範圍內'}。${ok?'目前最長的是 /'+bits+'。':'保留目前選擇。'}`,
        [['目的末段二進位',host.toString(2).padStart(8,'0').split(''),Array.from({length:bits-24},(_,i)=>i)],['符合的出口',matches]]);
    }
    const {hops,where,bits}=best;
    const route=['起',...Array.from({length:hops},(_,i)=>'R'+(i+1)),where];
    const used=Math.min(ttl,hops);
    for(let i=1;i<=used;i++) {
      step('路由器 R'+i,`TTL 從 ${ttl-i+1} 減到 ${ttl-i}。`+(ttl===i?'到零時停止轉送。':i===hops?'通過最後一台路由器，交給目的端。':'可轉送到下一站。'),
        [['出口',[where]],['剩餘 TTL',[ttl-i]]],path(route,ttl===i?i-1:i,ttl===i?i:i+1));
    }
    return {'最長前綴':bits,'出口':where,'符合筆數':matches.length,'路由器數':hops,
      '送達':ttl>hops?'是':'否','剩餘 TTL':ttl-used};
  }
  function receive({order,start,length,mode},step) {
    const seq=numbers(order,{min:1,max:6,limit:12}),seen=new Set(),delivered=[];
    const tcp=mode==='TCP 位元組流';
    let next=1,dups=0,peak=0;
    seq.forEach((id,i)=>{
      const prev=next;
      if(seen.has(id)) dups++;
      seen.add(id);
      if(tcp)while(seen.has(next)) delivered.push(next++);
      else delivered.push(id);
      const held=[...seen].filter(n=>n>next).sort((a,b)=>a-b);
      if(tcp)peak=Math.max(peak,held.length);
      const ack=start+(next-1)*length;
      step(`片段 ${id} · 起始編號 ${start+(id-1)*length}`,
        tcp?(prev===next?'連續前綴沒有增加。':`可連續交付 ${next-prev} 個片段。`)+`下一個期待位元組為 ${ack}。`:
          '一個資料報抵達就交給應用程式。此處應用程式沒有做去重或重排。',
        [['到達次序',seq,i],['交給應用',delivered],...(tcp?[['等待缺口',held],['累積 ACK',[ack]]]:[])]);
    });
    return {'交付順序':delivered.join('')||'無','交付數':delivered.length,'重複抵達':dups,'緩存尖峰':peak,
      '末 ACK':tcp?start+(next-1)*length:'無','到達數':seq.length};
  }
  function dns({requests,ttl,update},step) {
    const times=numbers(requests,{max:120,limit:12});
    must(times.every((t,i)=>i===0||t>=times[i-1]),'查詢時刻要由小到大，可重複同一秒。');
    let expiry=-1,cached,miss=0,old=0;
    const output=[];
    times.forEach((t,i)=>{
      const value=t>=update?'乙':'甲',hit=t<expiry;
      if(!hit) {cached=value;expiry=t+ttl;miss++;}
      if(value!==cached)old++;
      output.push(cached);
      step(`第 ${t} 秒 · ${hit?'快取命中':'向權威端查詢'}`,
        (hit?'先前的期限還沒到，不延長原本期限。':`取得 ${cached}，有效到第 ${expiry} 秒之前。`)+
        (value!==cached?' 權威端已更新，這次拿到舊答案。':''),
        [['時刻',times,i],['取得回答',output,i],['權威端',[value]],['剩餘秒數',[expiry-t]]],
        path(['用','解','權'],hit?0:1));
    });
    return {'回答序列':output.join(''),'末次時刻':times.at(-1),'末次回答':cached,'查權威端':miss,'快取命中':times.length-miss,'舊回答':old,'TTL 秒':ttl};
  }
  function http({requests,age,update,policy},step) {
    const times=numbers(requests,{max:120,limit:12});
    must(times.every((t,i)=>i===0||t>=times[i-1]),'請依時間順序填入各次瀏覽的秒數。');
    let expiry=-1,version=null,count=0,saved=0,stale=0;
    const events=[];
    times.forEach((t,i)=>{
      const current=t>=update?'v2':'v1',fresh=version!==null&&t<expiry;
      let code,note;
      if(fresh) {code='本機';note='快取仍新鮮，直接重用。';}
      else {
        const valid=version===current&&policy==='附 ETag';
        if(valid) {code='304';saved++;note='送出條件式請求，版本沒變。重用既有內容並更新期限。';}
        else {
          code='200';count++;
          note='取得完整的 '+current+' 內容。';
        }
        version=current;expiry=t+age;
      }
      if(version!==current)stale++;
      events.push(code);
      step(`第 ${t} 秒 · ${code}`,note+(version!==current?' 原站已更新，本機仍持有上一版。':''),
        [['瀏覽時刻',times,i],['處理',events,i],['版本',['本機 '+version,'原站 '+current]],['有效秒數',[expiry-t]]],
        path(['頁','存','站'],fresh?0:1));
    });
    return {'完整回應':count,'304 次數':saved,'本機重用':times.length-count-saved,'回源次數':count+saved,
      '舊版次數':stale,'本文 KB':count*80,'末次版本':version};
  }
  function delivery({rtt,window,loss,link,packets},step) {
    // Fixed-size data units. Sliding ACK clock, no ACK serialization or overlap penalties.
    // Each window slot frees after its ACK. The optional single retry uses stop-and-wait.
    const tx=8/link;
    must(loss<=packets,'遺失編號不可大於包數。');
    must(!loss || window===1,'單次遺失練習使用停等協定，請把視窗設為 1，或將遺失編號設為 0。');
    const acks=[],sent=[],timeline=[];
    let ready=0,idle=0;
    for(let i=0;i<packets;i++) {
      const start=Math.max(ready,acks[i-window]||0);
      idle+=start-ready;
      ready=start+tx;
      sent.push(i+1);
      if(loss===i+1) {
        timeline.push('遺失');
        step('第 '+loss+' 包遺失',`在 ${show(ready)} ms 送完。末位元送出後等兩倍 RTT，仍然沒有 ACK 才重送。`,
          [['嘗試',sent,sent.length-1],['預定確認 ms',timeline]]);
        idle+=2*rtt;
        ready+=2*rtt+tx;
        sent.push(i+1);
      }
      acks[i]=ready+rtt;
      timeline.push(show(acks[i]));
      step(`第 ${i+1} 包${loss===i+1?'重送':''}`,
        `${show(ready-tx)} ms 開始傳送，花 ${show(tx)} ms，預計 ${show(acks[i])} ms 收到確認。`,
        [['嘗試',sent,sent.length-1],['預定確認 ms',timeline,timeline.length-1],['視窗內',acks.map((a,k)=>a>ready?k+1:null).filter(Boolean)]]);
    }
    return {'最後確認 ms':acks.at(-1),'嘗試次數':sent.length,'發送前閒置 ms':idle,
      '有效 Mbps':packets*8/acks.at(-1),'視窗格數':window,'鏈路 Mbps':link,'每包傳送 ms':tx};
  }
  return {wire,queue,bridge,forward,receive,dns,http,delivery};
})();
