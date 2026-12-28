areas['03']=(id,a,b)=>{
  switch(id){
    case 'M07A':return [a*(a-1)/2,
      tex`每點連到其餘 $${a-1}$ 點，度數總和是 $${a}\times ${a-1}=${a*(a-1)}$。`,
      tex`每條邊在兩端各算一次，因此邊數為 $\frac{${a*(a-1)}}2=${a*(a-1)/2}$。`];
    case 'M07B':return [ceil(a/2),
      tex`每條邊最多走 2 格，距離 $${a}$ 至少需要 $\lceil ${a}/2\rceil=${ceil(a/2)}$ 條邊。`,
      tex`走 $${floor(a/2)}$ 次兩格，再走 $${a%2}$ 次一格，剛好 $2\times ${floor(a/2)}+${a%2}=${a}$ 格，確實能達到下界。`];
    case 'M07C':{
      const k=floor(a/2);
      return [k+1,
        tex`回邊從 $${a-1}$ 指向 $${k}$。編號 $${k}$ 到 $${a-1}$ 可以互相到達，合成一個分量。`,
        tex`前面的 $${k}$ 個點都無路返回，各成一個分量，總數 $${k}+1=${k+1}$。`]
    }
    case 'M07D':{
      const seen=[[0,1,2,3,4,5],[1,3,4,5],[2,3,4,5],[3,4,5],[4,5],[5]][a];
      return [seen.length,
        tex`從 $${a}$ 出發，含自身能走到的裝置為 $\{${seen.join(',')}\}$。`,
        tex`${a?'每個被走訪的裝置只算一次。':'從 1 和 2 都能到達 3，交會之後的裝置也只能算一次。'}集合大小是 $${seen.length}$。`]
    }
    case 'M08A':return [a*b,
      tex`同鏈內的兩個步驟都有先後，只看跨鏈的點對。從 A 選一步有 $${a}$ 種選擇。`,
      tex`選好 A 之後，每次都能從 B 選 $${b}$ 種，所以共有 $${a}\times ${b}=${a*b}$ 對。`];
    case 'M08B':{
      const order=['1','0','0 → 1','0 → 1 → 2 → 3'][a];
      return [[1,1,2,4][a],
        tex`逐點數進來的箭頭，初始入度依序為 $({${[0,1,2,3].map(i=>[0,0,2,1][i]+(i===a&&i!==3?1:0)).join(',')}})$。`,
        a===3?tex`只取入度為零的點。可依序移除 ${order}，四點都排得出來。`:tex`只取入度為零的點。可依序移除 ${order}，回邊 $3\to ${a}$ 使剩餘點都無法先做。`]
    }
    case 'M08C':return [max(a,b)+2,
      tex`兩段同時開始，要等較慢的一段，需 $\max(${a},${b})=${max(a,b)}$ 分鐘。`,
      tex`合併必須等兩段都完成，再加 2 分鐘，總計 $${max(a,b)}+2=${max(a,b)+2}$ 分鐘。`];
    case 'M08D':{
      const costs=seq(5,i=>max(0,a-i,b-4+i)+2),best=min(...costs),j=costs.indexOf(best);
      return [best,
        tex`給 A 的預算從 0 調到 4，含合併的工時依序為 ${show(costs)}，最少 $${best}$ 分。`,
        tex`選 A 用 $${j}$、B 用 $${4-j}$，剩餘工時不能為負。兩者取較長再加 2，得到 $\max(${max(0,a-j)},${max(0,b-4+j)})+2=${best}$。`]
    }
    case 'M09A':return [(a+1)*(b+1),
      tex`進度包含尚未開始的 0，A 有 $${a}+1=${a+1}$ 個座標，B 有 $${b}+1=${b+1}$ 個。`,
      tex`兩軸獨立，格點數為 $${a+1}\times ${b+1}=${(a+1)*(b+1)}$。到右上角的路徑則有 $\binom{${a+b}}{${a}}=${choose(a+b,a)}$ 條。`];
    case 'M09B':{
      const s=['AABB','ABAB','ABBA','BAAB','BABA','BBAA'][a],solo=s[0]===s[1];
      return [b+(solo?2:1),
        solo?tex`${s[0]} 先讀 $${b}$ 再寫 $${b+1}$，${s[2]} 讀到新值。`:tex`${s[0]}、${s[1]} 都讀到 $${b}$，各自把這個值暫存起來。`,
        solo?tex`最後 ${s[3]} 寫回 $${b+1}+1=${b+2}$，保留了兩次更新。`:tex`${s[2]} 與 ${s[3]} 都寫回 $${b}+1=${b+1}$，第二次寫入沒有再增加數值。`]
    }
    case 'M09C':return [a/10,
      tex`前兩步由同一人做完的兩種順序，各有 $\frac12(1-\frac{${a}}{10})=${nf((10-a)/20)}$ 的機率。`,
      tex`用 1 減掉這兩種不漏加的機率，得 $1-2\times ${nf((10-a)/20)}=${nf(a/10)}$。`];
    case 'M09D':return [turns(a)-fact(a),
      tex`每份工作都要先讀再寫，合法歷史有 $\frac{${2*a}!}{2^{${a}}}=${turns(a)}$ 條。`,
      tex`要讓終值等於 $${a}$，這些工作必須成對連續執行。扣除 $${a}!=${fact(a)}$ 條成功歷史，剩 $${turns(a)-fact(a)}$ 條。`];
    case 'MR03':{
      // There are at most four jobs. Tally by the saved values, including multiplicity.
      const counts=[0,0,0,0,0];
      function walk(left,open,x,w){
        if(!left&&!open.length){counts[x]+=w;return}
        if(left)walk(left-1,open.concat(x),x,w*left);
        open.forEach((v,i)=>walk(left,open.filter((_,j)=>i!==j),v+1,w))
      }
      walk(a,[],0,1);
      return [counts[b],
        tex`按最後寫入值 0 到 4 分組，歷史數依序為 ${show(counts)}。`,
        tex`各組合計 $\frac{${2*a}!}{2^{${a}}}=${sum(counts)}$ 條。從第 0 欄開始讀，終值 $${b}$ 對應 $${counts[b]}$ 條。`]
    }
  }
};
