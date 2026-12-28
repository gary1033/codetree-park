areas['16']=(id,a,b,c)=>{
  switch(id){
    case 'M46A':{
      const r=a*b%16;
      return [cos(2*PI*r/16),
        tex`第 $${b}$ 點的取樣時間是 $\frac{${b}}{16}$ 秒，已走過 $\frac{${a*b}}{16}$ 圈。`,
        tex`扣除整圈後剩 $\frac{${r}}{16}$ 圈，求 $\cos(${nf(360*r/16)}^\circ)$。`]
    }
    case 'M46B':{
      const r=a%b;
      return [min(r,b-r),
        tex`扣掉取樣率的整數倍，$${a}\bmod ${b}=${r}$ 赫茲。`,
        tex`餘弦可繞半取樣率折回，取 $\min(${r},${b-r})=${min(r,b-r)}$ 赫茲，必定不高於 $${nf(b/2)}$ 赫茲。`]
    }
    case 'M46C':return [c===1?hypot(a,b):0,
      c===1?tex`第 1 格和原波同頻，實部是 $4a=${4*a}$，虛部為 $-4b=${-4*b}$。`:tex`第 $${c}$ 格與第 1 格正交，理論上實部和虛部皆為 $0$。`,
      tex`兩分量平方和開根號，除以樣本數 8，再乘 2 合併正負頻率，振幅是 $\frac28\sqrt{R^2+I^2}$。`];
    case 'M46D':{
      const samples=seq(16,i=>cos(PI*a*i/16));
      const re=sum(samples.map((v,i)=>v*cos(2*PI*b*i/16)));
      const im=-sum(samples.map((v,i)=>v*sin(2*PI*b*i/16)));
      const scale=b===0||b===8?1:2;
      return [scale*hypot(re,im)/16,
        tex`窗內有 $${nf(a/2)}$ 圈，投影到第 $${b}$ 格，實部約 $${nf(re)}$，虛部約 $${nf(im)}$。`,
        tex`${scale===1?'端點只算一次。':'內部格要合併正負頻率。'}振幅約為 $\frac{${scale}}{16}\times ${nf(hypot(re,im))}$，極小的尾數可能來自浮點捨入。`]
    }
    case 'M47A':{
      const w=[1,2,1][b-2]||0;
      return [w*a/4,
        tex`相對於脈衝發生的第 2 格，此刻偏移為 $${b}-2=${b-2}$。`,
        w?tex`對應權重為 $\frac{${w}}4$，乘上輸入振幅得到 $${sg(a)}\times\frac{${w}}4=${nf(w*a/4)}$。`:tex`偏移不在 $\{0,1,2\}$ 中，這一格沒有脈衝貢獻。`]
    }
    case 'M47B':{
      const weights=[1,2,3],x=a*(weights[c]||0),y=b*(weights[c-1]||0);
      return [x+y,
        tex`第一個輸入 $${a}$ 配 $h[${c}]$，索引超界視為零，貢獻 $${x}$。`,
        tex`第二個輸入延後一格，配 $h[${c-1}]$，貢獻 $${y}$。這格的輸出為 $${sg(x)}+${sg(y)}=${x+y}$。`]
    }
    case 'M47C':{
      const angle=PI*a/32,re=.5+.5*cos(angle),im=-.5*sin(angle);
      return [hypot(re,im),
        tex`兩點平均的頻率響應為 $\frac{1+e^{-i\omega}}2$。代入 $\omega=\frac{${a}\pi}{32}$，實部、虛部約為 $${nf(re)}$、$${nf(im)}$。`,
        tex`取複數的長度，相當於算 $\lvert\cos(\frac{${a}\pi}{64})\rvert$。`]
    }
    case 'M47D':{
      const r=(10-a)/10,d=10*r**b;
      return [10-d,
        tex`每次更新保留舊誤差的 $1-\frac{${a}}{10}=${nf(r)}$ 倍。`,
        b?tex`初始差距是 10，經 $${b}$ 次後，差距為 $10\times ${nf(r)}^{${b}}\approx ${nf(d)}$。用 10 減掉剩餘差距。`:tex`還沒讀取新樣本，初始差距是 10，輸出為 $10-10=0$。`]
    }
    case 'M48A':{
      const r=1-a/10,d=8*r**b;
      return [8-d,
        tex`初始誤差為 8，更新倍率是 $1-K=1-\frac{${a}}{10}=${nf(r)}$。`,
        tex`第 $${b}$ 步的誤差約為 $${nf(d)}$，以目標減誤差得到位置 $8-${sg(d)}$。`]
    }
    case 'M48B':{
      let error=8,integral=0;
      for(let j=0;j<b;j++)[error,integral]=[a-integral,integral+error/4];
      return [8-error,
        tex`舊位置加舊誤差一定是 8，所以下輪誤差是 $${a}$ 減掉舊補償值。`,
        tex`第 $${b}$ 步誤差約 $${nf(error)}$，累計補償約 $${nf(integral)}$。位置只用 $8-e_{${b}}$。`]
    }
    case 'M48C':{
      let prev=8,e=8,last=0;
      for(let j=0;j<b;j++){last=prev*a/10;[prev,e]=[e,e-last]}
      return [8-e,
        b?tex`最後一步沿用前一格的資訊，動作約 $${nf(last)}$。更新前位置約 $${nf(8-prev)}$。`:tex`目前是第 0 格，先前位置和目前位置都是 $0$。`,
        tex`從目標 8 扣掉當前誤差，得到第 $${b}$ 步的位置 $x_{${b}}\approx 8-${sg(e)}$。`]
    }
    case 'M48D':{
      const raw=b*abs(8-a)/10,step=max(c&&a!==8?1:0,round(raw));
      return [a+Math.sign(8-a)*step,
        tex`目標與位置相差 $8-${sg(a)}=${8-a}$，連續步長大小為 $${nf(raw)}$，最近整數是 $${round(raw)}$。`,
        tex`${step>round(raw)?'還有誤差，補成 1 格。':'保留捨入後的步長。'}加回移動方向，新位置為 $${sg(a)}+${sg(Math.sign(8-a)*step)}=${a+Math.sign(8-a)*step}$。`]
    }
    case 'MR16':{
      let x=0,prev=0,total=0;
      const first=[];
      for(let j=0;j<16;j++){
        const raw=x+(j%2?-b:b),use=c&&j?(prev+raw)/2:raw;
        x+=a*(8-use)/10;prev=raw;total+=abs(x-8);if(j<2)first.push(x)
      }
      return [total/16,
        tex`第 1 步直接讀值，第 2 步用${c?'相鄰兩筆的平均':'當前讀值'}。更新後的真位置依序為 $${nf(first[0])}$、$${nf(first[1])}$。`,
        tex`每次用真位置計分，16 步的絕對誤差合計約 $${nf(total)}$，取平均得到 $\operatorname{MAE}\approx\frac{${nf(total)}}{16}$。`]
    }
  }
};
