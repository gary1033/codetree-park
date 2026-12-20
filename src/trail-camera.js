// Continuous camera in world units. Signs remain native buttons for readable type,
// browser focus, and labelled touch targets even on high-density mobile screens.
function TrailCamera(el,graph,initial,cleanup){
  const {clamp}=ParkArt;
  const {round,min,max,abs,hypot}=Math;
  const canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const mini=$('#trail-mini canvas'),bar=mini.getContext('2d',{alpha:false});
  const signs=[...el.querySelectorAll('.trail-sign')].map(b=>[b,graph.by.get(b.dataset.node)]);
  const {left,right,top,bottom}=graph.bounds;
  const paint=TrailArt.scene(graph);
  let selected=initial,w=0,h=0,z=1,x=0,y=0,anim=null,grab=false,suppress=0;
  let area,miniLayout,screenKey,signKey,sizeKey,obstacles=[];
  const abort=new AbortController(),opts={signal:abort.signal};
  const pointers=new Map();
  const baseSize=()=>w<500?.84:w<720?.92:w>1150?1.1:1;
  const point=(u,v,element=el)=>{
    const b=element.getBoundingClientRect();
    return {x:u-b.left,y:v-b.top}
  };
  function limits(cx,cy){
    const vw=w/z,vh=h/z;
    const low=left-16,high=right+24-vw;
    const minY=top-min(230,vh*.43),maxY=bottom+min(230,vh*.45)-vh;
    return {x:high<low?(left+right-vw)*.5:clamp(cx,low,high),y:minY>maxY?(top+bottom-vh)*.5:clamp(cy,minY,maxY)}
  }
  function center(c){
    const n=graph.by.get(c);
    return limits(n.x-w*.48/z,n.y-(h*.5+19)/z)
  }
  function position(left,top){({x,y}=limits(left,top))}
  function prepared(){
    const width=mini.clientWidth,height=mini.clientHeight;
    if(!width||!height)return;
    const ratio=min(2,window.devicePixelRatio||1);
    mini.width=round(width*ratio);mini.height=round(height*ratio);
    area=document.createElement('canvas');area.width=mini.width;area.height=mini.height;
    const pen=area.getContext('2d'),margin=11;
    pen.scale(ratio,ratio);pen.fillStyle='#18384c';pen.fillRect(0,0,width,height);
    const sx=(width-2*margin)/(right-left),sy=(height-12)/max(600,bottom-top);
    const x0=margin-left*sx,y0=height*.5-(bottom+top)*.5*sy;
    const X=u=>x0+u*sx,Y=v=>y0+v*sy;
    miniLayout={X,Y,sx,sy,x0,y0,width,height,ratio};
    pen.lineWidth=1;pen.strokeStyle='#8eb4ad';
    pen.beginPath();
    for(const {rail} of graph.roads){
      const [a,b]=rail.at(0);pen.moveTo(X(a),Y(b));
      for(let s=12;s<rail.length;s+=12){const [u,v]=rail.at(s);pen.lineTo(X(u),Y(v))}
      const [u,v]=rail.at(rail.length);pen.lineTo(X(u),Y(v))
    }
    pen.stroke();
    for(const n of graph.nodes){
      pen.fillStyle=Trails.known(n.c)?'#66edaa':Trails.records[n.c]?'#9ed4db':'#ffead0';
      pen.beginPath();pen.arc(X(n.x),Y(n.y),graph.nodes.length>48&&width<600?1.35:2.15,0,2*Math.PI);pen.fill()
    }
    screenKey=''
  }
  function drawMini(){
    if(!area)return;
    const {X,Y,width,height,ratio}=miniLayout;
    const key=[x,y,z,selected].join('-');if(key===screenKey)return;
    screenKey=key;
    bar.setTransform(1,0,0,1,0,0);bar.drawImage(area,0,0);
    bar.setTransform(ratio,0,0,ratio,0,0);
    const l=clamp(X(x),1,width-3),u=clamp(Y(y),1,height-4);
    const dx=max(5,min(width-1,X(x+w/z))-l),dy=max(5,min(height-1,Y(y+h/z))-u);
    bar.lineWidth=1.4;bar.strokeStyle='#fff4c1';bar.fillStyle='#fff3a62b';
    bar.fillRect(l,u,dx,dy);bar.strokeRect(l,u,dx,dy);
    const target=graph.by.get(selected);
    bar.fillStyle='#ffd142';bar.strokeStyle='#311e2a';
    bar.beginPath();bar.arc(X(target.x),Y(target.y),4.2,0,Math.PI*2);bar.fill();bar.stroke()
  }
  function refresh(){prepared();signKey=sizeKey='';Park.repaint()}
  function resize(width,height){
    const first=!w;w=width;h=height;
    canvas.width=w;canvas.height=h;
    if(first)z=baseSize();
    anim=null;signKey=sizeKey='';
    ({x,y}=center(selected));prepared()
  }
  function move(from,to){
    const dest=center(to),p=graph.by.get(from),q=graph.by.get(to);
    const road=graph.roads.find(r=>(r.a===p&&r.b===q)||(r.b===p&&r.a===q));
    const d=hypot(x-dest.x,y-dest.y);
    selected=to;
    if(!Park.paused&&(d>1||from!==to)){
      anim={x,y,dest,p,q,road,started:performance.now(),duration:clamp(330+d*.39,420,940)};
      Park.request()
    }else{
      anim=null;({x,y}=dest);Park.repaint()
    }
  }
  function pan(dx,dy){
    anim=null;position(x+dx/z,y+dy/z);Park.repaint()
  }
  function reset(){
    anim=null;z=1;({x,y}=center(selected));Park.repaint()
  }
  function zoom(factor,px=w*.5,py=h*.5){
    const u=x+px/z,v=y+py/z;
    anim=null;z=clamp(z*factor,.45,1.8);
    position(u-px/z,v-py/z);Park.repaint()
  }
  function updateSigns(){
    const key=[x,y,z,selected].join('.');if(key===signKey)return;
    signKey=key;
    el.classList.toggle('far-view',z<.74);
    el.classList.toggle('tiny-view',z<.57);
    const sizes=selected+'/'+el.className;
    if(sizes!==sizeKey){
      for(const [b] of signs)b.hidden=false;
      const bounds=el.getBoundingClientRect();
      obstacles=[...document.querySelectorAll('.trail-zoom,.trail-prevnext,.trail-float,.trail-location')].map(b=>{
        const r=b.getBoundingClientRect();
        return [r.left-bounds.left-6,r.top-bounds.top-6,r.right-bounds.left+6,r.bottom-bounds.top+8]
      });
      for(const [b,n] of signs)n.half=Math.ceil(b.offsetWidth/2)+3;
      sizeKey=sizes
    }
    for(const [b,n] of signs){
      const px=round((n.x-x)*z),py=round((n.y-y)*z);
      const hide=px<-122||px>w+122||py<-64||py>h+130;
      if(b.hidden!==hide)b.hidden=hide;
      if(!hide){
        const l=px-n.half,r=px+n.half,t=py-1,bot=py+(z<.74?41:52);
        const clipped=l<0||r>w||t<0||bot>h||obstacles.some(([x0,y0,x1,y1])=>l<x1&&r>x0&&t<y1&&bot>y0);
        b.classList.toggle('at-edge',clipped);
        b.style.transform='translate('+px+'px,'+py+'px) translateX(-50%)'
      }
    }
    $('.zoom-read').textContent=round(z*100)+'%';
    $('[data-trail="in"]').disabled=z>=1.8;
    $('[data-trail="out"]').disabled=z<=.45
  }
  function draw(t,now){
    let n=graph.by.get(selected),ghost={x:n.x+32,y:n.y+5};
    if(anim){
      const u=clamp((now-anim.started)/anim.duration,0,1),a=u*u*(3-2*u);
      x=anim.x+(anim.dest.x-anim.x)*a;y=anim.y+(anim.dest.y-anim.y)*a;
      let gx,gy;
      if(anim.road){
        const {rail}=anim.road;
        [gx,gy]=rail.at(rail.length*(anim.road.a===anim.p?a:1-a))
      }else{
        gx=anim.p.x+(anim.q.x-anim.p.x)*a;gy=anim.p.y+(anim.q.y-anim.p.y)*a
      }
      ghost={x:gx+32*abs(2*a-1),y:gy+5-8*Math.sin(Math.PI*a)};
      if(u===1)anim=null
    }
    paint(ctx,t,{x,y,w,h,z},selected,ghost);
    updateSigns();drawMini()
  }
  const sample=()=>{
    const [p,q]=pointers.values();
    if(!q)return {...p,span:0};
    return {x:(p.x+q.x)/2,y:(p.y+q.y)/2,span:hypot(p.x-q.x,p.y-q.y)}
  };
  let last;
  el.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    const pos=point(e.clientX,e.clientY);
    pointers.set(e.pointerId,pos);last=sample();
    anim=null;
    // Capture on the actual target. A tap then retains its native button click.
    e.target.setPointerCapture(e.pointerId);
    if(pointers.size>1)grab=true
  },opts);
  el.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    pointers.set(e.pointerId,point(e.clientX,e.clientY));
    const p=sample(),dx=p.x-last.x,dy=p.y-last.y;
    if(!grab&&hypot(dx,dy)<5)return;
    grab=true;el.classList.add('grabbing');
    const u=x+last.x/z,v=y+last.y/z;
    if(p.span&&last.span>3)z=clamp(z*p.span/last.span,.45,1.8);
    position(u-p.x/z,v-p.y/z);last=p;Park.repaint()
  },opts);
  const release=e=>{
    if(!pointers.delete(e.pointerId))return;
    if(pointers.size){last=sample();return}
    if(grab)suppress=performance.now()+100;
    grab=false;el.classList.remove('grabbing')
  };
  for(const action of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(action,release,opts);
  el.addEventListener('wheel',e=>{
    const amount=e.deltaMode?16:1;
    if(e.shiftKey||abs(e.deltaX)>abs(e.deltaY)){
      e.preventDefault();pan((e.deltaX||e.deltaY)*amount,0)
    }else if(e.deltaY){
      const dir=e.deltaY*amount;
      if(!e.ctrlKey&&((z<=.45&&dir>0)||(z>=1.8&&dir<0)))return;
      e.preventDefault();
      const p=point(e.clientX,e.clientY);zoom(Math.exp(-clamp(dir,-180,180)*.0018),p.x,p.y)
    }
  },{...opts,passive:false});
  const locate=e=>{
    const {x0,y0,sx,sy}=miniLayout;
    const p=point(e.clientX,e.clientY,mini);
    anim=null;
    position((p.x-x0)/sx-w/(2*z),(p.y-y0)/sy-h/(2*z));Park.repaint()
  };
  mini.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;
    mini.setPointerCapture(e.pointerId);locate(e)
  },opts);
  mini.addEventListener('pointermove',e=>{if(mini.hasPointerCapture(e.pointerId))locate(e)},opts);
  return {draw,resize,move,pan,zoom,reset,refresh,skipClick:e=>e.detail>0&&performance.now()<suppress,
    changeMotion(paused){if(paused&&anim){({x,y}=anim.dest);anim=null}},
    moving:()=>!!anim,
    dispose(){abort.abort();cleanup()}}
}
