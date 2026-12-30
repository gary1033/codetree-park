// CodeTree Park · original, procedurally drawn pixel scenery.
// Lush forest and alpine machinery share a grid, but use separate terrain and rides.
const ParkArt=(()=>{
  const pi=Math.PI, tau=pi*2, {sin,cos,round,floor,ceil,abs,sqrt,min,max}=Math;
  const ink='#233453', white='#fffdf0', ivory='#fff1be', yellow='#ffcf42', gold='#ed8b31',
        red='#ec4549', coral='#ff7954', wine='#932d47', dark='#183456', root='#613e42';
  const clamp=(v,a,b)=>max(a,min(b,v));
  const palette=[
    {sea:['#7fe4df','#32c9ce','#159cc5','#2386c5'],foam:'#a0fff2',rim:'#36e4d5',wash:'#54d7cf',
     pine:['#154351','#166259','#20915c','#68c34d','#a4dc51','#def470'],
     leaf:['#18454b','#1d704d','#50aa3c','#88ca36','#bfe639','#e6fa73'],
     rock:['#483b4a','#704a44','#98583f','#bb7550','#eea35e','#ffd17c'],
     grass:['#33774b','#60ae40','#84c83b','#a3dd47','#c1ec59','#e7f977'],path:['#d08b4a','#f6c065','#ffdf8a','#fff2bd']},
    {sea:['#92e5f1','#4fc9ec','#259cde','#297dc4'],foam:'#c3ffff',rim:'#67eafa',wash:'#83dff1',
     pine:['#22385a','#195068','#187f80','#36ae90','#9ce4be','#edfff4'],
     leaf:['#273c64','#166174','#259592','#6dcda1','#aff6b9','#fffada'],
     rock:['#263356','#424672','#63608c','#8b88af','#afabc7','#e4e7ef'],
     grass:['#216583','#3d9293','#59b894','#72d39e','#a8e3ad','#e2fbc9'],path:['#94777a','#efa459','#ffcf78','#fff3b4']}
  ];
  function rand(initial){
    let seed=initial;
    return n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0,floor(seed*n/4294967296))
  }
  // Bake static layers once. A moving part splits the scene into depth-ordered layers.
  function picture(w,h,seed,compose){
    w=ceil(w);h=ceil(h);
    const layers=[],rnd=rand(seed);
    let surface,ctx,dirty=false,live=false;
    function sheet(){
      surface=document.createElement('canvas');
      surface.width=w;surface.height=h;
      ctx=surface.getContext('2d');ctx.imageSmoothingEnabled=false;
      dirty=false;
    }
    function seal(){if(dirty)layers.push(surface)}
    function motion(cb){
      if(live)throw Error('A motion layer cannot allocate another layer');
      seal();layers.push(cb);sheet()
    }
    function rect(x,y,a,b,color){
      if(a<=0||b<=0)return;
      ctx.fillStyle=color;ctx.fillRect(round(x),round(y),round(a),round(b));dirty=true
    }
    function dot(x,y,c){rect(x,y,1,1,c)}
    function raster(paint){
      const image=ctx.createImageData(w,h);
      paint(new Uint32Array(image.data.buffer));ctx.putImageData(image,0,0);dirty=true
    }
    function box(x,y,a,b,c,line=ink){rect(x,y,a,b,line);rect(x+1,y+1,a-2,b-2,c)}
    function oval(x,y,a,b,c){
      x=round(x);y=round(y);a=round(a);b=round(b);
      for(let j=-b;j<=b;j++){
        const dx=floor(sqrt(1-(j/(b+.4))**2)*(a+.55));
        rect(x-dx,y+j,dx*2+1,1,c)
      }
    }
    function ball(x,y,a,b,c,line=ink){oval(x,y,a,b,line);oval(x,y-1,a-1,b-1,c)}
    function bar(x,y,u,v,c,t=1){
      const d=max(1,round(max(abs(u-x),abs(v-y))));
      for(let i=0;i<=d;i++)rect(x+(u-x)*i/d-floor(t/2),y+(v-y)*i/d-floor(t/2),t,t,c)
    }
    function line(pts,c,t=1,closed=false){
      for(let j=0;j<pts.length-2;j+=2)bar(pts[j],pts[j+1],pts[j+2],pts[j+3],c,t);
      if(closed)bar(pts.at(-2),pts.at(-1),pts[0],pts[1],c,t)
    }
    function poly(p,c,edge){
      let lo=h,hi=0;
      for(let i=1;i<p.length;i+=2){lo=min(lo,p[i]);hi=max(hi,p[i])}
      for(let y=round(lo);y<=hi;y++){
        let xs=[];
        for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
          const a=p[i+1],b=p[j+1];
          if((a>y)!==(b>y))xs.push(round(p[i]+(p[j]-p[i])*(y-a)/(b-a)))
        }
        xs.sort((a,b)=>a-b);
        for(let i=0;i+1<xs.length;i+=2)rect(xs[i],y,xs[i+1]-xs[i]+1,1,c)
      }
      if(edge)line(p,edge,1,true)
    }
    function ring(x,y,a,b,c,t=1){
      let px=x+a,py=y;
      const n=max(28,round(a*4));
      for(let i=1;i<=n;i++){
        let u=x+cos(i*tau/n)*a,v=y+sin(i*tau/n)*b;
        bar(px,py,u,v,c,t);px=u;py=v
      }
    }
    function grad(x,y,a,b,cols){
      const g=ctx.createLinearGradient(0,y,0,y+b);
      cols.forEach((c,i)=>g.addColorStop(i/(cols.length-1),c));rect(x,y,a,b,g)
    }
    function place(pic,x,y,scale=1,time=0){
      pic.draw(ctx,time,x,y,scale);dirty=true
    }
    function sprite(x,y,lines,colors,flip=false){
      for(let j=0;j<lines.length;j++){
        const row=lines[j];
        for(let i=0;i<row.length;i++){
          const c=colors[row[i]];
          if(c)dot(x+(flip?row.length-1-i:i),y+j,c)
        }
      }
    }
    let buffer;
    function draw(target,t,x=0,y=0,scale=1){
      if(scale!==1){
        if(!buffer){
          const temp=document.createElement('canvas');temp.width=w;temp.height=h;
          buffer=temp.getContext('2d');buffer.imageSmoothingEnabled=false
        }
        buffer.clearRect(0,0,w,h);
        draw(buffer,t);
        target.drawImage(buffer.canvas,round(x),round(y),round(scale*w),round(scale*h));
        return
      }
      live=true;ctx=target;target.save();
      target.translate(round(x),round(y));

      for(const layer of layers){
        if(typeof layer==='function')layer(t);
        else target.drawImage(layer,0,0)
      }
      target.restore();live=false;ctx=null
    }
    sheet();
    compose({w,h,rnd,raster,rect,dot,bar,oval,ball,box,poly,line,ring,grad,sprite,motion,place});
    seal();ctx=null;surface=null;
    return {w,h,draw}
  }
  function star(a,x,y,n,c=white){
    a.rect(x-n,y,2*n+1,1,c);a.rect(x,y-n,1,2*n+1,c);
    if(n>=3)a.rect(x-1,y-1,3,3,c);
    a.dot(x,y,white)
  }
  function stone(a,x,y,s,pal,snow=false){
    const {poly,line}=a,c=pal.rock;
    poly([x-s,y-1,x-s*.55,y-s,x+s*.35,y-s,x+s,y-2,x+s*.75,y,x-s*.75,y],c[2],c[0]);
    poly([x-s+1,y-2,x-s*.45,y-s+1,x+s*.3,y-s+1,x+s*.25,y-s*.55],c[4]);
    line([x-s*.4,y-s,x+s*.4,y-s,x+s*.73,y-s*.55],snow?white:c[5],snow?2:1)
  }
  function pine(a,x,y,h,pal,frost=false){
    const {rect,rnd,bar}=a,c=pal.pine;
    const r=max(3,round(h*.26));
    rect(x-1,y-h+2,3,h,root);
    rect(x-1,y-h+2,1,h-2,'#dc8b43');
    for(let k=0;k<3;k++){
      let top=y-h+round(k*h*.19),depth=round(h*(.36+k*.08)),base=top+depth;
      const span=r*(.64+.18*k);
      if(k===2)a.oval(x,base,span,1,c[0])
    }
    for(let k=2;k>=0;k--){
      const top=y-h+round(k*h*.19),depth=round(h*(.36+k*.08)),span=r*(.65+.18*k);
      for(let i=0;i<depth;i++){
        const u=i/depth,s=round(span*u**1.33);
        rect(x-s,top+i,s*2+1,2,c[0]);
        if(s>0){
          const l=round(s*1.45);
          rect(x-s+1,top+i,2*s-1,1,c[1]);
          rect(x-s,top+i,l,1,c[2]);
          if(i<depth-2)rect(x-s,top+i,max(1,round(l*.62)),1,c[3]);
          if(i<depth*.81)rect(x-s,top+i,round(s*.48),1,c[4]);
          if(i>depth*.69)rect(x-s+rnd(s),top+i,1,2,c[1+rnd(3)]);
          if(frost&&i<depth*.66)rect(x-s,top+i,ceil(s*1.4),1,c[5])
        }else rect(x,top+i,1,1,c[4])
      }
      if(span>4){
        const u=top+depth;
        bar(x-span+1,u-2,x-span,u, c[1],2);bar(x+span-1,u-2,x+span,u,c[0],2)
      }
    }
  }
  function foliage(a,x,y,s,pal,blossom=false){
    const {oval,rnd,rect}=a, c=blossom?['#80355e','#bc4565','#ef6580','#ff91a5','#ffd6b0','#fff2c1']:pal.leaf;
    s=round(s);
    oval(x,y,s,round(s*.82),c[0]);
    oval(x,y-1,s-1,s*.76,c[1]);oval(x-1,y-s*.2,s*.88,s*.62,c[2]);
    const count=ceil(s*1.55);
    for(let i=0;i<count;i++){
      const j=rnd(s*2)-s, k=rnd(round(s*1.55))-.8*s;
      if((j/s)**2+(k/s*1.28)**2>.75)continue;
      const z=clamp(3-round((k+j*.44)/s*2)-rnd(2),1,4);
      oval(x+j,y+k,s*.26,s*.19,c[z-1]);
      oval(x+j-1,y+k-1,s*.2,s*.15,c[z]);
      rect(x+j-2,y+k-2,2,1,c[z+1])
    }
    oval(x-s*.3,y-s*.52,s*.43,s*.2,c[3]);
    for(let i=0;i<s;i++){
      let j=rnd(s*2)-s;
      rect(x+j*.7-1,y-s*.56+rnd(ceil(s*.22))+abs(j)*.18,1+rnd(3),1,c[4+rnd(2)])
    }
  }
  function oak(a,x,y,h,pal,blossom=false){
    const {rect,bar}=a;
    rect(x-2,y-h*.62,5,round(h*.62),root);rect(x-1,y-h*.6,2,h*.58,'#c0743b');
    bar(x-5,y-10,x,y-5,root,2);
    foliage(a,x,y-h*.63,h*.38,pal,blossom)
  }
  function flower(a,x,y,c){
    a.rect(x-1,y+1,3,1,'#418c43');a.rect(x,y-1,1,3,c);a.rect(x-1,y,3,1,c);a.dot(x,y,yellow)
  }
  function pennants(a,x,y,u,v,spacing=8,depth=4){
    const {bar,rect}=a;const n=round((u-x)/spacing);
    let prev=[x,y];
    for(let i=1;i<=n;i++){
      const q=i/n,cx=x+(u-x)*q,cy=y+(v-y)*q+depth*sin(q*pi);
      bar(...prev,cx,cy,'#744344');
      const col=[red,white,'#2c9bd1',yellow,'#f3646a'][i%5];
      rect(cx-5,cy,5,2,col);rect(cx-4,cy+2,3,2,col);rect(cx-3,cy+4,1,1,col);
      prev=[cx,cy]
    }
  }
  function flag(a,x,y,col=red,size=12){
    a.rect(x-1,y,2,size+4,ink);a.rect(x,y,1,size,'#ad6e3a');a.rect(x-1,y-2,2,2,yellow);
    a.motion(t=>{
      for(let i=0;i<size;i++){
        const k=y+round(1.1*sin(t*3-i*.51)),d=ceil((size-i)*.56);
        a.rect(x+i+1,k,1,d+1,i<size*.48?col:wine);a.dot(x+i+1,k,coral);
        if(i<4&&i>1)a.dot(x+i+1,k+2,ivory)
      }
    })
  }
  function windowAt(a,x,y,w=5,h=7){
    a.box(x,y,w,h,'#2662a0',ink);a.rect(x+1,y+2,w-2,2,'#82f5ff');
    a.rect(x+1,y+2,1,h-3,white);a.rect(x-1,y+h,w+2,1,'#8d493c')
  }
  function hut(a,x,y,s=1,blue=false){
    const {rect,poly,bar,box}=a;
    const cc=blue?['#253e77','#3f69a5','#5698d7','#a4ddff']:[wine,'#d44443','#ff7139','#ffd079'];
    const R=round(13*s),Y=round(y-13*s),t=round(Y-13*s);
    box(x-R,Y,2*R,round(y-Y)+1,'#ffdc91',root);
    rect(x,Y+1,R-1,y-Y-1,'#dc8c4f');
    rect(x-R+2,y-2,R-2,2,'#cc8651');
    box(x+R-6,t+1,5,9,'#e8964b',root);rect(x+R-7,t,7,2,root);
    poly([x-R-3,Y+3,x-R*.38,t,x+R*.53,t,x+R+3,Y+3],cc[1],ink);
    for(let j=0;j<4;j++)bar(x-R*.25+j*2,t+j*3+1,x+R*.5+j*2,t+j*3+1,cc[2]);
    poly([x-R-2,Y+2,x-R*.38,t,x+R*.35,Y+2],cc[3],cc[0]);
    poly([x-R,Y+2,x-R*.36,t+4,x+R*.13,Y+2],'#ffe9ad',root);
    rect(x-R-2,Y+2,2*R+4,2,root);rect(x-R,Y+3,2*R,1,'#cf6b3f');
    box(x-round(R*.55),y-8,6,9,'#884537',root);rect(x-round(R*.55)+1,y-7,2,6,'#ca7840');
    windowAt(a,x+R-8,y-9,6,6);
    rect(x-R,y,2*R,1,root);
    rect(x-round(R*.55)-2,y,10,2,'#d08a50')
  }

  // A village built into the canopy of a giant oak.
  function treeHouse(a,x,y,pal,big=false){
    const {bar,rect,oval,poly,rnd}=a;
    oval(x,y,28,6,pal.grass[0]);
    poly([x-26,y,x-12,y-10,x-8,y-41,x-32,y-60,x-5,y-56,x+15,y-68,x+13,y-45,x+40,y-53,x+13,y-29,x+11,y-12,x+25,y,x+8,y-3,x-5,y+1],root,ink);
    poly([x-22,y-1,x-10,y-10,x-6,y-39,x-22,y-55,x+6,y-45,x+1,y-26,x-3,y-11,x+2,y-7,x-9,y-3],'#a65930');
    bar(x-16,y-4,x-7,y-14,'#de8740',3);bar(x-8,y-9,x-5,y-41,'#f4ab50',2);
    bar(x+6,y-21,x+8,y-6,'#b86736',2);bar(x+10,y-5,x+16,y-2,'#ee9743',2);
    bar(x-10,y-33,x-35,y-49,root,6);bar(x-11,y-31,x-33,y-46,'#d18a3f',2);
    const can=[[0,-59,36],[-30,-49,19],[27,-51,21],[-25,-69,23],[25,-71,23],[0,-86,28],[-9,-70,23],[9,-69,19],[-6,-57,15]];
    for(let i=0;i<can.length;i++){
      let [dx,dy,r]=can[i];foliage(a,x+dx,y+dy,r,pal);
      for(let j=0;j<4;j++){
        let xx=x+dx+rnd(r)-r*.6,yy=y+dy+rnd(r*.56)-r*.11;
        oval(xx,yy,1,2,red);rect(xx-1,yy-1,2,1,'#ffbf64')
      }
    }
    if(big){
      foliage(a,x-36,y-64,15,pal);foliage(a,x+31,y-66,15,pal);
      hut(a,x+18,y-62,.85,true);rect(x+3,y-62,30,2,root)
    }
    rect(x-24,y-23,48,6,root);rect(x-23,y-22,46,2,'#ca874e');
    hut(a,x-4,y-23,1.24);
    for(let j=0;j<6;j++)rect(x-23+j*9,y-28,2,6,root);
    rect(x-24,y-28,49,2,'#f6b94f');
    for(let j=0;j<2;j++)bar(x+2+7*j,y-21,x+7+7*j,y,root,2);
    for(let j=0;j<7;j++)rect(x+2+j*.7,y-19+3*j,8,1,'#fccc74');
    foliage(a,x-20,y-5,7,pal);foliage(a,x+20,y-6,7,pal);
    pennants(a,x-42,y-35,x-15,y-30,6,3);
    pennants(a,x+11,y-30,x+40,y-43,6,4);
    a.motion(t=>{
      for(let i=0;i<7;i++){
        let f=sin(t*2+i*7);
        if(f>.28)star(a,x-39+(i*17)%79,y-92+(i*29)%55,round(f*2),ivory)
      }
    })
  }
  function wheel(a,x,y,r){
    const {rect,bar,ring,oval,line,box}=a;
    const cy=y-r-9;
    oval(x,y,r*.82,5,'#387a56');oval(x,y-2,r*.76,4,'#e29957');oval(x,y-3,r*.68,3,'#ffcf72');
    for(let side of [-1,1]){
      bar(x,cy,x+side*r*.51,y-2,ink,7);bar(x,cy,x+side*r*.51,y-3,'#5789be',5);
      bar(x,cy,x+side*r*.51-1,y-4,white,2)
    }
    bar(x-r*.39,y-13,x+r*.39,y-13,ink,4);bar(x-r*.39,y-14,x+r*.39,y-14,ivory,2);
    ring(x,cy,r,r,wine,5);ring(x,cy,r,r,red,3);ring(x,cy,r,r,'#ffce6f');
    ring(x,cy,r-5,r-5,'#ad593c',2);ring(x,cy,r-5, r-5,ivory);
    ring(x,cy,r*.52,r*.52,'#cf6732',3);ring(x,cy,r*.52,r*.52,yellow,2);
    a.motion(t=>{
      const count=12,s=t*.145;
      const color=[red,yellow,'#25b5aa','#fd7733','#448aec','#f2629b'];
      let rim=[];
      for(let j=0;j<count;j++){
        let phi=j*tau/count+s,dx=round(cos(phi)*r),dy=round(sin(phi)*r);
        let p=phi+pi/count;
        bar(x,cy,x+dx,cy+dy,'#c17e5b',2);bar(x,cy,x+dx,cy+dy,white);
        line([x+cos(p)*(r-4),cy+sin(p)*(r-4),x+dx,cy+dy,x+cos(p-pi/6)*(r-4),cy+sin(p-pi/6)*(r-4)],'#ffec94');
        rim.push([x+dx,cy+dy])
      }
      for(let j=0;j<count;j++){
        const [u,v]=rim[j],col=color[j%color.length];
        rect(u-1,v-2,3,4,ink);rect(u,v-2,1,4,ivory);
        box(u-5,v+1,11,10,col);
        rect(u-4,v+3,9,4,'#215177');rect(u-4,v+3,4,3,'#76e8f2');rect(u-3,v+3,2,2,white);rect(u,v+3,1,4,ivory);
        rect(u-6,v+1,13,2,ink);rect(u-5,v+1,11,2,col);rect(u-4,v,9,1,col);rect(u-4,v+8,4,1,white);
        rect(u-3,v+10,7,2,ink);rect(u-3,v+10,7,1,col)
      }
      oval(x,cy,9,9,ink);oval(x,cy,8,8,red);oval(x,cy,6,6,ivory);
      oval(x,cy,4,4,gold);star(a,x,cy,4,yellow)
    })
  }
  function carousel(a,x,y){
    const {rect,oval,bar,poly}=a;
    oval(x,y,34,7,'#854148');oval(x,y-3,34,7,red);oval(x,y-5,33,6,yellow);oval(x,y-7,32,6,'#bf6951');
    rect(x-27,y-31,54,25,'#983d45');
    for(let i=-3;i<=3;i++){
      rect(x+i*8-1,y-30,2,26,'#df6f4e')
    }
    rect(x-4,y-36,9,34,root);rect(x-3,y-34,7,31,'#f58f30');rect(x-2,y-34,2,31,ivory);
    a.motion(t=>{
      for(let j=0;j<10;j++){
        const phi=t*.43+j*tau/10;
        if(sin(phi)<0)continue;
        const u=x+round(cos(phi)*27),v=y-15+round(3*sin(phi)+2*sin(phi*6));
        rect(u,y-33,1,28+sin(phi)*3,ivory);
        a.sprite(u-6,v-4,['..ww.......','..wkw....g.','..www...gg.','.wwwrrwwww.','...wwwwww..','....w..w...','...w....w..'],{w:white,r:j%2?red:'#4797e4',k:ink,g:yellow})
      }
    });
    poly([x-34,y-29,x-12,y-45,x,y-60,x+12,y-45,x+34,y-29,x+27,y-25,x,y-24,x-27,y-25],red,ink);
    for(const i of [-3,-1,1,3]){
      const v=x+i*8;
      poly([x,y-56,x+i*3.6,y-42,v+4,y-28,v-4,y-28,x+i*2.7,y-43],i>1?'#ffddb8':white)
    }
    rect(x-34,y-30,69,3,wine);rect(x-34,y-30,69,2,yellow);
    for(let j=0;j<9;j++){
      oval(x-32+j*8,y-27,4,4,wine);oval(x-32+j*8,y-28,4,4,j%2?ivory:red);
      rect(x-33+j*8,y-31,2,2,white)
    }
    flag(a,x,y-69)
  }

  function gear(a,x,y,size,angle,metal=yellow){
    const {oval,bar}=a;
    for(let pass=0;pass<2;pass++){
      let q=pass?metal:ink;
      for(let j=0;j<10;j++){
        const t=angle+j*tau/10,dx=cos(t)*(size+1),dy=sin(t)*(size+1);
        bar(x+dx*.6,y+dy*.6,x+dx,y+dy,q,round(size*.32)+(pass?0:2))
      }
      oval(x,y,size+1-pass,size+1-pass,q)
    }
    oval(x,y,size*.6,size*.6,root);
    for(let j=0;j<5;j++){
      const t=angle+j*tau/5;
      bar(x,y,x+cos(t)*size*.7,y+sin(t)*size*.7,metal,2)
    }
    oval(x,y,3,3,ink);oval(x,y-1,2,2,ivory)
  }
  function castle(a,x,y,blue){
    const {rect,bar,box,oval,poly,line}=a;
    let roof=blue?['#273365','#39468b','#416bcb','#489de7','#a2f0ff']:['#722e54','#ac3244','#e24044','#ff7743','#ffe384'];
    const stone=blue?'#a4b5d6':'#d19a78',sun=blue?'#e0f4ff':'#fff0c9';
    oval(x,y+1,53,8,blue?'#375178':'#596f47');
    const spire=(u,v,w,h,needle)=>{
      let t=v-h;
      box(u-w,t,2*w+1,h+1,stone);rect(u-w+1,t+1,w+1,h-1,sun);rect(u-w+2,t+1,2,h-2,white);
      rect(u-w+1,v-4,w*2-1,3,blue?'#6778a4':'#ae6550');
      for(let k=0;k<h/5;k++){
        const tx=u-w+2+(k*7+2)%(w*2-5);
        rect(tx,t+k*5+3,3,1,k%2?'#ffffff90':'#58547e55')
      }
      box(u-w-2,t-4,2*w+5,7,stone);rect(u-w-1,t-3,w+2,4,white);
      rect(u-w-2,t-4,w*2+5,2,yellow);rect(u-w-2,t+2,w*2+5,2,roof[0]);
      const points=[u-w-4,t-5,u-w*.54,t-needle*.52,u,t-needle,u+w*.54,t-needle*.52,u+w+4,t-5];
      poly(points,roof[1],ink);
      poly([u,t-needle+2,u-1,t-5,u-w-2,t-6,u-w*.48,t-needle*.52],roof[3]);
      bar(u,t-needle+1,u-w*.56,t-needle*.48,roof[4],2);
      for(let k=0;k<3;k++){
        const dr=w*(.36+.27*k),yy=t-needle+round((k+1)*(needle-6)/3.2);
        rect(u-dr,yy,round(dr*2),1,roof[2]);rect(u-dr+1,yy+1,round(dr*.53),1,roof[4])
      }
      rect(u-w-3,t-6,w*2+7,1,ivory);
      oval(u,t-needle,2,2,gold);rect(u-1,t-needle-1,2,2,yellow);
      windowAt(a,u-2,t+8,5,10);
      if(h>38)windowAt(a,u-2,t+24,5,8)
    };
    spire(x-21,y-11,8,49,30);spire(x+22,y-12,8,44,31);
    spire(x,y-7,14,74,37);
    box(x-37,y-35,74,36,stone);
    rect(x-36,y-32,60,26,sun);
    for(let i=0;i<10;i++)box(x-38+i*8,y-39,6,7,sun);
    rect(x-38,y-33,76,2,roof[1]);rect(x-36,y-31,73,1,gold);
    for(let side of [-1,1]){
      spire(x+side*37,y,9,29,29);
      windowAt(a,x+side*20-2,y-25,5,9);
      let dx=x+side*25;
      poly([dx-4,y-31,dx+4,y-31,dx+4,y-17,dx,y-12,dx-4,y-17],red,wine);
      star(a,dx,y-23,3,yellow)
    }
    oval(x,y-14,14,13,roof[0]);rect(x-14,y-14,29,15,roof[0]);
    oval(x,y-13,11,11,gold);rect(x-11,y-14,23,15,gold);
    oval(x,y-11,9,10,ink);rect(x-9,y-11,19,13,ink);
    rect(x-8,y-10,17,11,'#482f46');
    for(let i=0;i<5;i++)rect(x-8+i*4,y-16,1,7,yellow);
    for(let j=0;j<3;j++)rect(x-12-j*3,y+j*2,25+j*6,2,j%2?stone:sun);
    if(blue)a.motion(t=>gear(a,x,y-47,12,t*.26));
    else{
      oval(x,y-47,13,13,wine);oval(x,y-47,12,12,yellow);oval(x,y-47,10,10,ivory);
      bar(x,y-47,x+4,y-43,ink,2);bar(x,y-47,x,y-55,ink,2)
    }
    flag(a,x,y-134,red,15);flag(a,x-37,y-69,red,10);flag(a,x+37,y-69,red,10)
  }
  // Length-parametrized rail geometry for coupled coaster cars and the map train.
  function rail(points){
    const samples=[[...points[0],0]],ends=[0];let distance=0;
    for(let j=0;j+1<points.length;j++){
      const a=points[max(j-1,0)],b=points[j],c=points[j+1],d=points[min(j+2,points.length-1)];
      const n=ceil(Math.hypot(b[0]-c[0],b[1]-c[1])*1.6);
      for(let i=1;i<=n;i++){
        let f=i/n,step=q=>.5*(2*b[q]+(c[q]-a[q])*f+(2*a[q]-5*b[q]+4*c[q]-d[q])*f*f+(3*(b[q]-c[q])+d[q]-a[q])*f*f*f);
        const x=step(0),y=step(1),[px,py]=samples.at(-1);
        distance+=Math.hypot(x-px,y-py);samples.push([x,y,distance])
      }
      ends.push(distance)
    }
    const at=d=>{
      if(d<=0)return samples[0];
      if(d>=distance)return samples.at(-1);
      let l=0,r=samples.length-1;
      while(l<r){const m=(l+r)>>1;if(samples[m][2]<d)l=m+1;else r=m}
      return samples[l]
    };
    return {samples,ends,length:distance,at}
  }
  function coaster(a,x,y,s=1){
    const {rect,bar,oval}=a;
    const path=rail([[-57,-8],[-42,-20],[-28,-43],[-13,-30],[-1,-10],[8,-15],[22,-62],[34,-73],[46,-56],[52,-17],[59,-6]].map(([u,v])=>[x+u*s,y+v*s]));
    let last=null;
    for(let d=0;d<path.length;d+=9){
      let [px,py]=path.at(d);
      if(last&&px-last[0]>4){
        bar(last[0],y-2,px,py+3,'#577387',2);
        bar(px,y-2,last[0],last[1]+4,'#a4c1ce',2)
      }
      if(!last||px-last[0]>4){
        rect(px-1,py,3,y-py,'#374367');rect(px-1,py,1,y-py,white);
        rect(px-3,y-2,7,3,ink);last=[px,py]
      }
    }
    for(const [u,v,d] of path.samples)rect(u-2,v-1,5,6,ink);
    for(const [u,v,d] of path.samples){
      rect(u,v+1,2,4,wine);rect(u,v,2,2,red);rect(u,v-1,2,1,'#ffbf67');
      if(floor(d)%5===0)rect(u-1,v+2,2,1,coral)
    }
    a.motion(t=>{
      const z=(t*.118+.51)%1,dist=(path.length+42)*(z+.032*sin(z*4*pi))-2;
      for(let car=0;car<4;car++){
        const d=dist-10*car;
        if(d<0||d>path.length)continue;
        const [px,py]=path.at(d),[bx,by]=path.at(d-2),[fx,fy]=path.at(d+2);
        const l=Math.hypot(fx-bx,fy-by)||1,dx=(fx-bx)/l,dy=(fy-by)/l;
        const spot=(a0,b0)=>[px+dx*a0+dy*b0,py+dy*a0-dx*b0];
        oval(...spot(0,9),3,3,ink);oval(...spot(1,8),2,2,'#ffcf8a');
        bar(...spot(-4,4),...spot(4,4),ink,7);
        bar(...spot(-3,4),...spot(3,4),car%2?'#fc5b34':yellow,5);
        bar(...spot(-3,5),...spot(3,5),white)
      }
    })
  }

  function windmill(a,x,y,pal){
    const {bar,rect,oval,poly,box}=a;
    oval(x,y,25,5,pal.grass[0]);
    poly([x-19,y,x-11,y-56,x+11,y-56,x+19,y],ivory,ink);
    poly([x+4,y-55,x+10,y-55,x+18,y-1,x+9,y-1],'#d48850');
    poly([x-17,y-1,x-10,y-55,x-6,y-55,x-12,y-1],white);
    for(let j=0;j<13;j++)rect(x+(j*17)%23-11,y-6-j*3,4,1,'#df805c');
    rect(x-16,y-54,33,5,root);
    poly([x-17,y-55,x-11,y-66,x,y-73,x+11,y-66,x+17,y-55],red,ink);
    poly([x-14,y-57,x-9,y-65,x,y-72,x+4,y-57],coral);
    bar(x-7,y-67,x-2,y-70,ivory,2);
    rect(x-22,y-23,45,5,root);rect(x-22,y-22,45,2,'#e99238');
    for(let k=-2;k<=2;k++)rect(x+10*k,y-30,2,8,root);
    rect(x-21,y-29,43,2,root);
    box(x-6,y-14,13,15,'#903d31',ink);windowAt(a,x-10,y-36);
    rect(x-4,y-12,4,11,'#d87936');rect(x+1,y-7,2,2,yellow);
    a.motion(t=>{
      for(let j=0;j<4;j++){
        const d=t*.48+.3+j*pi/2,dx=cos(d),dy=sin(d);
        const v=(sx,sy=0)=>[x+sx*dx-sy*dy,y-51+sx*dy+sy*dx];
        poly([...v(10),...v(39),...v(39,9),...v(15,7)],'#fff4c4',root);
        for(let k=15;k<39;k+=5)bar(...v(k),...v(k,8),'#c88652');
        bar(...v(0),...v(41),root,3);bar(...v(10),...v(40),'#ea9b54')
      }
      oval(x,y-51,6,6,root);oval(x,y-51,4,4,gold);oval(x-1,y-52,2,2,yellow)
    })
  }
  function lab(a,x,y,pal,blue){
    const {rect,bar,oval,poly,box}=a;
    oval(x,y,39,8,pal.grass[0]);
    box(x-27,y-39,56,42,'#7584ab');box(x-31,y-37,60,34,'#b5d5e9');
    for(let k=0;k<8;k++){
      rect(x-27+k*7,y-36,2,31,'#5482a9');rect(x-25+k*7,y-36,2,29,white)
    }
    box(x-32,y-7,65,8,'#404b77');
    box(x-15,y-24,30,25,'#363355');rect(x-12,y-21,24,20,'#325074');
    for(let i=0;i<4;i++)rect(x-11+i*6,y-17,4,9,'#72e6eb');
    box(x-33,y-45,68,10,'#434a80');rect(x-32,y-44,66,2,yellow);
    oval(x,y-45,29,27,ink);oval(x,y-45,27,26,'#3852a8');
    oval(x-3,y-48,22,22,'#467af2');oval(x-7,y-51,17,16,'#48bbff');
    oval(x-11,y-57,10,7,'#a9faff');oval(x-15,y-59,4,3,white);
    for(let y0=0;y0<10;y0++)rect(x-31,y-45+y0,63,1,'#374e80');
    rect(x-33,y-46,67,2,ink);rect(x-32,y-45,65,2,'#a7d1ef');
    rect(x-30,y-40,61,2,'#fed747');
    bar(x+4,y-54,x+31,y-83,ink,14);bar(x+4,y-54,x+31,y-83,ivory,11);
    bar(x+2,y-57,x+28,y-85,white,4);bar(x+15,y-61,x+23,y-69,gold,4);
    bar(x+24,y-89,x+38,y-77,ink,6);bar(x+24,y-89,x+38,y-77,red,4);
    if(blue)a.motion(t=>gear(a,x-24,y-21,9,t*.28));
    a.motion(t=>{
      for(let j=0;j<4;j++){
        const amt=round(sin(t*2+j*2)*2);
        if(amt>0)star(a,x+12+j*11,y-87+(j*13)%24,amt+1,white)
      }
      rect(x-10+round(t*5)%20,y-18,2,11,white)
    })
  }
  function engine(a,x,y,pal){
    const {rect,box,oval,bar}=a;
    oval(x,y,40,8,pal.grass[0]);
    for(let k=0;k<2;k++){
      let u=x+17*k,t=y-74-k*14;
      box(u,t,12,63,'#4f5981');rect(u+2,t,3,60,'#a9c9e4');
      for(let j=0;j<3;j++){
        box(u-2,t+4+j*14,16,8,k?red:gold);rect(u,t+5+j*14,5,5,k?coral:yellow)
      }
      box(u-3,t,18,7,'#454578');rect(u-2,t+1,16,2,'#b4d6dd')
    }
    box(x-30,y-34,62,37,'#8f6671');box(x-33,y-37,71,8,'#344475');
    box(x-31,y-39,66,5,'#70bcf9');rect(x-28,y-28,55,22,'#a9a5c8');
    for(let j=0;j<8;j++)rect(x-27+j*7,y-26,4,17,'#535c86');
    box(x-8,y-53,24,21,'#284c70');rect(x-7,y-51,22,4,'#8cfbfd');
    box(x+12,y-28,16,30,'#283450');
    for(let k=0;k<3;k++)rect(x+14,y-24+4*k,12,2,'#ffad49');
    box(x-35,y-61,30,24,'#569bcb');rect(x-33,y-59,26,5,'#cdf4fc');
    box(x-37,y-65,34,7,'#345b99');
    for(let j=0;j<3;j++)windowAt(a,x-31+j*8,y-54,7,13);
    a.motion(t=>{
      gear(a,x-16,y-20,15,-t*.35);gear(a,x+3,y-39,8,t*.63);
      for(let k=0;k<2;k++){
        const u=x+17*k+6,v=y-75-k*14;
        for(let i=0;i<5;i++){
          const f=(i/5+t*.33+k*.5)%1,xx=u+round(f*f*17),yy=v-f*28;
          oval(xx,yy,3+f*6,3+f*4,'rgba(255,255,255,'+(.87-f*.87)+')')
        }
      }
    })
  }
  function beacon(a,x,y,blue){
    const {poly,rect,oval,box}=a;
    const coat=blue?'#386acf':red;
    oval(x,y,31,7,'#256353');oval(x,y-2,29,6,gold);
    poly([x-23,y-2,x-13,y-68,x+13,y-68,x+23,y-2],ivory,ink);
    poly([x+7,y-3,x+6,y-68,x+12,y-68,x+21,y-3],'#e9b078');
    for(const j of [0,1]){
      let v=y-20-j*28,r=19-j*4;
      poly([x-r,v,x-r+2,v-13,x+r-2,v-13,x+r,v],coat);
      rect(x+r-8,v-12,6,12,'#52326060')
    }
    box(x-20,y-72,41,6,coat);box(x-14,y-90,29,19,'#384470');
    for(const i of [-1,0,1])rect(x+i*8-3,y-88,7,15,yellow);
    poly([x-19,y-90,x,y-108,x+19,y-90],coat,ink);
    rect(x-1,y-113,3,9,ink);oval(x,y-113,3,3,yellow);
    box(x-6,y-18,13,16,'#763e38');box(x-4,y-44,9,10,'#81efff');
    a.motion(t=>{
      let k=sin(t*1.8);
      const u=x+round(k*49),v=y-80+round(4*cos(t*1.8));
      poly([x,y-84,u,v-11,u,v+11,x,y-78],'#fff8a582');star(a,x+round(k*9),y-81,4)
    })
  }
  function launchpad(a,x,y,pal){
    const {poly,bar,box,oval,rect}=a;
    oval(x,y,43,7,ink);oval(x,y-2,40,6,'#64748a');oval(x,y-3,32,4,ivory);
    for(let j=0;j<6;j++){
      box(x-37,y-14-j*12,13,14,'#697791');bar(x-36,y-13-j*12,x-26,y-2-j*12,ivory,2)
    }
    box(x-36,y-70,27,6,gold);
    for(let d of [-1,1]){
      poly([x+d*12,y-43,x+d*27,y-22,x+d*27,y-5,x+d*12,y-15],red,ink)
    }
    poly([x-15,y-13,x-15,y-63,x-11,y-82,x,y-101,x+11,y-82,x+15,y-63,x+15,y-13],white,ink);
    poly([x+6,y-16,x+5,y-82,x+11,y-79,x+14,y-60,x+14,y-16],'#a7c8dc');
    poly([x-13,y-74,x-9,y-86,x,y-102,x+9,y-86,x+13,y-74],red,ink);
    oval(x,y-56,10,10,ink);oval(x,y-57,8,8,'#38badf');oval(x-2,y-59,3,2,white);
    box(x-15,y-26,31,9,red);box(x-11,y-16,23,7,'#56637c');
    flag(a,x-33,y-94,red,13);
    a.motion(t=>{for(let i=0;i<7;i++){
      let p=(t*.67+i/7)%1;
      oval(x+(i%2?1:-1)*p*30,y-7-p*4,round(2+7*p),round(2+3*p),'rgba(255,251,226,'+(1-p)+')')
    }})
  }
  // Landmarks fit both the harbour and a course map.
  function dataTower(a,x,y){
    const {box,rect,oval,ball,line}=a;
    oval(x,y-1,45,8,'#24685d');
    for(const side of [-1,1]){
      const u=x+side*39;
      line([x,y-43,u,y-43,u,y-4],ink,9);
      line([x,y-43,u,y-43,u,y-4],gold,6);
      line([x,y-45,u-1,y-45,u-1,y-6],ivory,2);
      box(u-6,y-32,13,8,yellow);
      box(u-6,y-12,13,11,'#29918c');
    }
    for(let j=0;j<3;j++){
      const v=y-12-23*j;
      oval(x,v,33,11,ink);
      rect(x-33,v-21,67,22,ink);
      oval(x,v-1,31,9,'#156575');
      rect(x-31,v-20,63,20,'#156575');
      rect(x-28,v-16,48,18,'#1bb9af');
      rect(x-23,v-17,8,17,'#7af0cd');
      rect(x-11,v-15,3,17,white);
      oval(x,v-21,33,11,ink);
      oval(x,v-21,31,9,ivory);
      oval(x,v-22,27,7,'#45dfca');
      rect(x-17,v-25,19,2,white);
      box(x+4,v-8,20,7,dark);
      a.motion(t=>{
        for(let k=0;k<3;k++)rect(x+6+k*6,v-6,4,3,(floor(t*3)+j+k)%3===0?yellow:'#5ee9cd');
      });
    }
    flag(a,x+15,y-82,red,13);
    box(x-14,y-8,29,11,'#eda449');rect(x-10,y-6,21,9,ink);
    for(let j=0;j<4;j++)box(x-17-j*2,y+3+3*j,35+j*4,4,ivory);
    a.motion(t=>{for(let j=0;j<3;j++)ball(x-3+9*sin(t*2+j),y-83-(t*13+j*10)%31,3,3,'#a7ffea','#226a8c')});
  }
  function webTheater(a,x,y){
    const {box,rect,oval,ball,line}=a;
    oval(x,y,48,8,'#785169');
    for(let s of [-1,1]){
      line([x,y-73,x+s*19,y-99],ink,4);
      ball(x+s*19,y-99,5,5,yellow);
      box(x+s*32-6,y-20,13,21,'#da607e');
    }
    box(x-47,y-78,95,62,'#a63767');box(x-45,y-77,91,56,'#ff8197');
    rect(x-41,y-75,79,3,'#ffd4bf');
    box(x-40,y-68,68,42,ivory);box(x-37,y-65,62,36,'#24496c');
    rect(x-36,y-64,60,6,'#69d6ec');
    for(let i=0;i<3;i++)rect(x-34+i*5,y-63,3,3,[red,yellow,white][i]);
    line([x-17,y-52,x-26,y-44,x-17,y-37],'#88f5cd',4);
    line([x+5,y-52,x+14,y-44,x+5,y-37],'#88f5cd',4);
    line([x-2,y-54,x-10,y-35],yellow,3);
    for(let i=0;i<2;i++){ball(x+36,y-61+i*14,6,6,ivory);rect(x+33,y-63+i*14,7,2,wine)}
    for(let i=0;i<4;i++)rect(x+31,y-37+i*3,11,2,wine);
    box(x-24,y-18,49,21,ivory);box(x-12,y-13,25,16,'#6b315c');
    rect(x-1,y-12,2,15,'#ffb673');
    for(let i=0;i<9;i++)box(x-31+i*7,y-21,8,10,i%2?white:coral);
    a.motion(t=>{
      const u=x+9+round(sin(t*1.2)*9),v=y-42+round(cos(t*1.2)*5);
      a.poly([u,v,u+12,v+9,u+7,v+9,u+10,v+15,u+6,v+16,u+3,v+10,u,v+13],white,ink);
    });
  }
  function chipWorks(a,x,y){
    const {rect,line,box,ball,oval}=a;
    oval(x,y-2,49,10,'#494b80');
    box(x-42,y-84,85,84,'#454697');box(x-40,y-82,81,78,'#556aca');
    for(let side of [-1,1]){
      for(let i=0;i<5;i++){
        const j=i*8-16,v=y-44+j;
        box(x+side*30-6,v-2,13,5,yellow);
        box(x+j-2,y-44+side*30-6,5,13,yellow);
        line([x+side*37,v,x+side*44,v,x+side*51,v+side*6],dark,3);
        line([x+side*37,v,x+side*44,v,x+side*51,v+side*6],yellow);
        ball(x+side*51,v+side*6,3,3,ivory);
      }
      for(let j of [-1,1])ball(x+side*34,y-44+j*31,4,4,ivory);
    }
    box(x-26,y-70,53,53,'#8596e9');box(x-23,y-67,47,47,dark);
    box(x-18,y-62,37,37,'#264977');
    for(let i=0;i<4;i++)for(let j=0;j<4;j++)box(x-16+i*8,y-60+j*8,9,9,'#4395c5');
    box(x-16,y-11,33,14,'#9dacee');box(x-11,y-8,23,11,ink);
    rect(x-2,y-7,4,10,ivory);flag(a,x-23,y-83,yellow,11);
    a.motion(t=>{
      const k=floor(t*5)%16;
      for(let i=0;i<4;i++){
        const j=(k+16-i)%16;
        rect(x-15+j%4*8,y-59+floor(j/4)*8,7,7,[white,'#ffdf60','#73f8ec','#39c9d9'][i]);
      }
    });
  }
  // A dispatcher moves a time slice across three rails, one job at a time.
  function dispatchHall(a,x,y){
    const {rect,box,ball,oval,line,poly}=a;
    oval(x,y,53,9,'#96513a');
    for(const side of [-1,1]){
      const p=x+side*36;
      box(p-9,y-77,19,77,'#bd5231');rect(p-7,y-75,6,73,'#ff9948');
      for(let j=0;j<4;j++)box(p-11,y-26-14*j,23,6,ivory);
      box(p-12,y-80,25,10,red);rect(p-10,y-79,21,3,coral);
      rect(p-7,y-8,15,8,wine);
    }
    box(x-34,y-66,69,67,'#814328');
    box(x-31,y-63,63,62,'#ffc453');
    poly([x-48,y-64,x-23,y-81,x+23,y-81,x+48,y-64],red,ink);
    box(x-48,y-64,97,7,'#f07c35');rect(x-45,y-63,91,2,ivory);
    box(x-30,y-55,61,35,ivory);box(x-27,y-52,55,29,dark);
    for(let j=0;j<3;j++){
      const v=y-47+j*9;
      rect(x-24,v,49,3,'#405075');
      rect(x-22+j*6,v-1,15,5,['#9af4c0','#62dbff',yellow][j]);
      rect(x+12-j*5,v-1,10,5,['#9af4c0','#62dbff',yellow][j]);
    }
    box(x-13,y-16,27,18,wine);rect(x-1,y-14,3,15,'#ffde96');
    for(let i=0;i<4;i++)box(x-18-2*i,y+2+i*3,37+4*i,4,ivory);
    flag(a,x+18,y-99,'#fd9734',15);
    a.motion(t=>{
      gear(a,x,y-79,18,t*.52,yellow);
      const u=x+floor(t*18%49)-24;
      rect(u,y-52,2,29,white);rect(u-2,y-52,6,3,white);
      for(let s of [-1,1])for(let i=0;i<3;i++){
        const f=(t*.33+i/3+(s+1)/5)%1;
        ball(x+36*s+sin(t*1.8+i)*f*7,y-84-f*23,3+f*3,3+f*3,'#ffecc5','#ca8e61');
      }
    });
  }
  function relayDish(a,x,y){
    const {rect,box,ball,oval,line,poly,bar}=a;
    oval(x,y,55,11,'#355b8a');
    for(const side of [-1,1]){
      const u=x+side*41;
      box(u-7,y-21,15,23,'#297bc6');
      line([u-9,y-21,u,y-76,u+9,y-21],dark,3);
      for(let i=0;i<5;i++)bar(u-i-1,y-64+i*10,u+i+2,y-54+i*10,ivory,2);
      ball(u,y-78,4,5,coral);
    }
    box(x-29,y-25,59,26,'#397bca');
    box(x-24,y-29,49,22,'#69d4f9');
    rect(x-23,y-28,46,4,white);box(x-13,y-18,27,20,'#1a447f');
    for(let i=0;i<5;i++)rect(x-10+i*5,y-15,3,12,'#8bf4f7');
    poly([x-18,y-29,x-12,y-68,x+11,y-68,x+18,y-29],ivory,dark);
    box(x-21,y-34,43,8,'#4c85c8');ball(x,y-57,11,11,gold);
    // Tilted parabolic antenna with a lit feed horn.
    const arc=[];
    for(let i=-38;i<=38;i+=2){
      const q=(38*38-i*i)*.018;
      arc.push(x+i*.83-q*.55-3,y-78+i*.55+q*.83);
    }
    poly(arc,'#edfaff',dark);line(arc,'#2976b6',4);line(arc.slice(6,-6),'#94def4',2);
    bar(x-34,y-100,x+29,y-57,dark,5);bar(x-34,y-100,x+29,y-57,white,3);
    line([x-21,y-92,x+10,y-99,x+16,y-66],dark,2);
    bar(x-16,y-56,x+10,y-99,ink,4);bar(x-16,y-56,x+10,y-99,yellow,2);
    ball(x+10,y-99,5,5,red);
    a.motion(t=>{
      for(let j=0;j<3;j++){
        const r=10+(t*12+j*8)%24;
        const points=[];
        for(let k=0;k<=10;k++){const angle=-1.54+k*.112;points.push(x+10+cos(angle)*r,y-99+sin(angle)*r)}
        line(points,dark,4);line(points,j%2?white:'#65f8f6',2);
      }
      for(const s of [-1,1])if((floor(t*3)+s+1)%4<2)star(a,x+s*41,y-79,5,yellow);
    });
  }
  function branchingTree(a,x,y){
    const {rect,box,bar,ball,oval}=a;
    oval(x,y,49,9,'#508047');
    for(let k=-2;k<=2;k++){
      const h=47-abs(k)*6,v=y-h;
      box(x+k*9-5,v,11,h+1,k%2?'#d48339':'#af5d2e',root);
      rect(x+k*9-3,v+4,2,18,'#ffc466');
    }
    for(const sign of [-1,1]){
      bar(x,y-19,x+sign*39,y-48,root,13);
      bar(x,y-19,x+sign*39,y-48,'#df973d',8);
    }
    for(const [u,v,r] of [[0,-64,39],[-34,-52,24],[34,-52,24],[-23,-77,23],[24,-79,22],[0,-96,22]]){
      ball(x+u,y+v,r,r*.87,'#1e915a','#163e43');
      oval(x+u-3,y+v-5,r*.86,r*.65,'#82cb41');
      oval(x+u-7,y+v-11,r*.49,r*.32,'#cced58');
    }
    const points=[[0,-91],[-25,-67],[25,-67],[-41,-43],[-13,-43],[13,-43],[41,-43]];
    points.slice(1).forEach(([u,v],i)=>{
      const [p,q]=points[floor(i/2)];
      bar(x+p,y+q,x+u,y+v,dark,7);bar(x+p,y+q,x+u,y+v,ivory,3);
    });
    for(const [u,v] of points){
      ball(x+u,y+v,11,11,'#773e40');ball(x+u,y+v-1,9,9,'#ff9548');
      rect(x+u-5,y+v-6,4,3,white);
    }
    ball(x,y-12,11,15,ivory);box(x-10,y-13,21,14,ivory);
    box(x-7,y-15,15,17,root);rect(x+3,y-9,2,2,yellow);
    for(const s of [-1,1])ball(x+s*26,y-10,9,6,'#69b138','#29634f');
    a.motion(t=>{
      const k=[0,1,3,1,4,1,0,2,5,2,6,2][floor(t*2.4)%12],[u,v]=points[k];
      ball(x+u,y+v-1,9,9,yellow);star(a,x+u,y+v-2,6,white);
    });
  }
  function learningDome(a,x,y){
    const {box,rect,ball,oval,bar,ring}=a;
    oval(x,y,55,11,'#5d4174');
    for(const s of [-1,1]){
      const u=x+s*40;
      box(u-10,y-40,21,40,'#8c4aa8');box(u-12,y-41,25,11,'#d185ce');
      for(let i=0;i<3;i++)box(u-8,y-29+i*8,17,6,'#ffdcc1');
    }
    box(x-31,y-41,63,43,'#653494');
    box(x-27,y-37,55,34,'#be79db');
    ball(x,y-9,16,16,'#f4a5dd');box(x-16,y-10,33,13,'#f4a5dd');
    box(x-11,y-16,23,18,'#352b60');rect(x-1,y-14,2,15,'#ffce7a');
    for(let i=0;i<3;i++)box(x-16-3*i,y+2+i*3,33+6*i,4,ivory);
    ball(x,y-67,42,40,'#7a58be');
    ball(x,y-69,40,37,'#b1d7ff');ball(x,y-67,36,34,'#554b9d');
    oval(x,y-67,33,31,'#262755');
    ring(x,y-68,36,33,'#f5caff',2);
    const pts=[[-21,-81],[-21,-57],[0,-90],[0,-68],[0,-46],[21,-80],[21,-56]];
    for(let i=0;i<2;i++)for(let j=2;j<5;j++)for(let k of [i,5+i]){
      bar(x+pts[k][0],y+pts[k][1],x+pts[j][0],y+pts[j][1],'#c69afb',2);
    }
    for(const [u,v] of pts)ball(x+u,y+v,6,6,'#ff9ac5');
    box(x-8,y-112,17,8,'#ba82e7');
    a.motion(t=>{
      const col=floor(t*2.4)%4;
      pts.forEach(([u,v],i)=>{if(col===(i<2?0:i<5?1:2))ball(x+u,y+v,6,6,'#7efdf1')});
      star(a,x,y-118+sin(t*2)*2,7,yellow);
      for(const s of [-1,1])star(a,x+s*43,y-89+sin(t*2+s)*8,3,white);
    });
  }
  function ride(id,a,x,y,pal,blue){
    if(id==='os')dispatchHall(a,x,y);
    if(id==='net')relayDish(a,x,y);
    if(id==='algo')branchingTree(a,x,y);
    if(id==='ml')learningDome(a,x,y);
    if(id==='sql')dataTower(a,x,y);
    if(id==='web')webTheater(a,x,y);
    if(id==='cpu')chipWorks(a,x,y);
    if(id==='clock')clockTower(a,x,y);
    if(id==='beacon')beacon(a,x,y,blue);
    if(id==='launch')launchpad(a,x,y,pal);
    if(id==='oak')treeHouse(a,x,y,pal,true);
    if(id==='wheel')wheel(a,x,y,44);
    if(id==='carousel')carousel(a,x,y);
    if(id==='mill')windmill(a,x,y,pal);
    if(id==='lab')lab(a,x,y,pal,blue);
    if(id==='bot')robotLab(a,x,y,pal);
    if(id==='crane')crane(a,x,y,pal);
    if(id==='factory')engine(a,x,y,pal);
    if(id==='coaster')coaster(a,x,y,.94);
    if(id==='castle')castle(a,x,y,blue)
  }

  // A stepped shoreline: shallow water, rock faces with strata, grass, then props.
  function land(a,x,y,rx,ry,cliff,pal,blue,seed){
    const {rect,rnd,oval}=a,{rock:C,grass:G}=pal;
    let outline=[];
    for(let dx=-rx;dx<=rx;dx++){
      let f=dx/rx,m=sqrt(1-f*f),waves=(sin(f*13+seed)+.63*sin(f*22+3)+.5*sin(f*37+seed))*.078;
      const back=round(y-ry*m*(1+waves*.85)),front=round(y+ry*m*(1+waves));
      const bottom=round(front+cliff*(.85+.14*sin(dx*.17)+.16*sin(dx*.074+seed))*m**.35);
      const edge=round((2+5*m)*(1.3+sin(f*17+seed)*.38));
      outline.push([front,bottom,back]);
      rect(x+dx,back,1,bottom-back+edge+3,pal.wash);
      rect(x+dx,back,1,bottom-back+edge+1,pal.rim);
      if(rnd(16)>0)rect(x+dx,bottom+edge,1,1,pal.foam);
      rect(x+dx,back,1,bottom-back+2,ink);
      rect(x+dx,bottom+2,1,2,'#2389a7')
    }
    let tone=2,next=-rx,depth=0;
    for(let dx=-rx;dx<=rx;dx++){
      const [front,bottom,back]=outline[dx+rx],u=x+dx;
      if(dx===next){depth=2+rnd(4);tone=1+rnd(3);next=min(rx,dx+3+rnd(9))}
      rect(u,back,1,bottom-back+1,C[tone]);
      rect(u,bottom-depth,1,depth,C[max(0,tone-1)]);
      if(dx>=next-2)rect(u,front,1,bottom-front,C[tone-1]);
      if(dx===next-3)rect(u,front,1,(bottom-front)*.82,C[min(5,tone+1)]);
      if(!rnd(6))rect(u,bottom-rnd(depth)-4,1+rnd(4),1+rnd(3),C[rnd(4)]);
      const moss=2+round(1+sin(dx*.45)*2)+rnd(3);
      rect(u,front-2,1,2+moss,'#16414b');
      rect(u,front-2,1,moss,G[0]);rect(u,front-2,1,moss-2,G[1]);
      if(!rnd(17)){rect(u,front+1,1,cliff*.47,G[1]);rect(u,front+3,1,3,G[3])}
      rect(u,back,1,front-back+1,G[2]);
      rect(u,front-2,1,3,G[1]);
      rect(u,back+1,1,front-back-4,G[3]);
      rect(u,front-4,1,2,G[4]);rect(u,back+3,1,2,G[1])
    }
    for(let i=0;i<rx*ry*.12;i++){
      let u=rnd(rx*2)-rx,v=rnd(ry*2)-ry;
      if((u/rx)**2+(v/ry)**2>.84)continue;
      const t=rnd(5)+1;
      rect(x+u,y+v,rnd(4)+1,1,G[t]);if(!rnd(5))rect(x+u+1,y+v-1,1,2,G[t])
    }
    if(blue){
      for(let side of [-1,1]){
        for(let i=0;i<20;i++){
          let dx=side*(rx*.64+rnd(round(rx*.25)));
          oval(x+dx,y+ry*(rnd(8)*.1-.45),4+rnd(9),1+rnd(4),i%3?'#e8faff':'#bbf1ff')
        }
      }
    }
    for(let i=0;i<rx/5;i++){
      const dx=rnd(rx*2-12)-rx+6;
      const v=outline[dx+rx][1]+4+rnd(6);
      rect(x+dx,v,2+rnd(6),1,pal.foam);
      if(i%4===0)stone(a,x+dx,v,2+rnd(4),pal,blue)
    }
    return dx=>outline[clamp(round(dx)+rx,0,rx)]
  }
  function dirt(a,pts,s,pal){
    const {bar,rnd,rect,line}=a,c=pal.path;
    line(pts,c[0],s+3);line(pts,c[1],s+1);line(pts,c[2],s-1);
    for(let j=0;j<pts.length-2;j+=2){
      const d=Math.hypot(pts[j]-pts[j+2],pts[j+1]-pts[j+3]);
      for(let i=0;i<d*.38;i++){
        const f=rnd(100)*.01,rx=rnd(s-1)-s*.5,ry=rnd(s-1)-s*.5;
        rect(pts[j]*(1-f)+pts[j+2]*f+rx,pts[j+1]*(1-f)+pts[j+3]*f+ry,1+rnd(4),1,c[rnd(3)+1])
      }
    }
  }
  function brook(a,x,y,dx,w,outline,pal){
    const {rect,bar,oval}=a;
    const [front,bot]=outline(dx);
    let u=x+dx;
    for(let j=front-25;j<=front;j++){
      let cx=u+round((front-j)*.53*sin((front-j)*.15));
      rect(cx-w-2,j,2*w+4,1,pal.grass[0]);
      rect(cx-w-1,j,2*w+2,1,'#238dbb');
      rect(cx-w+2,j,w*1.4,1,'#4deae5');rect(cx-w+2,j,2,1,white)
    }
    for(let i=-w;i<=w;i++){
      const d=abs(i)/w;
      rect(u+i,front-2,1,bot-front+5,d>.9?'#123f83':d>.6?'#168ce6':d>.49?'#9cffff':'#3edce9')
    }
    oval(u,bot+3,w+6,3,pal.rim);oval(u,bot+2,w+3,2,white);
    a.motion(t=>{
      for(let j=0;j<2*w;j+=3){
        const len=bot-front-3;
        rect(u-w+j,front+floor((t*41+j*17)%len),2,3+j%3,white)
      }
      for(let k=0;k<7;k++){
        const r=(t*1.4+k/7)%1,cx=u+(k%2?1:-1)*(4+r*w);
        oval(cx,bot+1-r*(1-r)*17,1+round((1-r)*2),2,white)
      }
    })
  }
  function grove(a,x,y,rx,ry,pal,blue,big){
    const {rnd,oval}=a;
    const items=[];
    for(let i=0;i<(big?43:23);i++){
      let f=pi*(.9+i*.045)+i*2.68;
      f=pi+(f%pi);
      let dx=round(rx*.88*cos(f)),dy=round(ry*.88*sin(f));
      if(abs(dx)<rx*.28&&rnd(3))continue;
      let h=14+rnd(big?32:23)+round(-dy*.13);
      items.push([dx,dy,h])
    }
    items.sort((a,b)=>a[1]-b[1]);
    for(let [dx,dy,h] of items){
      oval(x+dx,y+dy,h*.32,3,pal.grass[0]);
      if(!blue&&rnd(3)===0)oak(a,x+dx,y+dy,h*.76,pal,rnd(9)===1);
      else pine(a,x+dx,y+dy,h,pal,blue&&rnd(4)!==1)
    }
  }

  // The star dome, a brass orrery, and a chalkboard identify the math island.
  function observatory(a,x,y,pal){
    const {rect,box,oval,bar,poly,ring,ball,line}=a;
    const plum='#503779',iris='#845ec3',pink='#cfa1ff',mint='#5ff5eb';
    oval(x,y+6,67,13,pal.grass[0]);
    for(let side of [-1,1]){
      const l=x+side*43;
      box(l-12,y-37,25,40,'#eab281');
      box(l-14,y-43,29,9,plum);rect(l-12,y-42,25,2,pink);
      poly([l-15,y-43,l,y-68,l+15,y-43],iris,ink);
      poly([l,y-66,l+13,y-44,l,y-44],plum);
      bar(l-10,y-47,l-3,y-60,pink,2);
      windowAt(a,l-3,y-28,7,13);
      rect(l-9,y-6,19,6,plum);
      star(a,l,y-68,3,yellow);
    }
    box(x-41,y-55,83,57,'#f6c784');
    rect(x-37,y-53,67,51,'#ffecbf');rect(x+28,y-54,8,52,'#d88c72');
    for(let j=-2;j<=2;j++){
      const u=x+j*15;
      box(u-6,y-35,13,33,plum);
      rect(u-5,y-34,10,26,'#305c8d');
      rect(u-4,y-32,7,16,mint);rect(u-1,y-32,1,16,plum);
      rect(u-4,y-24,8,2,plum);
      box(u-9,y-38,5,37,'#ffdd9c');
      rect(u-8,y-36,1,33,white);
    }
    box(x+36,y-38,5,37,'#df9878');
    box(x-46,y-51,93,12,plum);rect(x-44,y-49,89,3,iris);rect(x-42,y-45,85,2,yellow);
    // Set the equator of the shaded dome on the cornice.
    for(let row=0;row<=42;row++){
      const r=round(sqrt(43*43-row*row));
      rect(x-r,y-52-row,r*2+1,1,ink);
      rect(x-r+2,y-52-row,2*r-3,1,plum);
      rect(x-r+2,y-52-row,round(r*1.5)-2,1,iris);
      rect(x-r+3,y-52-row,round(r*.49),1,'#ae86e0');
      for(let j of [-.66,0,.66])rect(x+round(r*j),y-52-row,2,1,'#674797')
    }
    box(x-46,y-57,93,8,plum);rect(x-45,y-56,91,2,yellow);
    line([x-22,y-74,x-4,y-83,x+11,y-67,x+28,y-72],ivory);
    for(let [dx,dy] of [[-22,-74],[-4,-83],[11,-67],[28,-72]])star(a,x+dx,y+dy,2,white);
    box(x-7,y-100,15,8,plum);rect(x-5,y-99,11,2,yellow);
    flag(a,x,y-119,'#ad6bd3',15);
    for(let j=0;j<=3;j++)box(x-21-j*3,y+j*3,43+j*6,4,j%2?ivory:'#d4a9bf');
    ball(x,y-18,15,18,plum);
    rect(x-14,y-17,29,18,plum);rect(x-10,y-15,20,16,'#2e3159');
    rect(x-7,y-29,15,3,yellow);
    for(let d of [-4,4])rect(x+d-1,y-28,3,11,yellow);
    // A tilted orbit animated over the eastern terrace.
    const dx=x+83,dy=y-43;
    poly([dx-19,dy+53,dx-5,dy+14,dx+6,dy+14,dx+19,dy+53],iris,ink);
    box(dx-21,dy+47,43,7,plum);rect(dx-19,dy+48,39,2,yellow);
    ring(dx,dy,33,33,ink,5);ring(dx,dy,33,33,gold,3);ring(dx,dy,33,33,yellow);
    const orbit=t=>[dx+42*cos(t)-5*sin(t),dy+14*cos(t)+14*sin(t)];
    line(Array.from({length:65},(_,j)=>orbit(j*tau/64)).flat(),ink,4);
    line(Array.from({length:65},(_,j)=>orbit(j*tau/64)).flat(),yellow,2);
    ball(dx,dy,17,17,'#644393');oval(dx-3,dy-3,13,13,'#a07ae4');
    star(a,dx-4,dy-5,6,white);
    a.motion(t=>{
      const [p,q]=orbit(t*.93);
      ball(p,q,6,6,coral);a.rect(p-2,q-3,3,2,ivory);
      const [u,v]=orbit(t*.93+pi);
      ball(u,v,5,5,mint)
    });
    // A pair of graduated set squares on the west lawn.
    const u=x-89,v=y-8;
    for(const [dy,dx,f] of [[-12,6,coral],[2,-5,yellow]]){
      const l=u+dx,t=v+dy;
      poly([l-25,t,l-25,t-61,l+17,t],f,ink);
      poly([l-15,t-11,l-15,t-33,l-1,t-11],pal.grass[1],ink);
      for(let i=0;i<10;i++)rect(l-24,t-5-i*5,i%2?3:5,1,root);
      bar(l-23,t-54,l-23,t-4,ivory);
    }
    box(u-14,v-20,39,30,root);box(u-12,v-18,35,26,'#155659');
    bar(u-8,v-5,u+1,v-5,white,2);bar(u-4,v-10,u-4,v,white,2);
    rect(u+6,v-8,12,2,yellow);rect(u+6,v-3,12,2,yellow)
  }
  // The two tracks on the station sign share the same destination.
  function clockTower(a,x,y){
    const {rect,box,oval,bar,poly,ring,line}=a;
    const tile='#d44532',brick='#af4a31',stone='#ffe4aa',shade='#e99650',slate='#195366';
    oval(x,y,56,8,'#58403265');
    for(const d of [-1,1]){
      const u=x+35*d;
      box(u-17,y-36,35,36,shade);
      rect(u-16,y-32,31,25,stone);
      for(let i=-1;i<=1;i++){
        const v=u+i*10;
        windowAt(a,v-3,y-26,7,13);
        rect(v-3,y-9,7,3,brick)
      }
      poly([u-21,y-33,u-13,y-48,u+12,y-48,u+20,y-33],tile,ink);
      rect(u-14,y-47,28,3,coral);rect(u-19,y-36,37,3,wine);
      box(u-22,y-34,44,5,slate);
      for(let j=-16;j<=16;j+=4)rect(u+j,y-40,2,3,'#f5803d')
    }
    box(x-22,y-88,45,89,brick);rect(x-19,y-85,35,84,stone);
    rect(x+12,y-83,5,82,shade);
    for(const u of [x-20,x+15]){
      rect(u,y-91,5,90,'#c5693d');
      for(let v=y-85;v<y-1;v+=8)rect(u,v,5,3,'#f1aa59')
    }
    box(x-24,y-46,49,6,gold);rect(x-22,y-45,44,1,white);
    poly([x-26,y-87,x-14,y-100,x,y-127,x+14,y-100,x+26,y-87],tile,ink);
    poly([x,y-123,x+13,y-99,x+23,y-89,x+6,y-91],wine);
    line([x-23,y-89,x-12,y-100,x,y-123],yellow,2);
    box(x-26,y-90,53,6,slate);rect(x-24,y-89,49,1,'#67c5b6');
    flag(a,x,y-140,coral,14);
    const cy=y-66;
    oval(x,cy,21,21,ink);oval(x,cy,19,19,gold);oval(x,cy,17,17,ivory);
    ring(x,cy,16,16,brick);
    for(let j=0;j<12;j++)rect(x+13*cos(j*pi/6)-1,cy+13*sin(j*pi/6)-1,2,2,j%3?brick:ink);
    a.motion(t=>{
      bar(x,cy,x+8*sin(t*.07-1),cy-8*cos(t*.07-1),ink,3);
      bar(x,cy,x+12*sin(t*.84+.7),cy-12*cos(t*.84+.7),ink,2);oval(x,cy,2,2,red)
    });
    oval(x,y-21,13,13,brick);rect(x-13,y-21,27,21,brick);
    oval(x,y-21,10,10,slate);rect(x-10,y-21,21,20,slate);
    for(let j=-1;j<=1;j++)rect(x+j*6-2,y-20,4,14,'#66bfd0');
    box(x-17,y-3,35,5,'#dcc596');box(x-19,y+1,39,4,ivory)
  }
  function island(blue,id=-1,discovery=false,landmark=null,math=false){
    const station=landmark===clockTower;
    const dispatch=landmark===dispatchHall,relay=landmark===relayDish,branch=landmark===branchingTree,ai=landmark===learningDome;
    const big=id===-1,seed=365+id*537+Number(blue)*187+(math?827:0);
    const pal=station||dispatch?{...palette[0],
      leaf:['#643844','#a7482f','#cf5328','#fa8829','#ffb935','#ffe582'],
      pine:['#343952','#15516a','#207673','#40a78c','#6ece8f','#cef48b'],
      grass:['#836038','#b28139','#ddae46','#f5cb5b','#ffe184','#fff5bd']
    }:math||ai?{...palette[1],
      leaf:['#393656','#693278','#b952aa','#ea84bd','#ffb5dc','#ffe6ee'],
      pine:['#323464','#493586','#6a5eb2','#9b85dd','#c8afff','#ffe0ff'],
      grass:['#3a6978','#4fa58a','#71cda7','#93dfae','#bfe39a','#eef4bb'],
      rock:['#363058','#573769','#794c88','#ad6eab','#d894b9','#f4c1ca']
    }:palette[+blue];
    const sz=big?[340,264,170,165,151,56,26]:[198,227,99,154,87,34,19];
    const [w,h,x,y,rx,ry,cliff]=sz;
    const pic=picture(w,h,seed,a=>{
      const {rnd,rect,bar,oval,poly}=a;
      const outline=land(a,x,y,rx,ry,cliff,pal,blue,seed);
      const T=(u,v,s)=>pine(a,x+u,y+v,s,pal,blue);
      const O=(u,v,s,f)=>oak(a,x+u,y+v,s,pal,f);
      const H=(u,v,s,b=blue)=>hut(a,x+u,y+v,s,b);
      const R=(u,v,r)=>stone(a,x+u,y+v,r,pal,blue);
      grove(a,x,y,rx,ry,pal,blue,big);
      if(big){
        dirt(a,[x-128,y+5,x-90,y+7,x-40,y+18,x,y+4,x+46,y+17,x+76,y+9,x+131,y+2],10,pal);
        dirt(a,[x+8,y+4,x-11,y+17,x+3,y+29,x+33,y+37,x+37,y+51],10,pal);
        if(landmark && !station){
          const web=landmark===webTheater,chip=landmark===chipWorks;
          T(-127,3,42);O(-103,-6,48,web);T(125,7,44);O(101,-2,51,web);
          H(-105,14,.92,chip);H(108,16,.87,web);
          if(dispatch)crane(a,x-80,y-5,pal);
          else if(relay)beacon(a,x-78,y-6,true);
          else if(branch)windmill(a,x-80,y-5,pal);
          else if(ai)robotLab(a,x-79,y-4,pal);
          else if(chip)engine(a,x-77,y-8,pal);
          else if(web)carousel(a,x-80,y-2);
          else beacon(a,x-75,y-7,false);
          if(dispatch)engine(a,x+76,y-4,pal);
          else if(relay)launchpad(a,x+77,y-4,pal);
          else if(branch)O(75,-5,71,false);
          else if(ai)carousel(a,x+78,y-8);
          else if(web)wheel(a,x+77,y-9,35);
          else if(chip)robotLab(a,x+73,y-2,pal);
          else windmill(a,x+75,y-4,pal);
          landmark(a,x,y+4,pal,blue);
          brook(a,x,y,53,8,outline,pal);
          person(a,x-24,y+22,red);person(a,x+14,y+26,'#754acc');
          pennants(a,x-73,y-10,x-34,y+9);
          T(83,22,20);R(-55,34,6)
        }else if(station){
          O(-96,-9,61);T(-127,1,40);H(-111,10,1);
          O(92,-9,52);O(118,6,38);T(71,-9,53);H(108,14,.86);
          clockTower(a,x-11,y+1);
          // A miniature branching railway with painted stops and a passing train.
          const track=[x-93,y+8,x-52,y+24,x+15,y+24,x+55,y+8,x+90,y+8];
          const spur=[x-29,y+24,x-13,y+38,x+25,y+38,x+40,y+14];
          for(const path of [track,spur]){
            a.line(path,root,6);a.line(path,ivory,3);a.line(path,'#bd7241',1)
          }
          for(const [u,v] of [[-29,24],[25,38],[40,14]])a.ball(x+u,y+v,5,5,coral);
          a.motion(t=>train(a,x-5+18*sin(t*.6),y+21,t));
          brook(a,x,y,63,8,outline,pal);T(85,15,29);R(74,32,6)
        }else if(math){
          observatory(a,x-3,y,pal);
          T(-130,7,36);O(-123,13,31,true);H(-60,17,.8,false);
          T(120,4,41);T(131,10,26);O(104,23,32,true);H(59,19,.76,true);
          brook(a,x,y,-44,8,outline,pal);R(-55,32,6);
          person(a,x-5,y+22,red);person(a,x+8,y+26,'#754acc')
        }else if(!blue){
          treeHouse(a,x+17,y-25,pal,true);
          wheel(a,x-74,y,49);
          windmill(a,x+89,y+1,pal);
          T(55,4,38);T(48,6,25);H(63,15,.84);
          T(-125,7,35);T(-132,9,24);O(-109,14,24);H(-94,15,.83);
          carousel(a,x-21,y+29);
          H(113,8,.92,true);T(124,7,33);O(93,26,24,true);T(100,30,19);
          brook(a,x,y,52,9,outline,pal);
          R(63,34,6);R(70,34,4)
        } else{
          castle(a,x-28,y-8,true);
          coaster(a,x+68,y+9,1.07);
          T(-80,0,36);T(-91,8,31);T(-98,5,41);
          H(-122,8,.83);T(-130,6,34);H(-74,22,.97);T(-58,25,22);
          H(26,16,.84,false);T(31,19,17);T(108,19,29);T(126,5,39);
          oval(x+62,y+28,21,5,'#276965');
          boxHouse(a,x+60,y+25);
          brook(a,x,y,-45,9,outline,pal);
          R(-59,29,6);R(-62,31,3);
        }
        for(let i=0;i<7;i++){
          const u=round(-40+i*13+sin(i*9)*2);
          if(!blue&&i<5)continue;
          const v=y+22+round(10*sin(i*5+2));
          person(a,x+u,v,[red,'#524cc1',yellow,'#48aab9'][i%4])
        }
        pennants(a,x-101,y-14,x-42,y-9,7,6);
        pennants(a,x+47,y-3,x+101,y-12,7,7)
      }else{
        dirt(a,[x-63,y-1,x-24,y+9,x+13,y+6,x+35,y+14,x+65,y+3],6,pal);
        dirt(a,[x+4,y,x-11,y+16,x-5,y+29],7,pal);
        const names=blue?['factory','crane','wheel','coaster','lab','castle']:['oak','mill','wheel','carousel','bot','castle'];
        const kind=discovery?(blue?
          ['factory','castle','launch','oak','coaster','mill','beacon','crane','carousel','wheel','bot','lab']:
          ['bot','beacon','castle','factory','crane','wheel','oak','carousel','launch','mill','lab','coaster'])[id]:names[id];
        const dx=id===5?0:id%2?-4:4;
        if(landmark)landmark(a,x+dx,y+4,pal,blue);
        else ride(kind,a,x+dx,y+4,pal,blue);
        if(id===2||id===4)H(-48,11,.71,!blue);
        if((id===1&&!blue)||id===0)H(43,13,.81,blue);
        if(id===3)H(blue?36:46,18,.69);
        if(id===0||id===3||id===4)brook(a,x,y,-35,6,outline,pal);
        T(-64,8,33);T(-70,11,20);T(62,6,36);T(68,10,19);
        if(id!==4)O(-53,15,19,id%2===1);
        if(id===5||id===2)T(50,16,27);
        if(!blue&&(id===2||id===4))O(44,14,22,true);
        person(a,x-15,y+12,coral);person(a,x+12,y+14,'#397ebc');
        for(const side of [-1,1]){
          rect(x+side*27,y+7,1,10,root);
          boxLamp(a,x+side*27,y+7);
          if(id===5)flag(a,x+side*26,y-6,red,9)
        }
      }
      // The foreground is broken up with hedges and small banks of flowers.
      for(let i=0;i<(big?105:48);i++){
        const dx=round((rnd(2*rx)-rx)*.93),v=outline(dx)[0]-rnd(big?15:10)-3;
        if(big&&abs(dx-(blue?-45:52))<12||!big&&abs(dx+35)<8||abs(dx)<9)continue;
        if(i%11===0)foliage(a,x+dx,v,3+rnd(5),pal);
        else if(i%4===0)flower(a,x+dx,v,[white,'#ff7073',yellow][rnd(3)]);
        else {rect(x+dx,v,3,1,pal.grass[1]);rect(x+dx+1,v-1,1,2,pal.grass[0])}
      }
    });
    return {...pic,x,y,rx,ry}
  }
  function boxLamp(a,x,y){
    a.box(x-2,y,5,6,yellow);a.rect(x-3,y-1,7,2,ink);a.dot(x,y+2,white)
  }
  function person(a,x,y,col){
    a.sprite(x-2,y-7,['.kkk.','krrrk','kffkk','.fff.','.rrr.','frrrf','.kkk.','.k.k.'],{k:ink,r:col,f:'#ffca81'})
  }
  function boxHouse(a,x,y){
    a.box(x-16,y-28,35,30,'#9eb6c8');a.box(x-18,y-32,39,7,'#493e75');
    a.rect(x-15,y-31,33,2,'#8be3fc');
    for(let i=0;i<4;i++)windowAt(a,x-13+i*8,y-22,6,16);
    a.motion(t=>gear(a,x,y-15,13,t*.5))
  }

  function cloudBank(a,x,y,r,soft=false){
    const {oval,rect}=a;
    const blobs=[[-.74,.22],[-.43,.32],[-.16,.51],[.19,.37],[.48,.31],[.77,.15]];
    const low=soft?'#d9f6fc':'#b1e8f8',high=soft?'#effffc':white;
    for(let k=0;k<2;k++){
      const color=k?high:low;
      for(let [u,s] of blobs){
        let cx=x+u*r-k*r*.03,r0=round(r*s),d=round(k*.105*r);
        for(let j=d;j<=r0;j++){
          let w=round(sqrt(r0*r0-j*j));
          rect(cx-w,y-j-d*.5,2*w,1,color)
        }
      }
    }
    rect(x-r*.74,y,1.54*r,2,low);
    rect(x-r*.94,y+3,.67*r,1,low);
    rect(x+r*.36,y+4,.38*r,1,low)
  }
  function horizon(a,w,h,sea,mobile){
    const {rect,rnd,oval,grad}=a;
    grad(0,0,w,sea+1,['#58bcf1','#86daf9','#c6f8fe','#fffcd6']);
    const sx=w*.869,sy=sea*.52;
    for(const radius of [32,25,21])oval(sx,sy,radius,radius,'#fff8b034');
    oval(sx,sy,18,18,'#fffde0');oval(sx,sy,16,16,'#fff7aa');
    for(let i=0;i<w/28;i++)cloudBank(a,rnd(w),sea*(.76+rnd(20)/100),19+rnd(47),true);
    for(let j=0;j<3;j++){
      let c=['#90dede','#65c6c8','#339eae'][j];
      const st=rand(272+j);
      let noise=0;
      for(let x=0;x<w;x++){
        const edge=abs(x/w-.5)*2;
        noise=clamp(noise+(st(3)-1)*.8,-4,4);
        const wave=.45+.22*cos(x*.029+j*4)+.07*sin(x*.1+j*2)+.25*cos(x*.061-4*j);
        const d=round(max(0,(wave+.5)*sea*.39*(edge**1.2+.25)-j*11+noise));
        const top=sea-d;
        rect(x,top,1,d,c);
        if(!j&&d>sea*.32+sin(x*.2)*4)rect(x,top,1,5+st(3),'#e9fff6');
        if(j===1&&x%4===0&&edge>.52)rect(x,top-rnd(6),3,7,'#65c6c8')
      }
    }
    rect(0,sea,w,1,'#e4fff0')
  }
  function coast(a,w,h,sea,blue=false,portal=false){
    const {rect,grad,oval,rnd}=a,c=palette[+blue];
    grad(0,sea+1,w,h-sea,portal?['#77e2eb','#41cedc','#25b9d9','#199fce','#157eb3']:c.sea);
    const f=rand(373);
    // Broken wave patterns in the deeper channels.
    for(let i=0;i<w*(h-sea)/124;i++){
      const x=f(w),y=sea+1+f(h-sea),k=(y-sea)/(h-sea);
      const color=['#e2ffff25','#c7ffff50','#dfffff44','#0e6fa12d','#0f7cb029','#50eff12c'][f(6)];
      rect(x,y,2+f(11),1,color);
      if(i%5===0)rect(x+4,y+2,2+f(4),1,color);
      if(k<.08&&portal)rect(x,y,8+f(25),1,'#f7fff591')
    }
    for(let i=0;i<w*(h-sea)/1540;i++){
      const x=f(w),y=sea+f(h-sea);
      rect(x,y,10+f(21),2,'#d0ffff22');rect(x-3,y+1,10+f(21),1,'#a6faff33')
    }
    if(portal){
      for(let i=0;i<w/13;i++){
        const y=sea+4+rnd(42),x=w*.87+(rnd(100)-50)*((y-sea)/26);
        rect(x,y,4+rnd(11),1,'#fffbc790')
      }
    }
  }
  function outcrop(a,x,y,r,blue,trees=true){
    const pal=palette[+blue],{oval,rnd,rect}=a;
    oval(x,y+3,r+5,r*.34,pal.wash);oval(x,y+2,r+2,r*.3,pal.foam);
    oval(x,y,r,r*.27,pal.rock[0]);
    oval(x,y-2,r-1,r*.26,pal.rock[3]);
    if(trees){
      oval(x,y-5,r,r*.29,pal.grass[1]);oval(x,y-6,r-1,r*.28,pal.grass[3]);
      for(let i=0;i<3;i++){
        const dx=(i-1)*r*.54;
        pine(a,x+dx,y-6+rnd(4),round((1.15+.3*i)*r),pal,blue)
      }
    }else stone(a,x,y-1,r*.71,pal,blue);
    stone(a,x+r*.8,y,4,pal,blue);rect(x-r,y+4,r,1,white)
  }
  function skyThings(a,w,h,sea,mobile){
    const {rect,bar,oval,poly}=a;
    const clouds=[[.049,.39,35],[.22,.75,21],[.968,.54,39],[.752,.2,27],[.885,.636,24],[.304,.12,17]];
    a.motion(t=>{
      for(const [f,d,r] of clouds){
        const x=f*w+sin(t*.063+f*33)*(mobile?12:32),y=sea*d;
        cloudBank(a,x,y,mobile?r*.65:r)
      }
      for(let i=0;i<7;i++){
        const z=(i*17%23)/23,x=(z*w+t*5)%(w+40)-20,y=sea*(.52+.18*sin(i*25)+.022*sin(i*26+t));
        let flap=round(sin(t*4+i*12)*1.4);
        bar(x-3,y-flap,x,y+1,'#29617d');bar(x,y+1,x+3,y-flap,'#29617d');
        rect(x-2,y+1,4,1,white)
      }
    })
  }
  function sparkles(a,x,y,w,h,density=2600){
    const items=[];
    for(let k=0;k<w*h/density;k++)items.push([x+a.rnd(w),y+a.rnd(h),a.rnd(500)*.113]);
    a.motion(t=>{
      for(let [u,v,f] of items){
        const q=(t*.3+f)%1;
        if(q<.43)continue;
        const dx=u+round(q*4);
        if(f%4<1)star(a,dx,v,round(2.2*sin((q-.43)/.57*pi)));
        else {
          const d=round(4*sin((q-.43)/.57*pi));
          a.rect(dx-d,v,d*2,1,'#b5faff');a.rect(dx+3,v+2,d,1,'#77e7f4')
        }
      }
    })
  }
  function balloon(a,x,y,bl=false){
    const {rect,oval,bar,poly}=a;
    x=round(x);y=round(y);
    poly([x-13,y+3,x+13,y+3,x+5,y+20,x-5,y+20],wine,ink);
    oval(x,y,15,16,wine);oval(x,y-1,14,15,bl?'#176bc5':red);
    for(let j=-15;j<=18;j++){
      const w=j<0?sqrt(1-(j/15)**2)*13:13-j*.49;
      const col=j>7?'#f6ad61':ivory;
      rect(x-w*.8,y+j,w*.38,1,col);rect(x+w*.25,y+j,w*.32,1,col);
      rect(x-w*.35,y+j,w*.28,1,bl?'#58d3ec':coral)
    }
    rect(x-4,y+18,9,3,root);bar(x-4,y+21,x-3,y+25,root);bar(x+4,y+21,x+3,y+25,root);
    a.box(x-4,y+25,9,6,'#9e6035',root);rect(x-3,y+26,7,2,yellow);
    rect(x-9,y-10,4,2,white);rect(x-11,y-7,2,3,white)
  }
  function boat(a,x,y,flip,t,small=false){
    const {rect,bar,poly}=a;x=round(x);y=round(y);
    const d=flip?-1:1;
    for(let i=0;i<9;i++){
      const m=(i*8+t*14)%33;
      rect(x-d*(10+m),y+1+sin(i*7)*m*.135,2+round(i/3),1,'#c8fff5')
    }
    rect(x-16,y+1,32,2,'#1f86ba');
    poly([x-12,y-5,x+13,y-5,x+8,y+1,x-9,y+1],root,ink);
    rect(x-11,y-4,23,2,'#f9a050');rect(x-9,y-2,17,1,red);
    rect(x-1,y-32,1,27,ink);
    poly([x+1,y-30,x+12*d,y-8,x+1,y-8],white,'#26739b');
    poly([x+2*d,y-21,x+8*d,y-14,x+2*d,y-14],red);
    poly([x-3*d,y-24,x-11*d,y-9,x-3*d,y-9],ivory);
    rect(x-1,y-32,7,3,red);rect(x-12,y,6,1,white);rect(x+4,y+1,11,1,white)
  }

  function bridge(a,x,y,u,blue=false){
    const {rect,bar,oval}=a;
    const c=palette[+blue].rock;
    const n=max(1,round((u-x)/29)),len=round((u-x)/n);
    for(let j=0;j<=n;j++){
      const v=round(x+j*len),w=len*.5;
      oval(v,y+25,10,3,'#1987a6');rect(v-11,y+26,10,1,'#86f9e9');
      a.box(v-4,y+13,9,13,c[3],c[0]);rect(v-3,y+14,3,11,c[4]);
      a.box(v-6,y+21,13,6,c[2]);rect(v-5,y+22,9,1,c[4]);
      if(j===n)continue;
      for(let k=0;k<len;k++){
        const h=round(18-sqrt(max(0,1-((k-w)/w)**2))*11);
        rect(v+k,y,1,h+3,c[0]);rect(v+k,y,1,h,c[2]);
        rect(v+k,y+h-3,1,3,k%4===0?c[1]:c[4])
      }
    }
    rect(x,y-3,u-x,7,root);rect(x,y-1,u-x,3,'#cf7950');rect(x,y-3,u-x,1,'#ffd878');
    for(let j=x;j<u;j+=6)rect(j,y-2,2,4,root);
    rect(x,y-5,u-x,2,'#4f4053');rect(x,y-4,u-x,1,white)
  }
  function train(a,x,y,t,reverse=false,mini=false){
    const {rect,box,oval}=a;
    x=round(x);y=round(y);
    const d=reverse?-1:1;
    for(let j=2;j>=0;j--){
      let u=x-j*d*18;
      rect(u-10,y-2,20,2,ink);
      if(j){
        box(u-8,y-12,17,12,j===1?'#fff2bd':'#eb9846');rect(u-9,y-13,19,3,'#a93244');
        rect(u-7,y-13,15,1,coral);rect(u-7,y-4,15,2,red);
        for(let k=-1;k<2;k++){
          rect(u+k*5-1,y-9,3,4,'#414566');rect(u+k*5-1,y-9,2,2,'#a5eefa')
        }
      }else{
        box(u-8,y-9,17,8,red);rect(u-6,y-7,13,2,coral);
        box(u-4*d-5,y-14,10,12,'#167970');rect(u-4*d-6,y-15,12,3,ink);
        rect(u-4*d-3,y-11,5,5,yellow);rect(u-4*d-3,y-11,4,2,white);
        rect(u+4*d-2,y-13,4,5,ink);rect(u+4*d-3,y-14,6,2,root);rect(u+9*d,y-7,1,3,yellow)
      }
      for(let s of [-5,5]){
        oval(u+s,y-1,3,3,ink);oval(u+s,y-1,2,2,red);rect(u+s,y-2,1,2,ivory)
      }
    }
    for(let j=0;j<7;j++){
      const f=(t*1.02+j/7)%1;
      oval(x+(4-f*31)*d,y-17-f*18,2+f*5,2+f*3,'rgba(255,255,250,'+((1-f)*.9)+')')
    }
  }
  function attractions(){
    return [()=>island(false),()=>island(true),()=>island(false,-1,false,null,true),()=>island(false,-1,false,clockTower),
      ()=>island(false,-1,false,dataTower),()=>island(false,-1,false,webTheater),()=>island(true,-1,false,chipWorks),
      ()=>island(false,-1,false,dispatchHall),()=>island(true,-1,false,relayDish),
      ()=>island(false,-1,false,branchingTree),()=>island(true,-1,false,learningDome)];
  }
  // Landing layout scales in logical pixels so sprite edges stay crisp on phones.
  function landing(w,h,tall,rows,top,labelHeight){
    const isles=attractions().map(draw=>draw());
    const columns=max(...rows),stride=(h-top)/rows.length;
    const scale=min(w/(columns*332),(stride-labelHeight*.53)/206);
    const cell=w/columns,offset=71*scale;
    const sea=round(top+stride*.24);
    const bases=[],rails=[];
    for(const [row,n] of rows.entries()){
      const spacing=n<columns?cell*1.1:cell*.985;
      const y=round(top+stride*(row+1)-labelHeight*.5-offset-stride*.063);
      for(let j=0;j<n;j++){
        const x=round(w*.5+spacing*(j-(n-1)*.5));
        const lift=n>2&&(!j||j===n-1)?stride*.048:0;
        bases.push({x,y:round(y-lift)})
      }
      if(n>1)rails.push([round(bases.at(-n).x+86*scale),round(y+6*scale),round(bases.at(-1).x-86*scale)])
    }
    const art=picture(w,h,65434,a=>{
      horizon(a,w,h,sea,tall);
      coast(a,w,h,sea,false,true);
      skyThings(a,w,h,sea,tall);
      sparkles(a,0,sea+5,w,h-sea,1190);
      outcrop(a,7,sea+16,21,false);
      outcrop(a,w-9,sea+29,21,true);
      rails.forEach(([x,y,u],i)=>bridge(a,x,y,u,i%2===1));
      a.motion(t=>{
        const [x,y,u]=rails[0];
        const f=t*.061+.32,q=f%1,d=round(floor(f)%2);
        const s=(u-x+95)*q-42;
        train(a,d?u-s:x+s,y-7,t,!!d)
      });
      a.motion(t=>{
        bases.forEach((u,j)=>{
          const item=isles[j];
          a.place(item,u.x-item.x*scale,u.y-item.y*scale,scale,t)
        })
      });
      outcrop(a,tall?-10:1,h*.953,tall?22:36,false);
      outcrop(a,tall?w+10:w-2,h*.965,tall?20:33,true);
      outcrop(a,w*.96,top+stride*1.6,11,true,false);
      outcrop(a,w*.04,top+stride*1.6,10,false,false);
      a.motion(t=>{
        balloon(a,round(w*.065)+sin(t*.12)*7,sea*.63+sin(t*.53)*4);
        balloon(a,w*.939+cos(t*.15)*5,sea*.68+sin(t*.53+3)*5,true);
        const wave=sin(t*1.5)*1.4;
        if(!tall){
          boat(a,w*.912+sin(t*.09)*w*.025,top+stride*1.42+wave,cos(t*.09)<0,t);
          boat(a,w*.085+sin(t*.12)*w*.04,top+stride*1.7+wave,cos(t*.12)<0,t);
        }else boat(a,w*.12+sin(t*.18)*.035*w,h-stride*.42+wave,cos(t*.18)<0,t);
      })
    });
    return {art,bases,scale,offset}
  }

  // Coastline seen from above. No text is drawn here: all destinations stay keyboard accessible.
  function shoreline(a,w,h,blue,tall){
    const pal=palette[+blue],{rect,rnd,oval}=a;
    for(let side of [-1,1]){
      const edge=v=>side<0?v:w-v;
      for(let k=0;k<2;k++){
        const end=i=>k===0?i:h-i;
        const radius=tall?39:83,high=tall?57:90;
        for(let x=0;x<radius;x++){
          const y=round(high*sqrt(1-(x/radius)**2)*(.95+.15*sin(.125*x+side)) - abs(sin(.26*x)*4));
          for(let i=0;i<4;i++){
            const d=y+9-i*4;
            rect(edge(x),k?h-d:0,1,d,[pal.rim,pal.foam,pal.rock[1],pal.grass[2]][i])
          }
        }
        for(let i=0;i<(tall?8:19);i++){
          const x=rnd(round(.91*radius)),y=(.15+rnd(65)*.01)*high*sqrt(1-(x/radius)**2);
          const H=13+rnd(tall?21:33),u=edge(x),v=end(y);
          oval(u,v,H*.26,3,pal.grass[0]);
          if(!blue&&i%4===0)oak(a,u,v,H*.9,pal,i%8===0);else pine(a,u,v,H,pal,blue)
        }
      }
      const yy=round((side===1?.55:.47)*h);
      outcrop(a,edge(1),yy,tall?10:22,blue);
      outcrop(a,edge(tall?13:33),yy+23,6,blue,false)
    }
    if(!tall){
      outcrop(a,w*.335,h*.104,13,blue);
      outcrop(a,w*.684,h*.139,11,blue);
      outcrop(a,w*.663,h*.922,18,blue);
      outcrop(a,w*.29,h*.933,8,blue,false)
    }
  }
  function pier(a,path,cool){
    const {rect,bar,oval}=a;
    const cap=cool?'#7586a8':'#cc8752',darkWood=cool?'#263963':'#5f4343';
    const ties=cool?'#c8d1e9':'#f7bd75';
    for(let i=0;i<path.length;i+=24){
      const [x,y]=path.at(i);
      oval(x,y+10,5,2,'#147ea7');rect(x-2,y+3,5,8,darkWood);
      rect(x-1,y+4,2,6,cap);rect(x-3,y+11,6,1,'#9df9f9')
    }
    for(let [x,y] of path.samples)rect(x-6,y-3,13,13,darkWood);
    for(let [x,y] of path.samples)rect(x-6,y-5,13,12,ink);
    for(let i=0;i<path.length;i++){
      const [x,y]=path.at(i),[u,v]=path.at(i+1);
      const d=Math.hypot(u-x,v-y)||1;
      const dx=(v-y)/d,dy=(x-u)/d;
      bar(x+dx*5,y+dy*5,x-dx*5,y-dy*5,i%4===0?darkWood:cap,2);
      if(i%4===1)bar(x+dx*5,y+dy*5,x-dx*5,y-dy*5,ties)
    }
    for(let sign of [-1,1]){
      for(let i=0;i<path.length;i++){
        const [x,y]=path.at(i),[u,v]=path.at(i+1);
        const d=Math.hypot(u-x,v-y)||1,dx=(v-y)/d,dy=(x-u)/d;
        const px=x+sign*dx*3,py=y+sign*dy*3;
        rect(px,py,2,2,darkWood);rect(px,py,2,1,cool?'#f5fbff':'#ffefb9')
      }
    }
  }
  function hub(a,x,y,blue,little){
    const {rect,oval,ring,bar}=a;
    const r=little?12:25;
    oval(x,y+6,r,round(r*.62),ink);
    oval(x,y+4,r,round(r*.62),blue?'#6271a4':'#aa6242');
    oval(x,y,r,round(r*.62),ink);oval(x,y,r-1,round(r*.62)-1,ivory);
    oval(x,y,r-4,round(r*.62)-3,gold);
    oval(x,y-1,r-5,round(r*.62)-4,blue?'#4c6598':'#166778');
    if(!little){
      ring(x,y-2,16,8,'#69e2ec',2);
      for(let i=0;i<8;i++){
        let u=x+19*cos(i*pi/4),v=y+11*sin(i*pi/4);
        rect(u-1,v-2,3,3,root);rect(u-1,v-3,3,2,white)
      }
    }
    const dh=little?6:11;
    oval(x,y-3,dh,dh*.55,ink);oval(x,y-4,dh-1,dh*.55,ivory);
    rect(x-2,y-11,5,8,gold);rect(x-1,y-10,2,7,yellow);
    oval(x,y-11,6,4,ink);oval(x,y-12,5,3,yellow);oval(x,y-13,4,2,ivory);
    a.motion(t=>{
      for(let i=0;i<12;i++){
        let p=(t*.7+i/12)%1,dx=p*r*.64,dy=-15+10*p-33*p*(1-p);
        for(let s of [-1,1])rect(x+dx*s,y+dy,2,2,i%3?white:'#75fff3')
      }
    })
  }
  // Points are the terrain anchors in logical pixels. Rail positions are sampled
  // by distance so that a turn or an uneven track does not change travel speed.
  function lagoon(w,h,blue,points,tall){
    const center=[round(w/2),round(h*.505)];
    const branches=points.map(([x,y],i)=>{
      const [u,v]=center;
      return rail([[u,v],[u+(x-u)*.48+(i===0?7:i===5?-9:0),v+(y-v)*.51+(x<u?6:-6)],[x,y]])
    });
    const art=picture(w,h,230,a=>{
      const {rect,bar,oval}=a;
      coast(a,w,h,-2,blue);
      shoreline(a,w,h,blue,tall);
      sparkles(a,0,0,w,h,1050);
      if(tall){
        // For the two-column layout, stations flank a winding central rail.
        const trunk=rail([[w*.5,points[0][1]],[w*.53,points[0][1]*.5+points[2][1]*.5],[w*.5,points[2][1]],[w*.47,points[2][1]*.5+points[5][1]*.5],[w*.5,points[5][1]]]);
        pier(a,trunk,blue);
        for(let i=0;i<6;i++){
          const [x,y]=points[i];
          branches[i]=rail([[w*.5,y],[x,y]]);
          pier(a,branches[i],blue)
        }
        center[1]=points[2][1];
        a.motion(t=>{
          const u=(.17+t*.064)%1,s=trunk.length*(1-cos(u*tau))*.5;
          tram(a,trunk,s,t,u>.5)
        })
      }else{
        for(const b of branches)pier(a,b,blue);
        a.motion(t=>{
          const m=(t*.176+.38)%6,step=floor(m);
          const path=branches[[1,3,0,5,2,4][step]];
          const progress=m-step,dist=(path.length+34)*(step%2?progress:1-progress)-8;
          if(dist>0&&dist<path.length+10)tram(a,path,dist,t,!(step%2))
        })
      }
      hub(a,...center,blue,tall);
      if(!tall)a.motion(t=>{
        boat(a,w*(.339+sin(t*.19)*.028),h*.569+sin(t*.4)*10,cos(t*.19)<0,t)
      })
    });
    return {art,branches,center}
  }
  function tram(a,path,d,t,reverse){
    const {rect,oval,box}=a,sign=reverse?-1:1;
    const [x,y]=path.at(d),[u,v]=path.at(d-9*sign);
    for(let j=1;j>=0;j--){
      let [px,py]=path.at(d-j*14*sign);
      if(j&&d-j*14*sign<=0)continue;
      oval(px,py,8,4,ink);box(px-6,py-11,13,12,j?gold:red);
      rect(px-4,py-9,9,5,'#374677');rect(px-3,py-8,6,3,'#81edfc');
      rect(px,py-9,1,5,ink);rect(px-7,py-13,15,4,ink);rect(px-6,py-12,13,2,j?'#feb343':'#fd4b47');
      rect(px-4,py-2,2,2,ivory);rect(px+3,py-2,2,2,ivory)
    }
    for(let j=0;j<4;j++){
      const f=(t*1.4+j*.25)%1;
      oval(x+(u-x)*f,y-14-f*12,1+2*f,2+2*f,'rgba(255,255,255,'+((1-f)*.8)+')')
    }
  }

  // A little garden robot marks the selected attraction and waves on arrival.
  function guide(blue){
    return picture(38,48,1991,a=>{
      const {sprite,rect,oval}=a;
      const col={k:ink,w:white,g:blue?'#4279dc':'#229564',l:blue?'#89def6':'#a5ed39',s:blue?'#85b0d6':'#86c7a1',y:yellow,b:'#132f4a',r:coral};
      a.motion(t=>{
        const jump=round(sin(t*3)*1.1),y=17+jump;
        oval(19,44,10,2,'#16395050');
        sprite(5,y,[
          '......kkk........kkk......',
          '.....klllk......klllk.....',
          '.....kglllk....klllgk.....',
          '......kggglk..klgggk......',
          '.......kkkkkkkkkkkk.......',
          '.....kkwwwwwwwwwwwwkk.....',
          '....kwwwwwwwwwwwwwwwsk....',
          '...kwwkkkkkkkkkkkkkkwsk...',
          '...kwkbbbbbbbbbbbbbbkwk...',
          '..kwskbbbbbbbbbbbbbbkswk..',
          '..kgskbbbllbbbbllbbbksgk..',
          '..kgskbbbllbbbbllbbbksgk..',
          '..kgskbbbllbbbbllbbbksgk..',
          '..kkwkbbbbbbbbbbbbbbkwkk..',
          '...kwwkkkkkkkkkkkkkkssk...',
          '....kwwwwwwwwwwwwwwwsk....',
          '.....kksssssssssssskk.....',
          '.......kkkkkkkkkkkk.......',
          '.....kkkwggggggggwkkk.....',
          '....kwwkwgggyygggwkwwk....',
          '....ksskwgggyygggwkssk....',
          '.....kkkwwggggggwwkkk.....',
          '.......kksssssssskk.......',
          '........kkkkkkkkkk........',
          '.......kgggk..kgggk.......',
          '.......kkkkk..kkkkk.......'
        ],col);
        if(t%3.7<.17)rect(13,y+10,10,2,col.b);
        const top=2+round(sin(t*3)*2);
        sprite(11,top,['kkkkkkkkkkkkkkk','kyyyyyyyyyyyyyk','.kyyyyyyyyyyyk.','..kyyyyyyyyyk..','...kyyyyyyyk...','....kryyyrk....','.....krrrk.....','......krk......','.......k.......'],col)
      })
    })
  }

  // Construction in the engineering district. The counterweight balances the jib;
  // a cable pays out while the trolley moves its load to the building.
  function crane(a,x,y,pal){
    const {rect,bar,line,box,oval,poly}=a;
    oval(x,y,47,6,pal.grass[0]);
    rect(x-39,y-69,17,69,ink);rect(x-37,y-69,13,68,yellow);
    for(let i=0;i<5;i++){
      let v=y-i*13;
      box(x-37,v-13,13,13,'#7b99ac');
      bar(x-35,v-2,x-26,v-11,'#a15632',3);
      bar(x-35,v-3,x-26,v-12,yellow,2);
      bar(x-35,v-11,x-26,v-2,ivory);
      rect(x-37,v-1,13,2,gold)
    }
    box(x-45,y-8,32,10,'#545b7a');
    for(let i=0;i<5;i++)bar(x-42+i*6,y-6,x-45+i*6,y-1,yellow,3);
    box(x-43,y-66,32,15,gold);
    box(x-40,y-64,9,11,'#2b5474');
    box(x-28,y-64,14,11,'#3c70a4');
    rect(x-27,y-63,7,6,'#81f0ff');rect(x-26,y-63,3,4,white);
    poly([x-38,y-69,x-30,y-97,x-21,y-69],yellow,ink);
    bar(x-30,y-95,x-51,y-71,ink,2);bar(x-30,y-95,x+47,y-72,ink,2);
    bar(x-30,y-91,x+19,y-72,root);
    box(x-55,y-75,110,10,yellow);rect(x-54,y-74,108,1,ivory);rect(x-54,y-67,108,2,gold);
    for(let j=0;j<12;j++){
      const u=x-53+j*9;
      line([u,y-72,u+4,y-68,u+8,y-72],'#ad5e33',2)
    }
    box(x-59,y-68,15,17,'#5a6b90');rect(x-57,y-64,11,2,red);rect(x-57,y-61,11,2,white);
    for(let j=0;j<2;j++){
      const v=y-j*15;
      box(x-3,v-14,37,15,'#4e6b8d');rect(x-2,v-13,34,3,'#a4d5e3');
      for(let k=0;k<3;k++)windowAt(a,x+1+k*11,v-12,7,9);
      box(x-6,v-16,43,5,'#dda25e')
    }
    a.motion(t=>{
      const p=(1-cos(t*.72))*.5,u=x+6+round(p*38),v=y-53+round((.5+.5*sin(t*1.44))*10);
      box(u-8,y-69,17,7,'#d53c3e');
      rect(u-4,y-63,2,v-y+60,ink);rect(u+3,y-63,2,v-y+60,ink);
      bar(u-4,v-5,u+3,v-5,ink,2);rect(u-1,v-5,2,5,gold);
      box(u-9,v,19,12,'#a64d2f');rect(u-7,v+1,15,9,red);
      for(let j=0;j<4;j++)rect(u-7+j*4,v+1,2,9,'#ff934c');
      rect(u+2,v+3,5,3,white);rect(x-31,y-99,3,3,t%2>1?red:ivory)
    })
  }
  function robotLab(a,x,y,pal){
    const {rect,bar,oval,box}=a;
    oval(x,y+1,38,8,pal.grass[0]);
    box(x-28,y-23,57,26,'#1e646a');box(x-33,y-26,67,6,ink);
    rect(x-31,y-25,63,3,'#57cea8');
    for(let i=0;i<7;i++){
      box(x-23+i*7,y-18,5,16,'#a0dfcc');rect(x-22+i*7,y-17,3,3,white)
    }
    box(x-31,y-3,63,6,'#266571');rect(x-29,y-2,59,2,'#85e596');
    bar(x,y-72,x,y-87,ink,3);
    a.poly([x,y-81,x-15,y-93,x-20,y-93,x-16,y-84,x-2,y-78],'#8be737',ink);
    a.poly([x+1,y-81,x+8,y-94,x+19,y-96,x+16,y-84,x+2,y-78],'#84cf3c',ink);
    rect(x+8,y-92,8,2,'#dbf869');
    box(x-39,y-64,79,32,'#408e82');box(x-35,y-58,71,18,'#73c8bf');
    box(x-31,y-73,63,49,'#518b99');box(x-27,y-77,55,53,'#bbdbc6');
    rect(x-30,y-71,61,38,'#b0edd2');rect(x-28,y-73,57,35,white);
    rect(x-25,y-76,51,5,white);rect(x-24,y-39,50,12,'#b8f5e6');
    box(x-25,y-68,51,33,'#234359');rect(x-22,y-64,45,25,'#14324a');
    rect(x-22,y-66,21,2,'#4b818a');rect(x-21,y-64,7,1,'#7cd0c2');
    rect(x-19,y-45,5,3,coral);rect(x+15,y-45,5,3,coral);
    rect(x-4,y-45,9,1,'#78ffff');rect(x-2,y-44,5,1,'#a1ffff');
    a.motion(t=>{
      const dx=round(sin(t)*2),h=t%3.4<.22?1:9;
      for(let s of [-1,1]){
        const u=x+11*s+dx;
        rect(u-2,y-51-h*.55,5,h,'#56f6c2');rect(u-1,y-51-h*.55,2,2,white)
      }
      for(let j=0;j<5;j++)rect(x-11+j*5,y-31,3,2,(floor(t*3+j)%4)?'#13868a':yellow);
      if(sin(t*2)>.4)star(a,x-36,y-74,3,white);
      if(sin(t*2)<-.4)star(a,x+29,y-82,4,yellow)
    })
  }
  function expedition(w,h,blue,points,cols){
    const waypoints=[];
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i];
      if(i&&i%cols===0){
        const side=x>w/2?1:-1;
        waypoints.push([x+side*w/cols*.27,(y+points[i-1][1])/2])
      }
      waypoints.push([x,y])
    }
    const path=rail(waypoints);
    return picture(w,h,3321,a=>{
      coast(a,w,h,-2,blue);
      shoreline(a,w,h,blue,true);
      for(let i=1;i<12/cols;i++){
        const y=i*h/(12/cols);
        outcrop(a,round((i%2?.25:.75)*w),round(y),17,blue);
        outcrop(a,round((i%2?.25:.75)*w+21),round(y)+6,6,blue,false)
      }
      sparkles(a,0,0,w,h,1430);
      pier(a,path,blue);
      a.motion(t=>{
        const f=(t*.021+.11)%1,position=f<.5?f*2:2-f*2;
        tram(a,path,position*path.length,t,f>.5);
        const y=h/(12/cols);
        boat(a,w*(.53+.09*sin(t*.26)),y*1.025+sin(t)*2,cos(t*.26)<0,t,true);
        boat(a,w*(.28+.06*sin(t*.24)),y*2.025+sin(t+2)*2,cos(t*.24)<0,t,true)
      })
    })
  }
  return {picture,rand,star,island,attractions,rail,palette,clamp,landing,lagoon,guide,expedition,ride,oak,pine,hut,person,flower,stone,boat,pennants,coast,shoreline,sparkles,tram,pier,outcrop};
})();
