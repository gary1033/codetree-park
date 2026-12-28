areas['04']=(id,a,b)=>{
  switch(id){
    case 'M10A':return [min(a,b+2),
      tex`從 S 直達 T 要 $${a}$ 分鐘，經 A 轉車要 $${b}+2=${b+2}$ 分鐘。`,
      tex`取 $\min(${a},${b+2})=${min(a,b+2)}$。${a===b+2?'兩條路同樣快，最短時間一樣。':a<b+2?'直達較快，保留原紀錄。':'轉乘較快，鬆弛時用較短的轉乘時間更新紀錄。'}`];
    case 'M10B':return [min(a+b,3+b,9),
      tex`到 B 有兩個選擇，直達花 $${a}$，經 A 花 $2+1=3$，先取 $\min(${a},3)=${min(a,3)}$。`,
      tex`到終點，從 B 走要 $${min(a,3)}+${b}=${min(a,3)+b}$，從 A 走要 $2+7=9$。兩者取小得到 $${min(a+b,3+b,9)}$。`];
    case 'M10C':return [min(2,5-a),
      tex`第一輪只允許一段，故 $D_1(T)=2$，$D_1(A)=5$。`,
      tex`第二輪用上一輪到 A 的成本，折抵後為 $5-${a}=${5-a}$。再與直達比較，$D_2(T)=\min(2,${5-a})=${min(2,5-a)}$。`];
    case 'M10D':{
      const prices=[12,9,5+b].slice(0,a);
      return [min(...prices),
        tex`段數上限為 $${a}$。直達花 $12$，兩段花 $9$，三段花 $5+${b}=${5+b}$。`,
        tex`超過段數上限的先排除，只取合法候選的最小值 $\min\{${prices.join(',')}\}=${min(...prices)}$。`]
    }
    case 'M11A':{
      const events=[[0,2],[1,4],[2,5],[5,7],[a,a+1]].sort((x,y)=>x[1]-y[1]),chosen=[];
      for(const [l,r] of events)if(l>=(chosen.at(-1)?.[1]??0))chosen.push([l,r]);
      return [chosen.length,
        tex`依結束時間排序，第一段先選 $[${chosen[0][0]},${chosen[0][1]})$。`,
        tex`只接開始時間不早於上次結束的活動，得到 $${chosen.map(([l,r])=>`[${l},${r})`).join('$ → $')}$。`]
    }
    case 'M11B':return [max(9,a)+3,
      tex`到時刻 4，A 接 B 得 $4+5=9$，只排 C 得 $${a}$。`,
      tex`兩種選法都能接 D，取最佳前段後加 3，得到 $\max(9,${a})+3=${max(9,a)+3}$。`];
    case 'M11C':{
      const picks=seq(8,i=>[+(i&1),+(!!(i&2)),+(!!(i&4))]).map(([x,y,z])=>[2*x+3*y+4*z,3*x+4*y+6*z])
        .filter(([w])=>w<=a).sort((x,y)=>y[1]-x[1]);
      return [picks[0][1],
        tex`三件物品各有選或不選，共 $2^3=8$ 種。重量不超過 $${a}$ 的有 $${picks.length}$ 種，含空集。`,
        tex`可得價值為 ${show(picks.map(z=>z[1]))}。其中最大值 $${picks[0][1]}$ 可用重量 $${picks[0][0]}$ 取得。`]
    }
    case 'M11D':{
      const greedy=a>=3?5+3*min(2,floor((a-3)/2)):3*floor(a/2);
      const best=max(greedy,min(2,floor(a/2))*3);
      return [best-greedy,
        tex`能放 A 就拿 A，再盡量放 B、C，得到 $${greedy}$。不拿 A，只放 B、C 則得到 $${min(2,floor(a/2))*3}$。`,
        tex`兩種情況取大就是最佳值。扣掉貪婪解，差距為 $${best}-${greedy}=${best-greedy}$。`]
    }
    case 'M12A':return [min(a+b,6),
      tex`入口合計可送 $${a}+${b}=${a+b}$ 人，出口至多 6 人，故不超過 $\min(${a+b},6)$ 人。`,
      tex`第一支線先送 $${min(a,6)}$ 人，再從第二支線送 $${min(b,max(0,6-a))}$ 人，合計 $${min(a+b,6)}$ 人，達到上界。`];
    case 'M12B':return [1+b,
      tex`包含乙，共 $${a}+1=${a+1}$ 人只能接工作 1，先讓乙接。`,
      tex`${b?'工作 2 開放，甲接工作 2，不同人各做一份。':'工作 2 未開放，工作 1 已分出，再多候選人也只能派一人。'}派出 $1+${b}=${1+b}$ 人。`];
    case 'M12C':{
      const cheap=min(a,b);
      return [2*cheap+5*(a-cheap),
        tex`便宜線先送 $\min(${a},${b})=${cheap}$ 人，每人 2。`,
        tex`剩下 $${a}-${cheap}=${a-cheap}$ 人每人 5，合計 $2\times ${cheap}+5\times ${a-cheap}=${2*cheap+5*(a-cheap)}$。`]
    }
    case 'M12D':return [min(1+a,5),
      tex`甲到一號、乙到二號，總工時 $1+${a}=${1+a}$。`,
      tex`對調後總工時 $3+2=5$。${a===4?'兩種都達到最低成本。':a>4?'對調可以省下 '+(a-4)+' 分。':'維持第一種安排。'}`];
    case 'MR04':{
      const options=[];
      for(let i=0;i<=2;i++)for(let j=0;j<=b;j++){
        const x=i+j,y=a-x,t=a-i;
        if(x<=3&&y>=0&&y<=3&&t<=4)options.push([x+4*y+5*i+t+j,x,y,i,t,j])
      }
      if(!options.length)return [-1,tex`需求 $d=${a}$，轉運上限 $k=${b}$。`,
        tex`逐一枚舉轉運量及 A 直達量，全數違反至少一條邊的容量限制。依題意用 $-1$ 標記無解。`];
      const [cost,x,y,r,t,j]=options.sort((v,w)=>v[0]-w[0])[0];
      return [cost,
        tex`$${options.length}$ 組可行流中，最低價的一組從 A、B 各進 $${x}$、$${y}$ 人。A 轉往 B 共 $${j}$ 人。`,
        tex`兩邊直達出口為 $${r}$、$${t}$ 人。五條邊按單價加總，$${x}+4\times ${y}+5\times ${r}+${t}+${j}=${cost}$。`]
    }
  }
};
