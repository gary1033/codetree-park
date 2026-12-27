areas['02']=(id,a,b)=>{
  switch(id){
    case 'M04A':return [2+a*b,`一張票有 ${b} 種配餐，${a} 種票共 ${a} × ${b} = ${a*b} 種套餐。`,
      '再加與套餐互斥的 2 個單買選項。'];
    case 'M04B':return [2**a-1,`${a} 個位置各有兩種結果，總數 2^${a} = ${2**a}。`,
      a?'只排除全反面的那一種，其餘都至少有一個正面。':'唯一的空序列沒有正面，扣掉後剩零種。'];
    case 'M04C':return [floor(a/3)+floor(a/5)-floor(a/15),
      `在 1 到 ${a} 之間，3 的倍數有 ${floor(a/3)} 個，5 的倍數有 ${floor(a/5)} 個。`,
      `兩邊都算到的 15 倍數有 ${floor(a/15)} 個，每個扣回一次。`];
    case 'M04D':{
      const s=[2,3,5].map(x=>floor(a/x)),d=[6,10,15].map(x=>floor(a/x));
      return [sum(s)-sum(d)+floor(a/30),`先加各時程 ${s.join(' + ')} = ${sum(s)} 次。`,
        `扣除兩兩相交 ${d.join(' + ')} = ${sum(d)} 次。三者都排到的 ${floor(a/30)} 天也被扣光，要補回一次。`]
    }
    case 'M05A':return [a*max(0,a-1),`第一個角色可從 ${a} 人選一位。`,
      a>=2?`用掉一人，第二個角色有 ${a-1} 種選法，乘起來。`:'湊不滿兩位不同的人，沒有合法安排。'];
    case 'M05B':return [choose(a,b),`從 ${a} 人選 ${b} 人，先看能否選滿。`,
      b>a?'需要的人數比候選人多，無法選滿。':`有序選法為 ${a}! / ${a-b}!，每個名單有 ${b}! 種內部排列，再除以 ${b}!。`];
    case 'M05C':return [choose(a+b,a),`共 ${a+b} 格，選 ${a} 格依序放入 A 的動作。`,
      `其餘 ${b} 格由 B 依序填滿，一種選位只對應一個交錯，得 C(${a+b}, ${a})。`];
    case 'M05D':{
      const factors=seq(a,i=>(i+1)*(2*i+1));
      return [turns(a),a?`逐份加入工作，用 C(2j, 2) 選出第 j 份工作的讀寫位置。`:'沒有工作時，空歷史也要算一次。',
        a?'每次在現有排法上繼續選位，依次相乘　'+factors.join(' × ')+'。':'乘積裡沒有因子，以 1 為起點。']
    }
    case 'M06A':{
      let ways=[1,1];
      for(let i=2;i<=a;i++)ways.push(ways.at(-1)+ways.at(-2));
      return [ways[a],a>=2?`最後走一階有 ${ways[a-1]} 種前段。`:`走到第 ${a} 階是起始條件。`,
        a>=2?`最後走兩階有 ${ways[a-2]} 種前段，合起來共 ${ways[a-1]} + ${ways[a-2]} 種。`:a?'只能走一步。':'已在原地，空路線有一種。']
    }
    case 'M06B':return [choose(a,b),`取巴斯卡三角形第 ${a} 列，第 ${b} 欄，兩者從 0 起算。`,
      !b?'最左側永遠是 1，代表什麼都不選。':b>a?'超過該列的範圍，該格視為零。':
      `從上一列拿左上方的 ${choose(a-1,b-1)} 和同欄的 ${choose(a-1,b)} 相加。`];
    case 'M06C':return [floor(a/2)+1,`二元硬幣從 0 到 ${floor(a/2)} 枚，都不會超過 ${a} 元。`,
      `固定二元硬幣 j 枚後，一元硬幣一定是 ${a} − 2j 枚。計入 j=0，共 ${floor(a/2)+1} 種。`];
    case 'M06D':{
      const types=seq(floor(a/5)+1,i=>floor((a-5*i)/2)+1);
      return [sum(types),`固定五元枚數 j，剩下 ${a} − 5j 元能用一元和二元湊出。`,
        `j 由 0 到 ${types.length-1}，各組方法數為 ${show(types)}，把互斥各組相加。`]
    }
    case 'MR02':{
      const spaces=max(0,a-b+1);
      return [choose(spaces,b),b>a?'換車次數已超過全部決策格。':`先排好 ${a-b} 次不換車，首尾和中間共 ${spaces} 個間隙。`,
        b>spaces?'每個間隙最多放一次換車，空間不足。':`選 ${b} 個不同的間隙放換車記號，得到 C(${spaces}, ${b})。`]
    }
  }
};
