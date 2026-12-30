// The models are pure functions, shared by the classroom, portable lab and Node checks.
const Sim = (() => {
  const require = (ok,message) => { if (!ok) throw Error(message); };
  function numbers(text,{min=0,max=99,limit=16,least=1,real=false}={}) {
    const raw = String(text).trim().split(/[\s,，]+/);
    require(raw.length>=least && raw.length<=limit && raw.every(v=>(real?/^-?\d+(?:\.\d{1,4})?$/:/^-?\d+$/).test(v)
      && Number(v)>=min && Number(v)<=max),
      `請輸入 ${least} 至 ${limit} 個 ${min} 到 ${max} 的${real?'數字（至多四位小數）':'整數'}，用空格分隔。`);
    return raw.map(Number);
  }
  function word(text,letters,limit=16) {
    const tokens = String(text).toUpperCase().replace(/[\s,，]/g,'').split('');
    require(tokens.length && tokens.length<=limit && tokens.every(k=>letters.includes(k)),
      `請只用 ${letters.split('').join('、')}，長度為 1 至 ${limit}。`);
    return tokens;
  }
  const round = v=>typeof v==='number'?Number(v.toFixed(4)):v;
  const show = v=>typeof v==='number' && v!==0 && Math.abs(v)<0.00005?v.toExponential(3):String(round(v));
  function compare(actual,op,target) {
    if (target==null || !String(target).trim()) return false;
    if (typeof actual!=='number') return String(actual)===String(target).trim();
    const n=Number(target);
    if (!Number.isFinite(n)) return false;
    if (op==='predict') return round(n)===round(actual);
    // Keep full precision for goals. Only allow for floating-point arithmetic at the boundary.
    const tolerance=1e-12*Math.max(1,Math.abs(n),Math.abs(actual));
    return op==='<='?actual<=n+tolerance:op==='>='?actual>=n-tolerance:Math.abs(actual-n)<=tolerance;
  }
  function validate(u,data,free) {
    const out={};
    for (const [k,f] of Object.entries(u.fields)) {
      const v=free || u.knobs.includes(k)?data[k]:u.starter[k];
      if (f.kind==='guess') continue;
      const message='請檢查「'+f.label+'」。';
      if (f.kind==='number') {
        const n=Number(v), tick=(n-f.min)/f.step;
        require((typeof v==='string'||typeof v==='number') && String(v).trim() && Number.isFinite(n) && n>=f.min && n<=f.max && Math.abs(tick-Math.round(tick))<1e-7,
          message+`範圍為 ${f.min} 到 ${f.max}，每次調整 ${f.step}。`);
        out[k]=n;
      } else {
        require(typeof v==='string' && v.trim() && v.length<=200 && (f.kind!=='choice'||f.options.includes(v)),message);
        out[k]=v.trim();
      }
    }
    return out;
  }
  function run(u,data,free=false) {
    const settings=validate(u,data,free);
    const frames=[];
    function step(title,note,rows=[],diagram=null) {
      frames.push({title,note,rows:rows.map(([name,cells,focus])=>
        [name,Array.from(cells),Array.isArray(focus)?[...focus]:[focus]]),diagram:diagram?structuredClone(diagram):null});
    }
    const output=Engine[u.engine](settings,step);
    require(frames.length && frames.length<=300,'步驟數超出範圍。');
    const metrics={};
    for (const [k,v] of Object.entries(output)) {
      require(Number.isFinite(v)||typeof v==='string','無法計算「'+k+'」。請調整條件。');
      metrics[k]=v;
    }
    const tests=free?[]:u.goals.map(([k,op,goal])=>{
      require(Object.hasOwn(metrics,k),'本題缺少結果欄位 '+k);
      const actual=metrics[k],predict=op==='predict';
      const target=predict?data[goal]:goal;
      const valid=target!=null && String(target).trim()!=='';
      const ok=compare(actual,op,target);
      const symbol={'<=':'≤','>=':'≥','=':'='}[op];
      return {ok,label:predict?`${k} 預測 ${valid?target:'未填'}`:`${k} ${symbol} ${goal}`,actual};
    });
    return {frames,metrics,tests,settings,ok:!free && tests.length>0 && tests.every(t=>t.ok)};
  }
  return {require,numbers,word,round,show,run};
})();
