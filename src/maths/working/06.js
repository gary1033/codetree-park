areas['06']=(id,a,b)=>{
  switch(id){
    case 'M16A':
    case 'M16B':{
      const red=id==='M16A'?[1,2,3,4,5,6]:[4,5,6],all=red.length*6;
      const hits=red.filter(x=>a-x>=1&&a-x<=6).map(x=>pair(x,a-x));
      return [hits.length/all,
        tex`紅骰有 $${red.length}$ 個可用點數，另一顆有 6 個，共 $${red.length}\times 6=${all}$ 個等可能的有序結果。`,
        hits.length?tex`總和為 $${a}$ 的點對是 $${hits.join('$、$')}$。共 $${hits.length}$ 組，機率為 $\frac{${hits.length}}{${all}}$。`:tex`沒有符合條件且總和為 $${a}$ 的結果，機率是 $\frac0{${all}}=0$。`]
    }
    case 'M16C':return [a*(a-1)/90,
      tex`第一次摸紅球的機率是 $\frac{${a}}{10}$。`,
      tex`已摸走一顆紅球，第二次剩 $${a-1}$ 顆紅球、共 9 顆。兩次都紅的機率為 $\frac{${a}}{10}\times\frac{${a-1}}9=\frac{${a*(a-1)}}{90}$。`];
    case 'M16D':{
      const blank=choose(10-a,3);
      return [(120-blank)/120,
        tex`隨機選三件，共 $\binom{10}{3}=120$ 組。無記號的 $${10-a}$ 件能組出 $\binom{${10-a}}3=${blank}$ 組。`,
        tex`扣掉全部沒記號的，就至少有一件有記號。機率是 $\frac{120-${blank}}{120}=\frac{${120-blank}}{120}$。`]
    }
    case 'M17A':return [8/(8+a)-8/(8+b),
      tex`選出的 $${8+a}$ 筆中有 8 筆正確，精確率是 $\frac8{${8+a}}\approx ${nf(8/(8+a))}$。`,
      tex`真正相關共有 $${8+b}$ 筆，召回率是 $\frac8{${8+b}}\approx ${nf(8/(8+b))}$。以前者減後者。`];
    case 'M17B':{
      const hit=9*a,falseHit=100-a;
      return [hit/(hit+falseHit),
        tex`用每千筆的期望筆數試算。目標有 $${10*a}$ 筆，選出其中 $0.9\times ${10*a}=${hit}$ 筆。`,
        tex`沒有目標的另有 $0.1\times ${1000-10*a}=${falseHit}$ 筆被選出。分母包含兩者，後驗機率為 $\frac{${hit}}{${hit+falseHit}}$。`]
    }
    case 'M17C':return [9**a/(9+9**a),
      tex`起始勝算為 $1:9$，每次正訊號把左邊乘 9。經過 $${a}$ 次，左邊成了 $9^{${a}}=${9**a}$。`,
      tex`機率是左邊占總數的比例，所以把兩邊加起來作分母，得到 $\frac{${9**a}}{${9**a+9}}$。`];
    case 'M17D':return [+(100-a<=a*b),
      tex`把兩邊期望代價同乘 100。選出的誤報代價為 $100-${a}=${100-a}$，略過的遺漏代價為 $${a}\times ${b}=${a*b}$。`,
      tex`${a*b===100-a?'兩邊一樣，題目約定選出。':a*b>100-a?'選出的期望代價較低，採用選出。':'略過的期望代價較低，採用略過。'}因此輸出 $${+(100-a<=a*b)}$。`];
    case 'M18A':return [choose(3,a)/8,
      tex`決定正面的位置，共有 $\binom{3}{${a}}=${choose(3,a)}$ 種方式。`,
      tex`每個有序結果的機率都是 $\frac18$，把符合的機率相加，得 $\frac{${choose(3,a)}}8$。`];
    case 'M18B':{
      const one=(a/10)**b*((10-a)/10)**(8-b),arr=choose(8,b);
      return [one*arr,
        tex`固定成功和失敗的位置，單一序列的機率為 $(\frac{${a}}{10})^{${b}}(\frac{${10-a}}{10})^{${8-b}}=${nf(one)}$。次方 0 表示沒有該因子，空乘積為 1。`,
        tex`成功的位置有 $\binom8{${b}}=${arr}$ 種選法。各序列互斥，把單一序列機率乘上 $${arr}$。`]
    }
    case 'M18C':{
      const last=a?2/3+(1/3)*.4**(a-1):1;
      return [a ? .4+.4*last : 1,
        a?tex`第 $${a-1}$ 天在線機率約 $${nf(last)}$，離線機率約 $${nf(1-last)}$。`:tex`第 0 天是初始狀態，$p_0=1$，確定在線。`,
        a?tex`原本在線而留下的部分約 $${nf(.8*last)}$，修復的部分約 $${nf(.4*(1-last))}$，兩條路相加得 $p_{${a}}\approx ${nf(.4+.4*last)}$。`:tex`還沒有發生轉移，保留初值 $1$。`]
    }
    case 'M18D':{
      const fail=((10-a)/10)**b;
      return [1-fail,
        tex`每次失敗機率為 $1-\frac{${a}}{10}=\frac{${10-a}}{10}$。`,
        b?tex`全部 $${b}$ 次都失敗的機率為 $(\frac{${10-a}}{10})^{${b}}\approx ${nf(fail)}$，用 1 扣除它。`:tex`沒有嘗試時，「沒有成功」是必然事件，所以 $1-1=0$。`]
    }
    case 'MR06':{
      const q=.1+.05*a;
      return [4*q/(1+3*q),
        tex`昨天異常占 $\frac{${a}}{10}$。今日異常的預測機率為 $0.6\times\frac{${a}}{10}+0.1\times\frac{${10-a}}{10}=${nf(q)}$。`,
        tex`真告警占 $${nf(.8*q)}$，誤告警占 $${nf(.2*(1-q))}$。在全部告警中取真告警的占比 $\frac{${nf(.8*q)}}{${nf(.2+.6*q)}}$。`]
    }
  }
};
