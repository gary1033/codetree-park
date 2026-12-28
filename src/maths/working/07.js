areas['07']=(id,a)=>{
  switch(id){
    case 'M19A':return [2*a/10+12*(10-a)/10,
      tex`命中占 $\frac{${a}}{10}$，等 2 毫秒，對平均貢獻 $2\times\frac{${a}}{10}=${nf(2*a/10)}$ 毫秒。`,
      tex`未命中占 $\frac{${10-a}}{10}$，等 12 毫秒，另貢獻 $12\times\frac{${10-a}}{10}=${nf(12*(10-a)/10)}$ 毫秒。把兩項相加。`];
    case 'M19B':{
      const m=12-a,v=4*a/10+144*(10-a)/10;
      return [v-m*m,
        tex`先平均得到 $\mu=${m}$ 毫秒，再平方得 $\mu^2=${m*m}$。`,
        tex`先平方再平均則為 $4\times\frac{${a}}{10}+144\times\frac{${10-a}}{10}=${v}$。扣掉第一步的結果，變異數是 $${v}-${m*m}=${v-m*m}$ 毫秒平方。`]
    }
    case 'M19C':return [9+a*a+1-6*a,
      tex`$X$ 的變異是 9，$Y$ 的變異是 $${a*a}+1$。共同的 $Z$ 使共變異數為 $3\times ${sg(a)}=${3*a}$。`,
      tex`作差後的變異要扣掉兩倍共變異數，即 $9+${a*a+1}-2\times ${sg(3*a)}$。`];
    case 'M19D':return [4+(a/2)**2,
      tex`兩批等大，合併平均是 $10+\frac{${a}}2=${nf(10+a/2)}$，各批平均離它 $${nf(a/2)}$。`,
      tex`組內平均變異是 4，組間變異是 $${nf(a/2)}^2=${nf((a/2)**2)}$，相加得到合併變異。`];
    case 'M20A':return [sqrt(36/a),
      tex`單次變異為 $6^2=36$，共 $${a}$ 次獨立測量，總和變異為 $${a}\times36=${36*a}$。`,
      tex`取平均要把變異除以 $${a}^2$，留下 $\frac{36}{${a}}$。開平方才得到標準誤 $\sqrt{\frac{36}{${a}}}$。`];
    case 'M20B':return [1.96*sqrt(36/a),
      tex`平均數的標準誤為 $\frac6{\sqrt{${a}}}\approx ${nf(6/sqrt(a))}$。`,
      tex`取標準誤的 $1.96$ 倍，單邊半寬為 $1.96\times \frac6{\sqrt{${a}}}$，完整寬度還要再乘 2。`];
    case 'M20C':return [2.776*sqrt(a*a/5),
      tex`對平均 10 的偏差平方和為 $4\times ${a}^2=${4*a*a}$，除以自由度 4 得樣本變異數 $${a*a}$。`,
      tex`開方再除以 $\sqrt5$ 得標準誤估計值 $\frac{${a}}{\sqrt5}$。乘自由度 4 的臨界值 $2.776$。`];
    case 'M20D':{
      const z=1.96*a/6;
      return [phi(z)-phi(-z),
        tex`把半寬換成真實標準誤的倍數，$z=1.96\times\frac{${a}}6\approx ${nf(z)}$。`,
        tex`標準常態落在這段的面積是 $\Phi(z)-\Phi(-z)\approx ${nf(phi(z))}-${nf(phi(-z))}$。這是理論值，一次模擬的結果會有起伏。`]
    }
    case 'M21A':{
      const k=ceil(5*a/100);
      return [[1,2,2,5,20][k-1],
        tex`樣本有 5 筆，名次向上取整，$k=\lceil 5\times\frac{${a}}{100}\rceil=${k}$。`,
        tex`排序後為 1、2、2、5、20。從 1 開始數，重複值各占一格，第 $${k}$ 筆是 $${[1,2,2,5,20][k-1]}$。`]
    }
    case 'M21B':{
      const n=[-2,1,1,4].filter(x=>x<=a).length;
      return [n/4,
        tex`四種有序抽法的平均依次是 $-2$、$1$、$1$、$4$，兩個 1 來自不同抽法。`,
        tex`有 $${n}$ 筆不超過 $${a}$，所以比例是 $\frac{${n}}4=${nf(n/4)}$。`]
    }
    case 'M21C':{
      const bins=seq(9-a,i=>choose(8,i+a));
      return [sum(bins)/256,
        tex`從 $${a}$ 個正號算到 8 個，對應的排列數依次為 ${show(bins)}。`,
        tex`單側尾端合計 $${sum(bins)}$ 種。所有正負組合共 $2^8=256$ 種，所以取 $\frac{${sum(bins)}}{256}$。`]
    }
    case 'M21D':{
      const i=ceil(27*a/100);
      return [i<=8?0:i<=20?2:i<=26?4:6,
        tex`抽到 6 的次數由 0 到 3，平均為 0、2、4、6，對應 8、12、6、1 種，共 $3^3=27$ 種抽法。`,
        tex`第 $${a}$ 百分位取第 $\lceil 27\times\frac{${a}}{100}\rceil=${i}$ 名。比較各群的累積截止名次 8、20、26、27。`]
    }
    case 'MR07':return [(14-a)/8,
      tex`七次各省 2 毫秒，共省 $7\times2=14$ 毫秒。最後一次反而多花 $${a}$ 毫秒。`,
      tex`平均節省 $\frac{14-${a}}8=\frac{${14-a}}8$ 毫秒。勝場不變，平均改善仍會隨最後一次損失改變。`]
  }
};
