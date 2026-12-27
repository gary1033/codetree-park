areas['04']=(id,a,b)=>{
  switch(id){
    case 'M10A':return [min(a,b+2),`從 S 直達 T 需要 ${a} 分，經 A 轉車需要 ${b} + 2 = ${b+2} 分。`,
      a===b+2?'兩條路同樣快，記錄相同的最短時間。':a<b+2?'直達較快，保留原紀錄。':'轉乘較快，鬆弛時用較短的轉乘時間更新紀錄。'];
    case 'M10B':return [min(a+b,3+b,9),`抵達 B 有兩個候選，直達花 ${a}，經 A 花 2+1。先取 ${min(a,3)}。`,
      `終點可從 B 來，成本 ${min(a,3)+b}，或從 A 來，成本 2+7=9。兩者取小。`];
    case 'M10C':return [min(2,5-a),'第一輪只允許一段，直達 T 花 2，到 A 花 5。',
      `第二輪用上一輪的 A，得到 5 − ${a} = ${nf(5-a)}。和 2 比較，保留較小值。`];
    case 'M10D':{
      const prices=[12,9,5+b].slice(0,a);
      return [min(...prices),`段數上限為 ${a}。直達花 12，兩段花 9，三段花 ${5+b}。`,
        `只在可搭的候選 ${show(prices)} 中取最小。`]
    }
    case 'M11A':{
      const events=[[0,2],[1,4],[2,5],[5,7],[a,a+1]].sort((x,y)=>x[1]-y[1]),chosen=[];
      for(const [l,r] of events)if(l>=(chosen.at(-1)?.[1]??0))chosen.push([l,r]);
      return [chosen.length,`依結束時間排序，第一段先選 [${chosen[0][0]}, ${chosen[0][1]})。`,
        '每次只接開始時間不早於上一次結束的活動，得到 '+chosen.map(([l,r])=>`[${l}, ${r})`).join(' → ')+'。']
    }
    case 'M11B':return [max(9,a)+3,`到時刻 4，A 接 B 可得 4+5=9，單排 C 得 ${a}。`,
      `取 ${max(9,a)}，兩種選法都能繼續接 D，再加 3。`];
    case 'M11C':{
      const picks=seq(8,i=>[+(i&1),+(!!(i&2)),+(!!(i&4))]).map(([x,y,z])=>[2*x+3*y+4*z,3*x+4*y+6*z])
        .filter(([w])=>w<=a).sort((x,y)=>y[1]-x[1]);
      return [picks[0][1],`核對三件物品的 8 種子集，重量不超過 ${a} 的有 ${picks.length} 種，含空集。`,
        `可得價值為 ${show(picks.map(z=>z[1]))}。其中最大值可用重量 ${picks[0][0]} 取得。`]
    }
    case 'M11D':{
      const greedy=a>=3?5+3*min(2,floor((a-3)/2)):3*floor(a/2);
      const best=max(greedy,min(2,floor(a/2))*3);
      return [best-greedy,`能放 A 就先拿 A，再盡量放 B、C，得到 ${greedy}。`,
        `若不拿 A，只用 B、C 能得 ${min(2,floor(a/2))*3}，所以最佳價值減貪婪價值為 ${best} − ${greedy}。`]
    }
    case 'M12A':return [min(a+b,6),`入口合計可送 ${a} + ${b} = ${a+b} 人，出口上限 6 人。`,
      `取較小的容量。先用第一支線送 ${min(a,6)} 人，再用第二支線送 ${min(b,max(0,6-a))} 人即可達到。`];
    case 'M12B':return [1+b,`包括乙在內，共 ${a+1} 人只能做工作 1，先讓乙做。`,
      b?'工作 2 開放，甲接工作 2。不同人各接一份，達到兩份工作的上限。':'工作 2 沒開放，工作 1 已分出，再多候選人也只能派一人。'];
    case 'M12C':{
      const cheap=min(a,b);
      return [2*cheap+5*(a-cheap),`便宜線先送 min(${a}, ${b}) = ${cheap} 人，每人 2。`,
        `剩下 ${a-cheap} 人每人 5，合計 2 × ${cheap} + 5 × ${a-cheap}。`]
    }
    case 'M12D':return [min(1+a,5),`甲到一號、乙到二號，總工時 1 + ${a} = ${1+a}。`,
      `對調後總工時 3+2=5。`+(a===4?'兩種都達到最低成本。':a>4?'對調可以省下 '+(a-4)+' 分。':'維持第一種安排。')];
    case 'MR04':{
      const options=[];
      for(let i=0;i<=2;i++)for(let j=0;j<=b;j++){
        const x=i+j,y=a-x,t=a-i;
        if(x<=3&&y>=0&&y<=3&&t<=4)options.push([x+4*y+5*i+t+j,x,y,i,t,j])
      }
      if(!options.length)return [-1,`需要搬運 ${a} 人，轉運上限為 ${b}。`,'逐一枚舉轉運量及 A 直達量，全數違反至少一條邊的容量限制。'];
      const [cost,x,y,r,t,j]=options.sort((v,w)=>v[0]-w[0])[0];
      return [cost,`${options.length} 組可行流中，最低價的一組從 A、B 各進 ${x}、${y} 人，A 轉往 B 共 ${j} 人。`,
        `兩邊直達出口為 ${r}、${t} 人。五條邊相加　${x} + 4×${y} + 5×${r} + ${t} + ${j}。`]
    }
  }
};
