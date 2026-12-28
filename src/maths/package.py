"""Portable exercises. Both languages use the classroom's exact source and tolerances."""
import io
import zipfile
from . import ROOT, LEVELS, SITE
from .markup import display, proof, simple, text
from .links import unit_guides

LANGS = {'python':'py','cpp':'cpp'}


def handout(u,guides):
    samples = proof(u, SITE+'math.html')
    data = [f"- {p['var']}　{p['label']}，{p['lo']} 到 {p['hi']}" for p in u['params']]
    paragraphs = [
        '# '+u['id']+' '+u['title'],
        f"{u['topic']}　·　{LEVELS[u['level']]}　·　建議 {u['minutes']} 分鐘",
        f"[回課堂]({SITE}math.html#learn/{u['id']})　[開實驗]({SITE}math.html#learn/{u['id']}/lab)",
        text(u['lead']),text(u['teach']),'## 條件與符號',text(u['assume']),'## 逐步推導',*samples,
        '## 跟著算一次',text(u['example']),'## 容易出錯的地方',text(u['trap']),
        '## 實作規格','從標準輸入讀一行，依下列順序輸入整數，以空白隔開。','\n'.join(data),
        '輸出一個數值，代表'+u['result']+'。',text(u['task']),
        '前 3 組是課堂測資，第 4 組用來加測。對照 cases.tsv，修改 starter 的 solve 函式。'
    ]
    paragraphs.extend(['| 輸入 | 預期輸出 |\n| --- | --- |\n'+'\n'.join(
        f'| {simple(x)} | {simple(y)} |' for x,y in zip(u['inputs'],u['answers'],strict=True)),'## 自我檢查'])
    for q,kind in zip(u['questions'],('觀念','推導'),strict=True):
        options=q['options']
        answer=q['answer']
        paragraphs.extend(['### '+kind+'　'+text(q['q']),
                           '\n'.join(f'- {chr(65+i)}　{text(s)}' for i,s in enumerate(options)),
                           '<details><summary>核對答案與理由</summary>\n\n'+chr(65+answer)+'　'+
                           text(options[answer])+'\n\n'+text(q['why'])+'\n\n</details>'])
    paragraphs+=['## 方向速查與延伸練習']
    for g in guides:
        paragraphs += ['### '+g['topic'],display(g['tex']),text(g['meaning']),text(g['scope']),
                       '**試著解釋**　'+text(g['question']),
                       '<details><summary>看解法</summary>\n\n'+text(g['solution'])+'\n\n</details>']
    if u['milestones']:
        paragraphs += ['## 專題測試','先自行判斷輸出。第 5 組起是追加情境，check.py 會一次檢查全部測資。']
        for i,t in enumerate(u['scenarios'],5):
            paragraphs += [f"**{i} · {text(t['title'])}**　輸入 {simple(t['stdin'])}",
                           '<details><summary>核對輸出與理由</summary>\n\n'+simple(t['stdout'])+'　'+text(t['why'])+'\n\n</details>']
        paragraphs += ['## 專題交付',*['- [ ] '+text(s) for s in u['milestones']],
                       '## 實作紀錄','記下執行方式、測資、實際輸出、誤差與尚未解決的問題。']
    return '\n\n'.join(paragraphs)+'\n'


def practice(model):
    out=io.BytesIO()
    with zipfile.ZipFile(out,'w') as z:
        def write(name,content):
            info=zipfile.ZipInfo('CodeTree-math/'+name,date_time=(2026,12,27,0,0,0))
            z.writestr(info,content.encode('utf8'),compress_type=zipfile.ZIP_DEFLATED)
        guide=['# CodeTree 數學島雙語練習包',
               '16 個大區、48 個方向。每個課號有講義、程式起始檔、參考解和至少四組測資。只需選一種語言開始。',
               '講義採用 LaTeX，請在支援數學公式的 Markdown 閱讀器開啟。每步的動態圖解連結會開啟線上課堂。',
               '先閱讀指定課號的 README.md，再修改 starter.py 或 starter.cpp。在這個根目錄用 PowerShell 執行下列指令。',
               '~~~powershell\npython check.py M01A python\npython check.py M01A cpp\n~~~',
               '核對工具需 Python 3.10 以上。C++ 需 C++20 編譯器，預設使用 g++，也可加 --compiler clang++。使用 Visual Studio 時，在 x64 開發人員 PowerShell 加 --compiler cl。若剛解壓只想驗證環境，可加 --reference 改跑隨附的 answer。執行前先確認準備執行的程式碼，工具不會上傳資料。',
               '前 3 筆對應課堂挑戰，第 4 筆是加測，64 個專題另有 2 或 3 組追加情境。輸出限一個有限數值，容許相對誤差 $5\\times10^{-10}$ 或絕對誤差 $5\\times10^{-11}$。通過數值測試仍須獨立解釋推導、驗證方法與專題交付。',
               f'[線上地圖]({SITE}math.html#map)　[跨島計畫]({SITE}math.html#plan)']
        for zdata in model['regions']:
            guide.append('## '+zdata['id']+' '+zdata['name'])
            for k in zdata['ids']:
                u=model['units'][k]
                guide.append(f"- [{k} {u['title']}]({k}/README.md) · {LEVELS[u['level']]}")
                write(k+'/README.md',handout(u,unit_guides(model,u)))
                rows=list(zip(u['inputs'],u['answers'],strict=True))
                rows.extend((t['stdin'],t['stdout']) for t in u.get('scenarios',[]))
                write(k+'/cases.tsv','stdin\tstdout\n'+''.join(x+'\t'+y+'\n' for x,y in rows))
                for t,ext in LANGS.items():
                    write(f'{k}/answer.{ext}',u['code'][t])
                    write(f'{k}/starter.{ext}',u['stub'][t])
        write('README.md','\n\n'.join(guide)+'\n')
        write('check.py',(ROOT/'practice_check.py').read_text('utf8'))
    return out.getvalue()
