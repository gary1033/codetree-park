if(u.area==='12'){
  figure('M34A',([y],v)=>{
    const limit=Math.max(y+2,8);
    const ws=list(61,j=>j*limit/60),loss=w=>((w-2)**2+(w-4)**2+(w-y)**2)/3;
    return traces([['平均平方誤差',teal,ws.map(loss)],['最低值',sky,ws.map(()=>loss(v)),'4 3']],-1,'橫軸是預測常數 w。曲線谷底在三筆平均 '+pretty(v)+'，可與上方精確計算對照。',['w = 0','w = '+limit])
  });
  figure('M34C',([p,q],v)=>{
    const x=t=>195+13*t;
    return panel('兩次觀測能否區分兩個參數',line(34,81,354,81)+line(x(p),81,x(q),81,teal,5)+
      needle(x(p),81,sky,30)+word(x(p),36,'p = '+p,sky)+line(x(q),81,x(q),111,orange)+dot(x(q),81,4,orange)+
      word(x(q),132,'q = '+q,orange)+center(161,'間距 '+Math.abs(p-q)+'　·　平方 '+v),173,
      v?'兩個觀測位置不同。互換 p、q 不影響行列式，間距減半時行列式變成四分之一。':'同一位置做了兩次觀測，仍無法把斜率與截距分開。')
  },1);
  figure('M34D',([y,k],v)=>meter([['目標 y',y,sky],['權重 u',v],['權重 v',v],['合計預測',2*v,orange]],
    '兩個權重被平均分攤。增大懲罰強度 λ='+pretty(k/10)+'，最適預測會往零收縮。'),1);
  figure('M35A',([w,k],v)=>{
    const x=t=>195+6*(t-3);
    return panel('起點與參數更新後的位置',line(22,88,370,88)+line(195,12,195,149,dim)+
      line(x(w),88,x(v),88,teal,4)+needle(x(w),88,sky,28)+word(x(w),45,'起點 '+w,sky)+
      dot(x(v),88,5,orange)+line(x(v),88,x(v),118,orange)+word(x(v),138,'到 '+pretty(v),ink,x(v)<65?'start':x(v)>330?'end':'middle')+center(169,'目標 w = 3'),182,
      '更新前距離 '+Math.abs(w-3)+'，更新後距離 '+pretty(Math.abs(v-3))+'。跨過目標不一定比較差，要看新距離。')
  },1);
  figure('M35C',([c,k],v)=>meter([['x 軸倍率',Math.abs(1-k/100),sky],['y 軸倍率',Math.abs(1-c*k/100),teal],['分界',1,orange]],
    '兩軸中較大的絕對倍率是 '+pretty(v)+'。只有兩條都低於 1 才能保證每個非零起點都變近。'),1);
  figure('M35D',([c,k],v)=>{
    const steps=Math.round(Math.log2(k/4/v));
    return panel('從候選步長反覆折半',times(steps+1,i=>{
      const x=18+i%4*94,y=8+Math.floor(i/4)*53;
      return tile(x,y,76,32,pretty(k/4/2**i),i===steps?teal:orange)+(i%4!==3&&i<steps?word(x+85,y+21,'→'):'')
    })+center(53*Math.ceil((steps+1)/4)+22,'接受條件　η ≤ '+pretty(1.5/c)),53*Math.ceil((steps+1)/4)+37,
      '由左至右再往下讀。橘色試算不合格，綠色是第一次達標的步長。共折半 '+steps+' 次。')
  },1);
  figure('M36A',([z,b],v)=>{
    const x=t=>52+8.4*(t+10);
    return panel('把建議值夾在閉區間內',line(29,74,360,74)+line(x(0),74,x(b),74,teal,8)+
      dot(x(0),74,6)+dot(x(b),74,6)+needle(x(z),74,sky,22)+word(x(z),37,'建議 '+z,sky)+
      line(x(v),74,x(v),104,orange,2)+dot(x(v),74,5,orange)+word(x(v),124,'投影 '+v,orange),139,
      '綠段是 [0, '+b+']。若建議值已合法就不必移動。超出時就投到靠近的端點。')
  });
  figure('M36B',([a,n])=>traces([['投影後',teal,sweep([a,n],1,13)],['無限制',sky,list(13,i=>a+(2-a)/2**i),'5 3'],
    ['上限',orange,list(13,()=>6),'4 3'],['下限',ink,list(13,()=>0),'4 3']],n,
    '比較每一步的兩條路徑。若無限制的解在外側，投影之後會停在最接近的邊界。',['第 0 步','第 12 步']),1);
  figure('M36C',([b],v)=>panel('依最佳比例分配兩台工作量',
    box(22,24,348,30,muted)+box(22,24,b*58/15,30,teal,0)+box(22+b*58/15,24,b*29/15,30,sky,0)+
    word(22,16,'0',ink,'start')+word(370,16,'總量刻度 60',ink,'end')+
    (b?word(99,78,'第一台　'+pretty(v),teal)+word(293,78,'第二台　'+pretty(b-v),sky):center(78,'零工作量，兩台都不必分配')),94,'合計 '+b+'。第一台的邊際成本 2x 為 '+pretty(2*v)+'，與第二台的 4y 相同。'));
  figure('M36D',([b,p,q],v)=>{
    const l=Math.max(0,b-q),r=Math.min(p,b),x=t=>26+14*t;
    return panel('容量限制下第一台的合法範圍',line(26,80,362,80)+(v>=0?line(x(l),80,x(r),80,teal,7):'')+
      dot(x(l),80,5,sky)+dot(x(r),80,5,ink)+word(x(l),52,'下 '+l,sky)+word(x(r),110,'上 '+r,ink)+
      (v>=0?needle(x(v),80,orange,20):'')+center(146,v<0?'下界超過上界，沒有可行分配':'原本希望 '+pretty(2*b/3)+'　→　實際 '+pretty(v)),158,
      '第二台至多接 '+q+'，所以第一台至少得接 '+l+'。再與第一台的上限比較。')
  });
  figure('MR12',([y,k,n],v)=>{
    const alpha=sweep([y,k,n],2,31);
    return traces([['模型 A 的權重',teal,alpha],['最佳權重',orange,list(31,()=>Math.max(0,Math.min(1,(9-y)/8))),'5 4']],n,
      '另一個權重是 1−α。改變 k 看權重會靠近最佳值、兩側震盪，還是撞到 0 或 1。',['初始','第 30 次'],[0,1])
  },2);
}
