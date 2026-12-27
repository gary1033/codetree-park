areas['16']=(id,a,b,c)=>{
  switch(id){
    case 'M46A':{
      const r=a*b%16;
      return [cos(2*PI*r/16),`第 ${b} 點的時間是 ${b}/16 秒，已走過 ${a*b}/16 圈。`,
        `扣除整圈後剩 ${r}/16 圈，取 ${nf(360*r/16)}° 的餘弦。`]
    }
    case 'M46B':{
      const r=a%b;
      return [min(r,b-r),`頻率 ${a} Hz 扣掉取樣率 ${b} Hz 的整數倍，餘 ${r} Hz。`,
        `餘弦可繞半取樣率折回，比較 ${r} 和 ${b-r}，選不高於 ${nf(b/2)} Hz 的代表。`]
    }
    case 'M46C':return [c===1?hypot(a,b):0,c===1?`第 1 格和原波同頻，實部為 4a = ${nf(4*a)}，虛部為 −4b = ${nf(-4*b)}。`:
      `第 ${c} 格與第 1 格正交，理論上的實部與虛部皆為 0。`,'用兩個分量平方和開根號，除以 8，再乘 2 合併正負頻率。'];
    case 'M46D':{
      const samples=seq(16,i=>cos(PI*a*i/16));
      const re=sum(samples.map((v,i)=>v*cos(2*PI*b*i/16)));
      const im=-sum(samples.map((v,i)=>v*sin(2*PI*b*i/16)));
      const scale=b===0||b===8?1:2;
      return [scale*hypot(re,im)/16,`窗內 ${nf(a/2)} 圈，對第 ${b} 格投影，實部、虛部約為 ${pair(re,im)}。`,
        (scale===1?'端點只算一次。':'內部格需合併正負頻率。')+`振幅為 ${scale} × ${nf(hypot(re,im))} ÷ 16，接近零的小尾數可能來自浮點捨入。`]
    }
    case 'M47A':{
      const w=[1,2,1][b-2]||0;
      return [w*a/4,`相對於脈衝發生的第 2 格，此刻的偏移為 ${nf(b-2)}。`,
        w?`對應脈衝權重為 ${w}/4，乘上輸入振幅 ${nf(a)}。`:'偏移不在 0、1、2 中，這一格沒有脈衝貢獻。']
    }
    case 'M47B':{
      const weights=[1,2,3],x=a*(weights[c]||0),y=b*(weights[c-1]||0);
      return [x+y,`第一個輸入 ${nf(a)} 配 h[${c}]，索引超界視為零，貢獻 ${nf(x)}。`,
        `第二個輸入延後一格，配 h[${nf(c-1)}]，貢獻 ${nf(y)}。相加得到此格輸出。`]
    }
    case 'M47C':{
      const angle=PI*a/32,re=.5+.5*cos(angle),im=-.5*sin(angle);
      return [hypot(re,im),`兩點平均的頻率響應為 (1 + e^(−iω))/2。代入 ω = ${a}π/32，實部、虛部約為 ${pair(re,im)}。`,
        `取複數長度，相當於計算 ∣cos(${a}π/64)∣。`]
    }
    case 'M47D':{
      const r=(10-a)/10,d=10*r**b;
      return [10-d,`每次更新保留舊誤差的 ${nf(r)} 倍。`,
        `初始差距是 10，經 ${b} 次後約為 ${nf(d)}。用 10 減掉剩餘差距。`]
    }
    case 'M48A':{
      const r=1-a/10,d=8*r**b;
      return [8-d,`初始誤差為 8，更新倍率 1 − K = ${nf(r)}。`,
        `第 ${b} 步的誤差約 ${nf(d)}，因此位置為 8 − ${sg(d)}。`]
    }
    case 'M48B':{
      let error=8,integral=0;
      for(let j=0;j<b;j++)[error,integral]=[a-integral,integral+error/4];
      return [8-error,`每輪舊位置加舊誤差剛好是 8，下輪誤差等於 ${a} 減掉舊補償值。`,
        `第 ${b} 步誤差約 ${nf(error)}，累計補償約 ${nf(integral)}。位置只用 8 減這一格的誤差。`]
    }
    case 'M48C':{
      let prev=8,e=8,last=0;
      for(let j=0;j<b;j++){last=prev*a/10;[prev,e]=[e,e-last]}
      return [8-e,b?`最後一步沿用前一格的資訊，動作約 ${nf(last)}。更新前位置約 ${nf(8-prev)}。`:
        '目前是第 0 格，先前位置和目前位置都是 0。',
        `從目標 8 扣掉當前誤差 ${nf(e)}，得到第 ${b} 步的位置。`]
    }
    case 'M48D':{
      const raw=b*abs(8-a)/10,step=max(c&&a!==8?1:0,round(raw));
      return [a+Math.sign(8-a)*step,`目標和位置相差 ${nf(8-a)}，連續步長大小為 ${nf(raw)}，最近整數是 ${round(raw)}。`,
        `${step>round(raw)?'還有誤差，補成 1 格。':'保留捨入後的步長。'}從 ${nf(a)} 移動 ${nf(Math.sign(8-a)*step)} 格。`]
    }
    case 'MR16':{
      let x=0,prev=0,total=0;
      const first=[];
      for(let j=0;j<16;j++){
        const raw=x+(j%2?-b:b),use=c&&j?(prev+raw)/2:raw;
        x+=a*(8-use)/10;prev=raw;total+=abs(x-8);if(j<2)first.push(x)
      }
      return [total/16,`第 1 步直接讀值，第 2 步用${c?'相鄰兩筆的平均':'當前讀值'}。更新後的真位置依序為 ${show(first)}。`,
        `每次用真位置計分，16 步絕對誤差合計約 ${nf(total)}，最後除以 16。`]
    }
  }
};
