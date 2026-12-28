// A notation may mean different things in different lessons. The lesson compiler
// attaches the intended definitions, so search results point to a concrete step.
// Case matters for Greek letters and TeX control sequences, e.g. π vs Π.
const spelling=s=>s.normalize('NFKC').replace(/\s+/g,'').replaceAll('−','-')
  .replace(/\\[A-Za-z]+|[A-Z]+/g,v=>v.startsWith('\\')?v:v.toLowerCase());
const notationIndex=(()=>{
  let data;
  return ()=>{
    if(data)return data;
    const tmp=document.createElement('div');
    const extra={sqrt:'√ 根號',sum:'Σ∑ 求和 總和',prod:'Π∏ 連乘',frac:'分母 分子 分數線 \\tfrac \\dfrac',binom:'組合數 C(n,k)',
      le:'<= \\leq',ge:'>= \\geq',ne:'!= \\neq',Rightarrow:'=> \\Longrightarrow',iff:'<=> \\Leftrightarrow \\Longleftrightarrow',
      land:'&&',lor:'||',bar:'平均數',sigma:'σ',pi:'π',varphi:'φ',phi:'ϕ',varepsilon:'ε \\epsilon',
      varnothing:'∅ \\emptyset',nabla:'倒三角',infty:'無限大',int:'積分號',partial:'偏導數',Pr:'機率 概率'};
    data=MATH.symbols.map(([tex,name,help],i)=>{
      tmp.innerHTML=typeset(tex);
      tmp.querySelector('annotation').remove();
      const plain=tmp.querySelector('.katex-mathml').textContent;
      const synonyms=(tex.match(/\\[a-zA-Z]+/g)||[]).map(cmd=>extra[cmd.slice(1)]||'');
      const match=spelling([tex,plain,name,...synonyms].join(' '));
      return {i,tex,name,help,match,uses:[]}
    });
    for(const k of keys){
      const seen=new Set();
      U[k].steps.forEach((s,n)=>s.terms.forEach(i=>{
        if(!seen.has(i))data[i].uses.push({k,n:n+1});
        seen.add(i)
      }))
    }
    return data
  }
})();
function showSymbols(){
  const data=notationIndex();
  main.innerHTML=hero('符號字典','同一個符號在不同課程可能代表不同概念。先看讀法與用途，再到推導裡看它怎麼算。','數學島 ／ '+data.length+' 筆說明',
    `<a class="button light" href="#guide">${ic('books',17)} 方向速查</a>`)+
    `<div class="filters symbol-filters">
      <label>找符號、讀法或 LaTeX<input type="search" autocomplete="off" id="symbol-query" placeholder="例如 π、檢定力、\\sqrt"></label>
      <label>使用大區<select id="symbol-area"><option value="">全部大區</option>${regions.map(r=>`<option value="${r.id}">${r.id} · ${r.name}</option>`).join('')}</select></label>
      <button id="symbol-clear" class="button light">清除篩選</button>
    </div><div class="symbol-tips">常用符號 ${['π','√','∑','∫','λ','∂','σ','μ'].map(s=>`<button type="button" data-symbol="${s}">${s}</button>`).join('')}</div>
    <div class="project-count"><b id="symbol-count" role="status"></b></div><div id="definitions"></div>`;
  const input=$('#symbol-query'),filter=$('#symbol-area');
  const link=({k,n})=>`<a href="${mathLink(k,'proof',n)}">${k} · ${esc(U[k].title)}　/　第 ${n} 步</a>`;
  function update(){
    const q=spelling(input.value),zone=filter.value;
    let count=0;
    $('#definitions').innerHTML=data.map(({i,tex,name,help,match,uses})=>{
      if(q&&!match.includes(q))return '';
      const hits=zone?uses.filter(({k})=>U[k].area===zone):uses;
      if(!hits.length)return '';
      count++;
      return `<article class="sheet symbol-card" data-definition="${i}">
        <header>${typeset(tex)}<h2>${esc(name)}</h2></header>
        <p>${esc(help)}</p>
        <div class="notation-code"><code>${esc(tex)}</code></div>
        <div class="symbol-uses">
          ${link(hits[0])}
          ${hits.length>1?`<details><summary>再看 ${hits.length-1} 堂</summary><div>${hits.slice(1).map(link).join('')}</div></details>`:''}
        </div>
      </article>`
    }).join('');
    $('#symbol-count').textContent=count?'符合 '+count+' 筆說明':'沒有符合的符號，試試其他讀法或清除篩選。'
  }
  input.oninput=filter.onchange=update;
  all('[data-symbol]').forEach(el=>el.onclick=()=>{input.value=el.dataset.symbol;update()});
  $('#symbol-clear').onclick=()=>{input.value=filter.value='';update();input.focus()};
  update()
}
