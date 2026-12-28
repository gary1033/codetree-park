// Explicit, isolated tracing is separate from running cases or scoring a task.
// No code, drafts, or custom inputs are sent to a server.
const StepEngine=(()=>{
  const bytes=text=>Uint8Array.from(atob(text),c=>c.charCodeAt(0));
  const url=text=>URL.createObjectURL(new Blob([text],{type:'text/javascript'}));
  const unpack=async text=>new Response(new Blob([bytes(text)]).stream().pipeThrough(new DecompressionStream('gzip')));
  const stopped=()=>new DOMException('已停止圖解。','AbortError');
  const kit=()=>DATA.stepLab.kit;
  async function records(id){
    const blob=DATA.stepLab.records[id];
    if(!blob)throw Error('這一課缺少錄製檔。');
    if(!window.DecompressionStream)throw Error('需要支援 gzip 解壓縮的新版本瀏覽器。');
    return (await unpack(blob)).json()
  }
  async function cpp(source,signal){
    const data=kit();
    const [js,wasm,grammar]=await Promise.all(['tree-sitter-js','tree-sitter','tree-sitter-cpp'].map(async(k,i)=>{
      const r=await unpack(data[k]);return i?r.arrayBuffer():r.text()
    }));
    if(signal.aborted)throw stopped();
    // The module consists exclusively of pinned local source. The editor
    // content goes to its parser as data via postMessage, never into a JS URL.
    const code=js+'\n'+data.insert+'\n'+String.raw`
    self.onmessage=async e=>{
      const {source,wasm,grammar}=e.data;
      try{
        await Parser.init({wasmBinary:new Uint8Array(wasm),locateFile:name=>name});
        const lang=await Language.load(new Uint8Array(grammar));
        const parser=new Parser();parser.setLanguage(lang);
        const tree=parser.parse(source);
        const plan=ctInsert(tree.rootNode,source);
        tree.delete();
        parser.delete();
        self.postMessage(plan);
      }catch(err){self.postMessage({error:err.message||'無法讀取 C++ 語法。'})}
    }`;
    return new Promise((resolve,reject)=>{
      const link=url(code);
      let w,tm;
      function finish(result,error){
        w?.terminate();clearTimeout(tm);
        URL.revokeObjectURL(link);
        signal.removeEventListener('abort',abort);
        if(error)reject(error);else resolve(result)
      }
      function abort(){finish(null,stopped())}
      try {
        signal.addEventListener('abort',abort,{once:true});
        w=new Worker(link,{type:'module'});
        tm=setTimeout(()=>finish(null,Error('分析超過 12 秒，請縮短程式後再試。')),12000);
        w.onerror=e=>{e.preventDefault();finish(null,Error(e.message||'瀏覽器無法啟動語法分析器。'))};
        w.onmessage=({data:d})=>{
          if(d.error)return finish(null,Error(d.error));
          finish((d.worker?'#define CTV_WORKERS\n':'')+data.header+'\n#line 1 "lesson.cpp"\n'+d.text)
        };
        w.postMessage({source,wasm,grammar},[wasm,grammar])
      }catch(e){finish(null,e)}
    })
  }
  function python(source,filename){
    const body=JSON.stringify(source);
    return kit().script+'\nimport traceback as _tb\ntry:\n    record('+body+',None,'+
      JSON.stringify(filename)+',True)\nexcept Exception as _err:\n'+
      '    _tb.print_exception(type(_err),_err,_err.__traceback__.tb_next.tb_next)\n    sys.exit(1)\n'
  }
  function readRows(raw,source,out){
    const rows=[],errors=[],limit=source.split('\n').length;
    let stopped=false,offset=0;
    // The log and standard streams are untrusted, even if they look like
    // real recorder messages. Validate before following any references.
    const integer=n=>Number.isSafeInteger(n)&&n>=0&&n<=10000000;
    const text=s=>typeof s==='string'&&s.length<=1024;
    const frames=new Map(),known=new Map(),bytes=new TextEncoder().encode(out).length;
    const isList=(v,count,max)=>Array.isArray(v)&&v.length===count&&v.length<=max;
    let malformed=false;
    const extra=raw.replace(/\x1eCT([^\n]*)(\n|$)/g,(_,row)=>{
      if(malformed)return '';
      try{
        const tuple=JSON.parse(row);
        if(tuple[1]==='limit'){stopped=true;return ''}
        const [line,op,worker,list,values,n,hint]=tuple;
        if(tuple.length!==7||!integer(line)||!line||line>limit||!text(op)||!integer(worker)||
          !text(hint)||!integer(n)||n<offset||n>bytes||!values||Array.isArray(values)||typeof values!=='object')throw Error();
        const keys=known.get(worker)||new Set();
        known.set(worker,keys);
        for(const [k,v] of Object.entries(values)){
          if(!/^[1-9]\d{0,7}$/.test(k)||!isList(v,4,4)||!text(v[0])||!text(v[1])||!integer(v[3])||
             !Array.isArray(v[2])||v[2].length>40||
             !v[2].every(e=>isList(e,3,3)&&text(e[0])&&text(e[1])&&integer(Math.abs(e[2]))&&typeof e[2]==='number'))throw Error();
          keys.add(+k)
        }
        for(const obj of Object.values(values)){
          if(obj[2].some(([,text,id])=>id>0&&!keys.has(id)))throw Error()
        }
        if(list!==null){
          if(!Array.isArray(list)||list.length>100||!list.every(f=>isList(f,3,3)&&integer(f[0])&&text(f[1])&&
             Array.isArray(f[2])&&f[2].length<=120&&f[2].every(x=>isList(x,3,3)&&text(x[0])&&keys.has(x[1])&&text(x[2]))))throw Error();
          frames.set(worker,list)
        }
        if(!frames.has(worker))throw Error();
        offset=n;
        rows.push(tuple)
      }catch{malformed=true}
      return ''
    });
    if(malformed)errors.push('有一筆狀態無法解析，只顯示先前可核對的步驟。');
    if(stopped)errors.push('到達記錄上限，只顯示前段。可縮小輸入、減少迴圈次數或把問題拆成函式。');
    if(extra.trim())errors.push(extra.trim().slice(0,1800));
    return {rows,errors,cut:stopped||malformed}
  }
  async function trace(draft,filename,input,signal,notify,verify=true){
    const source=draft.source;
    const threads=draft.force||ProgramRunner.needsThreads(source);
    const exec=async(code,label,name,observing=false)=>{
      let previous,ran=false;
      const once=()=>ProgramRunner.run({source:code,filename:name,input,threads,signal,observing,update:r=>{
        if(r.phase==='run')ran=true;
        if(previous!==r.phase){previous=r.phase;notify(label,r.phase)}
      }});
      const r=await once();
      // An in-memory worker blob or the bundled runtime can fail to load.
      // Only retry startup once, never after reaching the learner's code.
      const bootFault=r.fault==='Failed to fetch'||!bluePark&&
        /CompileError: WebAssembly\.instantiate\(/.test(r.fault);
      if(!ran&&!signal.aborted&&r.phase==='prepare'&&bootFault&&!r.stdout){
        notify('正在重新建立執行環境','prepare');
        return once()
      }
      return r
    };
    let ordinary;
    if(verify){
      ordinary=await exec(source,'先執行原稿',filename);
      if(signal.aborted)throw stopped();
      if(ordinary.phase!=='run'||ordinary.fault&&!ordinary.crash)
        return {rows:[],output:ordinary.stdout,errors:[ordinary.phase==='compile'||ordinary.phase==='link'?'原稿未通過編譯或連結。請看下方的檔名與行號，回編輯器修正後再試。':'原稿尚未完成執行。請看下方的執行訊息。'],ordinary}
    }
    notify('準備逐行圖解','instrument');
    let modified;
    try{modified=bluePark?await cpp(source,signal):python(source,filename)}
    catch(e){
      if(signal.aborted||!ordinary)throw e;
      return {rows:[],output:ordinary.stdout,errors:[e.message],ordinary}
    }
    if(signal.aborted)throw stopped();
    const replay=await exec(modified,'記錄變化',bluePark?'step.cpp':'step.py',true);
    if(signal.aborted)throw stopped();
    const data=readRows(replay.stderr,source,replay.stdout);
    const output=replay.stdout;
    if(ordinary&&ordinary.phase==='run'&&replay.phase==='run'&&(ordinary.stdout!==output||ordinary.code!==replay.code)){
      data.errors.unshift('追蹤版與原稿的結果不同。請以「原稿輸出」為準，並留意排程、隨機值或追蹤工具的限制。')
    }
    if(replay.fault)data.errors.push(replay.fault);
    if(data.rows.length&&!['leave','finish','unwind'].includes(data.rows.at(-1)[1]))data.cut=true;
    if(!data.rows.length)data.errors.unshift('這次未取得可用的執行步驟，請查看原稿的訊息或改用一般執行。');
    return {...data,output,ordinary,code:replay.code}
  }
  return {trace,records,readRows}
})();
