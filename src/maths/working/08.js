areas['08']=(id,a,b)=>{
  switch(id){
    case 'M22A':return [choose(2*a,a),
      tex`從 $${2*a}$ 台機器中挑 $${a}$ 台測新版，剩下的自動分到舊版。`,
      tex`兩組各有版本名稱，對調會改變實驗安排。只要算 $\binom{${2*a}}{${a}}=${choose(2*a,a)}$，不再除以 2。`];
    case 'M22B':return [2**a,
      tex`每個區集內有兩個處理對象，交換後得到不同分派，所以有 $2$ 種安排。`,
      tex`共 $${a}$ 個區集，各自選擇，分派數為 $2^{${a}}=${2**a}$。`];
    case 'M22C':{
      const newTime=(10*a+30*(10-a))/10;
      return [26-newTime,
        tex`舊版的快機器占兩成，加權平均為 $10\times0.2+30\times0.8=26$ 毫秒。`,
        tex`新版為 $10\times\frac{${a}}{10}+30\times\frac{${10-a}}{10}=${newTime}$ 毫秒。用 26 減去它，這個差異全來自機器組成。`]
    }
    case 'M22D':return [choose(16,a)/choose(20,a),
      tex`從所有輸入中抽 $${a}$ 種，有 $\binom{20}{${a}}=${choose(20,a)}$ 種組合。`,
      tex`全部是小型的只有 $\binom{16}{${a}}=${choose(16,a)}$ 種。把符合的組合數除以總數，機率為 $\frac{${choose(16,a)}}{${choose(20,a)}}$。`];
    case 'M23A':return [avg([2,2,30-a]),
      tex`配對相減得到 $2$、$2$、$30-${a}=${30-a}$ 毫秒。`,
      tex`負差也要保留，總和是 $4+${sg(30-a)}=${34-a}$ 毫秒。三對的平均差為 $\frac{${34-a}}3$ 毫秒。`];
    case 'M23B':return [2/a,
      tex`平均改善為 2，偏差為 $-${a}$、0、$${a}$。平方和為 $2\times ${a}^2=${2*a*a}$。`,
      tex`除以自由度再開平方，樣本標準差為 $\sqrt{\frac{${2*a*a}}{3-1}}=${a}$。效果量為 $\frac2{${a}}$，不再帶毫秒單位。`];
    case 'M23C':{
      const low=4-1.96*5/sqrt(a);
      return [low-3,
        tex`半寬 $1.96\times \frac5{\sqrt{${a}}}\approx ${nf(4-low)}$。用 4 減掉半寬，下界約為 $${nf(low)}$ 毫秒。`,
        tex`下界再減去事前門檻 3 毫秒，差約 $${nf(low-3)}$，${low>3?'已整段高於門檻':'仍不能說整段高於門檻'}。`]
    }
    case 'M23D':return [(a*(3+b)+(10-a)*(3-b))/10-3,
      tex`舊版先跑的 $${a}$ 組各量到 $3+${b}=${3+b}$ 毫秒。新版先跑的 $${10-a}$ 組各量到 $3-${b}=${3-b}$ 毫秒。`,
      tex`十組平均為 $${nf(3+b*(2*a-10)/10)}$ 毫秒，扣掉真正的改善量 3，偏差是 $${nf(b*(2*a-10)/10)}$ 毫秒。`];
    case 'M24A':return [phi(sqrt(a)-1.645),
      tex`真改善相當於 $4\div\frac4{\sqrt{${a}}}=\sqrt{${a}}$ 個標準誤。`,
      tex`把臨界值換到這個分布，利用對稱性，右尾機率是 $\Phi(\sqrt{${a}}-1.645)\approx\Phi(${nf(sqrt(a)-1.645)})$。`];
    case 'M24B':{
      const raw=(4*2.487/a)**2;
      return [ceil(raw),
        tex`兩個分位數相加是 $2.487$，標準差與改善量的比為 $\frac4{${a}}$。`,
        tex`樣本數下界為 $(2.487\times \frac4{${a}})^2\approx ${nf(raw)}$。向上取整為 $${ceil(raw)}$，才達到規劃需求。`]
    }
    case 'M24C':return [(30-a)-(20-b),
      tex`處理組省下 $30-${a}=${30-a}$，比較組省下 $20-${b}=${20-b}$。`,
      tex`扣掉比較組的變動，得到 $${sg(30-a)}-${sg(20-b)}=${10-a+b}$。若要解釋為因果效果，還要檢查平行趨勢。`];
    case 'M24D':return [1-.95**a,
      tex`獨立時，全部沒有誤報的機率為 $0.95^{${a}}\approx ${nf(.95**a)}$。`,
      tex`取補集得到至少一次的機率。若不能假定獨立，可用聯集上界 $\min(1,0.05\times ${a})=${nf(min(1,.05*a))}$ 保守檢查。`];
    case 'MR08':{
      const cost=6*b+12,count=floor(60*a/cost);
      return [count-25,
        tex`每對要 $2\times ${b}\times 3+12=${cost}$ 秒。預算 $${60*a}$ 秒，最多完成 $\lfloor \frac{${60*a}}{${cost}}\rfloor=${count}$ 對。`,
        tex`可完成的對數減去需求，$${count}-25=${count-25}$。${count<25?'目前還差 '+(25-count)+' 對。':'達到規劃數，仍需檢查變異假設。'}`]
    }
  }
};
