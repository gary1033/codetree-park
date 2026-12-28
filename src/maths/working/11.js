areas['11']=(id,a,b)=>{
  switch(id){
    case 'M31A':{
      const scale=2**b,slot=round(a*scale/10);
      return [slot/scale,
        tex`格距為 $\frac1{${scale}}$。把原值換成格數，$\frac{${a}}{10}\times ${scale}=${nf(a*scale/10)}$。`,
        tex`最近的整數格是 $${slot}$。每格只代表 $\frac1{${scale}}$，所以儲存的數是 $\frac{${slot}}{${scale}}$。`]
    }
    case 'M31B':{
      const spacing=2**(a-23),z=b/spacing,i=floor(z),pick=z-i===.5?(i%2?i+1:i):round(z);
      return [pick*spacing,
        tex`此處 binary32 格距是 $2^{${a}-23}=${nf(spacing)}$，想加的 $${b}$ 相當於 $${nf(z)}$ 格。`,
        tex`${z-i===.5?'剛好在兩格正中，取偶數格。':'取最近的格點。'}實際增加 $${pick}\times ${nf(spacing)}=${nf(pick*spacing)}$。`]
    }
    case 'M31C':{
      const x=2**a;
      return [2/(sqrt(1+1/x)+1),
        tex`取 $x=2^{${a}}$。直接算 $\sqrt{x+1}-\sqrt x$，浮點差值約 $${nf(sqrt(x+1)-sqrt(x))}$，還沒有乘尺度因子。`,
        tex`改成先有理化再乘 $2\sqrt x$，得到 $\frac2{\sqrt{1+2^{${-a}}}+1}$，免去兩個接近的數相減。`]
    }
    case 'M31D':{
      const s=2**53+a-2**53;
      return [s,
        tex`在 $2^{53}$ 右邊這一小段，格距為 2，逐次加 1 會反覆捨回起點。精確增量是 $${a}$。`,
        tex`補償法把上次誤差帶到下一次。最後主和的位移為 $${s}$，還差 $${a}-${s}=${a-s}$。負號表示已往上捨入。`]
    }
    case 'M32A':return [3/a+1/(a*a),
      tex`步長取 $h=\frac1{${a}}$，向前斜率展開為 $3+3h+h^2$。`,
      tex`扣掉真斜率 3，把步長代回去，誤差是 $3h+h^2=\frac3{${a}}+\frac1{${a*a}}$。`];
    case 'M32B':return [1/a**2,
      tex`在 $1\pm\frac1{${a}}$ 取值，偶次項相同，相減後消掉。`,
      tex`中心斜率是 $3+h^2$。扣掉真斜率 3，誤差為 $h^2=\frac1{${a*a}}$。`];
    case 'M32C':{
      const h=2**(-a),x=1+h,s=(x*x-1)/h;
      return [abs(s-2),
        tex`取 $h=2^{${-a}}$。在 binary64 中先算 $1+h$，再減 1，實際留下約 $${nf(x-1)}$。`,
        tex`先平方再作差，除以 $h$ 得斜率估計 $\hat s\approx ${nf(s)}$。用未截短的估計算 $\lvert\hat s-2\rvert$，很小的差值才不會被顯示位數吃掉。`]
    }
    case 'M32D':{
      const h=1/a,d=t=>5+10*t*t+t**4;
      return [5-h**4/4,
        tex`展開得 $D(h)=5+10h^2+h^4$。步長 $\frac1{${a}}$ 和 $\frac1{${2*a}}$ 時，結果分別約為 $${nf(d(h))}$、$${nf(d(h/2))}$。`,
        tex`第二個估計乘 4，減第一個，再除以 3。二次項消去，只剩 $5-\frac1{${4*a**4}}$。`]
    }
    case 'M33A':return [1+1000/a,
      tex`總重 $${1000+a}$ 公克，扣容器後淨重 $${a}$ 公克。扣的是固定值，兩者的絕對擾動相等。`,
      tex`把輸出相對誤差除以輸入相對誤差，擾動量消去，放大倍數為 $\frac{${1000+a}}{${a}}$。`];
    case 'M33B':{
      let l=0,r=8,hit=0;
      for(let i=1;i<=b;i++){
        const mid=(l+r)/2;
        if(mid*mid===a){hit=i;l=r=mid;break}
        if(mid*mid<a)l=mid;else r=mid
      }
      return [(l+r)/2,
        hit?tex`第 $${hit}$ 輪中點滿足 $${nf(l)}^2=${a}$，提前停止。`:tex`完成 $${b}$ 輪後，夾住 $\sqrt{${a}}$ 的兩端約為 $${nf(l)}$ 和 $${nf(r)}$。`,
        hit?tex`左右端重合，區間長度是 $0$，不必再縮小。`:tex`取區間中點，離真根最遠也只有半個區間寬，$\frac{R-L}{2}\approx ${nf((r-l)/2)}$。`]
    }
    case 'M33C':{
      let x=1,y=1;
      for(let j=0;j<b;j++){y=x;x=(x+a/x)/2}
      return [x,
        b?tex`第 $${b}$ 次更新前，$x\approx ${nf(y)}$，另一個候選為 $\frac{${a}}x\approx ${nf(a/y)}$。`:tex`未做更新，從指定起點 $x=1$ 開始。`,
        b?tex`取兩個候選的平均作新估計。代回平方，$\lvert x_{\text{新}}^2-${a}\rvert\approx ${nf(abs(x*x-a))}$。`:tex`初始殘差大小為 $\lvert 1^2-${a}\rvert=${abs(1-a)}$。`]
    }
    case 'M33D':{
      let x=1,i=0,r=2-a,prev=r;
      while(abs(r)>10**(-b)&&i<40){prev=r;x-=r/(3*x*x+1);r=x*x*x+x-a;i++}
      return [abs(r)<=10**(-b)?i:-1,
        i?tex`上次殘差大小約 $${nf(abs(prev))}$，超過門檻 $10^{${-b}}$。`:tex`起點的殘差已不超過 $10^{${-b}}$，更新次數為零。`,
        tex`第 $${i}$ 次後，$x\approx ${nf(x)}$，殘差大小約 $${nf(abs(r))}$。因斜率至少為 1，精確運算下的殘差大小也是根誤差的上界。`]
    }
    case 'MR11':{
      const t=2**(-2*a);
      return [2/(1+sqrt(1+t)),
        tex`取 $B=2^{${a}}$。有理化後，分子分母同除以 $B$，其中 $\frac1{B^2}=2^{${-2*a}}$。`,
        tex`分母 $1+\sqrt{1+\frac1{B^2}}$ 約為 $${nf(1+sqrt(1+t))}$，用 2 除以這個和，避開大數相減。`]
    }
  }
};
