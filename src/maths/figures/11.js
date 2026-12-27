if(u.area==='11'){
  figure('M31A',([d,b],v)=>{
    const n=2**b,r=d*n/10,l=Math.max(0,Math.min(n-2,Math.floor(r))),x=t=>36+160*(t-l);
    return panel('放大目標附近的三個量化格點',center(23,'目標值　'+pretty(d/10))+
      line(36,81,356,81)+times(3,i=>dot(x(i+l),81,6,i+l===Math.round(r)?teal:dim)+
        word(x(i+l),113,(l+i)+'/'+n))+
      needle(x(r),81,orange,36),131,'橘色是原始數值，綠色標出最靠近的格點。圖中分子直接使用格點編號。')
  },1);
  function cancelExample(e,stable,direct){
    const ns=list(61,i=>i);
    return traces([['相減後放大',orange,ns.map(direct)],['先有理化',teal,u.grid]],e,
      '縱軸都是題目要求的縮放值。在 e='+e+'，直接法為 '+pretty(direct(e))+'，穩定式為 '+pretty(stable)+'。先相減可能已經丟掉差異。',['e = 0','e = 60'])
  }
  figure('M31C',([e],v)=>cancelExample(e,v,n=>{const x=2**n;return 2*Math.sqrt(x)*(Math.sqrt(x+1)-Math.sqrt(x))}));
  figure('M31D',([n],v)=>{
    const left=Math.max(0,n-5),ns=list(6,i=>left+i);
    return traces([['理想增量',sky,ns,'3 3'],['逐次直接加',orange,ns.map(()=>0)],['補償加總',teal,ns.map(i=>u.grid[i])]],n-left,
      '直接加每次都會捨回起點。補償加總記住漏掉的增量，但輸出位置仍在偶數格上。第 '+n+' 次得到 '+v+'。',['加入 '+left+' 次','加入 '+(left+5)+' 次'])
  });
  function derivative(n,central){
    const h=1/n,offset=central?1:0,points=list(101,i=>i/50-1),d=3+(central?h*h:3*h+h*h);
    const base=(1-offset*h)**3;
    return traces([['立方曲線',teal,points.map(t=>(1+t*h)**3)],['割線',orange,points.map(t=>base+(t+offset)*h*d),'4 3'],
        ['真切線',sky,points.map(t=>1+3*t*h),'4 3']],-1,
      (central?'中央割線連接左右兩端。':'向前割線連接中心與右端。')+'每一幅圖都放大到 1 附近，切線斜率為 3，割線斜率為 '+pretty(d)+'。',['1 − h','1 + h'],[])
  }
  figure('M32A',([n])=>derivative(n,false));
  figure('M32B',([n])=>derivative(n,true));
  figure('M32C',([e],v)=>{
    const ns=list(60,j=>j+1),x=j=>15+6.1*j;
    return panel('不同步長的差分誤差，精確零另畫一列',times(60,i=>{
      const err=u.grid[i],y=err===0?148:29-3.1*Math.log2(err);
      return dot(x(i),y,ns[i]===e?5:2.5,ns[i]===e?orange:err===0?teal:sky)
    })+word(12,16,'較大誤差',ink,'start')+line(9,134,381,134,dim,1)+word(13,173,'e = 1',ink,'start')+
      word(196,173,'下列代表剛好為 0')+word(378,173,'e = 60',ink,'end'),187,
      '上方依二進對數畫非零誤差，下方另放誤差為零的點。橘點 e='+e+'。當 1+h 捨回 1，估計斜率會突然失效。')
  });
  figure('M32D',([n],v)=>{
    const h=1/n,z=t=>5+10*t*t+t**4;
    return meter([['D(h) − 5',z(h)-5,sky],['D(h/2) − 5',z(h/2)-5,orange],['外推 − 5',v-5]],
      '以 5 為基準比較誤差。兩個中央差分都高估，消掉二次項後留下的偏差是 −h⁴/4，方向也變了。')
  });
  figure('M33A',([d],v)=>panel('同樣一個單位的秤重擾動',fraction(1,1000+d,14,'占總重的比例',sky)+fraction(1,d,79,'占淨重的比例',orange),139,'總重與淨重都多 1 時，相對誤差的比例是 '+pretty(v)+'。淨重越小，對同樣的擾動越敏感。'));
  figure('M33B',([a,n],v)=>{
    const xs=x=>20+44*x,root=Math.sqrt(a);
    let lo=0,hi=8,i=0,body='';
    for(;i<=Math.min(n,7);i++){
      const m=(lo+hi)/2,y=14+18*i;
      body+=line(xs(lo),y,xs(hi),y,teal,6)+dot(xs(m),y,4,orange);
      if(m*m===a){i++;break}
      if(m*m<a)lo=m;else hi=m
    }
    return panel('從上到下逐輪縮小夾住根的區間',body+line(xs(root),4,xs(root),i*18+4,ink,1.3)+
      word(20,18*i+21,'0')+word(372,18*i+21,'8'),18*i+34,'直線指向真正的根，橘點為當輪中點。最多畫前 8 列，命中即停。指定更新後回傳 '+pretty(v)+'。')
  },1);
  figure('M33C',([a,n],v)=>traces([['牛頓估計',teal,sweep([a,n],1,13)],['真根',orange,list(13,()=>Math.sqrt(a)),'4 4']],n,'每輪把目前估計和 a 除以目前估計取平均。第 '+n+' 輪估計值約為 '+fmt(v)+'，顯示值已捨入。',['第 0 輪','第 12 輪']),1);
  figure('M33D',([a,k],v)=>{
    let x=1;const data=[];
    for(let i=0;i<=v;i++){
      const f=x**3+x-a;
      data.push(Math.log10(Math.max(1e-16,Math.abs(f))));
      x-=f/(3*x*x+1)
    }
    return traces([['殘差對數',teal,data],['門檻 −k',orange,data.map(()=>-k),'3 4']],v,'縱軸是殘差絕對值的常用對數，小於 10⁻¹⁶ 或零都畫在 −16。到達或低於門檻就停止。',['起始值','第 '+v+' 次'])
  },1);
  figure('MR11',([e],v)=>cancelExample(e,v,n=>{const b=2**n;return 2*b*(Math.sqrt(b*b+1)-b)}));
}
