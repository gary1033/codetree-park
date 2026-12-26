// Six new animated attractions sit on the same 198-pixel islands as the park rides.
const RegionArt=(()=>{
  const A=ParkArt,{sin,cos,round,PI}=Math;
  const ink='#243252',navy='#204470',paper='#ffffed',cream='#ffebbe',orange='#ee852d',
        gold='#ffcd3d',red='#e44944',berry='#903650',mint='#60edcb',ice='#7ae5f3';
  function steps(a,x,y,w){
    a.oval(x,y+1,w*.6,6,'#16404f50');
    for(let k=0;k<3;k++)a.box(x-w/2+k*3,y-k*3-3,w-k*6,4,k===1?'#a6afc2':cream)
  }
  function library(a,x,y,pal,blue){
    const {box,bar,rect,line,poly,oval}=a;
    const dark=blue?'#32479e':'#9c4250',tile=blue?'#518de7':'#ed6347';
    steps(a,x,y,80);
    box(x-35,y-49,70,40,dark);
    box(x-33,y-41,66,30,cream);
    box(x-36,y-31,72,5,orange);
    for(const d of [-1,1]){
      const u=x+22*d;
      box(u-9,y-28,18,17,ink);
      for(let j=0;j<5;j++){
        const h=6+((3*j+1)%5);
        rect(u-7+j*3,y-13-h,2,h,[mint,gold,red,ice,'#cf93ff'][j]);
        rect(u-7+j*3,y-14-h+3,2,1,paper)
      }
      for(let k=0;k<3;k++)box(u-7+5*k,y-39,5,7,ice);
      box(u+9*d-2,y-28,5,18,paper)
    }
    oval(x,y-19,12,11,ink);rect(x-12,y-18,25,9,ink);
    oval(x,y-19,9,9,'#985032');rect(x-9,y-19,19,9,'#985032');
    for(let k=-1;k<=1;k++)bar(x+5*k,y-25,x+5*k,y-10,ink);
    rect(x-4,y-17,3,3,gold);rect(x+2,y-17,3,3,gold);
    poly([x-44,y-41,x-32,y-57,x+32,y-57,x+44,y-41],dark,ink);
    for(let k=0;k<3;k++)rect(x-40+k*3,y-45-k*5,80-6*k,3,tile);
    box(x-43,y-44,87,4,gold);
    // A large illuminated book with pages that turn outwards.
    for(let side of [-1,1]){
      let dx=n=>x+side*n;
      poly([x,y-51,dx(34),y-59,dx(34),y-88,x,y-80],dark,ink);
      poly([x,y-54,dx(30),y-62,dx(30),y-91,dx(14),y-91,x,y-86],cream,ink);
      poly([dx(2),y-59,dx(12),y-64,dx(28),y-65,dx(28),y-94,dx(13),y-93,dx(2),y-88],paper,ink);
      for(let j=0;j<4;j++)line([dx(6),y-82+j*5,dx(14),y-85+j*5,dx(j===3?18:23),y-85+j*5],j?'#a88c85':red,2);
    }
    poly([x+19,y-70,x+25,y-70,x+25,y-49,x+22,y-53,x+19,y-49],red,berry);
    a.motion(t=>{
      const lift=5+sin(t*2.1)*3;
      A.star(a,x-13,y-97-lift,3+sin(4*t),paper);
      A.star(a,x+8,y-95-lift,3,gold)
    })
  }
  function observatory(a,x,y){
    const {oval,box,rect,poly,bar}=a;
    steps(a,x,y,69);
    oval(x,y-38,35,35,ink);oval(x,y-39,33,32,'#3269ad');
    oval(x-4,y-41,28,30,'#57abde');oval(x-9,y-41,21,29,'#7fdcfa');
    for(let m of [-1,1]){
      a.line([x+m*6,y-71,x+m*18,y-60,x+m*22,y-39],navy,2);
      a.line([x+m*6+1,y-70,x+m*18+1,y-60,x+m*22+1,y-39],ice)
    }
    box(x-32,y-38,65,32,cream);
    for(let j=0;j<6;j++){
      const u=x-26+j*9;
      box(u,y-29,8,16,navy);rect(u+2,y-27,3,11,ice);rect(u+1,y-23,6,1,ink)
    }
    box(x-36,y-43,73,9,ink);rect(x-34,y-41,69,3,gold);rect(x-31,y-37,63,2,orange);
    box(x-34,y-10,69,5,red);
    oval(x+4,y-50,11,12,navy);oval(x+4,y-50,8,9,ink);
    poly([x,y-54,x+28,y-90,x+44,y-77,x+9,y-46],ink,ink);
    poly([x+3,y-54,x+28,y-88,x+42,y-77,x+9,y-48],'#e2f5ff');
    bar(x+10,y-50,x+39,y-78,'#73a3cb',3);
    for(let i=0;i<3;i++){
      const u=x+11+9*i,v=y-65-i*11;
      bar(u-1,v,u+12,v+11,ink,6);bar(u-1,v,u+12,v+11,i===2?gold:'#6485ae',3)
    }
    oval(x+39,y-85,10,10,ink);oval(x+39,y-85,8,8,'#4e4c9f');oval(x+42,y-87,4,4,'#8df5ff');
    a.motion(t=>{
      A.star(a,x+48,y-97,3+2*sin(t*3),paper);
      A.star(a,x+31,y-108,2+sin(t*2.3),cream);
      rect(x-24+9*(Math.floor(t*2)%6),y-20,4,5,gold)
    })
  }
  function planet(a,x,y){
    const {oval,ring,poly,rect,bar}=a;
    steps(a,x,y,61);
    for(const d of [-1,1]){
      bar(x+d*24,y-9,x+d*32,y-57,ink,7);bar(x+d*24,y-9,x+d*32,y-57,gold,4)
    }
    poly([x-26,y-9,x-14,y-25,x+15,y-25,x+26,y-9],'#5779a4',ink);
    const v=y-62;
    ring(x,v,41,40,navy,5);ring(x,v,41,40,gold,3);
    oval(x,v,32,32,ink);oval(x,v-1,30,30,'#454797');
    oval(x-3,v-4,26,27,'#6253bf');oval(x-7,v-8,21,23,'#966de6');
    for(let i=-2;i<=2;i++){
      const dx=i===-2?16:i===2?13:24,dy=i*10;
      bar(x-dx,v+dy-4,x+dx,v+dy+5,i%2?'#c586f5':'#7167d9',i%2?5:3)
    }
    oval(x-13,v-16,5,3,'#f7bcff');oval(x-6,v-19,3,2,'#ebc2ff');
    a.motion(t=>{
      for(let k=0;k<=120;k++){
        const phase=PI*k/120,xx=50*cos(phase),yy=11*sin(phase)+xx*.3;
        if(k<22||k>92||yy>0)rect(x+xx,v+yy+1,2,4,ink);
        rect(x+xx,v+yy-2,2,4,k%30<3?paper:gold)
      }
      const u=t*.83;
      const xx=x+41*cos(u),yy=v+40*sin(u);
      oval(xx,yy,7,7,ink);oval(xx,yy-1,5,5,red);oval(xx-1,yy-3,3,2,cream);
      A.star(a,x+34,v-32,2.5+1.3*cos(3*t),paper)
    });
    a.box(x-16,y-18,33,9,ink);rect(x-14,y-16,28,4,mint)
  }
  function towers(a,x,y){
    const {box,rect,bar,oval}=a;
    steps(a,x,y,89);
    const banks=[];
    for(let [dx,h,c] of [[-26,68,'#3e77b4'],[24,77,'#6c52a6'],[0,94,'#29688d']]){
      const u=x+dx,v=y-h;
      bar(u,v-10,u,v+8,ink,3);
      oval(u,v-12,3,3,ink);oval(u,v-12,2,2,red);
      box(u-9,v-3,19,6,cream);
      box(u-14,v,29,h-7,c);rect(u-12,v+1,3,h-9,'#97e1ed');
      for(let j=v+5;j<y-12;j+=11){
        box(u-9,j,21,10,ink);rect(u-7,j+2,13,2,'#608fc3');rect(u-7,j+5,13,1,'#5471aa');
        rect(u+7,j+3,3,3,mint);banks.push([u+7,j+3])
      }
      box(u-15,v,31,6,ice);rect(u-12,v+1,19,2,paper)
    }
    box(x-42,y-10,85,5,gold);
    a.motion(t=>{
      for(let i=0;i<banks.length;i++){
        const [u,v]=banks[i];
        if(sin(5*t+i*3)>.45)rect(u,v,3,3,i%2?gold:paper)
      }
      for(let i=0;i<3;i++)rect(x+[-26,24,0][i]-1,y-[68,77,94][i]-13,3,3,sin(5*t)>0?paper:red)
    })
  }
  function dish(a,x,y){
    const {bar,box,oval,poly,line,rect}=a;
    steps(a,x,y,70);
    for(const d of [-1,1]){
      bar(x-3,y-42,x+d*23,y-11,ink,9);
      bar(x-3,y-42,x+d*23,y-11,cream,6);
      bar(x-2,y-40,x+d*21,y-11,'#80a2c2',2)
    }
    box(x-30,y-20,61,12,navy);
    for(let i=-24;i<=24;i+=8)box(x+i-2,y-18,7,8,i%3?mint:gold);
    oval(x-2,y-39,12,12,ink);oval(x-2,y-39,10,10,gold);oval(x-2,y-39,4,4,red);
    const pts=[],sh=[];
    for(let k=-39;k<=39;k++){
      const v=k/39;
      pts.push(x-6+k,y-43-22*v*v-22*v);
      sh.push(x-6+k,y-46-22*v*v-22*v)
    }
    poly(pts,'#86abcd',ink);
    poly(sh,cream,ink);
    for(const d of [-15,2,21])bar(x+d-7,y-50-d*.6,x+20,y-89,'#6986a8',2);
    bar(x-46,y-45,x+34,y-90,ink,6);
    bar(x-46,y-46,x+34,y-91,paper,3);
    bar(x+5,y-69,x+18,y-92,ink,4);
    bar(x+6,y-70,x+18,y-91,orange,2);
    box(x+13,y-95,11,10,red);
    a.motion(t=>{
      for(let j=0;j<3;j++){
        const h=8+j*6;
        line([x+17,y-93-h,x+24+h*.5,y-93-h,x+24+h,y-88-h*.5,x+24+h,y-82],sin(4*t-j*1.3)>0?paper:'#d5fff49e',2)
      }
      rect(x-26+8*(round(t*3)%7),y-17,5,5,paper)
    })
  }
  function arcade(a,x,y){
    const {poly,box,oval,rect,bar}=a;
    steps(a,x,y,73);
    poly([x+28,y-89,x+38,y-81,x+38,y-9,x+30,y-5,x+22,y-5],berry,ink);
    box(x-30,y-88,61,83,red);
    box(x-32,y-92,65,18,gold);box(x-29,y-90,59,14,berry);
    for(let j=0;j<5;j++)A.star(a,x-21+11*j,y-83,4,j%2?ice:gold);
    box(x-26,y-72,53,41,'#563f8e');
    box(x-23,y-69,47,35,ink);
    rect(x-20,y-67,41,30,'#183f60');
    for(let j=0;j<4;j++)rect(x-19,y-63+j*7,38,2,'#215070');
    box(x-33,y-32,67,10,gold);box(x-27,y-20,55,13,berry);
    bar(x-15,y-28,x-16,y-37,ink,4);
    oval(x-16,y-37,5,5,ink);oval(x-16,y-38,4,4,red);oval(x-17,y-40,1,1,paper);
    oval(x+9,y-29,4,2,mint);oval(x+20,y-29,4,2,red);box(x-5,y-19,11,11,ink);rect(x-1,y-17,3,6,gold);
    a.motion(t=>{
      const u=x+round(7*sin(t*2)),v=y-54+round(2*sin(5*t));
      // A tiny two-colour airship on the cabinet screen.
      a.sprite(u-10,v-9,['...yyyyyyyyyy...','..yyyyyyyyyyyy..','.yywwyyyyyywwwy.','..yyyyyyyyyyyy..','...ooyyyyyyoo...','....o......o....','.....oooooo.....','......oooo......'],{y:gold,w:paper,o:orange});
      for(let i=0;i<3;i++)rect(x-20+(200+round(31*t)+12*i)%39,y-65+i*9,2,2,paper)
    })
  }
  const special={library,observatory,planet,towers,dish,arcade};
  function island(land){
    const landmark=special[land.art]||((a,x,y,pal,blue)=>A.ride(land.art,a,x,y,pal,blue));
    return A.island(bluePark,land.index,false,landmark)
  }
  return {island}
})();
