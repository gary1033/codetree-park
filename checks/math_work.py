"""Recompute the live substitutions in V8 and compare every legal point against the lesson data."""
from pathlib import Path
import argparse, json, subprocess, sys
from tempfile import TemporaryDirectory

BASE=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(BASE/'src'))
from maths import ROOT, read_file, working_source

VERIFY=r"""
const units=JSON.parse(require('fs').readFileSync('units.json','utf8'));
let points=0,bad=0,unique=new Set(),longest=0;
for(const u of units){
  let pos=0,failed=false;
  function walk(point){
    if(point.length!==u.params.length){
      const p=u.params[point.length];
      for(let i=p.lo;i<=p.hi;i++)walk([...point,i]);
      return
    }
    const expected=u.grid[pos++],got=MathWork(u,point);
    if(!Array.isArray(got))throw Error('No steps: '+u.id);
    const [n,...lines]=got;
    const ok=Number.isFinite(n)&&Math.abs(n-expected)<=Math.max(5e-11,5e-10*Math.max(Math.abs(n),Math.abs(expected)));
    const valid=lines.length>=2&&lines.every(s=>typeof s==='string'&&s.length>=4&&!/NaN|null|undefined|Infinity|\[object|#\{|(?:−|-)-/.test(s));
    if(!ok||!valid){
      if(!failed)console.log('Mismatch',u.id,point,n,expected,lines);
      failed=true;bad++
    }
    longest=Math.max(longest,...lines.map(s=>s.length));
    unique.add(u.id);points++
  }
  walk([]);
  if(pos!==u.grid.length)throw Error('Size mismatch: '+u.id)
}
console.log(unique.size+' units, '+points+' points, '+bad+' differences. Max line length: '+longest);
if(bad)process.exitCode=1;
"""


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--areas',type=int,nargs='+',default=list(range(1,17)))
    args=parser.parse_args()
    items=[{name:u[name] for name in ('id','area','params','grid')}
           for i in args.areas for u in read_file(ROOT/f'{i:02}.ctm')]
    assert len(items)==13*len(args.areas)
    with TemporaryDirectory() as tmp:
        Path(tmp,'units.json').write_text(json.dumps(items),encoding='utf8')
        Path(tmp,'verify.cjs').write_text(working_source(args.areas)+'\n'+VERIFY,encoding='utf8')
        subprocess.run(['node','verify.cjs'],cwd=tmp,check=True,timeout=90)


if __name__=='__main__':main()
