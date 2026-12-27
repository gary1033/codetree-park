areas['03']=(id,a,b)=>{
  switch(id){
    case 'M07A':return [a*(a-1)/2,`每個點都連到其餘 ${max(0,a-1)} 個點，度數總和是 ${a*(a-1)}。`,'一條邊在兩端各算一次，把度數總和除以 2。'];
    case 'M07B':return [ceil(a/2),`每條邊最多走 2 格，距離 ${a} 至少需 ⌈${a}/2⌉ 條邊。`,
      `走 ${floor(a/2)} 次兩格，再走 ${a%2} 次一格，正好抵達，下界可以達到。`];
    case 'M07C':{
      const k=floor(a/2);
      return [k+1,`回邊由 ${a-1} 指向 ${k}。編號 ${k} 到 ${a-1} 可以互相到達，合成一個分量。`,
        `前面的 ${k} 個點都無路返回，各成一個分量，總數 ${k} + 1。`]
    }
    case 'M07D':{
      const seen=[[0,1,2,3,4,5],[1,3,4,5],[2,3,4,5],[3,4,5],[4,5],[5]][a];
      return [seen.length,`從 ${a} 出發，含自身可到達的裝置為 ${show(seen)}。`,
        a?'每個被走訪的裝置只算一次。':'從 1 和 2 都能到達 3，交會之後的裝置也只能算一次。']
    }
    case 'M08A':return [a*b,`同鏈內的兩個步驟都有先後，所以只看跨鏈的點對。`,
      `從 A 選一點有 ${a} 種，從 B 選一點有 ${b} 種，依乘法原理相乘。`];
    case 'M08B':{
      const order=['1','0','0 → 1','0 → 1 → 2 → 3'][a];
      return [[1,1,2,4][a],`初始入度依序為 ${show([0,1,2,3].map((i)=>[0,0,2,1][i]+(i===a&&i!==3?1:0)))}。`,
        `可行的移除次序之一是 ${order}。`+(a===3?'所有點都能排出。':`回邊 3 → ${a} 使剩餘點都無法先做。`)]
    }
    case 'M08C':return [max(a,b)+2,`兩段同時開始，等待 max(${a}, ${b}) = ${max(a,b)} 分鐘。`,'兩段都完成後，合併還要加上 2 分鐘。'];
    case 'M08D':{
      const costs=seq(5,i=>max(0,a-i,b-4+i)+2),best=min(...costs),j=costs.indexOf(best);
      return [best,`給 A 的預算從 0 調到 4，含合併的工時依序為 ${show(costs)}。`,
        `選 A 用 ${j}、B 用 ${4-j}，剩下工時為 ${max(0,a-j)} 與 ${max(0,b-4+j)} 分，取較長者再加 2。`]
    }
    case 'M09A':return [(a+1)*(b+1),`進度從尚未開始的 0 算起，A 有 ${a+1} 個座標，B 有 ${b+1} 個。`,
      `兩軸獨立，格點數是 ${a+1} × ${b+1}。走到右上角的路徑另有 ${choose(a+b,a)} 條。`];
    case 'M09B':{
      const s=['AABB','ABAB','ABBA','BAAB','BABA','BBAA'][a],solo=s[0]===s[1];
      return [b+(solo?2:1),solo?`${s[0]} 先讀 ${b} 再寫 ${b+1}，${s[2]} 讀到新值。`:
        `${s[0]}、${s[1]} 都讀到 ${b}，各自把這個值暫存起來。`,
        solo?`最後 ${s[3]} 寫回 ${b+1} + 1，保留了兩次更新。`:`${s[2]} 與 ${s[3]} 都寫回 ${b+1}，第二次寫入沒有再增加數值。`]
    }
    case 'M09C':return [a/10,`第一份工作先做完的兩條順序，各有 0.5 × (1 − ${a}/10) = ${nf((10-a)/20)} 的機率。`,
      `用 1 減掉這兩條不漏加的機率，得 1 − ${nf((10-a)/10)}。`];
    case 'M09D':return [turns(a)-fact(a),`先讀再寫的完整歷史有 ${2*a}! / 2^${a} = ${turns(a)} 條。`,
      `要讓終值等於 ${a}，這些工作必須成對連續執行。扣除 ${a}! = ${fact(a)} 條成功歷史。`];
    case 'MR03':{
      // There are at most four jobs. Tally by the saved values, including multiplicity.
      const counts=[0,0,0,0,0];
      function walk(left,open,x,w){
        if(!left&&!open.length){counts[x]+=w;return}
        if(left)walk(left-1,open.concat(x),x,w*left);
        open.forEach((v,i)=>walk(left,open.filter((_,j)=>i!==j),v+1,w))
      }
      walk(a,[],0,1);
      return [counts[b],`按照最後寫入值 0 到 4 分組，歷史數依序為 ${show(counts)}。`,
        `各組合計 ${sum(counts)} 條，等於 ${2*a}! / 2^${a}。讀取終值 ${b} 那一組，欄號從 0 開始。`]
    }
  }
};
