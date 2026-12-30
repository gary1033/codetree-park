// Runs only inside an opaque-origin, network-restricted exercise frame.
// The parent holds a private channel. A new frame is used for every width.
(()=>{
  'use strict';
  const nonce = document.currentScript.nonce;
  const allowedTags = new Set(('main section article header footer nav aside address div p h1 h2 h3 h4 h5 h6 '+
    'span strong em b i u small mark code pre br hr a ol ul li dl dt dd label button form input select '+
    'option optgroup fieldset legend output textarea table caption th tr td thead tbody tfoot '+
    'details summary figure figcaption time abbr sub sup blockquote progress meter').split(' '));
  function fragment(html) {
    const template = document.createElement('template');
    template.innerHTML = html;
    const nodes = template.content.querySelectorAll('*');
    if (nodes.length>300) throw Error('預覽最多放 300 個元素。');
    for (const node of nodes) {
      if (!allowedTags.has(node.localName)) throw Error('此教室不提供 <'+node.localName+'>。請分開填寫 HTML、CSS、JS。');
      for (const {name,value} of node.attributes) {
        if (!/^(?:id|class|title|type|value|for|name|scope|role|lang|href|placeholder|checked|selected|disabled|required|hidden|readonly|step|min|max|multiple|size|rows|cols|colspan|rowspan|maxlength|minlength|tabindex|open|data-[\w-]+|aria-[\w-]+)$/.test(name))
          throw Error('此教室不支援 HTML 屬性 '+name+'。樣式請填在 CSS。');
        if (name==='href' && !/^#[\w-]+$/.test(value)) throw Error('預覽只接受 # 開頭的頁內連結。');
      }
      if (node.matches('input') && !['text','number','email','checkbox','radio','range','search','button','submit','reset','date','time'].includes(node.type))
        throw Error('請使用課堂支援的文字、數字或選項欄位。');
    }
    document.body.replaceChildren(template.content);
  }

  // A small, explicit language surface for beginner exercises. Browser APIs perform the actual work.
  const nodes = new Set(('Program ExpressionStatement BlockStatement EmptyStatement VariableDeclaration VariableDeclarator '+
    'Identifier Literal ArrayExpression TemplateLiteral TemplateElement BinaryExpression LogicalExpression '+
    'UnaryExpression UpdateExpression AssignmentExpression MemberExpression CallExpression ConditionalExpression '+
    'IfStatement ArrowFunctionExpression FunctionDeclaration FunctionExpression ReturnStatement').split(' '));
  const members = new Set(('querySelector querySelectorAll getElementById addEventListener textContent className '+
    'classList add remove toggle contains setAttribute getAttribute hasAttribute removeAttribute hidden value valueAsNumber '+
    'checked disabled required target currentTarget type key preventDefault checkValidity focus style color background '+
    'backgroundColor fontSize display fontWeight borderColor length forEach map filter reduce join slice includes '+
    'startsWith endsWith trim split toUpperCase toLowerCase toFixed toString push pop at abs min max ceil floor round '+
    'isNaN isInteger isFinite log warn error').split(' '));
  function checkScript(source,variables) {
    const tree = acorn.parse(source,{ecmaVersion:2022,locations:true});
    const bindings = new Set(['document','console','String','Number','Boolean','Math','undefined','NaN','parseInt','parseFloat']);
    const refs = [];
    function walk(node) {
      if (!node || !node.type) return;
      const line = '第 '+node.loc.start.line+' 行，';
      if (!nodes.has(node.type)||node.async||node.generator||node.regex||node.bigint)
        throw Error(line+'課堂未支援 '+node.type+'。可用基本運算、函式和陣列方法。');
      if (node.type==='VariableDeclarator') bindings.add(node.id.name);
      if (node.params) {
        if (node.id) bindings.add(node.id.name);
        for (const p of node.params) bindings.add(p.name);
      }
      if (node.type==='Identifier') refs.push(node);
      if (node.type==='MemberExpression') {
        const key = node.property;
        if (node.computed ? !(key.type==='Literal' && Number.isInteger(key.value)) : !members.has(key.name))
          throw Error(line+'教室沒有開放這個屬性或方法。請查閱下方支援範圍。');
        walk(node.object);
        return;
      }
      if (node.type==='CallExpression' && node.callee.type==='MemberExpression' &&
          ['setAttribute','removeAttribute'].includes(node.callee.property.name) &&
          !/^(aria-[\w-]+|data-[\w-]+|class|title|hidden|disabled|value)$/.test(node.arguments[0]?.value))
        throw Error(line+'請用固定的 aria、data、class、title 或表單狀態屬性。');
      for (const v of Object.values(node)) {
        if (Array.isArray(v)) v.forEach(walk);
        else if (v && typeof v==='object' && v.type) walk(v);
      }
    }
    walk(tree);
    for (const ref of refs) if (!bindings.has(ref.name)) throw Error('第 '+ref.loc.start.line+' 行，找不到 '+ref.name+'。請檢查拼字、宣告與支援範圍。');
    if (!variables) return source;
    // Change only top-level initializers in a separate test frame. The learner's editor stays intact.
    const declarations = tree.body.filter(n=>n.type==='VariableDeclaration').flatMap(n=>n.declarations);
    const edits = Object.entries(variables).map(([name,value])=>{
      const init = declarations.find(n=>n.id.name===name)?.init;
      if (!init) throw Error('請保留最外層的 '+name+' 宣告與初始值，以便代入其他資料。');
      return {start:init.start,end:init.end,value:JSON.stringify(value)};
    });
    for (const {start,end,value} of edits.sort((a,b)=>b.start-a.start))
      source = source.slice(0,start)+value+source.slice(end);
    return source;
  }
  const clean = s=>s.trim().replace(/\s+/g,' ');
  const rect = el=>el.getBoundingClientRect();
  function verify(tests,index) {
    const checks = [];
    for (const [cmd,selector,...args] of tests) {
      const el = document.querySelector(selector);
      if (cmd!=='count' && cmd!=='visibleList' && !el) throw Error('找不到 '+selector+'。請核對標籤和屬性。');
      const at = start=>args[start+index]??args[start];
      const expect = (ok,description,actual='')=>{
        checks.push({ok,description,actual:ok?'':String(actual).slice(0,140)});
      };
      const equals = (label,value,want)=>expect(value===want,selector+' 的 '+label+' 應為 '+want,value===''?'空白':value);
      switch (cmd) {
        case 'text': {
          const value = clean(el.textContent);
          expect(value===args[0],selector+' 的文字應為 '+(args[0]||'空白'),value||'空白');
          break;
        }
        case 'count': equals('數量',document.querySelectorAll(selector).length,args[0]); break;
        case 'prop': equals(args[0],el[args[0]],args[1]); break;
        case 'attr': equals(args[0],el.getAttribute(args[0]),args[1]); break;
        case 'labelled': expect(Array.from(el.labels||[]).some(l=>clean(l.textContent)===args[0]),selector+' 關聯到「'+args[0]+'」標籤'); break;
        case 'valid':
          el.value = args[0];
          expect(el.checkValidity()===args[1],(args[0]||'空白')+' 應'+(args[1]?'通過':'無法通過')+'欄位驗證');
          break;
        case 'variable': el.style.setProperty(args[0],args[1]); break;
        case 'style': equals(args[0],getComputedStyle(el)[args[0]],at(1)); break;
        case 'width': expect(Math.abs(rect(el).width-at(0))<1,selector+' 外框寬度應為 '+at(0)+'px',rect(el).width+'px'); break;
        case 'heightMin': expect(rect(el).height>=args[0],selector+' 高度至少 '+args[0]+'px',rect(el).height+'px'); break;
        case 'columns': {
          const boxes = Array.from(el.children,rect);
          const count = boxes.filter(b=>Math.min(b.bottom,boxes[0].bottom)-Math.max(b.top,boxes[0].top)>1).length;
          equals('第一列項目數',count,at(0));
          break;
        }
        case 'equal': {
          const widths = Array.from(el.children,n=>rect(n).width);
          expect(widths.length>1 && widths.every(w=>Math.abs(w-widths[0])<1),selector+' 的各項等寬',widths.join('、'));
          break;
        }
        case 'banner': {
          const [a,b,c] = Array.from(el.children,rect);
          expect(a && b && c && Math.abs(a.width-rect(el).width)<1 && Math.abs(b.top-c.top)<1 &&
            b.top>=a.bottom && b.right<=c.left+1 && Math.abs(b.width-c.width)<1,'首項橫跨整列，後兩項平分下一列');
          break;
        }
        case 'fits': {
          const node = selector==='body'?document.documentElement:el;
          expect(node.scrollWidth<=node.clientWidth+1,selector+' 無水平溢出',node.scrollWidth+' / '+node.clientWidth+'px');
          break;
        }
        case 'click': el.click(); break;
        case 'input': case 'change':
          el.value = args[0];el.dispatchEvent(new Event(cmd,{bubbles:true}));
          break;
        case 'visibleList': {
          const values = Array.from(document.querySelectorAll(selector)).filter(n=>n.getClientRects().length && getComputedStyle(n).visibility!=='hidden');
          equals('顯示內容',values.map(n=>clean(n.textContent)).join('|'),args[0]);
          break;
        }
        default: throw Error('找不到檢查方式 '+cmd);
      }
      if (checks.at(-1)?.ok===false) break;
    }
    return checks;
  }
  addEventListener('message',function start(e) {
    if (e.source!==parent || !e.ports[0]) return;
    removeEventListener('message',start);
    const port = e.ports[0], {code,base,tests,index,sample,viewport} = e.data;
    const send = value=>port.postMessage(value);
    let problem = '', messages = 0;
    addEventListener('error',event=>{
      event.preventDefault();
      problem = String(event.message).slice(0,400);
      send({error:problem});
    });
    for (const method of ['log','warn','error']) console[method] = (...items)=>{
      if (++messages<=25) send({log:items.map(v=>String(v).slice(0,180)).join(' ').slice(0,500)});
    };
    document.addEventListener('submit',e=>e.preventDefault());
    document.addEventListener('click',e=>{
      const link = e.target.closest('a[href]');
      if (link) {
        e.preventDefault();
        document.getElementById(link.getAttribute('href').slice(1))?.scrollIntoView();
      }
    });
    try {
      if (tests && innerWidth!==viewport) throw Error('測試畫面尚未完成排版，請再按一次「檢查作品」。');
      fragment(code.html);
      const style = document.createElement('style');
      style.textContent = base+'\n'+code.css;
      document.head.append(style);
      if (sample?.field) {
        const [selector,value] = sample.field;
        const input = document.querySelector(selector);
        if (!input) throw Error('找不到輸入欄位 '+selector+'。');
        input.value = value;
      }
      if (code.js.trim() || sample?.variables) {
        const source = checkScript(code.js,sample?.variables);
        const script = document.createElement('script');
        script.nonce = nonce;
        script.textContent = '(()=>{"use strict";\n'+source+'\n})();';
        document.head.append(script);
        script.remove();
      }
      if (problem) return;
      const checks = tests?verify(tests,index):[];
      if (problem) return;
      const measure = ()=>{
        const first = document.body.firstElementChild;
        send({width:innerWidth, box:first?Math.round(rect(first).width):0,
              tag:first?.localName||'', overflow:document.documentElement.scrollWidth>innerWidth+1});
      };
      if (!tests) {measure();addEventListener('resize',measure);}
      send({checks});
    } catch (error) {send({error:String(error.message).slice(0,400)});}
  });
})();
