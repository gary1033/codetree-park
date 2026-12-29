# -*- coding: utf-8 -*-
"""Build local learning pages or a separate, fully public GitHub Pages distribution."""
import sys, io, zipfile, base64, json
from pathlib import Path
from html import escape
sys.dont_write_bytecode=True
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT/'src'))
from pathways import make_data,LANGUAGES,PORTAL,uri
from labs import bundle
from classroom import attach_lessons
from playground import runtime
from site_config import PUBLIC,SITE

def load(name):return (ROOT/'src'/name).read_text('utf-8-sig')
def render(template,**fields):
    for k,v in fields.items():
        mark='/*'+k+'*/'
        assert template.count(mark)==1
        template=template.replace(mark,v)
    return template

FILES={'python':['week01.py','generate.py'],'cpp':['week01.cpp','generate.cpp','points.tsv']}
def pack(track):
    buf=io.BytesIO()
    sources=[ROOT/'practice'/track/name for name in ['README.md',*FILES[track]]]
    sources.extend(ROOT/'practice'/'data'/f for f in ['events.tsv','dirty.tsv'])
    with zipfile.ZipFile(buf,'w') as z:
        for f in sources:
            info=zipfile.ZipInfo(f.name,date_time=(2026,12,20,0,0,0))
            z.writestr(info,f.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
    return buf.getvalue()

def card(data):
    lang,track=data["lang"],data["track"]
    url=track+'.html'
    arrow='<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>'
    links=''.join(f'<a href="{url}#map/region-{b["id"]}"><span>{i:02}</span>{escape(b["name"])}{arrow}</a>'
                  for i,b in enumerate(data['trails']['lands'],1))
    projects = 18 if track == 'python' else 102
    courses = f'<a class="course-entry" href="{url}#courses">{lang} 分級課表　252 堂 ＋ {projects} 專題{arrow}</a>'
    key,label=('P01B','兩個名字共用串列') if track=='python' else ('C01C','複本與參考的差別')
    guide=data['stepLab']['guides'][key]
    trace=f"{url}#learn/{key}/trace/{guide['index']+1}/{guide['at']+1}"
    return f"""<article class="{track}"><div class="guide-line"><h3>{lang}</h3>
    <a href="{url}#map/panorama" aria-label="瀏覽 {lang} 全景">看全景 {arrow}</a></div>
    {courses}<a class="trace-entry" href="{trace}">試看逐行圖解 · {label}{arrow}</a>
    <div class="route" role="group" aria-label="{lang} 大區">{links}</div>
    <a class="express" href="{url}#atlas" aria-label="{lang} 探索分支">探索 60 個選修方向{arrow}</a>
    <div class="launch"><a class="button primary" href="{url}" aria-label="{lang} 學習地圖">學習地圖</a>
    <a class="button light" aria-label="{lang} 起點測驗" href="{url}#quiz">起點測驗</a></div></article>"""

def math_card(model):
    arrow='<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>'
    links=''.join(f'<a href="math.html#area/{z["id"]}"><span>{z["id"]}</span>{z["name"]}{arrow}</a>'
                  for z in model['regions'])
    return f"""<article class="math-park"><div class="guide-line"><h3>數學島</h3>
    <a href="math.html#map">看全景 {arrow}</a></div>
    <a class="course-entry" href="math.html#catalog">數學課表　144 堂 ＋ 64 專題{arrow}</a>
    <div class="route" role="group" aria-label="數學大區">{links}</div>
    <a class="express" href="math.html#plan">排四島共用的週計畫{arrow}</a>
    <div class="launch"><a class="button primary" href="math.html" aria-label="數學島學習地圖">學習地圖</a>
    <a class="button light" aria-label="數學島起點診斷" href="math.html#diagnosis">起點診斷</a></div></article>"""

def build():
    tracks={t:attach_lessons(make_data(t)) for t in LANGUAGES}
    from maths import page as math_page
    from maths.links import integration
    from maths.package import practice
    math_model=integration(tracks)
    exercises=practice(math_model)
    math_model['pack']='' if PUBLIC else base64.b64encode(exercises).decode('ascii')
    output={'practice/CodeTree-math.zip':exercises}
    page=load('page.html')
    common=dict(CSS=load('site.css'),PARKCSS=load('park.css'),ART=load('park-art.js'),PARK=load('park.js'))
    for track,data in tracks.items():
        blob=pack(track)
        output[f'practice/CodeTree-{track}.zip']=blob
        labpack=bundle(data)
        output[f'practice/CodeTree-{track}-electives.zip']=labpack
        data['online']=SITE+track+'.html'
        from course_pack import course_pack,workshop_pack
        package = course_pack(data)
        output[f'practice/CodeTree-{track}-coursebook.zip']=package
        # On Pages the download already has its own URL. Embed it only for portable use.
        data['coursePack']='' if PUBLIC else base64.b64encode(package).decode('ascii')
        if track=='cpp':
            data['workshopPacks']={name:base64.b64encode(workshop_pack(name,w)).decode('ascii')
                                   for name,w in data['workshops'].items()}
        if track=='python':
            from intensive import project_pack
            projects=project_pack(data)
            output['practice/CodeTree-python-projects.zip']=projects
            data['projectPack']=base64.b64encode(projects).decode('ascii')
        data['runtime']=runtime(track)
        from steps import build_data
        data['stepLab']=build_data(data)
        payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
        html=render(page,**common,MAP=load('park-map.js'),MAPCSS=load('map.css'),SPRITES=load('islands.js'),
                    EXPLORER=load('explorer.js'),EXPLORECSS=load('explorer.css'),APP=load('icons.js')+load('app.js'),DATA=payload,
                    EDITOR=load('runtime/editor.min.js'),ENGINE=load('engine.js'),PLAYGROUND='\n'.join(load('steps/'+f+'.js') for f in ('engine','model','explain','predict','memory','studio'))+'\n'+load('playground.js'),
                    REVIEW=load('review.js'),REVIEWCSS=load('review.css'),
                    TRAIL='\n'.join(load('trail-'+name+'.js') for name in ('graph','art','camera','ui'))+'\n'+load('region-art.js')+'\n'+load('regions.js')+'\n'+load('replay.js')+'\n'+(load('intensive.js')+'\n' if track=='python' else '')+load('classroom.js')+'\n'+(load('cpp-syntax.js')+'\n' if track=='cpp' else '')+load('course-plan.js')+'\n'+load('coursebook.js'),
                    TRAILCSS=load('trail.css')+'\n'+load('regions.css')+'\n'+load('classroom.css')+'\n'+load('playground.css')+('\n'+load('intensive.css') if track=='python' else '')+'\n'+load('replay.css')+'\n'+load('coursebook.css')+('\n'+load('cpp-syntax.css') if track=='cpp' else '')+'\n'+load('steps/studio.css'),
                    ZIP=base64.b64encode(blob).decode('ascii'),LABZIP=base64.b64encode(labpack).decode('ascii'))
        html=html.replace('@@LANG@@',data['lang']).replace('@@TRACK@@',track)
        output[track+'.html']=html.encode()
        print(track, len(data['weeks']), 'core,',len(data['lessons']), 'cases,',
              len(data.get('coursebook', {})), 'graded units,',len(data['res']),'resources')
    logo=page[page.index('<a class="logo"'):page.index('<nav id="nav"')]
    from gitisle import card as git_card, page as git_page, UNITS
    from gitisle.materials import practice as git_practice
    git_pack=git_practice()
    output['practice/CodeTree-git.zip']=git_pack
    output['git.html']=git_page(load,render,logo,git_pack)
    print('git',len(UNITS),'units,',sum(len(u['steps']) for u in UNITS),'practice steps')
    arrow='<svg aria-hidden="true" width="22" height="22" viewBox="0 0 20 20" fill="currentColor" shape-rendering="crispEdges"><path d="M2 8h9V5H8V2h4v3h3v3h3v4h-3v3h-3v3H8v-3h3v-3H2z"/></svg>'
    output['math.html']=math_page(math_model,{k:v['runtime'] for k,v in tracks.items()},load,render,logo)
    print('math',len(math_model['regions']),'areas,',len(math_model['units']),'units,',
          sum(len(u['math']) for u in math_model['courses'].values()),'cross-island links')
    landing=render(load('portal.html'),**common,HOME=load('home.css'),
                   LOGO=logo,ARROWPY=arrow,ARROWCPP=arrow,ARROWMATH=arrow,ARROWGIT=arrow,
                   CARDS=''.join(map(card,tracks.values()))+math_card(math_model)+git_card())
    output['index.html']=landing.replace('@@OBS@@',uri(PORTAL)).encode()
    from steps import tour
    from steps.practice import catalog
    practice_app=render(load('steps/practice.js'),CATALOG=catalog(tracks))
    output['steps.html']=render(load('steps/tour.html'),RECORDS=tour(tracks),
                                PRACTICE_STYLE=load('steps/practice.css'),
                                PRACTICE_VIEW=load('steps/practice.html'),
                                PRACTICE_APP=practice_app).encode()
    if PUBLIC:
        from public_site import make_public
        make_public(tracks,output,load,logo,math_model)
        output['engine/session.html']=load('runtime/session.html').encode()
        output['threads.js']=load('runtime/threads.js').encode()
    # The six HTML files contain their own art, controls, data and exercises.
    # Keep the navigation relative for moving the whole park to another device.
    portable=io.BytesIO()
    with zipfile.ZipFile(portable,'w') as z:
        for name in ('index.html','python.html','cpp.html','math.html','git.html','steps.html'):
            info=zipfile.ZipInfo(name,date_time=(2026,12,20,0,0,0))
            content=output[name]
            if PUBLIC and name in ('python.html','cpp.html'):
                marker=b'"coursePack":""'
                assert content.count(marker)==1, name
                book=output[f'practice/CodeTree-{Path(name).stem}-coursebook.zip']
                content=content.replace(marker,b'"coursePack":"'+base64.b64encode(book)+b'"',1)
            if PUBLIC and name in ('math.html','git.html'):
                assert content.count(b'"pack":""')==1
                workbook=output[f'practice/CodeTree-{Path(name).stem}.zip']
                content=content.replace(b'"pack":""',b'"pack":"'+base64.b64encode(workbook)+b'"',1)
            z.writestr(info,content,compress_type=zipfile.ZIP_DEFLATED)
    output['CodeTree-Park.zip']=portable.getvalue()
    target=ROOT/'docs' if PUBLIC else ROOT
    for name,content in output.items():
        path=target/name
        path.parent.mkdir(parents=True,exist_ok=True)
        if not path.is_file() or path.read_bytes()!=content:
            path.write_bytes(content)
    print('Public site in docs/' if PUBLIC else 'Local site ready')
    return tracks

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser(description=__doc__)
    modes=parser.add_mutually_exclusive_group()
    modes.add_argument('--pages',action='store_true',help='Create docs/ without any personal settings or notes.')
    modes.add_argument('--notes',action='store_true',help='Create local worksheets only if none already exist.')
    modes.add_argument('--add-maps',action='store_true',help='Only add the new maps to an existing Obsidian course.')
    modes.add_argument('--add-regions',action='store_true',help='Add regional canvases and indexes to a course with station maps.')
    modes.add_argument('--add-courses',action='store_true',help='Add missing Python course notes without changing any existing notes.')
    modes.add_argument('--add-cpp-courses',action='store_true',help='Add missing C++ course notes without changing existing notes.')
    modes.add_argument('--add-math',action='store_true',help='Add only missing math notes and the math map to an existing course.')
    modes.add_argument('--add-git',action='store_true',help='Add only missing Git notes and the Git map to an existing course.')
    args=parser.parse_args()
    if args.add_git:
        from gitisle.materials import install
        install()
    tracks=build()
    if args.add_courses or args.add_cpp_courses:
        from course_notes import install_courses
        install_courses(tracks, 'cpp' if args.add_cpp_courses else 'python')
    if args.add_math:
        from maths.worksheets import install_math
        install_math(tracks)
    if args.notes:
        from notes import publish
        publish(tracks)
    if args.add_maps or args.add_regions:
        from trail_notes import install_addenda
        install_addenda(tracks,regions_only=args.add_regions)
