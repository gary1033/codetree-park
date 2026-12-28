if(u.area==='04'){
  function options(rows,goal,tip){
    return meter(rows.map(([title,cost,enabled=true])=>[title,cost,!enabled?muted:cost===goal?orange:sky,enabled?cost:'不適用']),tip)
  }
  figure('M10B',([b,t],v)=>options([['S → A → T',9],['S → B → T',b+t],['S → A → B → T',3+t]],v,'橘色為最短路徑。先發現一條到 B 的路，還得和繞 A 再到 B 的 3 比較。非負權重才允許取出最小距離時定案。'));
  figure('M10C',([r],v)=>options([['只搭一段',2],['經 A 的兩段',5-r]],v,'第二輪可用第一輪到達 A 的成本 5，再扣掉 '+r+'。負數向左延伸，表示折抵超過原成本。'));
  figure('M10D',([k,b],v)=>options([['直達',12],['經 A',9,k>=2],['經 A、B',5+b,k>=3]],v,'灰色路徑超過 '+k+' 段。只能在合法方案中比較票價，橘色標出最低價。'));
  figure('M11A',([x],v)=>{
    const slots=[[0,2],[1,4],[2,5],[5,7],[x,x+1]];
    const chosen=new Set();let stop=0;
    for(const s of slots.slice().sort((a,b)=>a[1]-b[1]))if(s[0]>=stop){chosen.add(s);stop=s[1]}
    return panel('依結束時間選出的相容場次',times(11,i=>line(46+i*32,24,46+i*32,160,pale,1)+word(46+i*32,17,i))+
      slots.map((s,j)=>word(21,44+26*j,'ABCDE'[j])+box(46+32*s[0],30+26*j,32*(s[1]-s[0]),19,chosen.has(s)?teal:muted,3)).join(''),
      168,'格線是時間，綠條是一組能排下 '+v+' 場的選法。最下方 E 是可移動的場次，活動的左右端點可以相接。')
  });
  figure('M11B',([x],v)=>options([['A、B、D',12],['C、D',x+3]],v,'兩組都能接 D。比較 4+5 和 '+x+'，當 C 收入超過 9，它單獨佔滿前段更划算。'));
  function bags(c,items,greedy=false){
    const choices=list(8,i=>items.reduce(([w,val,s],[a,b],j)=>i&(1<<j)?[w+a,val+b,s+'ABC'[j]]:[w,val,s],[0,0,'']));
    const best=Math.max(...choices.filter(row=>row[0]<=c).map(row=>row[1]));
    let left=c,pick='';
    if(greedy)items.forEach(([w],j)=>{if(left>=w){left-=w;pick+='ABC'[j]}});
    return columns(choices.map(([,v,s])=>s||'空'),choices.map(([w,v])=>v),greedy?choices.findIndex(a=>a[2]===pick):-1,
      '每柱是一種取捨，柱高是價值。灰色超重，橘色是可行的最高價值 '+best+'。'+(greedy?'淡黃底代表貪婪選法。':'每件物品在同一欄中最多一次。'),
      choices.map(([w,v])=>w>c?muted:v===best?orange:teal))
  }
  figure('M11C',([c])=>bags(c,[[2,3],[3,4],[4,6]]));
  figure('M11D',([c])=>bags(c,[[3,5],[2,3],[2,3]],true));
  figure('M12A',([a,b],v)=>{
    const f=Math.min(a,v);
    return panel('兩個入口共用一道閘門',line(80,38,201,85,sky,2+f*2)+line(80,132,201,85,teal,2+(v-f)*2)+
      line(201,85,326,85,orange,2+2*v)+dot(201,85,14,ink)+tile(14,20,98,33,'入口甲 '+f+'/'+a,sky)+
      tile(14,115,98,33,'入口乙 '+(v-f)+'/'+b)+tile(283,68,94,33,'閘門 '+v+'/6',orange),165,'標籤是流量 / 容量。示範先走甲路，乙路補足。進入合流點的總量一定等於離開的總量。')
  });
  figure('M12B',([k,b],v)=>{
    const pts=[[65,33],[65,91],[65,150],[333,46],[333,135]];
    return panel('從單一配對改派成最大配對',line(...pts[0],...pts[3],dim)+
      (b?line(...pts[0],...pts[4],teal,4):'')+line(...pts[1],...pts[3],teal,4)+(k?line(...pts[2],...pts[3],dim):'')+
      ['甲','乙','專員 × '+k,'工作 1',b?'工作 2':'未開放'].map((s,i)=>tile(pts[i][0]-46,pts[i][1]-15,92,30,s,i===2||i===4&&!b?dim:ink)).join('')+
      times(k,i=>dot(26+i*11,177,4,sky)),
      187,'每個藍點代表一位額外專員。粗綠線標示 '+v+' 對指派。乙只能做 1，若工作 2 開放，就讓甲移過去。增加同技能專員也無法增加工作數。')
  },1);
  figure('M12C',([d,c],v)=>{
    const a=Math.min(c,d);
    return panel('每個格子代表一名乘客',center(22,'先走單價 2 的路線　·　容量 '+c)+
      tape(10,35,i=>i<a?teal:i<c?muted:'#f0f2f2')+center(86,'剩餘 '+(d-a)+' 人走單價 5 的路線')+
      tape(10,99,i=>i<d-a?orange:muted)+center(153,a+' × 2 ＋ '+(d-a)+' × 5 ＝ '+v),167,'綠色和橘色是已配置的流量，每個人只能走其中一條。')
  });
  figure('M12D',([x],v)=>options([['甲1、乙2',1+x],['甲2、乙1',5]],v,'比較整份派工表。從對角方案改為交叉方案，總成本改變 '+(4-x)+'。'+(x===4?'兩者一樣好。':'橘色標出總成本較低的組合。')));
}
