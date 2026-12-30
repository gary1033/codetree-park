// Appended to simulator.js by studios_check.py. No browser or installed JS packages needed.
const assert = require('node:assert/strict');
const units = JSON.parse(require('node:fs').readFileSync(0,'utf8'));
const {alu,truth,cache,compile,execute,waveform} = Chip;
for (const u of Object.values(units)) {
  assert(Chip.validate(u,u.answer) && Chip.validate(u,u.starter),u.id);
  if (u.kind==='machine') {
    assert(Chip.verifyProgram(u,compile(u.answer)).every(test=>!test.diff),u.id);
    assert(Chip.verifyProgram(u,compile(u.starter)).some(test=>test.diff),u.id);
  } else {
    assert.equal(Chip.verify(u,u.answer),'',u.id);
    assert(Chip.verify(u,u.starter),u.id);
  }
}
// Derive overflow from sign-bit transitions, independently of the model's signed sum.
for (let a=0;a<256;a++) {
  assert.equal(Chip.signed(a),new Int8Array([a])[0]);
  for (let b=0;b<256;b++) {
    for (const [op,raw] of [['ADD',a+b],['SUB',a-b],['AND',a&b],['OR',a|b],['XOR',a^b]]) {
      const r=alu(op,a,b), v=new Uint8Array([raw])[0];
      assert.equal(r.out,v);
      assert.equal(r.Z,Number(v===0));
      assert.equal(r.N,Number(v>=128));
      const sum=op==='ADD', sub=op==='SUB';
      assert.equal(r.C,sum?Number(raw>255):sub?Number(raw>=0):null);
      assert.equal(r.V,sum?((~(a^b)&(a^v)&128)>>>7):sub?(((a^b)&(a^v)&128)>>>7):null);
    }
  }
}
for (const [op,pattern] of Object.entries({AND:'0001',OR:'0111',XOR:'0110',NAND:'1110',NOR:'1000',XNOR:'1001'})) {
  assert.equal(truth([op]).map(r=>r.out).join(''),pattern);
}
for (const {input:[a,b,c],out} of truth(units.H15.answer)) assert.equal(out,Number(Boolean((a||b)&&c)));
for (const [id,seq] of Object.entries({H21:'101101',H22:'111100',H23:'101101',H24:'110011',H25:'011011'})) {
  const u=units[id];
  assert.equal(waveform(u,u.answer).map(row=>row.q).join(''),seq,id);
  for (let n=0;n<64;n++) {
    const data=n.toString(2).padStart(6,'0');
    const signals={...u.signals,[u.edit]:data};
    let q=0;
    const output=[];
    for (let i=0;i<6;i++) {
      if (signals.EN[i]==='1') q=Number(signals.D[i]);
      if (signals.RST[i]==='1') q=0;
      output.push(q);
    }
    assert.equal(Chip.verify(u,data)==='',output.join('')===seq,id);
  }
}
assert.equal(Buffer.from(units.H26.answer).readUInt16LE(0),0x1234);
assert.equal(Buffer.from(units.H27.answer).readUInt16BE(0),0x02A0);
for (let a=0;a<32;a++) for (let b=0;b<32;b++) {
  const [x,y,z]=cache([a,b,a]);
  assert(!x.hit);
  assert.equal(y.hit,Math.floor(a/2)===Math.floor(b/2));
  assert.equal(z.hit,y.hit||Math.floor((a%8)/2)!==Math.floor((b%8)/2));
}
const program = id => compile(units[id].answer);
function finish(code,initial,output) {
  const run=execute(code,initial), end=run.frames.at(-1);
  assert.equal(run.error,'');
  assert(end.halted);
  assert.deepEqual(end.output,output);
  assert.deepEqual(run.frames[0].mem.slice(0,initial.length),initial);
  return end;
}
for (const id of ['H32','H35','H36','H38']) {
  const asm=program(id);
  for (let n=0;n<256;n++) {
    const result={H32:n,H35:128+n%16,H36:Number(n!==0),H38:n%2?10:20}[id];
    const end=finish(asm,[n],[result]);
    if (id==='H35') assert.equal(end.mem[1],result);
  }
}
const times=program('H39');
for (let n=0;n<=6;n++) {
  finish(program('H37'),[n],Array.from({length:n},(_,i)=>n-i));
  for (let price=0;price<256;price++) {
    const result=n*price%256;
    const end=finish(times,[n,price,73],[result]);
    assert.equal(end.mem[0],0);
    assert.equal(end.mem[2],result);
  }
}
for (let n=0;n<=15;n++) {
  const result=n*(n+1)/2;
  const end=finish(program('H40'),[n,255],[result]);
  assert.deepEqual(end.mem.slice(0,2),[0,result]);
}
for (const input of ['','LDA 32','LDI 256','JMP missing','JZ 4\nHALT','A: OUT\nA: HALT','OUT 1','OUT\n'.repeat(65)]) {
  assert.throws(()=>compile(input));
}
assert.match(execute(compile('loop: JMP loop'),[]).error,/256/);
assert.match(execute(compile('OUT'),[]).error,/HALT/);
console.log('OK 327680 ALU operations, truth tables, 320 waveforms, 1024 cache pairs and machine boundary tests.');
