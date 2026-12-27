if(u.area==='03'){
  const arrow=(a,b,c)=>{
    const [x,y]=a,angle=Math.atan2(b[1]-y,b[0]-x),xx=b[0]-17*Math.cos(angle),yy=b[1]-17*Math.sin(angle);
    const wing=t=>[xx-7*Math.cos(angle+t),yy-7*Math.sin(angle+t)];
    return line(x,y,xx,yy,c,2)+curve([wing(-.5),[xx,yy],wing(.5)],c,2)
  };
  const node=(p,label,c=teal)=>dot(...p,15,c)+word(p[0],p[1]+4,label,'white');
  figure('M07A',([n],v)=>{
    const pt=list(n,i=>[111+84*Math.sin(i*2*Math.PI/n),105-84*Math.cos(i*2*Math.PI/n)]);
    const edges=pt.map((p,i)=>pt.slice(i+1).map(q=>line(...p,...q,i?'#ccdcd7':sky,i ? .75 : 1.8)).join('')).join('');
    return panel('完全圖與單點的度數',edges+pt.map((p,i)=>dot(...p,6,i?teal:orange)).join('')+
      word(296,69,'單一點連 '+(n-1)+' 條邊')+word(296,103,'度數和 '+(2*v))+word(296,137,'總邊數 '+v,teal),211,'橘點的相鄰邊用藍線標出。從每個點各看一次時，同一條邊會在兩端都被看到。')
  });
  figure('M07B',([n],v)=>{
    const dx=350/Math.max(1,v),pt=i=>[20+Math.ceil(i/2)*dx,i===0?74:i%2?36:111];
    return panel('每往右一欄多搭一段',times(n,i=>line(...pt(i),...pt(i+1),muted,2)+(i+2<=n?line(...pt(i),...pt(i+2),sky,2):''))+
      times(n+1,i=>dot(...pt(i),12,i===n?orange:teal)+word(pt(i)[0],pt(i)[1]+4,i,'white'))+
      center(151,'最遠一段推進 2 站　·　至少 '+v+' 段'),164,'同一欄的站用一樣多段就能到。藍線跳兩站，淺色線前進一站，橘點是終點。')
  });
  figure('M07C',([n],v)=>{
    const k=Math.floor(n/2),pt=i=>[15+i*360/(n-1),78];
    return panel('末點連回中段，後綴互相可達',line(...pt(0),...pt(n-1),dim)+
      curve([pt(n-1),[375,20],[pt(k)[0],20],pt(k)],teal)+curve([[pt(k)[0]-5,60],pt(k),[pt(k)[0]+5,60]],teal)+
      times(n,i=>dot(...pt(i),6,i>=k?teal:sky))+word(16,104,'0',ink,'start')+word(375,104,n-1,ink,'end')+
      center(135,'回到 '+k+' 號　·　'+k+' 個單點 ＋ 1 個環 ＝ '+v),149,'沿著鏈從左向右走，綠色回邊讓綠點成為同一分量。若只剩末點，這條邊就是自環。')
  });
  figure('M07D',([s],v)=>{
    const pts=[[33,79],[113,31],[113,125],[200,79],[279,79],[360,79]],edges=[[0,1],[0,2],[1,3],[2,3],[3,4],[4,5]];
    const hit=new Set([s]);
    for(const [a,b] of edges)if(hit.has(a))hit.add(b);
    return panel('沿箭頭傳播故障',edges.map(([a,b])=>arrow(pts[a],pts[b],hit.has(a)?orange:dim)).join('')+
      pts.map((p,i)=>node(p,i,s===i?ink:hit.has(i)?orange:teal)).join(''),157,'深色是起點，橘色是被波及的節點，綠色不受影響。重疊路徑仍只算一次，共 '+v+' 個節點。')
  });
  figure('M08A',([a,b],v)=>panel('跨鏈步驟組合成矩形',tiles(b,a,()=>sky,170,199,9)+
    center(202,'A 有 '+a+' 步 × B 有 '+b+' 步 ＝ '+v+' 對'),216,'矩形中的一列對應 A 的一步，一欄對應 B 的一步。格子只配跨鏈的兩個點，同一條鏈的步驟都能比較。'));
  figure('M08B',([k],v)=>{
    const points=[[54,51],[54,123],[190,85],[321,85]],edges=[[0,2],[1,2],[2,3]];
    const order=k===3?[0,1,2,3]:k===2?[0,1]:[1-k];
    const extra=k===3?'':curve([points[3],[321,12],[points[k][0]+24,12]],orange)+arrow([points[k][0]+24,12],points[k],orange);
    return panel('入度降到零就能取出',edges.map(([a,b])=>arrow(points[a],points[b],dim)).join('')+extra+
      points.map((p,i)=>node(p,i,order.includes(i)?teal:ink)).join('')+center(161,'可取出 '+order.join(' → ')+'　·　剩下 '+(4-v)+' 個點'),176,'綠色可以取出，橘線是新增的反向依賴。深色部分的節點仍有先修未完成。')
  });
  figure('M08C',([a,b],v)=>{
    const x=t=>44+t*19;
    return panel('平行開始，等最慢的支線結束才能合併',word(18,37,'A')+tile(44,16,a*19,30,a,teal)+word(18,82,'B')+tile(44,61,b*19,30,b,sky)+
      line(x(a),31,x(v-2),31,dim)+line(x(b),76,x(v-2),76,dim)+line(x(v-2),10,x(v-2),101,ink)+
      tile(x(v-2),38,38,30,'+ 2',orange)+center(125,'合併起點 '+(v-2)+' 分　·　結束 '+v+' 分'),141,'灰線代表在等另一個工作。縮短比較早結束的工作，不會讓合併提早。')
  });
  figure('M08D',([a,b],v)=>{
    const cost=list(5,i=>Math.max(a-i,b-4+i,0)+2);
    return columns(['0 + 4','1 + 3','2 + 2','3 + 1','4 + 0'],cost,-1,'橫軸表示分給 A 與 B 的分鐘數，柱高是總工時。所有橘柱都能在 '+v+' 分完成。',cost.map(n=>n===v?orange:sky))
  });
  figure('M09D',([n],v)=>{
    let ok=1;
    for(let i=2;i<=n;i++)ok*=i;
    const total=v+ok,ratio=Math.log10(total/ok);
    return meter([['所有順序',Math.log10(total),sky,total],['都加到',Math.log10(ok),teal,ok]],'兩條長度使用常用對數。總數是成功數的 10^'+pretty(ratio)+' 倍。計算失敗數要用右邊的原始數值相減。')
  });
}
