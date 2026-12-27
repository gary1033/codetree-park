areas['14']=(id,a,b,c)=>{
  switch(id){
    case 'M40A':return [sqrt(5*(a*a+b*b)),`兩段位移為 ${pair(2*a,a)}、${pair(-b,2*b)}，首尾相接得到 ${pair(2*a-b,a+2*b)}。`,
      `長度平方為 ${(2*a-b)**2} + ${(a+2*b)**2} = ${5*(a*a+b*b)}。長度取非負平方根。`];
    case 'M40B':{
      const dot=3*a+4*b,h=dot/5;
      return [h,`內積 3 × ${sg(a)} + 4 × ${sg(b)} = ${nf(dot)}。`,
        `軌道方向長 √(3²+4²) = 5。內積除以 5 得 ${nf(h)}，對應投影點 ${pair(3*h/5,4*h/5)}。`]
    }
    case 'M40C':{
      const t=(2*a+b)/5,x=a-2*t,y=b-t;
      return [x*x+y*y,`投影倍數 (2x+y)/5 = ${nf(t)}，垂足 ${pair(2*t,t)}。`,
        `殘差向量 ${pair(x,y)}。兩分量平方相加，得 ${nf(x*x)} + ${nf(y*y)}。`]
    }
    case 'M40D':{
      const t=(a+b)/2;
      return [sqrt((a-b)**2/2+c*c),`內積除以 2，投影倍數是 ${nf(t)}，先扣掉 (${nf(t)}, ${nf(t)}, 0)。`,
        `殘差為 (${nf(a-t)}, ${nf(b-t)}, ${nf(c)})，平方和為 ${nf((a-b)**2/2+c*c)}，最後開平方。`]
    }
    case 'M41A':return [a+3*b,`第一欄乘 x 得 ${pair(2*a,a)}，第二欄乘 y 得 ${pair(b,3*b)}。`,
      `兩欄貢獻合為 ${pair(2*a+b,a+3*b)}，輸出第二個分量。`];
    case 'M41B':{
      const t=b*PI/12,u=2*a*cos(t)-sin(t),v=a*(2*cos(t)-sin(t));
      return [u-v,`先水平伸縮再旋轉 ${nf(15*b)}°，從 ${pair(2*a,1)} 旋轉後橫座標約 ${nf(u)}。`,
        `先旋轉再伸縮，橫座標約 ${nf(v)}。第一種減第二種，等於 ${a-1} × sin θ。`]
    }
    case 'M41C':return [(b-a)/(c/10),`縱座標減橫座標消掉第一個基底，差為 ${nf(b-a)}。`,
      `每一份第二基底貢獻差值 ${nf(c/10)}，求 ${sg(b-a)} ÷ ${nf(c/10)}。`];
    case 'M41D':{
      const t=PI*c/12,x=(a-10)*cos(t)-(b-3)*sin(t);
      return [10+x,`扣掉車廂中心 (10, 3)，局部向量是 ${pair(a-10,b-3)}。`,
        `繞局部原點轉 ${nf(15*c)}°，橫向偏移約 ${nf(x)}。移回車廂中心要再加 10。`]
    }
    case 'M42A':{
      const y=1-2*c,v=a+b*y;
      return [v,`矩陣乘 ${pair(1,y)}，得到 ${pair(v,b+a*y)}。`,
        `第一分量原為 1，所以候選倍率是 ${nf(v)}。第二分量也等於 ${sg(v)} × ${sg(y)}。`]
    }
    case 'M42B':{
      const m=(a+b)/2,d=(a-b)/2;
      return [m+d/2**c,`同向分量係數 ${nf(m)} 維持不變，反向分量係數從 ${nf(d)} 開始。`,
        `反覆 ${c} 次後，反向係數縮成 ${nf(d/2**c)}。第一個座標是兩個係數之和。`]
    }
    case 'M42C':{
      const tr=2+a*a,top=(tr+sqrt(tr*tr-4))/2;
      return [sqrt(top),`AᵀA 的跡為 ${tr}，行列式為 1。特徵方程為 λ² − ${tr}λ + 1 = 0。`,
        `較大根約 ${nf(top)}，這代表長度平方的倍率。最大伸長率還要開平方。`]
    }
    case 'M42D':{
      const m=(a+b)/2;
      return [(a-b)**2,`只保留同號方向，四個像素都重建為 (${a} + ${b})/2 = ${nf(m)}。`,
        `每格誤差大小 ${nf(abs(a-m))}，平方再乘 4，等於被捨棄的奇異值 ${abs(a-b)} 的平方。`]
    }
    case 'MR14':return [max(a,b)**2/(a*a+b*b),`沿兩條對角線的變異分別是 ${a*a} 與 ${b*b}。`,
      `${a===b?'兩個方向並列。':'取變異較大的方向。'}保留 ${max(a,b)**2}，除以總變異 ${a*a+b*b}。`]
  }
};
