// Canvas terrain sits behind real HTML links, so the full route works with a keyboard.
function stations(el){
  const art=ParkArt,canvas=el.querySelector('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  const stops=all('.station');
  const isles=areas.map((z,i)=>art.island(i===5||i===6,i%6,false,
    (a,x,y,pal,blue)=>art.ride(z.ride,a,x,y,pal,blue)));
  let world;
  function resize(width,height){
    const slim=matchMedia('(max-width:660px)').matches,cols=slim?2:4;
    const w=canvas.width=slim?480:960,h=canvas.height=Math.round(height*w/width);
    const rows=8/cols,cw=w/cols,ch=(h-30)/rows;
    const scale=Math.min(cw/216,ch/262);
    ctx.imageSmoothingEnabled=false;
    const points=areas.map((z,i)=>{
      const row=Math.floor(i/cols),col=row%2?cols-1-i%cols:i%cols;
      const x=cw*(col+.5),y=24+ch*(row+.56+(col%2?.04:-.04));
      Object.assign(stops[i].style,{left:x/w*100+'%',top:(y+50*scale)/h*100+'%'});
      stops[i].style.setProperty('--sprite',177*scale/w*width+'px');
      stops[i].style.setProperty('--art-height',190*scale/w*width+'px');
      return [x,y]
    });
    world=art.picture(w,h,2191,a=>{
      art.coast(a,w,h,-2,false);art.shoreline(a,w,h,false,slim);
      art.sparkles(a,0,0,w,h,1700);
      const path=[];
      points.forEach(([x,y],i)=>{
        path.push([x,y]);
        if(i+1<points.length&&(i+1)%cols===0)path.push([x+(x<w/2?-1:1)*cw*.31,y+ch*.53])
      });
      const railway=art.rail(path);
      art.pier(a,railway,false);
      a.motion(t=>{
        const u=(t*.038+.09)%1;
        art.tram(a,railway,railway.length*(1-Math.cos(2*Math.PI*u))*.5,t,u>.5);
        art.boat(a,w*(.39+Math.sin(t*.13)*.12),24+ch*(slim?2:1)+Math.sin(t*1.6)*2,Math.cos(t*.13)<0,t)
      });
      a.motion(t=>{
        points.forEach(([x,y],i)=>{
          const pic=isles[i];
          a.place(pic,x-pic.x*scale,y-pic.y*scale,scale,t)
        })
      })
    })
  }
  return {resize,draw(t){world?.draw(ctx,t)}}
}
