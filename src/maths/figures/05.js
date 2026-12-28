if(u.area==='05'){
  figure('M13A',([a,b],v)=>panel('成功與失敗共用同一個分母',tape(a+b,19,i=>i<a?teal:orange)+
    center(65,'成功 '+a+' 次　／　失敗 '+b+' 次')+fraction(a,a+b,84,'成功率 '+a+' / '+(a+b)),142,'上排每格代表一次嘗試。下排綠色占整段的比例，就是換成百分比的結果。'));
  figure('M13B',([a,b],v)=>blend(a,b,8,2,v,'兩組各自的平均等待時間和加權平均'));
  figure('M13D',([b],v)=>panel('各批和合併後的成功比例',fraction(8,10,10,'第一批　8 / 10',sky)+
    (b?fraction(2*b,5*b,69,'第二批　'+(2*b)+' / '+(5*b),orange):center(93,'第二批尚無嘗試，沒有單獨成功率'))+
    fraction(v,100,128,'合併　'+(8+2*b)+' / '+(10+5*b)),188,'先把成功次數和總次數分別加總。增加第二批的量，會讓整體比例逐步靠近 40%。'));
  figure('M14A',([p],v)=>panel('總車資拆成固定費與里程費',tile(20,28,56,31,'12',sky)+box(76,28,(p-12)*4.9,31,teal)+
    center(93,p+' 元 − 12 元 ＝ '+(p-12)+' 元')+center(126,'每公里 3 元　→　'+pretty(v)+' 公里'),143,'藍色是固定的起跳費。只用綠色的里程費換算，才能還原距離。'));
  figure('M14B',([r],v)=>{
    return panel('先假設十張都是優待票，再逐張升級',times(10,i=>box(17+i*36,57,32,54,sky)+
      (i<v?box(17+i*36,57-36*Math.min(1,v-i),32,36*Math.min(1,v-i),orange):'')+word(33+i*36,133,i+1))+
      center(164,'底價 30 ＋ 升級費 '+(r-30)+' ＝ '+r),178,Number.isInteger(v)?'藍條代表每張 3 點，橘條每張加 2 點。升級 '+v+' 張剛好。':'出現半截橘條。代數解允許半張票，實際賣票時無法達成。')
  });
  figure('M14C',([a,b],v)=>{
    const pt=(x,y)=>[196+15*x,124-10*y],ys=x=>(b-2*x)/a;
    const go=(y)=>[(b-a*y)/2,y];
    let body=line(...pt(-11,0),...pt(11,0))+line(...pt(0,-9),...pt(0,10))+
      line(...pt(-6,10),...pt(12,-8),teal,3);
    // Parameterize the second line by y to include the vertical line a=0.
    const cut=t=>a?Math.max(-9,Math.min(10,ys(t))):t;
    body+=curve([pt(...go(a?cut(12):-9)),pt(...go(a?cut(-12):10))],orange,2.5,'6 4');
    if(v===1){const y=(b-8)/(a-2);body+=dot(...pt(4-y,y),5,ink)}
    return diagram('兩個方程在座標平面上的交集',body+center(235,['兩條平行線','唯一交點','兩線重合'][v]),250)+
      legend([['x + y = 4',teal],['2x + '+a+'y = '+b,orange]],'格線交會處是原點。實線與橘色虛線共用的每個點都是解。')
  },1);
  figure('M14D',([n,r],v)=>{
    const x=j=>22+5.8*j;
    return panel('整張票可以組成的所有收入',line(22,79,370,79)+times(n+1,i=>dot(x(3*n+2*i),79,4,teal))+
      needle(x(r),79,v<0?orange:ink,35)+center(24,'要求收入 '+r+' 點')+word(22,110,'0')+word(370,110,'60'),124,
      '綠點每次增加兩點。'+(v<0?'目前收入落在範圍外或兩個綠點之間，無法整張配出。':'第 '+v+' 次升級剛好落在要求的收入。'))
  },1);
  figure('M15A',([x],v)=>{
    const a=2*x-3,b=x*a+4;
    return traces([['多項式',teal,sweep([x],0,21)]],x+10,'黑框圓點是目前的輸出。',['x = −10','x = 10'])+
      rack([['讀入 2',2],['乘 x 減 3',a,sky],['乘 x 加 4',b,sky],['乘 x 減 5',v,orange]],'把上一步的整個結果乘以 '+x+'，再加下一個係數。四個係數只需三輪乘加。')
  });
  figure('M15B',([a],v)=>{
    const seq=list(17,j=>valueAt(u,[j-8]));
    return barsAt(-8,8,seq,a,'橫軸是 a，柱高是除以 x−a 的餘式。橘色位置的餘式為 '+v+'。拖到 −2、0 或 2，觀察何時可以整除。')
  });
  figure('M15C',([x,b],v)=>{
    const chain=(y,name,first,out,c)=>word(20,y+21,name,ink,'start')+tile(89,y,60,32,x,c)+word(170,y+21,'→')+
      tile(193,y,70,32,first,c)+word(283,y+21,'→')+tile(303,y,70,32,out,c);
    return panel('對調倍增與平移的次序',chain(14,'g ∘ f',2*x,v,teal)+chain(64,'f ∘ g',x+b,2*(x+b),sky)+
      line(28,125,364,125,muted)+line(196,114,196,136,dim,1)+
      dot(196+6*v,120,5,teal)+dot(196+12*(x+b),130,5,sky)+
      word(28,146,'−28')+word(196,146,'0')+word(364,146,'28'),158,
      '數線上兩個點是各排輸出。上排先乘 2 再加 '+b+'，下排先平移再倍增。下排減上排等於 '+b+'，這裡只有 b=0 時相同。')
  },1);
  figure('M15D',([x,n],v)=>{
    const seq=sweep([x,n],1,11);
    return traces([['偏離固定點',teal,seq.map(t=>t+3)],['零偏離',ink,seq.map(()=>0),'3 4']],n,
      '把數值平移成 x+3，每一步都乘 2。第 '+n+' 步偏離 '+(v+3)+'，減回 3 後得到 '+v+'。',['第 0 步','第 10 步'])
  },1);
  figure('MR05',([a,b],v)=>blend(a,b,9,8,v,'先校正為 9 與 8，再按觀測筆數合併')+detail('A 先做 2×4+1，B 先做 10−2。這兩個校正後的值才有共同單位。'));
}
