if(u.area==='07'){
  figure('M19A',([k],v)=>panel('期望耗時是機率加權的平均',tape(10,17,i=>i<k?teal:orange)+
    line(26,95,366,95)+dot(26,95,6,teal)+dot(366,95,6,orange)+needle(26+34*(v-2),95,ink,26)+
    word(26,120,'2 ms')+word(366,120,'12 ms')+center(61,'期望 '+pretty(v)+' ms'),137,'上方以十等份表示命中與失敗的機率。命中率增加時，平衡點往耗時較短的一端移動。'));
  figure('M19B',([k],v)=>{
    const p=k/10,m=12-k;
    return meter([['命中貢獻',p*(2-m)**2],['失敗貢獻',(1-p)*(12-m)**2,sky],['總變異',v,orange]],'先減去期望 '+m+' 再平方，最後才乘事件機率。機率全在同一點時，兩條貢獻都變成零。',25)
  });
  figure('M19C',([a],v)=>meter([['分開算',9+a*a+1,sky],['共同項修正',-6*a,orange],['配對差變異',v]],'若不共用 Z，會得到兩個變異數的和。共用後要加上 −2×3×a，負相關也可能讓差值變得更不穩定。'));
  figure('M19D',([d],v)=>meter([['批內變異',4,sky],['批間變異',d*d/4,orange],['合併變異',v]],'總平均離每批平均都差 '+pretty(d/2)+'。批間那一項是這段距離的平方，不能只平均批內變異。'));
  figure('M20A',([n],v)=>{
    const density=(s,x)=>Math.exp(-(x*x)/(2*s*s))/(s*Math.sqrt(2*Math.PI));
    const xs=list(181,i=>(i-90)/5);
    return traces([['一次量測',sky,xs.map(x=>density(6,x))],['樣本平均',teal,xs.map(x=>density(v,x))]],-1,
      '以常態母體示範密度，橫軸是偏離母平均的毫秒數。抽樣分布變窄，面積仍為 1。標準誤公式本身無須假設常態。',['−18 ms','+18 ms'])
  });
  figure('M20B',([n],v)=>intervalView(0,v,14,'把樣本平均平移到零。兩端標示相對於樣本平均的差，整段寬是 '+pretty(2*v)+' 毫秒。'));
  figure('M20C',([d],v)=>pinSample([10-d,10-d,10,10+d,10+d],10,12,'堆高表示重複觀測。離中心各 '+d+' 的四個點決定樣本標準差，t 區間半寬為 '+pretty(v)+'。'));
  figure('M21A',([k],v)=>{
    const n=Math.ceil(k/20);
    return panel('排序後按累積比例取第一個達標的值',times(5,i=>tile(17+i*72,50,68,40,[1,2,2,5,20][i],i===n-1?orange:teal)+
      word(51+i*72,112,(20*(i+1))+'%'))+needle(17+k*3.6,44,ink)+center(139,'第 '+k+' 百分位落在第 '+n+' 筆，取 '+v),152,'每一筆占 20%。剛好落在界線時取左邊那一筆，兩個 2 仍占兩格。')
  });
  figure('M21B',([t],v)=>{
    const choices=[-2,4];
    return panel('兩次有放回抽樣的四個有序結果',center(20,'第二次抽樣')+word(180,45,'−2')+word(271,45,'4')+
      times(2,i=>word(90,80+46*i,'首次 '+choices[i])+times(2,j=>{
        const m=(choices[i]+choices[j])/2;
        return tile(139+91*j,57+46*i,82,40,m,m<=t?teal:muted,m<=t?'white':ink)
      }))+center(174,'平均 ≤ '+t+' 的格數　'+(4*v)+' / 4'),188,'格子內是兩筆的平均值。中間的 1 可由兩種不同次序產生，計算機率時要算兩格。')
  });
  figure('M21C',([k],v)=>{
    const counts=list(9,j=>choose(8,j));
    return columns(list(9,i=>i),counts,k,'每柱的高度是 256 個符號序列中出現該正號數的序列數。橘柱合計 '+Math.round(v*256)+'，包含觀測值本身。',counts.map((_,i)=>i>=k?orange:teal))
  });
  figure('M21D',([k],v)=>{
    const rank=Math.ceil(27*k/100),seq=[...Array(8).fill(0),...Array(12).fill(2),...Array(6).fill(4),6];
    return panel('列出 27 條重抽序列的排序平均',seq.map((x,j)=>tile(20+j%9*40,7+Math.floor(j/9)*35,36,31,x,j===rank-1?orange:x===v?teal:muted,x===v?'white':ink)).join('')+
      center(140,'第 '+rank+' 筆的平均數為 '+v),154,'每次從三筆中選一筆，兩個不同位置的 0 都能被抽到。橘色是選定的秩，綠色表示同值的其他位置。')
  });
  figure('MR07',([d],v)=>columns(['1','2','3','4','5','6','7','8'],[2,2,2,2,2,2,2,-d],7,'七次變快，一次變慢。拉長最後一根橘柱，平均省時變為 '+pretty(v)+' 毫秒，七勝一敗的符號資訊完全不變。'));
}
