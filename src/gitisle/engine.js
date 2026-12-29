// A deliberately small, deterministic Git model for one-line UTF-8 practice files.
// All snapshots are plain data. Only this reducer can change them. It never starts a shell.
const GitLab=(()=>{
  const own=(o,k)=>Object.hasOwn(o,k);
  const names=(...sets)=>[...new Set(sets.flatMap(s=>Object.keys(s)))].sort();
  const changes=(a,b)=>names(a,b).filter(k=>a[k]!==b[k]);
  const node=(s,id)=>s.nodes[id-1];
  const head=s=>s.branch?s.branches[s.branch]:0;
  const tree=(s,id=head(s))=>node(s,id)?.tree||{};
  const start=()=>({branch:'',branches:{},tags:{},nodes:[],index:{},work:{},
    pending:null,stash:[],remote:null,tracking:{},upstream:{}});
  const fail=message=>{throw new Error(message)};
  const require=(test,message)=>{if(!test)fail(message)};
  const pathOK=p=>typeof p==='string'&&/^(?:\.gitignore|[\p{L}\d_][\p{L}\d_.-]{0,39})$/u.test(p)
    &&!own(Object.prototype,p)&&!p.endsWith('.');
  const refOK=n=>typeof n==='string'&&/^[a-zA-Z0-9][\w./-]{0,39}$/.test(n)
    &&!/(?:\.\.|\/\/|\/\.|[/.]$|\.lock$|^HEAD$|^origin\/|^C\d+$)/.test(n)&&!own(Object.prototype,n);
  function put(files,path,text){
    if(text===undefined)delete files[path];
    else files[path]=text
  }
  function ignored(s,k){
    if(own(s.index,k)||s.pending?.unresolved.includes(k))return false;
    const rule=s.work['.gitignore'];
    return !!rule&&(rule===k||rule.startsWith('*.')&&k.endsWith(rule.slice(1)))
  }
  function ancestors(s,ids){
    const visited=new Set(),todo=ids.slice();
    while(todo.length){
      const id=todo.pop();
      if(!id||visited.has(id))continue;
      visited.add(id);todo.push(...node(s,id).parents)
    }
    return [...visited].sort((a,b)=>b-a)
  }
  const before=(s,a,b)=>!a||ancestors(s,[b]).includes(a);
  const visible=s=>ancestors(s,[...Object.values(s.branches),...Object.values(s.tracking),
    ...Object.values(s.tags).map(t=>t.id)]);
  function labels(s,id){
    return [...Object.keys(s.branches).filter(k=>s.branches[k]===id).map(k=>k===s.branch?'HEAD → '+k:k),
      ...Object.keys(s.tracking).filter(k=>s.tracking[k]===id).map(k=>'origin/'+k),
      ...Object.keys(s.tags).filter(k=>s.tags[k].id===id).map(k=>'tag: '+k)]
  }
  // The terminal reads downwards from newest to oldest. Each open column
  // waits for its next parent. The clickable railway uses the same parent IDs.
  function logText(s,ids,graph){
    const lanes=[],lines=[];
    function place(id){
      const slot=lanes.indexOf(0);
      if(slot<0)return lanes.push(id)-1;
      lanes[slot]=id;return slot
    }
    for(const [i,id] of ids.entries()){
      const n=node(s,id),refs=labels(s,id);
      const info='C'+id+(refs.length?' ('+refs.join(', ')+')':'')+' '+n.message;
      if(!graph){lines.push(info);continue}
      let here=lanes.indexOf(id);
      if(here<0)here=place(id);
      lines.push(lanes.map((v,k)=>k===here?'* ':v?'| ':'  ').join('')+info);
      if(i===ids.length-1)break;
      lanes[here]=0;
      const turns=[];
      for(const [index,parent] of n.parents.entries()){
        let dest=lanes.indexOf(parent);
        const existing=dest>=0;
        if(dest<0){
          if(!index){lanes[here]=parent;dest=here}
          else dest=place(parent)
        }
        if(dest!==here)turns.push({dest,existing})
      }
      if(turns.length){
        const links=lanes.flatMap(v=>[v?'|':' ',' ']);
        for(const {dest,existing} of turns){
          const dir=Math.sign(dest-here);
          for(let j=here*2+dir;j!==dest*2;j+=dir){
            links[j]=j===here*2+dir?(dir>0?'\\':'/'):links[j]==='|'?'+':'-'
          }
          if(!existing)links[dest*2]=' '
        }
        lines.push(links.join('').trimEnd())
      }
      while(lanes.length&&!lanes.at(-1))lanes.pop()
    }
    return lines.join('\n')
  }
  function resolve(s,ref){
    const m=ref.match(/^([^~]+)(?:~(\d*))?$/);
    require(m,'這裡可以用 HEAD、HEAD~1、分支、標籤或圖中的提交編號。');
    const name=m[1];
    let id=name==='HEAD'?head(s):own(s.branches,name)?s.branches[name]:
      name.startsWith('origin/')&&own(s.tracking,name.slice(7))?s.tracking[name.slice(7)]:
      own(s.tags,name)?s.tags[name].id:/^C\d+$/.test(name)&&visible(s).includes(+name.slice(1))?+name.slice(1):0;
    let remaining=m[2]===undefined?0:Number(m[2]||1);
    while(id&&remaining-->0)id=node(s,id).parents[0];
    require(id,'找不到版本「'+ref+'」。先用 git log --oneline --all 查看有哪些提交。');
    return id
  }
  function append(s,files,message,parents){
    require(s.nodes.length<80,'這個練習庫已有 80 筆提交。請另開一個練習情境。');
    const id=s.nodes.length+1;
    s.nodes.push({id,message,parents:parents.filter(Boolean),tree:{...files}});
    return id
  }
  function commit(s,message,parents){
    const id=append(s,s.index,message,parents);
    s.branches[s.branch]=id;s.pending=null;
    return id
  }
  function clean(s){
    require(!s.pending,'合併還沒完成。請解決衝突後提交，或使用 git merge --abort。');
    require(!changes(tree(s),s.index).length&&Object.keys(s.index).every(k=>s.work[k]===s.index[k]),
      '練習站要求先提交或收起已追蹤檔案的變更。可先用 git status 檢查。')
  }
  function checkout(s,files){
    for(const path of Object.keys(files)){
      require(!own(s.work,path)||own(s.index,path),'未追蹤的 '+path+' 會被覆蓋。練習站已保留原檔。')
    }
    for(const k of Object.keys(s.index))delete s.work[k];
    s.index={...files};Object.assign(s.work,files)
  }
  function advance(s,id){
    checkout(s,tree(s,id));s.branches[s.branch]=id
  }
  // A three-way merge at file granularity: each exercise file holds a single line.
  function combine(base,ours,theirs){
    const files={...ours},conflicts=[];
    for(const k of changes(base,theirs)){
      if(ours[k]===base[k])put(files,k,theirs[k]);
      else if(theirs[k]!==ours[k])conflicts.push(k)
    }
    return {files,conflicts}
  }
  function delta(base,ours,theirs){
    const {files,conflicts}=combine(base,ours,theirs);
    require(!conflicts.length,'套用會產生衝突。練習站只示範無衝突的重播，已保留原狀。');
    return files
  }
  function diff(a,b,paths=changes(a,b)){
    return paths.filter(k=>a[k]!==b[k]).map(k=>[
      '--- '+(own(a,k)?'a/'+k:'/dev/null'),'+++ '+(own(b,k)?'b/'+k:'/dev/null'),
      ...(own(a,k)?['-'+a[k]]:[]),...(own(b,k)?['+'+b[k]]:[])
    ].join('\n')).join('\n')
  }
  function codes(s,path){
    if(s.pending?.unresolved.includes(path))return own(tree(s),path)?'UU':'AA';
    const prior=tree(s)[path],index=s.index[path],work=s.work[path];
    const change=(old,val)=>old===val?' ':val===undefined?'D':old===undefined?'A':'M';
    const flags=change(prior,index)+(index===undefined?' ':change(index,work));
    const untracked=index===undefined&&work!==undefined&&!ignored(s,path);
    return [flags.trim()?flags:'',untracked?'??':''].filter(Boolean).join('\n')
  }
  function report(s,short){
    const rows=names(tree(s),s.index,s.work).flatMap(k=>codes(s,k).split('\n').filter(Boolean).map(flags=>[flags,k]));
    if(short)return rows.map(([flags,k])=>flags+' '+k).join('\n');
    const lines=['On branch '+s.branch];
    if(!head(s))lines.push('No commits yet');
    if(s.pending)lines.push(s.pending.unresolved.length?'You have unmerged paths.':'All conflicts fixed but you are still merging.');
    const desc={A:'new file: ',M:'modified: ',D:'deleted: '};
    function section(title,select,describe){
      const list=rows.filter(([f])=>select(f)).map(([f,k])=>'  '+describe(f)+k);
      if(list.length)lines.push(title,...list)
    }
    section('Changes to be committed:',f=>!!desc[f[0]]&&f!=='AA',f=>desc[f[0]]);
    section('Changes not staged for commit:',f=>!!desc[f[1]]&&f!=='AA',f=>desc[f[1]]);
    section('Unmerged paths:',f=>f==='UU'||f==='AA',f=>f==='AA'?'both added: ':'both modified: ');
    section('Untracked files:',f=>f==='??',()=>'');
    if(!rows.length&&!s.pending)lines.push(head(s)?'nothing to commit, working tree clean':'nothing to commit');
    return lines.join('\n')
  }
  function parse(raw){
    require(typeof raw==='string'&&raw.trim()&&raw.length<=256&&!/[\r\n\0]/.test(raw),'一次輸入一行 Git 指令，上限 256 個字元。');
    const words=[];
    let word='',quote='',begun=false;
    for(const c of raw.trim()){
      if(quote){
        if(c===quote)quote='';
        else word+=c
      }else if(c==='"'||c==="'"){quote=c;begun=true}
      else if(/\s/.test(c)){
        if(begun)words.push(word);
        word='';begun=false
      }else{
        require(!/[;&|<>`]/.test(c),'練習站只接受單一 Git 指令，不執行其他命令。');
        word+=c;begun=true
      }
    }
    require(!quote,'引號還沒成對，請補上另一邊。');
    if(begun)words.push(word);
    require(words.shift()==='git'&&words.length,'請以 git 開頭，例如 git status。修改檔案請用編輯器。');
    const verb=words.shift();
    const usage='這個練習站尚未支援這種寫法。請查看「指令速查」提供的格式。';
    const take=(...flags)=>{
      const i=words.findIndex(w=>flags.includes(w));
      if(i<0)return false;
      words.splice(i,1);return true
    };
    const message=()=>{
      const i=words.findIndex(w=>w==='-m'||w==='--message');
      require(i>=0&&words[i+1]?.trim(),'請在 -m 後加上訊息，例如 git commit -m "補上入園地點"。');
      return words.splice(i,2)[1].trim()
    };
    const count=n=>require(words.length===n,usage);
    const paths=()=>{
      if(words[0]==='--')words.shift();
      require(words.length>0&&words.every(pathOK), '請指定練習站中的檔名，例如 park.txt。');
      return [...new Set(words)].sort()
    };
    switch(verb){
      case 'init':
        if(!words.length)return ['init','main'];
        if(words.length===1&&words[0].startsWith('--initial-branch='))return ['init',words[0].split('=').slice(1).join('=')];
        count(2);require(['-b','--initial-branch'].includes(words[0]),usage);return ['init',words[1]];
      case 'clone':require(words.join(' ')==='../park.git .','模擬倉庫的路徑固定為 ../park.git，請使用 git clone ../park.git .');return ['clone'];
      case 'status':{const short=take('-s','--short');count(0);return [short?'short':'status']}
      case 'add':
        if(words.length===1&&['.','-A','--all'].includes(words[0]))return ['addAll'];
        return ['add',...paths()];
      case 'rm':require(take('--cached'),usage);return ['untrack',...paths()];
      case 'commit':{const msg=message(),amend=take('--amend');count(0);return [amend?'amend':'commit',msg]}
      case 'diff':{
        const staged=take('--staged','--cached');
        require(words.length<=(staged?1:2)&&!words.some(w=>w.startsWith('-')),usage);
        return [staged?'staged':'diff',...words]
      }
      case 'log':{
        const graph=take('--graph'),all=take('--all');
        take('--oneline');take('--decorate');
        if(words[0]==='-n'&&words.length===2)words.splice(0,2,'-'+words[1]);
        require(!words.length||words.length===1&&/^-[1-9]\d?$/.test(words[0]),usage);
        return ['log',all,graph,words.length?-Number(words[0]):0]
      }
      case 'show':require(words.length<=1,usage);return ['show',words[0]||'HEAD'];
      case 'restore':{
        const staged=take('--staged','-S');
        const source=words[0]?.startsWith('--source=')?words.shift().slice(9):'';
        return [staged?'unstage':'restore',source,...paths()]
      }
      case 'branch':
        if(!words.length)return ['branches'];
        if(words[0]==='--show-current'){count(1);return ['current']}
        count(1);return ['branch',words[0]];
      case 'switch':case 'checkout':{
        const create=verb==='switch'?take('-c','--create'):take('-b');
        count(1);return [create?'create':'switch',words[0]]
      }
      case 'merge':{
        if(words[0]==='--abort'){count(1);return ['abort']}
        const ff=take('--ff-only');count(1);return ['merge',words[0],ff]
      }
      case 'remote':require(words.length===1&&words[0]==='-v',usage);return ['remote'];
      case 'fetch':require(words.length<=1&&(!words.length||words[0]==='origin'),usage);return ['fetch'];
      case 'pull':require(take('--ff-only')&&words.length===2&&words[0]==='origin',usage);return ['pull',words[1]];
      case 'push':{
        const upstream=take('-u','--set-upstream');
        require(words.length===2&&words[0]==='origin',usage);return ['push',words[1],upstream]
      }
      case 'stash':
        if(!words.length)return ['stash',''];
        if(words[0]==='push'){words.shift();const msg=words.length?message():'';count(0);return ['stash',msg]}
        count(1);require(['pop','list'].includes(words[0]),usage);return [words[0]];
      case 'revert':take('--no-edit');count(1);return ['revert',words[0]];
      case 'cherry-pick':case 'rebase':count(1);return [verb,words[0]];
      case 'tag':{
        if(!words.length)return ['tags'];
        const annotation=take('-a','--annotate')?message():'';
        count(1);return ['tag',words[0],annotation]
      }
      default:fail(usage)
    }
  }

  function apply(s,op){
    const [kind,a,b]=op;
    const result=(output,note='',status='ok')=>({output,note,status});
    const needHead=()=>require(head(s),'目前還沒有提交。先加入檔案，再用 git commit -m "訊息" 建立第一版。');
    const connected=()=>require(s.remote,'尚未連到模擬遠端。請從「團隊專案」情境開始。');
    const newRef=k=>require(refOK(k)&&!own(s.branches,k)&&!own(s.tags,k),'名稱已存在或超出練習站支援的範圍，請換個名稱。');
    const changed=()=>changes(tree(s),s.index);
    const unpublished=()=>require(!s.remote||!Object.values(s.remote.refs).some(id=>before(s,head(s),id)),
      '這筆提交已經分享出去。練習站不改寫已推送的歷史，請考慮新增更正提交。');
    function edit(path,text){
      require(pathOK(path),'請使用單一檔名，例如 map.txt。練習站不支援子目錄。');
      require(typeof text==='string'&&text.trim()&&text.length<=160&&!/[\r\n\0]/.test(text),'請填入一行非空白的文字，最多 160 字，並移除衝突標記。');
      require(path!=='.gitignore'||pathOK(text)||/^\*\.[a-zA-Z0-9]+$/.test(text),'此處只模擬一條檔名或副檔名規則，例如 *.log。');
      require(own(s.work,path)||Object.keys(s.work).length<16,'一次最多練習 16 份檔案。');
      s.work[path]=text;
      return result('已儲存 '+path+'　'+text,'只有工作目錄改變。')
    }
    if(kind==='edit')return edit(a,b);
    if(kind==='init'){
      require(!s.branch,'練習庫已初始化。請用 git status 看目前的狀態。');
      newRef(a);s.branch=a;s.branches[a]=0;
      return result('Initialized empty Git repository','目前在 '+a+'，還沒有任何提交。')
    }
    if(kind==='clone'){
      require(!s.branch&&!Object.keys(s.work).length,'這個資料夾已有內容，請在空白情境練習 clone。');
      const id=append(s,{'park.txt':'星光樂園','time.txt':'09:00'},'建立共享園區資料',[]);
      s.branch='main';s.remote={refs:{main:id},tags:{}};
      s.tracking.main=id;s.upstream.main='origin/main';advance(s,id);
      return result("Cloning into '.'... done.",'已在練習庫建立 main 與 origin/main。')
    }
    require(s.branch,'還沒有版本庫。請先用 git init -b main 初始化目前的資料夾。');
    if(kind==='peer'){
      connected();
      const base=s.remote.refs.main;
      s.remote.refs.main=append(s,{...tree(s,base),[a]:b},'隊友更新開園時間',[base]);
      return result('隊友已推送新版。')
    }
    switch(kind){
      case 'status':case 'short':
        return result(report(s,kind==='short'),kind==='short'?'一般狀態下，左欄看暫存區，右欄看工作目錄。?? 表示未追蹤。':'這次檢查沒有修改檔案。');
      case 'addAll':case 'add':{
        const paths=kind==='addAll'?names(s.work,s.index).filter(k=>!ignored(s,k)):op.slice(1);
        for(const k of paths){
          require(own(s.work,k)||own(s.index,k),'找不到 '+k+'。請確認檔名，或先在編輯器新增它。');
          require(!ignored(s,k),k+' 符合 .gitignore 規則，尚未加入。');
          require(!s.pending?.unresolved.includes(k)||!/^<{7}|^={7}|^>{7}/m.test(s.work[k]),'檔案還有衝突標記。請先編輯並存下最後的文字。');
          put(s.index,k,s.work[k]);
          if(s.pending)s.pending.unresolved=s.pending.unresolved.filter(p=>p!==k)
        }
        return result('','已更新暫存區。可以用 git diff --staged 查看。')
      }
      case 'untrack':
        for(const k of op.slice(1)){
          require(own(s.index,k)&&!s.pending,'這個檔案不在暫存區，或仍有合併未完成。');
          require(s.index[k]===tree(s)[k]||s.index[k]===s.work[k],'暫存區有獨立修改，請先保留需要的內容。');
          delete s.index[k]
        }
        return result(op.slice(1).map(k=>"rm '"+k+"'").join('\n'),'工作目錄的檔案仍在。');
      case 'restore':case 'unstage':{
        require(!s.pending,'請先完成或取消合併。');
        if(kind==='unstage'&&!a)needHead();
        const source=a?tree(s,resolve(s,a)):kind==='unstage'?tree(s):s.index;
        for(const k of op.slice(2)){
          require(own(s.index,k)||own(source,k),'沒有可還原的路徑 '+k+'。');
          if(kind==='restore')require(own(source,k),'練習站只支援從有該檔案的版本還原。');
          put(kind==='unstage'?s.index:s.work,k,source[k])
        }
        return result('',kind==='unstage'?'只更新暫存區，工作目錄不變。':'已還原工作目錄中指定的檔案。')
      }
      case 'commit':case 'amend':{
        const prev=head(s);
        if(kind==='amend'){
          needHead();unpublished();
          require(!s.pending&&node(s,prev).parents.length<2,'練習站不會修改合併提交。')
        }
        require(!s.pending?.unresolved.length,'還有未解決的檔案。先編輯衝突內容，再用 git add 指定檔案。');
        require(changed().length||s.pending||kind==='amend','還沒有可提交的變更。請先修改檔案，再用 git add 選取。');
        const parents=kind==='amend'?node(s,prev).parents:[prev,s.pending?.other];
        const id=commit(s,a,parents);
        return result('['+s.branch+' C'+id+'] '+a,parents.filter(Boolean).length===2?'兩條歷史已接到同一筆提交。':'已寫入本機歷史，分支指向 C'+id+'。')
      }
      case 'diff':case 'staged':{
        const from=kind==='staged'?(a?tree(s,resolve(s,a)):tree(s)):a?tree(s,resolve(s,a)):s.index;
        const to=kind==='staged'?s.index:b?tree(s,resolve(s,b)):s.work;
        const paths=changes(from,to).filter(k=>kind==='staged'||b||own(s.index,k)||own(from,k));
        const output=diff(from,to,paths.filter(k=>!s.pending?.unresolved.includes(k)));
        const conflict=b?'':s.pending?.unresolved.map(k=>'* Unmerged path '+k).join('\n')||'';
        return result([conflict,output].filter(Boolean).join('\n'),conflict?'衝突細節請看工作目錄欄。':
          output?'減號是原本內容，加號是新的內容。':'這兩個位置沒有差異。')
      }
      case 'log':{
        needHead();
        const ids=(a?visible(s):ancestors(s,[head(s)])).slice(0,op[3]||Infinity);
        return result(logText(s,ids,b),b?'星號代表提交。這裡從新到舊往下讀，版本鐵道從舊到新往右讀。':'練習庫以 C 開頭的編號代替真實提交識別碼。')
      }
      case 'show':{
        const [ref,path,...rest]=a.split(':');
        const id=resolve(s,ref||'HEAD'),n=node(s,id);
        if(path!==undefined){
          require(!rest.length&&pathOK(path)&&own(n.tree,path),'這個版本裡沒有該檔案，請核對檔名。');
          return result(n.tree[path],'讀取 C'+id+' 的 '+path+'，工作目錄沒有變動。')
        }
        const annotation=own(s.tags,ref)&&s.tags[ref].message?'tag '+ref+'\n'+s.tags[ref].message+'\n\n':'';
        const patch=n.parents.length<2?diff(tree(s,n.parents[0]||0),n.tree):'Merge: '+n.parents.map(p=>'C'+p).join(' ');
        return result(annotation+'commit C'+id+'\n'+n.message+'\n'+patch)
      }
      case 'current':return result(s.branch);
      case 'branches':return result(Object.keys(s.branches).filter(k=>s.branches[k]).sort().map(k=>(k===s.branch?'* ':'  ')+k).join('\n'),head(s)?'星號表示目前分支。':'有第一筆提交後才能列出分支。');
      case 'branch':case 'create':case 'switch':{
        needHead();
        if(kind!=='switch'){
          newRef(a);s.branches[a]=head(s);
          if(kind==='branch')return result('','已建立 '+a+'。目前仍在 '+s.branch+'。')
        }
        require(own(s.branches,a),'找不到本機分支，請先用 git branch 列出分支。');
        clean(s);checkout(s,tree(s,s.branches[a]));s.branch=a;
        return result("Switched to "+(kind==='create'?'a new ':'')+"branch '"+a+"'")
      }
      case 'abort':{
        require(s.pending,'現在沒有進行中的合併。');
        checkout(s,tree(s));s.pending=null;
        return result('','已回到這次合併前的乾淨狀態。')
      }
      case 'merge':case 'pull':{
        needHead();clean(s);
        const target=kind==='pull'?'origin/'+a:a;
        if(kind==='pull'){
          connected();s.tracking={...s.remote.refs}
        }
        const ours=head(s),other=resolve(s,target);
        if(before(s,other,ours))return result('Already up to date.');
        if(before(s,ours,other)){
          advance(s,other);
          return result('Updating C'+ours+'..C'+other+'\nFast-forward','只移動分支，沒有建立額外提交。')
        }
        if(b||kind==='pull')return result('fatal: Not possible to fast-forward, aborting.','兩條歷史已分岔，無法直接快轉。現在的本機分支保持原位。','reject');
        const common=ancestors(s,[ours]).filter(id=>before(s,id,other));
        const bases=common.filter(id=>!common.some(k=>id!==k&&before(s,id,k)));
        require(bases.length===1,'這個練習站只示範有單一共同基底的合併。');
        const {files,conflicts}=combine(tree(s,bases[0]),tree(s),tree(s,other));
        checkout(s,files);
        if(conflicts.length){
          s.pending={other,unresolved:conflicts};
          for(const k of conflicts){
            const first=tree(s)[k],second=tree(s,other)[k];
            require(first!==undefined&&second!==undefined,'練習站只模擬雙方都新增或都編輯同一行的衝突。');
            s.work[k]=['<<<<<<< HEAD',first,'=======',second,'>>>>>>> '+target].join('\n')
          }
          return result(conflicts.map(k=>'CONFLICT: '+k).join('\n')+'\nAutomatic merge failed.','請整理兩邊文字，然後 add、commit 或取消合併。','conflict')
        }
        const id=commit(s,'合併 '+target+' 到 '+s.branch,[ours,other]);
        return result('Merge made. C'+id,'已自動合併，請檢查結果是否符合需求。')
      }

      case 'remote':
        return result(s.remote?'origin  ../park.git (fetch)\norigin  ../park.git (push)':'','只顯示練習庫的模擬來源。');
      case 'fetch':{
        connected();const old=s.tracking;s.tracking={...s.remote.refs};
        return result(changes(old,s.tracking).map(k=>k+' → origin/'+k+'  C'+s.tracking[k]).join('\n'),'已更新本機的遠端追蹤分支，沒有整合到目前分支。')
      }
      case 'push':{
        connected();needHead();
        if(own(s.tags,a)){
          require(!b,'標籤不使用 -u。');s.remote.tags[a]=s.tags[a].id;
          return result(a+' → '+a,'已更新模擬遠端標籤。')
        }
        require(own(s.branches,a),'找不到要推送的本機分支或標籤。');
        const id=s.branches[a];
        if(!before(s,s.remote.refs[a],id))return result('! [rejected] '+a+' → '+a+' (non-fast-forward)',
          '遠端已有本機未整合的提交。先用 git fetch origin，再檢查圖中的兩條歷史。','reject');
        s.remote.refs[a]=id;s.tracking[a]=id;
        if(b)s.upstream[a]='origin/'+a;
        return result(a+' → '+a+(b?'\n'+a+' tracks origin/'+a:''),'這次只更新了模擬遠端，沒有連線。')
      }
      case 'stash':{
        needHead();require(!s.pending,'請先完成或取消合併。');
        const base=tree(s),files=Object.fromEntries(names(base,s.index).filter(k=>own(s.work,k)).map(k=>[k,s.work[k]]));
        require(changed().length||changes(base,files).length,'沒有可收起的修改。預設不收未追蹤檔案。');
        require(!names(base).some(k=>!own(s.index,k)),'練習站尚未模擬收起刪檔，請先處理已移除的路徑。');
        s.stash.unshift({base,files,message:a||'WIP',branch:s.branch});
        checkout(s,base);
        return result('Saved working directory and index state','已收起追蹤中的修改。')
      }
      case 'list':return result(s.stash.map((v,i)=>'stash@{'+i+'}: On '+v.branch+': '+v.message).join('\n'));
      case 'pop':{
        clean(s);require(s.stash.length,'目前沒有收起的修改。');
        const {base,files}=s.stash[0];
        const updated=delta(base,tree(s),files);
        for(const k of changes(tree(s),updated)){
          require(own(s.index,k)||!own(s.work,k),'這次取回會覆蓋未追蹤檔案，仍保留暫存工作。');
          put(s.work,k,updated[k]);
          if(!own(tree(s),k))put(s.index,k,updated[k])
        }
        s.stash.shift();
        return result(report(s,true),'已取回最上面一筆暫存工作。')
      }
      case 'revert':case 'cherry-pick':{
        needHead();clean(s);
        const source=node(s,resolve(s,a)),undo=kind==='revert';
        require(source.parents.length===1,'練習站只示範有一個父提交的變更。');
        const previous=tree(s,source.parents[0]);
        const files=delta(undo?source.tree:previous,tree(s),undo?previous:source.tree);
        require(changes(tree(s),files).length,'這次套用沒有新的差異。');
        checkout(s,files);
        const id=commit(s,undo?'Revert "'+source.message+'"':source.message,[head(s)]);
        return result('[C'+id+'] '+node(s,id).message,undo?'以新提交抵銷舊變動。':'已套用選定的變更，來源分支不動。')
      }
      case 'rebase':{
        needHead();clean(s);
        let target=resolve(s,a),old=head(s);
        if(before(s,target,old))return result('Current branch is up to date.');
        unpublished();
        const replay=[];
        while(!before(s,old,target)){
          const n=node(s,old);require(n.parents.length===1,'練習站只重播線性的個人提交。');
          replay.unshift(n);old=n.parents[0]
        }
        for(const n of replay){
          const files=delta(tree(s,n.parents[0]),tree(s,target),n.tree);
          if(changes(tree(s,target),files).length)target=append(s,files,n.message,[target])
        }
        advance(s,target);
        return result('Successfully rebased '+s.branch+' onto '+a+'.','已切換基底，請核對提交圖和快照。')
      }
      case 'tag':needHead();newRef(a);s.tags[a]={id:head(s),message:b};
        return result('','標籤 '+a+' 指向 C'+head(s)+'，仍在本機。');
      case 'tags':return result(Object.keys(s.tags).sort().join('\n'))
    }
    fail('練習站不支援此操作。')
  }
  function action(raw){
    if(typeof raw==='string')return parse(raw);
    if(raw.file)return ['edit',raw.file,raw.text];
    if(raw.peer)return ['peer',raw.peer,raw.text];
    fail('找不到這個編輯動作。')
  }
  function run(repo,raw){
    try{
      const next=structuredClone(repo),op=action(raw);
      return {repo:next,op,...apply(next,op)}
    }catch(error){
      return {repo,status:'error',output:error.message,note:''}
    }
  }
  function setup(actions){
    let repo=start();
    for(const raw of actions){
      const result=run(repo,raw);
      if(result.status==='error'||result.status==='reject')fail('無法建立情境。'+result.output);
      repo=result.repo
    }
    return repo
  }
  // Compare parsed operations. Messages are personal, except for the explicit typo correction.
  function matches(result,expected){
    if(result.status==='error')return false;
    const goal=action(expected),[verb,name,note]=result.op;
    if(verb==='commit'&&goal[0]==='commit')return true;
    if(verb==='stash'&&goal[0]==='stash')return !!name;
    if(verb==='tag'&&goal[0]==='tag')return name===goal[1]&&!!note===!!goal[2];
    return JSON.stringify(result.op)===JSON.stringify(goal)
  }
  const reads=new Set(['status','short','diff','staged','log','show','current','branches','remote','tags','list']);
  return {start,run,setup,matches,head,tree,node,labels,names,visible,codes,ignored,pathOK,
    readOnly:op=>reads.has(op[0])}
})();
