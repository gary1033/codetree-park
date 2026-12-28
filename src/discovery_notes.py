# -*- coding: utf-8 -*-
"""Existing main course files stay independent from the electives."""
import json
import random
from notes import wiki, web, fm, resource
from site_config import site_path
from html import escape

def question_md(d,t):
    q=t['prompt']
    def safe(s):
        return escape(s,quote=False).replace('_','&#95;')
    opts='\n'.join(f"- {'ABC'[i]}　{safe(s)}" for i,s in enumerate(q['choices']))
    link=web(d,'在網頁作答','review/'+t['id'])
    return f"""## 一分鐘自測

{safe(q['question'])}

{opts}

> [!tip]- 展開答案與解析
> **{'ABC'[q['correct']]}**　{safe(q['reason'])}

{link}。網頁會記下最近一次選擇，答錯的題目可集中複習。這一題不影響實作進度。
"""

def write_atlas(d):
    from intensive import workbook
    from steps.sheets import worksheet
    lang, pre, a = d['lang'], d['prefix'], d['atlas']
    ts, groups, routes = a['topics'], a['groups'], a['routes']
    by_id={t['id']:t for t in ts}
    by_code={t['code']:t for t in ts}
    def link(k,code=True):
        t=by_id[k]
        return wiki(t['note'],(t['code']+' ' if code else '')+t['title'])
    def unit(n):
        return wiki(d['weeks'][n-1]['note'],f"{pre}{n:02} "+d['weeks'][n-1]['title'])
    def topiclist(ids):
        return '\n'.join(f"- {link(k)} · 約 {by_id[k]['h']} 小時" for k in ids)
    start=wiki(a['index'],'探索地圖')
    paths=wiki(a['routesNote'],'作品路線')
    tree=wiki(a['canvas'],'探索分支樹')
    course=wiki(d['names']['home'],'主線技能樹')
    library=wiki(d['names']['resNote'],'教材索引')
    zipurl=site_path('practice/CodeTree-'+d['track']+'-electives.zip')
    pack=f"[下載 {lang} 選修練習包]({zipurl})"
    incoming=course+'　·　'+paths+'　·　'+tree+'　·　'+library
    header=fm(lang+' 探索地圖','atlas',lang,'learning/atlas')+f"""# {lang} 探索地圖

{incoming}

{web(d,'開啟動態群島','atlas')}　·　{web(d,'搜尋 60 個選修','branches')}　·　{web(d,'我的路線與週計畫','journey')}

> [!tip] 先挑作品，再找缺的觀念
> 已經有目標時，先到{paths}挑一條，試做第一個選修的小例子。還在探索時，從下方 12 個領域各挑一項，看哪一份作品最想完成。每個方向都有先備單元、讀物、影片和可以驗證的任務。

## 時間與順序

- 主線有 24 個單元，共 120 小時。以下 60 個選修獨立計算，無須全部完成。
- 每週撥給這門課 5 小時，先用 1 小時試例、3 小時做作品、1 小時驗收。10 或 15 小時的題目可跨週接續。若每週專攻這門課 10 小時，則可排兩個短題或一個中題。
- 先備欄是建議複習的主線單元，能自己解釋和驗收即可前進。學習時數是估算，未包含安裝特殊工具、硬體採購、完整看完延伸書目或補修主線的時間。
- 網頁計畫依未完成任務重新分配時數。日常只勾選一處最方便，定期把網頁匯出的 Markdown 存進{wiki(d['names']['planNote'],'學習紀錄')}。兩邊不會自動同步。

## 一分鐘自測

每份學習單有一題繁中情境題與可展開的解析。也可以到{web(d,'網頁自測區','review')}選擇領域，每個領域五題。先判斷答案，再寫下自己的推理，最後展開解析比對。想追蹤答錯的題目時，請在網頁作答。

## 先做一道起步題

{pack}。每個領域一題，只需要標準函式庫。解壓後先讀 README.md，再執行對應題目。作答版預期顯示 0/5，請補完 solve，試著讓五項檢查都通過。最後才看 answers 的參考解。

"""+'\n'.join(f"- {link(g['warmup'])} · {by_id[g['warmup']]['warmup']['name']}" for g in groups)+"""

## 領域索引

"""
    docs={}
    for g in groups:
        n=g['i']+1
        jump=wiki(g['note'],g['name'])
        areas=topiclist(g['ids'])
        header+=f"### {n:02}　{jump}\n\n{g['desc']}\n\n{areas}\n\n"
        reaching=[p for p in routes if set(g['ids'])&set(p['ids'])]
        goals='\n'.join('- '+wiki(a['routesNote']+'#'+p['title'],p['title']) for p in reaching)
        docs[g['note']]=fm(lang+' · '+g['name'],f'area-{n:02}',lang,'learning/atlas')+f"""# {lang} · {g['name']}

{start}　·　{tree}　·　{web(d,'開啟這座島','atlas/'+g['id'])}

{g['desc']} 這個領域的五個選修可以獨立挑選。先檢查各方向的先備觀念，再看實作想交付什麼。

**起步題**　{link(g['warmup'])} · {by_id[g['warmup']]['warmup']['name']}　{pack}

## 選一份作品

"""+'\n\n'.join('### '+link(k)+'\n\n'+by_id[k]['lab']+'\n\n先備可看 '+'、'.join(unit(v) for v in by_id[k]['needs'])+f"。預估 {by_id[k]['h']} 小時。" for k in g['ids'])+'\n\n## 延伸到其他領域\n\n'+goals+'\n'
        for k in g['ids']:
            t=by_id[k]
            node=d['trails']['stations'][t['code']]
            prereqs=[unit(i) for i in t['needs']]+[link(by_code[k]['id']) for k in node['needs'] if k in by_code]
            prep=node['ability']+'\n\n'+'\n'.join('- '+target for target in prereqs)
            prep+='\n\n'+web(d,'追溯所有先備','map/pre-'+t['code']+'/'+t['code'])
            rr=[d['res'][key] for key in t['refs']]
            pair=[next(r for r in rr if r['kind']!='影片'),next(r for r in rr if r['kind']=='影片')]
            materials='\n'.join(resource(r) for r in pair)
            rest=[resource(r) for r in rr if r not in pair]
            if rest:materials+='\n\n### 延伸查閱\n\n'+'\n'.join(rest)
            onward=[]
            for p in routes:
                if k not in p['ids']:continue
                j=p['ids'].index(k)
                following=link(p['ids'][j+1]) if j+1<len(p['ids']) else unit(23)
                onward.append('- '+wiki(a['routesNote']+'#'+p['title'],p['title'])+'　→　'+following)
            hrs=t['h']//5
            warm=''
            if 'warmup' in t:
                w=t['warmup']
                warm=f"""## 起步題 · {w['name']}

{w['task']}

{pack}。解壓到新的資料夾，在該資料夾開啟 PowerShell，修改對應檔案的 `solve`。原始版本會得到 0/5，答案放在 `answers`。這一題只檢查核心觀念，完成後再接下方作品。

```powershell
{w['commands']}
```

> [!hint]- 點開提示
> {w['hint']}

"""
            docs[t['note']]=fm(lang+' · '+t['title'],t['code'],lang,'learning/elective',branch=g['name'],hours=t['h'])+f"""# {t['code']}　{t['title']}

{start}　·　{jump}　·　{web(d,'網頁學習單','elective/'+k)}　·　{web(d,'編輯執行本章程式','elective/'+k+'/run')}　·　{paths}

{t['why']}

**關鍵字**　{t['tags']}

## 建議先備

{prep}

{workbook(d,t['code'],'elective/'+k)}{worksheet(d['track'],t['code'],d['lessons'][t['code']],'elective/'+k)}

{question_md(d,t)}
{warm}## 實作與驗收

- [ ] **先試一個例子 · {hrs} 小時**　{t['first']}
- [ ] **動手做作品 · {hrs*3} 小時**　{t['lab']}
- [ ] **驗收與回顧 · {hrs} 小時**　{t['check']}

> [!warning] 容易忽略的地方
> {t['trap']}

## 先看這兩份

{materials}

## 我的實驗紀錄

- 預測與理由
- 環境、版本、測試資料與重現指令
- 預期結果、實際輸出與最小反例
- 作品位置
- 證據能支持的結論與尚未驗證的部分

## 接著可以做

""" + '\n'.join(onward)+'\n'
    header+='## 按電腦科學領域找方向\n\n下列領域名稱參照 [CS2023 知識領域]('+a['source']+')。問題和選修對應由本地圖整理，每一列提供切入點，未涵蓋該領域的全部必修內容。\n\n'
    for f in a['fields']:
        header+='### '+f['id']+' · '+f['name']+'\n\n'+f['question']+'　'+web(d,'篩選這個領域','branches/'+f['id'])+'\n\n'
        header+='、'.join(link(key,False) for key in f['ids'])+'\n\n'
    docs[a['index']]=header
    text=fm(lang+' 作品路線','projects',lang,'learning/atlas')+f"""# {lang} 作品路線

{start}　·　{tree}　·　{web(d,'加入網頁路線','routes')}　·　{web(d,'查看週計畫','journey')}

15 條路線各有自己的作品。先選一條，從左至右試做。不同路線可能共用選修，網頁會略過重複項目。下方是從零開始的選修時數，不含主線和環境準備。每週 5 小時表示兩門並學時分配給本課的時間，10 小時表示本週專攻這門。

"""
    for i,p in enumerate(routes):
        h=p['h']
        text+='## '+p['title']+'\n\n'+p['goal']+f"\n\n約 {h} 小時。每週 5 小時約 {h//5} 週，每週 10 小時約 {(h+9)//10} 週。"+web(d,'開啟這條路線','routes/'+str(i))+'\n\n'
        text+='\n'.join(f"{j+1}. {link(k)} · {by_id[k]['h']} 小時" for j,k in enumerate(p['ids']))+'\n\n'
    docs[a['routesNote']]=text
    return {k+'.md':v.rstrip()+'\n' for k,v in docs.items()}|{a['canvas']:json.dumps(canvas(d),ensure_ascii=False,indent=2)+'\n'}
def canvas(d):
    a=d['atlas']
    byid={t['id']:t for t in a['topics']}
    nodes,edges=[],[]
    nums=random.Random('electives-'+d['track'])
    def uid():return f'{nums.getrandbits(64):016x}'
    def add(x,y,w,h,text,color):
        key=uid()
        nodes.append(dict(type='text',id=key,x=x,y=y,width=w,height=h,text=text,color=color))
        return key
    def join(x,y,c,arrow=True):
        edges.append(dict(id=uid(),fromNode=x,fromSide='bottom',toNode=y,toSide='top',toEnd='arrow' if arrow else 'none',color=c))
    labels=(['語言、工具與服務','資料、科學與人工智慧','互動、維運與研究'] if d['track']=='python' else
            ['語言、設計與演算法','系統、服務與運算','圖學、裝置與開發工具'])
    root=add(1870,0,760,175,'## '+wiki(a['index'],d['lang']+' 探索地圖')+'\n\n12 個領域，60 個選修。每一欄可任選，直線表示同領域，沒有固定先後。\n\n'+wiki(d['names']['home'],'主線技能樹')+'　·　'+wiki(a['routesNote'],'15 條作品路線'),'4')
    for index,label in enumerate(labels):
        color=['4','5','2'][index]
        branch=add(index*1520+447,300,560,110,'### '+label+'\n\n四個領域　·　點選標題查看練習',color)
        join(root,branch,color)
        for j,g in enumerate(a['groups'][index*4:index*4+4]):
            x=index*1520+j*380
            last=add(x,518,320,175,'### '+wiki(g['note'],g['name'])+'\n\n'+g['desc'],color)
            join(branch,last,color)
            for m,k in enumerate(g['ids']):
                t=byid[k]
                body='**'+wiki(t['note'],t['code']+' '+t['title'])+'**\n\n'+str(t['h'])+' 小時　·　建議先備 '+ '、'.join(d['prefix']+str(n).zfill(2) for n in t['needs'])+'\n\n'+t['first']
                now=add(x,750+m*241,320,193,body,color)
                join(last,now,color,False)
                last=now
    return dict(nodes=nodes,edges=edges)
