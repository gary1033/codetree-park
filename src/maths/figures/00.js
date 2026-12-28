// Helpers local to the current lesson. Colors supplement the labels and exact values below the picture.
const muted='#d9e6e5',cream='#fff0cc',violet='#8058ab';
const panel=(title,body,h,info='')=>diagram(title,body,h)+(info?detail(info):'');
const center=(y,s,c=ink)=>word(196,y,s,c);
const tile=(x,y,w,h,s,c=teal,textColor='white')=>box(x,y,w,h,c,5)+word(x+w/2,y+h/2+4,s,textColor);
function tape(n,y,color,x=12,w=368,h=18){
  if(!n)return word(x+w/2,y+h/2+4,'空',dim);
  const dx=w/n;
  return times(n,i=>box(x+dx*i,y,Math.max(.5,dx-Math.min(3,dx*.18)),h,color(i),Math.min(3,dx/5)))
}
function tiles(nx,ny,color,width=170,ox=196,oy=8,maxSide=20){
  if(!nx||!ny)return word(ox,oy+width/2,'空集合',dim);
  const h=Math.min(maxSide,width/Math.max(nx,ny));
  return times(ny,j=>tape(nx,oy+(width-ny*h)/2+h*j,i=>color(i,j),ox-nx*h/2,nx*h,h-Math.min(2,h*.17)))
}
function meter(rows,info='',limit=0){
  const max=Math.max(limit,...rows.map(r=>r[1]),0),min=Math.min(0,...rows.map(r=>r[1]));
  const x=t=>104+186*(t-min)/(max-min||1),h=rows.length*34+10;
  let body=rows.map(([label,v,c=teal,show],i)=>{
    const y=i*34+15;
    return word(6,y+5,label,ink,'start')+box(104,y-8,186,16,pale,3)+
      box(Math.min(x(v),x(0)),y-8,Math.abs(x(v)-x(0)),16,c,3)+word(386,y+5,show??pretty(v),ink,'end')
  }).join('');
  if(min<0)body+=line(x(0),3,x(0),h-8,ink,1.2);
  return panel(rows.map(r=>r[0]+' '+(r[3]??pretty(r[1]))).join('、'),body,h,info)
}
function rack(steps,info='',join='→'){
  const w=366/steps.length;
  return panel('分步計算',steps.map(([label,s,c=teal],i)=>{
    const x=13+i*w;
    return word(x+w/2,21,label,ink)+tile(x+9,34,w-18,38,s,c)+(i?word(x,58,join,ink):'')
  }).join(''),87,info)
}
function columns(labels,values,chosen,info='',colors=[],show=true){
  const high=Math.max(0,...values),low=Math.min(0,...values),w=366/values.length;
  const y=v=>132-104*(v-low)/(high-low||1);
  const body=values.map((v,i)=>{
    const x=13+w*(i+.5),c=colors[i]||(i===chosen?orange:teal);
    return (i===chosen?box(x-w*.49,5,w*.98,156,cream):'')+
      box(x-w*.37,Math.min(y(0),y(v)),w*.74,Math.max(1,Math.abs(y(v)-y(0))),c,2)+
      (show?word(x,y(v)+(v>=0?-7:13),pretty(v),ink):'')+word(x,166,labels[i],ink)
  }).join('');
  return panel('依類別比較各個數值',body+line(10,y(0),381,y(0),dim,1.3),178,info)
}
function barsAt(start,end,values,i,info){
  const n=end-start+1;
  return columns(list(n,j=>n<13||j%Math.ceil(n/10)===0?start+j:''),values,i-start,info,[],n<=8)
}
function choose(n,k){
  if(n<0||k<0||k>n)return 0;
  let r=1;
  for(let i=1;i<=Math.min(k,n-k);i++)r=r*(n-i+1)/i;
  return Math.round(r)
}
function gcd(x,y){while(y){const r=x%y;x=y;y=r}return Math.abs(x)}
function needle(x,y,c=orange,h=24){return line(x,y-h,x,y,c,2)+dot(x,y,4,c)}
function figure(id,draw,axis=0,probe=null){
  if(own(viewers,id))throw Error('duplicate figure '+id);
  viewers[id]=[draw,axis,probe]
}
function blend(a,b,A,B,v,title){
  const x=n=>32+328*(n-Math.min(A,B))/Math.abs(B-A);
  return diagram(title,tape(a+b,15,i=>i<a?sky:teal,30,332)+
    word(34,56,'A　'+a+' 筆',ink,'start')+word(358,56,'B　'+b+' 筆',ink,'end')+
    line(32,98,360,98,dim)+dot(x(A),98,6,sky)+dot(x(B),98,6,teal)+needle(x(v),98,orange,18)+
    word(x(A),122,A,sky)+word(x(B),122,B,teal)+center(78,'平均 '+pretty(v),ink),135)+
    legend([['A',sky],['B',teal],['總平均',orange]],'每格是一筆資料。增加一方的筆數，就把總平均往那一端拉。')
}
function fraction(n,d,y,caption,c=teal,start=26,w=340){
  return box(start,y,w,20,muted)+box(start,y,w*n/d,20,c)+word(start,y+42,caption,ink,'start')+
    word(start+w,y+42,pretty(100*n/d)+'%',c,'end')
}
function intervalView(mu,h,extent,info,threshold=null){
  const x=n=>196+155*(n-mu)/extent;
  const plot=line(19,83,373,83,dim,1.5)+line(x(mu-h),83,x(mu+h),83,teal,5)+
    [mu-h,mu+h].map((n,i)=>line(x(n),73,x(n),93,teal)+word(x(n),115,pretty(n),ink,i?'start':'end')).join('')+
    dot(196,83,5,ink)+center(30,'中心 '+pretty(mu)+'　·　半寬 '+pretty(h))+
    (threshold!==null?line(x(threshold),59,x(threshold),102,orange,2.2)+word(x(threshold),52,'門檻 '+threshold,orange):'');
  return panel('中心與兩側等寬的區間',plot,132,info)
}
function pinSample(values,mu,scale,info){
  const x=t=>196+(t-mu)*150/scale;
  const count={};
  return panel('各次觀測與平均值',line(17,101,375,101)+line(196,26,196,114,orange,2)+
    values.map(t=>{const n=count[t]||0;count[t]=n+1;return dot(x(t),81-19*n,5.5,teal)}).join('')+
    Object.keys(count).map(k=>word(x(+k),126,k,ink,+k===mu?'middle':+k<mu?'end':'start')).join('')+center(18,'中心 '+pretty(mu)),139,info)
}
