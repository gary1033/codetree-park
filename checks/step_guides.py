"""Audit course-specific anchors against the delivered trace data."""
import argparse,json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from steps.guidance import HERE,load,complete
from steps import decode
def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--partial',action='store_true')
    args=cli.parse_args()
    for track in ('python','cpp'):
        packets=json.loads((HERE/(track+'.json')).read_text('utf8'))
        errors=0
        from steps.guidance import anchor
        for path in sorted((HERE/'guides').glob(track[0]+'*.psv')):
            for row in path.read_text('utf8').splitlines():
                if not row or row.startswith('#'):continue
                k,loc,ask,why,test=row.split('|')
                n,_,rest=loc.partition('@')
                idx,_,v=rest.partition('.')
                run=decode(packets[k][1])[int(idx or 1)-1]
                try:anchor(run,int(n),int(v or 1))
                except IndexError:
                    errors+=1
                    print(k,loc,[(r[0],r[1]) for r in run[:30]])
        if errors:raise ValueError(errors)
        print(track,len((load if args.partial else complete)(track)),len(packets),'questions and experiments')
if __name__=='__main__':main()
