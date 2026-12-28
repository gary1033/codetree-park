if(u.area==='08'){
  figure('M22A',([n],v)=>panel('同一批裝置只取其中 n 台進入新版組',tape(2*n,16,i=>i%2?teal:sky)+
    center(68,'新版 '+n+' 台　／　舊版 '+n+' 台')+tape(2*n,88,i=>i<n?teal:sky)+center(144,'共 '+v+' 個分派'),158,
    '每個位置代表同一台機器，藍格代表新版。這裡只畫兩種分派，實際選取要在所有等量分派中隨機選。'));
  figure('M22B',([b],v)=>{
    const body=times(b,i=>{
      const x=14+(i%6)*62,y=6+Math.floor(i/6)*70;
      return box(x,y,54,62,pale)+dot(x+14,y+21,9,i%2?teal:sky)+dot(x+40,y+21,9,i%2?sky:teal)+word(x+27,y+50,'組 '+(i+1))
    });
    return panel('每組選一台執行新版',body+center(70*Math.ceil(b/6)+30,'每組 2 選 1　·　共 '+v+' 種'),70*Math.ceil(b/6)+44,'每框包含兩台條件接近的機器。示範一種分派，每框都必須有藍色與綠色各一台。')
  });
  figure('M22C',([k],v)=>diagram('機器組成改變了彙總耗時',word(8,26,'舊版 26 ms',ink,'start')+tape(10,38,i=>i<2?sky:orange)+
    word(8,94,'新版 '+(30-2*k)+' ms',ink,'start')+tape(10,106,i=>i<k?sky:orange),140)+
    legend([['快機器',sky],['慢機器',orange]],'未調整差值 '+v+' 毫秒。若把兩版的快慢比例設為相同，差值就會回到零。'));
  figure('M22D',([n],v)=>{
    const all=choose(20,n),ok=choose(16,n);
    return panel('能抽到的輸入與無大型的抽法',tape(20,11,i=>i<16?sky:orange)+
      center(55,'16 個小型　／　4 個大型')+fraction(ok,all,80,'漏選大型　'+ok+' / '+all,sky),140,'橙色是大型輸入。若 n 大於 16，就不可能全部只選到小型。')
  });
  figure('M23A',([x],v)=>{
    const base=[10,20,30],newer=[8,18,x];
    return panel('從相同輸入的舊版量測連到新版量測',base.map((old,i)=>{
      const y=27+47*i,X=t=>52+t*5;
      return word(16,y+4,'ABC'[i])+line(52,y,302,y,pale)+line(X(old),y,X(newer[i]),y,dim,4)+dot(X(old),y,6,sky)+dot(X(newer[i]),y,5,teal)+
        word(378,y+4,(old-newer[i])+' ms',ink,'end')
    }).join(''),150,'每列用相同的輸入。藍點代表舊版，綠點代表新版。右方是同列相減的結果，平均省下 '+pretty(v)+' 毫秒。')
  });
  figure('M23B',([a],v)=>pinSample([2-a,2,2+a],2,12,'三筆的平均差恆為 2，兩側的距離決定樣本標準差 '+a+'，標準化後得到 '+pretty(v)+'。'));
  figure('M23C',([n],v)=>intervalView(4,9.8/Math.sqrt(n),11,'橘線是事前指定的實務門檻。'+(v>0?'整段都在門檻右方。':'下界尚未超過門檻，無法作出同樣結論。'),3));
  figure('M24A',([n],v)=>{
    const sd=4/Math.sqrt(n),cut=1.645*sd,x=t=>21+350*(t+12)/28,y=t=>157-125*Math.exp(-t*t/2);
    const pts=mu=>list(225,j=>[x(j/8-12),y((j/8-12-mu)/sd)]);
    const power=pts(4).filter(p=>p[0]>x(cut));
    const polygon=[[x(cut),157],[x(cut),y((cut-4)/sd)],...power,[x(16),157]].map(a=>a.join(',')).join(' ');
    return diagram('平均差在兩種真實效果下的抽樣分布','<polygon points="'+polygon+'" fill="#c8eacf"/>'+
      curve(pts(0),sky)+curve(pts(4),teal)+line(x(cut),14,x(cut),165,orange)+
      word(x(0),181,'0')+word(x(4),181,'4')+center(14,'臨界平均差 '+pretty(cut)+' ms'),194)+
      legend([['真差值為 0',sky],['真差值為 4',teal],['拒絕門檻',orange]],'為方便比較，兩峰在每一幅圖中等高。綠色分布在門檻右方的面積占比為 '+pretty(v)+'，就是檢定力。')
  });
  figure('M24B',([d],v)=>{
    const n=(4*(1.645+.842)/d)**2;
    const ns=sweep([d],0,12);
    return traces([['所需對數',teal,ns]],d-1,'黑框標示選定差值需要的配對數。',['差值 1','差值 12'])+
      rack([['目標差值',d,sky],['連續估計',pretty(n),teal],['向上取整',v,orange]],'較小改善更難辨識。把目標差值減半，取整前的樣本數會變成四倍。')
  });
  figure('M24C',([a,b],v)=>traces([['處理組',teal,[30,a]],['比較組',sky,[20,b]],['未改版推估',orange,[30,b+10],'5 3']],1,
    '虛線把比較組的趨勢搬到處理組起點。若平行趨勢等假設成立，右側虛線減綠點為 '+v+' 毫秒。',['改版前','改版後']));
  figure('M24D',([m],v)=>traces([['獨立誤報',teal,list(51,i=>1-.95**i)],['聯集上界',orange,list(51,i=>Math.min(1,.05*i))]],m,
    '未調整的獨立模型下，至少一項誤報的機率為 '+pretty(v)+'。橘線只給可能範圍的上界，至多為 1。',['0 次','50 次']));
  figure('MR08',([b,r],v)=>meter([['可用秒數',60*b,sky],['25 對所需',25*(12+6*r),teal]],'每對耗時 '+(12+6*r)+' 秒，目前能做 '+(25+v)+' 對。增加同一對的重複次數會壓縮可用輸入對數。'));
}
