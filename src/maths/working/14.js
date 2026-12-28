areas['14']=(id,a,b,c)=>{
  switch(id){
    case 'M40A':return [sqrt(5*(a*a+b*b)),
      tex`兩段位移是 $${pair(2*a,a)}$ 和 $${pair(-b,2*b)}$，首尾相接得到 $${pair(2*a-b,a+2*b)}$。`,
      tex`長度平方為 $${(2*a-b)**2}+${(a+2*b)**2}=${5*(a*a+b*b)}$，長度取非負平方根。`];
    case 'M40B':{
      const dot=3*a+4*b,h=dot/5;
      return [h,
        tex`先取與軌道方向的內積，$3\times ${sg(a)}+4\times ${sg(b)}=${dot}$。`,
        tex`方向向量長 $\sqrt{3^2+4^2}=5$。沿軌道的帶號分量為 $\frac{${dot}}5=${nf(h)}$，投影點是 $${pair(3*h/5,4*h/5)}$。`]
    }
    case 'M40C':{
      const t=(2*a+b)/5,x=a-2*t,y=b-t;
      return [x*x+y*y,
        tex`投影倍數 $t=\frac{2x+y}{5}=${nf(t)}$，垂足為 $${pair(2*t,t)}$。`,
        tex`目標位置扣掉垂足，得到殘差向量 $${pair(x,y)}$。兩分量平方相加為 $${nf(x*x)}+${nf(y*y)}$。`]
    }
    case 'M40D':{
      const t=(a+b)/2;
      return [sqrt((a-b)**2/2+c*c),
        tex`內積除以第一欄長度的平方，$t=\frac{${a+b}}2=${nf(t)}$。先扣掉 $(${nf(t)},${nf(t)},0)$。`,
        tex`殘差向量為 $(${nf(a-t)},${nf(b-t)},${c})$，各分量平方和為 $${nf((a-b)**2/2+c*c)}$，最後開平方。`]
    }
    case 'M41A':return [a+3*b,
      tex`第一欄乘 $x$ 得 $${pair(2*a,a)}$，第二欄乘 $y$ 得 $${pair(b,3*b)}$。`,
      tex`把兩欄的貢獻相加得 $${pair(2*a+b,a+3*b)}$，輸出第二個分量 $${a+3*b}$。`];
    case 'M41B':{
      const t=b*PI/12,u=2*a*cos(t)-sin(t),v=a*(2*cos(t)-sin(t));
      return [u-v,
        tex`先水平伸縮再旋轉 $${15*b}^\circ$，從 $${pair(2*a,1)}$ 旋轉後的橫座標約為 $${nf(u)}$。`,
        tex`先旋轉再伸縮，橫座標約為 $${nf(v)}$。第一種減第二種，化簡為 $${a-1}\sin\theta$。`]
    }
    case 'M41C':return [(b-a)/(c/10),
      tex`縱座標減橫座標可以消去第一個基底的貢獻，差為 $${sg(b)}-${sg(a)}=${b-a}$。`,
      tex`每一份第二基底貢獻差值 $\frac{${c}}{10}=${nf(c/10)}$，要取 $\frac{${b-a}}{${nf(c/10)}}$ 份。`];
    case 'M41D':{
      const t=PI*c/12,x=(a-10)*cos(t)-(b-3)*sin(t);
      return [10+x,
        tex`扣掉車廂中心 $(10,3)$，局部向量是 $${pair(a-10,b-3)}$。`,
        tex`繞局部原點轉 $${15*c}^\circ$，橫向偏移約為 $${nf(x)}$。移回車廂中心要再加 10。`]
    }
    case 'M42A':{
      const y=1-2*c,v=a+b*y;
      return [v,
        tex`矩陣乘 $${pair(1,y)}$，得到 $${pair(v,b+a*y)}$。`,
        tex`第一分量原為 1，候選倍率是 $${v}$。第二分量也等於 $${sg(v)}\times ${sg(y)}=${b+a*y}$，證實是同一倍率。`]
    }
    case 'M42B':{
      const m=(a+b)/2,d=(a-b)/2;
      return [m+d/2**c,
        tex`同向分量係數 $\frac{${a+b}}2=${nf(m)}$ 維持不變，反向分量係數從 $\frac{${a-b}}2=${nf(d)}$ 開始。`,
        tex`混合 $${c}$ 次後，反向係數為 $\frac{${nf(d)}}{2^{${c}}}\approx ${nf(d/2**c)}$。第一個座標是兩個係數之和。`]
    }
    case 'M42C':{
      const tr=2+a*a,top=(tr+sqrt(tr*tr-4))/2;
      return [sqrt(top),
        tex`$A^\top A$ 的跡為 $${tr}$，行列式為 1。特徵方程是 $\lambda^2-${tr}\lambda+1=0$。`,
        tex`較大根 $\lambda_{\max}\approx ${nf(top)}$ 是長度平方的倍率，最大伸長率為 $\sqrt{\lambda_{\max}}$。`]
    }
    case 'M42D':{
      const m=(a+b)/2;
      return [(a-b)**2,
        tex`只保留同號方向，四個像素都重建為 $\frac{${a}+${b}}2=${nf(m)}$。`,
        tex`各格誤差大小為 $${nf(abs(a-m))}$，平方再乘四，$4\times ${nf(abs(a-m))}^2=${abs(a-b)}^2$，等於捨棄的奇異值平方。`]
    }
    case 'MR14':return [max(a,b)**2/(a*a+b*b),
      tex`沿兩條對角線的變異分別是 $${a}^2=${a*a}$ 與 $${b}^2=${b*b}$。`,
      tex`${a===b?'兩個方向並列，取其中一個。':'取變異較大的方向。'}保留量除以總變異，得到 $\frac{${max(a,b)**2}}{${a*a+b*b}}$。`]
  }
};
