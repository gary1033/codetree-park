"""Replay every Git lesson in an isolated temporary repo and compare with the browser model.

No global/system Git config, project .git data or external protocols are used. All
pushes, clones and fetches point to a temporary, sibling bare repository.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import os
import shlex
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'src'))
from gitisle.course import UNITS, SCENES, CLONE


def simulate():
    module=(ROOT/'src/gitisle/engine.js').read_text('utf8')
    code=module+'\nconst data='+json.dumps([SCENES,UNITS])+r""";
const out={};
for(const u of data[1]){
  let repo=GitLab.setup(data[0][u.scene]);
  out[u.id]=u.steps.map(({action})=>{
    const r=GitLab.run(repo,action);
    if(!GitLab.matches(r,action))throw Error(u.id+' '+r.output);
    repo=r.repo;
    const short=GitLab.run(repo,'git status --short');
    return {repo,status:r.status,head:GitLab.tree(repo),short:short.output,
            ids:GitLab.visible(repo),output:r.output};
  })
}
process.stdout.write(JSON.stringify(out));
"""
    return json.loads(subprocess.run(['node','-'],input=code,encoding='utf8',
                                    capture_output=True,check=True).stdout)


class Trial:
    def __init__(self, root):
        self.base=root
        self.work=root/'learner'
        self.work.mkdir(parents=True)
        self.env={k:v for k,v in os.environ.items() if not k.upper().startswith('GIT_')}
        self.env.update(GIT_CONFIG_NOSYSTEM='1',GIT_CONFIG_GLOBAL=os.devnull,GIT_ALLOW_PROTOCOL='file',
                        GIT_CEILING_DIRECTORIES=str(root.resolve()),GIT_TERMINAL_PROMPT='0',
                        GIT_MERGE_AUTOEDIT='no',GIT_EDITOR='true',LC_ALL='C',LANG='C',
                        GIT_AUTHOR_NAME='Park',GIT_COMMITTER_NAME='Park',
                        GIT_AUTHOR_EMAIL='park@example.invalid',GIT_COMMITTER_EMAIL='park@example.invalid')
        self.peer=root/'peer'
        self.has_remote=False

    def git(self,*args,folder=None,ok=True,stdin=None):
        cwd=folder or self.work
        assert cwd.resolve().is_relative_to(self.base.resolve())
        p=subprocess.run(['git','-c','core.autocrlf=false','-c','commit.gpgsign=false',
                          '-c','tag.gpgsign=false',*args],input=stdin,cwd=cwd,env=self.env,
                         encoding='utf8',capture_output=True,timeout=25)
        assert (p.returncode==0)==ok,(self.base.name,args,p.stdout,p.stderr)
        return p.stdout.rstrip('\n')

    def apply(self,action,expected='ok'):
        if isinstance(action,dict):
            if 'peer' in action:
                name=action['peer']
                (self.peer/name).write_text(action['text']+'\n',encoding='utf8',newline='\n')
                self.git('add',name,folder=self.peer)
                self.git('commit','-m','隊友更新開園時間',folder=self.peer)
                self.git('push','../park.git','main',folder=self.peer)
            else:
                (self.work/action['file']).write_text(action['text']+'\n',encoding='utf8',newline='\n')
            return
        if action==CLONE:
            self.peer.mkdir()
            self.git('init','-b','main',folder=self.peer)
            for k,v in [('park.txt','星光樂園'),('time.txt','09:00')]:
                (self.peer/k).write_text(v+'\n',encoding='utf8',newline='\n')
            self.git('add','.',folder=self.peer)
            self.git('commit','-m','建立共享園區資料',folder=self.peer)
            self.git('clone','--bare','peer','park.git',folder=self.base)
            self.has_remote=True
        tokens=shlex.split(action)
        assert tokens[0]=='git' and tokens[1] not in ('config','clean','reset')
        if tokens[1] in ('push','pull','fetch'):
            assert self.has_remote and 'origin' in tokens
        if tokens[1]=='clone':
            assert action==CLONE
        return self.git(*tokens[1:],ok=expected=='ok')

    def verify(self,lesson,action,expected,output):
        s=expected['repo']
        actual={p.name:p.read_text('utf8').rstrip('\n') for p in self.work.iterdir() if p.is_file()}
        assert actual==s['work'],(lesson,action,'files',actual,s['work'])
        assert (self.work/'.git/HEAD').read_text().strip()=='ref: refs/heads/'+s['branch']
        status=self.git('status','--porcelain=v1')
        assert sorted(status.splitlines())==sorted(expected['short'].splitlines()),(lesson,action,status,expected['short'])
        if isinstance(action,str) and action.startswith('git show ') and ':' in action:
            assert output==expected['output'],(lesson,action,output)
        # Compare the index and HEAD independently, even where status reports MM.
        files={}
        for line in self.git('ls-files','--stage').splitlines():
            _,oid,stage,k=line.split()
            if stage=='0':files[k]=oid
        head={}
        if s['branches'][s['branch']]:
            for line in self.git('ls-tree','HEAD').splitlines():
                _,_,oid,k=line.split()
                head[k]=oid
        oids=list(set(files.values())|set(head.values()))
        contents={}
        if oids:
            blocks=self.git('cat-file','--batch',stdin='\n'.join(oids)+'\n').splitlines()
            blocks=[l for l in blocks if l]
            assert len(blocks)==2*len(oids),blocks
            contents={blocks[i].split()[0]:blocks[i+1] for i in range(0,len(blocks),2)}
        unresolved=(s['pending'] or {}).get('unresolved',[])
        for label,observed,target in [('index',files,{k:v for k,v in s['index'].items() if k not in unresolved}),
                                      ('HEAD',head,expected['head'])]:
            values={k:contents[v] for k,v in observed.items()}
            assert values==target,(lesson,action,label,values,target)

    def verify_graph(self,lesson,result):
        s=result['repo']
        refs={}
        for line in self.git('for-each-ref','--format=%(refname) %(objectname) %(*objectname)',
                             'refs/heads','refs/remotes','refs/tags').splitlines():
            name,*values=line.split()
            if name!='refs/remotes/origin/HEAD':
                refs[name]=values[-1]
        wanted={'refs/heads/'+k:n for k,n in s['branches'].items() if n}
        wanted.update({'refs/remotes/origin/'+k:n for k,n in s['tracking'].items()})
        wanted.update({'refs/tags/'+k:t['id'] for k,t in s['tags'].items()})
        assert set(refs)==set(wanted),(lesson,refs,wanted)
        history=self.git('rev-list','--parents','--branches','--tags','--remotes')
        parents={a:b for a,*b in map(str.split,history.splitlines())}
        assert len(parents)==len(result['ids']),(lesson,parents,result['ids'])
        mapping={}
        def visit(oid,i):
            if oid in mapping:
                assert mapping[oid]==i,(lesson,oid,i)
                return
            mapping[oid]=i
            for p,n in zip(parents[oid],s['nodes'][i-1]['parents'],strict=True):
                visit(p,n)
        for name,i in wanted.items():
            visit(refs[name],i)
        assert sorted(mapping.values(),reverse=True)==result['ids']
        if s['remote']:
            actual=self.git('ls-remote','--refs','origin')
            server={k:mapping[v] for v,k in map(str.split,actual.splitlines()) if k.startswith('refs/heads/')}
            assert server=={'refs/heads/'+k:v for k,v in s['remote']['refs'].items()},(lesson,server)
            assert {k.rsplit('/',1)[-1] for _,k in map(str.split,actual.splitlines()) if k.startswith('refs/tags/')}==set(s['remote']['tags'])


if __name__=='__main__':
    results=simulate()
    temp=ROOT/'.checks'
    temp.mkdir(exist_ok=True)
    total=0
    expected_stops={'G21':'reject','G22':'conflict','G24':'conflict','G25':'conflict','G30':'reject'}
    with TemporaryDirectory(prefix='lesson-git-',dir=temp) as folder:
        for u in UNITS:
            k=u['id']
            trial=Trial(Path(folder)/k)
            for action in SCENES[u['scene']]:
                trial.apply(action,'conflict' if u['scene']=='conflict' and action=='git merge gate' else 'ok')
            stops=[]
            for step,data in zip(u['steps'],results[k],strict=True):
                raw=step['action']
                if data['status']!='ok':stops.append(data['status'])
                output=trial.apply(raw,data['status'])
                trial.verify(k,raw,data,output)
                total+=1
            assert stops==([expected_stops[k]] if k in expected_stops else []),(k,stops)
            trial.verify_graph(k,results[k][-1])
            print('OK',k,u['title'],flush=True)
    print('PASS:',total,'Git operations and',len(UNITS),'final histories')
