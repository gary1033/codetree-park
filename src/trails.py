"""Study graph and selectable itineraries. The scenic map's roads are navigation,
whereas needs/oneOf encode what is actually useful before each activity."""
from catalog import rows
from regions import archipelago

# Each main branch leads to two parallel districts and a further district.
DISTRICTS={
    'python':[('inner','auto','web'),('systems','quality','ops'),
              ('lab','data','media'),('science','learn','models')],
    'cpp':[('modern','objects','build'),('contest','compiler','system'),
           ('parallel','service','devices'),('compute','graphics','apps')]
}
# These are scenic connections. Numbers identify a topic's original position.
ORDER={
    'python':{'web':'14235','inner':'12435','data':'12435','science':'13245',
              'ops':'14352','media':'43125','learn':'12345','lab':'23451'},
    'cpp':{'parallel':'12435','build':'23145','modern':'14325','system':'13245',
           'compiler':'12354','apps':'32145','compute':'12435'}
}

def attach_trails(d):
    tr,pre=d['track'],d['prefix']
    a=d['atlas']
    def week(n):return f'{pre}{int(n):02}'
    ts={t['id']:t for t in a['topics']}
    stations={}
    names={k:v['code'] for k,v in ts.items()}
    names.update({str(n):week(n) for n in range(1,25)})
    flags=[week(i) for i in [10,14,18,22]]
    def ids(line):return [names[k] for k in line.split()]
    for key,label,first,ability in rows('stations-'+tr+'.psv'):
        code=names[key]
        topic=ts.get(key)
        needs=[week(n) for n in topic['needs']] if topic else []
        if first!='-':needs+=ids(first)
        assert code not in stations and len(needs)==len(set(needs)) and code not in needs
        assert len(ability)>12 and 1<len(label)<=12,(code,label)
        stations[code]=dict(label=label,needs=needs,oneOf=flags if key=='23' else [],ability=ability)
    assert set(stations)==set(names.values()) and len(stations)==84
    def visit(code,stack):
        assert code not in stack,(code,stack)
        if code in ready:return
        refs=stations[code]['needs']+stations[code]['oneOf']
        assert refs or code==week(1)
        for source in refs:visit(source,stack+[code])
        ready.add(code)
    ready=set()
    for key in stations:visit(key,[])
    routes=[]
    def route(key,kind,title,about,codes,goal=''):
        assert len(codes)==len(set(codes)) and all(c in stations for c in codes),key
        assert all(r['id']!=key for r in routes)
        routes.append(dict(id=key,kind=kind,name=title,about=about,codes=codes,goal=goal))
    for b in d['branches'][1:5]:
        scope=[week(n) for n in [*range(1,7),*b['ids'],23,24]]
        route('main-'+str(b['i']),'主線',b['name'],b['desc'],scope,'從語言基礎出發，完成「'+b['project']+'」，再把作品整理成專題。')
    for key,title,preview,proof,order in (line[1:] for line in rows('expeditions.psv') if line[0]==tr):
        route('extra-'+key,'跨域',title,preview,ids(order),proof)
    assert sum(r['kind']=='跨域' for r in routes)==8
    for i,p in enumerate(a['routes'],1):
        route('project-'+str(i),'作品',p['title'],p['goal'],[names[k] for k in p['ids']])
    # A field tour starts with one main-course skill the first elective uses.
    # On the continuous map that primer still appears only once, in its own district.
    area_stops={}
    for g in a['groups']:
        order=ORDER[tr].get(g['id'],'12345')
        assert sorted(order)==list('12345')
        stops=[names[g['ids'][int(k)-1]] for k in order]
        area_stops[g['id']]=stops
        entry=next(c for c in reversed(stations[stops[0]]['needs']) if len(c)==3 and c!=week(23))
        route('area-'+g['id'],'領域',g['name'],'先複習「'+stations[entry]['label']+'」。'+g['desc'],[entry,*stops])
    assert len(routes)==39 and {c for r in routes for c in r['codes']}==set(stations)
    assert len({frozenset(r['codes']) for r in routes})==len(routes)
    layout=DISTRICTS[tr]
    assert {k for grp in layout for k in grp}=={g['id'] for g in a['groups']}
    d['trails']=dict(stations=stations,routes=routes,districts=layout,areas=area_stops,
                     **archipelago(tr,stations,routes))
    return d
