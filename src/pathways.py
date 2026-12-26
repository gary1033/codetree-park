# -*- coding: utf-8 -*-
"""Independent curriculum, quiz, exercise pack and note addresses for each course."""
from catalog import ROOT, rows, catalog
from atlas import attach
from urllib.parse import quote
from site_config import VAULT, CS, DEST, RELATED
PORTAL = '00 Python 與 C++ 技能樹'
LANGUAGES = {'python':'Python','cpp':'C++'}
BRANCHES = {
    'python':[
        ('語言基礎','從物件、函式和生成器開始，用測試找出程式出錯的原因。','可重跑的測試案例','能寫基本迴圈和函式。先試著在紙上預測清單操作的結果。'),
        ('工具開發','把散落的腳本整理成可安裝、能測試的命令列工具。','紀錄分析工具','會逐行處理檔案，能分辨格式錯誤與讀檔失敗。複習 P04–06。'),
        ('解題與面試','用字典、堆積和佇列解題，練習分析複雜度與口述解法。','四題面試解題集','會操作串列、字典與函式。複習 P02、P03、P06。'),
        ('非同步與並行','比較執行緒、行程與協程，讓失敗與逾時都有明確結果。','批次任務執行器','理解可變物件共用、例外傳遞與測試。複習 P01、P05、P06。'),
        ('資料與 AI','用 pandas 清理紀錄，再用 scikit-learn 驗證模型與資料切分。','模型評估報告','能讀取資料並計算平均值。複習 P03–06，另依說明安裝資料科學套件。'),
        ('專題實作','把一份作品整理成可重現的分析專案，交付指令、測試與報告。','可重現的分析專案','先完成基礎及任一分支。可選排名統計、解題評測、批次執行或模型分析。')
    ],
    'cpp':[
        ('語言基礎','從值與參考進入物件生命週期，學會管理資源並驗證程式行為。','具備自動測試的解析器','能寫迴圈和函式。用支援 C++20 的編譯器先建置一份小程式。'),
        ('建置與工程','從編譯、連結到 CMake，把函式整理成可重用的工具。','命令列分析器','熟悉參考、檔案串流和基本測試。複習 C02、C04–06。'),
        ('STL 與演算法','用標準容器與演算法解題，掌握邊界、複雜度與型別範圍。','STL 解題集','會用 vector 保存資料，能檢查索引範圍並驗證答案。複習 C01–03、C06。'),
        ('多執行緒','設計工作佇列，從同步和安全關閉做到可量測的執行緒池。','執行緒池與量測報告','能辨認物件由誰持有、何時解構，以及參考是否仍有效。複習 C02–04、C06。'),
        ('數值與效能','實作向量搜尋，比較資料布局、浮點誤差與選取演算法。','向量搜尋效能報告','理解連續容器與檔案解析。複習 C02、C03、C05、C06。'),
        ('專題實作','讓命令列工具與測試共用核心函式庫，交付建置與效能證據。','可驗證的系統工具','先完成基礎及任一分支。可選紀錄分析、STL 查詢、執行緒池或向量搜尋。')
    ]
}
PLAN = [('預測與精讀',50),('獨立實作',130),('測試與除錯',80),('回顧與重寫',40)]
QUIZ = {
    'python':[
    (1,'哪個動作也會改變 a 的內容？','a = [[1], [2]]\nb = a.copy()', ['b.append([3])','b[0].append(3)','b[0] = [3]'],1,'只複製外層時，兩個第一列仍指向同一個串列。改動列內元素雙方都看得到，換掉 b 的某一列則只影響 b。'),
    (2,'最後會印出什麼？','def put(x, bag=[]):\n    bag.append(x)\n    return bag\n\nput(1)\nprint(put(2))',['[1]','[2]','[1, 2]'],2,'預設清單在定義函式時建立。兩次呼叫都沒有提供 bag，因此修改了同一個串列。'),
    (3,'次數降冪、同分時名稱升冪，哪個排序鍵符合規格？','rows = [("b", 2), ("a", 2), ("c", 1)]\n# 每列為 (名稱, 次數)',['lambda r: (-r[1], r[0])','lambda r: (r[1], r[0])','lambda r: -r[1]'],0,'預設升冪時先比負次數，再比名稱。只按次數做穩定排序，這組輸入仍會把 b 放在 a 前面。'),
    (4,'下列程式會先印哪一行？','def lines():\n    print("read")\n    yield 1\n\nit = lines()\nprint("ready")\nnext(it)', ['read','ready','1'],1,'呼叫生成器函式只會取得生成器，第一次 next 才會推進到 yield，所以先看到 ready。'),
    (5,'要求非空、最多六位 ASCII 數字。哪個條件能明確排除全形數字？','s = "１２"',['s.isdigit()','len(s) <= 6','s.isascii() and s.isdigit() and len(s) <= 6'],2,'isdigit 也接受部分非 ASCII 字元。加上 isascii 和長度限制才能符合指定規格。空字串的 isdigit 會回傳 False。'),
    (6,'如何驗證一段程式遇到壞資料時會丟出 ValueError？','class Cases(unittest.TestCase):\n    def test_invalid(self):\n        ...',['with self.assertRaises(ValueError): parse_ms("12ms")','self.assertTrue(parse_ms("12ms"))','只在沒有例外時印出訊息'],0,'assertRaises 會在預期例外沒有出現時讓測試失敗。測到不同種類的例外同樣不會無條件通過。')
    ],
    'cpp':[
    (1,'最後 a 有幾個元素？','std::vector<int> a{1, 2};\nauto b = a;\nauto& c = a;\nb.push_back(3);\nc.push_back(4);',['2','4','3'],2,'b 是獨立副本。c 是 a 的別名，只有透過 c 加入的那筆會改變 a 的長度。'),
    (2,'函式只讀現有向量，不保留也不複製容器，適合什麼參數？','long long total(/* 參數 */);',['const std::vector<int>& xs','std::vector<int>& xs','std::vector<int> xs'],0,'傳值可能需要複製，可寫參考允許修改。唯讀參考適合在這次呼叫期間借用向量。'),
    (3,'以下操作成功後，哪一項一定成立？','std::vector<int> v;\nv.reserve(20);',['v.size() == 20','v.size() == 0 && v.capacity() >= 20','可以寫入 v[19]'],1,'reserve 提前準備容量，並沒有建立元素。必須先增加大小，才能存取對應的元素。'),
    (4,'第二行成功執行後，誰擁有配置的整數？','auto a = std::make_unique<int>(7);\nauto b = std::move(a);',['a 和 b 共同持有','a 仍獨佔','b 獨佔，a 為空'],2,'std::move 使來源可以被移動，接著 unique_ptr 的移動建構子接管資源。來源現在是空的 unique_ptr。'),
    (5,'以下轉換成功讀到 12 後，還需檢查哪一項來拒絕剩下的 ms？','std::string s = "12ms";\nint value{};\nauto [p, ec] = std::from_chars(\n    s.data(), s.data() + s.size(), value);',['value > 0','p == s.data() + s.size()','s.size() > 1'],1,'轉換成功仍可能只讀取前綴。完整驗證要檢查錯誤碼、停止位置和欄位格式。'),
    (6,'測試程式只用 assert 驗證結果。定義 NDEBUG 再編譯時，哪個風險需要處理？','#include <cassert>\nint main() {\n    assert(run_case());\n}',['連 run_case 都可能不執行','assert 一定會丟出例外','程式會自動印出測試報告'],0,'在包含 cassert 前定義 NDEBUG 會停用 assert。應在斷言外執行必要的操作，測試失敗時以明確的結束碼回報。')
    ]
}
STEPS = {
    'python':('python .\\week01.py','python .\\week01.py --check','在 week01.py 畫出名稱與物件的關係，修改 snapshot 後再執行檢查。'),
    'cpp':('g++ -std=c++20 -Wall -Wextra -g .\\week01.cpp -o .\\week01.exe\n.\\week01.exe','g++ -std=c++20 -Wall -Wextra -g .\\week01.cpp -o .\\week01.exe\n.\\week01.exe --check','在 week01.cpp 觀察值與參考，完成 snapshot。每次修改原始檔後需重新編譯。')
}
def uri(name):
    target=(DEST/name).relative_to(VAULT).as_posix()
    return 'obsidian://open?vault='+quote(VAULT.name,safe='')+'&file='+quote(target,safe='')

def make_data(track):
    lang=LANGUAGES[track]
    prefix=lang[0]
    titles={k:lang+'/'+v for k,v in dict(home=f'00 {lang} 技能樹',packNote=f'01 {lang} 開始練習',resNote=f'02 {lang} 教材索引',planNote=f'03 {lang} 學習紀錄',canvas=f'04 {lang} 分支圖.canvas').items()}
    folder=lang+'/08 橫向地圖/'
    titles.update(trailGuide=folder+'00 '+lang+' 路線指南',trailCanvas=folder+'01 '+lang+' 全站地圖.canvas',trailIndex=folder+'02 '+lang+' 先備索引',
                  regionCanvas=folder+'03 '+lang+' 大區總覽.canvas',regionIndex=folder+'04 '+lang+' 大區索引')
    weeks,branches,used=[],[],set()
    raw=list(rows(track+'.psv'))
    all_res=catalog()
    for i,(name,desc,project,need) in enumerate(BRANCHES[track]):
        tag=['主幹','分支 A','分支 B','分支 C','分支 D','終點'][i]
        folder=f'{lang}/{i+1:02} {name}'
        branch_note=f'{folder}/{lang} {tag}・{name}'
        ids=[]
        for _ in range([6,4,4,4,4,2][i]):
            n=len(weeks)+1
            title,q,concept,lab,check,review,extra,resources=raw[n-1]
            related=RELATED.get(f'{prefix}{n:02}','-')
            refs=resources.split()
            assert len(set(refs))==len(refs) and all(k in all_res for k in refs)
            assert any(all_res[k]['kind']=='影片' for k in refs),n
            assert all(all_res[k]['cost']=='免費' for k in refs[:2])
            used.update(refs)
            ids.append(n)
            note=f'{folder}/{prefix}{n:02} {title}'
            weeks.append(dict(n=n,b=i,title=title,q=q,concept=concept,lab=lab,check=check,review=review,extra=extra,refs=refs,note=note,uri=uri(note),related=related))
        branches.append(dict(i=i,name=name,tag=tag,desc=desc,project=project,need=need,ids=ids,note=branch_note,uri=uri(branch_note)))
    assert len(weeks)==len(raw)==24 and sum(x[1] for x in PLAN)==300
    data=dict(track=track,lang=lang,prefix=prefix,weeks=weeks,branches=branches,res={k:v for k,v in all_res.items() if k in used},plan=PLAN,quiz=QUIZ[track],names=titles,steps=STEPS[track],**{k:uri(v) for k,v in titles.items()})
    other='C++' if track=='python' else 'Python'
    assert other not in str([data['weeks'],data['branches'],data['res'],data['quiz'],data['steps']]).replace(quote(DEST.name,safe=''),'')
    return attach(data,all_res,uri)
