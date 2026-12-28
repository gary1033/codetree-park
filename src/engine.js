// Browser-only execution. Downloads are public, immutable, pinned runtime assets.
// The only data sent to a Worker are passed by structured clone, never in a URL.
const ProgramRunner=(()=>{
  const {manifest,worker,session}=DATA.runtime;
  const script=new Blob([worker],{type:'text/javascript'});
  const files=new Map(), local=location.protocol==='file:';
  const base=new URL('engine/',local?DATA.online:location.href);
  const limits={boot:30000,build:60000,run:8000,network:180000};
  let compiler=null,recent=null,reap=0;
  const iso=()=>self.crossOriginIsolated && typeof SharedArrayBuffer==='function';
  const names=threaded=>DATA.track==='cpp'?['clang.wasm.gz','wasm-ld.wasm.gz','sysroot.tar.gz']:
    ['python313.zip.gz',...(threaded?['pthread.js.gz','pthread.wasm.gz']:['python.js.gz','python.wasm.gz'])];
  function needsThreads(source) {
    return DATA.track==='cpp'
      ? /#\s*include\s*[<"](?:thread|future|shared_mutex|stop_token|pthread\.h|mutex|barrier|latch|condition_variable|semaphore)[>"]|\bstd::(?:thread|jthread|async)\b/.test(source)
      : /\b(?:ThreadPoolExecutor|Thread|Timer|start_new_thread|to_thread|run_in_executor)\b|from\s+threading\s+import\s+\*/.test(source);
  }
  const remaining=threaded=>names(threaded).reduce((n,name)=>n+(files.has(name)?0:manifest[name].size),0);
  function stopCompiler(){
    clearTimeout(reap);
    compiler?.terminate();
    compiler=recent=null;
  }
  function forget(){recent=null}
  window.addEventListener('pagehide',stopCompiler);
  function stopped(){return new DOMException('已停止執行。','AbortError')}
  function check(signal){if(signal.aborted)throw stopped()}
  // Only public runtime bytes are cached here. ArrayBuffers (rather than Blob
  // URLs) survive reloads in WebKit. If storage is unavailable or blocked,
  // keep an in-memory copy for this tab and let the user continue.
  let database;
  async function cacheAsset(name,bytes){
    database??=new Promise(resolve=>{
      try{
        const open=indexedDB.open('codetree.wasm.v1',1);
        open.onupgradeneeded=()=>open.result.createObjectStore('assets');
        open.onblocked=open.onerror=()=>resolve(null);
        open.onsuccess=()=>{
          const db=open.result;
          db.onversionchange=()=>{db.close();database=null};
          resolve(db);
        };
      }catch{resolve(null)}
    });
    let timer;
    const timeout=new Promise(resolve=>timer=setTimeout(resolve,3500));
    try{
      const db=await Promise.race([database,timeout]);
      if(!db)return;
      return await Promise.race([timeout,new Promise(resolve=>{
        const tx=db.transaction('assets',bytes?'readwrite':'readonly');
        const store=tx.objectStore('assets');
        const req=bytes?store.put(bytes,name):store.get(name);
        tx.oncomplete=()=>resolve(req.result);
        tx.onabort=tx.onerror=()=>resolve();
      })]);
    }catch{}finally{clearTimeout(timer)}
  }
  async function fingerprint(bytes) {
    const digest=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('');
  }
  async function assets(threads,signal,progress){
    const missing=names(threads).filter(name=>!files.has(name));
    if(!missing.length)return;
    const total=remaining(threads);
    let received=0;
    const step=n=>{received+=n;progress(received,total)};
    const network=new AbortController(),abort=()=>network.abort();
    signal.addEventListener('abort',abort,{once:true});
    const timer=setTimeout(abort,limits.network);
    try{
      check(signal);
      await Promise.all(missing.map(async name=>{
        const {size,sha256}=manifest[name];
        const url=new URL(name,base);
        url.searchParams.set('v',sha256.slice(0,16));
        const saved=await cacheAsset(name);
        check(signal);
        if(saved instanceof ArrayBuffer&&saved.byteLength===size&&await fingerprint(saved)===sha256){
          files.set(name,new Blob([saved]));step(size);return;
        }
        // Only one bounded buffer per asset. Retry an incomplete or damaged
        // download once outside the HTTP cache, never the student's program.
        const data=new Uint8Array(size);
        let shown=0;
        for(let attempt=0;attempt<2;attempt++){
          check(signal);
          const res=await fetch(url,{signal:network.signal,credentials:'omit',referrerPolicy:'no-referrer',
            cache:attempt?'reload':'default'});
          if(!res.ok)throw Error('無法下載 '+name+'（HTTP '+res.status+'）。請確認網路後再試。');
          const reader=res.body.getReader();
          let count=0;
          while(true){
            const {value,done}=await reader.read();
            if(done)break;
            if(count+value.length>size){
              count=-1;
              await reader.cancel();
              break;
            }
            data.set(value,count);
            count+=value.length;
            if(count>shown){step(count-shown);shown=count}
          }
          if(count===size&&await fingerprint(data.buffer)===sha256){
            check(signal);
            files.set(name,new Blob([data]));
            await cacheAsset(name,data.buffer);
            return;
          }
        }
        throw Error(name+' 未通過完整性檢查，已中止載入。請重新整理網頁後再試。');
      }));
    }catch(error){
      check(signal);
      if(network.signal.aborted)throw Error('下載引擎逾時。請確認網路後重試。');
      if(error instanceof TypeError)throw Error('無法取得執行引擎。請確認網路或改用線上課堂後重試。');
      throw error;
    }finally{
      signal.removeEventListener('abort',abort);
      clearTimeout(timer);abort();
    }
  }
  function enableIsolation(signal){
    if(local||!isSecureContext||!navigator.serviceWorker)
      throw Error('多執行緒需要支援 Service Worker 的 HTTPS 網站或 localhost。請改用線上課堂。');
    return new Promise((resolve,reject)=>{
      let cancelled=false;
      const done=error=>{
        if(cancelled)return;
        cancelled=true;
        signal.removeEventListener('abort',stop);
        clearTimeout(timer);
        if(error)reject(error);else resolve();
      };
      const stop=()=>done(stopped());
      const failure=()=>done(Error('無法啟用多執行緒。請允許網站使用 Service Worker，再重新整理。'));
      const timer=setTimeout(failure,15000);
      signal.addEventListener('abort',stop,{once:true});
      navigator.serviceWorker.register('./threads.js',{scope:'./'}).then(reg=>{
        const sw=reg.installing||reg.waiting||reg.active;
        if(!sw)return failure();
        const act=()=>{
          if(sw.state==='activated')done();
          else if(sw.state==='redundant')failure();
        };
        sw.addEventListener('statechange',act);act();
      }).catch(failure)
    });
  }

  // A compiler can be reused, but no student output binary runs in the compiler.
  // Rerunning the exact same source with another stdin skips compilation.
  function compile(source,filename,threads,job){
    clearTimeout(reap);
    if(recent&&recent.source===source&&recent.filename===filename&&recent.threads===threads){
      if(recent.warnings)job.write('stderr',recent.warnings);
      reap=setTimeout(stopCompiler,120000);
      return Promise.resolve(recent.bytes);
    }
    // WebKit can read the blob asynchronously. Keep it valid until the
    // compiler replies or this invocation is cancelled, fails or times out.
    const url=compiler?null:URL.createObjectURL(script);
    if(url){
      try{compiler=new Worker(url)}catch(error){URL.revokeObjectURL(url);throw error}
    }
    const instance=compiler;
    return new Promise((resolve,reject)=>{
      const {signal}=job;
      let done=false,warnings='';
      function finish(bytes,error,discard=false){
        if(done)return;
        done=true;
        clearTimeout(timer);
        signal.removeEventListener('abort',cancel);
        if(url)URL.revokeObjectURL(url);
        instance.onmessage=instance.onerror=instance.onmessageerror=null;
        if(discard)stopCompiler();
        else reap=setTimeout(stopCompiler,120000);
        if(error)reject(error);else resolve(bytes);
      }
      const cancel=()=>finish(null,stopped(),true);
      const start=()=>instance.postMessage({type:'compile',filename,source,threads});
      const timer=setTimeout(()=>finish(null,Error('編譯時間超過 60 秒，已停止。'),true),limits.build);
      signal.addEventListener('abort',cancel,{once:true});
      instance.onerror=instance.onmessageerror=e=>finish(null,Error(e.message||'編譯器無法啟動。'),true);
      instance.onmessage=({data:d})=>{
        if(d.type==='phase')job.phase(d.name);
        else if(d.type==='write'){warnings+=d.text;job.write('stderr',d.text)}
        else if(d.type==='ready')start();
        else if(d.type==='built'){
          recent={filename,source,threads,bytes:d.bytes,warnings};
          finish(d.bytes);
        }else if(d.type==='end'){job.exit(d.code);finish(null)}
        else if(d.type==='limit'||d.type==='fatal')finish(null,Error(d.text||'編譯訊息超過上限。'),true);
      };
      if(url)instance.postMessage({type:'prepare',files:Object.fromEntries(files)});
      else start();
    })
  }

  // Start a separate frame for every run. Its CSP prohibits network access,
  // including for nested Workers. Only the threaded case needs a policy header.
  function openFrame(threads,job){
    const frame=document.createElement('iframe');
    frame.hidden=true;
    frame.title='程式執行環境';
    frame.referrerPolicy='no-referrer';
    const {port1:port,port2}=new MessageChannel();
    const {signal}=job;
    let close,send;
    const ready=new Promise((resolve,reject)=>{
      let timer,closed=false,result;
      function stop(error){
        if(closed)return;
        closed=true;
        clearTimeout(timer);
        signal.removeEventListener('abort',cancel);
        port.postMessage({stop:true});
        port.close();
        frame.remove();
        if(error)(result?.reject||reject)(error);
        else result?.resolve();
      }
      close=()=>stop();
      const cancel=()=>stop(stopped());
      signal.addEventListener('abort',cancel,{once:true});
      const deadline=(ms,note)=>{
        clearTimeout(timer);
        timer=setTimeout(()=>stop(Error(note)),ms);
      };
      deadline(limits.boot,'執行環境沒有回應，請重新整理後再試。');
      port.onmessageerror=()=>stop(Error('瀏覽器無法傳送程式，請更新後再試。'));
      port.onmessage=({data:d})=>{
        if(closed)return;
        if(d.type==='hello'){
          clearTimeout(timer);
          if(threads&&!d.threads){
            const error=Error(iso()?'此瀏覽器不支援多執行緒。':'此程式需要多執行緒，請切換相容模式後再執行。');
            error.compat=!iso()&&!local;
            return stop(error);
          }
          resolve({close,send});
        }else if(d.type==='phase'){
          job.phase(d.name);
          if(d.name==='run')deadline(limits.run,'執行超過 8 秒，已停止。請檢查迴圈或工作是否一直在等待。');
        }else if(d.type==='write'){
          if(!job.write(d.name,d.text))stop(Error('輸出超過 64 KiB，已停止。'));
        }else if(d.type==='end'){job.exit(d.code);stop()}
        else if(d.type==='fatal'||d.type==='limit'){
          const error=Error(d.text||'輸出超過 64 KiB，已停止。');
          error.crash=d.type==='fatal';
          stop(error);
        }
      };
      send=payload=>new Promise((resolve,reject)=>{
        if(closed){reject(stopped());return}
        result={resolve,reject};
        deadline(limits.boot,'引擎啟動逾時，請關閉其他大型分頁後重試。');
        const bundle=job.observing?new Blob(["'use strict';self.codeTreeObserving=true;\n",script],{type:'text/javascript'}):script;
        port.postMessage({script:bundle,payload});
      });
      frame.onload=()=>{
        if(closed)return;
        frame.contentWindow.postMessage('connect',local?'*':location.origin,[port2]);
      };
      if(threads&&!iso())frame.src='./engine/session.html';
      else frame.srcdoc=session;
      document.body.appendChild(frame);
    });
    return ready;
  }

  async function run({filename,source,input,threads,signal,update,observing=false}){
    const started=performance.now();
    const result={phase:'prepare',code:null,stdout:'',stderr:'',fault:'',elapsed:0,compat:false};
    let frame;
    const job={
      signal,observing,
      phase:name=>{result.phase=name;update(result)},
      write(name,chunk){
        if(name!=='stdout'&&name!=='stderr'||typeof chunk!=='string')return false;
        const room=observing&&result.phase==='run'?
          (name==='stderr'?5*1024*1024:65536)-result[name].length:
          65536-result.stdout.length-result.stderr.length;
        result[name]+=chunk.slice(0,room);
        update(result);
        return chunk.length<=room;
      },
      exit:code=>result.code=code
    };
    try{
      check(signal);
      if(!self.Worker||!self.WebAssembly||!self.DecompressionStream||!self.crypto?.subtle)
        throw Error('請使用最新版瀏覽器，從 HTTPS 網站或 localhost 開啟。');
      if(threads&&!iso()){
        job.phase('isolate');await enableIsolation(signal);check(signal);
      }
      frame=await openFrame(threads,job);check(signal);
      if(remaining(threads)){
        job.phase('fetch');
        await assets(threads,signal,(done,total)=>update(result,done,total));
        check(signal);
      }
      job.phase('prepare');
      const payload={type:'run',input,threads,filename};
      if(DATA.track==='cpp'){
        payload.bytes=await compile(source,filename,threads,job);
        if(!payload.bytes)return result;
      }else{
        payload.source=source;
        payload.files=Object.fromEntries(names(threads).map(n=>[n,files.get(n)]));
      }
      check(signal);
      job.phase('prepare');
      await frame.send(payload);
    }catch(error){
      result.fault=signal.aborted?'已停止執行。':error.message||String(error);
      result.compat=!!error.compat;
      result.crash=!!error.crash;
    }finally{
      frame?.close();
      result.elapsed=performance.now()-started;
    }
    return result;
  }
  return {run,needsThreads,remaining,forget,iso};
})();
