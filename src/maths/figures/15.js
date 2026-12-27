if(u.area==='15'){
  figure('M43A',([t,k],v)=>{
    const ts=list(25,i=>i/6);
    return traces([['實際溫度',teal,ts.map(x=>20+(t-20)*Math.exp(-k*x/100))],['初始切線',orange,ts.map(x=>t+v*x),'3 3'],
      ['環境',ink,ts.map(()=>20),'4 5']],0,'取初始斜率畫出橘色切線。它只描述最初一刻，不能直接沿用四分鐘。',['開始','4 分鐘'],[])
  });
  figure('M43B',([a,t],v)=>traces([['飲料',teal,sweep([a,t],1,101)],['環境',ink,list(101,()=>20),'4 4']],t,
    '每過十分鐘，與環境的差距減半。當前溫差 '+pretty(v-20)+' °C。低於室溫的飲料會升溫。',['起初','100 分鐘'],[]),1);
  figure('M43C',([q,t],v)=>traces([['水量',teal,sweep([q,t],1,51)],['穩態',orange,list(51,()=>5*q),'5 3']],t,
    '目前流入 '+q+'，流出 '+pretty(.2*v)+' 公升每分鐘。只要流入比流出多，水量還會上升。',['0 分鐘','50 分鐘']),1);
  figure('M43D',([a,b,m],v)=>{
    const ts=list(9,i=>valueAt(u,[a,b,i]));
    return traces([['溫度',teal,ts],['環境',ink,ts.map(()=>20),'4 3']],m,
      '第 0 和 10 分鐘的兩筆溫度為 '+(a+20)+' 和 '+(b+20)+' °C。'+(b>a?'溫差持續放大，不符合被動冷卻。外推只能作為模型警訊。':b===a?'溫差保持不變，擬合的係數是 0。':'溫差每十分鐘乘上 '+pretty(b/a)+'。'),['0 分鐘','40 分鐘'],[])
  },2);
  figure('M44A',([v,a,t])=>{
    const ts=list(17,j=>j);
    return traces([['初速貢獻',sky,ts.map(i=>v*i)],['加速度貢獻',orange,ts.map(i=>a*i*i/2)],['合計位置',teal,ts.map(i=>v*i+a*i*i/2)]],t,
      '同一時間把藍色和橘色的高度相加得到位置。當兩者反向，可能回到起點。',['0 秒','16 秒'])
  },2);
  figure('M44B',([a,w,k])=>{
    const ts=list(241,j=>a*Math.cos(w*j*Math.PI/60));
    return traces([['彈簧位置',teal,ts],['平衡點',ink,ts.map(()=>0),'5 4']],k*5,
      a?'時間軸從 0 到 4π 秒，會完整振動 '+(w*2)+' 個週期。初始位置 '+a+'，振幅 '+Math.abs(a)+'。':'位置與初速都為零，彈簧維持靜止。',['起始','4π 秒'],[-8,8])
  },2);
  figure('M44C',([k],v)=>{
    const c=k/10;
    const pos=t=>{
      if(c===2)return (1+2*t)*Math.exp(-2*t);
      const d=Math.sqrt(Math.abs(c*c-4));
      if(c<2)return Math.exp(-c*t)*(Math.cos(d*t)+c*Math.sin(d*t)/d);
      return ((c+d)*Math.exp((-c+d)*t)+(d-c)*Math.exp((-c-d)*t))/(2*d)
    };
    return traces([['位移',teal,list(121,i=>pos(i/15))],['平衡點',ink,list(121,()=>0),'5 3']],-1,
      '另取初位移 1、初速 0 示範。'+(c===0?'沒有阻尼':c<2?'欠阻尼':c===2?'臨界阻尼':'過阻尼')+'，最大實部為 '+pretty(v)+'。',['起始','8 秒'],[-1,1])
  });
  figure('M44D',([x,v,c],rate)=>meter([['動能變化率',v*(-4*x-2*c*v),sky],['位能變化率',4*x*v,orange],['總變化率',rate]],
    '彈簧造成的兩項恰好互相抵消。總變化率只剩 −2cv²，所以非負阻尼下不會增加機械能。'));
  figure('M45C',([n],v)=>{
    const h=1/n,ts=list(n+1,i=>i);
    return traces([['真值',ink,ts.map(j=>Math.exp(-j*h)),'5 4'],['中點法',teal,ts.map(j=>(1-h+h*h/2)**j)],
      ['歐拉法',orange,ts.map(j=>(1-h)**j)]],n,'三條曲線共用終點 t=1。步數為 '+n+' 時中點法使用 '+2*n+' 次斜率評估。',['0','1'])
  });
}
