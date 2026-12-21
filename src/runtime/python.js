// CPython is started once, exactly as a script, in a disposable Worker.
// The stdlib and /work files live only in this instance's in-memory filesystem.
self.onmessage = async ({data: {files, source, input, threads, filename}}) => {
  let scriptURL;
  try {
    phase('prepare');
    const name = threads ? 'pthread' : 'python';
    const [script, wasmBinary, lib] = await Promise.all(
      [name + '.js.gz', name + '.wasm.gz', 'python313.zip.gz'].map(f => unpack(files[f]))
    );
    scriptURL = URL.createObjectURL(new Blob([script], {type: 'text/javascript'}));
    importScripts(scriptURL);
    const stdin = new TextEncoder().encode(input);
    let pos = 0;
    const py = await makePython({
      wasmBinary, mainScriptUrlOrBlob: scriptURL,
      thisProgram: '/usr/local/bin/python3', noInitialRun: true,
      stdin: () => pos < stdin.length ? stdin[pos++] : null,
      stdout: out.byte, stderr: err.byte,
      print: s => out.text(s + '\n'), printErr: s => err.text(s + '\n'),
      onAbort: reason => fail(new Error('Python 中斷執行。\n' + (reason || '請檢查記憶體用量。')))
    });
    const fs = py.FS;
    fs.mkdirTree('/usr/local/lib/python3.13/lib-dynload');
    fs.writeFile('/usr/local/lib/python313.zip', new Uint8Array(lib), {canOwn: true});
    fs.mkdirTree('/work');
    fs.chdir('/work');
    fs.writeFile(filename, source);
    py.ENV.PYTHONHOME = '/usr/local';
    py.ENV.PYTHONIOENCODING = 'utf-8';
    py.ENV.LANG = 'C.UTF-8';
    phase('run');
    const status = py.callMain(['-B', '-S', '-u', '-X', 'utf8', filename]);
    finish(status);
  } catch (error) {
    fail(error);
  } finally {
    if (scriptURL) URL.revokeObjectURL(scriptURL);
  }
};
