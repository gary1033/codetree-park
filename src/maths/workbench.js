// Custom geometric, time-domain and distribution displays. All edits return
// through the same range-checked sample setter as the HTML inputs.
function workbench(g,u,setPoint){
  const id=u.id;
  const ink='#1e3853',teal=sea,orange='#cc592d',sky='#4077c3',pale='#d6e7e0';
  const list=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const xy=(x,y)=>'('+pretty(x)+', '+pretty(y)+')';
  const pretty=x=>Number((Math.abs(x)<1e-12?0:x).toPrecision(5)).toString().replace('-','−');
  const curve=(points,c=teal,w=2.5,dash='')=>`<polyline points="${points.map(a=>a.map(z=>z.toFixed(2)).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-dasharray="${dash}"/>`;
  const disk=(x,y,r,c=teal,fill='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${c}" stroke-width="1.7"/>`;
  const legend=(items,info='')=>`<small>${items.map(([t,c])=>`<span class="swatch" style="--color:${c}">${esc(t)}</span>`).join('')}${info?'<br>'+esc(info):''}</small>`;
  const detail=s=>`<small>${esc(s)}</small>`;
  function traces(series,focus,info,labels=['起點','終點'],include=[0]){
    const values=series.flatMap(s=>s[2]).concat(include);
    let lo=Math.min(...values),hi=Math.max(...values);
    if(hi===lo){hi++;lo--}
    const y=v=>146-(v-lo)/(hi-lo)*124;
    const x=(i,n)=>72+i*300/Math.max(1,n-1);
    let body=[lo,hi].map(v=>line(72,y(v),373,y(v),pale,1.5)+word(65,y(v)+4,Number(v.toPrecision(3)),ink,'end')).join('');
    if(lo<0&&hi>0){
      body+=line(72,y(0),373,y(0),'#aec5c1',1);
      if(Math.min(y(lo)-y(0),y(0)-y(hi))>=17)body+=word(65,y(0)+4,'0',ink,'end')
    }
    for(const [,c,a,dash] of series){
      const pts=a.map((v,i)=>[x(i,a.length),y(v)]);
      body+=curve(pts,c,dash?1.8:2.5,dash);
      if(!dash&&a.length<=34)body+=pts.map(([X,Y])=>dot(X,Y,2.7,c)).join('');
      if(focus>=0&&focus<a.length&&!dash)body+=disk(...pts[focus],4.5,ink,c)
    }
    body+=word(72,168,labels[0],ink,'start')+word(373,168,labels[1],ink,'end');
    return diagram(series.map(s=>s[0]).join('、')+'的變化曲線',body,177)+legend(series,info)
  }
  const sweep=(p,i,n,start=u.params[i].lo)=>{
    if(start<u.params[i].lo||start+n-1>u.params[i].hi)throw RangeError(u.id+' figure axis '+i);
    return list(n,j=>{const q=p.slice();q[i]=start+j;return valueAt(u,q)})
  };
  function plane(scale=10,ox=196,oy=135,maxX=17,maxY=12,showAxes=true){
    const screen=([x,y])=>[ox+x*scale,oy-y*scale];
    const mark=(a,c=teal,r=5)=>dot(...screen(a),r,c);
    const seg=(a,b,c=teal,w=2.5)=>line(...screen(a),...screen(b),c,w);
    const path=(a,c=teal,w=2.5,dash)=>curve(a.map(screen),c,w,dash);
    const arrow=(a,b,c=teal)=>{
      const [x,y]=screen(b),[ax,ay]=screen(a),angle=Math.atan2(y-ay,x-ax);
      if(Math.hypot(x-ax,y-ay)<6)return mark(b,c,3.5);
      const wing=t=>[x-10*Math.cos(angle+t),y-10*Math.sin(angle+t)];
      return seg(a,b,c,3)+curve([wing(-.48),[x,y],wing(.48)],c,3)
    };
    let grid='';
    for(let i=-maxX;i<=maxX;i++)if(i)grid+=seg([i,-maxY],[i,maxY],pale,.7);
    for(let i=-maxY;i<=maxY;i++)if(i)grid+=seg([-maxX,i],[maxX,i],pale,.7);
    grid+=seg([-maxX,0],[maxX,0],dim,1.5)+seg([0,-maxY],[0,maxY],dim,1.5);
    const axes=word(ox+maxX*scale+10,oy+4,'x')+word(ox,Math.max(14,oy-maxY*scale-5),'y');
    return {screen,mark,seg,path,arrow,grid:showAxes?grid+axes:grid,scale,ox,oy}
  }
  function drawing(p,v){
    const [x,y,k]=p,O=[0,0],P=[x,y];
    if(id==='M39C'){
      const at=([a,b])=>[124+a*24,199-b*24];
      const polygon=[[0,0],[6,0],[6,2],[2,2],[2,6],[0,6],[0,0]];
      return diagram('凹形園區、查詢點和向右的射線',
        times(11,i=>line(...at([i-2,-2]),...at([i-2,8]),pale,1)+line(...at([-2,i-2]),...at([8,i-2]),pale,1))+
        `<polygon points="${polygon.map(at).map(a=>a.join(',')).join(' ')}" fill="#a9e6d5" stroke="#127367" stroke-width="2"/>`+
        line(...at(P),366,at(P)[1],orange)+dot(...at(P),6,ink)+word(196,271,xy(x,y)+'  在'+['區域外','內部','邊界上'][v]),281)+detail('拖動深色點，或按方向鍵。觀察向右射線和邊界的交點。')
    }
    const f=plane(...(id==='M37C'||id==='M37D'?[11,183,135,15,10]:[10,196,134,17,12]));
    const {screen,mark,seg,path,arrow,grid}=f;
    let body=grid,info='';
    if(id==='M40B'){
      const foot=[3*v/5,4*v/5];
      body+=path([[-8.25,-11],[8.25,11]],sky,1.8,'6 4')+
        path([P,foot],orange,2,'4 3')+arrow(O,P,ink)+arrow(O,foot,teal)+mark(foot,teal,4);
      info='藍虛線為軌道，綠色投影終點 '+xy(...foot)+'，橘色是垂直分量。'
    }else if(id==='M40C'){
      const t=(2*x+y)/5,foot=[2*t,t];
      body+=path([[-17,-8.5],[17,8.5]],sky,2)+arrow(O,P,ink)+path([foot,P],orange,2,'5 4')+mark(foot,teal);
      info='垂足 '+xy(...foot)+'，橘色殘差 '+xy(x-foot[0],y-foot[1])+'。'
    }else if(id==='M37C'||id==='M37D'){
      const isLine=id==='M37C',foot=isLine?[4*v,2*v]:v<=4?[v,0]:[4,v-4];
      body+=path(isLine?[O,[4,2]]:[O,[4,0],[4,3]],teal,4)+path([P,foot],orange,2,'5 4')+mark(foot,teal);
      info='綠色是步道，最近點 '+xy(...foot)+'。'
    }else if(id==='M39A'){
      const A=[1,1],B=[5,3],poly=[A,B,[x+4,y+2],P];
      body+=`<polygon fill="${v>=0?'#bfe8d7':'#ffe2c0'}" fill-opacity=".74" points="${poly.map(screen).map(a=>a.join(',')).join(' ')}"/>`+path([...poly,A],teal,2)+arrow(A,B,ink)+arrow(A,P,orange);
      info='由 (1,1) 朝 (5,3) 看，查詢點'+(v===0?'共線':v>0?'在左側':'在右側')+'。'
    }else if(id==='M39B'){
      body+=disk(...screen([4,0]),20,teal,'#c7f3e8')+arrow(P,[16,y],ink);
      if(Math.abs(y)<=2){
        const r=Math.sqrt(4-y*y);
        for(const a of new Set([4-r,4+r]))if(a>=x)body+=mark([a,y],teal,5)
      }
      info='綠色是前方交點，含出發點。'
    }else if(id==='M37A'||id==='M37B'){
      const A=id==='M37B'?O:[2,1];
      body+=path([A,[x,A[1]],P],ink,2.4,'4 3')+seg(A,P,teal)+mark(A,teal,4);
      info='綠色直線距離 '+pretty(Math.hypot(x-A[0],y-A[1]))+'，折線距離 '+(Math.abs(x-A[0])+Math.abs(y-A[1]))+'。'
    }
    return diagram('座標平面上的位置及對應幾何關係',body+mark(P,orange,6)+word(196,266,'輸入點 '+xy(x,y),ink),278)+
      detail(info+'拖動橘點，或使用方向鍵。')
  }
  const dragging=['M37A','M37B','M37C','M37D','M39A','M39B','M39C','M40B','M40C'];
  if(dragging.includes(id)){
    if(!setPoint)return {update(p,v){g.innerHTML=drawing(p,v).replace(/拖動[^<]*/g,'')}};
    g.innerHTML='<div class="drag-canvas" role="group" tabindex="0" aria-label="拖動座標，亦可用方向鍵或下方滑桿調整"></div>';
    const canvas=g.firstElementChild;
    const [sx,sy,scale]=id==='M39C'?[124,199,24]:id==='M37C'||id==='M37D'?[183,135,11]:[196,134,10];
    let cursor=null,p=[];
    function move(x,y){
      const next=[x,y].map((v,i)=>Math.min(u.params[i].hi,Math.max(u.params[i].lo,Math.round(v))));
      if(next.some((a,i)=>a!==p[i]))setPoint(next)
    }
    function shift(e){
      if(e.pointerId!==cursor)return;
      const rect=canvas.querySelector('svg').getBoundingClientRect();
      const X=(e.clientX-rect.left)*392/rect.width,Y=(e.clientY-rect.top)*392/rect.width;
      move((X-sx)/scale,(sy-Y)/scale)
    }
    canvas.onpointerdown=e=>{
      if(e.button!==0||cursor!=null)return;
      cursor=e.pointerId;canvas.setPointerCapture(cursor);shift(e)
    };
    canvas.onpointermove=shift;
    canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=e=>{if(cursor===e.pointerId)cursor=null};
    canvas.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key))return;
      e.preventDefault();
      move(p[0]+(e.key==='ArrowRight')-(e.key==='ArrowLeft'),p[1]+(e.key==='ArrowUp')-(e.key==='ArrowDown'))
    };
    return {update(next,v){p=next;canvas.innerHTML=drawing(p,v)}}
  }
function polar(p){
    const [a,b,k]=p,A=[0,0];
    const angle=({M38B:b/180,M38C:k/12,M38D:a/6+b/30,M41B:b/12,M41D:k/12,MR13:a/12})[id]*Math.PI;
    const c=Math.cos(angle),s=Math.sin(angle);
    const rot=([x,y])=>[x*c-y*s,x*s+y*c];
    const offset=id==='M41D'?[10,3]:id==='M38D'?[0,12]:A;
    const orig=id==='M41D'?[a-10,b-3]:id==='M38B'?[a,0]:id==='M38D'?[10,0]:[a,b];
    const end=rot(orig),size=id==='M41B'?10.5:id==='MR13'?11:Math.max(4,Math.hypot(...orig)+1);
    const view=plane(106/size,196,125,Math.floor(size*1.57),Math.floor(size),id!=='M38D');
    const {grid,screen,seg,arrow,mark,path,scale}=view;
    let body=grid,info='';
    if(id==='MR13'){
      const tip=rot([b,0]),v=valueAt(u,p);
      body+=disk(...screen([4,0]),2*scale,teal,'#aee8d6')+seg(A,tip,orange,3.4)+mark(tip,orange)+mark(A,ink);
      if(v!==-1)body+=mark(rot([v,0]),ink,5);
      info=15*a+'° · '+(v===-1?'未命中':'最近交點 '+xy(...rot([v,0])));
    }else if(id==='M41B'){
      const right=rot([2*a,1]),left=rot([2,1]);left[0]*=a;
      body+=path([A,[2*a,1],right],teal,1.4,'4 4')+path([A,rot([2,1]),left],orange,1.4,'4 4')+
        arrow(A,right,teal)+arrow(A,left,orange)+mark(right,teal,5)+mark(left,orange,3);
      info='先伸後轉 '+xy(...right)+' · 先轉後伸 '+xy(...left);
      return diagram('依兩種次序對向量套用旋轉和伸縮',body,245)+legend([['先伸後轉',teal],['先轉後伸',orange]],info)
    }else{
      const R=Math.hypot(...orig);
      body+=disk(...screen(A),R*scale,'#6eaa9c');
      if(id==='M38D'){
        const [X,Y]=screen(end);
        const y0=screen([0,-12])[1];
        body+=line(339,y0,339,20,dim,1.5)+
          [2,12,22].map(h=>{
            const ht=screen([0,h-12])[1];
            return line(334,ht,344,ht,ink,1.4)+word(350,ht+4,h+' m',ink,'start')
          }).join('')+line(339,y0,339,Y,orange,3.4)+dot(339,Y,4.5,orange)+
          curve([[X,Y],[338,Y]],orange,1.6,'4 4');
        body+=seg([-4,-12],A,ink,3)+seg([4,-12],A,ink,3)+seg([-7,-12],[7,-12],ink,2);
        body+=times(12,j=>{
          const theta=angle+(j-a)*Math.PI/6,seat=[10*Math.cos(theta),10*Math.sin(theta)];
          const [x,y]=screen(seat);
          return seg(A,seat,'#89b4a8',1)+box(x-8,y-6,16,15,j===a?orange:teal,3)+word(x,y+5,j,'#fff')
        })
      }else body+=arrow(A,orig,dim);
      if(id==='M38D')body+=seg(A,end.map(x=>x*.86),orange,2.6)+mark(A,ink,3.6);
      else body+=path([A,[end[0],0],end],orange,1.7,'4 4')+arrow(A,end,ink)+mark(A,ink,3.6);
      if(id!=='M38D')body+=mark(end,orange,5);
      info='中心 '+xy(...offset)+' · 旋轉後 '+xy(end[0]+offset[0],end[1]+offset[1]);
      if(id==='M38D')info+='。橘色標尺從地面量到第 '+a+' 號座艙，高 '+pretty(12+end[1])+' 公尺。'
    }
    return diagram('繞指定中心旋轉的軌跡',body,253)+detail(info)
  }
  function tangents([t,k]){
    const h=1/k;
    // Translate the origin to (t,t²) and retain enough vertical range for the secant.
    const X=x=>38+121*(x+1.3),Y=y=>113-y*(74/(1.7*(2*t+1.7)));
    const draw=(fn,c,w,d)=>curve(list(81,i=>{const z=-1.3+2.9*i/80;return [X(z),Y(fn(z))]}),c,w,d);
    return diagram('綠色為位置函數，虛線為切線，橘線連接兩個取樣點',
      line(38,Y(0),386,Y(0),pale)+line(X(0),20,X(0),196,pale)+draw(z=>z*(2*t+z),teal,3)+
      draw(z=>2*t*z,ink,2.3,'6 4')+draw(z=>(2*t+h)*z,orange,1.8)+
      dot(X(0),Y(0),4,ink)+dot(X(h),Y(h*(2*t+h)),4.5,orange)+
      word(18,18,'t = '+t+' 秒',ink,'start')+word(195,206,'間隔 '+pretty(h)+' 秒，斜率差 '+pretty(h)),215)+
      legend([['位置',teal],['切線',ink],['割線',orange]],'以選定的時刻為中心，向左右延伸模型。')
  }
  function rectangles([t,n],answer){
    return diagram('左端取樣的矩形面積逐漸逼近整個三角形',line(35,141,373,141)+line(35,15,35,141)+
      times(n,i=>box(35+i*333/n,141-116*i/n,Math.max(1,333/n-.5),116*i/n,'#81d4c3',.4))+
      line(35,141,368,25,orange,2.3)+word(17,26,2*t)+word(35,160,'0')+word(368,160,t+' 秒'),172)+
      detail('綠色面積 '+pretty(answer)+'，橘線下的面積 '+t*t+'。少算了 '+pretty(t*t-answer)+' 公尺。')
  }
  function soft([a,b,c]){
    const weights=[0,b,c].map(n=>Math.exp(n-Math.max(0,b,c)));
    const sum=weights.reduce((r,i)=>r+i,0);
    return diagram('三類經過共同位移後的正規化比例',weights.map((x,j)=>{
      const y=13+j*42;
      return word(53,y+16,a*500+[0,b,c][j],ink,'end')+box(65,y,238,22,pale)+
        box(65,y,238*x/sum,22,j?teal:orange)+word(384,y+16,pretty(x/sum*100)+'%',ink,'end')
    }).join('')+line(65,148,303,148,pale,3)+times(7,i=>line(65+i*238/6,142,65+i*238/6,154,dim,1))+
      dot(184+a*238/6,148,5,ink)+word(184,173,'共同基準 '+500*a),186)+detail('左側是原分數。三個權重同除以總和，橘色為第一類。')
  }
  function quantize([e,k],v){
    const gap=2**(e-23),step=Math.max(1,gap),limit=Math.max(32,gap);
    const X=x=>24+340*x/limit;
    return diagram('浮點數在基準值以上的格點，對照想要及實際的增量',
      line(24,64,364,64)+times(Math.floor(limit/step)+1,i=>line(X(i*step),58,X(i*step),70,ink,1.2))+
      line(X(k),34,X(k),64,orange)+dot(X(k),64,6,orange)+word(196,18,'想增加 '+k+'，往上的格距為 '+pretty(gap),ink)+
      line(X(v),74,X(v),100,teal)+dot(X(v),74,4.5,teal)+word(196,119,'實際增加 '+v+' · 格線從 0 到 '+limit,teal),128)+
      detail(gap<1?'為避免刻度重疊，圖上只標整數位置。':'橘色為理想增量，綠色為單精度捨入後的結果。')
  }
  function stairs([k,n]){
    const seq=sweep([k,n],1,17);
    return traces([['xₙ',teal,seq],['零點',ink,list(17,()=>0),'5 4']],n,
      '學習率 '+pretty(k/20)+' · 每步乘 '+pretty(1-k/10)+' · 第 '+n+' 步的損失 '+pretty(seq[n]**2),['第 0 步','第 16 步'])
  }
  function convex([a,b,k]){
    const X=x=>196+x*16, Y=y=>158-1.33*y;
    const t=k/10,z=(1-t)*a+t*b,h=(1-t)*a*a+t*b*b;
    return diagram('拋物線上兩端點與弦的內插落差',
      curve(list(101,i=>{const x=i/5-10;return [X(x),Y(x*x)]}),teal,2.5)+
      line(X(a),Y(a*a),X(b),Y(b*b),ink,2.2)+line(X(z),Y(h),X(z),Y(z*z),orange,3)+dot(X(z),Y(h),5,orange)+dot(X(z),Y(z*z),4,teal),175)+
      legend([['曲線',teal],['弦',ink],['差距',orange]],'內插點 x = '+pretty(z))
  }
  function matrix([a,b],error){
    const m=(a+b)/2;
    const draw=(seq,x,title)=>word(x+57,21,title)+seq.map((v,i)=>{
      const bg=title==='殘差'?(v<0?'#ffdcc0':v>0?'#9de1d3':pale):'hsl(190 20% '+(9+v*.87)+'%)';
      return box(x+(i%2)*54,30+54*Math.floor(i/2),52,52,bg,4)+word(x+26+(i%2)*54,61+54*Math.floor(i/2),v,v<45&&title!=='殘差'?'white':ink)
    }).join('');
    return diagram('灰階像素、秩一重建與帶正負的像素殘差',
      draw([a,b,b,a],9,'原圖')+draw([m,m,m,m],143,'重建')+draw([a-m,b-m,b-m,a-m],275,'殘差'),146)+detail('每個像素平均的平方誤差 '+pretty(error/4))
  }
function pcm([a,b],v){
    const s=94/Math.max(a,b),x=i=>196+i*s,y=i=>112-i*s;
    const points=[[a,a],[-a,-a],[b,-b],[-b,b]];
    const sign=a>=b?1:-1;
    return diagram('中心化資料點到第一主方向的正交投影',
      line(x(-100/s),y(-sign*100/s),x(100/s),y(sign*100/s),teal,3)+points.map(([i,j])=>{
        const t=(i+sign*j)/2;
        return line(x(i),y(j),x(t),y(t),orange,2.1)+dot(x(t),y(t),4,teal)+dot(x(i),y(j),6,ink)
      }).join(''),223)+legend([['原資料',ink],['保留方向',teal],['重建誤差',orange]],
      a===b?'兩個方向並列，圖中選同號軸。':'保留 '+pretty(v*100)+'% 變異。平均重建平方誤差為 '+Math.min(a*a,b*b)+'。')
  }
  function heat([k,n]){
    const r=k/10,all=[[0,0,100,0,0]];
    for(let j=0;j<n;j++){
      const prev=all[j];
      all.push(prev.map((v,i)=>i===0||i===4?0:r*(prev[i-1]+prev[i+1])+(1-2*r)*v))
    }
    const sample=all[n];
    const strip=a=>a.map((v,i)=>box(25+69*i,15,66,36,v<0?'#214e9c':v>100?'#b02e25':'hsl('+(170-150*v/100)+' 68% 77%)',5)+word(58+69*i,37,Number(v.toPrecision(3)),v<0||v>100?'white':ink)).join('');
    return diagram('金屬棒五個格點目前的相對溫度',strip(sample),59)+
      traces([['中心格',teal,all.map(v=>v[2])],['鄰格',orange,all.map(v=>v[1])]],n,
       '第 '+n+' 輪 · '+(r>.5?'失去上下界保證，深藍表示低於 0，深紅表示高於 100。':'非負加權平均，所有格子維持在 0 到 100。'),['初始','目前'],[0,100])
  }
  function fourier(p){
    const leak=id==='M46D',n=leak?16:8,[a,b,k]=p;
    const seq=list(n,i=>{
      const theta=2*Math.PI*i/n;
      return leak?Math.cos(theta*a/2):a*Math.cos(theta)+b*Math.sin(theta)
    });
    const vals=leak?sweep(p,1,9):[0,...sweep(p,2,3),0];
    return traces([['時域樣本',teal,seq]],-1,'每個點是一個取樣時刻。',['n = 0','n = '+(n-1)])+
      histogram(vals.map(v=>Math.abs(v)<1e-11?0:v),leak?b:k,'單邊頻率格與振幅')
  }
  function sampling([f,v]){
    const fs=id==='M46A'?16:v,count=id==='M46A'?32:fs;
    const duration=count/fs,X=i=>20+350*i/count,Y=v=>97-66*v;
    const raw=i=>Math.cos(2*Math.PI*f*i/fs);
    const n=Math.max(300,18*f*duration);
    const wave=curve(list(n+1,i=>[X(i*count/n),Y(raw(i*count/n))]),teal,1.7);
    const alias=id==='M46B'?curve(list(280,i=>[X(i*count/279),Y(Math.cos(2*Math.PI*valueAt(u,[f,v])*duration*i/279))]),orange,2,'5 4'):'';
    return diagram('實際的連續波與取樣到的離散數值',line(20,97,370,97,pale,2)+wave+alias+
      times(count+1,i=>dot(X(i),Y(raw(i)),i===v&&!alias?5.5:3.3,i===v&&!alias?orange:ink))+
      word(20,184,'0 秒',ink,'start')+word(370,184,duration+' 秒',ink,'end'),194)+
      legend([['連續波',teal],['樣本',ink],[alias?'同樣本的低頻波':'目前樣本',orange]])
  }
  function control([k,d,m]){
    const raw=[],filtered=[],pos=[0],ideal=[8];
    for(let n=0;n<16;n++){
      raw.push(pos[n]+(n%2===0?d:-d));
      filtered.push(m&&n>0?(raw[n]+raw[n-1])/2:raw[n]);
      pos.push(pos[n]+k/10*(8-filtered[n]));ideal.push(8)
    }
    return traces([['目標',ink,ideal,'5 4'],['更新前量測',orange,raw.concat([pos[16]+d])],['真位置',teal,pos]],-1,
      '真位置由第 1 格開始計分。最大絕對偏差 '+pretty(Math.max(...pos.slice(1).map(x=>Math.abs(8-x))))+'。',['起點','第 16 步'])
  }
  function playTime(p){
    const n=p[1];
    if(id==='M45D'){
      const a=[['顯式',orange,sweep([0,n],1,301)],['半隱式',teal,sweep([1,n],1,301)]];
      const subset=a.map(([name,c,seq])=>[name,c,seq.slice(0,n+1)]);
      return traces(subset,n,'目前讀值對應'+a[p[0]][0]+'。兩種都從倍率 1 開始。',['0','n = '+n])
    }
    if(id==='M45B')return traces([['歐拉',orange,sweep(p,1,21)],['解析解',teal,list(21,i=>Math.exp(-.2*p[0]*i))]],n,'每格 '+pretty(p[0]/10)+' 時間單位。',['0','第 20 步']);
    if(id==='M45A'){
      const n=p[0];
      return traces([['顯式歐拉',teal,list(n+1,i=>i*(i-1)/n**2)],['真實位置',ink,list(n+1,i=>(i/n)**2),'4 2'],['先更新速度',orange,list(n+1,i=>i*(i+1)/n**2)]],n,'三條曲線都用相同的一秒，更新順序改變估計方向。',['0 秒','1 秒'])
    }
    if(id==='M47D')return traces([['平滑後',teal,sweep(p,1,51)],['目標',ink,list(51,()=>10),'5 4']],n,'每次保留 '+(10-p[0])*10+'% 舊誤差。',['0','第 50 步']);
    const size=u.params[1].hi+1;
    return traces([['位置',teal,sweep(p,1,size)],['目標',ink,list(size,()=>8),'5 4']],n,
      '第 '+n+' 步，追蹤誤差 '+pretty(8-valueAt(u,p))+'。',['0','第 '+(size-1)+' 步'])
  }
  const viewers={
    MR09:[soft,1],M28A:[tangents,1],M29A:[rectangles,1],
    M31B:[quantize,1],M34B:[convex,2],M35B:[stairs,1],
    M38B:[polar,1],M38C:[polar,2],M38D:[polar,1],MR13:[polar,0],
    M41B:[polar,1],M41D:[polar,2],M42D:[matrix,1],MR14:[pcm,0],
    M45A:[playTime,0],M45B:[playTime,1],M45D:[playTime,1],MR15:[heat,1],
    M46A:[sampling,1],M46B:[sampling,0],M46C:[fourier,2],M46D:[fourier,0],
    M47D:[playTime,1],M48A:[playTime,1],M48B:[playTime,1],M48C:[playTime,1],MR16:[control,0]
  };
  // @FIGURES@
  if(own(viewers,id)){
    const [render,animate,probe]=viewers[id];
    if(!probe)return {animate,update(p,v){g.innerHTML=render(p,v)}};
    // A second, independent scale illustrates a limit without changing the program inputs.
    const {name,key,values}=probe;
    const step=Number(g.closest('[data-page]')?.dataset.page);
    const begin=probe.steps[step]??0,initialFill=probe.fillAt===step;
    let row=begin,current,result,filled=initialFill;
    g.innerHTML=`<div class="probe-plot"></div>
      <div class="probe-strip" role="group" aria-label="${esc(name)}">
        <span>${esc(name)} ${typeset(key)}</span>
        ${values.map((h,n)=>`<button type="button" data-probe="${n}" aria-pressed="${n===begin}">${h}</button>`).join('')}
      </div>
      ${probe.fillAt!=null?`<div class="probe-strip" role="group" aria-label="缺口處的定義">
        <span>切換函數</span>
        <button type="button" data-fill="0">原函數</button>
        <button type="button" data-fill="1">補點後</button>
      </div>`:''}`;
    const switches=[...g.querySelectorAll('[data-fill]')];
    const choices=[...g.querySelectorAll('[data-probe]')];
    function paint(){
      g.firstElementChild.innerHTML=render(current,result,values[row],filled);
      switches.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(Boolean(j)===filled)));
      choices.forEach((btn,j)=>btn.setAttribute('aria-pressed',String(j===row)))
    }
    choices.forEach((btn,j)=>btn.onclick=()=>{
      row=j;paint()
    });
    switches.forEach((btn,j)=>btn.onclick=()=>{filled=Boolean(j);paint()});
    return {animate,
      update(p,v){current=p;result=v;paint()},
      snapshot:()=>({row,filled}),
      restore(settings){row=settings.row;filled=settings.filled;paint()},
      describe:()=>name+' '+values[row]+(switches.length?'，'+(filled?'補點後':'原函數'):''),
      adjusted:()=>row!==begin||filled!==initialFill,
      reset(){row=begin;filled=initialFill;paint()},
      original:()=>name+' '+values[begin]+(switches.length?'，'+(initialFill?'補點後':'原函數'):'')
    }
  }
}
