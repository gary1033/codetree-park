// Shared by the offline batch recorder and the browser worker.
// Only insert at C++ syntax nodes, not by matching punctuation in literals.
// Never re-evaluate a condition, RHS, index or function call for display.
const ctField=(n,f)=>n?.childForFieldName(f);
const ctLine=n=>n.startPosition.row+1;
function ctNames(d){
  if(!d)return [];
  const field=f=>ctField(d,f);
  if(d.type==='identifier'||d.type==='field_identifier')return [d.text];
  if(d.type==='structured_binding_declarator')return d.namedChildren.filter(v=>v.type==='identifier').map(v=>v.text);
  if(d.type==='reference_declarator')return ctNames(d.lastNamedChild);
  if(['init_declarator','pointer_declarator','parenthesized_declarator','array_declarator','function_declarator'].includes(d.type))
    return ctNames(field('declarator')||d.firstNamedChild);
  return []
}
function ctInsert(root,source,{batch=false}={}){
  if(!root||!source||source.length>131072)throw Error('請將單一程式縮短至 131,072 字元內。');
  if(/^\s*#\s*define\s+(?:ctv_step|main)\b/m.test(source))
    throw Error('這份程式使用重新命名入口的巨集，請用一般執行。');
  const scope='::ctv_step::';
  const mods=new Map(),moves=[],marks=new Map();
  let serial=0,entry=0;
  const worker=/\b(?:j?thread|async|pthread_create)\b/.test(source);
  const start=source.search(/(?:^|\n)[ \t]*(?!(?:#|\/\/))[^\n]*?\b(?:j?thread|async|pthread_create)\b/);
  const lastJoin=source.lastIndexOf('.join(');
  let markHold=false;
  // A final join inside a loop only releases the caller after the WHOLE
  // loop, not when the first of several workers finishes.
  let joinAt=lastJoin;
  if(worker&&lastJoin>=0){
    let parent=root.descendantForIndex(lastJoin);
    while(parent&&parent.type!=='function_definition'&&parent.type!=='lambda_expression'){
      if(['for_statement','for_range_loop','while_statement','do_statement'].includes(parent.type))joinAt=parent.endIndex-1;
      parent=parent.parent
    }
  }
  const prefixForJoin=n=>worker&&joinAt>=0&&n.startIndex<=joinAt&&n.endIndex>joinAt&&
     (joinAt===lastJoin?n.text.includes('.join('):n.endIndex===joinAt+1&&['for_statement','for_range_loop','while_statement','do_statement'].includes(n.type))
     ?scope+'resume();':'';
  const unready=new Set();
  // Only direct smart-pointer factories can opt a target into reading.
  const factory=(name,node)=>!worker&&name&&node?.type==='call_expression'&&
    /^(?:std::)?make_(?:shared|unique)\s*</.test(ctField(node,'function')?.text||'')
    ?scope+'factory('+name+');':'';
  const filledArrays=new Set(),unreadInputs=new Set();
  const put=(i,what)=>mods.set(i,(mods.get(i)||'')+' '+what+' ');
  const what=(n,tag,line=ctLine(n))=>{
    marks.set(line,tag);
    return scope+'mark('+line+',"'+tag+'");'
  };
  const bind=(d,literal='',declare=false)=>{
    if(!d)return '';
    let declarator=d;
    if(d.type==='init_declarator')declarator=ctField(d,'declarator');
    if(!declarator||declarator.type==='function_declarator'&&
      (declarator.text.endsWith('()')||declarator.text.includes('...')))return '';
    const ref=declarator.type==='reference_declarator';
    const array=declare&&/^(?:alignas\s*\([^)]*\)\s*)?(?:std::)?array\s*</.test(literal);
    if(array&&declarator.type==='identifier')filledArrays.add(declarator.text);
    // Default-constructed owning container elements have a defined empty state.
    const safeDefault=array&&/array\s*<\s*(?:std::)?(?:vector|deque|list|map|set|string|optional)\b/.test(literal);
    const uninit=declare&&!safeDefault&&d.type!=='init_declarator'&&
      (d.type==='pointer_declarator'||d.type==='array_declarator'||d.type==='identifier'&&
       (/^(?:(?:const|volatile|static)\s+)*(?:(?:std::)?(?:u?int\d+_t|size_t|array)|int|float|long|bool|double|char|unsigned|short|signed|wchar_t)\b/.test(literal)||
       unready.has(ctField(d.parent,'type')?.text?.split('::').at(-1))));
    // A plain declaration need not initialize a scalar. Display '?' initially.
    if(uninit&&declarator.type==='identifier'&&!array)unreadInputs.add(declarator.text);
    return ctNames(declarator).map(k=>factory(k,ctField(d,'value'))+scope+'watch ctv_var'+(++serial)+'{"'+k+'",'+k+',"'+(ref?'&':declare&&/\bstatic\b/.test(literal)?'static':uninit?'?':'')+'"};').join(' ')
  };
  const declared=d=>d.childrenForFieldName('declarator').map(b=>bind(b,d.text,true)).join('');
  const parameters=p=>(p?.namedChildren||[]).map(x=>x.type.includes('parameter_declaration')&&
    !x.text.includes('...')?bind(ctField(x,'declarator')):'').join('');
  const afterAssignment=n=>{
    let notify='';
    const expr=n.firstNamedChild;
    if(expr?.type==='assignment_expression'){
      const left=ctField(expr,'left'),op=ctField(expr,'operator');
      if(left?.type==='identifier'&&op?.text==='=')notify+=scope+'defined('+left.text+');'+factory(left.text,ctField(expr,'right'));
    }else if(expr?.type==='call_expression'){
      const method=ctField(expr,'function'),obj=ctField(method,'argument');
      if(obj?.type==='identifier'&&filledArrays.has(obj.text)&&ctField(method,'field')?.text==='fill')
        notify+=scope+'defined('+obj.text+');';
    }
    if(/^(?:std::)?cin\s*>>/.test(n.text)&&/^(?:(?:std::)?cin)(?:\s*>>\s*\w+)+\s*;$/.test(n.text)){
      notify+='if (std::cin){';
      for(const [,x] of n.text.matchAll(/>>\s*(\w+)/g))notify+=scope+'defined('+x+');';
      notify+='}'
    }
    return notify
  };
  // In a boolean condition the stream can be read once, with its success
  // recorded before short circuiting (including a later range check).
  function inputCondition(node){
    if(!node||unreadInputs.size===0)return;
    if(node.type==='parenthesized_expression')return inputCondition(node.firstNamedChild);
    const op=ctField(node,'operator')?.text;
    if(node.type==='unary_expression'&&op==='!')return inputCondition(ctField(node,'argument'));
    if(node.type!=='binary_expression')return;
    if(op==='&&'||op==='||'){
      inputCondition(ctField(node,'left'));inputCondition(ctField(node,'right'));return
    }
    if(op!=='>>'||!/^(?:std::)?cin(?:\s*>>\s*[a-zA-Z_]\w*)+$/.test(node.text))return;
    const names=[...node.text.matchAll(/>>\s*(\w+)/g)].map(m=>m[1]).filter(k=>unreadInputs.has(k));
    if(!names.length)return;
    put(node.startIndex,scope+'input_ok(static_cast<bool>((');
    put(node.endIndex,')),'+names.join(',')+')')
  }
  function condition(n){
    const clause=ctField(n,'condition');
    const test=clause?.type==='condition_clause'?ctField(clause,'value'):clause;
    if(!test||test.type==='declaration'||test.isMissing||/^\s*if\s*const/.test(n.text))return;
    put(test.startIndex,'('+scope+'branch('+(n.type==='do_statement'?ctLine(test):ctLine(n))+',static_cast<bool>((');
    inputCondition(test);
    put(test.endIndex,'))))');
    marks.set(ctLine(n),'branch')
  }
  // Emit a friend for ordinary data fields without altering object layout.
  // For private members require independent proof of initialization.
  // Exclude local types, functions, bit-fields, pointers and references.
  function structFields(n){
    const name=ctField(n,'name')?.text,body=ctField(n,'body');
    if(!name||!body||!/^[_A-Za-z]\w*$/.test(name)||!['translation_unit','declaration_list'].includes(n.parent?.type))return;
    let visible=n.type==='struct_specifier',code='',slots=0;
    const constructors=body.namedChildren.filter(m=>m.type==='function_definition'&&
      ctField(ctField(m,'declarator'),'declarator')?.text===name);
    const ctorInitializes=key=>constructors.length&&constructors.every(m=>
      m.namedChildren.find(c=>c.type==='field_initializer_list')?.namedChildren.some(c=>c.firstNamedChild?.text===key));
    for(const member of body.namedChildren){
      if(member.type==='access_specifier'){visible=member.text==='public';continue}
      if(member.type!=='field_declaration'||/\b(?:volatile|static|mutable|union|friend)\b/.test(member.text))continue;
      if(member.namedChildren.some(n=>n.type==='bitfield_clause'))continue;
      const type=ctField(member,'type')?.text||'';
      if(!/^(?:(?:std::)?(?:u?int\d+_t|size_t|array|vector|deque|map|optional|string|list|set|string_view)|int|float|long|bool|double|char|unsigned|short|signed|wchar_t)\b/.test(type))continue;
      const fields=member.childrenForFieldName('declarator');
      const inherent=/^(?:std::)?(?:vector|deque|map|optional|string|list|set|string_view)\b/.test(type);
      // A default member initializer belongs only to the preceding declarator.
      // e.g. "int width, sum=0;" initializes sum independently of width.
      const defaults=member.childrenForFieldName('default_value');
      for(const [i,d] of fields.entries()){
        if(d.type!=='field_identifier')continue;
        const end=fields[i+1]?.startIndex??member.endIndex;
        const initialized=inherent||defaults.some(v=>v.startIndex>=d.endIndex&&v.startIndex<end);
        if(!initialized&&!ctorInitializes(d.text)){
          if(!visible||constructors.length)continue;
          unready.add(name)
        }
        if(!/^[_A-Za-z]\w*$/.test(d.text)||++slots>12)continue;
        code+='ctv_dest.field("'+d.text+'",ctv_self.'+d.text+');';
      }
    }
    if(code)put(body.endIndex-1,'friend void ctv_public_fields(const '+name+'& ctv_self, ::ctv_step::snap& ctv_dest){'+code+'}')
  }
  function embedded(n){
    if(!n)return;
    if(n.type==='struct_specifier'||n.type==='class_specifier')structFields(n);
    if(n.type==='lambda_expression'||n.type==='function_definition'){routine(n);return}
    if(n.type==='requires_expression'||n.type==='sizeof_expression'||n.type==='decltype'||n.type==='static_assert_declaration')return;
    for(const child of n.namedChildren)embedded(child)
  }
  function block(n,pre='',exit=false){
    if(!n)return;
    if(n.type!=='compound_statement'){
      put(n.startIndex,'{'+pre);
      statement(n);
      put(n.endIndex,'}');
      return
    }
    if(pre)put(n.startIndex+1,pre);
    for(const c of n.namedChildren)statement(c);
    if(exit)put(n.endIndex,what(n,'scope',n.endPosition.row+1))
  }
  function statement(n){
    const t=n.type;
    if(t==='comment'||t.startsWith('preproc')||n.isMissing)return;
    const line=ctLine(n),body=ctField(n,'body');
    if(t==='compound_statement'){block(n,'',true);return}
    if(t==='if_statement'){
      condition(n);
      embedded(ctField(n,'condition'));
      block(ctField(n,'consequence'));
      const alt=ctField(n,'alternative');
      if(alt)block(alt.lastNamedChild);
      put(n.endIndex,what(n,'merge',n.endPosition.row+1));
      return
    }
    if(t==='for_range_loop'){
      block(body,bind(ctField(n,'declarator'))+what(n,'item'));
      put(n.endIndex,prefixForJoin(n)+what(n,'done',n.endPosition.row+1));return
    }
    if(t==='for_statement'||t==='while_statement'||t==='do_statement'){
      const init=ctField(n,'initializer'),upd=ctField(n,'update');
      // Keep the initial name alive during both tests and updates, including
      // the failed test. Restore its exact lexical extent with an outer block.
      let moved=false;
      if(init?.type==='declaration'&&/^for\s*\(\s*$/.test(source.slice(n.startIndex,init.startIndex))){
        moved=true;
        moves.push([n.startIndex,init.startIndex]);
        embedded(init);
        put(init.endIndex,declared(init)+what(init,'init')+'for(;')
      }
      condition(n);
      if(upd){
        put(upd.startIndex,'(static_cast<void>(');
        put(upd.endIndex,'),'+scope+'mark('+ctLine(upd)+',"advance"))')
      }
      block(body);
      put(n.endIndex,(moved?'}':'')+prefixForJoin(n)+what(n,'done',n.endPosition.row+1));return
    }
    if(t==='try_statement'){
      block(body);
      for(const handler of n.namedChildren.filter(c=>c.type==='catch_clause')){
        block(ctField(handler,'body'),what(handler,'catch'))
      }
      put(n.endIndex,what(n,'scope',n.endPosition.row+1));return
    }
    if(t==='switch_statement'){
      if(body)for(const c of body.namedChildren)if(c.type==='case_statement'){
        for(const part of c.namedChildren)if(part.type.endsWith('_statement'))statement(part)
      }
      put(n.endIndex,what(n,'merge',n.endPosition.row+1));return
    }
    if(['return_statement','break_statement','throw_statement','continue_statement','goto_statement'].includes(t)){
      put(n.startIndex,what(n,t.split('_')[0]));embedded(n);return
    }
    if(t!=='declaration'&&t!=='expression_statement'){embedded(n);return}
    if(worker&&start>=0&&!markHold&&n.startIndex>start&&n.endIndex>start){
      put(n.startIndex,scope+'hold();');markHold=true
    }
    embedded(n);
    const how=/\bcout\s*<</.test(n.text)?'write':/\bcin\s*>>/.test(n.text)?'read':t==='declaration'?'declare':'eval';
    put(n.endIndex,prefixForJoin(n)+
      (t==='declaration'?declared(n):afterAssignment(n))+what(n,how,line));
  }
  function routine(n){
    const f=ctField(n,'declarator'),body=ctField(n,'body');
    if(body?.type!=='compound_statement')return;
    const head=source.slice(n.startIndex,body.startIndex);
    if(/\b(?:constexpr|consteval|constinit)\b/.test(head)||
       /\bco_(?:await|yield|return)\b/.test(body.text)&&n.type!=='function_definition')return;
    const lambda=n.type==='lambda_expression';
    const fun=lambda?f:f?.type==='function_declarator'?f:f?.descendantsOfType('function_declarator')[0];
    if(!lambda&&!fun)return;
    const name=lambda?'lambda L'+ctLine(n):(ctField(fun,'declarator')?.text||'function').replace(/[^a-zA-Z0-9:_~]/g,'').slice(0,50);
    if(name!=='main'&&/\bco_(?:await|yield|return)\b/.test(body.text))return;
    let begin='';
    if(name==='main'){entry++;begin+=scope+'tap ctv_cout;'}
    begin+=scope+'frame ctv_stack("'+name+'",'+(body.endPosition.row+1)+');';
    begin+=parameters(ctField(fun,'parameters'));
    begin+=what(n,'enter');
    block(body,begin)
  }
  embedded(root);
  if(!entry)throw Error('找不到可追蹤的 main 函式，請先按「執行程式」查看編譯訊息。');
  const chars=source.split('');
  for(const [a,b] of moves){
    chars[a]='{';
    for(let i=a+1;i<b;i++)if(chars[i]!=='\n')chars[i]=' '
  }
  let result='';
  for(let i=0;i<=chars.length;i++)result+=(mods.get(i)||'')+(chars[i]||'');
  return {text:result,worker,marks:[...marks],uncertain:root.hasError};
}
export {ctInsert};
