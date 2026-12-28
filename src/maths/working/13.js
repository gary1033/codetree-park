areas['13']=(id,a,b,c)=>{
  switch(id){
    case 'M37A':return [hypot(a-2,b-1),
      tex`從 $(2,1)$ 走到 $${pair(a,b)}$，水平、垂直差為 $${pair(a-2,b-1)}$。`,
      tex`兩直角邊平方相加，長度取非負平方根 $d=\sqrt{${(a-2)**2}+${(b-1)**2}}$。`];
    case 'M37B':return [abs(a)+abs(b),
      tex`向${a<0?'左':'右'}走 $${abs(a)}$ 格，向${b<0?'下':'上'}走 $${abs(b)}$ 格。正負只決定方向。`,
      tex`不能斜走，兩段都得走完，總長是 $\lvert ${a}\rvert+\lvert ${b}\rvert=${abs(a)+abs(b)}$。`];
    case 'M37C':{
      const t=(2*a+b)/10,q=clip(t,0,1);
      return [q,
        tex`先投影到整條直線，分子 $4x+2y=${4*a+2*b}$，方向長度平方為 20，比例 $t_0=\frac{${4*a+2*b}}{20}=${nf(t)}$。`,
        tex`${t===q?'比例已在線段內。':'垂足在線段外，取較近端點。'}限制到 $[0,1]$ 後 $t_*=${nf(q)}$，對應位置為 $${pair(4*q,2*q)}$。`]
    }
    case 'M37D':{
      const u=clip(a,0,4),v=clip(b,0,3),x=(a-u)**2+b*b,y=(a-4)**2+(b-v)**2;
      return [x<=y?u:4+v,
        tex`水平段最近點 $${pair(u,0)}$ 的距離平方為 $${x}$，垂直段最近點 $${pair(4,v)}$ 的為 $${y}$。`,
        x<=y?tex`${x===y?'距離相同時取較早的位置':'第一段較近'}，沿路走了 $${u}$ 格。`:tex`第二段較近，先走完水平段，里程是 $4+${v}=${4+v}$ 格。`]
    }
    case 'M38A':return [a*PI*b/180,
      tex`轉角 $${b}^\circ$ 除以 $360^\circ$，得到 $\frac{${b}}{360}$ 圈。`,
      tex`一圈長 $2\pi\times ${a}$，依圈數相乘得弧長 $\frac{${a*b}\pi}{180}$。超過一圈的部分也要計入。`];
    case 'M38B':return [a*sin(b*PI/180),
      tex`把 $${b}^\circ$ 乘上每度的弧度數，$\theta=\frac{${b}\pi}{180}\approx ${nf(b*PI/180)}$。`,
      tex`單位圓上的高度為 $\sin\theta\approx ${nf(sin(b*PI/180))}$。放大到指定半徑，高度為 $${a}\sin\theta$。`];
    case 'M38C':{
      const t=c*PI/12,p=a*cos(t),q=-b*sin(t);
      return [p+q,
        tex`旋轉 $${15*c}^\circ$ 後，原本水平分量的橫向貢獻為 $x\cos\theta\approx ${nf(p)}$。`,
        tex`原本垂直分量另貢獻 $-y\sin\theta\approx ${nf(q)}$。帶著正負號相加，得到新橫座標。`]
    }
    case 'M38D':{
      const deg=30*a+6*b,h=10*sin(deg*PI/180);
      return [12+h,
        tex`初始角度是 $${a}\times30^\circ=${30*a}^\circ$。經過 $${b}$ 秒再轉 $${b}\times6^\circ=${6*b}^\circ$。`,
        tex`扣除整圈後是 $${deg%360}^\circ$。相對圓心的高度 $10\sin(${deg%360}^\circ)\approx ${nf(h)}$ 公尺，加上圓心離地的 12 公尺。`]
    }
    case 'M39A':{
      const cross=4*(b-1)-2*(a-1);
      return [cross,
        tex`從同一起點出發，兩支向量為 $(4,2)$ 與 $${pair(a-1,b-1)}$。`,
        tex`交叉相乘再相減，$${sg(4*(b-1))}-${sg(2*(a-1))}=${cross}$，點${cross>0?'在左側':cross<0?'在右側':'與線段兩端共線'}。`]
    }
    case 'M39B':{
      const d=4-b*b,roots=d<0?[]:d===0?[4]:[4-sqrt(d),4+sqrt(d)];
      return [roots.filter(x=>x>=a).length,
        tex`代入高度後 $(x-4)^2=${d}$。${d<0?'實數的平方不會是負數，所以沒有實根。':d===0?'重根只算一次。':'直線有兩個實根。'}`,
        roots.length?tex`交點橫座標約為 $${roots.map(nf).join('$、$')}$，只留下 $x\ge ${a}$ 的點。`:tex`整條直線就沒有交點，取其中的射線仍是 $0$ 個。`]
    }
    case 'M39C':{
      const on=(a===0&&b>=0&&b<=6)||(b===0&&a>=0&&a<=6)||(a===6&&b>=0&&b<=2)||(b===6&&a>=0&&a<=2)||
        (a===2&&b>=2&&b<=6)||(b===2&&a>=2&&a<=6);
      const cuts=b<0||b>=6?[]:[0,b<2?6:2].filter(x=>x>a);
      return [on?2:cuts.length%2,
        on?tex`$${pair(a,b)}$ 在某條邊的兩個端點之間或恰為端點。`:tex`$${pair(a,b)}$ 不在邊界上，向右的射線有 $${cuts.length}$ 次穿越。`,
        on?tex`先回傳邊界碼 $2$，不用奇偶判定。`:tex`$${cuts.length}\bmod 2=${cuts.length%2}$。${cuts.length%2?'奇數次穿越，在內部。':'偶數次穿越，在外部。'}`]
    }
    case 'M39D':return [a*b-(a-2)*(b-2),
      tex`水平平移 $${c}$ 不改變面積。外框面積為 $${a}\times ${b}=${a*b}$。`,
      tex`扣掉右上缺口，$${a*b}-${a-2}\times ${b-2}=${a*b-(a-2)*(b-2)}$，可獨立驗算鞋帶公式的結果。`];
    case 'MR13':{
      const t=PI*a/12,h=4*abs(sin(t)),q=4*cos(t),d=4-h*h,v=q-sqrt(max(0,abs(d)<1e-10?0:d));
      const hit=d>=-1e-10&&v>=0&&v<=b+1e-10;
      return [hit?v:-1,
        tex`圓心到直線的垂距 $h\approx ${nf(h)}$，沿光線的有向投影 $q\approx ${nf(q)}$。`,
        d< -1e-10?tex`垂距大於半徑，$4-h^2<0$，無交點。`:q<0?tex`投影 $q<0$，交點都在燈的後方，不算命中。`:tex`最近距離 $q-\sqrt{4-h^2}\approx ${nf(v)}$，${hit?'沒有超過':'超過'}射程 $${b}$。`]
    }
  }
};
