// All writes are untrusted text. Batch output in the worker so print loops
// cannot fill the page's event queue. Each new program gets fresh streams.
'use strict';
const send = message => self.postMessage(message);
const phase = name => send({type: 'phase', name});
const errorText = error => error?.message || String(error);
const maxOutput = 65536;
let used = 0;
function channel(name) {
  const decoder = new TextDecoder(), bytes = new Uint8Array(4096);
  let n = 0, last = 0, pending = '';
  function flush(end = false) {
    if (n || end) pending += decoder.decode(bytes.subarray(0, n), {stream: !end});
    n = 0;
    if (!pending) return;
    send({type: 'write', name, text: pending});
    last = performance.now();
    pending = '';
  }
  function limit() {
    flush(true);
    send({type: 'limit'});
    throw new Error('輸出超過上限');
  }
  function text(value) {
    if (used + value.length > maxOutput) {
      pending += value.slice(0, maxOutput - used);
      limit();
    }
    used += value.length;
    pending += value;
    if (pending.length >= 4096 || (pending.includes('\n') && performance.now() - last > 60)) flush();
  }
  function byte(b) {
    if (++used > maxOutput) limit();
    bytes[n++] = b;
    if (n === bytes.length || (b === 10 && performance.now() - last > 60)) flush();
  }
  return {byte, text, flush};
}
const out = channel('stdout'), err = channel('stderr');
function flushIO() { out.flush(true); err.flush(true); }
function finish(code) { flushIO(); send({type: 'end', code}); }
function fail(error) { flushIO(); send({type: 'fatal', text: errorText(error)}); }
async function unpack(blob) {
  return new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
