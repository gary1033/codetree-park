// All training and inference use these tiny, explicit data sets. No remote inference.
const Engine=(()=>{
  const {numbers,require:must,show}=Sim;
  const sum=a=>a.reduce((s,v)=>s+v,0),avg=a=>sum(a)/a.length;
  const softmax=a=>{
    const largest=Math.max(...a),exps=a.map(x=>Math.exp(x-largest)),total=sum(exps);
    return exps.map(x=>x/total);
  };
  const scatter=(label,bounds,points,lines=[])=>({kind:'scatter',label,bounds,points,lines});
  function split({data,size,rule,source},step) {
    const a=numbers(data,{min:0,max:60,limit:12,least:4});
    must(size+2<=a.length,'訓練後至少要保留一筆驗證和最後一筆測試。');
    const train=a.slice(0,size),val=a.slice(size,-1),leak=source==='混入驗證（錯誤示範）';
    const fit=leak?[...train,...val]:train;
    const ordered=[...fit].sort((a,b)=>a-b);
    const mid=Math.floor(fit.length/2);
    const prediction=rule==='平均值'?avg(fit):rule==='末筆'?fit.at(-1):(ordered[mid]+ordered[fit.length-1-mid])/2;
    const loss=v=>Math.abs(v-prediction);
    step('依時間切分','用過去的資料預測後來的結果。最後一筆只保留，不參與調整。',
      [['訓練',train],['驗證',val],['保留測試',['封存']]]);
    step('建立固定預測',`以 ${fit.length} 筆的${rule}預測，得到 ${show(prediction)}。`+
      (leak?'混入了驗證標籤，評估已失去獨立性。':'沒有讀取驗證標籤來決定預測。'),[['用於估計',fit],['預測',[prediction]]]);
    const points=[...train,...val].map((v,i)=>[i+1,v,i<size?0:1,i<size?'circle':'square']);
    const plot=scatter('橫軸為順序，縱軸為實際值。圓點訓練、方點驗證，橫線是固定預測。',[0,a.length,0,Math.max(4,...fit,...val)+2],points,[[0,prediction,a.length,prediction,2]]);
    val.forEach((v,i)=>step('驗證第 '+(i+1)+' 筆',`實際值 ${v}，預測 ${show(prediction)}，絕對誤差 ${show(loss(v))}。`,
      [['驗證值',val,i],['絕對誤差',val.slice(0,i+1).map(loss),i]],plot));
    return {'訓練筆數':train.length,'驗證筆數':val.length,'保留測試':1,'固定預測':prediction,
      '訓練 MAE':avg(train.map(loss)),'驗證 MAE':avg(val.map(loss)),'資料洩漏':leak?'有':'無'};
  }
  function regression({xs,ys,slope,bias},step) {
    const parse=s=>numbers(s,{min:0,max:20,least:2,limit:8}),x=parse(xs),y=parse(ys);
    must(x.length===y.length,'每個 x 必須配一個 y。');
    const pred=x.map(t=>slope*t+bias),res=y.map((v,i)=>v-pred[i]);
    const lo=Math.min(0,...pred)-1,hi=Math.max(...y,...pred,1)+1,right=Math.max(...x,1)+1;
    for(const [i,t] of x.entries()) {
      const lines=[[0,bias,right,slope*right+bias,2],[t,y[i],t,pred[i],1,'4 3']];
      const plot=scatter('橫軸 x、縱軸 y。圓點是觀察值，方形是這筆預測，虛線為兩者差距。',[0,right,lo,hi],
        [...x.map((v,j)=>[v,y[j],i===j?1:0]),[t,pred[i],2,'square']],lines);
      step('代入 x = '+t,`預測 ${slope} × ${t} + (${bias}) = ${show(pred[i])}。殘差 ${y[i]} − (${show(pred[i])}) = ${show(res[i])}。`,
        [['實際',y,i],['預測',pred,i],['殘差',res,i]],plot);
    }
    return {'首筆預測':pred[0],'末筆預測':pred.at(-1),'殘差和':sum(res),'MAE':avg(res.map(Math.abs)),
      'MSE':avg(res.map(v=>v*v)),'最大絕對誤差':Math.max(...res.map(Math.abs))};
  }
  function descent({rate,initial,rounds,truth},step) {
    // MSE on x = 1, 2, 3 and labels y = truth * x. No intercept.
    const x=[1,2,3],y=x.map(v=>truth*v),weights=[],loss=[];
    let w=initial,up=0,flips=0;
    for(let i=0;i<=rounds;i++) {
      const error=x.map((v,j)=>w*v-y[j]);
      const mse=avg(error.map(v=>v*v)),gradient=2*avg(error.map((v,j)=>v*x[j]));
      if(i>0&&mse>loss.at(-1)+1e-12)up++;
      if(i>0&&(weights.at(-1)-truth)*(w-truth)<0)flips++;
      weights.push(w);loss.push(mse);
      const next=w-rate*gradient;
      const plot=scatter('橫軸 x、縱軸 y。綠點是訓練資料，直線為當前模型。',[0,4,Math.min(-1,3*w-1,3*truth-1),Math.max(3*w,3*truth,1)+1],
        x.map((v,j)=>[v,y[j],0]),[[0,0,4,w*4,2]]);
      step(i?'更新 '+i+' 次後':'起始模型',`w = ${show(w)}，MSE = ${show(mse)}，梯度 = ${show(gradient)}。`+
        (i<rounds?`下個 w = ${show(w)} − ${rate} × (${show(gradient)}) = ${show(next)}。`:'到達設定的更新次數。'),
        [['權重',weights,i],['MSE',loss,i]],plot);
      if(i<rounds)w=next;
    }
    return {'初始 MSE':loss[0],'最終 MSE':loss.at(-1),'最後權重':w,'損失上升次數':up,'跨越目標次數':flips,'更新次數':rounds};
  }
  function neighbor({x,y,scale,k},step) {
    const data=[[1,15,'甲'],[2,25,'甲'],[3,45,'甲'],[7,50,'乙'],[8,65,'乙'],[9,80,'乙']];
    const factor=scale==='第二軸除以十'?10:1;
    const order=data.map(([a,b,label],i)=>({id:i+1,label,d:Math.sqrt(((x-a)*factor)**2+(y-b)**2)/factor}))
      .sort((a,b)=>a.d-b.d||a.id-b.id);
    let votes=0;
    for(let i=0;i<k;i++){
      const near=order[i];
      votes+=+(near.label==='甲');
      const chosen=order.slice(0,i+1).map(v=>v.id);
      const marks=data.map(([a,b,l])=>[a,b/factor,l==='甲'?0:1,l==='甲'?'circle':'square']);
      const plot=scatter('甲為圓、乙為方，叉號為查詢點。座標軸獨立縮放，距離以表中數值為準。',[0,10,0,100/factor],
        [...marks,[x,y/factor,2,'cross']],chosen.map(id=>[x,y/factor,data[id-1][0],data[id-1][1]/factor,4,'4 3']));
      step('鄰居 '+(i+1)+' · 第 '+near.id+' 筆',`這筆是${near.label}，歐氏距離 ${show(near.d)}。前 ${i+1} 票中有 ${votes} 票甲。`,
        [['近→遠',order.map(v=>v.id+v.label),i],['距離',order.map(v=>v.d),i]],plot);
    }
    return {'並列最近':order.filter(v=>Math.abs(v.d-order[0].d)<1e-10).length,'最近編號':order[0].id,'最近距離':order[0].d,'甲票':votes,'乙票':k-votes,'預測':votes>k/2?'甲':'乙','鄰居數':k};
  }
  function classify({scores,labels,threshold,cost},step) {
    const a=numbers(scores,{max:100,limit:15}),y=numbers(labels,{max:1,limit:15});
    must(a.length===y.length,'每筆分數須對應一個 0 或 1 的真實標籤。');
    const types=[],guesses=[];
    let tp=0,fp=0,fn=0,tn=0;
    for(const [i,p] of a.entries()) {
      const yes=p>=threshold;
      guesses.push(+yes);
      const tag=yes?y[i]?'TP':'FP':y[i]?'FN':'TN';
      if(yes)y[i]?tp++:fp++;else y[i]?fn++:tn++;
      types.push(tag);
      step(`第 ${i+1} 筆 · ${tag}`,`分數 ${p} ${yes?'≥':'<'} ${threshold}，預測 ${+yes}。實際 ${y[i]}，屬於${({TP:'正確命中',TN:'正確排除',FP:'誤報',FN:'漏報'})[tag]}。`,
        [['分數',a,i],['真實',y,i],['預測',guesses,i],['判斷',types,i],['預測為正',['TP '+tp,'FP '+fp]],['預測為負',['FN '+fn,'TN '+tn]]]);
    }
    const pct=(v,n)=>n?v/n*100:'未定義';
    return {TP:tp,FP:fp,FN:fn,TN:tn,'準確率 %':pct(tp+tn,a.length),'精確率 %':pct(tp,tp+fp),'召回率 %':pct(tp,tp+fn),
      'F1 %':pct(2*tp,2*tp+fp+fn),'代價':fp+cost*fn,'門檻':threshold};
  }
  function cluster({values,a,b,rounds},step) {
    const data=numbers(values,{max:30,least:3,limit:12});
    must(a!==b,'請從兩個不同的初始中心開始。');
    let centers=[a,b],min=Infinity,assign=[],finished=false,used=0;
    for(let i=0;i<rounds&&!finished;i++) {
      used++;
      const last=centers;
      assign=data.map(x=>+(Math.abs(x-last[1])+1e-12<Math.abs(x-last[0])));
      const members=[0,1].map(k=>data.filter((_,j)=>assign[j]===k));
      centers=members.map((g,k)=>g.length?avg(g):last[k]);
      min=sum(data.map((x,j)=>(x-centers[assign[j]])**2));
      finished=centers.every((x,j)=>x===last[j]);
      const plot=scatter('橫軸為位置，兩列分別代表甲與乙。叉號是更新後的中心。',[0,30,0,4],
        [...data.map((x,j)=>[x,assign[j]?1:3,assign[j],assign[j]?'square':'circle']),[centers[0],3,2,'cross'],[centers[1],1,2,'cross']]);
      step(`第 ${i+1} 輪 · 分派與平均`,`先按中心 ${last.map(show).join('、')} 指派，再取各群平均。${members.some(g=>!g.length)?'空群保留原中心。':''}${finished?'中心不變，停止。':'使用更新後的中心計算誤差。'}`,
        [['甲群',members[0]],['乙群',members[1]],['新中心',centers],['群內平方和',[min]]],plot);
    }
    return {'甲中心':centers[0],'乙中心':centers[1],'甲筆數':assign.filter(x=>!x).length,'乙筆數':sum(assign),
      '群內平方和':min,'完成輪數':used,'已確認收斂':finished?'是':'否'};
  }
  function neuron({x,y,u,v,bias,activation},step) {
    const z=x*u+y*v+bias;
    step('先做加權和',`${x} × ${u} ＋ ${y} × ${v} ＋ (${bias}) ＝ ${show(z)}。`,
      [['輸入',[x,y]],['權重',[u,v]],['各項貢獻',[x*u,y*v,bias]]]);
    const out=activation==='ReLU'?Math.max(0,z):activation==='Sigmoid'?1/(1+Math.exp(-z)):z;
    step('套用 '+activation,({ReLU:'負值變成零，正值原樣通過。',Sigmoid:'將 z 代入 1 / (1 + exp(−z))。',線性:'直接回傳加權和。'})[activation],
      [['加權和',[z]],['輸出',[out],0]]);
    return {'加權和':z,'輸出':out};
  }
  function network({activation,u,v,bias},step) {
    const f=x=>activation==='ReLU'?Math.max(0,x):x;
    const tests=[[0,0],[0,1],[1,0],[1,1]],out=[],truth=[0,1,1,0];
    let right=0;
    for(const [i,[x,y]] of tests.entries()){
      const h1=f(x+y),h2=f(x+y-1),score=h1*u+h2*v+bias,label=+(score>=.5);
      out.push(label);right+=+(label===truth[i]);
      step(`輸入 ${x}、${y} · ${label===truth[i]?'相符':'不符'}`,
        `h₁ = ${h1}，h₂ = ${h2}。輸出分數 ${u} × ${h1} + (${v}) × ${h2} + (${bias}) = ${score}。`,
        [['輸入順序',['00','01','10','11'],i],['XOR 目標',truth,i],['預測',out,i]],
        {kind:'network',height:162,label:'輸入 → 兩個隱藏節點 → 分數 → 判斷。節點內為本步數值。',
          nodes:[[35,37,x],[35,125,y],[190,37,h1,1],[190,125,h2,1],[340,81,score,2],[445,81,label]],
          edges:[[0,2],[0,3],[1,2],[1,3],[2,4,u],[3,4,v],[4,5]]});
    }
    return {'答對組數':right,'預測序列':out.join(''),'末組標籤':out.at(-1)};
  }
  function bigram({text,start,steps},step) {
    const tokens=Sim.word(text,'海風車站星光夜遊',30);
    must(tokens.length>=2,'需要至少兩個字才能數出相鄰字對。');
    const pairs=new Map();
    for(let i=0;i+1<tokens.length;i++){
      const k=tokens[i],to=tokens[i+1];
      if(!pairs.has(k))pairs.set(k,new Map());
      const row=pairs.get(k);
      row.set(to,(row.get(to)||0)+1);
    }
    const generated=[start];
    let first=0,best='無';
    for(let i=0;i<steps;i++) {
      const k=generated.at(-1),options=Array.from(pairs.get(k)||[]).sort((a,b)=>b[1]-a[1]);
      if(!options.length){step('沒有下一字','語料中沒有以「'+k+'」開頭的字對，停止生成。',[['產生結果',generated]]);break;}
      const total=sum(options.map(v=>v[1])),chance=100*options[0][1]/total;
      if(!i){first=chance;best=options[0][0];}
      generated.push(options[0][0]);
      step('接在「'+k+'」後面',`共有 ${total} 個候選出現次數。最常見的是「${options[0][0]}」，占 ${show(chance)}%。`,
        [['相鄰字頻',options.map(([v,n])=>v+' × '+n),0],['產生結果',generated,generated.length-1]]);
    }
    return {'第一個後繼':best,'首選占比 %':first,'續寫字數':generated.length-1,'含開頭結果':generated.join('')};
  }
  function attention({position,mask,temperature,query},step) {
    const keys=[[1,0],[0,1],[1,1],[2,0]],values=[2,4,6,10];
    const q=numbers(query,{least:2,limit:2,min:-4,max:4});
    const active=mask==='只看當下及之前'?position:4;
    const logits=keys.slice(0,active).map(([x,y])=>(x*q[0]+y*q[1])/Math.sqrt(2)/temperature);
    const weights=softmax(logits);
    while(weights.length<4)weights.push(0);
    step('哪些位置可以參與？','先移除不可看的位置。每個可見鍵和查詢做內積，再除以 √2 和溫度 T。',
      [['位置',[1,2,3,4],position-1],['鍵',keys.map(p=>p.join(','))],['分數',keys.map((_,i)=>logits[i]??'遮住')]]);
    step('用 softmax 正規化','對可見分數取指數再除以總和。實作先減去最大值以維持數值穩定，遮住的位置權重為零。',
      [['權重',weights],['值',values]]);
    const result=sum(weights.map((w,i)=>w*values[i]));
    step('加權讀取',`把每個權重乘上對應的值，將四個貢獻加起來得到 ${show(result)}。`,
      [['各位置貢獻',weights.map((w,i)=>w*values[i])],['輸出',[result],0]]);
    return {'輸出':result,'未來權重 %':sum(weights.slice(position))*100,'最大權重 %':Math.max(...weights)*100,
      '可見位置':active,'首位權重 %':weights[0]*100};
  }
  return {split,regression,descent,neighbor,classify,cluster,neuron,network,bigram,attention};
})();
