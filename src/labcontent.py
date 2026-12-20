# -*- coding: utf-8 -*-
"""First experiments.  Only the standard library is needed. Each case is independent."""
from dataclasses import dataclass

@dataclass(frozen=True)
class Lab:
    title:str
    task:str
    hint:str
    lesson:str
    signature:str
    body:str
    cases:tuple

PY={
'iterators':Lab('取出前幾筆有效資料',
'給定一個只能讀一次的字串串流和非負整數 n，跳過空白行、去掉首尾空白，依序回傳前 n 筆。湊足就要停止，n 為 0 時不得讀取。',
'先判斷是否需要任何資料。每取得一筆就檢查是否已滿，不要把輸入整個轉成串列。',
'先取後判斷可能多讀一行。最後兩題用會在讀過頭時拋出例外的產生器，真的檢查讀取邊界。',
'def solve(lines, n):',
'''result = []
if n == 0:
    return result
for row in lines:
    value = row.strip()
    if value:
        result.append(value)
        if len(result) == n:
            break
return result''',
('solve(iter([]), 2) == []','solve(iter([" a ", " ", " b"]), 2) == ["a", "b"]','solve(iter(["x","x"]), 5) == ["x","x"]','solve(limited(["a","b"]), 2) == ["a","b"]','solve(limited([]), 0) == []')),
'properties':Lab('檢驗排序的兩項性質',
'輸入原始整數串列和候選輸出。只有輸出非遞減，且每個值的出現次數不變時才回傳 True。練習限制為不用 sorted，不修改輸入。',
'把「有序」和「多重集合相同」分成兩個判斷。可用 collections.Counter。',
'空輸出能滿足所有相鄰元素都有序，卻可能遺失整份資料。同樣的集合也不能表達重複次數。',
'def solve(before, after):',
'''from collections import Counter
ordered = all(a <= b for a, b in zip(after, after[1:]))
return ordered and Counter(before) == Counter(after)''',
('solve([], []) is True','solve([3,1,1], [1,1,3]) is True','solve([3,1,1], [1,3]) is False','solve([1,2], [2,1]) is False','solve([1,1,2],[1,2,2]) is False')),
'sql':Lab('找出尚未被借閱的書',
'給兩個串列，第一個由不重複的書號組成，第二個是可能重複或含 None 的借閱書號。用標準庫 sqlite3 和記憶體資料庫回傳未借書號，由小到大排列。',
'先建 books 與 loans 兩張表。使用參數化的 executemany，再找沒有對應借閱的列。',
'借閱表若有 NULL，NOT IN 可能得到未知真值。NOT EXISTS 直接問是否有相等的書號。closing 負責關閉連線。',
'def solve(books, loans):',
'''import sqlite3
from contextlib import closing
with closing(sqlite3.connect(":memory:")) as db:
    db.execute("CREATE TABLE books (id INTEGER PRIMARY KEY)")
    db.execute("CREATE TABLE loans (id INTEGER)")
    db.executemany("INSERT INTO books VALUES (?)", ((b,) for b in books))
    db.executemany("INSERT INTO loans VALUES (?)", ((b,) for b in loans))
    query = ("SELECT b.id FROM books AS b "
             "WHERE NOT EXISTS (SELECT 1 FROM loans AS l WHERE l.id=b.id) "
             "ORDER BY b.id")
    return [row[0] for row in db.execute(query)]''',
('solve([],[]) == []','solve([3,1,2],[2]) == [1,3]','solve([1,2],[1,1,2]) == []','solve([3,1],[None,1]) == [3]','solve([4,2],[7]) == [2,4]')),
'sheet':Lab('先驗證月報，再讀試算表',
'資料為多列 (文字編號, 金額文字)。去除首尾空白，編號和金額都必須是 1 到 6 個 ASCII 數字，編號保留前導零。回傳 (依編號加總的字典, 被排除的列號串列)，從第 1 列起算。',
'先檢查長度、ASCII 與純數字，再轉換金額。把讀寫工作簿留給另一個函式。',
'核心規則可用記憶體中的假列測試。等這些規則穩定後，再用 openpyxl 接上真正的工作簿。',
'def solve(rows):',
'''totals, rejected = {}, []
for i, (key, value) in enumerate(rows, 1):
    key, value = key.strip(), value.strip()
    if not all(1 <= len(s) <= 6 and s.isascii() and s.isdigit()
               for s in (key, value)):
        rejected.append(i)
        continue
    totals[key] = totals.get(key, 0) + int(value)
return totals, rejected''',
('solve([]) == ({}, [])','solve([("001","3"),("1","2")]) == ({"001":3,"1":2},[])','solve([("1"," 5 "),(" 1","2")]) == ({"1":7},[])','solve([("2","１"),("","1"),("2","2.2")]) == ({},[1,2,3])','solve([("2","0"),("1","1000000")]) == ({"2":0},[2])')),
'eventflow':Lab('重播事件但不重複入帳',
'每筆事件為 (識別字, 整數變化量)。同一識別字只採用第一次，後續若同值則略過，不同值則在衝突清單中記下該列序號。回傳 (總和, 從 1 起算的衝突列號)。',
'除了看過的識別字，也需要保留當時採用的數值。留意數值為零的情形。',
'這只驗證一次執行內的重播規則。要跨程序重啟仍有效，必須把已處理編號與結果放在同一持久交易。',
'def solve(events):',
'''first, errors = {}, []
for n, (key, value) in enumerate(events, 1):
    if key not in first:
        first[key] = value
    elif first[key] != value:
        errors.append(n)
return sum(first.values()), errors''',
('solve([]) == (0,[])','solve([("a",2),("a",2)]) == (2,[])','solve([("a",2),("b",-1),("a",4)]) == (1,[3])','solve([("a",0),("a",1),("a",0)]) == (0,[2])','solve([("k",3),("k",4),("k",4)]) == (3,[2,3])')),
'linalg':Lab('手算一條最合適的直線',
'輸入小型整數座標串列，估計 y = a*x + b 的最小平方直線，回傳 (a, b)。若資料為空或全部 x 相同，無法唯一決定斜率，回傳 None。',
'斜率為 x 與 y 的離均差乘積總和，除以 x 的離均差平方和。再用兩個平均值求截距。',
'先做中心化可讓公式更清楚。大型矩陣或接近奇異的問題請改用有數值穩定性考量的線性代數函式庫。',
'def solve(points):',
'''if not points:
    return None
mx = sum(x for x,y in points) / len(points)
my = sum(y for x,y in points) / len(points)
den = sum((x-mx)**2 for x,y in points)
if den == 0:
    return None
a = sum((x-mx)*(y-my) for x,y in points) / den
return a, my - a*mx''',
('solve([]) is None','solve([(1,1),(1,3)]) is None','near(solve([(0,1),(1,3),(2,5)]), (2,1))','near(solve([(1,4),(2,4)]), (0,4))','near(solve([(0,2),(1,2),(2,0)]), (-1,7/3))')),
'pipeline':Lab('分群診斷的分母',
'每列為 (虛構群組, 真實標籤, 預測)，標籤與預測均為 0 或 1。回傳各群的正類召回率，即預測正確的正例數除以真正正例數。沒有正例的群組保留並標 None。',
'遇到新群組先建立兩個計數器，即使這一筆為負例也要保留群名。',
'沒有正例時召回率未定義。把這種情形填成零會讓讀者誤判為所有正例都漏掉。單一指標也不足以證明公平。',
'def solve(rows):',
'''counts = {}
for group, truth, pred in rows:
    hits, positives = counts.get(group, (0, 0))
    counts[group] = (hits + int(truth == pred == 1), positives + truth)
return {group: hits/n if n else None for group,(hits,n) in counts.items()}''',
('solve([]) == {}','solve([("a",0,1)]) == {"a":None}','solve([("a",1,0)]) == {"a":0}','solve([("a",1,0),("b",1,1),("a",1,1)]) == {"a":0.5,"b":1}','solve([("b",0,0),("b",1,1),("c",0,0)]) == {"b":1,"c":None}')),
'eval':Lab('回答正確和引用正確要分開',
'輸入標準答案、支持它的段落編號集合、模型回答、引用編號。標準答案為 None 表示應拒答，拒答時回答和引用都應是 None。回傳 (回答符合, 引用符合)，兩項各自判斷。',
'先用完全相等比對答案，再問引用是否在支持集合中。測試刻意放入答對但引用錯的回答。',
'這個小型評測器只驗證精確答案與預先標記的證據。語意等價、引文片段和事實正確性仍需更完整的評測。',
'def solve(expected, support, answer, cited):',
'''answer_ok = answer == expected
cite_ok = cited is None if expected is None else cited in support
return answer_ok, cite_ok''',
('solve("A",{2},"A",2)==(True,True)','solve("A",{2},"A",3)==(True,False)','solve("A",{2},"B",2)==(False,True)','solve(None,set(),None,None)==(True,True)','solve(None,set(),"A",1)==(False,False)')),
'sound':Lab('量測指定頻率的振幅',
'輸入等時間取樣的實數序列、每秒取樣數 rate、待測頻率 freq。計算頻率對應的餘弦和正弦內積，以 2/N 乘上兩個內積的歐氏長度。空序列回傳 0。測試限於整週期，頻率大於 0 且低於取樣率一半。',
'第 i 個樣本的相位角為 2π * freq * i / rate。可用 math.hypot 和 math.tau。',
'這裡只計算單一頻率成分，耗時和樣本數成正比。任意窗長會有頻譜洩漏，真實樂器還有泛音，不能直接拿這段當完整音高偵測器。',
'def solve(samples, rate, freq):',
'''import math
if not samples:
    return 0.0
step = math.tau * freq / rate
c = sum(x*math.cos(step*i) for i,x in enumerate(samples))
s = sum(x*math.sin(step*i) for i,x in enumerate(samples))
return 2*math.hypot(c,s)/len(samples)''',
('abs(solve([],8000,440))<1e-7','abs(solve([0]*8,8,2))<1e-7','abs(solve([1,0,-1,0]*2,8,2)-1)<1e-7','abs(solve([0,2,0,-2]*2,8,2)-2)<1e-7','abs(solve([1,0,-1,0]*2,8,1))<1e-7')),
'cache':Lab('快取過期的那一刻',
'給非遞減、非負的整數查詢時間串列與非負有效期 ttl。每次未命中才讀取同一份來源並重設到期時間，命中不延長期限。時間等於期限即失效。回傳需要讀取來源的時間清單。',
'只需要保存下一個到期時間。不要直接讀取系統時間，使用傳進來的假時鐘。',
'固定有效期和閒置期限是兩種規格。只在未命中更新期限，才能讓連續讀取不掩蓋過期。',
'def solve(times, ttl):',
'''reads = []
until = None
for now in times:
    if until is None or now >= until:
        reads.append(now)
        until = now + ttl
return reads''',
('solve([],5)==[]','solve([0,1,4,5],5)==[0,5]','solve([2,2,2],0)==[2,2,2]','solve([1,1,3,8,9],3)==[1,8]','solve([0,4,8,10,13],5)==[0,8,13]')),
'routes':Lab('三站之間的最低成本',
'輸入有向圖，字典把站名對應到若干 (下一站, 非負整數成本)。沒有列為鍵表示沒有出邊。求起點至終點的最低成本，不可達回傳 None。起終點相同視為 0。',
'用 heapq 依目前最低成本取出候選站。已經有更好路徑時，略過過時的候選。',
'每次確定最便宜的候選依賴非負邊權。提早結束要等到終點被取出，不能只因首次看見終點就返回。',
'def solve(graph, start, end):',
'''from heapq import heappop, heappush
best = {start: 0}
queue = [(0, start)]
while queue:
    cost, u = heappop(queue)
    if cost != best[u]:
        continue
    if u == end:
        return cost
    for v, w in graph.get(u, []):
        new = cost + w
        if new < best.get(v, float("inf")):
            best[v] = new
            heappush(queue, (new, v))
return None''',
('solve({}, "a", "a")==0','solve({}, "a", "b") is None','solve({"a":[("c",8),("b",2)],"b":[("c",3)]},"a","c")==5','solve({"a":[("b",0)],"b":[("a",0),("c",0)]},"a","c")==0','solve({"a":[("b",8),("b",4)]},"a","b")==4')),
'simulate':Lab('一座櫃檯的等候清單',
'輸入依抵達時間排好的 (抵達分, 服務分鐘) 串列。櫃檯在第 0 分可用，同時到達依輸入順序辦理。每人只佔用一個櫃檯，服務時間非負，回傳每人等候幾分鐘。',
'開始時間必須同時不早於自己抵達，也不早於前一人離開。以 max 取較晚者。',
'這是最小的離散事件模型。虛擬時間可以直接前進到下一事件，電腦不需要跟著實際等待。',
'def solve(arrivals):',
'''free = 0
waits = []
for arrival, service in arrivals:
    begin = max(free, arrival)
    waits.append(begin - arrival)
    free = begin + service
return waits''',
('solve([])==[]','solve([(0,2),(1,2),(3,2)])==[0,1,1]','solve([(4,2),(6,2)])==[0,0]','solve([(1,3),(1,2),(1,0)])==[0,3,5]','solve([(0,3),(9,2),(10,1)])==[0,0,1]'))
}

CPP={
'constexpr':Lab('編譯期與執行期的平方值',
'完成可在編譯期使用的函式。0 到 31 的整數回傳平方，其他輸入回傳 -1。通過後，將檔案內註解的 static_assert 取消註解，重新編譯。',
'先判斷範圍，超出就提早返回。可把查表留作延伸。',
'一般案例測的是執行結果。static_assert 會要求編譯期間能算出同一個答案。',
'constexpr int solve(int x)',
'''if (x < 0 || x > 31) return -1;
return x*x;''',
('solve(0)==0','solve(31)==961','solve(12)==144','solve(-1)==-1','solve(32)==-1')),
'errors':Lab('合法的零和缺值',
'輸入字串只能包含 1 至 6 個 ASCII 數字。回傳對應的 int，拒絕空白、正負號、尾巴或長度錯誤，以 std::nullopt 表示。',
'先確認長度，再用 std::from_chars 檢查錯誤碼和停止位置，並明確排除負號。',
'from_chars 能接受合法的前綴，所以要比對結尾指標。optional 可把合法的 0 與失敗分開。',
'std::optional<int> solve(std::string_view s)',
'''if (s.empty() || s.size() > 6 || s.front() == '-') return std::nullopt;
int value = 0;
const auto end = s.data()+s.size();
const auto [p,ec] = std::from_chars(s.data(),end,value);
if (ec != std::errc{} || p != end) return std::nullopt;
return value;''',
('solve("000")==0','solve("999999")==999999','!solve("-1") && !solve("+1")','!solve("2x") && !solve(" 2")','!solve("") && !solve("1234567")')),
'unit':Lab('用假時鐘判斷是否到期',
'給定讀取時刻 loaded、目前時刻 now 和有效期 ttl，三者皆為無號整數。若時鐘倒退，視為不可用。其餘只有經過時間嚴格小於 ttl 才可用。',
'不需要系統時間。先處理 now 比 loaded 小，再比較差值，避免 loaded + ttl 超出型別範圍。',
'時間是輸入，測試就可精確覆蓋臨界點。這個規格遇到時鐘倒退會作廢，和刻意支援計數器繞回的設計不同。',
'bool solve(unsigned loaded, unsigned now, unsigned ttl)',
'''return now >= loaded && now - loaded < ttl;''',
('solve(10,14,5)','!solve(10,15,5)','!solve(1,1,0)','!solve(9,8,5)','solve(UINT_MAX-2,UINT_MAX,5)')),
'strings':Lab('重疊字串的起點',
'回傳 ASCII 文字中所有模式的起始位置，從 0 起、可重疊、依序排列。空模式回傳空串列。先做直接比較，再試 KMP。',
'匹配成功的尾段也可能是下一筆開頭。用前綴表回退，勿跳過重疊命中。',
'前綴函式在已知相等的範圍中找出仍可重用的部分。逐字掃描時失配就縮短候選長度，字元索引不必往回走。',
'std::vector<int> solve(std::string_view text, std::string_view pat)',
'''std::vector<int> positions;
if (pat.empty()) return positions;
std::vector<std::size_t> pi(pat.size());
for (std::size_t i=1, j=0; i<pat.size(); ++i) {
    while (j && pat[i]!=pat[j]) j=pi[j-1];
    if (pat[i]==pat[j]) ++j;
    pi[i]=j;
}
for (std::size_t i=0, j=0; i<text.size(); ++i) {
    while (j && text[i]!=pat[j]) j=pi[j-1];
    if (text[i]==pat[j]) ++j;
    if (j==pat.size()) {
        positions.push_back(static_cast<int>(i+1-j));
        j=pi[j-1];
    }
}
return positions;''',
('solve("ababa","aba")==V{0,2}','solve("aaaa","aa")==V{0,1,2}','solve("a","aa").empty()','solve("bat","").empty()','solve("abababc","ababc")==V{2}')),
'paging':Lab('最近最少使用的頁面',
'模擬 LRU 頁框。輸入整數頁號序列和容量，從空狀態開始。命中也要刷新順序，回傳缺頁次數。容量零時每次都缺頁。',
'小型練習可以用最前面代表最近使用的 vector。先找是否存在，再移到最前面。',
'這個版本每次操作與容量成正比，方便核對。大量資料時可改用串列與雜湊表。',
'std::size_t solve(const std::vector<int>& pages, std::size_t capacity)',
'''std::vector<int> recent;
std::size_t faults=0;
for (int page : pages) {
    auto it=std::find(recent.begin(),recent.end(),page);
    if (it==recent.end()) ++faults;
    else recent.erase(it);
    recent.insert(recent.begin(),page);
    if (recent.size()>capacity) recent.pop_back();
}
return faults;''',
('solve({},1)==0','solve({1,1,1},0)==3','solve({1,1,2},1)==2','solve({1,2,3,1,4,1},3)==4','solve({1,2,1,3,2},2)==4')),
'channel':Lab('工作佇列的關閉契約',
'只做單執行緒狀態模型。P 代表嘗試加入工作，R 取出，C 關閉。關閉後拒收，但允許取完舊工作。每步回傳結果字元，接受 +、拒絕 -、成功取出 r、暫空 ?、關閉且空 !、關閉操作 c。',
'先保存目前數量與是否關閉，再分開寫三種操作的合法轉移。',
'這份參考模型可作為並行實作的測試依據。它只描述合法的順序行為，沒有測到資料競爭、等待或喚醒。',
'std::string solve(std::string_view ops, unsigned capacity)',
'''unsigned size=0;
bool closed=false;
std::string result;
for (char op : ops) {
    if (op=='C') { closed=true; result+='c'; }
    else if (op=='P') {
        if (closed || size==capacity) result+='-';
        else { ++size; result+='+'; }
    } else if (size) { --size; result+='r'; }
    else result+=closed ? '!' : '?';
}
return result;''',
('solve("",2)==""','solve("PPPR",2)=="++-r"','solve("PCRRP",1)=="+cr!-"','solve("RCRC",1)=="?c!c"','solve("PR",0)=="-?"')),
'network':Lab('切塊到達的訊息',
'輸入由換行分隔的 ASCII 字串片段串列。保留空行，只回傳以 LF 結尾的完整訊息，最後不完整的尾段先不交出。這是記憶體測試，不需連網。',
'不要在讀完一塊就清空暫存字串。只有讀到換行才交付一筆。',
'測試把同一訊息切成不同片段。真實解碼器還需要上限、斷線行為和跨呼叫保存的未完成狀態。',
'std::vector<std::string> solve(const std::vector<std::string>& chunks)',
'''std::vector<std::string> lines;
std::string pending;
for (const auto& chunk : chunks) {
    for (char c : chunk) {
        if (c=='\\n') { lines.push_back(pending); pending.clear(); }
        else pending+=c;
    }
}
return lines;''',
('solve({}).empty()','solve({"a","b\\n","c\\n"})==S{"ab","c"}','solve({"ab\\nc\\n"})==S{"ab","c"}','solve({"\\n\\nx"})==S{"",""}','solve({"abc","tail"}).empty()')),
'gpu':Lab('用 CPU 檢查索引覆蓋',
'給 0 至 4096 個元素 n 和 1 至 256 個執行緒的區塊大小 block。計算需要幾個完整區塊，模擬所有執行緒，回傳 (區塊數, 逐元素寫入次數)。',
'用整數除法和餘數做無條件進位。展開區塊和執行緒兩層迴圈，先檢查索引。',
'覆蓋每個元素一次只能驗證索引設計。它無法取代實際核心的計時、搬移和同步檢查。',
'std::pair<int, std::vector<int>> solve(int n, int block)',
'''const int blocks=n/block + (n%block!=0);
std::vector<int> counts(n);
for (int b=0;b<blocks;++b)
    for (int t=0;t<block;++t) {
        int i=b*block+t;
        if (i<n) ++counts[i];
    }
return {blocks,counts};''',
('solve(0,4)==Grid{0,{}}','solve(1,4)==Grid{1,{1}}','solve(4,4)==Grid{1,V(4,1)}','solve(10,4)==Grid{3,V(10,1)}','solve(17,1)==Grid{17,V(17,1)}')),
'physics':Lab('把畫面更新拆成固定時間步',
'輸入各幀經過的整數毫秒，總和不超過一百萬。每 10 毫秒更新一次物理。保留上幀的餘數，回傳每一幀要執行幾次更新。',
'保留累計但還沒消耗的時間。用整除求這一幀要跑幾次，餘數留給下一幀。',
'幀數一樣但每幀耗時不同，更新次數可能不同。要測固定步長，先控制經過的總時間。',
'std::vector<int> solve(const std::vector<int>& elapsed)',
'''std::vector<int> steps;
int pending=0;
for (int dt : elapsed) {
    pending+=dt;
    steps.push_back(pending/10);
    pending%=10;
}
return steps;''',
('solve({}).empty()','solve({4,4,4})==V{0,0,1}','solve({25,5})==V{2,1}','solve({30})==V{3}','solve({10,0,9,1})==V{1,0,0,1}')),
'audio':Lab('連續的聲音區塊',
'取樣率為每秒 8 點，頻率為 2 Hz。從相位 0 開始，每點先輸出 sin(相位) 再推進相位。輸入各區塊的長度，回傳串起來的全部樣本。總樣本數小於 10000。',
'每個樣本相位增加 2π × 頻率 / 取樣率。把相位放在區塊迴圈外面，並定期折回一圈。',
'刻意讓區塊長度與週期不同就能抓出相位重設錯誤。驗收以容差比對，整題不會播放音訊。',
'std::vector<double> solve(const std::vector<int>& blocks)',
'''const double tau=2*std::numbers::pi;
double phase=0;
std::vector<double> out;
for (int n : blocks) {
    for (int i=0;i<n;++i) {
        out.push_back(std::sin(phase));
        phase=std::fmod(phase+tau*2/8,tau);
    }
}
return out;''',
('solve({}).empty()','close_to(solve({4}),{0,1,0,-1})','close_to(solve({1,3}),{0,1,0,-1})','close_to(solve({0,2,0,3}),{0,1,0,-1,0})','close_to(solve({5,1}),{0,1,0,-1,0,1})')),
'button':Lab('一次按下算幾次',
'輸入按時間排列的 (毫秒, 是否按下) 樣本，時間不超過一百萬。最近讀值連續維持 20 毫秒才承認變更，只在讀到樣本當下更新。起始為放開。回傳穩定按下的次數。',
'分開保存最近讀值、該值開始時間和已確認的狀態。只有穩定狀態從放開變成按下才計次。',
'輸入抖動時每次邊緣都重設等待起點。持續按住不會一直觸發新事件。這裡測試的是給定樣本的規則。',
'int solve(const std::vector<std::pair<int,bool>>& readings)',
'''int since=0,presses=0;
bool raw=false,stable=false;
for (auto [time,value] : readings) {
    if (value!=raw) { raw=value; since=time; }
    if (raw!=stable && time-since>=20) {
        stable=raw;
        if (stable) ++presses;
    }
}
return presses;''',
('solve({})==0','solve({{0,true},{19,true}})==0','solve({{0,true},{20,true},{90,true}})==1','solve({{0,true},{4,false},{6,true},{22,true}})==0','solve({{0,true},{20,true},{21,false},{41,false},{50,true},{70,true}})==2')),
'lexer':Lab('切開迷你算式',
'輸入只含 ASCII 數字、空白、加減號和小括號。連續數字為一個詞元，其餘非空白字元各自為一個詞元。負號不要和數字合併。',
'遇到數字要記住起點並向前讀到底。遇到其他字元時也要確保位置前進。',
'切詞不決定一元或二元運算，也不驗證括號成對。這些工作屬於下一層的文法解析。',
'std::vector<std::string> solve(std::string_view input)',
'''std::vector<std::string> words;
std::size_t i=0;
while (i<input.size()) {
    if (std::isspace(static_cast<unsigned char>(input[i]))) { ++i; continue; }
    auto first=i;
    if (input[i]>='0' && input[i]<='9') {
        while (i<input.size() && input[i]>='0' && input[i]<='9') ++i;
    } else ++i;
    words.emplace_back(input.substr(first,i-first));
}
return words;''',
('solve("").empty()','solve("  12")==S{"12"}','solve("1-02")==S{"1","-","02"}','solve("(-3 + 4)")==S{"(","-","3","+","4",")"}','solve("1 2  34")==S{"1","2","34"}'))
}
