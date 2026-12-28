// Clang / lld invocation and throw reporting adapted from
// simfeo/CppPlaygroundSelfHosted (MIT, see THIRD_PARTY.md).
// A long-lived worker compiles. A different, disposable worker runs main,
// with no compiler files, module cache or previous student's files attached.
const initialPages = 512, maxPages = 4096;
let compiler, linker, fs, resourceDir;
const shim = new Map();
const shimSource = `#include <exception>
#include <typeinfo>
extern "C" {
  void __real___cxa_throw(void*, void*, void (*)(void*));
  __attribute__((import_module("lesson"), import_name("report")))
  void report(const char*, const char*);
  void __wrap___cxa_throw(void* value, void* type, void (*destroy)(void*)) {
    const auto* info = static_cast<const std::type_info*>(type);
    const char* name = info ? info->name() : "";
    try {
      __real___cxa_throw(value, type, destroy);
    } catch (const std::exception& e) {
      report(name, e.what());
      throw;
    } catch (...) {
      report(name, "");
      throw;
    }
  }
}`;
async function prepare(files) {
  phase('prepare');
  const load = async name => {
    // These are the integrity-checked Clang and lld assets, never learner code.
    // A transient asynchronous compiler failure must not replay main or stdin.
    const archive = files[name + '.wasm.gz'];
    try {
      return await WebAssembly.compile(await unpack(archive));
    } catch (error) {
      if (!(error instanceof WebAssembly.CompileError)) throw error;
      // Retry once with a fresh buffer on this dedicated compiler worker.
      return new WebAssembly.Module(await unpack(archive));
    }
  };
  let tar;
  [compiler, linker, tar] = await Promise.all([
    load('clang'), load('wasm-ld'), unpack(files['sysroot.tar.gz'])
  ]);
  fs = new MemFS();
  untar(tar, (path, bytes) => fs.writeFile('/' + path, bytes));
  const version = fs.lookup('/lib/clang').children.keys().next().value;
  resourceDir = '/lib/clang/' + version;
  fs.writeFile('/support/throw.cpp', shimSource);
  send({type: 'ready'});
}
class BuildError extends Error {}
async function tool(module, args) {
  const wasi = new WASI({
    fs, args, env: {HOME: '/work', TMPDIR: '/tmp', PATH: '/bin'},
    stdout: err.text, stderr: err.text
  });
  const instance = await WebAssembly.instantiate(module, wasi.imports);
  const code = wasi.start(instance);
  flushIO();
  if (code !== 0) throw new BuildError(String(code));
}
async function compile({filename, source, threads}) {
  streams.used = 0;
  fs.remaining = 128 * 1024 * 1024;
  fs.unlink('/work'); fs.mkdirp('/work');
  fs.unlink('/tmp'); fs.mkdirp('/tmp');
  fs.writeFile('/work/' + filename, source);
  const target = 'wasm32-wasip1' + (threads ? '-threads' : '');
  const lib = '/lib/' + target;
  const builtins = resourceDir + '/lib/' + target.replace('32-', '32-unknown-') + '/libclang_rt.builtins.a';
  const cc = ['/bin/clang', '--target=' + target, ...(threads ? ['-pthread'] : []),
    '--sysroot=/', '-resource-dir=' + resourceDir, '-c', '-std=c++20', '-O0',
    '-fwasm-exceptions', '-mllvm', '-wasm-use-legacy-eh=false', '-nostdinc++',
    '-isystem', '/include/c++/v1' + (threads ? '-threads' : ''),
    '-fno-color-diagnostics', '-ferror-limit=6', '-I/work'];
  try {
    phase('compile');
    await tool(compiler, [...cc, '-o', '/work/main.o', '/work/' + filename]);
    if (!shim.has(target)) {
      const path = '/support/' + target + '.o';
      await tool(compiler, [...cc, '-o', path, '/support/throw.cpp']);
      shim.set(target, path);
    }
    phase('link');
    await tool(linker, ['wasm-ld', '-L' + lib, lib + '/crt1.o', '/work/main.o', shim.get(target),
      '--wrap=__cxa_throw', '-lc', '-lc++', '-lc++abi', '-lunwind', '-lm', builtins,
      '-z', 'stack-size=1048576', '--max-memory=' + maxPages * 65536,
      ...(threads ? ['--shared-memory', '--import-memory', '--export-memory',
                      '--initial-memory=' + initialPages * 65536] : []),
      '-o', '/work/program.wasm']);
    // A WebAssembly.Module cannot cross isolated agent clusters. Send the bytes.
    const bytes = fs.readFile('/work/program.wasm');
    self.postMessage({type: 'built', bytes}, [bytes.buffer]);
  } catch (error) {
    if (error instanceof BuildError) finish(Number(error.message));
    else throw error;
  } finally {
    fs.unlink('/work'); fs.unlink('/tmp');
  }
}

function stringAt(wasi, ptr) {
  if (!ptr) return '';
  const u8 = wasi.u8;
  let end = ptr;
  while (u8[end] && end < ptr + 4096) ++end;
  return new TextDecoder().decode(u8.slice(ptr, end));
}
async function run({bytes, module, input, threads, tid, startArg, memory, ids}) {
  if (!tid) module = await WebAssembly.compile(bytes);
  if (threads && !tid) {
    memory = new WebAssembly.Memory({initial: initialPages, maximum: maxPages, shared: true});
    ids = new Int32Array(new SharedArrayBuffer(4));
  }
  if (!tid) phase('run');
  const wasi = new WASI({
    fs: new MemFS(16 * 1024 * 1024), memory, stdin: input, args: ['program'],
    stdout: out.text, stderr: err.text, env: {HOME: '/', TMPDIR: '/tmp'}
  });
  wasi.fs.mkdirp('/tmp');
  let exception = '';
  const imports = {...wasi.imports, lesson: {
    report(type, what) {
      const raw = stringAt(wasi, type);
      const simple = raw.match(/(\d+)([a-z_]+)E?$/)?.[2];
      const name = simple && /^N?St/.test(raw) ? 'std::' + simple : raw;
      exception = [name, stringAt(wasi, what)].filter(Boolean).join(' · ');
    }
  }};
  if (threads) {
    imports.env = {memory};
    imports.wasi = {'thread-spawn'(startArg) {
      const id = Atomics.add(ids, 0, 1) + 1;
      if (id > 64) return -1;
      send({type: 'spawn', child: {module, memory, ids, tid: id, startArg, threads: true}});
      return id;
    }};
  }
  try {
    const instance = await WebAssembly.instantiate(module, imports);
    if (tid) {
      wasi.attach(instance);
      instance.exports.wasi_thread_start(tid, startArg);
    } else finish(wasi.start(instance));
  } catch (e) {
    if (e instanceof WASIProcExit) finish(e.code);
    else if (typeof WebAssembly.Exception === 'function' && e instanceof WebAssembly.Exception)
      fail(new Error('未捕捉的 C++ 例外' + (exception ? '\n' + exception : '')));
    else fail(e);
  } finally {
    if (tid) { wasi.flush(); flushIO(); send({type: 'joined', tid}); self.close(); }
  }
}
self.onmessage = async ({data}) => {
  try {
    if (data.type === 'prepare') await prepare(data.files);
    else if (data.type === 'compile') await compile(data);
    else if (data.type === 'run') await run(data);
  } catch (error) { fail(error); }
};
