if(u.area==='14'){
  function vectors(a,b,tag){
    const c=[a[0]+b[0],a[1]+b[1]],max=Math.max(3,...[...a,...b,...c].map(Math.abs));
    const {grid,arrow,path}=plane(103/max,196,124,Math.floor(1.55*max),max);
    return diagram('向量依序首尾相接',grid+path([[0,0],b,c],dim,1.3,'3 4')+arrow([0,0],a,sky)+arrow(a,c,orange)+
      arrow([0,0],c,teal),246)+legend([[xy(...a),sky],[xy(...b),orange],['合成 '+xy(...c),teal]],tag)
  }
  figure('M40A',([a,b],v)=>vectors([2*a,a],[-b,2*b],'把橘色箭頭的起點移到藍色終點。合成後的箭頭長 '+pretty(v)+'。'));
  figure('M40D',([a,b,c],v)=>{
    const t=(a+b)/2;
    return meter([['殘差 1',a-t,sky],['殘差 2',b-t,orange],['殘差 3',c,teal]],
      '前兩個分量分別扣除 '+t+'，第三個不動。殘差前兩項相加恰為零，表示垂直於 (1,1,0)。殘差長 '+pretty(v)+'。')
  });
  figure('M41A',([x,y],v)=>vectors([2*x,x],[y,3*y],'第一欄乘 '+x+'，第二欄乘 '+y+'。取合成向量的第二個分量得到 '+v+'。'));
  figure('M41C',([x,y,k],v)=>{
    const {grid,arrow,screen}=plane(29,128,143,4,4);
    const a=[1,1],b=[1,1+k/10],c=[2,2+k/10];
    const pts=[[0,0],a,c,b].map(z=>screen(z).join(',')).join(' ');
    return diagram('基底張成的平行四邊形',grid+'<polygon points="'+pts+'" fill="#207a702e"/>'+arrow([0,0],a,sky)+arrow([0,0],b,orange)+
      word(325,36,'面積 '+k/10)+word(325,62,'y−x = '+(y-x))+word(325,88,'b = '+pretty(v))+
      line(275,170,375,170,dim,1)+line(325,120,325,220,dim,1)+
      line(325,170,325+6*x,170,sky)+line(325+6*x,170,325+6*x,170-6*y,teal)+dot(325+6*x,170-6*y,4,ink)+
      word(325,244,'座標 '+xy(x,y)),264)+
      legend([['基底 u',sky],['基底 v',orange]],'兩箭頭越靠近，面積越小。世界向量的座標差固定時，第二個係數是差值除以面積。')
  },2);
  figure('M42A',([a,b,d],v)=>{
    const {grid,arrow}=plane(8.5,196,124,16,12);
    const u=[1,d?-1:1],w=u.map(t=>v*t);
    return diagram('沿特徵方向伸縮或反向',grid+arrow([0,0],w,orange)+arrow([0,0],u,teal),245)+
      legend([['原始方向',teal],['變換後',orange]],'輸出 '+xy(...w)+'。'+(v===0?'被壓到原點。':v<0?'倍率為負，箭頭反向。':v===1?'特徵值為 1，兩箭頭完全重疊。':'正倍率維持方向。'))
  },2);
  figure('M42B',([x,y,n])=>{
    const first=sweep([x,y,n],2,17);
    return traces([['第一區',teal,first],['第二區',orange,first.map(t=>x+y-t)],['平均',ink,first.map(()=>(x+y)/2),'4 4']],n,
      '兩區之和固定為 '+(x+y)+'。每輪只保留上一輪差距的一半，最後趨向同一個平均。',['起始','第 16 輪'],[])
  },2);
  figure('M42C',([k],v)=>{
    const s=100/v,point=t=>[196+s*(Math.cos(t)+k*Math.sin(t)),119-s*Math.sin(t)];
    const phi=k?Math.atan2(v*v-1,k):0;
    return diagram('剪切將單位圓變成橢圓',line(53,119,339,119,muted)+line(196,10,196,227,muted)+
      disk(196,119,s,sky)+curve(list(181,i=>point(Math.PI*i/90)),teal)+line(196,119,...point(phi),orange,2.4)+dot(...point(phi),4,orange),235)+
      legend([['單位圓',sky],['剪切後',teal],['最長半軸',orange]],'兩軸等比例顯示，畫面隨伸長率調整。最長半軸是原半徑的 '+pretty(v)+' 倍。')
  });
}
