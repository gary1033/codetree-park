# -*- coding: utf-8 -*-
"""Render navigable weekly worksheets and a Canvas. Existing user notes are never overwritten."""
import json, re, random
from pathlib import Path
from site_config import site_path, PUBLIC, LOCAL
from intensive import workbook
from pathways import ROOT, CS, DEST, VAULT, PORTAL, LANGUAGES

def wiki(note, label=None):
    target=(DEST/note).relative_to(VAULT).as_posix()
    return '[['+target+'|'+(label or note.split('/')[-1])+']]'

def web(data,label,frag='tree'):
    return f"[{label}]({site_path(data['track']+'.html')}#{frag})"

def fm(title, chapter, lang, tags='learning/course', created='2026-12-20', **fields):
    tags=[tags, '電腦科學']+(['python' if lang=='Python' else 'cpp'] if lang else [])
    vals=dict(title=title,course=lang+' 精進之路' if lang else '程式學習入口',chapter=chapter,status='規劃中',tags=tags,created=created,**fields)
    return '---\n'+''.join(k+': '+json.dumps(v,ensure_ascii=False)+'\n' for k,v in vals.items())+'---\n\n'

def codeify(s):
    tokens=['a = [[1], [2]]','b = a.copy()','b[0].append(9)','b[0] = [9]','python .\\week01.py --check','a = [row, row]','add_case(name, cases=[])','cases = cases or []','__main__','__init__','(n, 1)','(n,)','stats.exe 檔名 --top K','--format json','--top K','events.tsv','points.tsv','dirty.tsv','__iter__','ctest --test-dir build --output-on-failure','std::move','auto b = a','auto& c = a','const auto&','total(const vector<int>&)','first_field(string_view)','span<const int>','span<const double>','vector<int>','vector<vector<int>>','vector<Record>','greater<int>','cmp(x,x)','-DNDEBUG','--check','--strict','-g -O0','pyproject.toml']
    return re.sub('|'.join(re.escape(t) for t in sorted(tokens,key=len,reverse=True)),lambda m:'`'+m.group()+'`',s)

def resource(r):
    title=f"[{r['title']}]({r['url']})"
    return f"- {title} · {r['author']} · {r['kind']} · {r['lang']} · {r['cost']}\n  - {codeify(r['note'])}"

def pages(d):
    from steps.sheets import worksheet
    W,B,R,N=d['weeks'],d['branches'],d['res'],d['names']
    atlas=d['atlas']
    exploration=wiki(atlas['index'],'探索地圖')+'　·　'+wiki(atlas['routesNote'],'作品路線')+'　·　'+wiki(atlas['canvas'],'探索分支樹')
    lang,track,pre=d['lang'],d['track'],d['prefix']
    def wk(n,short=False):
        return wiki(W[n-1]['note'],f"{pre}{n:02}" if short else None)
    home=wiki(N['home'],lang+' 總覽')
    pack=wiki(N['packNote'],'練習包與環境')
    res=wiki(N['resNote'],'教材索引')
    plan=wiki(N['planNote'],'學習紀錄')
    canvas=wiki(N['canvas'],'分支圖')
    docs={}
    paths=[]
    for b in B:
        i=b['i']
        label=wiki(b['note'],b['name'])
        paths.append(f"### {b['tag']} · {label}\n\n{b['desc']} 約 {len(b['ids'])*5} 小時。\n\n"+'\n'.join(f"- {wk(n)}" for n in b['ids']))
        alternatives='、'.join(wiki(x['note'],x['name']) for x in B[1:5] if x!=b)
        if i==0:
            bridge=f'先選一條想做的分支。可選 {alternatives}。每一條都能獨立完成。'
        elif i==5:
            bridge=f'把重現命令、資料規模、正確性檢查與限制記在{plan}，再回到{home}挑戰下一個問題。'
        else:
            bridge='完成作品後可直接前往 '+wiki(B[5]['note'],'專題實作')+f'，也可先探索 {alternatives}。'
        labs='\n\n'.join(f"### {wk(n)}\n\n{W[n-1]['q']}\n\n**驗收**　{codeify(W[n-1]['check'])}" for n in b['ids'])
        docs[b['note']]=fm(lang+' '+b['name'],b['tag'],lang,branch=b['name'],hours=len(b['ids'])*5)+f"""# {lang} · {b['name']}

{home} · {canvas} · {web(d,'網頁分支','tree/'+str(i))}

{b['desc']}

> [!info] 起點與成果
> {b['need']}
>
> 完成 {len(b['ids'])} 個單元，共約 {len(b['ids'])*5} 小時。最後交付**{b['project']}**。

## 單元里程碑

{labs}

## 完成後

{bridge}

{pack} · {res} · {plan}
"""
        for j,n in enumerate(b['ids']):
            w=W[n-1]
            back=wk(n-1) if j else wiki(b['note'],'分支起點')
            onward=wk(n+1) if j<len(b['ids'])-1 else (wiki(B[5]['note'],'挑戰專題') if 1<=i<=4 else home)
            related=''
            if w['related']!='-':
                p=CS/w['related']
                assert Path(str(p)+'.md').is_file(),p
                related=f"\n## 相關筆記\n\n[[{p.relative_to(VAULT).as_posix()}|{p.name}]]\n"
            core='\n'.join(resource(R[k]) for k in w['refs'][:2])
            more='\n'.join(resource(R[k]) for k in w['refs'][2:])
            task='第一個練習刻意保留了未完成的 snapshot。先預測、執行，再修到測試通過。' if n==1 else '動手之前，先用一個最小輸入寫下預期結果。'
            station=f'{pre}{n:02}'
            info=d['trails']['stations'][station]
            prerequisites=wiki(N['trailIndex']+'#'+station+' '+info['label'],'查看直接先備')
            trace=web(d,'追溯所有先備',f'map/pre-{station}/{station}')
            docs[w['note']]=fm(lang+' · '+w['title'],f'{pre}{n:02}',lang,'learning/practice',branch=b['name'],hours=5)+f"""# {pre}{n:02}　{w['title']}

{home} · {label} · {web(d,'單元網頁','week/'+str(n))} · {web(d,'編輯執行本章程式','week/'+str(n)+'/run')}

> [!info] 動手前先確認
> {info['ability']}
>
> {prerequisites}　·　{trace}

> [!question] 先做預測
> {w['q']}

{codeify(w['concept'])}

{workbook(d,f'{pre}{n:02}','week/'+str(n))}{worksheet(track,f'{pre}{n:02}',d['lessons'][f'{pre}{n:02}'],'week/'+str(n))}

## 先看這兩份

{core}

## 動手練習

{task} {pack} 附有環境說明與資料規格。

- [ ] **預測與精讀**（50 分鐘）　用自己的話回答開頭的問題。
- [ ] **{lang} 實作**（130 分鐘）　{codeify(w['lab'])}
- [ ] **測試與除錯**（80 分鐘）　{codeify(w['check'])}
- [ ] **回顧與重寫**（40 分鐘）　{codeify(w['review'])}

> [!tip]- 延伸挑戰
> {codeify(w['extra'])}

## 實作紀錄

- 我的預測與理由：
- 能重現問題的最小輸入：
- 實際輸出與修正：
- 作品路徑與測試命令：
- 下次想驗證的問題：

## 延伸資源

{more}
{related}
---

上一站 · {back}　｜　下一站 · {onward}

{plan} · {res}
"""
    diagram='\n'.join(f'    S --> B{i}["{b["name"]}<br>{pre}{b["ids"][0]:02}–{pre}{b["ids"][-1]:02}"]\n    B{i} --> F' for i,b in enumerate(B[1:5],1))
    docs[N['home']]=fm(lang+' 技能樹','course-index',lang,hours=120)+f"""# {lang} 技能樹

{web(d,'互動技能樹')}　·　{canvas}　·　{pack}　·　{res}　·　{plan}

**大區導覽**　{wiki(N['regionCanvas'],'18 大區總覽')}　·　{wiki(N['regionIndex'],'36 條支線')}　·　{web(d,'網頁全景','map/panorama')}

**橫向探索**　{wiki(N['trailGuide'],'39 條路線')}　·　{wiki(N['trailCanvas'],'84 站地圖')}　·　{wiki(N['trailIndex'],'先備索引')}　·　{web(d,'從第一站出發','map/world/'+d['prefix']+'01')}

**自由選修**　{exploration}

已有想完成的作品時，可以直接從{web(d,'15 條作品路線','routes')}出發。12 個領域共 60 個選修，時數和進度與主線分開計算。

> [!tip] 今天從這裡開始
> 先做{web(d,'六題起點測驗','quiz')}，再打開 {wk(1)}。如果每題都能解釋，先試做 {wk(6)} 的驗收，再挑不熟的主題回頭補強。

## 目標與先備能力

{B[0]['need']} {B[0]['desc']} {B[5]['desc']} 這門課只需要 {lang}，可以獨立修完。

## 選擇路線

```mermaid
flowchart TD
    S["語言基礎<br>{pre}01–{pre}06"]
    F["專題實作<br>{pre}23–{pre}24"]
{diagram}
```

- **完整路線**　主幹 6 個單元、四條分支各 4 個單元、專題 2 個單元，共約 120 小時。每週 5 小時約 24 週，每週 10 小時約 12 週。
- **先完成一份專題**　主幹、任一分支、專題，合計 12 個單元共約 60 小時。其餘分支可以日後再補。
- **進度**　網頁與筆記分開保存。可從網頁下載 Markdown 進度表，貼入{plan}。單元編號固定，可按興趣調整分支順序。

## 所有單元

"""+'\n\n'.join(paths)+'\n\n'+wiki(PORTAL,'回到選課首頁')+'\n'
    zipurl=site_path('practice/CodeTree-'+track+'.zip')
    docs[N['packNote']]=fm(lang+' 開始練習','setup',lang)+f"""# {lang} 開始練習

{home} · {wk(1)} · {web(d,'第一個單元','week/1')}

先開啟[{'下載練習包' if PUBLIC else '本機練習包'}]({zipurl})，或使用網頁下方的「下載練習包」。解壓到獨立資料夾後再修改，避免寫在壓縮檔內。

"""+(ROOT/'practice'/track/'README.md').read_text('utf-8').split('\n',1)[1].lstrip()+f"""

## 一個單元的五小時

| 步驟 | 時間 | 產出 |
|---|---|---|
| 預測與精讀 | 50 分鐘 | 最小範例、預測與理由 |
| 獨立實作 | 130 分鐘 | 可執行的程式 |
| 測試與除錯 | 80 分鐘 | 一個能抓到舊錯誤的測試 |
| 回顧與重寫 | 40 分鐘 | 關掉參考答案，重寫關鍵函式 |

{res} · {plan}
"""
    docs[N['planNote']]=fm(lang+' 學習紀錄','tracker',lang)+f"""# {lang} 學習紀錄

{home} · {web(d,'網頁進度','progress')} · {canvas}

> [!info] 保存自己的成果
> 在網頁「學習進度」可下載本課程的 Markdown 進度表，貼到下方留存。網頁進度另存在本機瀏覽器，更換瀏覽器或移動檔案前請先匯出本課程的 JSON。只有相同課程的備份才能合併。這裡的勾選不會回寫網頁。

## 完成標準

能說明觀念、獨立完成實作、以反例驗證，並留下一次除錯或重寫紀錄，即可勾選該單元。

"""+'\n\n'.join("### "+b['name']+'\n\n'+'\n'.join('- [ ] '+wk(n) for n in b['ids']) for b in B)+"""

## 回顧模板

- 日期與實際時數：
- 我原本的假設：
- 反例或量測結果：
- 修正與代價：
- 下次不看提示要重寫的函式：

## 網頁進度快照
"""
    groups=[]
    for kind in ['影片','教材','文件','書籍','互動','習題']:
        rs=[(k,r) for k,r in R.items() if r['kind']==kind]
        chunks=[]
        for k,r in sorted(rs,key=lambda z:next((w['n'] for w in W if z[0] in w['refs']),100)):
            tags='、'.join([wk(w['n'],True) for w in W if k in w['refs']]+[wiki(t['note'],t['code']) for t in atlas['topics'] if k in t['refs']])
            chunks.append(resource(r)+'\n  - 適用單元　'+tags)
        groups.append('## '+kind+f'（{len(rs)}）\n\n'+'\n'.join(chunks))
    docs[N['resNote']]=fm(lang+' 教材索引','resources',lang)+f"""# {lang} 教材索引

{home} · {web(d,'搜尋及篩選','library')} · {pack}

{exploration}

共 {len(R)} 份。每個單元先看指定兩份，再按需求查閱延伸內容。繁中技術文件可能保留部分英文段落。書籍連到作者或出版社，另購書籍不列為必修。LeetCode 可能要求登入或瀏覽器驗證，各題都有本機練習可以獨立完成。

外部教材需要連線。線上工具只使用可公開的練習資料。整理日期為 2026-12-20。

"""+'\n\n'.join(groups)+'\n'
    assert len(docs)==34
    return docs
def graph(D):
    W,B=D['weeks'],D['branches']
    nodes,edges=[],[]
    rng=random.Random(D['track'])
    names,lang=D['names'],D['lang']
    def uid():
        return f'{rng.getrandbits(64):016x}'
    def card(x,y,width,height,color,text):
        nid=uid()
        nodes.append(dict(id=nid,type='text',x=x,y=y,width=width,height=height,color=color,text=text))
        return nid
    def arrow(src,dst,color):
        edges.append(dict(id=uid(),fromNode=src,fromSide='bottom',toNode=dst,toSide='top',toEnd='arrow',color=color))
    home=card(435,-180,650,150,'4','## '+wiki(names['home'],lang+' 技能樹')+'\n\n每單元 5 小時 · 全修 120 小時 · 單一分支加主幹與專題 60 小時\n\n'+wiki(names['packNote'])+'　'+wiki(names['resNote'])+'　'+wiki(names['planNote']))
    foundation=card(435,40,650,300,'4','## '+wiki(B[0]['note'],'語言基礎')+' · 30 小時\n\n'+'\n'.join('- '+wiki(w['note']) for w in W[:6])+'\n\n通過驗收後，從下方任選一條分支。')
    arrow(home,foundation,'4')
    final=card(435,1620,650,220,'3','## '+wiki(B[5]['note'],'專題實作')+' · 10 小時\n\n- '+wiki(W[22]['note'])+'\n- '+wiki(W[23]['note'])+'\n\n從任一分支的作品出發，交付測試、重現命令與限制。')
    for idx,c in enumerate(['2','5','6','4']):
        b=B[idx+1]
        x=idx*400
        head=card(x,470,320,160,c,'### '+wiki(b['note'],b['tag']+' · '+b['name'])+'\n\n20 小時 · '+b['project']+'\n\n點標題看分支起點與驗收。')
        arrow(foundation,head,c)
        for j,n in enumerate(b['ids']):
            w=W[n-1]
            tail=card(x,690+j*210,320,150,c,'**'+wiki(w['note'])+'**\n\n'+w['q'])
            arrow(head,tail,c);head=tail
        arrow(head,final,c)
    return dict(nodes=nodes,edges=edges)

def portal(data):
    text=fm('選擇程式學習路線','portal','')+f"""# 選擇程式學習路線

[開啟選課首頁]({site_path('index.html')})　·　[圖解教室 Python 共用與複製]({site_path('steps.html')}#python)　·　[C++ 傳值與參考]({site_path('steps.html')}#cpp)

先猜下一步　[Python 起步練習]({site_path('steps.html')}#practice/python)　·　[C++ 起步練習]({site_path('steps.html')}#practice/cpp)。先從八題開始，選「共用資料」能看兩個名字如何連到同一份資料。

{wiki('01 橫向學習地圖','從 18 大區出發，查看各站先備與跨域作品')}

十一座島分開保存進度。數學島的 208 個單元約需 232 小時，跨島週計畫可以安排十一座島的課程與先修。以下週數只估算 Python 與 C++ 的 24 章主線，選修與分級課另計。

- **分開專攻**　每週 10 小時專心學一門，約 12 週修完。再接續另一門，兩門合計約 24 週。
- **同時學習**　每週 Python 和 C++ 各 5 小時，各完成一個單元，約 24 週修完兩門。
- **先做一份作品**　只完成一門的主幹、任一分支及專題，約 60 小時。

"""
    for d in data.values():
        n=d['names']
        text+=f"""## {wiki(n['home'],d['lang']+' 技能樹')}

{d['branches'][0]['desc']} 可選{'、'.join(x['name'] for x in d['branches'][1:5])}。

{wiki(n['regionCanvas'],'18 大區總覽')} · {wiki(n['regionIndex'],'36 條支線')} · {web(d,'網頁全景','map/panorama')}

{web(d,'開啟網頁','map')} · {web(d,'起點測驗','quiz')} · {wiki(n['canvas'],'分支圖')} · {wiki(n['resNote'],'教材索引')} · {wiki(n['planNote'],'學習紀錄')}

**自由選修**　{wiki(d['atlas']['index'],'12 個領域與 60 個方向')} · {wiki(d['atlas']['routesNote'],'15 條作品路線')} · {wiki(d['atlas']['canvas'],'探索分支樹')} · {web(d,'開啟動態群島','atlas')}

從 {wiki(d['weeks'][0]['note'])} 開始，先看{wiki(n['packNote'],'練習包與環境')}。

"""
    return text

def artifacts(tracks,math_model=None):
    from discovery_notes import write_atlas
    from trail_notes import addenda
    from course_notes import BOOKS, course_files
    from classroom import attach_lessons
    for track in tracks.values():
        if 'lessons' not in track:
            attach_lessons(track)
    files={PORTAL+'.md':portal(tracks).rstrip()+'\n'}
    for d in tracks.values():
        files.update({k+'.md':v.rstrip()+'\n' for k,v in pages(d).items()})
        files[d['names']['canvas']]=json.dumps(graph(d),ensure_ascii=False,indent=2)+'\n'
        files.update(write_atlas(d))
    files.update(addenda(tracks))
    for key in ('cpp', 'python'):
        track=tracks[key]
        files.update(course_files(track))
        graded=wiki(BOOKS[key].INDEX,track['lang']+' 分級課表')+'　·　'+web(track,'網頁分級課程','courses')
        projects=sum(bool(u['milestones']) for u in track['coursebook'].values())
        graded+=f'　·　252 堂課與 {projects} 個專題'
        for name in (PORTAL,track['names']['home']):
            path=name+'.md'
            files[path]=re.sub(r'(?m)^# [^\n]+',lambda m:m.group()+'\n\n'+graded,files[path],count=1)
    from maths.worksheets import worksheets, MAP, INDEX, href
    files.update(worksheets(tracks,math_model))
    math=wiki(INDEX,'數學島')+'　·　'+wiki(MAP,'分支地圖')+'　·　'+href('map','動態地圖')+'　·　'+href('projects','實作專題')+'　·　'+href('plan','跨島計畫')
    files[PORTAL+'.md']=re.sub(r'(?m)^# [^\n]+',lambda m:m.group()+'\n\n'+math,files[PORTAL+'.md'],count=1)
    from gitisle import INDEX as git_index, CANVAS as git_map
    from gitisle.materials import worksheets as git_worksheets
    files.update(git_worksheets())
    git=wiki(git_index,'Git 時光島')+'　·　'+wiki(git_map,'學習地圖')+f"　·　[第一次提交]({site_path('git.html')}#learn/G01)　·　[自由練習]({site_path('git.html')}#lab)"
    files[PORTAL+'.md']=re.sub(r'(?m)^# [^\n]+',lambda m:m.group()+'\n\n'+git,files[PORTAL+'.md'],count=1)
    from studios import TRACKS, course
    from studios.materials import names, worksheets as studio_worksheets
    links=[]
    for track in TRACKS:
        model=course(track)
        paths=names(model)
        files.update(studio_worksheets(track))
        links.append(wiki(paths['index'],model['name'])+'　·　'+wiki(paths['canvas'],'學習地圖')+
                     f"　·　[{model['lab']}]({site_path(track+'.html')}#lab)")
    files[PORTAL+'.md']=re.sub(r'(?m)^# [^\n]+',lambda m:m.group()+'\n\n'+'\n\n'.join(links),files[PORTAL+'.md'],count=1)
    verify(files,tracks)
    return files

def verify(files,tracks):
    from trail_notes import DIRECTORY
    from course_notes import BOOKS
    math_files=[k for k in files if k.startswith('數學島/')]
    assert len(files)==895+226+8*50 and sum(name.endswith('.md') for name in files)==887+225+8*49
    assert sum(k.startswith('Git 時光島/') for k in files)==50
    assert len(math_files)==226 and sum(s.endswith('.canvas') for s in math_files)==1
    for key, count in (('python',289),('cpp',374)):
        book = tracks[key]['coursebook']
        syllabus = BOOKS[key]
        assert sum(k.startswith(syllabus.FOLDER+'/') for k in files)==count and syllabus.INDEX+'.md' in files
        for uid, u in book.items():
            text=files[syllabus.note_name(u)+'.md']
            assert all(v in text for v in (u['title'],u['task'],u['lead'],u['code'].rstrip(),'#learn/'+uid+'/task)')),uid
            assert all(s in text for s in [u['worked']['question'], *u['worked']['steps'], '#learn/'+uid+'/predict)']),uid
            assert u['term']['text'] in text and u['extra']['why'] in text,uid
            assert all(url.replace('(', '%28').replace(')', '%29') in text for _,url in u['term']['readings']),uid
            assert all(wiki(syllabus.note_name(book[k])).split('|')[0]+'|' in text for k in u['prior']),uid
            assert all('- [ ] '+line in text for line in u['milestones']),uid
            if key == 'cpp':
                assert '查這堂用到的 C++ 語法' in text
                assert ('解法新增的語法' in text) == bool(u['answerSyntax'])
                for n, word in u['syntax']+u['answerSyntax']:
                    hint = tracks[key]['cppSyntax'][word]
                    assert '第 '+str(n)+' 行　`'+hint['label']+'`' in text, (uid,n,word)
                    assert hint['text'] in files[syllabus.SYNTAX+'.md']
            if 'workshop' in u:
                w=tracks[key]['workshops'][u['workshop']]
                assert w['title'] in text and '#learn/'+uid+'/native)' in text
                if uid==w['entry']:
                    assert w['expected'] in text and all(s in text for s in w['steps']),uid
    from steps.sheets import routes,complete
    from trail_notes import station_data
    for D in tracks.values():
      _,sources=station_data(D)
      guides=complete(D['track'])
      for key,route in routes(D).items():
          path=sources[key]['note'] if key in sources else BOOKS[D['track']].note_name(D['coursebook'][key])
          doc=files[path+'.md']
          g=guides[key]
          assert doc.count('## 逐行圖解與記憶體')==1 and f"#{route}/trace/{g['index']+1}/{g['at']+1})" in doc,key
      assert all(r['url'] in files[D['names']['resNote']+'.md'] for r in D['res'].values())
      for CANVAS in [D['names']['canvas'],D['atlas']['canvas'],D['names']['trailCanvas'],D['names']['regionCanvas']]:
        canvas=json.loads(files[CANVAS])
        nodes=canvas['nodes']
        ids={x['id'] for x in nodes}
        allids=[x['id'] for x in nodes+canvas['edges']]
        assert len(allids)==len(set(allids)) and all(re.fullmatch('[0-9a-f]{16}',x) for x in allids)
        assert all(e['fromNode'] in ids and e['toNode'] in ids for e in canvas['edges'])
        for i,a in enumerate(nodes):
            for b in nodes[i+1:]:
                assert (a['x']+a['width']<=b['x'] or b['x']+b['width']<=a['x'] or a['y']+a['height']<=b['y'] or b['y']+b['height']<=a['y'])
        content=D['weeks'] if CANVAS==D['names']['canvas'] else D['atlas']['topics']
        if CANVAS==D['names']['regionCanvas']:
            assert len(nodes)==24 and len(canvas['edges'])==4
            coords={n['id']:n['x'] for n in nodes}
            assert all(coords[e['fromNode']]<coords[e['toNode']] for e in canvas['edges'])
            index=files[D['names']['regionIndex']+'.md']
            for j,land in enumerate(D['trails']['lands'],1):
                heading=f"{j:02} {land['name']}"
                assert ('#'+heading+'|') in files[CANVAS] and ('## '+heading+'\n') in index
                url='#map/region-'+land['id']
                assert (url+')') in files[CANVAS] and (url+')') in index
                for part in range(1,len(land['parts'])+1):assert url+'-'+str(part)+')' in index
            for unit in D['weeks']+D['atlas']['topics']:
                assert wiki(unit['note']).split('|')[0]+'|' in index
            continue
        if CANVAS==D['names']['trailCanvas']:
            content=D['weeks']+D['atlas']['topics']
            assert len(nodes)==85
            coords={n['id']:n['x'] for n in nodes}
            assert all(coords[e['fromNode']]<coords[e['toNode']] for e in canvas['edges'])
        assert all(wiki(w['note']) in files[CANVAS] for w in content)
    planned={(DEST/k).resolve() for k in files}
    refs=0
    for name,raw in files.items():
        path=(DEST/name).resolve()
        assert path.is_relative_to(DEST.resolve())
        doc=re.sub(r'(?ms)^(?:> )?~~~(?:python|cpp|text|powershell)\n.*?^(?:> )?~~~$', '',raw)
        doc=re.sub(r'`[^`]*`','',doc)
        for value in re.findall(r'\[\[([^\]]+)\]\]',doc):
            key,_,heading=value.partition('|')[0].partition('#')
            assert key and '..' not in Path(key).parts and not Path(key).is_absolute(),(name,key)
            p=(VAULT/(key if key.endswith('.canvas') else key+'.md')).resolve()
            if p.is_relative_to(DEST.resolve()):
                assert p in planned,(name,key)
                if heading:assert ('## '+heading+'\n') in files[p.relative_to(DEST.resolve()).as_posix()],heading
                if name.startswith('數學島/') and p.relative_to(DEST.resolve()).parts[0]!='數學島':
                    assert any(p.relative_to(DEST.resolve()).as_posix().startswith(book.FOLDER+'/') for book in BOOKS.values()),(name,key)
                elif name not in (PORTAL+'.md',DIRECTORY+'.md') and p.name!=PORTAL+'.md':
                    assert p.relative_to(DEST.resolve()).parts[0]==name.split('/')[0],(name,key)
            else:
                assert not PUBLIC and p.is_relative_to(CS.resolve()) and p.is_file(), (name,key)
            refs+=1
    graphs=[path for path in files if path.endswith('.canvas')]
    assert len(graphs)==17
    for path in graphs:
        graph=json.loads(files[path])
        nodes={node['id'] for node in graph['nodes']}
        assert nodes and len(nodes)==len(graph['nodes']),path
        assert all({edge['fromNode'],edge['toNode']}<=nodes for edge in graph['edges']),path
    print(f"{len(files)} files, {refs} internal links and {len(graphs)} Canvas graphs verified.")

def publish(data):
    files=artifacts(data)
    if PUBLIC:raise RuntimeError('A Pages build cannot write local notes.')
    if not LOCAL.is_file():CS.mkdir(parents=True,exist_ok=True)
    assert CS.is_dir() and DEST.resolve().parent==CS.resolve()
    existing=[name for name in files if (DEST/name).exists()]
    if existing:
        raise FileExistsError('Existing notes left untouched: '+str(existing[:3]))
    DEST.mkdir(exist_ok=True)
    for name,content in files.items():
        p=DEST/name
        p.parent.mkdir(parents=True,exist_ok=True)
        with p.open('x', encoding='utf-8', newline='\n') as f:
            f.write(content)
        assert p.read_text('utf-8')==content
    print(DEST)
