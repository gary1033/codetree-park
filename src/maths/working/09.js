areas['09']=(id,a,b,c)=>{
  switch(id){
    case 'M25A':return [(a-b)**2,
      tex`橫座標相對頂點的位移是 $${sg(a)}-${sg(b)}=${a-b}$。`,
      tex`把位移平方得到 $${sg(a-b)}^2=${(a-b)**2}$。另一側的對稱位置是 $2h-x=${2*b-a}$，高度相同。`];
    case 'M25B':return [4*(b-1),
      tex`先放大後裁剪，寬度是 $${b}\times ${a}-4=${b*a-4}$。`,
      tex`先裁剪後放大，寬度是 $${b}\times(${a}-4)=${b*(a-4)}$。前者比後者多 $4\times(${b}-1)=${4*(b-1)}$。`];
    case 'M25C':return [2+sqrt(a-1),
      tex`移除高度偏移 1，得到 $(x-2)^2=${a}-1=${a-1}$。`,
      tex`已限制 $x\ge 2$，所以 $x-2$ 要取非負根，$x=2+\sqrt{${a-1}}$。`];
    case 'M25D':return [a<=20?a/2:a-10,
      tex`轉折讀值 $20$ 對應 $10$ 公分。這次 $y=${a}$，${a<=20?'在第一段':'已超過轉折點'}。`,
      a<=20?tex`每公分增加 2，距離為 $\frac{${a}}2=${a/2}$ 公分。`:tex`先走 10 公分，再加超過 20 的部分，$10+\frac{${a}-20}{1}=${a-10}$ 公分。`];
    case 'M26A':return [2**a,
      tex`從 1 出發，指數的絕對值 $\lvert ${a}\rvert=${abs(a)}$ 是倍數操作的次數。`,
      a<0?tex`負指數表示取倒數，$2^{${a}}=\frac1{2^{${-a}}}=\frac1{${2**(-a)}}$。`:a?tex`每步乘 2，依序為 ${seq(a,i=>2**(i+1)).join('、')}，最後是 $2^{${a}}=${2**a}$。`:tex`沒有倍增，初值不變，$2^0=1$。`];
    case 'M26B':{
      const n=ceil(Math.log2(a));
      return [n,
        tex`要找最小整數 $d$ 使 $2^d\ge ${a}$。先算 $\log_2 ${a}\approx ${nf(Math.log2(a))}$。`,
        n?tex`向上取整，$2^{${n-1}}=${2**(n-1)}$ 種還不夠，$2^{${n}}=${2**n}$ 種就夠了。`:tex`只有一個候選，$2^0=1$，不必再問。`]
    }
    case 'M26C':return [-b*Math.log10(a),
      tex`每步乘 $\frac1{${a}}$，它的常用對數是 $-\log_{10}${a}\approx ${nf(-Math.log10(a))}$。`,
      tex`乘積取對數後變加總，走 $${b}$ 步就算 $${-b}\log_{10}${a}$，避免先算極小的保留率。`];
    case 'M26D':return [(a-b)/Math.LN2,
      tex`勝算為 $e^{${sg(a)}-${sg(b)}}$，取自然對數後只剩指數 $${a-b}$。`,
      tex`改為以 2 為底，用換底公式算 $\frac{${a-b}}{\ln 2}$，其中 $\ln 2\approx ${nf(Math.LN2)}$。`];
    case 'M27A':return [2*a+1,
      tex`要讓 $\frac2n<\frac1{${a}}$ 成立。分母都為正，交叉相乘後得到 $n>${2*a}$。`,
      tex`$n=${2*a}$ 只會剛好相等，所以從 $${2*a}+1=${2*a+1}$ 起才全部符合。`];
    case 'M27B':return [2*a,
      tex`當 $x\ne ${a}$ 時，可以約掉 $x-a$，分式剩 $x+${sg(a)}$。`,
      tex`左右兩邊都趨近 $${sg(a)}+${sg(a)}=${2*a}$，以這個極限補上缺口。`];
    case 'M27C':{
      const r=a/10,t=r**b;
      return [t/(1-r),
        tex`留下 $${b}$ 項後，第一個漏掉的項為 $${sg(r)}^{${b}}\approx ${nf(t)}$。`,
        tex`餘項本身是等比級數，首項除以 $1-${sg(r)}=${nf(1-r)}$。公比為負時要保留首項的正負。`]
    }
    case 'M27D':{
      const d=a*b,n=floor(Math.log2(d))+1;
      return [n,
        tex`剩餘距離須滿足 $\frac{${a}}{2^n}<\frac1{${b}}$，改寫為 $2^n>${d}$。`,
        tex`$2^{${n-1}}=${2**(n-1)}$ 不夠。下一次 $2^{${n}}=${2**n}$ 才第一次嚴格超過。`]
    }
    case 'MR09':{
      const m=max(0,b,c),scores=[-m,b-m,c-m],w=scores.map(exp);
      return [w[0]/sum(w),
        tex`共同基準是 $${a*500}$，最大分數為 $${a*500+m}$。每一項都扣掉最大分數後，得到 $${scores.join(',')}$。`,
        tex`三項指數權重約為 $${w.map(nf).join('$、$')}$。以第一項除以權重總和 $\sum_i w_i\approx ${nf(sum(w))}$。`]
    }
  }
};
