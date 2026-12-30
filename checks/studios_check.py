"""Independent checks for the island exercises, SQLite solutions and chip models."""
from collections import Counter
from contextlib import closing
from decimal import Decimal, ROUND_HALF_UP
from io import BytesIO
from itertools import accumulate
import json
from pathlib import Path
import sqlite3
import subprocess
import sys
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT/'src'))
from studios import TRACKS, SIM_TRACKS, course
from studios.materials import names, practice, worksheets
from studios.sql import DAYS, seed


def query_results(day):
    """Derive answers in Python from the raw rows, without interpreting the lesson SQL."""
    _, rides, guests, sales = day
    rides, guests, sales = map(sorted, (rides,guests,sales))
    prices = [r[3] for r in rides]
    costs = sorted(set(prices),reverse=True)
    zones = sorted({r[2] for r in rides})
    titles = {r[0]:r[1] for r in rides}
    rate = {r[0]:r[3] for r in rides}
    names = {i:n for i,n,p in guests}
    qty, totals = Counter(), Counter()
    orders = Counter(s[1] for s in sales)
    for _,guest,ride,count in sales:
        qty[ride] += count
        totals[guest] += count
    sold = sum(qty.values())
    mean = lambda n:float((Decimal(sold)/n).quantize(Decimal('.01'),rounding=ROUND_HALF_UP))
    by_price = sorted(rides,key=lambda r:(-r[3],r[0]))
    by_wait = sorted((r for r in rides if r[3]<=90 and r[4] is not None and r[4]<=15),
                     key=lambda r:(r[4],r[3],r[0]))
    previous, lag = {}, []
    for i,g,_,n in sales:
        lag.append((i,g,n,previous.get(g)))
        previous[g] = n
    highest = {z:max(qty[r[0]] for r in rides if r[2]==z) for z in zones}
    return {
        1: [(r[1],r[3]) for r in rides],
        2: [(r[1],2*r[3]) for r in rides],
        3: [(r[0],r[1],r[3]) for r in by_price],
        4: [(r[1],r[3]) for r in by_price[:3]],
        5: [(p,) for p in reversed(costs)],
        6: [(r[1],r[3]) for r in rides if r[3]<=80],
        7: [(r[0],r[1]) for r in rides if r[4] is None],
        8: [(r[0],r[1]) for r in rides if r[2] in ('海灣','森林') and r[3]<=80],
        9: [(r[1],'未知' if r[4] is None else '快' if r[4]<=15 else '慢') for r in rides],
        10: [(r[0],r[1],r[4]) for r in by_wait[:3]],
        11: [(len(rides),sum(r[4] is not None for r in rides))],
        12: [(sold,mean(len(sales)))],
        13: [(z,max(r[3] for r in rides if r[2]==z)) for z in zones],
        14: [(r,n) for r,n in sorted(qty.items()) if n>=3],
        15: [(i,orders[i],totals[i]) for i in sorted(orders,key=lambda i:(-totals[i],i)) if orders[i]>=2],
        16: [(i,names[g],n) for i,g,r,n in sales],
        17: [(i,names[g],titles[r],n*rate[r]) for i,g,r,n in sales],
        18: [(i,qty[i]) for i in titles],
        19: [(i,sum(1 for s in sales if s[2]==i and s[3]>=2)) for i in titles],
        20: sorted(((i,t,qty[i],qty[i]*rate[i]) for i,t in titles.items()),key=lambda r:(-r[3],r[0])),
        21: [(i,p) for i,p in rate.items() if p*len(prices)>sum(prices)],
        22: [(i,n) for i,n in names.items() if not orders[i]],
        23: [(i,) for i in sorted({s[1] for s in sales if s[2] in (1,2)})],
        24: [(mean(len(orders)),)],
        25: [(i,n,totals[i]) for i,n in names.items() if totals[i]*len(orders)>sold],
        34: [(int(dict((i,p) for i,_,p in guests)[1]>=20),)],
        36: [(i,g,n,totals[g]) for i,g,_,n in sales],
        37: [(s[0],s[3],n) for s,n in zip(sales,accumulate(r[3] for r in sales),strict=True)],
        38: lag,
        39: [(r[0],r[3],costs.index(r[3])+1) for r in by_price],
        40: sorted((z,i,qty[i]) for i,_,z,_,_ in rides if qty[i]==highest[z]),
    }


def writes(db,number,day):
    _,rides,guests,sales=day
    enough = next(p for i,_,p in guests if i==1)>=20
    delta = {27:{2:15},31:{1:5,2:10},33:{1:5},34:{1:-20} if enough else {},
             35:{1:-20,2:20} if enough else {}}.get(number,{})
    people = [(i,n,p+delta.get(i,0)) for i,n,p in guests]
    if number==26:
        people.append((9,'阿晴',30))
    for name,want in [('rides',rides),('guests',people),('sales',sales)]:
        assert db.execute('SELECT * FROM '+name+' ORDER BY id').fetchall()==sorted(want),(day[0],number,name)
    if number in (28,29):
        name='stock' if number==28 else 'reservations'
        assert db.execute('SELECT * FROM '+name).fetchall()==[]
        sql='INSERT INTO '+name+' VALUES (?,?)'
        db.execute(sql,(1,1))
        db.execute(sql,(2,2))
        bad=[(1,2),(3,None),(3,-1),(3,0)]
        if number==29:
            bad.append((3,99))
        for row in bad:
            try:
                db.execute(sql,row)
            except sqlite3.IntegrityError:
                continue
            raise AssertionError((name,row))
    if number==30:
        assert [r[2] for r in db.execute("PRAGMA index_info('by_guest')")]==['guest_id','ride_id']
        assert any(r[1]=='by_guest' and r[2]==0 and r[4]==0 for r in db.execute("PRAGMA index_list('sales')"))


def sqlite_solutions():
    # Additional out-of-order IDs, same names, an empty zone, a free ride and a tied maximum.
    extra=('測試日',[(7,'瀑布','東區',0,None),(3,'雲梯','海灣',90,15),(1,'青蛙','海灣',80,10),
                    (2,'渡輪','西區',80,15),(5,'巨輪','東區',50,1)],
           [(5,'甲',20),(2,'乙',1),(1,'甲',19),(4,'丁',0)],
           [(9,4,1,3),(1,2,2,2),(2,5,3,3),(6,2,2,3)])
    for day in [*DAYS,extra]:
        expected=query_results(day)
        for num,(key,u) in enumerate(course('sql')['units'].items(),1):
            with closing(sqlite3.connect(':memory:',isolation_level=None)) as db:
                db.executescript(seed(day))
                result=None
                stmt=''
                for c in u['answer']:
                    stmt+=c
                    if c==';' and sqlite3.complete_statement(stmt):
                        cur=db.execute(stmt)
                        if cur.description:
                            result=cur.fetchall()
                            if u.get('labels'):
                                assert [c[0] for c in cur.description]==['name','pair_cost' if num==2 else 'status']
                        stmt=''
                assert not stmt.strip() and not db.in_transaction,(day[0],key)
                if num in expected:
                    assert result==expected[num],(day[0],key,result,expected[num])
                if u.get('write'):
                    writes(db,num,day)
                assert db.execute('PRAGMA foreign_key_check').fetchall()==[]
    print('OK 160 SQLite runs against independent row calculations, writes, constraints and one extra dataset.')


def materials():
    seen=set()
    for track in TRACKS:
        m=course(track)
        units=m['units']
        assert len(m['areas'])==8 and len(units)==40 and all(a['url'].startswith('https://') for a in m['areas'])
        assert [k for a in m['areas'] for k in a['ids']]==list(units)
        assert not seen.intersection(units)
        for a in m['areas']:
            assert len(a['ids'])==5
            for j,k in enumerate(a['ids']):
                u=units[k]
                assert u['project']==(j==4) and set(u['prior'])<=seen,k
                assert len(set(u['quiz']['options']))==3 and 0<=u['quiz']['answer']<=2
                seen.add(k)
        paths=names(m)
        sheets=worksheets(track)
        assert len(sheets)==50 and sum(f.endswith('.md') for f in sheets)==49
        graph=json.loads(sheets[paths['canvas']])
        nodes,edges=graph['nodes'],graph['edges']
        assert len(nodes)==8 and len(edges)==7
        assert len({item['id'] for item in nodes+edges})==15
        assert [(edge['fromNode'],edge['toNode']) for edge in edges]==[
            (a['id'],b['id']) for a,b in zip(nodes,nodes[1:])]
        for i,a in enumerate(nodes):
            for b in nodes[i+1:]:
                assert (a['x']+a['width']<=b['x'] or b['x']+b['width']<=a['x'] or
                        a['y']+a['height']<=b['y'] or b['y']+b['height']<=a['y'])
            for k in m['areas'][i]['ids']:
                u=units[k]
                assert paths[k] in a['text']
                note=sheets[paths[k]+'.md']
                assert all(s in note for s in (u['task'],u['idea'],u['experiment'],u['quiz']['q'],
                                              '#learn/'+k)),k
        archive=practice(track)
        assert archive==practice(track)
        with ZipFile(BytesIO(archive)) as z:
            assert z.testzip() is None
            assert len([f for f in z.namelist() if f.startswith('講義/')])==8
            assert all('..' not in Path(f).parts and not Path(f).is_absolute() for f in z.namelist())
            if track in SIM_TRACKS:
                settings=json.loads(z.read('實驗條件.json'))
                lab=z.read('實驗室.html').decode('utf8')
                assert '<script>' in lab and '@@' not in lab
                assert list(settings)==list(units)
                for k,u in units.items():
                    assert settings[k]['settings']==u['starter'] and u['title'] in lab
                    assert u['goals'] and u['knobs'] and set(u['knobs'])<=u['fields'].keys()
                continue
            for k,u in units.items():
                if track=='cpu' and u['kind']!='machine':
                    continue
                suffix=dict(sql='sql',web='html',cpu='asm')[track]
                for folder,field in [('練習','starter'),('參考','answer')]:
                    raw=z.read(folder+'/'+k+'.'+suffix).decode('utf8')
                    if track=='web':
                        assert all(chunk in raw for chunk in u[field].values())
                    else:
                        assert raw.strip()==u[field].strip()
    assert len(seen)==280
    print('OK 280 unique units, 56 challenges, prerequisites, 343 notes, seven Canvas graphs and reproducible workbooks.')


def chip():
    source=(ROOT/'src/studios/cpu/simulator.js').read_text('utf8')
    checks=(ROOT/'checks/studios_chip.js').read_text('utf8')
    data=json.dumps(course('cpu')['units'],ensure_ascii=False)
    subprocess.run(['node','-e',source+'\n'+checks],input=data,encoding='utf8',check=True)


def simulations():
    data=json.dumps({t:course(t)['units'] for t in SIM_TRACKS},ensure_ascii=False)
    subprocess.run(['node',str(ROOT/'checks/studios_simulations.js')],input=data,encoding='utf8',check=True)


if __name__=='__main__':
    materials()
    sqlite_solutions()
    chip()
    simulations()
