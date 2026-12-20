// CodeTree trail atlas. One map pixel covers two world coordinates at 100%.
// Build a distance field once, then paint a small number of visible terrain tiles.
// Moving rides, guide and water highlights share the park's animation clock.
const TrailArt=(()=>{
  const {picture,palette,ride,pine,oak,stone,flower,hut,person,pennants,boat}=ParkArt;
  const {floor,ceil,round,abs,min,max,sin,cos,sqrt}=Math;
  const tile=384;
  const pal=palette[+bluePark];
  const little=new Uint8Array(new Uint32Array([1]).buffer)[0];
  const tint=s=>{
    const rgb=parseInt(s.slice(1),16);
    return little?0xff000000|(rgb&255)<<16|rgb&0xff00|rgb>>>16:rgb<<8|255
  };
  const colors=(...list)=>list.map(tint);
  const water=colors(pal.sea[3],pal.sea[2],pal.sea[1],pal.sea[0],pal.foam,'#f8fff6');
  const rim=colors(pal.rock[0],pal.rock[2],pal.rock[4],pal.rock[5],pal.grass[0],pal.grass[1]);
  const green=bluePark?
    [colors('#72bbaf','#8ad6bd','#a1dec1','#b8ebce'),colors('#8dc7c3','#a8dcd6','#bee8dc','#e0f5e4'),colors('#92beca','#a7d5dd','#c8e8ec','#edfaf7')]:
    [colors('#84c64d','#9fdb55','#b6e662','#cceb70'),colors('#61b75e','#7dcf61','#94dc73','#b6e47e'),colors('#cc9f4b','#e9b858','#f1cd6d','#ffdf87')];
  const hash=(x,y)=>{
    let v=Math.imul(x,1597334677)^Math.imul(y,3812015801);
    v=Math.imul(v^v>>>16,0x45d9f3b);return (v^v>>>16)>>>0
  };
  function distanceField(graph){
    // Four terrain pixels per cell. Stamps encode clearance from roads and stops.
    const {left,top,right,bottom}=graph.bounds;
    const x0=floor(left/8)-36,y0=floor(top/8)-36;
    const w=ceil(right/8)-x0+36,h=ceil(bottom/8)-y0+36;
    const road=new Float32Array(w*h).fill(36**2),nodes=new Float32Array(w*h).fill(36**2);
    function stamp(grid,px,py,r){
      const x=px/8-x0,y=py/8-y0;
      for(let j=max(0,ceil(y-r));j<=min(h-1,y+r);j++){
        const dy=(j-y)**2;
        for(let i=max(0,ceil(x-r));i<=min(w-1,x+r);i++){
          const k=j*w+i,d=dy+(i-x)**2;
          if(d<grid[k])grid[k]=d
        }
      }
    }
    for(const {x,y} of graph.nodes)stamp(nodes,x,y,32);
    for(const {rail} of graph.roads)for(let d=0;d<=rail.length;d+=10){
      const [x,y]=rail.at(d);stamp(road,x,y,24)
    }
    for(let k=0;k<road.length;k++){road[k]=sqrt(road[k])*4;nodes[k]=sqrt(nodes[k])*4}
    function at(field,x,y){
      x=x*.25-x0;y=y*.25-y0;
      const i=floor(x),j=floor(y);
      if(i<0||i>=w-1||j<0||j>=h-1)return 144;
      const k=j*w+i,a=x-i,b=y-j;
      return (1-b)*((1-a)*field[k]+a*field[k+1])+b*((1-a)*field[k+w]+a*field[k+w+1])
    }
    return {street:(x,y)=>at(road,x,y),town:(x,y)=>at(nodes,x,y)}
  }
  function geography(graph){
    const {street,town}=distanceField(graph);
    // Work in global coordinates so the shoreline and rivers meet at tile edges.
    function terrain(x,y){
      const s=street(x,y),n=town(x,y),rough=(hash(x>>1,y>>1)%9-4)*.35;
      const channel=abs(((x+209+sin(y*.036)*14+sin(y*.091+x*.014)*5)%321+321)%321-160);
      const noise=sin(x*.051+y*.02)*6+cos(x*.016-y*.07)*8+sin(x*.17-y*.056)*2+rough;
      const coast=max(69-s,109-n)+noise;
      const river=channel-16+sin(y*.055+x*.027)*4+rough;
      return min(coast,max(river,39-n+noise*.25))
    }
    function biome(x,y){
      if(bluePark)return abs(y)>265||x>1520?2:x<445||y<10?1:0;
      return x>950&&y<-155||x>1800&&y>165?2:y>190||x>505&&x<815||x>1610&&y<60?1:0
    }
    function color(x,y,d){
      if(d<-34)return water[0];
      if(d<-21)return water[1];
      if(d<-9)return water[2];
      if(d<-2)return water[3];
      if(d<0)return water[4+(hash(x,y)%3===0?1:0)];
      if(d<4.6){
        const wall=terrain(x,y-3)>d;
        if(!wall)return d<1?rim[0]:d<3?rim[2]:rim[3];
        return d<.7?rim[0]:d<2.8?rim[1]:rim[2]
      }
      if(d<7.5)return d<6?rim[4]:rim[5];
      const p=sin(x*.071+y*.038)*.6+cos(y*.128+x*.025)*.45+sin(y*.043-x*.024)+((hash(x>>2,y>>1)%9)-5)*.062;
      return green[biome(x,y)][p<-.92?0:p<.03?1:p<1.31?2:3]
    }
    return {street,town,terrain,biome,color}
  }
  function mountain(a,x,y,s){
    const c=pal.rock;
    a.oval(x+3,y,round(s*.72),5,pal.grass[1]);
    a.poly([x-s*.8,y,x-s*.45,y-s*.63,x-3,y-s,x+1,y-s-2,x+s*.65,y-8,x+s*.84,y,x,y+3],c[1],c[0]);
    a.poly([x-s*.76,y-1,x-2,y-s+1,x+1,y-s,x+s*.24,y-8,x-1,y-14,x-7,y-4,x-6,y-12,x-s*.48,y],c[3]);
    a.poly([x-s*.53,y-s*.45,x,y-s-1,x+s*.44,y-s*.43,x+6,y-s*.57,x+5,y-s*.39,x-3,y-s*.63,x-8,y-s*.47,x-9,y-s*.58],bluePark?'#e2fdff':'#fff6d3');
    a.bar(x-s*.44,y-s*.51,x-2,y-s+1,'#fffefa',2)
  }
  function greenery(a,x,y,seed,dry){
    const h=14+seed%18;
    a.oval(x+2,y,round(h*.45),round(h*.13),dry?'#c6924d':pal.grass[1]);
    if(seed%3===1)oak(a,x,y,h,pal,dry||seed%17===0);
    else pine(a,x,y,h,pal,bluePark&&seed%3===0)
  }
  function landscape(a,ox,oy,geo,graph,foam){
    const {street,town,terrain,biome,color}=geo;
    const {w,h,rnd,rect,oval}=a;
    const above=(x,y)=>terrain(x+ox,y+oy);
    a.raster(pixels=>{
      for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++)pixels[k]=color(ox+i,oy+j,above(i,j))
    });
    for(let k=0;k<w*h/38;k++){
      const x=rnd(w),y=rnd(h),d=above(x,y);
      if(d<-5){
        rect(x,y,2+rnd(10),1,rnd(3)?'#f1fff438':'#174a7f24');
        if(rnd(70)===0)foam.push([x,y,rnd(40)]);
      }else if(d>9){
        rect(x,y,1+rnd(5),1,rnd(2)?'#fffab64d':'#17625325');
        if(rnd(10)===0){rect(x-1,y-2,1,2,'#3078597a');rect(x+1,y-1,1,2,'#30785988')}
      }
    }
    // Use repeatable world-space prop positions, including outside the tile.
    // This lets a large tree or peak overlap another tile without being clipped.
    for(let cy=floor((oy-12)/11);cy<=(oy+h+65)/11;cy++){
      for(let cx=floor((ox-42)/11);cx<=(ox+w+42)/11;cx++){
        const m=hash(cx,cy),u=cx*11+(m>>>4)%10,v=cy*11+(m>>>12)%10;
        const x=u-ox,y=v-oy,d=terrain(u,v),dry=!bluePark&&biome(u,v)===2;
        const gap=street(u,v),next=town(u,v);
        if(d<-29&&m%851===0){boat(a,x,y,m%2,2,true);continue}
        if(d<6||gap<12||next<30)continue;
        const grove=sin(u*.086+v*.041)+cos(v*.104)+sin(v*.068-u*.03);
        if(next>75&&gap>66&&m%79===0)mountain(a,x,y,33+m%18);
        else if(gap>23&&next>46&&(m%9===0||grove>.88&&m%4!==0||d<11&&m%2===0))greenery(a,x,y,m,dry);
        else if(gap>16&&next>37&&m%31===0)stone(a,x,y,3+m%4,pal,bluePark);
        else if(gap>24&&next>49&&m%149===0)hut(a,x,y,.74,bluePark);
        else if(m%7===0){
          const col=['#fffde3','#fffb6c','#fc6381','#fafaff'][m%4];
          flower(a,x,y,col);if(m%2===1){flower(a,x+5,y-1,col);flower(a,x+2,y-4,col)}
        }
      }
    }
    paintRoads(a,ox,oy,graph,terrain);
    for(const n of graph.nodes){
      const x=n.x/2-ox,y=n.y/2-oy;
      if(x<-64||y<-50||x>w+64||y>h+66)continue;
      oval(x,y+1,25,9,'#8d5c39');oval(x,y-1,25,9,'#efaa57');oval(x,y-2,23,8,'#fff2af');
      oval(x,y-3,21,6,bluePark?'#b3dee8':'#d4ea79');
      for(const s of [-1,1]){
        pine(a,x+s*19,y-4,13+abs(round(n.x*.029+s))%10,pal,bluePark);
        flower(a,x+s*21,y+1,'#fff7c8')
      }
      if(n.c===DATA.prefix+'01'){
        hut(a,x-26,y-6,.79,bluePark);pennants(a,x-25,y-22,x+26,y-19,6,5);
        person(a,x+19,y,bluePark?'#3d89dc':'#dc3c43')
      }
    }
  }
  function paintRoads(a,ox,oy,graph,terrain){
    const paths=[];
    for(const {a:start,b:end,rail} of graph.roads){
      if(start.x/2>ox+a.w+32||end.x/2<ox-32)continue;
      const path=[];
      for(let d=0;d<=rail.length;d+=2){
        const [px,py]=rail.at(d),x=px/2-ox,y=py/2-oy;
        if(x<-13||y<-13||x>a.w+13||y>a.h+13)continue;
        const [u,v]=rail.at(d+4);
        const r=Math.hypot(u-px,v-py)||1;
        path.push({x,y,d,dx:(u-px)/r,dy:(v-py)/r,bridge:terrain(x+ox,y+oy)<10})
      }
      if(path.length)paths.push(path)
    }
    for(const [radius,land,bridge,offset] of [[7,'#a36b41','#333652',2],[7,'#cb843f','#693e38',0],[6,'#f2b251','#e28c48',0],[5,'#ffe197','#ffcc70',0],[4,'#fff0b0','#cf7541',0]]){
      for(const path of paths)for(const p of path){
        const x=round(p.x),y=round(p.y)+offset;
        a.rect(x-radius,y-radius,2*radius+1,2*radius+1,p.bridge?bridge:land)
      }
    }
    for(const path of paths)for(const {x,y,d,dx,dy,bridge} of path){
      if(bridge){
        if(d%8===0)a.bar(x-dy*5,y+dx*5,x+dy*5,y-dx*5,'#663d35',2);
        if(d%8===2)a.bar(x-dy*5,y+dx*5,x+dy*5,y-dx*5,'#ffbf62');
        if(d%18===0)for(const s of [-7,7])a.box(x-dy*s-1,y+dx*s-3,4,5,'#ffb865','#693830')
      }else if(d%14===0){
        const s=d%28?3:-3;
        a.rect(x-dy*s,y+dx*s,2,1,'#e7af63')
      }
    }
    for(const {rail} of graph.roads){
      const d=rail.length*.5,[x,y]=rail.at(d),[u,v]=rail.at(d+3);
      if(x/2<ox-10||x/2>ox+a.w+10||y/2<oy-10||y/2>oy+a.h+10)continue;
      const dx=(u-x)/3,dy=(v-y)/3,X=x/2-ox,Y=y/2-oy;
      const arrow=[X-2*dx-3*dy,Y-2*dy+3*dx,X+2*dx,Y+2*dy,X-2*dx+3*dy,Y-2*dy-3*dx];
      a.line(arrow,'#fffada',4);a.line(arrow,'#af5d28',2)
    }
  }
  const sprites=new Map();
  function landmark(c){
    const i=Number(c.slice(-2))-1;
    const styles=bluePark?['beacon','factory','bot','lab','wheel','castle','crane','mill','launch','coaster','carousel','oak']:
      ['oak','mill','wheel','lab','carousel','castle','beacon','coaster','launch','factory','bot','crane'];
    const kind=styles[Trails.records[c]?(i*7+floor(i/5)*4+3)%styles.length:i===23?5:i%styles.length];
    if(!sprites.has(kind))sprites.set(kind,picture(172,162,763+i,a=>ride(kind,a,86,146,pal,bluePark)));
    return sprites.get(kind)
  }
  // Returning from a worksheet reuses the course terrain. No DOM nodes, input
  // handlers or progress are retained. A short itinerary always gets a fresh map.
  let worldScene;
  function scene(graph){
    if(graph.world&&worldScene)return worldScene;
    const geo=geography(graph),tiles=new Map(),bot=ParkArt.guide(bluePark);
    function get(x,y){
      const k=x+'/'+y;
      if(tiles.has(k)){
        const old=tiles.get(k);tiles.delete(k);tiles.set(k,old);return old
      }
      const foam=[],img=picture(tile,tile,hash(x,y),a=>landscape(a,x*tile,y*tile,geo,graph,foam));
      const current={img,foam};tiles.set(k,current);
      if(tiles.size>24)tiles.delete(tiles.keys().next().value);
      return current
    }
    function paint(ctx,t,box,chosen,ghost){
      const {x:left,y:top,w,h,z}=box,right=left+w/z,bottom=top+h/z;
      ctx.imageSmoothingEnabled=false;
      const screenX=x=>round((x-left)*z),screenY=y=>round((y-top)*z);
      const size=tile*2;
      for(let y=floor(top/size);y<=floor(bottom/size);y++)for(let x=floor(left/size);x<=floor(right/size);x++){
        const {img,foam}=get(x,y);
        // Use matching snapped edges to eliminate one-pixel seams when zooming.
        const X=screenX(x*size),Y=screenY(y*size);
        ctx.save();ctx.translate(X,Y);ctx.scale((screenX(x*size+size)-X)/tile,(screenY(y*size+size)-Y)/tile);
        img.draw(ctx,0);
        ctx.fillStyle='#eaffff';
        for(const [px,py,delay] of foam){
          const flash=sin(delay+t*2);
          if(flash>.2)ctx.fillRect(px-2,py,5,1);
          if(flash>.85)ctx.fillRect(px,py-2,1,5)
        }
        ctx.restore()
      }
      for(const n of graph.nodes){
        if(n.x<left-124||n.x>right+124||n.y<top-80||n.y>bottom+144)continue;
        const x=screenX(n.x),y=screenY(n.y),selected=n.c===chosen;
        if(selected){
          ctx.beginPath();ctx.ellipse(x,y,54*z,19*z,0,0,Math.PI*2);
          ctx.lineWidth=6;ctx.strokeStyle='#8f4c34';ctx.stroke();ctx.lineWidth=3;ctx.strokeStyle='#ffe55f';ctx.stroke()
        }
        const s=z*(selected?.92:.79);
        landmark(n.c).draw(ctx,t+n.x*.013,x-86*s,y-149*s,s);
        if(selected&&z>.52){
          const py=round(y-111*z+sin(t*3)*3),r=round(9*z);
          ctx.beginPath();ctx.moveTo(x-r,py-r);ctx.lineTo(x+r,py-r);ctx.lineTo(x,py);ctx.closePath();
          ctx.lineWidth=2.4;ctx.strokeStyle='#213653';ctx.stroke();ctx.fillStyle='#ffda37';ctx.fill()
        }
      }
      if(ghost){
        const s=z*1.24;
        bot.draw(ctx,t,screenX(ghost.x)-19*s,screenY(ghost.y)-44*s,s)
      }
    }
    if(graph.world)worldScene=paint;
    return paint
  }
  // A smaller terrain pass keeps full-map viewing independent of camera tiles.
  // Draw each coastline in the same world coordinates as the detailed view.
  function survey(canvas,graph,project){
    const ctx=canvas.getContext('2d',{alpha:false});
    const plate=document.createElement('canvas');
    const w=plate.width=round(canvas.width/2),h=plate.height=round(canvas.height/2);
    const painter=plate.getContext('2d'),img=painter.createImageData(w,h),pixels=new Uint32Array(img.data.buffer);
    const {terrain,color}=geography(graph),{sx,sy,x0,y0}=project;
    const {X,Y}=project;
    for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
      const x=(2*i-x0)/(sx*2),y=(2*j-y0)/(sy*2),d=terrain(x,y);
      pixels[k]=color(x,y,d);
      if(j>5&&i>1&&d>20&&hash(i,j)%66===0){
        pixels[k]=tint(pal.pine[1]);pixels[k-w]=tint(pal.pine[2]);
        pixels[k-w-1]=tint(pal.pine[2]);pixels[k-w*2]=tint(pal.pine[3])
      }
    }
    painter.putImageData(img,0,0);
    ctx.imageSmoothingEnabled=false;ctx.drawImage(plate,0,0,canvas.width,canvas.height);
    ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();
    for(const {rail} of graph.roads){
      const [x,y]=rail.at(0);ctx.moveTo(X(x),Y(y));
      for(let d=8;d<rail.length;d+=8){
        const [u,v]=rail.at(d);ctx.lineTo(X(u),Y(v))
      }
      const [u,v]=rail.at(rail.length);ctx.lineTo(X(u),Y(v))
    }
    ctx.lineWidth=7;ctx.strokeStyle='#8f5737';ctx.stroke();
    ctx.lineWidth=4;ctx.strokeStyle='#fff0af';ctx.stroke()
  }
  return {scene,survey}
})();
