if(u.area==='09'){
  figure('M25A',([x,h])=>{
    const axis=list(65,i=>i/4-8);
    return traces([['原來',sky,axis.map(t=>t*t),'5 4'],['平移後',teal,axis.map(t=>(t-h)**2)]],4*(x+8),
      '橫軸是新座標。頂點由 0 走到 '+h+'，讀取 x='+x+' 時對到原曲線上的 '+(x-h)+'。',['x = −8','x = 8'])
  },1);
  figure('M25B',([x,a],v)=>meter([['先放大再裁',a*x-4],['先裁再放大',a*(x-4),sky],['相差寬度',v,orange]],
    '相同倍率下，先裁掉的四格也會被放大成 '+4*a+' 格，這是兩個結果相差的來源。'),1);
  figure('M25C',([y],v)=>{
    const X=t=>196+22*(t-2),Y=s=>161-(s-1)*2.8;
    const parabola=(k,c,dash)=>curve(list(71,i=>[X(2+k*i/10),Y(1+(i/10)**2)]),c,2.8,dash);
    return panel('把高度水平投到拋物線，再保留右支',line(14,161,378,161)+line(196,18,196,169)+
      parabola(-1,dim,'4 4')+parabola(1,teal)+line(25,Y(y),373,Y(y),sky)+
      dot(X(4-v),Y(y),4,dim)+dot(X(v),Y(y),6,orange)+center(190,'高度 '+y+'　→　右支 x = '+pretty(v)),205,
      y===1?'兩支在頂點相遇，只有 x=2 一個解。':'虛線代表定義域之外的左支。若忽略範圍，水平線會給兩個候選。')
  });
  figure('M25D',([y],v)=>{
    const X=t=>32+10.8*t,Y=t=>166-3.5*t;
    return panel('分段校正曲線的水平反查',line(32,166,366,166)+line(32,19,32,166)+curve([[32,166],[140,96],[356,26]],teal,3)+
      dot(140,96,4,ink)+curve([[32,Y(y)],[X(v),Y(y)],[X(v),166]],orange,2.4,'5 3')+dot(X(v),Y(y),6,orange)+
      word(140,186,'10 cm')+word(356,186,'30 cm')+word(16,99,'20')+word(16,30,'40'),202,
      '從縱軸讀值 '+y+' 水平到橘點，再向下得到 '+pretty(v)+' 公分。黑點的左右斜率不同。')
  });
  figure('M26A',([n],v)=>rack([['前一層',pretty(v/2),sky],['第 '+n+' 層',pretty(v)],['下一層',pretty(v*2),orange]],
    '向右每次乘 2，向左則除以 2。負層號只是低於一個基準單位，工作量仍為正數。'));
  figure('M26B',([n],v)=>meter([['目前需求',n,orange],...(v?[['少問一次',2**(v-1),dim]]:[]),['最小足夠',2**v]],
    v?'每次二選一，把可區分的結果數量翻倍。再少一題，最多只分得出 '+2**(v-1)+' 個結果。':'只有一個候選時，不問問題也能確定。'));
  figure('M26C',([b,n],v)=>{
    const count=Math.min(4,n),labels=list(count+1,j=>n-count+j);
    return columns(labels,labels.map(j=>-j*Math.log10(b)),count,
      '橫軸是步數。每一步都讓常用對數往下走 '+pretty(Math.log10(b))+'，最終值是 '+pretty(v)+'。保留在對數尺度可以追蹤極小比例。')
  },1);
  figure('M26D',([a,b],v)=>meter([['分數 a',a,sky],['分數 b',b,sky],['a − b',a-b],['對數勝算',v,orange]],'兩個分數同時平移時，前兩條會變，但差與對數勝算保持不變。最後一條把分數差除以 ln 2。'));
  figure('M27A',([k],v)=>{
    const left=Math.max(1,v-4),ns=list(9,i=>left+i);
    return traces([['相對門檻 2k/n',teal,ns.map(n=>2*k/n)],['相等',orange,ns.map(()=>1),'4 4']],v-left,
      '放大觀察門檻附近。前一項 n='+(v-1)+' 時恰好等於 1，必須走到 '+v+' 才能嚴格小於 1。',['n = '+left,'n = '+(left+8)],[])
  });
  figure('M27B',([a],v)=>panel('直線在 x=a 處挖掉一點',line(34,151,358,21,teal,3)+disk(196,86,7,orange,'white')+
    curve([[196,97],[196,152]],dim,1,'3 3')+word(196,173,'x = '+a)+word(108,49,'缺口高度 '+v,ink),186,
    '畫面以缺口為中心。從左端或右端靠近同一高度，空心點表示原分式在這個位置沒有定義。'));
  figure('M27C',([b,n],v)=>{
    const r=b/10,t=1/(1-r),s=list(33,i=>t*(1-r**i));
    return traces([['有限和',teal,s],['無窮和',orange,s.map(()=>t),'4 4']],n,'觀察第 '+n+' 項。虛線減綠點是餘量 '+fmt(v)+'。當公比為負，有限和會在虛線兩側交替。',['0 項','32 項'])
  },1);
  figure('M27D',([d,k],v)=>meter([['上一步',d/2**(v-1),sky],['誤差門檻',1/k,orange],['停止這步',d/2**v]],'只放大最後兩步。要嚴格短於門檻，剛好等長仍得再走一格。'));
}
