"""Build a standalone island using the park's shared artwork and static site pipeline."""
from html import escape
import base64
import json

from pathways import uri
from site_config import PUBLIC, DEST
from .course import AREAS, SCENES, UNITS

FOLDER = 'Git 時光島'
INDEX = FOLDER + '/00 Git 時光島'
CANVAS = FOLDER + '/01 學習地圖.canvas'
REFERENCE = {
    'init': '在目前的資料夾建立版本庫。-b main 明確指定第一條分支的名字。',
    'status': '列出目前的變更。簡短格式的左欄是已暫存狀態，右欄是未暫存狀態。',
    'add': '把檔案目前的內容放進暫存區。再次編輯後要重新選取。',
    'diff': '比較兩個位置。不帶參數看未暫存的變動，--staged 看下一次會提交的差異。',
    'commit': '把暫存區保存成一筆本機提交。-m 指定訊息。--amend 會替換最後一筆提交。',
    'log': '列出提交與祖先。--oneline 每筆一行，--all 包含其他分支，--graph 顯示關係。',
    'restore': '預設從暫存區覆寫工作檔。--staged 改為還原暫存區。操作前先確認來源與目標。',
    'ignore': '.gitignore 列出要忽略的未追蹤路徑。練習站支援單一檔名或 *.log 這類規則。',
    'rm': '加 --cached 後保留工作檔，在下一筆提交停止追蹤它。舊提交仍有檔案。',
    'show': '查看單筆提交，或以 版本:路徑 讀取當時的檔案，不變動目前工作。',
    'revisions': 'HEAD 表示目前位置。HEAD~1 沿第一個父提交回溯一步。分支與標籤也能指定版本。',
    'branch': '列出或新增分支。星號標的是現在所在的分支，單純建立分支不會切換。',
    'switch': '切換本機分支，-c 會建立並切換。練習站要求先處理已追蹤的變更。',
    'merge': '將指定分支整合進目前分支。--ff-only 僅允許快轉，--abort 嘗試取消進行中的合併。',
    'clone': '複製已有的版本庫。練習站只接受內建的模擬路徑，最後的點表示目前的空目錄。',
    'remote': '查看目前版本庫設定的遠端，-v 同時顯示抓取與推送位置。',
    'fetch': '取得提交並更新本機的遠端追蹤分支。現在的工作目錄保持原狀。',
    'pull': '抓取後嘗試整合到目前分支。--ff-only 在歷史分岔時停止整合。',
    'push': '請遠端更新指定分支或標籤。-u 為本機分支設定上游。此處只更新練習庫。',
    'stash': '把未完成的工作暫時收起。list 讓你查看，pop 嘗試取回最近一筆，成功才移除。',
    'revert': '以新提交抵銷某一筆變更，保留原歷史。本島只模擬無衝突的一般提交。',
    'cherry-pick': '挑出一筆提交引入的變動，在目前分支重做一次，來源分支不動。',
    'rebase': '把目前支線的獨有提交依序重播到新基底。只在未分享的個人支線上練習。',
    'tag': '給某個版本一個固定名字。-a 和 -m 可建立附註標籤，以便交付後回查。',
}


def doc_url(key):
    return 'https://git-scm.com/docs/git' + ('' if key in ('ignore', 'revisions') else '-') + key


def region_name(area):
    return f"{FOLDER}/{area['id']} {area['name']}/00 {area['name']}"


def note_name(area, unit):
    return f"{FOLDER}/{area['id']} {area['name']}/{unit['id']} {unit['title']}"


def regions():
    return [dict(id=f'{i+1:02}', name=name, topic=topic, goal=goal, ride=ride,
                 ids=[u['id'] for u in UNITS[i*5:i*5+5]]) for i,(name,topic,goal,ride) in enumerate(AREAS)]


def card():
    arrow='<svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.8"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>'
    links=''.join(f'<a href="git.html#area/{a["id"]}"><span>{a["id"]}</span>{escape(a["name"])}{arrow}</a>'
                  for a in regions())
    return f"""<article class="git-park"><div class="guide-line"><h3>Git 時光島</h3>
    <a href="git.html#map">看全景 {arrow}</a></div>
    <a class="course-entry" href="git.html#catalog">Git 課表　32 堂 ＋ 8 挑戰{arrow}</a>
    <div class="route" role="group" aria-label="Git 大區">{links}</div>
    <a class="express" href="git.html#lab">在瀏覽器裡自由練習{arrow}</a>
    <a class="trace-entry" href="git.html#learn/G06">暫存後又改檔，會提交哪一版？{arrow}</a>
    <a class="trace-entry" href="git.html#learn/G21">在版本鐵道看兩條分支合併{arrow}</a>
    <a class="trace-entry" href="git.html#learn/G23">親手解決合併衝突{arrow}</a>
    <a class="trace-entry" href="git.html#guide">查指令用法和範例{arrow}</a>
    <div class="launch"><a class="button primary" href="git.html" aria-label="Git 時光島學習地圖">學習地圖</a>
    <a class="button light" href="git.html#learn/G01">從第一堂開始</a></div></article>"""


def page(load, render, logo, pack):
    def obs(path):
        return uri(path) if PUBLIC or (DEST/(path+'.md')).is_file() else ''
    areas = regions()
    units = {}
    for u in UNITS:
        area = areas[int(u['area'])-1]
        units[u['id']] = dict(u, note=obs(note_name(area, u)))
    guide = {}
    for verb, meaning in REFERENCE.items():
        examples = {}
        for u in UNITS:
            for step in u['steps']:
                cmd = step['action']
                if isinstance(cmd, str) and cmd.split()[1] == verb:
                    examples.setdefault(cmd, u['id'])
        guide[verb] = dict(meaning=meaning, url=doc_url(verb), examples=examples,
                           lesson=next(u['id'] for u in UNITS if verb in u['docs']))
    assert {k for u in UNITS for k in u['docs']} == set(guide)
    model = dict(areas=areas, units=units, scenes=SCENES, guide=guide, note=obs(INDEX),
                 pack='' if PUBLIC else base64.b64encode(pack).decode('ascii'))
    payload = json.dumps(model, ensure_ascii=False, separators=(',', ':')).replace('</','<\\/')
    return render(load('gitisle/page.html'), LOGO=logo, CONTENT=payload,
                  CSS='\n'.join(load(f+'.css') for f in ('site','park','gitisle/island')),
                  SHARED='\n'.join(load(f+'.js') for f in ('icons','park-art','park')),
                  MODULES='\n'.join(load('gitisle/'+f+'.js') for f in
                                    ('engine','progress','map','train','railway','workspace','app'))).encode()
