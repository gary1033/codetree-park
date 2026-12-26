"""Additional, non-destructive Obsidian companion to the side-scrolling maps."""
import json
import random
from notes import wiki,web,fm
from pathways import DEST,PORTAL,CS
from site_config import PUBLIC
from region_notes import entrances, regional_files

DIRECTORY='01 橫向學習地圖'

def station_data(d):
    index=d['trails']['stations']
    units={d['prefix']+f"{w['n']:02d}":w for w in d['weeks']}
    units.update({t['code']:t for t in d['atlas']['topics']})
    assert set(index)==set(units)
    return index,units

def directory(tracks, include_regions=True):
    lines=[fm('橫向學習地圖','map-portal','').rstrip(),'','# 橫向學習地圖','',
           wiki(PORTAL,'回到課程首頁'),'',
           '先選一門語言，從左邊的基礎一路往右。每門有 84 個獨立站點，另有 39 條可選的走法。路線會重用站點，時數請勿直接相加。','',
           '兩門並學可各用每週 5 小時，約 24 週走完兩門主線。選修另計。','']
    if include_regions:lines+=entrances(tracks)
    for d in tracks.values():
        n=d['names']
        lines+=['## '+d['lang'],'',web(d,'開啟動態地圖','map/world/'+d['prefix']+'01')+' · '+wiki(n['trailCanvas'],'橫向 Canvas')+' · '+wiki(n['trailGuide'],'路線指南')+' · '+wiki(n['trailIndex'],'先備索引'),'']
        for r in d['trails']['routes']:
            if r['kind']=='跨域':
                lines+=['- '+web(d,r['name'],'map/'+r['id'])+'　'+r['about']]
        lines+=['']
    return '\n'.join(lines)

def companion(d):
    lang,pre,n=d['lang'],d['prefix'],d['names']
    index,units=station_data(d)
    routes=d['trails']['routes']
    names=lambda c:c+' '+index[c]['label']
    sheet=lambda c:wiki(units[c]['note'],names(c))
    arrow=lambda codes:' → '.join(map(sheet,codes))
    guide=wiki(n['trailGuide'],'路線指南')
    main=wiki(n['trailCanvas'],'橫向地圖')
    prereq=wiki(n['trailIndex'],'先備索引')
    nav=' · '.join([wiki(n['home'],'技能樹'),main,guide,prereq,web(d,'互動地圖','map/world/'+pre+'01')])
    page=[fm(lang+' 路線指南','map-routes',lang).rstrip(),'','# '+lang+' 路線指南','',nav,'',
          '> [!tip] 怎麼挑路線','> 想走完一份作品，先試主線。已有目標可以選跨域挑戰、作品或領域，直接查看含先備的順序。下列估算以全新進度計算，已會的部分可在網頁標成「熟悉」。','']
    kind=''
    for r in routes:
        if r['kind']!=kind:
            kind=r['kind']
            page+=['## '+{'主線':'主線與專題','跨域':'跨域挑戰','作品':'作品路線','領域':'選修領域'}[kind],'']
        codes=r['codes']
        complete=[]
        def visit(c):
            if c in complete:return
            for k in index[c]['needs']:visit(k)
            options=index[c]['oneOf']
            if options:visit(next((k for k in options if k in codes),options[0]))
            complete.append(c)
        for c in codes:visit(c)
        extra=[k for k in complete if k not in codes]
        calc=lambda seq:sum(units[k].get('h',5) for k in seq)
        page+=['### '+r['name'],'',r['about'],'',
               web(d,'走原路線','map/'+r['id'])+' · '+web(d,'連同先備一起走','map/plan-'+r['id'])+f" · {len(codes)} 站約 {calc(codes)} 小時",'',
               arrow(codes),'']
        if extra:
            page+=['**路線外的先備**　'+str(len(extra))+' 站約 '+str(calc(extra))+' 小時。可在第一次需要時補上。','',arrow(extra),'']
        else:page+=['**先備**　按這條路的順序學，沿途就會涵蓋。','']
        if r.get('goal'):page+=['**作品驗收**　'+r['goal'],'']
    sheetindex=[fm(lang+' 先備索引','map-prerequisites',lang).rstrip(),'','# '+lang+' 先備索引','',nav,'',
                '每站列出開始前要會的能力。點單元名稱可開啟學習單，點「追溯」可逐層展開所有先備。這些是建議，已有相同能力即可略過。','']
    for c,s in index.items():
        destinations=[k for k,v in index.items() if c in v['needs']+v['oneOf']]
        sheetindex+=['## '+names(c),'',s['ability'],'',
                    '- '+sheet(c)+' · '+web(d,'在地圖定位','map/world/'+c)+' · '+web(d,'追溯','map/pre-'+c+'/'+c),
                    '- 直接先備　'+('、'.join(map(sheet,s['needs'])) or '無站內先備，確認基本語法後即可開始。')]
        if s['oneOf']:sheetindex+=['- 另選一項成果　'+'、'.join(map(sheet,s['oneOf']))]
        if destinations:sheetindex+=['- 這項能力會用在　'+'、'.join(map(sheet,destinations))]
        sheetindex+=['']
    return {n['trailGuide']+'.md':'\n'.join(page),
            n['trailIndex']+'.md':'\n'.join(sheetindex),
            n['trailCanvas']:json.dumps(canvas(d),ensure_ascii=False,indent=2)+'\n'}

def canvas(d):
    index,units=station_data(d)
    prefix=d['prefix']
    routes={r['id']:{'name':r['name'],'codes':d['trails']['areas'][r['id'][5:]]}
            for r in d['trails']['routes'] if r['kind']=='領域'}
    week=lambda n:prefix+f'{n:02}'
    nodes,edges=[],[]
    ids={}
    rng=random.Random(d['track']+'-panorama')
    uid=lambda:f'{rng.getrandbits(64):016x}'
    def card(key,x,y,text,color,height=265,width=352):
        nid=uid()
        assert key not in ids
        ids[key]=nid
        nodes.append(dict(id=nid,type='text',x=x,y=y,width=width,height=height,text=text,color=color))
    def station(c,col,row,color,region):
        s=index[c]
        detail='、'.join(s['needs']) or '起點'
        if s['oneOf']:detail+=' ＋ 分支作品擇一'
        card(c,460*col,round(340*row),
             f"### {c} {s['label']}\n\n{region} · {units[c].get('h',5)} 小時\n\n"+
             s['ability']+'\n\n先備　'+detail+'\n\n'+wiki(units[c]['note'])+' · '+web(d,'追溯','map/pre-'+c+'/'+c),color)
    def connect(a,b,color='4'):
        edges.append(dict(id=uid(),fromNode=ids[a],fromSide='right',toNode=ids[b],toSide='left',toEnd='arrow',color=color))
    def chain(path,color):
        for a,b in zip(path,path[1:]):connect(a,b,color)
    n=d['names']
    card('entry',-630,0,'## '+d['lang']+' 橫向學習地圖\n\n從左往右走。線條表示建議走法，查看卡片上的「先備」才知道要先會什麼。分支作品只要擇一，即可走到專題。\n\n'+wiki(n['trailGuide'],'路線指南')+' · '+wiki(n['trailIndex'],'先備索引')+' · '+web(d,'打開互動地圖','map/world/'+week(1)),'4',235,470)
    for i in range(6):station(week(i+1),i,0,'4','語言基礎')
    chain(['entry']+[week(i) for i in range(1,7)],'4')
    station(week(23),10,0,'2','專題')
    station(week(24),11,0,'2','專題')
    connect(week(23),week(24),'2')
    for j,keys in enumerate(d['trails']['districts']):
        color=['5','3','6','4'][j]
        y=[-5,-2,2,5][j]
        branch=d['branches'][j+1]
        base=list(map(week,branch['ids']))
        for k,c in enumerate(base):station(c,6+k,y,color,branch['name'])
        chain([week(6),*base,week(23)],color)
        first,second,third=[routes['area-'+key] for key in keys]
        for r,level in [(first,y-.63),(second,y+.63),(third,y)]:
            for k,c in enumerate(r['codes']):station(c,(16 if r is third else 10)+k,level,color,r['name'])
            chain(r['codes'],color)
        for r in (first,second):
            connect(base[-1],r['codes'][0],color)
            connect(r['codes'][-1],third['codes'][0],color)
    assert len(nodes)==85 and set(ids)==set(index)|{'entry'}
    return dict(nodes=nodes,edges=edges)

def addenda(tracks):
    files={DIRECTORY+'.md':directory(tracks)}
    for d in tracks.values():
        files.update(companion(d))
        files.update(regional_files(d))
    return files

def install_addenda(tracks, regions_only=False):
    """Add new maps to an existing course in exclusive-create mode only."""
    if PUBLIC or not DEST.is_dir() or DEST.resolve().parent!=CS.resolve():
        raise RuntimeError('An existing local course is required.')
    from notes import artifacts
    expected=artifacts(tracks)
    new=({k:v for d in tracks.values() for k,v in regional_files(d).items()}
         if regions_only else addenda(tracks))
    assert all(expected[k]==v for k,v in new.items())
    from coursebook import FOLDER
    if not all((DEST/name).is_file() for name in expected if name not in new and not name.startswith(FOLDER+'/')):
        raise RuntimeError('Install the original course first.')
    for name in new:
        path=DEST/name
        if not path.resolve().is_relative_to(DEST.resolve()) or path.is_symlink():raise ValueError(name)
        if path.exists() and path.read_text(encoding='utf-8-sig')!=new[name]:
            raise FileExistsError('Preserving existing note '+name)
    for name,body in new.items():
        path=DEST/name
        if path.exists():continue
        path.parent.mkdir(parents=True,exist_ok=True)
        with path.open('x',encoding='utf-8',newline='\n') as out:out.write(body)
        print('Added',name)
    if regions_only:
        # Only append navigation links to the exact original, untouched course directory.
        # Learner edits, even line-ending changes, keep priority.
        index=DEST/(DIRECTORY+'.md')
        previous=directory(tracks,include_regions=False)
        if index.is_symlink() or not index.resolve().is_relative_to(DEST.resolve()):
            raise ValueError(index)
        with index.open('r+b') as f:
            before=f.read()
            if before==previous.encode('utf-8'):
                f.write(('\n'+'\n'.join(entrances(tracks))).encode('utf-8'))
                print('Linked new regions from',index.name)
            elif '## 18 大區總覽' not in before.decode('utf-8-sig'):
                print('Left customized directory intact. Open the regional canvases in 08 橫向地圖.')
