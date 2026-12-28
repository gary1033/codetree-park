"""Render the same derivations, linked notes and reproducible workbooks for Obsidian."""
from pathlib import Path
import hashlib
import json
import re
from . import INDEX, LEVELS, required
from .links import integration
from .markup import display, proof, simple, text
from site_config import site_path, DEST, PUBLIC, CS
from notes import wiki
from course_notes import fold, fence, unit_link

MAP='數學島/01 分支地圖.canvas'
FOLDER='數學島/'


def front(title,key,kind='入口',minutes=None,prior=None):
    data=dict(title=title,course='數學島',chapter=key,status='規劃中',stage=kind,
              tags=['learning/math','電腦科學','數學'],created='2026-12-28')
    if minutes: data['minutes']=minutes
    if prior:data['prerequisites']=prior
    return '---\n'+''.join(k+': '+json.dumps(v,ensure_ascii=False)+'\n' for k,v in data.items())+'---'


def href(path,text):
    return f"[{text}]({site_path('math.html')}#{path})"


def zone_name(z):
    return f"數學島/{z['id']} {z['name']}/00 {z['name']}"


def unit_name(z,u):
    return f"數學島/{z['id']} {z['name']}/{u['id']} {u['title']}"


def graph(model):
    nodes=[];edges=[]
    def key(name):return hashlib.sha256(('math/'+name).encode()).hexdigest()[:16]
    for i,z in enumerate(model['regions']):
        col,row=i%4,i//4
        group=z['family']
        if not col:
            nodes.append(dict(id=key(group),type='text',x=0,y=row*410+60,width=220,height=190,color=str((4,5,2,6)[row]),
                              text='# '+group+'\n\n'+wiki(INDEX,'數學島首頁')+'\n\n'+href('diagnosis','起點診斷')))
        topic='\n'.join(f"{j+1}. {t}" for j,t in enumerate(z['topics']))
        k=z['ids'][-1]
        body=f"## {z['id']} {wiki(zone_name(z),z['name'])}\n\n{topic}\n\n"
        body+=wiki(unit_name(z,model['units'][k]),model['units'][k]['title'])+'\n\n'
        body+=href('area/'+z['id'],'打開課表')+'　'+href('plan/area-'+z['id'],'排週計畫')
        nodes.append(dict(id=key(z['id']),type='text',x=320+col*490,y=row*410,width=386,height=320,
                          text=body,color=str((4,5,2,6)[row])))
        prev=group if not col else model['regions'][i-1]['id']
        edges.append(dict(id=key('edge/'+z['id']),fromNode=key(prev),toNode=key(z['id']),fromSide='right',toSide='left',toEnd='arrow'))
    ids={node['id'] for node in nodes}
    required(len({n['id'] for n in nodes+edges})==len(nodes)+len(edges)==36,'canvas ids')
    required(all(e['fromNode'] in ids and e['toNode'] in ids for e in edges),'canvas edges')
    for i,a in enumerate(nodes):
        for b in nodes[i+1:]:
            required(a['x']+a['width']<=b['x'] or b['x']+b['width']<=a['x'] or
                     a['y']+a['height']<=b['y'] or b['y']+b['height']<=a['y'],'overlapping areas')
    return json.dumps(dict(nodes=nodes,edges=edges),indent=2,ensure_ascii=False)+'\n'


def worksheets(tracks,model=None):
    if model is None:model=integration(tracks)
    regions,units,courses=model['regions'],model['units'],model['courses']
    files={MAP:graph(model)}
    zones={z['id']:z for z in regions}
    def link(k,caption=None):
        u=units[k]
        return wiki(unit_name(zones[u['area']],u),caption or (k+' '+u['title']))
    def course(k):
        return unit_link(tracks[courses[k]['track']],k)
    def zone(z):return wiki(zone_name(z),z['id']+' '+z['name'])
    def write(name,parts):
        required(not re.search(r'[?*:|<>"#\[\]\\]',name),name)
        required(name+'.md' not in files,'duplicate worksheet',name)
        files[name+'.md']='\n\n'.join(parts).rstrip()+'\n'
    def refs(k):
        return '\n'.join(f'- [{name}]({url})　{hint}' for name,url,hint in model['sources'][k])
    welcome=wiki(INDEX,'數學島')+'　·　'+wiki(MAP,'分支地圖')
    index=[front('數學島 · 學習入口','M'),'# 數學島',
           wiki(MAP,'開啟分支地圖')+'　·　'+href('map','動態地圖')+'　·　'+href('catalog','搜尋課文')+'　·　'+href('guide','方向速查')+'　·　'+href('symbols','符號字典')+'　·　'+href('diagnosis','能力診斷'),
           '四條主線共有 16 個大區、48 個方向。每個方向依序練習基礎、應用、進階和方向專題，每區最後再選一個整合專題。',
           '> [!tip] 第一週\n> 先做診斷，選一個想完成的作品。進入大區查看先修，每週共用 10 小時。先猜實驗結果，再展開推導，最後用一種語言完成挑戰。第二種語言可作為移植練習。',
           href('projects','挑選實作專題')+'　·　'+href('plan','排跨島計畫')+'　·　'+href('progress','下載雙語練習包與備份進度')+'　·　'+href('diagnosis/review','錯題複習'),
           '每行 LaTeX 公式下都附有推導理由。點選推導下方的動態圖解連結，可直接回到那一步，播放數值變化，或把範例送進實驗室。',
           '全島估計 232 小時，完整作品深化和複習另計。各島進度分開保存。此處的核取方塊是自己的學習紀錄，與瀏覽器進度分開。Canvas 箭頭是建議選課方向，各課列出實際建議先修。']
    for i,z in enumerate(regions):
        if not i%4:index.append('## '+z['family'])
        index.append('### '+zone(z)+'\n\n'+z['mission']+'\n\n'+' → '.join(z['topics'])+'　·　'+link(z['ids'][-1]))
        heading=zone(z)
        body=[front(z['name'],z['id'],'大區'),'# '+z['id']+' '+z['name'],welcome,
              href('area/'+z['id'],'網站大區')+'　·　'+href('projects/'+z['id'],'本區專題')+'　·　'+href('diagnosis/'+z['id'],'本區診斷')+'　·　'+href('plan/area-'+z['id'],'本區週計畫'),
              z['mission']]
        prior=list(dict.fromkeys(p for k in z['ids'] for p in units[k]['prior'] if units[p]['area']!=z['id']))
        if prior:body+=['## 跨區先修','\n'.join('- '+link(k) for k in prior)]
        for j,topic in enumerate(z['topics']):
            g=model['guides'][z['ids'][j*4][1:3]]
            body+=['## '+topic,display(g['tex']),text(g['meaning']),text(g['scope']),
                   '**試著解釋**　'+text(g['question']),fold('看解法',text(g['solution'])),'\n'.join(f"- [ ] {LEVELS[units[k]['level']]}　{link(k)}　·　{units[k]['minutes']} 分" for k in z['ids'][4*j:4*j+4])]
        body+=['## 整合專題','- [ ] '+link(z['ids'][-1]),'## 跨島應用','\n'.join('- '+course(k) for k in model['pairs'][z['id']]),'## 延伸教材',refs(z['id'])]
        write(zone_name(z),body)
        for j,k in enumerate(z['ids']):
            u=units[k]; title=k+' '+u['title'];grade=LEVELS[u['level']]
            unit=[front(title,k,grade,u['minutes'],u['prior']),'# '+title,welcome+'　·　'+heading,
                  '　·　'.join(href('learn/'+k+mode,caption) for mode,caption in [
                      ('','課文'),('/proof','推導'),('/lab','互動實驗'),('/task/python','Python 挑戰'),('/task/cpp','C++ 挑戰')]),
                  f"{grade}　·　{u['topic']}　·　{u['minutes']} 分鐘"]
            if u['group']:
                g=model['guides'][k[1:3]]
                unit+=[fold('方向速查 · '+g['topic'],display(g['tex'])+'\n\n'+text(g['meaning'])+
                            '\n\n'+text(g['scope'])+'\n\n'+href('guide/'+z['id']+'/'+g['key'],'延伸練習'))]
            else:
                unit+=[href('guide/'+z['id'],'回顧本區三個方向的符號與延伸練習')]
            if u['prior']:unit.append('建議先修　'+'　·　'.join(link(p) for p in u['prior']))
            unit+=['## 先讀懂問題',text(u['lead']),text(u['teach']),'> [!info] 條件與符號\n> '+text(u['assume']),
                   '## 公式推導']
            unit.extend(proof(u,site_path('math.html')))
            unit+=['## 跟著算一次',text(u['example']),'> [!warning] 容易出錯的地方\n> '+text(u['trap']),'## 互動實驗',text(u['task']),
                   '輸入一行整數，以空白分開，依序為','\n'.join(f"- {simple(p['var'])}　{p['label']}　{p['lo']} 到 {p['hi']}" for p in u['params']),
                   '輸出一個數值，代表'+u['result']+'。',
                   '| 輸入 | 預期值 | 我的結果 | 解釋 |\n| --- | --- | --- | --- |\n'+'\n'.join(
                       f'| {simple(x)} | {simple(y)} | | |' for x,y in zip(u['inputs'],u['answers'])),
                   '- [ ] 先預測一組新的輸入，再核對實驗與程式結果。\n- [ ] 找出一組邊界或反例，說明理由。','## 自我檢查']
            for question in u['questions']:
                opts=question['options'];ans=question['answer']
                unit+=[text(question['q'])+'\n\n'+'\n'.join(f'- {chr(65+i)}　{text(v)}' for i,v in enumerate(opts)),
                       fold('查看解釋',chr(65+ans)+'　'+text(opts[ans])+'\n\n'+text(question['why']))]
            unit+=['## 雙語實作','同一題選一種語言寫出解法，另外一種可用來檢查整數除法、精度與邊界。']
            for lang,name in [('python','Python'),('cpp','C++')]:
                unit.append(fold(name+' 參考程式',fence(u['code'][lang],lang),'example'))
            if u['milestones']:
                unit+=['## 專題測試','先預測追加情境。回到課堂的編輯器，按「專題測試」一次驗證所有輸入。']
                for n,t in enumerate(u['scenarios'],5):
                    unit+=[f"**{n} · {text(t['title'])}**　輸入 {simple(t['stdin'])}",
                           fold('核對輸出與理由',simple(t['stdout'])+'　'+text(t['why']))]
                unit+=['## 專題交付','\n'.join('- [ ] '+text(s) for s in u['milestones'])]
            applied=[p for p,s in courses.items() if k in s['math']]
            if applied:unit+=['## 接到程式島','\n'.join('- '+course(p) for p in applied)]
            unit+=['## 我的推導與錯題','- 關鍵假設\n- 卡住的步驟或錯誤訊息\n- 作品、驗證方法與改進\n- 下次複習日期',
                   (link(z['ids'][j-1],'上一課') if j else heading)+'　·　'+(link(z['ids'][j+1],'下一課') if j+1<len(z['ids']) else heading)]
            write(unit_name(z,u),unit)
    write(INDEX,index)
    required(len(files)==226,'math file count')
    return files
def install_math(tracks):
    """Only add absent materials beneath the math folder in an existing course."""
    if PUBLIC or not DEST.is_dir() or DEST.resolve().parent!=CS.resolve():
        raise RuntimeError('Expected an existing local course.')
    from notes import artifacts
    all_files=artifacts(tracks)
    base=(DEST/'數學島').resolve()
    required(base.parent==DEST.resolve() and not (DEST/'數學島').is_symlink(), 'unexpected destination')
    chosen={k:v for k,v in all_files.items() if k.startswith(FOLDER)}
    for k in chosen:
        p=DEST/k
        required(p.resolve().is_relative_to(base) and not p.is_symlink(), k)
    made=0
    for k,content in chosen.items():
        p=DEST/k
        if p.exists():continue
        p.parent.mkdir(parents=True,exist_ok=True)
        with p.open('x',encoding='utf8',newline='\n') as f:
            f.write(content)
        required(p.read_text('utf8')==content,k)
        made+=1
    print(f'Added {made} files, preserved {len(chosen)-made} existing math files.')
    print(DEST/(INDEX+'.md'))
