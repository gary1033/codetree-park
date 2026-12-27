const travel={id:0,policy:'whole'};
function mountOcean(index){
 const root=document.getElementById('ct-math-island');
 const el=q=>root.querySelector(q);
 const choose=el('.ct-picker select'),grid=el('.ct-grid'),ocean=el('.ct-sea'),water=el('.ct-routes'),controls=el('#ct-control'),output=el('#ct-feedback'),policy=el('#ct-schedule-rule');
 const lessons=[
  {"goal":"找出程式規則的反例","need":"整除與餘數","question":"能被 2 整除，就能被 4 整除？","options":["試 4","試 6","試 8"],"initial":1,"path":[0]},
  {"goal":"計算合法的執行順序","need":"工作彼此可區分，都先讀再寫","question":"每份工作都有讀、寫兩步，能排幾種？","options":["1 份工作","2 份工作","3 份工作","4 份工作"],"initial":1,"path":[0,1]},
  {"goal":"分析並行程式為何漏加","need":"每人先讀，下一次寫回讀值加一","question":"從 0 開始，A、B 各加一能得到 2 嗎？","options":["AABB","ABAB","ABBA","BAAB","BABA","BBAA"],"initial":1,"path":[0,1,2]},
  {"goal":"替園區找最省時路線","need":"加法與非負邊權","question":"轉乘分兩段，需 3 分和 2 分。直達呢？","options":["直達 4 分","直達 5 分","直達 10 分"],"initial":2,"path":[0,2,3]},
  {"goal":"合併不同批量的成功率","need":"分子與分母","question":"首批 10 件成功 8 件，第二批成功率 40%","options":["第二批 10 件","第二批 40 件","第二批 90 件"],"initial":2,"path":[4]},
  {"goal":"分辨抽樣與條件機率","need":"分母代表哪些事件","question":"命中 8 筆，另有 2 筆誤報、8 筆漏掉","options":["精確率","召回率","F1 分數"],"initial":0,"path":[4,5]},
  {"goal":"看懂重抽樣與估計誤差","need":"有放回抽樣、平均值","question":"從 −2、4 等機率抽兩次，平均會是多少？","options":["−2 與 −2","−2 與 4","4 與 −2","4 與 4"],"initial":1,"path":[4,5,6]},
  {"goal":"比較新舊版本的效能","need":"以舊版耗時減新版耗時，正值表示更快","question":"前兩次各快 2 ms，第三次呢？","options":["快 2 ms","慢 4 ms","慢 7 ms"],"initial":2,"path":[4,5,6,7]},
  {"goal":"推算指數權重的差距","need":"整數指數代表重複相乘","question":"兩個分數用 2 的冪換成權重，相差幾倍？","options":["差 0","差 1","差 3","差 6"],"initial":2,"path":[4,8]},
  {"goal":"理解速度與累積量","need":"位置以公尺計，時間以秒計","question":"位置為時間的平方，2 秒時的速度是多少？","options":["隔 1 秒","隔 0.1 秒","隔 0.01 秒"],"initial":1,"path":[8,9]},
  {"goal":"追查浮點誤差","need":"二進位的位數有限","question":"在 16,777,216 上再加 1，結果會變嗎？","options":["單精度","雙精度"],"initial":0,"path":[8,9,10]},
  {"goal":"調整梯度下降的步長","need":"最小化到 0 的平方距離，起點是 8","question":"同一個起點，更新四次後離目標多遠？","options":["步長 0.25","步長 0.75","步長 1","步長 1.1"],"initial":1,"path":[8,9,10,11]},
  {"goal":"判斷光線與圓的交點","need":"圓心在 (4, 0)，半徑為 2","question":"水平光線由左向右，和圓有幾個交點？","options":["高度 0","高度 1","高度 2","高度 3"],"initial":1,"path":[12]},
  {"goal":"讓車廂繞自己的中心轉動","need":"局部點 (2, 1)，中心 (10, 3)，逆時針 90°","question":"先旋轉和先平移，門把會在同一點嗎？","options":["先旋轉再平移","先平移再旋轉"],"initial":0,"path":[12,13]},
  {"goal":"模擬移動中的小車","need":"初速 0、起點 0、固定加速度 2","question":"先移動再更新速度，1 秒後走多遠？","options":["1 步","2 步","4 步","10 步"],"initial":1,"path":[8,9,14]},
  {"goal":"讓游標逐步追上目標","need":"每步移動誤差的一定比例，保留小數","question":"從 0 追到 8，調高比例就一定更快？","options":["比例 0.5","比例 1","比例 1.5","比例 2"],"initial":2,"path":[8,9,14,15]}
 ];
 const state=travel;
 state.tests??=lessons.map(d=>d.initial);
 policy.onchange=()=>{state.policy=policy.value;compute()};
 lessons.forEach((d,i)=>{
  const b=document.createElement('button');
  b.type='button'; b.className='ct-stop'; b.dataset.num=i;
  b.setAttribute('aria-label',regions[i].name+'，'+d.goal);
  b.innerHTML=island(i)+'<span class="ct-label">'+regions[i].short+'</span>';
  b.onclick=()=>go(i); grid.append(b);
  if(i%4===0){let group=document.createElement('optgroup');group.label=regions[i].family;choose.append(group)}
  choose.lastChild.append(new Option(d.goal,i));
 });
 const stations=[...grid.children];
 choose.onchange=()=>go(Number(choose.value));
 function draw(){
  const rect=water.getBoundingClientRect(), w=rect.width,h=rect.height;
  if(!w||!h)return;
  const coords=stations.map(b=>{const c=b.getBoundingClientRect();return [c.x-rect.x+c.width/2,c.y-rect.y+c.height*.48]});
  function route(a,b,lit){
    let [x,y]=coords[a],[u,v]=coords[b],p;
    if(a%4===b%4){
      const side=(a%4===0?-1:1)*Math.min(w*.105,60);
      p=`M${x} ${y} C${x+side} ${y},${u+side} ${v},${u} ${v}`;
    }else if(b-a===2){
      const dip=Math.min(48,h*.122);
      p=`M${x} ${y} C${x+28} ${y+dip*1.6} ${u-28} ${v+dip*1.6} ${u} ${v}`;
    }else{
      const bend=((a+Math.floor(a/4))%2===0?1:-1)*Math.min(18,w*.024);
      p=`M${x} ${y} C${x+(u-x)*.42} ${y+bend},${x+(u-x)*.58} ${v+bend},${u} ${v}`;
    }
    return lit?`<path d="${p}" stroke="var(--route)" stroke-width="5.4"/><path d="${p}" class="ct-flow" stroke="var(--foam)" stroke-width="2.1" stroke-dasharray="4 10"/>`:`<path d="${p}" stroke="var(--road)" stroke-dasharray="3 6" stroke-width="2.5"/>`
  }
  const ids=lessons[state.id].path;
  let base='';
  for(let i=0;i<16;i++)if(i%4<3)base+=route(i,i+1,false);
  for(let i=1;i<ids.length;i++)base+=route(ids[i-1],ids[i],true);
  water.innerHTML=base
 }
 function go(i,persist=true){
  state.id=i;
  const l=lessons[i],path=l.path,zone=regions[i];
  choose.value=i;
  stations.forEach((b,j)=>{b.setAttribute('aria-pressed',String(j===i));b.classList.toggle('ct-linked',path.includes(j))});
  el('#ct-trip').innerHTML=path.map(n=>`<a href="#area/${regions[n].id}">${regions[n].short}</a>`).join('<i aria-hidden="true">→</i>');
  el('#ct-here').textContent=zone.name;
  el('#ct-discipline').textContent=zone.family;
  el('#ct-curr').textContent=zone.topics.join(' → ');
  el('#ct-needs').textContent=l.need;
  el('#ct-goal').textContent=zone.mission;
  el('#ct-links').innerHTML='<a class="button primary" href="#area/'+zone.id+'">進入大區 '+ic('arrow',17)+'</a><span>已完成 '+zone.ids.filter(done).length+' / '+zone.ids.length+'</span>';
  if(persist)history.replaceState(null,'','#map/'+zone.id);
  const pair=MATH.pairs[zone.id];
  el('#ct-pair').innerHTML=pair.map(k=>{
    const {title,example:[input,result]}=C[k];
    return `<div><a href="${courseLink(k,'task')}"><b>${label(k)} ${k}　${esc(title)} ↗</b></a>
      <label>輸入<code>${esc(input)}</code></label><label>預期輸出<code>${esc(result)}</code></label></div>`
  }).join('');
  el('#ct-refs').innerHTML=pair.map(k=>`<span>${label(k)} ${k}</span>`).join('');
  el('#ct-plan').href='#plan/area-'+zone.id;
  el('#ct-question').textContent=l.question;
  el('#ct-scheduler').hidden=i!==2;
  controls.replaceChildren();
  l.options.forEach((label,k)=>{
   const b=document.createElement('button');b.type='button';b.textContent=label;
   b.onclick=()=>{state.tests[i]=k;compute()};controls.append(b)
  });
  compute();draw();
}
 function compute(){
  const i=state.id,k=state.tests[i];
  [...controls.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(k===j)));
  const fmt=x=>String(+x.toFixed(4)).replace('-','−');
  const history=seq=>'<div class="ct-history">'+seq.map((e,j)=>`<span class="${String(e).startsWith('B')?'ct-b':''}">${e}</span>`).join(' → ')+'</div>';
  const show=(value,note,visual='',warn=false)=>{
   output.innerHTML=visual+`<div class="ct-out"><strong class="${warn?'ct-warn':''}">${value}</strong><span>${note}</span></div>`
  };
  function plot(a,goal){
   const high=Math.max(...a,goal,1),low=Math.min(...a,goal,0),y=v=>5+44*(high-v)/(high-low);
   const pts=a.map((v,n)=>[10+220*n/(a.length-1),y(v)]);
   return `<svg viewBox="0 0 240 54" aria-hidden="true"><path stroke="var(--quiet)" stroke-dasharray="3 4" d="M3 ${y(goal)} H237"/><polyline points="${pts.map(v=>v.join(',')).join(' ')}" fill="none" stroke="var(--route)" stroke-width="2.5"/>${pts.map(([x,h])=>`<circle cx="${x}" cy="${h}" r="3.6" fill="var(--current)"/>`).join('')}</svg>`
  }
  if(i===0){
   let n=4+2*k;
   show(n%4?'找到反例，命題不成立':'這個例子符合命題',n%4?'6 除以 4 餘 2。只要一個反例就足以推翻「所有」。':'再換一個偶數。只檢查一個例子還不足以證明「所有」。',history([n+' ÷ 2 餘 0',n+' ÷ 4 餘 '+n%4]),!!(n%4));
  }else if(i===1){
   let n=k+1,counts=[1];for(let j=2;j<=n;j++)counts.push(counts.at(-1)*j*(2*j-1));
   show(counts.at(-1).toLocaleString('en-US')+' 種順序',n===1?'只有先讀再寫一種。':`替最後一份工作在 ${n*2} 格中挑兩格，共 ${n*(2*n-1)} 種。其餘工作有 ${counts.at(-2)} 種排法。`,history(counts.map((x,j)=>(j+1)+' 份 · '+x)));
  }else if(i===2){
   const seq=lessons[i].options[k],mem={},steps=[];let shared=0;
   for(const owner of seq){
    if(Object.hasOwn(mem,owner)){shared=mem[owner]+1;steps.push(owner+' 寫 '+shared)}
    else {mem[owner]=shared;steps.push(owner+' 讀 '+shared)}
   }
   show('終值 '+shared+(shared===1?'　漏加一次':'　兩次都保留'),shared===1?'兩人都讀到 0，各自寫回 1。':'後一人讀到前一人寫回的 1。',history(steps),shared===1);
   policy.value=state.policy;
   const whole=state.policy==='whole';
   const chosen=whole?'1/6':seq[0]===seq[1]?'1/4':'1/8';
   const explanation=whole?'6 種順序中有 4 種漏加。':'第一步不管誰讀，下一步有一半機會換人讀。';
   el('#ct-risk').innerHTML=seq+' 的機率 '+chosen+'　<strong>模型漏加率 '+(whole?'2/3':'1/2')+'</strong><br> '+explanation+'實機機率需另測。';
  }else if(i===3){
   const direct=[4,5,10][k],fast=direct<5?'直達較快':direct===5?'兩條路同樣快':'轉乘較快';
   const line=(a,b,yes)=>`<path d="${a}" stroke="${yes?'var(--current)':'var(--quiet)'}" stroke-width="${yes?4:2}" stroke-linecap="round" fill="none" ${yes?'':'stroke-dasharray="3 4"'}/><text y="${b}" x="120" text-anchor="middle" font-size="12" fill="var(--ink)">${b===23?'3 ＋ 2':direct} 分</text>`;
   const graph=`<svg viewBox="0 0 240 62" aria-hidden="true">${line('M12 33 120 5 228 33',23,direct>=5)}${line('M12 33H228',51,direct<=5)}<g fill="var(--gold)" stroke="var(--inkart)" stroke-width="2"><circle cx="12" cy="33" r="4"/><circle cx="120" cy="5" r="4"/><circle cx="228" cy="33" r="4"/></g></svg>`;
   show(fast+' · '+Math.min(direct,5)+' 分','直達永遠少一段，但未必省時間。',graph);
  }else if(i===4){
   const n=[10,40,90][k],good=8+n*.4;
   show('合計成功率 '+fmt(good*100/(n+10))+'%',n===10?'兩批等大，這時可以直接平均。':'第二批件數較多，直接平均 80% 和 40% 會高估。',history(['8 / 10',n*.4+' / '+n,good+' / '+(10+n)]));
  }else if(i===5){
   const a=['80%','50%','61.54%'],why=['被選出的 10 筆有 8 筆相關。','全部 16 筆相關資料中找回了 8 筆。','精確率與召回率的調和平均，較低的一項影響更大。'];
   show(lessons[i].options[k]+' '+a[k],why[k],history(['命中 8','誤報 2','漏掉 8']));
  }else if(i===6){
   const t=[-2,1,1,4][k];
   show('這次平均 '+fmt(t)+'　機率 '+(t===1?'1/2':'1/4'),'四種有序抽法中，兩種會平均成 1。',history(['平均 −2 × 1','平均 1 × 2','平均 4 × 1']));
  }else if(i===7){
   const n=[2,-4,-7][k],d=[2,2,n];
   show('平均'+(k===0?'快 2 ms':k===1?'沒變':'慢 1 ms'),k===0?'三次都變快，仍需要更多樣本估計穩定性。':'三次贏兩次，未必平均更快。',history(d.map(x=>(x>0?'+':'')+fmt(x)+' ms')),k===2);
  }else if(i===8){
   const d=[0,1,3,6][k];
   show('權重相差 '+2**d+' 倍','兩分數一起減去相同常數，權重的比值仍相同。',history(['分數 0、'+d,'權重 1、'+2**d]));
  }else if(i===9){
   const h=[1,.1,.01][k];
   show('平均速度 '+fmt(4+h)+' 公尺／秒','縮短時間間隔，估計值會靠近 4 公尺／秒。',history(['2 秒 · 4 公尺',fmt(2+h)+' 秒 · '+fmt((2+h)**2)+' 公尺']));
  }else if(i===10){
   const n=2**24,x=k?n+1:Math.fround(n+1);
   show('實際增加 '+(x-n),k?'此處雙精度能區分兩個相鄰整數。':'此處單精度相鄰值相隔 2。加 1 在中點，捨入後仍是原值。',history([n.toLocaleString('en-US'),'加 1',x.toLocaleString('en-US')]),!k);
  }else if(i===11){
   const rate=[.25,.75,1,1.1][k],x=[8];for(let j=0;j<4;j++)x.push(x.at(-1)*(1-2*rate));
   show('距離 '+fmt(Math.abs(x.at(-1))),['同一側逐步靠近。','來回越過目標，距離仍縮小。','距離不變，反覆跳動。','越跳越遠。'][k],plot(x,0)+x.map(fmt).join(' → '),k>1);
  }else if(i===12){
   const xs=k>2?[]:k===2?[4]:[4-Math.sqrt(4-k*k),4+Math.sqrt(4-k*k)],screen=29-8*k;
   const diagram=`<svg viewBox="0 0 160 54" aria-hidden="true"><circle r="16" cx="80" cy="29" fill="var(--gum)" stroke="var(--current)" stroke-width="1.8"/><circle cx="80" cy="29" r="2" fill="var(--current)"/><path d="M48 ${screen} H121l-6 -4m6 4-6 4" fill="none" stroke="var(--sky)" stroke-width="1.8"/>${xs.map(x=>`<circle r="3" cx="${48+8*x}" cy="${screen}" fill="var(--pink)"/>`).join('')}</svg>`;
   show(xs.length+' 個交點',['穿過圓心，左右各有一個交點。','到圓心的距離小於半徑，會先進入再離開圓。','高度等於半徑，兩個根重合，恰好相切。','高度超過半徑，整條射線都在圓外。'][k],diagram)
  }else if(i===13){
   show(k?'世界點 (−4, 12)':'世界點 (9, 5)',k?'平移量也被繞世界原點旋轉，中心跟著移動。':'門把先在車廂內轉動，再放回車廂中心。',history(['(2, 1)',k?'(12, 4)':'(−1, 2)',k?'(−4, 12)':'(9, 5)']),!!k);
  }else if(i===14){
   const n=[1,2,4,10][k];let v=0,x=0,xs=[0];
   for(let t=0;t<n;t++){x+=v/n;v+=2/n;xs.push(x)}
   show('走了 '+fmt(x)+' 公尺','虛線為精確終點 1 公尺。縮短步長，這個例子的低估會變小。',plot(xs,1));
  }else{
   const g=[.5,1,1.5,2][k],x=[0];for(let j=0;j<4;j++)x.push(x.at(-1)+g*(8-x.at(-1)));
   show(['逐步接近','一步到位','越過後靠近','來回振盪'][k],'虛線為目標 8。',plot(x,8)+x.map(fmt).join(' → '),k===3)
  }
 }

  go(index,false);
  const observer=new ResizeObserver(draw);
  observer.observe(ocean);
  return ()=>observer.disconnect()
}
