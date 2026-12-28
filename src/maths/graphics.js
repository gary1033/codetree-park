// Subject-specific views supplement the common, exactly computed parameter sweep.
// Each view takes the same integer coordinates as the two runnable programs.
function diagram(caption,body,h=170,w=392){
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(caption)}">${body}</svg>`
}
const sea='#127367',sun='#d77032',dim='#859e9c';
const line=(x,y,a,b,c=dim,w=2)=>`<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const dot=(x,y,r=5,c=sea)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const word=(x,y,text,c='#173d36',anchor='middle')=>`<text x="${x}" y="${y}" style="fill:${c}" text-anchor="${anchor}">${esc(text)}</text>`;
const box=(x,y,w,h,c,r=5)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function pointStrip([n,r],count){
  const x=i=>20+i*352/Math.max(1,n);
  return diagram('可停的位置標在同時抵達左右兩端的區域',
    word(20,17,'距左端 ≤ '+r,sea,'start')+word(372,17,'距右端 ≤ '+r,'#884125','end')+
    line(x(0),35,x(Math.min(n,r)),35,sea,7)+line(x(Math.max(n-r,0)),48,x(n),48,sun,7)+
    times(n+1,i=>dot(x(i),70,7,i<=r&&i+r>=n?sea:'#cbded8')+word(x(i),94,i))+
    word(196,118,count?'兩條限制同時成立的點有 '+count+' 個':'區間沒有共同的停靠點'),132)
}
function binaryStrip([n,x],answer){
  let l=0,r=n,trace=[];
  while(l<r){
    const m=(l+r)>>1;trace.push([l,r,m]);
    if(m*2<x)l=m+1;else r=m
  }
  const w=340/(n+1),cx=i=>30+i*w;
  trace.push([l,r,-1]);
  return diagram('每列是一輪搜尋，橘色為中點，綠色為退出時的插入位置',
    times(n+1,i=>word(cx(i),17,i===n?'尾':i*2))+
    trace.map(([left,right,mid],step)=>{
      const y=27+step*21;
      return times(n+1,i=>box(cx(i)-w*.43,y,w*.86,15,mid===-1&&i===answer?sea:i===mid?sun:i>=left&&i<right?'#96d3c7':'#e0eae6',2))
    }).join('')+word(196,47+trace.length*21,'橘色為中點，綠色為插入位置 '+answer),59+trace.length*21)
}
function mergePaths([a,b]){
  const origin=24,dy=123/Math.max(1,b),dx=315/Math.max(a,1),x=i=>origin+dx*i,y=j=>145-dy*j;
  const cells=times(a+1,i=>times(b+1,j=>dot(x(i),y(j),2.8,'#9dbeba')));
  const route=(steps,c)=>{
    let i=0,j=0;
    return Array.from(steps,ch=>{
      const sx=x(i),sy=y(j);if(ch==='A')i++;else j++;
      return line(sx,sy,x(i),y(j),c,3.4)
    }).join('')
  };
  return diagram('兩種極端交錯經過不同格點，從 (0,0) 到同一個終點',
    cells+route('A'.repeat(a)+'B'.repeat(b),sun)+route('B'.repeat(b)+'A'.repeat(a),sea)+
    dot(x(0),y(0),5,'#203b47')+dot(x(a),y(b),5,'#203b47')+word(x(a)+8,y(b)+4,'終點',sea,'start')+
    word(196,170,'橫向 A　·　縱向 B　·　只畫兩種邊界走法'),185)
}
function crossing(id,p){
  const orders=['AABB','ABAB','ABBA','BAAB','BABA','BBAA'];
  let body=word(14,17,'完整順序',sea,'start')+word(221,17,'終值')+word(323,17,'路徑機率');
  orders.forEach((s,i)=>{
    const y=28+25*i,mem={},k=id==='M09C'?p[0]/10:.5;
    let value=id==='M09B'?p[1]:0;
    const chance=i===0||i===5?(1-k)/2:k/4;
    if(id==='M09B'&&p[0]===i)body+=box(4,y-3,382,23,'#ffdfad');
    [...s].forEach((owner,t)=>{
      const written=owner in mem;
      if(written)value=mem[owner]+1;else mem[owner]=value;
      body+=box(14+t*43,y,39,17,owner==='A'?'#d9f1e9':'#dcebff')+
        word(33+t*43,y+13,owner+(written?'寫':'讀'))
    });
    body+=word(221,y+13,value,i===0||i===5?sea:'#a4381e')+
      box(262,y+2,chance*158,13,'#86cec2',2)+word(378,y+13,fmt(100*chance)+'%','#214840','end')
  });
  return diagram('逐步抽樣下六種歷史的終值與各自機率',body,182)+
    `<small>${id==='M09B'?'橘底是選中的順序。機率採每步等機率選未完成工作。':'第二步換人的機率為 '+p[0]*10+'%。'}紅字是漏加的終值。</small>`
}
function histogram(seq,pick,caption){
  const max=Math.max(...seq,1e-15),gap=354/seq.length;
  return diagram(caption,line(18,140,373,140)+seq.map((v,i)=>{
    const h=103*v/max,x=19+gap*i;
    return box(x+2,140-h,gap-4,h,i===pick?sun:sea,2)+word(x+gap/2,158,i)+
      (v===0||v>=max*.002?word(x+gap/2,133-h,Number(v.toPrecision(2))):'')
  }).join(''),170)+`<small>${esc(caption)}。橘色為目前選擇，圖中文字採近似值。</small>`
}
function shortest([d,a],best){
  return diagram('直達與經 A 的費用比較，最低成本路徑以綠色標示',
    line(32,120,350,120,d===best?sea:dim,d===best?5:2)+
    line(32,120,191,30,d>=a+2?sea:dim,d>=a+2?5:2)+line(191,30,350,120,d>=a+2?sea:dim,d>=a+2?5:2)+
    [[32,120,'S'],[191,30,'A'],[350,120,'T']].map(([x,y,v])=>dot(x,y,15,'#193c42')+word(x,y+4,v,'white')).join('')+
    word(91,65,a+' 分')+word(289,65,'2 分')+word(191,141,d+' 分')+word(191,104,d===a+2?'兩路並列':d<a+2?'直達較短':'經 A 較短',sea),155)
}
function flow([d,k],cost){
  if(cost<0)return diagram('六人中有一人無法通行',
    times(6,i=>dot(56+56*i,36,16,i===5?sun:sea)+word(56+56*i,40,i+1,'white'))+
    word(196,83,'A 直送 2 人 ＋ B 入口 3 人 ＋ 轉運 0 人'),101)+
    '<small>只有 5 人能通過。B 出口還有位置，但入口最多 3 人，A 又無法轉運。</small>';
  let x=0,a=0;
  for(let i=0;i<=3;i++)for(let j=0;j<=k;j++)
    if(i>=j&&i-j<=2&&d>=i&&d-i<=3&&d-i+j<=4&&5*d+i-3*j===cost){a=i;x=j}
  let body='';
  const edge=(x1,y1,x2,y2,n,cap,cy)=>line(x1,y1,x2,y2,n?sea:dim,1+n*1.3)+word((x1+x2)/2,cy,n+'/'+cap,n===cap?'#ac461f':sea);
  body+=edge(32,86,196,24,a,3,40)+edge(32,86,196,148,d-a,3,138)+edge(196,24,360,86,a-x,2,40)+edge(196,148,360,86,d-a+x,4,138);
  body+=line(196,24,196,148,x?sea:dim,1+x*1.3)+word(220,90,x+'/'+k);
  [[32,86,'S'],[196,24,'A'],[196,148,'B'],[360,86,'T']].forEach(([x,y,v])=>body+=dot(x,y,15,'#183f42')+word(x,y+4,v,'white'));
  return diagram('從 S 向右送到 T，A 可向下轉運至 B，各邊標示流量與容量',body)+
    '<small>從左至右，A 可往下送到 B。分子是最優流量，分母是容量。</small>'
}
function weighted([k]){
  return diagram('舊版與新版兩層成功率的加權貢獻',
    [[.8,90,30,'舊版'],[k/10,95,35,'新版']].map(([w,a,b,name],i)=>{
      const y=16+47*i;
      return word(23,y+16,name)+box(48,y,285,24,'#e2ebe8')+
        box(48,y,2.85*w*a,24,sea,0)+box(48+2.85*w*a,y,2.85*(1-w)*b,24,sun,0)+word(362,y+16,fmt(w*a+(1-w)*b)+'%')
    }).join('')+word(196,112,'綠色為簡單題的成功占比，橘色為困難題的成功占比'),125)
}
function makeGraphic(u,setPoint,g=$('#special')){
  if(u.id==='M20D')return intervals(g,!!setPoint);
  const views={
    M23D:runOrder,M01D:pointStrip,M03C:binaryStrip,M05C:mergePaths,M09A:mergePaths,
    M09B:p=>crossing(u.id,p),M09C:p=>crossing(u.id,p),
    MR03:([n,t])=>histogram(Array.from({length:5},(_,j)=>valueAt(u,[n,j])),t,'各終值對應的歷史數'),
    M10A:shortest,MR04:flow,M13C:weighted,
    M18A:([k])=>histogram(u.grid,k,'三次投擲的正面數'),
    M18B:([a,k])=>histogram(Array.from({length:9},(_,i)=>valueAt(u,[a,i])),k,'八次試驗的成功次數與機率')
  };
  if(own(views,u.id))return {update(p,v){g.innerHTML=views[u.id](p,v)}}
  return workbench(g,u,setPoint)
}
function intervals(root,interactive){
  let seed=57,draw;
  root.innerHTML=interactive?'<div class="ci"></div><button class="link" id="rerun-ci">換一批 100 次抽樣</button>':'<div class="proof-ci"></div>';
  function normals(){
    let z=seed;
    const rand=()=>{z=(1664525*z+1013904223)>>>0;return (z+.5)/4294967296};
    return Array.from({length:100},()=>Math.sqrt(-2*Math.log(rand()))*Math.cos(2*Math.PI*rand()))
  }
  let centers=normals(),scale=6;
  draw=()=>{
    const h=1.96*scale/6,count=centers.filter(z=>Math.abs(z)<=h).length;
    const plot=centers.map((z,i)=>line(196+(z-h)*22,8+i*2.7,196+(z+h)*22,8+i*2.7,Math.abs(z)<=h?sea:'#cb4229',1.8)).join('');
    root.firstElementChild.innerHTML=diagram('100 組區間，紅線未涵蓋母體真值，直線為固定真平均',
      plot+line(196,1,196,280,'#152d3f',2)+word(196,298,'垂直線為真平均 · 橫軸以真實標準誤為單位'),310)+
      `<strong>這批有 ${count} / 100 條涵蓋真值</strong><small>　種子 ${seed}</small><p>每條的中心獨立模擬自標準化的樣本平均。滑動時只改區間寬度，紅線未涵蓋真值。</p>`
  };
  if(interactive)root.querySelector('#rerun-ci').onclick=()=>{seed+=37;centers=normals();draw()};
  return {update([s]){scale=s;draw()}}
}
function runOrder([k,h]){
  const body=times(10,i=>{
    const first=i<k,y=20+(i%5)*30,x=i<5?12:210;
    return box(x,y,54,22,first?'#dceff8':'#cef1de')+box(x+60,y,54,22,first?'#cef1de':'#dceff8')+
      word(x+27,y+15,first?'舊':'新')+word(x+87,y+15,first?'新':'舊')+
      word(x+147,y+15,(3+(first?h:-h))+' ms')
  });
  return diagram('十組測試的執行順序和舊減新量測差',body,173)+
    '<small>依順序分組展示。數值為每對的舊減新差，實驗時應打散排程。</small>'
}
