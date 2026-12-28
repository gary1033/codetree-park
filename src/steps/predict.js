// Ask about a concrete next observation. Answers always come from the
// selected run, not from an approximate evaluator or from another test case.
const StepPredict=(()=>{
  const {identifier:ident,summary,shorten}=StepModel;
  const clean=x=>x!==undefined&&x!==null&&!/[⋯…]|^<|^〈|^[?.]+$|\.\.\./.test(String(x))&&String(x).length<=56;
  const oneLine=s=>s.replace(/\n/g,'↵').replace(/\t/g,'⇥');
  const hashed=text=>Array.from(text).reduce((a,c)=>(a*33+c.charCodeAt(0))>>>0,5381);
  function choices(v){
    const p=v.point;
    if(!p.i||p.hint==='held')return;
    const at='第 '+p.line+' 行';
    const made=(kind,question,actual,others,why)=>{
      const numeric=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;
      const equivalent=s=>s===actual||kind==='value'&&numeric.test(s)&&numeric.test(actual)&&Number(s)===Number(actual);
      const alternatives=[...new Set(others.filter(clean).map(String))].filter(s=>!equivalent(s)).slice(0,2);
      if(!alternatives.length||!actual||actual.length>70)return;
      alternatives.splice(hashed(question+actual+p.i)%(alternatives.length+1),0,actual);
      return {i:p.i,line:p.line,kind,question,actual,options:alternatives,why}
    };
    if(['true','false'].includes(p.kind)){
      const ans=p.kind==='true'?'成立':'不成立';
      return made('branch',at+' 的判斷式這次會成立嗎？',ans,['成立','不成立'],StepExplain.story(v).why)
    }
    if(v.added&&v.added.trim()&&v.added.length<55){
      const printed=oneLine(v.added.replace(/\n$/,''));
      const other=[...new Set([...v.old.values()].map(b=>summary(b.obj)))].reverse();
      return made('output',at+' 會追加哪段輸出？',printed,[...other,'不會新增輸出','0','1'],
        '這次新增「'+printed+'」。原先已印出的內容會保留，↵ 表示中間還有換行。')
    }
    for(const b of v.changes){
      if(b.serial>1||b.change==='inner')continue;
      const obj=b.obj,was=b.was?.obj;
      const who=(v.point.stack.length>1?b.owner+' 裡的 ':'')+b.who;
      const alias=v.groups.get(b.id).names.filter(x=>x.key!==b.key);
      if(b.change==='new'&&alias.length&&(b.flag==='&'||!bluePark&&obj[2].length)){
        const target=alias[0];
        const other=(b.owner!==target.owner?target.owner+' 裡的 ':'')+target.who;
        return made('same',at+' 執行到這個停點，'+who+' 和 '+other+' 指向哪裡？',
          '同一個物件',['各自獨立的物件','兩個名字都消失'],
          '沿著連線找，兩個名稱都連到 '+ident(b.id)+'。判斷共用要看物件編號，只比較內容並不足夠。')
      }
      const raw=obj[1],before=was?.[1];
      if(!raw||raw===before||!clean(raw))continue;
      const size=/^(?:size = )?(\d+)(?: 項| \/ cap = \d+)$/.exec(raw);
      const plainType=/^(?:int|long|long long|long unsigned int|unsigned|unsigned int|double|float|bool|str|char|string|short|size_t)$/;
      if(!size&&!plainType.test(obj[0]))continue;
      const actual=size?size[1]:oneLine(raw);
      const seen=[...v.old.values()].filter(x=>x.obj?.[0]===obj[0]).map(x=>x.obj[1]);
      let opts=[];
      if(size||/^-?\d+$/.test(actual)&&Number.isSafeInteger(+actual)){
        const n=+actual;
        opts=[size?parseInt(before):before,...(size?[]:seen),n+1,n===0?2:n-1,0].filter(x=>/^-?\d+$/.test(String(x))&&(!size||+x>=0))
      }else if(obj[0]==='bool')opts=bluePark?['true','false']:['True','False'];
      else if(/^(?:float|double)$/.test(obj[0]))opts=[before,...seen,'0','1','2'];
      else opts=[before,...seen,'尚未出現','0','1'];
      const question=at+' 這一步之後，'+who+(size?' 有幾項？':' 的值是什麼？');
      const why=(was?'前一步是 '+summary(was)+'。':'這次才出現在圖上。')+
        '此時 '+b.who+' 連到 '+ident(b.id)+'，'+(size?'包含 '+actual+' 項':'顯示為 '+actual)+'。';
      const q=made('value',question,actual,opts,why);
      if(q)return q
    }
  }
  function select(model,i){
    const end=model.events.length;
    for(let n=1;n<end;n++){
      const k=(i+n)%end;
      if(!k)continue;
      const q=choices(model.view(k));
      if(q)return q
    }
    if(i>0)return choices(model.view(i))
  }
  return {choices,select}
})();
