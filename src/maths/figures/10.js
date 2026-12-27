if(u.area==='10'){
  figure('M28B',([t],v)=>{
    const w=t+2,h=3*t+1,dx=280/(w+1),dy=134/(h+3);
    return diagram('兩條邊各增加一秒的變化量',box(56,16,w*dx,h*dy,muted,1)+
      box(56+w*dx,16,dx,h*dy,sky,1)+box(56,16+h*dy,w*dx,3*dy,teal,1)+box(56+w*dx,16+h*dy,dx,3*dy,orange,1)+
      word(29,85,'寬 '+h)+word(184,172,'長 '+w),186)+legend([['長增加',sky],['寬增加',teal],['交叉項',orange]],
      '示範增加 1 秒，兩軸分別縮放。瞬時面積變化率只留下兩條色帶 '+h+' + '+(3*w)+' = '+v+'。角落的面積與時間增量的平方成正比。')
  });
  figure('M28C',([y],v)=>{
    const xs=list(101,i=>i);
    const f=n=>Math.sqrt(y)+v*(n-y);
    return traces([['平方根',teal,xs.map(Math.sqrt)],['當地切線',orange,xs.map(f),'4 3']],y,
      '橫軸是讀值 y。切線斜率是 '+pretty(v)+'，同樣增加一個單位的讀值，在較大的 y 附近引起的座標變動更小。',['y = 0','y = 100'])
  });
  figure('M28D',([a,t,k],v)=>{
    const time=list(21,j=>j/10),base=a*t*t+3*t,d=2*a*t+3;
    return traces([['真實位移',teal,time.map(h=>d*h+a*h*h)],['切線位移',orange,time.map(h=>d*h),'4 4']],k,
      '為了比較，兩條線都減去起始位置 '+base+'。兩者在延遲 '+k/10+' 秒時相差 '+pretty(v)+'。',['延遲 0 秒','延遲 2 秒'])
  },2);
  figure('M29B',([t],v)=>{
    const x=j=>28+j*28,y=j=>146-j*6;
    const region=(a,b,c)=>'<polygon fill="'+c+'" opacity=".36" points="'+[[x(a),146],[x(a),y(2*a-4)],[x(b),y(2*b-4)],[x(b),146]].map(t=>t.join(',')).join(' ')+'"/>';
    return panel('速度在時間軸上下的帶符號面積',region(0,Math.min(2,t),orange)+(t>2?region(2,t,teal):'')+
      line(17,146,379,146)+line(28,14,28,178)+line(x(0),y(-4),x(12),y(20),ink)+dot(x(t),y(2*t-4),5)+
      word(x(2),164,'2 s')+word(x(12),164,'12 s'),192,'速度在第 2 秒反向。橘色面積扣除，綠色面積加回，累積淨位移 '+v+'。路程則要把兩塊都當正值。')
  });
  figure('M29C',([t],v)=>{
    const ts=list(121,i=>i/4);
    return traces([['瞬間流量',orange,ts.map(x=>2*x/(1+x*x))],['累積量',teal,ts.map(x=>Math.log1p(x*x))]],4*t,
      '兩條線的量綱不同，只比較趨勢。即使流量下降，只要它仍為正，累積量 '+pretty(v)+' 就會繼續增加。',['T = 0','T = 30'])
  });
  figure('M29D',([a,b],v)=>{
    const x=30+332*a/(a+b);
    const poly=(p,c)=>'<polygon points="'+p+'" fill="'+c+'" opacity=".24"/>';
    return panel('依實際時間畫出兩個功率梯形',poly('30,157 30,125 '+x+',29 '+x+',157',sky)+poly(x+',157 '+x+',29 362,93 362,157',teal)+
      line(30,157,362,157)+curve([[30,125],[x,29],[362,93]],ink)+line(x,29,x,157,dim,1)+
      word(30,112,'2 W')+word(362,80,'4 W')+word(x,17,'8 W')+
      word(30,178,a+' 分鐘',sky,'start')+word(362,178,b+' 分鐘',teal,'end'),192,
      '藍色面積為 '+(5*a)+' 瓦分，綠色為 '+(6*b)+' 瓦分。合計後除以 60，電量為 '+pretty(v)+' Wh。')
  });
  figure('M30A',([x,y],v)=>{
    const X=n=>196+n*15,Y=n=>139-n*15;
    const cells=times(17,i=>times(17,j=>{
      const s=i-8,t=j-8,cost=s*s+s*t+2*t*t;
      return box(X(s)-7,Y(t)-7,14,14,'hsl(172 42% '+(96-64*cost/256)+'%)',1)
    }));
    return panel('顏色越深成本越高，橘線固定 y',cells+line(X(-8),Y(y),X(8),Y(y),orange,2)+disk(X(x),Y(y),6,ink,'white')+
      center(291,'固定 y = '+y+'　·　橫向斜率 '+v),305,'白點是目前位置。只沿橘線移動時，成本最低的橫座標在 −y/2，即 '+pretty(-y/2)+'。')
  });
  figure('M30B',([t],v)=>meter([['經 x 的貢獻',8*t,sky],['經 y 的貢獻',6*t-3,orange],['高度變化率',v]],'先把兩條路徑的偏導數乘上各自的座標速度，再加總。當 t=0 時，垂直方向的貢獻還是負值。'));
  figure('M30C',([w,x,y],v)=>{
    const d=w*x+w*w-y;
    return panel('共享參數要累加兩條反傳路徑',line(72,75,195,31,sky)+line(72,75,195,118,teal)+line(195,31,320,75,sky)+line(195,118,320,75,teal)+
      tile(12,57,86,36,'殘差 '+d,ink)+tile(130,12,131,36,'經 wx　'+d*x,sky)+tile(130,100,131,36,'經 w²　'+d*2*w)+
      tile(293,57,86,36,'合計 '+v,orange),151,'沿運算反向走，殘差分別乘 x 和 2w。兩條路徑都連回同一個 w。')
  });
  figure('M30D',([w,x,y],v)=>{
    const z=w*x-1,p=2*Math.max(0,z);
    return rack([['wx − 1',z,ink],['ReLU',Math.max(z,0),z>0?teal:orange],['預測',p,sky],['殘差',p-y,ink]],
      z>0?'正向傳遞時閘門開啟，殘差乘 2 再乘輸入 '+x+'，得到梯度 '+v+'。':'橘色閘門阻斷反傳。即使仍有預測誤差，梯度也是 0。折點採課堂約定。')
  });
  figure('MR10',([w,t],v)=>{
    const ts=list(49,j=>j/4);
    return traces([['目標速度',sky,ts.map(i=>2*i)],['預測速度',teal,ts.map(i=>1+w*i)]],4*t,
      '兩個標記在第 '+t+' 秒。從 0 秒開始，把每個時刻的速度差乘該時刻再積分，得到梯度 '+pretty(v)+'。',['0 秒','12 秒'])
  },1);
}
