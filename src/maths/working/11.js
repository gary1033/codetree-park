areas['11']=(id,a,b)=>{
  switch(id){
    case 'M31A':{
      const scale=2**b,slot=round(a*scale/10);
      return [slot/scale,`格距為 1/${scale}。原值 ${a}/10 乘 ${scale} 後，格點座標是 ${nf(a*scale/10)}。`,
        `取最近的整數索引 ${slot}，除回 ${scale}，得到 ${slot}/${scale}。`]
    }
    case 'M31B':{
      const spacing=2**(a-23),z=b/spacing,i=floor(z),pick=z-i===.5?(i%2?i+1:i):round(z);
      return [pick*spacing,`此處 binary32 格距為 2^(${a}−23) = ${nf(spacing)}，增量 ${b} 相當於 ${nf(z)} 格。`,
        (z-i===.5?'剛好在兩格正中，取偶數格。':'選最近格。')+`實際增加 ${pick} × ${nf(spacing)}。`]
    }
    case 'M31C':{
      const x=2**a;
      return [2/(sqrt(1+1/x)+1),`x=2^${a}，直接算 √(x+1)−√x，浮點差值為 ${nf(sqrt(x+1)-sqrt(x))}。`,
        `先有理化再乘 2√x，變成 2/(√(1+2^(−${a}))+1)。上一步的差值沒有乘尺度因子。`]
    }
    case 'M31D':{
      const s=2**53+a-2**53;
      return [s,`2⁵³ 以上相鄰格距是 2，直接逐次加 1 會反覆捨回起點。精確總增量為 ${a}。`,
        `補償法把上次誤差帶到下一次，這組輸入最後落在位移 ${s} 的格點，未放入 s 的增量是 ${nf(a-s)}。`]
    }
    case 'M32A':return [3/a+1/(a*a),`取 h = 1/${a}，向前斜率展開為 3 + 3h + h²。`,
      `減掉真斜率 3，留下 3/${a} + 1/${a*a}。`];
    case 'M32B':return [1/a**2,`在 1 ± 1/${a} 取值，偶次項相同，相減後消掉。`,
      `剩餘斜率是 3 + h²。扣掉 3，誤差是 1/${a*a}。`];
    case 'M32C':{
      const h=2**(-a),x=1+h,s=(x*x-1)/h;
      return [abs(s-2),`h = 2^(−${a})。binary64 中 (1+h)−1 實際保留 ${nf(x-1)}。`,
        `先平方再作差，除以 h 得 ${s}。與真斜率 2 的絕對差要用這個儲存值計算。`]
    }
    case 'M32D':{
      const h=1/a,d=t=>5+10*t*t+t**4;
      return [5-h**4/4,`展開五次方，D(h)=5+10h²+h⁴。步長 1/${a} 和 1/${2*a} 時分別約 ${nf(d(h))}、${nf(d(h/2))}。`,
        `將第二個估計乘 4，減第一個，再除以 3。二次項消去，剩下 5 − 1/${4*a**4}。`]
    }
    case 'M33A':return [1+1000/a,`總重 ${1000+a} 公克，扣掉容器後淨重 ${a} 公克，兩者的絕對擾動相等。`,
      `把輸出相對誤差除以輸入相對誤差，放大倍數為 ${1000+a}/${a}。`];
    case 'M33B':{
      let l=0,r=8,hit=0;
      for(let i=1;i<=b;i++){
        const mid=(l+r)/2;
        if(mid*mid===a){hit=i;l=r=mid;break}
        if(mid*mid<a)l=mid;else r=mid
      }
      return [(l+r)/2,hit?`第 ${hit} 輪中點 ${nf(l)} 的平方恰為 ${a}，提前停止。`:`第 ${b} 輪後，平方根仍落在 [${nf(l)}, ${nf(r)}]。`,
        hit?'命中精確根，不需再縮小區間。':`取區間中點，離真根的距離最多 ${nf((r-l)/2)}。`]
    }
    case 'M33C':{
      let x=1,y=1;
      for(let j=0;j<b;j++){y=x;x=(x+a/x)/2}
      return [x,b?`第 ${b} 次更新前的估計約 ${nf(y)}，另一個候選 ${a}/x 約 ${nf(a/y)}。`:'未做更新，從指定起點 x=1 開始。',
        b?`兩個候選取平均。更新後的平方殘差絕對值約 ${nf(abs(x*x-a))}。`:`起始殘差的絕對值為 ${abs(1-a)}。`]
    }
    case 'M33D':{
      let x=1,i=0,r=2-a,prev=r;
      while(abs(r)>10**(-b)&&i<40){prev=r;x-=r/(3*x*x+1);r=x*x*x+x-a;i++}
      return [abs(r)<=10**(-b)?i:-1,i?`上次殘差大小約 ${nf(abs(prev))}，超過 10^(−${b})。`:'起點就通過停止條件，更新次數為零。',
        `第 ${i} 次後 x ≈ ${nf(x)}，殘差大小約 ${nf(abs(r))}。因斜率至少為 1，它也是根誤差的上界。`]
    }
    case 'MR11':{
      const t=2**(-2*a);
      return [2/(1+sqrt(1+t)),`B = 2^${a}。將根有理化後，同除以 B，式中 1/B² = 2^(${nf(-2*a)})。`,
        `分母 1 + √(1 + 1/B²) 約為 ${nf(1+sqrt(1+t))}，用 2 除以這個和，避開大數相減。`]
    }
  }
};
