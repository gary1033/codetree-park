areas['12']=(id,a,b,c)=>{
  switch(id){
    case 'M34A':return [(2+4+a)/3,
      tex`三筆等待時間的總和是 $2+4+${a}=${a+6}$。`,
      tex`總偏差為零時 $3w=${a+6}$，因此 $w=\frac{${a+6}}3$。平方損失開口向上，這是唯一最低點。`];
    case 'M34B':{
      const t=c/10,x=t*a+(1-t)*b,v=t*a*a+(1-t)*b*b;
      return [v-x*x,
        tex`權重為 $\frac{${c}}{10}$ 和 $\frac{${10-c}}{10}$。先加權得 $${nf(x)}$，再平方得 $${nf(x*x)}$。`,
        tex`先平方再加權得 $${nf(v)}$。後者減前者，也能用 $\frac{${c}}{10}\times\frac{${10-c}}{10}\times ${sg(a-b)}^2$ 核對。`]
    }
    case 'M34C':return [(a-b)**2,
      tex`行列式的兩個乘積是 $2\times ${a*a+b*b}$ 和 $${sg(a+b)}^2$。`,
      tex`相減後是 $${sg(a-b)}^2=${(a-b)**2}$。${a===b?'兩個輸入重合，仍有平坦方向。':'輸入不同，行列式大於零，最小平方解唯一。'}`];
    case 'M34D':return [10*a/(20+b),
      tex`$\lambda=\frac{${b}}{10}>0$，兩條一階條件相減得到 $\lambda(u-v)=0$，所以 $u=v$。`,
      tex`代回得到 $${nf(2+b/10)}u=${a}$。係數為正，兩邊同除以它，得 $u=\frac{${10*a}}{${20+b}}$。`];
    case 'M35A':return [a-b*(a-3)/10,
      tex`目前的一階導數為 $2\times(${sg(a)}-3)=${2*(a-3)}$。`,
      tex`學習率 $\frac{${b}}{20}$ 乘梯度得 $${nf(b*(a-3)/10)}$。從原值減去帶符號的量，$${sg(a)}-${sg(b*(a-3)/10)}=${nf(a-b*(a-3)/10)}$。`];
    case 'M35B':{
      const r=(10-a)/10;
      return [8*r**b,
        tex`每一步乘上 $1-2\times\frac{${a}}{20}=${nf(r)}$。${abs(r)<1?r<0?'正負交替且幅度縮小。':r===0?'一步到零。':'同側靠近零。':abs(r)===1?'幅度不變。':'幅度愈來愈大。'}`,
        b?tex`第 $${b}$ 步為 $8\times ${sg(r)}^{${b}}$。圖中縱座標保留正負號。`:tex`還沒有更新，保持起點 $w_0=8$。`]
    }
    case 'M35C':{
      const x=1-b/100,y=1-a*b/100;
      return [max(abs(x),abs(y)),
        tex`學習率 $\eta=\frac{${b}}{100}$，兩軸的倍率分別是 $1-\eta=${nf(x)}$ 和 $1-${a}\eta=${nf(y)}$。`,
        tex`距離只看倍率的絕對值，取較大的 $\max(${nf(abs(x))},${nf(abs(y))})$。兩者都小於 1 才保證縮短。`]
    }
    case 'M35D':{
      let eta=b/4,i=0;
      while(eta*a>1.5){eta/=2;i++}
      return [eta,
        tex`充分下降要求 $c\eta\le1.5$，所以步長至多 $\frac{1.5}{${a}}\approx ${nf(1.5/a)}$。`,
        tex`從 $\frac{${b}}4$ 開始，減半 $${i}$ 次後首次合格。此時 $c\eta=${nf(a*eta)}$。`]
    }
    case 'M36A':return [clip(a,0,b),
      tex`待投影的點是 $z=${a}$，可行集合為 $[0,${b}]$。`,
      tex`${a<0?'在左界之外，取左端點。':a>b?'在右界之外，取右端點。':'已經可行，保留原值。'}故 $\min(${b},\max(0,${a}))=${clip(a,0,b)}$。`];
    case 'M36B':{
      let x=2,y=2;
      for(let j=0;j<b;j++){y=(x+a)/2;x=clip(y,0,6)}
      return [x,
        b?tex`最後一步先取前一點與 $${a}$ 的平均，候選值約為 $${nf(y)}$。`:tex`更新次數是零，直接檢查起點 $x_0=2$。`,
        tex`${y<0?'小於下界，投影到 0。':y>6?'大於上界，投影到 6。':'落在區間內，不需要修正。'}可行區間是 $[0,6]$。`]
    }
    case 'M36C':return [2*a/3,
      tex`平衡兩台機器的邊際成本，$2x=4y$，所以 $x=2y$。`,
      tex`總工作量 $x+y=3y=${a}$。第二台分到 $\frac{${a}}3$，第一台分到 $\frac{${2*a}}3$。`];
    case 'M36D':{
      const l=max(0,a-c),r=min(a,b);
      return [l>r?-1:clip(2*a/3,l,r),
        tex`第二台最多接 $${c}$，所以第一台至少接 $\max(0,${a}-${c})=${l}$。第一台上限為 $\min(${a},${b})=${r}$。`,
        l>r?tex`因為 $${l}>${r}$，沒有可行分配，依約回傳 $-1$。`:tex`先求無容量限制時的解 $x=\frac{${2*a}}3$，再投影到 $[${l},${r}]$。`]
    }
    case 'MR12':{
      let x=.5,y=x,g=0;
      for(let j=0;j<c;j++){g=32*x+4*(a-9);y=x-b*g/128;x=clip(y,0,1)}
      return [x,
        c?tex`最後一次更新的梯度約為 $${nf(g)}$，以 $\frac{${b}}{128}$ 為步長，候選權重約為 $${nf(y)}$。`:tex`還沒更新，兩個模型各占 $\frac12$。`,
        tex`投影到 $[0,1]$ 後，A 占 $\alpha\approx ${nf(x)}$，B 占 $1-\alpha\approx ${nf(1-x)}$，兩者相加為 1。`]
    }
  }
};
