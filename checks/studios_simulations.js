// Compare course results with independent reference calculations on small, bounded inputs.
// Run via checks/studios_check.py, which supplies the same serialized lessons as the build.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const courses = JSON.parse(fs.readFileSync(0, 'utf8'));
const source = name => fs.readFileSync(path.join(__dirname, '../src/studios', name), 'utf8');
const experiments = new Map();
const lessons = new Map();
const sum = values => values.reduce((s, n) => s+n, 0);
const series = n => Array.from({length:n}, (_, i) => i);
let cases=0;
function near(actual, expected, label='') {
  assert(Math.abs(actual-expected) <= 1e-10*Math.max(1, Math.abs(expected)),
    `${label}: expected ${expected} but got ${actual}`);
}
function expect(metrics, expected) {
  for (const [key, value] of Object.entries(expected)) {
    if (typeof value==='number') near(metrics[key], value, key);
    else assert.equal(metrics[key], value, key);
  }
}
for (const [track, units] of Object.entries(courses)) {
  const sim = vm.runInNewContext([source('simulation.js'), source(track+'/lab.js'), 'Sim'].join('\n'),
                                {structuredClone}, {filename:track+'/simulator.js'});
  for (const [id, u] of Object.entries(units)) {
    const browserInputs = values => Object.fromEntries(Object.entries(values).map(([k,v]) => [k,String(v)]));
    const before = JSON.stringify(u);
    const start = sim.run(u, browserInputs(u.starter));
    assert(!start.ok && start.tests.some(t=>!t.ok), id+' starter should need work');
    const result = sim.run(u, browserInputs(u.answer));
    assert(result.ok && result.tests.every(t=>t.ok), id+' reference '+JSON.stringify(result.tests));
    assert.equal(JSON.stringify(result), JSON.stringify(sim.run(u,u.answer)), id+' repeatability');
    for (const frame of result.frames) {
      assert(frame.title && frame.note && frame.rows.length, id);
      for (const [label,cells,indices] of frame.rows) {
        assert(label && Array.isArray(cells) && Array.isArray(indices), id);
        assert(cells.every(v=>typeof v==='string'||Number.isFinite(v)), id);
      }
      const d=frame.diagram;
      if (d?.kind==='network') for (const [a,b] of d.edges) assert(d.nodes[a]&&d.nodes[b], id);
    }
    const changed={...u.answer};
    for (const k of Object.keys(u.fields)) if (!u.knobs.includes(k)) changed[k]='ignored';
    assert.equal(JSON.stringify(sim.run(u,changed)), JSON.stringify(result), id+' fixed inputs');
    const free=sim.run(u,u.answer,true);
    assert(!free.ok && free.tests.length===0, id+' sandbox cannot earn credit');
    assert.equal(JSON.stringify(free.metrics),JSON.stringify(result.metrics),id);
    for (const [key,f] of Object.entries(u.fields)) {
      if (f.kind==='guess') {
        assert(!sim.run(u,{...u.answer,[key]:''}).ok, id+' blank prediction');
        continue;
      }
      for (const bad of [null,'',f.kind==='number'?f.max+1:f.kind==='choice'?'invalid':'x'.repeat(201)])
        assert.throws(()=>sim.run(u,{...u.answer,[key]:bad},true),/請檢查/,id+' '+key);
      if (f.kind==='number')
        assert.throws(()=>sim.run(u,{...u.answer,[key]:f.min+f.step/2},true),/範圍/,id);
    }
    assert.equal(JSON.stringify(u),before,id+' mutating course data');
    lessons.set(id,(args,free=false)=>sim.run(u,{...u.starter,...args},free));
    if (!experiments.has(u.engine)) experiments.set(u.engine,args=>lessons.get(id)(args,true));
  }
}
assert.equal(lessons.size,160);
assert.equal(experiments.size,39);
function trial(engine,args) {
  cases++;
  return experiments.get(engine)(args);
}
const metrics=(engine,args)=>trial(engine,args).metrics;
console.log('OK 160 starters, references, locked inputs, free mode, malformed data and snapshots across 39 models.');

// OS. For non-preemptive and round-robin scheduling, compute whole intervals rather
// than re-implementing the individual clock ticks used by the teaching engine.
function cpuTrace(work,at,method,slice) {
  const remaining=[...work], ids=[0,1,2], timeline=[], queuedAt=[...at];
  const stamp=ids.map(i=>i), readyOrder=(i,j)=>queuedAt[i]-queuedAt[j]||stamp[i]-stamp[j];
  while (sum(remaining)) {
    const jobs=ids.filter(i=>remaining[i] && at[i]<=timeline.length);
    if (!jobs.length) {timeline.push('閒');continue;}
    if (method.startsWith('S')) jobs.sort((i,j)=>remaining[i]-remaining[j]||at[i]-at[j]||i-j);
    else jobs.sort(readyOrder);
    const i=jobs[0], duration=method.startsWith('SRTF')?1:method.startsWith('RR')?Math.min(slice,remaining[i]):remaining[i];
    timeline.push(...Array(duration).fill('ABC'[i]));
    remaining[i]-=duration;
    queuedAt[i]=timeline.length;
    stamp[i]=3+timeline.length;
  }
  return timeline;
}
for (const io of series(9)) for (const b of [1,4,8]) for (const policy of ['原地等待','切換給 B']) {
  const result=metrics('overlap',{pre:2,io,post:3,b,policy});
  const idle=policy==='原地等待'?io:Math.max(0,io-b);
  expect(result,{'總時間':5+b+idle,'閒置格數':idle,'忙碌比例 %':(5+b)*100/(5+b+idle)});
}
for (const method of ['FCFS 先到先做','SJF 最短工作','SRTF 最短剩餘','RR 輪轉']) {
  for (const at of [[0,0,0],[0,2,5],[3,3,0],[4,1,10],[2,8,1]]) {
    for (const work of [[5,4,1],[1,1,1],[2,7,3],[9,4,2]]) for (const slice of [1,2,5]) {
      const line=cpuTrace(work,at,method,slice);
      const run=trial('schedule',{jobs:work.join(' '),arrival:at.join(' '),method,slice});
      assert.equal(run.frames.at(-2).rows[0][1].join(''),line.join(''));
      const response=at.map((t,i)=>line.indexOf('ABC'[i])-t);
      const turn=at.map((t,i)=>line.lastIndexOf('ABC'[i])+1-t);
      expect(run.metrics,{'總等待':sum(turn)-sum(work),'平均周轉':sum(turn)/3,'B 初次回應':response[1],
        '最長回應':Math.max(...response),'結束時刻':line.length,
        '工作切換':line.filter((k,i)=>i&&k!=='閒'&&line[i-1]!=='閒'&&line[i-1]!==k).length});
    }
  }
}
for (const size of [4,8,16]) for (const slots of [0,1,2,4]) for (const v of series(8*size)) {
  const page=Math.floor(v/size), frame=[3,6,null,1,4,0,7,2][page];
  const r=metrics('address',{size:String(size),addresses:`${v} 0 ${v}`,slots});
  const hits=!slots||frame===null?0:!page?2:+(slots>1);
  expect(r,{'末實體位址':frame===null?'未映射':frame*size+v%size,'未映射次數':frame===null?2:0,'TLB 命中':hits,'查頁表':3-hits});
}
const anomaly='1 2 3 4 1 2 5 1 2 3 4 5';
for(const [rule,counts] of [['FIFO',[9,10]],['LRU',[10,8]],['OPT',[7,6]]]) {
  for(const [i,n] of counts.entries()) expect(metrics('replace',{rule,capacity:i+3,refs:anomaly}),{'缺頁':n,'命中':12-n});
}
let races=0;
for (const i of series(64)) {
  const order=i.toString(2).padStart(6,'0').replaceAll('0','A').replaceAll('1','B');
  if (order.replaceAll('B','').length!==3) continue;
  races++;
  for (const guard of ['沒有鎖','整段互斥']) {
    const lost=guard==='沒有鎖' && !['AAABBB','BBBAAA'].includes(order);
    expect(metrics('race',{order,guard,start:5}),{'共享終值':lost?6:7,'本次遺失':+lost,'20 種中遺失':guard==='沒有鎖'?18:0});
  }
}
assert.equal(races,20);
for(const size of [1,4,6]) for(const events of ['CCC','PPPCPC','PPPPPPPPPCC','PCCPCPPC']) {
  const r=metrics('buffer',{size,events});
  assert(r['最大占用']<=size);
  assert.equal(r['滿而失敗']+r['剩餘']+r['已取走'],events.split('P').length-1);
  assert.equal(r['空而失敗']+r['已取走'],events.split('C').length-1);
}
for(const a of ['XY','YX']) for(const b of ['XY','YX']) for (const lead of series(4)) {
  const dead=a!==b&&lead<2;
  expect(metrics('locks',{a,b,lead}),{'發生死結':dead?'是':'否','完成工作':dead?0:2});
}
expect(metrics('file',{ops:'ADAB'}),{'讀出':'PAR','獨立紀錄':1});
expect(metrics('file',{ops:'AOAB'}),{'讀出':'PAP','獨立紀錄':2});
expect(metrics('file',{ops:'LUDVABXY'}),{'無名時讀出':'PA','可回收':'是','無效操作':0});
for (const mode of ['資料先寫','索引先寫','完整日誌']) for (const cut of series(7)) {
  const logged=mode==='完整日誌';
  expect(metrics('journal',{mode,cut}),{'復原結果':logged?(cut>=3?'新版':'舊版'):cut===0?'舊版':cut===1?'混版':'新版',
    '重播':+(logged&&cut>=3&&cut<6),'各斷點皆一致':logged?'是':'否'});
}
console.log('OK OS clock timelines, TLB, replacement anomaly, 20 interleavings, queues, locks, files and every journal cut.');

// Networks. Compare the event simulation with the closed form for a uniform pipeline.
for (const hops of [1,2,4]) for (const parts of [1,2,3,4,6,8]) for (const mbps of [1,7,100]) {
  const bytes=12000,km=140,header=25,tx=(bytes/parts+header)*8/(mbps*1000);
  expect(metrics('wire',{hops,parts,bytes,km,header,mbps}),
    {'全到 ms':(hops+parts-1)*tx+hops*km/200,'有效率 %':100*bytes/(bytes+parts*header)});
}
assert.throws(()=>trial('wire',{bytes:100,parts:3}),/平均分/);
for (const capacity of [1,3,10]) for (const rate of [1,2,5]) {
  for (const a of [[0],[3,0,1],[9,9,9,9],[1,0,5,2,9,0,0]]) {
    const r=trial('queue',{capacity,rate,arrivals:a.join(' ')});
    const left=r.frames.at(-1).rows[2][1];
    assert(r.metrics['尖峰占用']<=capacity && left.at(-1)===0);
    assert.equal(r.metrics['已送出']+r.metrics['捨棄'],sum(a));
    assert.equal(r.metrics['總等候'],sum(left)); // waiting packets contribute one unit each time slot
  }
}
expect(metrics('bridge',{pairs:'AB BA CD DC'}),{'泛送':2,'單埠轉送':1,'同埠過濾':1,'已學來源':4,'輸出份數':5});
assert.throws(()=>trial('bridge',{pairs:'BB'}),/不同/);
for(const detail of ['不加入','加入 /28']) for(const host of series(256)) {
  const [port,bits,n]=detail==='加入 /28' && host>>4===13?['西',28,4]:
    host>>6===3?['南',26,1]:host>>7===1?['東',25,3]:['北',24,2];
  for (const ttl of [n,n+1]) expect(metrics('forward',{detail,host,ttl}),
    {'最長前綴':bits,'出口':port,'送達':ttl>n?'是':'否','剩餘 TTL':ttl-n});
}
function* permutations(values) {
  if (!values.length) yield [];
  else for (const v of values) for (const tail of permutations(values.filter(x=>x!==v))) yield [v,...tail];
}
for(const ids of permutations([1,2,3,4])) for(const seq of [ids,ids.slice(0,2),[...ids,1,1]]) {
  const order=seq.join(' '),length=17,start=100,firstMissing=[1,2,3,4,5].find(k=>!seq.includes(k));
  expect(metrics('receive',{order,length,start,mode:'TCP 位元組流'}),
    {'交付數':firstMissing-1,'末 ACK':start+length*(firstMissing-1),'交付順序':'1234'.slice(0,firstMissing-1)||'無'});
  expect(metrics('receive',{order,length,start,mode:'UDP 資料報'}),
    {'交付數':seq.length,'末 ACK':'無','交付順序':seq.join(''),'重複抵達':seq.length-new Set(seq).size});
}
const requests='0 3 4 5 5 9 10';
expect(metrics('dns',{requests,update:4,ttl:5}),{'回答序列':'甲甲甲乙乙乙乙','查權威端':3,'舊回答':1});
expect(metrics('dns',{requests,update:4,ttl:0}),{'查權威端':7,'快取命中':0,'舊回答':0});
expect(metrics('http',{requests,update:4,age:5,policy:'附 ETag'}),
  {'完整回應':2,'本機重用':4,'304 次數':1,'回源次數':3,'本文 KB':160,'舊版次數':1});
expect(metrics('http',{requests,update:4,age:0,policy:'直接取完整內容'}),
  {'完整回應':7,'本機重用':0,'304 次數':0,'舊版次數':0});
for(const e of ['dns','http']) assert.throws(()=>trial(e,{requests:'2 0'}),/順序|由小到大/);
for (const packets of [1,4,13,20]) for (const window of [1,2,7,12]) for (const link of [1,3,40]) {
  const tx=8/link, rtt=6;
  for(const loss of window===1?[0,packets]:[0]) {
    const idle=Math.floor((packets-1)/window)*Math.max(0,rtt-(window-1)*tx)+(loss?2*rtt:0);
    const attempts=packets+(loss?1:0), end=idle+tx*attempts+rtt;
    expect(metrics('delivery',{packets,window,link,rtt,loss}),
      {'最後確認 ms':end,'發送前閒置 ms':idle,'嘗試次數':attempts,'有效 Mbps':packets*8/end});
  }
}
assert.throws(()=>trial('delivery',{window:3,loss:1}),/停等/);
console.log('OK network delay, queue conservation, switch learning, all prefix boundaries and TTL, ACK, cache and windows.');

// Data structures. Exhaust small permutations, including stable ties and skewed trees.
const arr=[3,6,8,9];
for (const i of series(arr.length+1)) {
  const after=arr.slice();
  after.splice(i,0,4);
  expect(metrics('array',{values:arr.join(' '),index:i,add:4}),{'搬移':arr.length-i,'排列':after.join(' ')});
}
for (const l of series(6)) for (const r of series(6).filter(k=>k>=l))
  expect(metrics('prefix',{values:'4 2 -1 5 3',l,r}),{'區間和':sum([4,2,-1,5,3].slice(l,r))});
for (const kind of ['堆疊','佇列'])
  expect(metrics('linear',{kind,ops:'- A B C - - -'}),{'取出':kind==='堆疊'?'CBA':'ABC','空取':1,'尖峰長度':3});
for (const [expr,err] of [['{[()]}','無'],['([)]',3],['((',3],[']',1]])
  expect(metrics('brackets',{expr}),{'首錯位置':err,'配對成功':err==='無'?'是':'否'});
for(const goal of series(31)) for(const method of ['循序','二分']){
  const data=series(15).map(v=>2*v), res=metrics('search',{goal,method,values:data.join(' ')});
  assert.equal(res['找到索引'],data.indexOf(goal));
  if(method==='二分') assert(res['比較']<=4);
}
assert.throws(()=>trial('search',{method:'二分',values:'3 2'}),/排列/);
for(const a of permutations([1,2,3,4,5])){
  const values=a.join(' '),sorted=[...a].sort((x,y)=>x-y),inversions=sum(a.map((v,i)=>a.slice(i+1).filter(x=>x<v).length));
  expect(metrics('sort',{values,method:'插入排序'}),{'數值排序':sorted.join(' '),'交換':inversions,'本次同值保序':'是'});
  expect(metrics('sort',{values,method:'選擇排序'}),{'數值排序':sorted.join(' '),'比較':10});
  for(const type of ['最小堆積','最大堆積']) {
    const order=type==='最小堆積'?sorted:[...sorted].reverse();
    const heap=metrics('heap',{type,keys:values,pops:4});
    expect(heap,{'取出順序':order.slice(0,4).join(' '),'剩餘根':order[4]});
  }
  function height(a) {
    return !a.length?0:1+Math.max(height(a.filter(v=>v<a[0])),height(a.filter(v=>v>a[0])));
  }
  for(const find of [0,1,3,5]) {
    const p=[],result=metrics('bst',{find,keys:values});
    let subtree=a;
    while(subtree.length){
      const root=subtree[0];
      p.push(root);
      if(find===root)break;
      subtree=subtree.filter(v=>find<root?v<root:v>root);
    }
    expect(result,{'路徑':p.join(' '),'層數':height(a),'找到':a.includes(find)?'是':'否'});
  }
}
expect(metrics('sort',{values:'3 3 1',method:'插入排序'}),{'結果':'1C 3A 3B','本次同值保序':'是'});
expect(metrics('sort',{values:'3 3 1',method:'選擇排序'}),{'結果':'1C 3B 3A','本次同值保序':'否'});
expect(metrics('heap',{keys:'2 2 1',pops:3,type:'最小堆積'}),{'取出順序':'1 2 2','剩餘陣列':'空'});
expect(metrics('buckets',{keys:'2 7 12 4',slots:5,find:12}),{'最長鏈':3,'查詢比較':3,'插入碰撞':2,'找到':'是'});
// Floyd-Warshall provides independent all-pairs costs for weighted and unit-weight paths.
for(const roads of ['AB2 AC1 BC2 BD2 CE1 DE1 DF6 EF2 AF9','AB5 BC2 EF1','AB1 BC1 DE1 EF1 CF2 CD4 AE2']) {
  const names='ABCDEF';
  function allPairs(unit){
    const d=series(6).map(i=>series(6).map(j=>i===j?0:Infinity));
    for(const [a,b,w] of roads.split(' ')){
      const i=names.indexOf(a),j=names.indexOf(b);
      d[i][j]=d[j][i]=unit?1:Number(w);
    }
    for(const k of series(6)) for(const i of series(6)) for(const j of series(6))
      d[i][j]=Math.min(d[i][j],d[i][k]+d[k][j]);
    return d;
  }
  const cost=allPairs(false),hops=allPairs(true);
  for(const i of series(6)) for(const j of series(6)) for(const method of ['BFS 廣度','DFS 深度','Dijkstra']) {
    const r=metrics('graph',{roads,fromNode:names[i],to:names[j],method});
    const count=cost[i].filter(Number.isFinite).length;
    assert.equal(r['抵達站數'],count);
    assert.equal(new Set(r['走訪']).size,count);
    if (cost[i][j]===Infinity) {assert.equal(r['路線'],'無');continue;}
    assert.equal(r['路線'][0],names[i]);
    assert.equal(r['路線'].at(-1),names[j]);
    assert.equal(r['路線'].length,new Set(r['路線']).size);
    if (method==='Dijkstra') assert.equal(r['路線成本'],cost[i][j]);
    if (method==='BFS 廣度') assert.equal(r['邊數'],hops[i][j]);
  }
}
for(const roads of ['AB2 BA3','AA1','BC0']) assert.throws(()=>trial('graph',{roads}),/道路|正整數/);
for (const coins of [[1,3,4],[2,5],[4,6,9],[3]]) {
  let layer=new Set([0]);
  const distances=new Map();
  for(let d=0;layer.size;d++){
    const next=new Set();
    for(const v of layer) {
      if (distances.has(v)) continue;
      distances.set(v,d);
      for(const c of coins) if(v+c<=30)next.add(v+c);
    }
    layer=next;
  }
  for (const money of series(31)) {
    const best=distances.get(money);
    expect(metrics('coins',{money,denoms:coins.join(' '),method:'動態規劃'}),
      {'湊足':best===undefined?'否':'是','枚數':best??'無解'});
  }
}
for(const [w,s] of [[[2,3,4,5],[3,4,5,8]],[[2,5,4,6,2,1,1],[3,9,6,11,4,3,3]]]) for(const limit of series(17)) {
  const possible=series(2**w.length).map(mask=>[w,s].map(a=>sum(a.filter((_,j)=>mask&(1<<j)))));
  const best=Math.max(...possible.filter(([v])=>v<=limit).map(pair=>pair[1]));
  const r=metrics('sack',{limit,weights:w.join(' '),scores:s.join(' ')});
  assert.equal(r['最高分'],best);
  assert(r['總重量']<=limit);
  assert.equal(sum(s.filter((_,i)=>r['選擇'].includes('ABCDEFG'[i]))),best);
}
console.log('OK data structures, 120 permutations, all-pairs road costs, coin BFS and exhaustive 0/1 knapsack.');

// Machine learning. The final example must not affect any training or validation result.
for(const rule of ['平均值','中位數','末筆']) for(const source of ['只看訓練','混入驗證（錯誤示範）']){
  const args={rule,source,size:3};
  const a=metrics('split',{...args,data:'1 4 10 12 18 21'});
  const b=metrics('split',{...args,data:'1 4 10 12 18 60'});
  assert.equal(JSON.stringify(a),JSON.stringify(b));
  if(source==='只看訓練') {
    const v={'平均值':5,'中位數':4,'末筆':10}[rule];
    expect(a,{'固定預測':v,'驗證 MAE':15-v,'資料洩漏':'無'});
  } else assert.equal(a['資料洩漏'],'有');
}
expect(metrics('regression',{xs:'0 1 2',ys:'0 1 3',slope:1,bias:0}),{'MSE':1/3,'MAE':1/3,'殘差和':1});
// For y = t*x and x=1,2,3 the error in the slope contracts by (1 - 28/3 * rate).
for (const i of series(61)) for (const rounds of [0,1,3,12]) for (const truth of [-2,2,4]){
  const rate=i/200,initial=0;
  const err=(initial-truth)*(1-28/3*rate)**rounds;
  const r=metrics('descent',{initial,truth,rounds,rate});
  expect(r,{'最後權重':truth+err,'最終 MSE':err**2*14/3,'損失上升次數':rate>3/14?rounds:0});
}
const small=lessons.get('L15')({rate:.1,rounds:3});
assert(small.ok && small.metrics['最終 MSE']>0 && small.metrics['最終 MSE']<.00005);
assert(lessons.get('L15')({rate:.105,rounds:2}).ok); // different valid solution
for(const scale of ['原單位','第二軸除以十']) for (const x of [0,1.5,5,7,10]) for (const y of [0,20,47.5,60,100]) {
  const k=3;
  const r=metrics('neighbor',{scale,x,y,k});
  const d=[[1,15],[2,25],[3,45],[7,50],[8,65],[9,80]].map(([a,b])=>Math.hypot(x-a,(y-b)/(scale==='原單位'?1:10)));
  const best=Math.min(...d), ties=d.map(n=>Math.abs(n-best)<1e-10);
  const top=series(d.length).sort((i,j)=>Math.abs(d[i]-d[j])<1e-10?i-j:d[i]-d[j]).slice(0,k);
  expect(r,{'最近距離':best,'最近編號':ties.indexOf(true)+1,'並列最近':ties.filter(Boolean).length,'甲票':top.filter(i=>i<3).length});
}
for(const actual of [[1,0,1,0,1,0],[0,0,0,0,0,0],[1,1,1,1,1,1]]) for (const threshold of series(102)){
  const scores=[95,85,70,60,40,20];
  const r=metrics('classify',{scores:scores.join(' '),labels:actual.join(' '),threshold,cost:5});
  const positives=sum(actual),guesses=scores.filter(v=>v>=threshold).length;
  const tp=sum(actual.slice(0,guesses)),fp=guesses-tp,fn=positives-tp,tn=actual.length-positives-fp;
  const pct=(n,d)=>d?100*n/d:'未定義';
  expect(r,{TP:tp,FP:fp,FN:fn,TN:tn,'召回率 %':pct(tp,positives),'精確率 %':pct(tp,guesses),
    'F1 %':pct(2*tp,positives+guesses),'代價':fp+5*fn,'準確率 %':pct(tp+tn,actual.length)});
}
for(const a of [0,1,3,14,30]) for(const b of [0,2,4,15,30]) if (a!==b) {
  const values=[1,2,7,8,14,15];
  const {metrics:r,frames}=trial('cluster',{values:values.join(' '),a,b,rounds:12});
  const costs=frames.map(f=>f.rows[3][1][0]);
  assert(costs.every((v,i)=>!i||v<=costs[i-1]+1e-10));
  expect(r,{'已確認收斂':'是','群內平方和':sum(values.map(x=>Math.min((x-r['甲中心'])**2,(x-r['乙中心'])**2)))});
}
for(const activation of ['線性','ReLU','Sigmoid']){
  const r=metrics('neuron',{activation,x:2,y:3,u:1,v:-2,bias:1});
  expect(r,{'加權和':-3,'輸出':activation==='線性'?-3:activation==='ReLU'?0:1/(1+Math.exp(3))});
}
expect(metrics('network',{activation:'ReLU',u:1,v:-2,bias:0}),{'預測序列':'0110','答對組數':4});
for(const u of [-3,-1,0,1,3]) for(const v of [-3,-1,0,1,3]) for(const bias of [-3,0,3])
  assert(metrics('network',{activation:'線性',u,v,bias})['答對組數']<4);
expect(metrics('bigram',{text:'海風海星',start:'海',steps:3}),{'第一個後繼':'風','首選占比 %':50,'含開頭結果':'海風海風'});
expect(metrics('bigram',{text:'海風',start:'風',steps:4}),{'第一個後繼':'無','續寫字數':0});
for (const position of [1,2,3,4]) for(const mask of ['全部可見','只看當下及之前'])
  for(const temperature of [.25,1,3]) for (const [x,y] of [[0,0],[-4,4],[1,2],[4,-4]]) {
    const scores=[x,y,x+y,2*x].map((v,i)=>mask==='全部可見'||i<position?Math.exp(v/Math.SQRT2/temperature):0);
    const weights=scores.map(v=>v/sum(scores));
    const r=trial('attention',{position,mask,temperature,query:`${x} ${y}`});
    near(sum(r.frames[1].rows[0][1]),1);
    expect(r.metrics,{'輸出':sum(weights.map((w,i)=>w*[2,4,6,10][i])),'未來權重 %':100*sum(weights.slice(position)),
      '最大權重 %':100*Math.max(...weights),'首位權重 %':100*weights[0]});
  }
console.log('OK held-out data, gradient descent, KNN, all thresholds, clustering, XOR, text and masked attention.');
console.log('OK',cases,'additional simulator runs, including invalid inputs.');
