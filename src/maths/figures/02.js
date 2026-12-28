if(u.area==='02'){
  function calendar(n,periods,v){
    const rows=Math.ceil(n/15);
    const marks=[muted,teal,sky,orange];
    const body=times(n,i=>{
      const c=periods.filter(d=>(i+1)%d===0).length;
      return tile(4+(i%15)*25.7,6+Math.floor(i/15)*22,23,20,i+1,marks[c],c?'white':ink)
    });
    return diagram('逐日對照重疊的週期',body+center(rows*22+26,'命中至少一個週期　'+v+' 天'),rows*22+40)+
      legend([['一項',teal],['兩項',sky],...(periods.length===3?[['三項',orange]]:[])],'每行 15 天。顏色表示同一天命中了幾項，算天數時每格最多計一次。')
  }
  figure('M04A',([a,b],v)=>panel('互斥單買與套餐搭配',tile(30,40,98,35,'單買 1',sky)+tile(30,84,98,35,'單買 2',sky)+
    word(161,86,'＋')+tiles(b,a,()=>teal,140,275,11)+center(181,'單買 2 種 ＋ 套餐 '+a+' × '+b+' 種 ＝ '+v+' 種'),195,'右圖每列代表一種票，每欄是一種餐點。任一選項用完，整個套餐矩陣就沒有可行的格子。'));
  figure('M04B',([n],v)=>diagram('唯一沒有正面的結果',center(16,n?'全反面 · '+n+' 次':'空序列')+
    times(n,i=>dot(196+(i-(n-1)/2)*20,38,9,sky)+word(196+(i-(n-1)/2)*20,42,'反','white')),53)+rack([['全部',2**n],['全反面',1,sky],['至少一正',v,orange]],n?'拿掉唯一一條全是反面的序列，剩下每條都至少有一次正面。':'零次也有一個空序列。它沒有正面，所以補集扣除後為零。',''));
  figure('M04C',([n],v)=>calendar(n,[3,5],v));
  figure('M04D',([n],v)=>calendar(n,[2,3,5],v));
  figure('M05A',([n],v)=>panel('每列是第一個角色、每欄是第二個角色',tiles(n,n,(i,j)=>i===j?orange:teal,174)+
    center(206,n+'² − '+n+' ＝ '+v),220,'橘色對角線讓同一人兼兩角，必須拿掉。沿對角線交換兩個人，角色改了，仍要各算一次。'));
  figure('M05B',([n,k],v)=>barsAt(0,n,list(n+1,i=>choose(n,i)),k,'橫軸是入選人數。'+(k<=n?'比較選 '+k+' 人和選 '+(n-k)+' 人，入選和落選互補，組合數都是 '+v+'。':'要選的人數超出整排上限，答案是零。')),1);
  figure('M05D',([n],v)=>{
    const a=list(n+1,i=>valueAt(u,[i]));
    return barsAt(0,n,a,n,n?'新增一份工作時，從 '+(n*2)+' 個位置選出讀與寫的兩格，早的必為讀，因此歷史數乘上 '+choose(n*2,2)+'。':'沒有工作也有一條空歷史。')
  });
  figure('M06A',([n],v)=>{
    if(n<2)return rack([['終點',n],['走法',1]],n?'只能走一階。':'留在原地也算一條空路線。');
    const a=valueAt(u,[n-1]),b=valueAt(u,[n-2]);
    return panel('依最後一步的大小分成兩個集合',tile(30,8,130,34,'最後走 1 階',sky)+tile(232,8,130,34,'最後走 2 階',teal)+
      word(95,66,'第 '+(n-1)+' 階 · '+a+' 種')+word(297,66,'第 '+(n-2)+' 階 · '+b+' 種')+
      line(95,76,196,115,sky)+line(297,76,196,115,teal)+tile(115,109,162,34,'第 '+n+' 階 · '+v+' 種',ink)+
      times(n+1,i=>dot(196+(i-n/2)*14,161,i===n?5:3,i===n?ink:i===n-1?sky:i===n-2?teal:muted)),175,'下排由第 0 階到終點。藍、綠兩點是最後一步的起點。兩類不重複，所以可直接相加。')
  });
  figure('M06B',([n,k],v)=>{
    const x=(i,j)=>196+(j-i/2)*21,y=i=>11+i*14;
    const add=k>0&&k<n;
    return panel('巴斯卡三角形的相鄰兩個父節點',(add?line(x(n-1,k-1),y(n-1),x(n,k),y(n),sky)+line(x(n-1,k),y(n-1),x(n,k),y(n),sky):'')+
      times(n+1,i=>times(i+1,j=>dot(x(i,j),y(i),5,i===n&&j===k?orange:add&&i===n-1&&(j===k||j===k-1)?sky:muted)))+
      center(y(n)+27,add?choose(n-1,k-1)+' ＋ '+choose(n-1,k)+' ＝ '+v:k>n?'位置超出本列，值為零':'三角形的外側邊都等於 1'),y(n)+40,'最上方是第 0 列，從左方第 0 格起算。藍點加總後給出橘點。')
  },1);
  figure('M06C',([n],v)=>{
    const body=times(v,i=>{
      const j=n-2*i,x=40+9*i;
      return dot(x,151-4.4*j,3.8,teal)+line(x+1,151-4.4*j,x+1,152,pale,.9)
    });
    return panel('每個綠點是一種硬幣組合',line(27,151,200,151)+line(27,12,27,151)+body+
      word(114,175,'二元枚數 0 到 '+(v-1))+word(286,45,'一元枚數 j')+word(286,72,'j = '+n+' − 2k')+
      word(286,108,'共 '+v+' 個整數點',teal),186,'橫軸每向右一格，多用一枚二元，縱軸少兩枚一元。終點不能落到橫軸下方。')
  });
  figure('M06D',([n],v)=>{
    const a=list(n+1,j=>j+1),b=a.map(j=>Math.floor((j-1)/2)+1);
    return traces([['只用 1',dim,a.map(()=>1)],['再加 2',sky,b],['再加 5',teal,sweep([n],0,n+1)]],n,'每條曲線都把面額固定後才增加金額。金額 '+n+' 的三階段依序有 1、'+b[n]+'、'+v+' 種。',['金額 0','金額 '+n])
  });
  figure('MR02',([n,k],v)=>{
    const size=Math.max(0,n-Math.max(0,k-1));
    return panel('將換車之間的必要空格移除',center(20,'原始 '+n+' 個決策點')+
      tape(n,30,i=>i<2*k-1?(i%2?orange:teal):muted)+center(78,v?'縮成 '+size+' 格再選 '+k+' 格':'最少需要 '+(2*k-1)+' 個決策點')+
      (v?tape(size,89,i=>i<k?teal:muted):center(103,'容量不足',orange)),126,v?'示範最靠左的選法。綠色是換車，橘色是必要間隔。其他空格仍保留。':'就算把所有換車點盡量靠左放，規定的間隔仍放不下。')
  },1);
}
