
// One disposable Worker per click. SQL text only ever reaches in-memory SQLite.
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const table = (db,sql) => db.exec(sql)[0]?.values || [];
const names = ['rides','guests','sales'];
const getTable = (db,name) => table(db,'SELECT * FROM '+name+' ORDER BY id');
const readCell = value => {
  if (value instanceof Uint8Array) throw Error('課堂表格只顯示數字、文字與 NULL。請把二進位值轉成文字。');
  if (typeof value === 'string' && value.length > 1500) throw Error('單格超過 1,500 字，請縮短結果。');
  if (typeof value === 'number' && (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER))
    throw Error('這個數字超出教室的精確顯示範圍，請用 CAST 轉成文字。');
  return value;
};
function probe(db, key) {
  if (key === 'by_guest') {
    const index = table(db,"PRAGMA index_list('sales')").find(r => r[1] === key);
    if (!index || index[2] || index[4] ||
        !same(table(db,"PRAGMA index_info('by_guest')").map(r=>r[2]), ['guest_id','ride_id']))
      throw Error('請核對 sales 上一般索引 by_guest 的兩個欄位與順序。');
    return;
  }
  const cols = table(db, 'PRAGMA table_info('+key+')');
  const field = key === 'stock' ? 'qty' : 'guest_id';
  if (!same(cols.map(r=>[r[1],r[2].toUpperCase(),r[5]]), [['id','INTEGER',1],[field,'INTEGER',0]]))
    throw Error('請核對 '+key+' 的欄名、順序、整數型別和主鍵。');
  if (getTable(db,key).length) throw Error('請建立空表，試填的資料可以留在自由練習。');
  if (key === 'reservations' && !table(db,'PRAGMA foreign_key_list(reservations)')
        .some(r=>same(r.slice(2,5),['guests','guest_id','id'])))
    throw Error('請確認 guest_id 的外鍵指向 guests(id)。');
  db.run('SAVEPOINT verify_rows');
  try {
    for (const [id,val,ok] of [[1,1,true],[2,2,true],[1,2,false],[3,'NULL',false],[3,0,false],[3,-1,false],[3,99,key==='stock']]) {
      let inserted = false;
      try {
        db.run('INSERT INTO '+key+' VALUES ('+id+','+val+')');
        inserted = db.getRowsModified() === 1;
      } catch (err) {
        if (!/constraint/i.test(err.message)) throw err;
      }
      if (inserted !== ok) throw Error(`試填 (${id}, ${val}) 應該${ok?'成功':'被拒絕'}。請核對欄位限制。`);
    }
  } finally {
    db.run('ROLLBACK TO verify_rows; RELEASE verify_rows');
  }
}
function run(SQL, seed, code, unit, check, explain) {
  const db = new SQL.Database();
  try {
    db.run('PRAGMA hard_heap_limit=33554432; PRAGMA max_page_count=512;'+seed);
    if (check && !unit.write) db.run('PRAGMA query_only=ON');
    const trace = [], results = [];
    let size = 0;
    for (const stmt of db.iterateStatements((explain?'EXPLAIN QUERY PLAN ':'')+code)) {
      if (trace.length >= 24) throw Error('每次最多執行 24 句，請拆開實驗。');
      const verb = (stmt.getSQL().replace(/^(?:\s|;|--[^\n]*|\/\*[\s\S]*?\*\/)*/,'').match(/[a-z]+/i)?.[0]||'').toUpperCase();
      if (explain && trace.length) throw Error('查詢計畫一次只看一個 SELECT。');
      if (check && !unit.write && !['SELECT','WITH','VALUES'].includes(verb))
        throw Error('這一課只驗收查詢，請用 SELECT 或 WITH。');
      const rows = [];
      while (stmt.step()) {
        const row = stmt.get().map(readCell);
        size += JSON.stringify(row).length;
        if (rows.length >= 120 || size > 60000) throw Error('結果太大。請用 LIMIT 取前 120 列以內，並減少欄位或文字長度。');
        rows.push(row);
      }
      const cols = stmt.getColumnNames();
      if (cols.length > 40) throw Error('表格最多顯示 40 欄。');
      if (cols.length) results.push({cols,rows});
      const entry = {verb, count:cols.length?rows.length:null};
      if (unit.sequence && !cols.length) entry.points = table(db,'SELECT points FROM guests ORDER BY id').flat();
      trace.push(entry);
    }
    if (!trace.length) throw Error('請先輸入一個 SQL 敘述。');
    if (check) {
      try { db.run('BEGIN; ROLLBACK;'); }
      catch { throw Error('交易尚未結束。請決定要 COMMIT 或 ROLLBACK。'); }
      if (unit.probe) probe(db,unit.probe);
    }
    const saved = {};
    if (unit.write) {
      for (const name of names) saved[name] = getTable(db,name);
      if (unit.probe && unit.probe !== 'by_guest') saved[unit.probe] = getTable(db,unit.probe);
    }
    return {trace, results, saved};
  } finally {
    db.close();
  }
}
function compare(unit, user, ref) {
  if (unit.sequence) {
    const ops = obj => obj.trace.filter(t=>t.points);
    if (!same(ops(user).map(t=>t.verb), unit.sequence.split(' ')))
      return '請核對交易中各個動作的次序。預期 '+unit.sequence.replaceAll(' ',' → ')+'。';
    const i = ops(user).findIndex((step,i)=>!same(step.points,ops(ref)[i].points));
    if (i>=0) return '第 '+(i+1)+' 個動作後點數不符。請看交易記錄。';
  }
  if (unit.write) {
    for (const name of Object.keys(ref.saved)) {
      if (!same(user.saved[name],ref.saved[name])) return name+' 表的內容不符。請核對異動對象和欄位。';
    }
    if (!unit.result) return '';
  }
  const a = user.results.at(-1), b = ref.results.at(-1);
  if (!a) return '沒有查詢結果，請用 SELECT 輸出。';
  if (a.cols.length !== b.cols.length) return `預期 ${b.cols.length} 欄，目前 ${a.cols.length} 欄。`;
  if (unit.labels && !same(a.cols,b.cols)) return '欄名或順序應為 '+b.cols.join('、')+'。';
  if (a.rows.length !== b.rows.length) return `預期 ${b.rows.length} 列，目前 ${a.rows.length} 列。`;
  if (unit.ordered === false) {
    const sorted = rows => rows.map(r=>JSON.stringify(r)).sort();
    return same(sorted(a.rows),sorted(b.rows))?'':'有資料列的欄位內容或型別不符。列序不影響這題。';
  }
  for (let i=0;i<b.rows.length;i++) {
    const j = b.rows[i].findIndex((v,j)=>!same(v,a.rows[i][j]));
    if (j>=0) return `第 ${i+1} 列第 ${j+1} 欄不符。應為 ${JSON.stringify(b.rows[i][j])}，請核對欄序、列序和數值。`;
  }
  return '';
}
self.onmessage = async ({data}) => {
  try {
    const {wasm, days, unit, code, check, explain} = data;
    const SQL = await initSqlJs({wasmBinary:Uint8Array.from(atob(wasm), c=>c.charCodeAt(0))});
    const reports = days.map(({name,seed}) => {
      try {
        const result = run(SQL,seed,code,unit,check,explain);
        const diff = check ? compare(unit,result,run(SQL,seed,unit.answer,unit,true,false)) : '';
        return {name,result,diff};
      } catch (err) { return {name,error:String(err.message).slice(0,420)}; }
    });
    postMessage({reports});
  } catch (err) {
    postMessage({error:'無法啟動 SQLite。'+err.message});
  }
};
