// Deterministic models, independent of the DOM. One instruction is one teaching step.
const Chip = (()=>{
  const bin = (n,size=8)=>n.toString(2).padStart(size,'0');
  const hex = (n,size=2)=>n.toString(16).toUpperCase().padStart(size,'0');
  const signed = n=>n<128?n:n-256;
  const gateNames = ['AND','OR','XOR','NAND','NOR','XNOR'];
  const gate = (op,a,b)=>({AND:a&b,OR:a|b,XOR:a^b,NAND:1-(a&b),NOR:1-(a|b),XNOR:1-(a^b)})[op];
  function truth(ops) {
    return Array.from({length:ops.length===1?4:8},(_,i)=>{
      const input = [...bin(i,ops.length+1)].map(Number);
      const mid = gate(ops[0],input[0],input[1]);
      return {input,mid,out:ops.length===1?mid:gate(ops[1],mid,input[2])};
    });
  }
  const operations = ['ADD','SUB','AND','OR','XOR'];
  function alu(op,a,b) {
    const arithmetic = op==='ADD'||op==='SUB';
    const raw = op==='ADD'?a+b:op==='SUB'?a-b:gate(op,a,b);
    const math = op==='ADD'?signed(a)+signed(b):signed(a)-signed(b);
    const out = raw&255;
    return {out,raw,math:arithmetic?math:null,Z:+(out===0),N:out>>7,
      V:arithmetic?+(math>127||math< -128):null,C:op==='ADD'?+(raw>=256):op==='SUB'?+(a>=b):null};
  }
  function waveform(u,value) {
    const s = {...u.signals,[u.edit]:value};
    let q = 0;
    return Array.from({length:6},(_,i)=>{
      const before = q, d = +s.D[i], en = +s.EN[i], rst = +s.RST[i];
      q = rst?0:en?d:before;
      return {d,en,rst,before,q,reason:rst?'同步清除':en?'寫入 D':'保留前值'};
    });
  }
  function cache(addresses) {
    const slots = [null,null,null,null];
    return addresses.map(addr=>{
      const block = addr>>1, line = block%4, tag = block>>2, old = slots[line];
      slots[line] = block;
      return {addr,block,line,tag,offset:addr%2,old,hit:old===block,slots:slots.slice()};
    });
  }
  function addresses(u,b) {
    if (u.exercise==='conflict') return [0,b,0,b];
    if (u.exercise==='avoid') return [2,b,2,b,3,b+1];
    return [0,b,4,b+4];
  }
  function validate(u,value) {
    const byte = n=>Number.isInteger(n) && n>=0 && n<=255;
    const pair = n=>Array.isArray(value) && value.length===n;
    switch (u.kind) {
      case 'bits': return byte(value);
      case 'gates': return pair(u.starter.length) && value.every(k=>gateNames.includes(k));
      case 'alu': return pair(2) && operations.includes(value[0]) && byte(value[1]);
      case 'register': return typeof value==='string' && /^[01]{6}$/.test(value);
      case 'bytes': return pair(2) && value.every(byte);
      case 'cache': return pair(u.starter.length) && value.every(n=>byte(n)&&n<=31);
      case 'machine': return typeof value==='string' && value.length<=6000;
      default: return false;
    }
  }
  const same = (x,y)=>JSON.stringify(x)===JSON.stringify(y);
  function verify(u,v) {
    if (!validate(u,v)) return '請核對設定範圍。';
    const ans = u.answer;
    switch (u.kind) {
      case 'bits': {
        const diff = ans^v;
        if (diff) return '從右邊數起，先看 b'+Math.log2(diff&-diff)+'。這一格和目標不同。';
        break;
      }
      case 'gates': {
        const target = truth(ans);
        const fail = truth(v).find((row,i)=>row.out!==target[i].out);
        if (fail) return '輸入 '+fail.input.join('')+' 時輸出應為 '+(1-fail.out)+'，目前是 '+fail.out+'。';
        break;
      }
      case 'alu': {
        for (let a=0;a<256;a++) {
          const mine = alu(v[0],a,v[1]), want = alu(ans[0],a,ans[1]);
          if (mine.out!==want.out) return '試試 A = '+a+'。預期結果 '+want.out+'，目前是 '+mine.out+'。';
          if (mine.C!==want.C || mine.V!==want.V) return 'A = '+a+' 時結果相同，但進位或有號溢位的意義不同。請核對指令。';
        }
        break;
      }
      case 'register': {
        const target = waveform(u,ans);
        const index = waveform(u,v).findIndex((row,i)=>row.q!==target[i].q);
        if (index!==-1) return '第 '+(index+1)+' 拍的 Q 應為 '+target[index].q+'。先看清除，再看寫入許可。';
        break;
      }
      case 'bytes': {
        const addr = ans.findIndex((n,i)=>n!==v[i]);
        if (addr!==-1) return '位址 '+addr+' 的位元組還不符。請核對高、低兩組的順序。';
        break;
      }
      case 'cache': {
        const b = v[1];
        if (u.exercise==='neighbor') {
          if (v[0]!==0 || v[2]!==4 || new Set(v).size!==4) return '請依序從 0 和 4 出發，四個位址都要不同。';
        } else if (b%2 || v[0]===b || !same(addresses(u,b),v)) return '請核對 B 是不同的偶數位址，以及讀取順序。';
        const target = cache(ans);
        const first = cache(v).findIndex((step,i)=>step.hit!==target[i].hit);
        if (first>=0) return '第 '+(first+1)+' 次讀取應該'+(target[first].hit?'命中':'未命中')+'。比較區塊和列號。';
        break;
      }
      case 'machine': throw Error('指令題需使用測資。');
    }
    return '';
  }

  function number(raw,max) {
    if (!/^(?:[0-9]+|0x[0-9a-f]+|0b[01]+)$/i.test(raw) || +raw>max)
      throw Error('請填 0 至 '+max+' 的整數，支援十進位、0x 或 0b。');
    return +raw;
  }
  function compile(code) {
    const program = [], labels = new Map();
    for (const [i,line] of code.split('\n').entries()) {
      const at = '第 '+(i+1)+' 行，';
      let text = line.split(';')[0].trim().toUpperCase();
      const label = /^([A-Z_][A-Z0-9_]*):/.exec(text);
      if (label) {
        if (labels.has(label[1])) throw Error(at+'標籤重複 '+label[1]+'。');
        labels.set(label[1],program.length);
        text = text.slice(label[0].length).trim();
      }
      if (!text) continue;
      if (program.length>=64) throw Error('程式超過 64 條指令。');
      const [op,arg,extra] = text.split(/\s+/);
      if (!['LDI','LDA','STA','ADDI','SUBI','ADD','SUB','ANDI','ORI','XORI','JMP','JZ','JNZ','OUT','HALT'].includes(op))
        throw Error(at+'不認識 '+op+'，請看指令速查。');
      if (extra || (['OUT','HALT'].includes(op)?arg:!arg)) throw Error(at+op+' 的參數數量不對。');
      program.push({op,arg,line:i+1,text});
    }
    if (!program.length) throw Error('請先輸入指令。');
    for (const row of program) {
      const {arg,op,line} = row;
      if (!arg) continue;
      try {
        if (op[0]==='J') {
          if (labels.has(arg)) row.n=labels.get(arg);
          else if (/^[A-Z_]/.test(arg)) throw Error('找不到標籤 '+arg+'。');
          else row.n=number(arg,63);
          if (row.n>=program.length) throw Error('跳轉目標沒有指令。');
        } else {
          row.n=number(arg,['LDA','STA','ADD','SUB'].includes(op)?31:255);
        }
      } catch (error) {throw Error('第 '+line+' 行，'+error.message);}
    }
    return program;
  }
  function execute(program,data) {
    if (data.length>32 || data.some(n=>!Number.isInteger(n)||n<0||n>255)) throw Error('資料區最多填 32 個位元組。');
    const mem = Array(32).fill(0), output = [], frames = [];
    mem.splice(0,data.length,...data);
    let a=0, pc=0, halted=false, error='';
    const push = (last,why,addr=null)=>frames.push({a,pc,last,why,addr,halted,mem:mem.slice(),output:output.slice()});
    push(null,'初始 A=0，PC=0。下方箭頭標出下一條指令。');
    for (let step=0; step<256 && !halted; step++) {
      const inst = program[pc];
      if (!inst) {error='PC 超出指令區。請在結尾加入 HALT。';break;}
      const {op,n} = inst, last=pc;
      let why, addr=null;
      pc++;
      switch (op) {
        case 'LDI': a=n; why='把常數 '+n+' 放入 A。'; break;
        case 'LDA': a=mem[n];addr=n;why='從 M['+n+'] 讀出 '+a+'，放入 A。';break;
        case 'STA': why='將 A 寫入 M['+n+']，由 '+mem[n]+' 變成 '+a+'。';addr=n;mem[n]=a;break;
        case 'ADDI':case 'SUBI':case 'ADD':case 'SUB':case 'ANDI':case 'ORI':case 'XORI': {
          const immediate=op.endsWith('I'), command=immediate?op.slice(0,-1):op;
          if (!immediate) addr=n;
          const b = immediate?n:mem[n], result=alu(command,a,b);
          why=`${a} ${command} ${b} → ${result.out}${result.raw===result.out?'':'（保留低八位）'}。`;
          a=result.out;
          break;
        }
        case 'JMP':case 'JZ':case 'JNZ': {
          const jump=op==='JMP' || (op==='JZ'?a===0:a!==0);
          if (jump) pc=n;
          why='A = '+a+'，'+(jump?'跳至 PC '+n:'未跳轉，前進到 PC '+pc)+'。';break;
        }
        case 'OUT':output.push(a);why='輸出 '+a+'，A 保持不變。';break;
        case 'HALT':pc=last;halted=true;why='執行 HALT，處理器停在這裡。';break;
      }
      push(last,why,addr);
    }
    if (!halted && !error) error='已達 256 步，尚未停機。請檢查跳轉條件與計數器。';
    return {program,frames,error};
  }
  function verifyProgram(u,program) {
    return u.cases.map(c=>{
      const run=execute(program,c.data), final=run.frames.at(-1);
      let diff=run.error;
      if (!diff && !same(c.output,final.output)) diff='輸出應為 '+(c.output.join('、')||'空白')+'，目前為 '+(final.output.join('、')||'空白')+'。';
      for (const [addr,want] of Object.entries(c.memory)) {
        if (!diff && final.mem[addr]!==want) diff=`M[${addr}] 應為 ${want}，目前為 ${final.mem[addr]}。`;
      }
      return {diff,steps:run.frames.length-1};
    });
  }
  return {bin,hex,signed,gateNames,truth,operations,alu,waveform,cache,addresses,validate,verify,
          number,compile,execute,verifyProgram};
})();
