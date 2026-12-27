if(u.area==='06'){
  function dice([s],v){
    const cond=id==='M16B',d=cond?18:36;
    const body=times(6,i=>word(141+26*i,18,i+1)+word(110,43+i*26,i+1))+
      times(6,i=>times(6,j=>{
        const excluded=cond&&i<3;
        return tile(129+j*26,27+i*26,24,24,i+j+2,excluded?muted:i+j+2===s?orange:teal,excluded?dim:'white')
      }));
    return panel('兩顆骰子的有序點數與點數和',body+center(206,'總和為 '+s+'　·　'+Math.round(v*d)+' 格 / '+d+' 格'),221,'左邊代表紅骰，上方代表另一顆。'+(cond?'排除灰色的三列，分母只剩 18 個有序結果。':'兩顆點數互換要另算，除非恰好在對角線上。'))
  }
  figure('M16A',dice);
  figure('M16B',dice);
  figure('M16C',([r],v)=>panel('抽中紅球後的剩餘組成',center(22,'第一抽　'+r+' / 10')+tape(10,37,i=>i<r?orange:muted)+
    center(90,'已取出一顆紅球　·　第二抽 '+(r-1)+' / 9')+tape(9,105,i=>i<r-1?orange:muted,12,331)+
    fraction(v,1,150,'兩次皆紅'),210,'下排少一格，因為取出的球不再放回。紅球數量和分母必須一起減 1。'));
  figure('M16D',([r])=>{
    const hist=list(4,k=>choose(r,k)*choose(10-r,3-k));
    return columns(['0 個','1 個','2 個','3 個'],hist,0,'分組依據是抽中幾個有記號的零件。從 120 組扣掉左側 '+hist[0]+' 組，再除以 120，就是題目所求。')
  });
  figure('M17A',([f,m],v)=>panel('同一組真陽性，換用兩種分母',fraction(8,8+f,15,'精確率　8 / '+(8+f),teal)+
    fraction(8,8+m,83,'召回率　8 / '+(8+m),sky)+center(158,'精確率 − 召回率 ＝ '+pretty(v)),171,'把誤報 f 往上調，精確率下降。把漏報 m 往上調，下降的是召回率。'));
  figure('M17B',([k],v)=>{
    const tp=k*9,fp=100-k;
    return panel('在一千個案例中的期望人數',fraction(k,100,10,'全部案例中的目標',sky)+
      fraction(tp,tp+fp,77,'被選出後的目標',teal)+center(153,'選出 '+(tp+fp)+' 人　·　其中目標 '+tp+' 人'),166,'假想 1,000 人，目標 '+(k*10)+' 人的九成被選出，非目標 '+(1000-k*10)+' 人的一成也被選出。第二排只看這兩群。')
  });
  figure('M17C',([k],v)=>{
    const weights=list(9,j=>valueAt(u,[j]));
    return traces([['觀測後機率',teal,weights],['上限 1',ink,weights.map(()=>1),'4 3']],k,
      '每次正訊號把勝算乘 9。第 '+k+' 次後機率是 '+pretty(v)+'，往上越接近 1，機率增加幅度越小。',['尚未觀測','連續 8 次'])
  });
  figure('M17D',([k,c],v)=>{
    const yes=1-k/100,no=c*k/100;
    return meter([['選出的代價',yes,v?teal:dim],['略過的代價',no,v?dim:teal]],'兩種期望代價在 p = 1/'+(1+c)+' 時相等。綠色是本題建議，平手時選出。')
  });
  figure('M18C',([n],v)=>traces([['在線',teal,u.grid],['離線',orange,u.grid.map(v=>1-v)],['在線平衡',ink,list(21,()=>2/3),'4 4']],n,
    '兩條實線的值相加為 1。越接近平衡，從在線流出和修好流入的機率就越接近。',['今天','第 20 天']));
  figure('M18D',([a,k],v)=>{
    const miss=1-a/10,seq=list(21,i=>miss**i);
    return traces([['尚未成功',orange,seq],['至少成功一次',teal,seq.map(x=>1-x)]],k,'每次只需在還沒成功的那一群上乘 '+pretty(miss)+'。允許 '+k+' 次後，未成功機率為 '+pretty(seq[k])+'。',['0 次','20 次'])
  },1);
  figure('MR06',([k],v)=>{
    const t=k/10,p=.6*t+.1*(1-t);
    return panel('先預測今日，再依告警更新',fraction(t,1,10,'昨日異常',sky)+fraction(p,1,72,'今日異常，告警前',orange)+
      fraction(v,1,134,'收到告警後',teal),192,'先按兩種狀態轉移得到今日預測，再把真告警與誤告警的機率相加作為新的分母。')
  });
}
