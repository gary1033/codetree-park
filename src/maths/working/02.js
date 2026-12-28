areas['02']=(id,a,b)=>{
  switch(id){
    case 'M04A':return [2+a*b,
      tex`每種票能配 $${b}$ 種餐，$${a}$ 種票共 $${a}\times ${b}=${a*b}$ 種套餐。`,
      tex`另外兩個單買選項和套餐互斥，合計 $${a*b}+2=${a*b+2}$。`];
    case 'M04B':return [2**a-1,
      tex`$${a}$ 個位置各有兩種結果，總數是 $2^{${a}}=${2**a}$。`,
      tex`扣掉唯一一種沒有正面的序列，剩 $${2**a}-1=${2**a-1}$ 種。${a?'':'零次投擲只有空序列。'}`];
    case 'M04C':return [floor(a/3)+floor(a/5)-floor(a/15),
      tex`從 1 到 $${a}$，3 的倍數有 $\lfloor ${a}/3\rfloor=${floor(a/3)}$ 個，5 的倍數有 $\lfloor ${a}/5\rfloor=${floor(a/5)}$ 個。`,
      tex`每個 15 的倍數原先都算了兩次，扣回 $\lfloor ${a}/15\rfloor=${floor(a/15)}$ 個。`];
    case 'M04D':{
      const s=[2,3,5].map(x=>floor(a/x)),d=[6,10,15].map(x=>floor(a/x));
      return [sum(s)-sum(d)+floor(a/30),
        tex`先把各時程相加，$${s.join('+')}=${sum(s)}$。`,
        tex`兩兩重疊共 $${d.join('+')}=${sum(d)}$ 次。三者都排到的日子也被扣光，最後補回 $\lfloor ${a}/30\rfloor=${floor(a/30)}$ 天。`]
    }
    case 'M05A':return [a*max(0,a-1),
      tex`第一個角色可從 $${a}$ 人選一位。`,
      a>=2?tex`用掉一人，下一個角色還有 $${a-1}$ 種選法，共 $${a}\times ${a-1}=${a*(a-1)}$ 種。`:tex`因為 $${a}<2$，湊不出兩位不同的人。`];
    case 'M05B':return [choose(a,b),
      tex`從 $${a}$ 人選 $${b}$ 人，先看能否選滿。`,
      b>a?tex`需要的人數比候選人多，$\binom{${a}}{${b}}=0$。`:tex`有序選法為 $\frac{${a}!}{${a-b}!}$。每份名單重複 $${b}!$ 次，除掉重複後有 $\binom{${a}}{${b}}=${choose(a,b)}$ 種。`];
    case 'M05C':return [choose(a+b,a),
      tex`共 $${a}+${b}=${a+b}$ 格，選出 $${a}$ 格依序放入 A 的動作。`,
      tex`其餘 $${b}$ 格由 B 依序填滿，一種選位只對應一個交錯，共 $\binom{${a+b}}{${a}}=${choose(a+b,a)}$ 種。`];
    case 'M05D':{
      const factors=seq(a,i=>(i+1)*(2*i+1));
      return [turns(a),
        a?tex`第 $j$ 份工作用 $\binom{2j}{2}$ 選出讀寫兩格，較早的格子先讀。`:tex`沒有工作時，空歷史也要算 $1$ 次。`,
        a?tex`每次在現有排法上繼續選位，依次相乘得 $${factors.join(' \\times ')}=${turns(a)}$。`:tex`空乘積的值是 $1$，後面新增工作才有起點。`]
    }
    case 'M06A':{
      let ways=[1,1];
      for(let i=2;i<=a;i++)ways.push(ways.at(-1)+ways.at(-2));
      return [ways[a],
        a>=2?tex`最後走一階，前段要走 $${a-1}$ 階，有 $${ways[a-1]}$ 種走法。`:tex`走到第 $${a}$ 階是起始條件。`,
        a>=2?tex`最後走兩階則有 $${ways[a-2]}$ 種前段。兩類互斥，合計 $${ways[a-1]}+${ways[a-2]}=${ways[a]}$。`:a?tex`只能走一步，$f(1)=1$。`:tex`已在原地，空路線有一種，$f(0)=1$。`]
    }
    case 'M06B':return [choose(a,b),
      tex`求 $\binom{${a}}{${b}}$，找巴斯卡三角形的第 $${a}$ 列、第 $${b}$ 欄，都從 0 起算。`,
      !b?tex`最左側永遠是 $1$，代表什麼都不選。`:b>a?tex`因為 $${b}>${a}$，這格超出該列，記為零。`:tex`上一列左上方和同欄的數相加，得到 $${choose(a-1,b-1)}+${choose(a-1,b)}=${choose(a,b)}$。`];
    case 'M06C':return [floor(a/2)+1,
      tex`二元硬幣最多用 $\lfloor ${a}/2\rfloor=${floor(a/2)}$ 枚。`,
      tex`固定二元硬幣 $j$ 枚後，一元硬幣一定是 $${a}-2j$ 枚。包含 $j=0$，有 $${floor(a/2)}+1=${floor(a/2)+1}$ 種。`];
    case 'M06D':{
      const types=seq(floor(a/5)+1,i=>floor((a-5*i)/2)+1);
      return [sum(types),
        tex`固定五元硬幣 $j$ 枚，餘額 $${a}-5j$ 可用一元和二元硬幣湊出。`,
        tex`$j$ 從 0 到 $${types.length-1}$，各組互斥，方法數直接相加，得 $${types.join('+')}=${sum(types)}$。`]
    }
    case 'MR02':{
      const spaces=max(0,a-b+1);
      return [choose(spaces,b),
        b>a?tex`要求換車 $${b}$ 次，但全部只有 $${a}$ 格。`:tex`先排好 $${a}-${b}=${a-b}$ 次不換車，首尾和中間共 $${spaces}$ 個間隙。`,
        b>spaces?tex`每個間隙最多放一次換車，因為 $${spaces}<${b}$，排不下。`:tex`選 $${b}$ 個間隙放換車記號，得到 $\binom{${spaces}}{${b}}=${choose(spaces,b)}$。`]
    }
  }
};
