// Explanations refer to the snapshot and language semantics. No expression
// from the lesson or the editor is evaluated by the page.
const StepExplain=(()=>{
  const {summary,identifier:ident,shorten,label}=StepModel;
  const quote=s=>'「'+shorten(s,53)+'」';
  const value=o=>o?shorten(summary(o),38):'尚未出現';
  function concept(s){
    const line=s.trim();
    if(bluePark){
      if(/^#\s*include/.test(line))return ['引入標頭','這一行由前處理器處理，讓編譯器看見後面要用的宣告。程式執行時會從 main 進入。'];
      if(/^~\w+\s*\(/.test(line))return ['進入解構時的清理','檢查這個物件擁有哪些資源。解構函式主體可以做最後的清理，主體結束後還會依序處理成員和基底類別。'];
      if(/^explicit\s+\w+\s*\(/.test(line))return ['初始化成員，執行建構工作','冒號後的項目說明如何初始化成員。成員依類別內的宣告順序建立，進入大括號時，這些成員已經初始化。'];
      if(/^\(void\)\s*\w+\.allocate\s*\(/.test(line))return ['向記憶體資源請求空間','先讀要求的位元組數與對齊條件。這裡捨棄回傳的指標，但成功配置的空間仍屬於資源。請找出空間不足時會怎麼處理。'];
      if(/^\(void\)\s*\w+;?$/.test(line))return ['明確忽略結果','這個轉換表示不使用運算式的結果。對這裡的一般變數而言，原本存放的值仍然保留。'];
      if(/^(?:int|double|float|bool|char|unsigned|long|short)\s+\w+\s*;?$/.test(line))return ['先宣告一個名字','一般自動區域純量只宣告而沒有初值時，不能假定內容是 0。先找出這個名稱第一次得到確定值的位置，再去讀它。'];
      if(/^static_assert\b/.test(line))return ['編譯前先檢查','條件必須在編譯期間判斷為真。條件不成立時會收到編譯錯誤，程式也就無法開始執行。'];
      if(/^template\b|^concept\b|\brequires\s*[{(]/.test(line))return ['指定型別要滿足的條件','先辨認型別參數，再看可套用哪些規則。編譯器會對實際給的型別做檢查，執行時可觀察成立後的呼叫。'];
      if(/\b(?:consteval|constexpr)\b/.test(line))return ['檢查何時可以求值','constexpr 變數需要常數初始化，constexpr 函式也能在執行期呼叫。consteval 函式則要求直接呼叫能在編譯期間完成。'];
      if(/^(?:class|struct|enum)\b/.test(line))return ['先描述資料的形式','這裡描述一種型別。找到後面用這個型別建立的物件，再看每份資料的初始內容與修改位置。'];
      if(/^(?:using|typedef)\b/.test(line))return ['名稱與型別','編譯器在這裡處理名稱或別名。這個寫法本身不建立一份執行中的資料。'];
      if(/(?:std::)?cin\s*>>/.test(line))return ['讀取輸入','串流從左向右取出各欄，依變數型別轉換。讀完後檢查串流狀態，若用 !，讀取失敗才讓這一項成立。'];
      if(/\bgetline\s*\(/.test(line))return ['讀進一整行','getline 可以讀到分隔符為止，保留欄位中間的空白。要留意前一次讀取是否把換行留在串流中。'];
      if(/\bfrom_chars\s*\(/.test(line))return ['把一段文字轉成數值','從起點讀到不能轉換的位置或指定終點。ec 表示錯誤狀態，ptr 指向停止處。要驗證整個欄位，需同時確認沒有錯誤且 ptr 已到終點。'];
      if(/\bto_chars\s*\(/.test(line))return ['把數值寫成文字','先看可寫區間有多大。成功時 ptr 指到寫完後的下一格，並不會額外補上字串結尾的零。'];
      if(/\b(?:static_cast|dynamic_cast)\s*</.test(line))return ['明確轉換型別','尖括號指定希望得到的型別。檢查括號裡的原值與轉換後能表示的範圍，例如把 2.9 轉成 int 時會取 2。'];
      if(/\bsizeof\b/.test(line)&&!/\bcout\b/.test(line))return ['物件本身占多少空間','sizeof 的單位是位元組。普通物件可能包含對齊用的空間。指標或容器另外管理的資料，必須分開計算。'];
      if(/^(?:const\s+)?(?:std::)?string\s+\w+\s*(?:,\s*\w+\s*)*;?$/.test(line))return ['準備一個空字串','string 建立時還沒收到任何文字。兩個引號中間是空的，長度為 0。後面讀入或接上資料時，請對照同一格的內容。'];
      if(/\b(?:std::)?(?:i|o)?stringstream\b/.test(line))return ['把字串當成串流','istringstream 從文字取資料，ostringstream 把輸出收集成文字。檢查 eof 看是否讀到尾端，fail 表示串流發生了讀寫或轉換失敗。'];
      if(/\b(?:std::)?filesystem::path\b/.test(line))return ['組出檔案路徑','path 保存目錄、檔名等路徑資訊。組好路徑只得到一個描述，檔案是否真的存在仍要另外檢查。'];
      if(/\.remove_(?:prefix|suffix)\s*\(/.test(line))return ['縮短檢視範圍','檢查要略過的字元數是否在長度範圍內。prefix 從開頭略過，suffix 從結尾縮短。原字串裡的字元都還在。'];
      if(/\b(?:std::)?move\s*\(/.test(line))return ['交給移動操作','std::move 讓這個運算式可以交給移動建構或賦值。真正移動什麼，由接手的型別決定。觀察交接前後兩邊的內容。'];
      if(/\b(?:make_unique|make_shared|unique_ptr|shared_ptr)\b/.test(line))return ['誰持有資源','指標本身和受管理的物件分開看。S 代表本地物件，R 代表觀察到的目標位置，追蹤 R 能看見所有權轉移。'];
      if(/\bweak_ptr\b/.test(line)||/\.expired\s*\(/.test(line))return ['檢查觀察對象是否仍存在','weak_ptr 不延長資源壽命。用 lock 取得暫時的 shared_ptr，再確認結果有效，才能安全地使用目標。'];
      if(/\b(?:optional|nullopt|value_or|has_value)\b/.test(line))return ['先確認有沒有值','optional 分開記錄「有沒有值」和「值是多少」。即使存的是 0，仍然是有值。沒有值時可以用 value_or 提供替代結果。'];
      if(/\b(?:variant|holds_alternative|visit|get_if)\b/.test(line))return ['辨認目前存放的型別','variant 一次只存一個候選型別的值。對照 index 及對應的型別，想想讀取前可以怎麼檢查。'];
      if(/\.reset\s*\(/.test(line))return ['重設管理狀態','檢查目前管理的內容與重設後的狀態。獨佔的物件在放棄所有權時釋放，共有的物件還要看其他持有者。'];
      if(/\b(?:string_view|span)\b/.test(line))return ['借用一段資料','檢視只描述可看的範圍。請對照來源是否仍存在，並檢查會不會有讓原位置失效的操作。'];
      if(/\.reserve\s*\(/.test(line))return ['先預留空間','對 vector 而言，capacity 表示不用再配置就能容納的元素數。reserve 只要求容量下限，沒有增加可讀寫的元素。'];
      if(/\.resize\s*\(/.test(line))return ['調整元素數','比較前後的 size。縮小會移除尾端元素，放大會建立新元素。需要的空間超過容量時，原本借用的位置可能失效。'];
      if(/\.(?:emplace_back|push_back)\s*\(/.test(line))return ['放到尾端','新增一項後，原有元素的邏輯順序保留。若是 vector，留意容量是否也改變，並檢查指向元素的參考是否仍有效。'];
      if(/\.fill\s*\(/.test(line))return ['將每一格填入相同的值','陣列的大小固定。這次逐格寫入初值，接下來可以比對哪些位置被覆寫，哪些仍是這個初值。'];
      if(/\b(?:copy_n|copy_if|copy)\s*\(/.test(line))return ['將元素寫入另一段範圍','第一個位置指向資料來源。檢查要複製的長度、目的地的起點，以及目的地可寫入的元素數量。'];
      if(/\.clear\s*\(/.test(line))return ['清空目前的內容','看點號左邊的物件。容器的 clear 會移除其中的元素，另外保存的計數、總和與其他欄位仍需要分開處理。'];
      if(/\.erase\s*\(/.test(line))return ['從容器移除資料','先看這次用的是位置、區間或鍵，再找消失的項目。刪除之後，原有的迭代器或參考可能已經失效。'];
      if(/\.insert\s*\(/.test(line))return ['在容器中插入資料','用容器的型別判斷插入規則。序列要指定位置，set 與 map 還要檢查同樣的鍵是否已經出現。'];
      if(/\.(?:push|emplace|push_front)\s*\(/.test(line))return ['加入下一筆資料','先看點號左邊的物件。queue 依照進入順序取出，stack 從最後加入的一項開始，priority_queue 則按照比較規則找頂端。'];
      if(/\.(?:pop_back|pop_front|pop)\s*\(/.test(line))return ['移走一個元素','看清楚容器是從前端、尾端或頂端移除，並確認容器還有元素。需要保留那一項時，應先取值再移除。'];
      if(/\b(?:accumulate|reduce)\s*\(/.test(line))return ['將多筆資料合成結果','先找處理範圍和起始值。accumulate 從左往右逐項累積，起始值的型別也會影響儲存結果。reduce 則允許改變結合順序。'];
      if(/\b(?:lower_bound|upper_bound)\s*\(/.test(line))return ['找符合條件的分界','以遞增序列為例，lower_bound 找第一個大於或等於目標的位置，upper_bound 找第一個嚴格大於的位置。若得到 end，不能再取該格的值。'];
      if(/\b(?:atomic|fetch_add|fetch_sub|compare_exchange_\w+|memory_order_\w+)\b/.test(line))return ['辨認原子操作的範圍','先找這個操作針對哪個物件。fetch_add 等讀改寫操作把一次更新合在一起，其他欄位是否可安全讀寫，還要看整體同步方式。'];
      if(/\b(?:mutex|shared_mutex|recursive_mutex|timed_mutex)\b/.test(line)&&!/lock_guard|scoped_lock|unique_lock/.test(line))return ['建立互斥鎖','先確認要保護的資料。只有遵守相同鎖定規則的程式碼，才能靠這把鎖排除同時修改。宣告鎖本身還沒開始保護區段。'];
      if(/\bcondition_variable(?:_any)?\b/.test(line))return ['準備條件變數','條件變數負責等候和喚醒，是否真的可以繼續要看受保護的狀態。先找出對應的鎖和要檢查的條件。'];
      if(/\.unlock\s*\(/.test(line))return ['釋放目前持有的鎖','解鎖之後，其他等待者有機會取得同一把鎖。此後若要再用鎖保護的資料，必須先取得相應的存取權。'];
      if(/\.notify_(?:one|all)\s*\(/.test(line))return ['通知等候中的工作','notify_one 通知一個等待者，notify_all 通知所有等待者。喚醒不保證條件仍然成立，接下來要依等待機制重新確認狀態。'];
      if(/\.arrive_and_wait\s*\(/.test(line))return ['等所有參與者到齊','這個工作已抵達本輪的同步點。其他工作也抵達、這一階段完成後，才往下執行下一段。'];
      if(/\.wait\s*\(/.test(line))return ['等到可以繼續','先辨認左側是條件變數、原子物件還是 future。條件變數在等待時會放開相關的鎖，返回前再取得它。原子等待則關注指定值是否改變。'];
      if(/\b(?:stop_source|stop_token|request_stop|stop_requested)\b/.test(line))return ['傳遞停止請求','stop_source 發出請求，stop_token 可以查詢。工作本身要在合適的位置檢查並收尾，收到請求不會自動跳出任意一段程式。'];
      if(/\b(?:lock_guard|unique_lock|scoped_lock)\b/.test(line))return ['管理鎖的範圍','先看鎖保護哪份資料，再找持鎖物件的生存區間。離開區間時仍持有的鎖會隨管理物件釋放。'];
      if(/\.join\s*\(/.test(line))return ['等待工作結束','這個呼叫會等指定的工作執行緒結束才繼續。還有其他工作在執行時，要分別確認它們是否也已經結束。'];
      if(/\b(?:jthread|thread)\b/.test(line))return ['讓另一個執行緒工作','要分清楚複製過去的資料與共同存取的資料。上方的執行緒編號顯示這次實際記到的先後順序。'];
      if(/\.set_value\s*\(/.test(line))return ['把完成訊號或結果交出去','promise 寫入共享狀態後，等待同一份結果的 future 就能繼續。檢查這次傳的是實際資料，還是只表示工作完成。'];
      if(/\b(?:promise|future|packaged_task|async)\b/.test(line))return ['把工作與取結果分開','找出負責設定結果的一端和等待結果的一端。future 的 valid 表示它是否連到共享狀態，完成與否還要另外確認。'];
      if(/\bauto\s*&&?\s*\[|\bauto\s*\[/.test(line))return ['一次替多個成員命名','依結構中的順序綁定名字。先找等號右邊那份資料，再看 auto 後是否有 &，判斷接下來會修改原物件或副本。'];
      if(/^(?:const\s+)?(?:auto|[\w:<>]+)\s+\w+\s*=\s*\[[^\]]*\]/.test(line))return ['準備稍後呼叫的函式物件','方括號列出要捕捉的外層資料。捕捉副本與使用參考會影響呼叫時看到的值，也要留意參考的對象是否仍存在。'];
      if(/\bpriority_queue\s*</.test(line))return ['建立優先佇列','每次新增時會維持堆積的規則。預設整數的 top 是最大值，若改用 greater 就優先取得最小值。其餘項目未必完全排好。'];
      if(/\b(?:unordered_)?(?:multi)?map\s*</.test(line))return ['用鍵尋找對應的值','尖括號中先指定鍵的型別，再指定對應值的型別。普通 map 中一個鍵只對應一筆，使用下標取得尚不存在的鍵時可能同時新增項目。'];
      if(/\b(?:unordered_)?(?:multi)?set\s*</.test(line))return ['準備一組鍵','set 會保留不重複的鍵，multiset 則允許重複。要看元素是否已出現，可以先找鍵，再對照元素總數。'];
      if(/\b(?:stack|queue|deque|list)\s*</.test(line))return ['辨認資料進出的端點','queue 從前端取、後端放。stack 在同一端進出。deque 與 list 可以從兩端操作，請看接下來用的是哪一端。'];
      if(/\b(?:vector|array)\s*</.test(line))return ['建立容器','先找元素的型別與初始個數。索引從 0 起算，有 n 個元素時最後一格是 n − 1。'];
      if(/\b(?:auto|int|long|double|char|string|bool)\s*&\s*\w+\s*=/.test(line))return ['用另一個名字存取','參考在初始化時連到既有物件。對參考賦值會寫回那個物件，不能把它重新接到別的物件。'];
      if(/\b(?:int|long|double|char|bool)\s+\w+\s*\{\s*\}/.test(line))return ['從確定的值開始','這裡用空大括號初始化純量。整數起點是 0，布林的起點是 false。下一次讀入或賦值才會把它改掉。'];
      if(/\bauto\b/.test(line)&&/=(?!=)/.test(line))return ['由右邊推導型別','編譯器根據右邊的運算式推導型別。留意 auto、auto& 與 const auto& 在複製和借用上的差異。'];
      if(/^(?:(?:\+\+|--)\s*\w+|\w+\s*(?:\+\+|--))\s*;?$/.test(line))return ['把數值移動一格','++ 將目前數值加 1，-- 將它減 1。這裡只更新變數。若把動作寫入更長的運算式，前置和後置取出的值會不同。'];
      if(/(?:^|\s)(?:out|err|report)\s*<</.test(line))return ['把結果接到指定的串流','檢查最左邊的串流物件。如果它是 ostringstream，內容會逐段累積，直到取出字串並送到標準輸出時，才會出現在輸出區。'];
      if(/(?:\+\+|--)\s*\w+\s*;/.test(line)&&!/\bfor\b/.test(line))return ['追蹤遞增或遞減','找 ++ 或 -- 緊鄰的名字。每執行一次，就把那一格的數值加一或減一。若同一行有多個動作，請以這個停點實際變動的名稱為準。'];
      if(/\bcout\s*<</.test(line))return ['送往標準輸出','沿著 << 由左向右讀。數值使用當下的串流格式轉成文字，空白與換行也算輸出的一部分。'];
    } else {
      if(/^(?:["']|\(["']).+?:\s*/.test(line))return ['配對這一筆的鍵和值','這是跨行資料的一部分。先看冒號前面的鍵，再看它對應的內容。整個運算式完成後才能在外層讀到結果。'];
      if(/^(and|or)\s/.test(line))return ['接續上一行的條件','and 要前面為真才需要繼續算，or 要前面為假才需要繼續算。這次有執行到這一行，請回頭確認前一個條件。'];
      if(/^@\w/.test(line))return ['準備裝飾器','先求出 @ 後面的裝飾器。等下面的函式或類別建立後，再把它交給裝飾器，最後用回傳的結果綁定原名稱。'];
      if(/^\w+\s*:\s*[\w.]+(?:\[.*\])?$/.test(line))return ['記下預期的型別','冒號右邊描述預期型別，方便閱讀和檢查。只有註記時不會自動建立一份同型別的數值。'];
      if(/^pass\b/.test(line))return ['這一行不做額外動作','Python 的區塊需要有內容。pass 讓語法完整，接著按正常流程走到下一步。'];
      if(/^\s*break\b/.test(line))return ['準備跳出迴圈','結束最內層迴圈。若有 with 或 finally 需要收尾，會先完成那些動作再離開。'];
      if(/^return\b/.test(line))return ['準備回到呼叫端','先求出要交回的值，沒有指定時會交回 None。若需要離開 with 或執行 finally，回到呼叫端之前還會先收尾。'];
      if(/^super\(\)\.__init__/.test(line))return ['沿著類別順序初始化','super 從目前類別的下一站尋找初始化方法，讓同一個實例也能完成那一層負責的設定。'];
      if(/^__slots__\s*=/.test(line))return ['先安排實例欄位','列出每個實例要用的屬性名稱。一般情況下實例會用這些欄位儲存資料，是否還有屬性字典也要看父類別。'];
      if(/^(?:async\s+)?with\b/.test(line))return ['限定資源的使用範圍','進入時呼叫內容管理器的進入方法，若有 as 就把結果綁到名字。離開區塊，即使發生例外，也會呼叫對應的離開方法。'];
      if(/^try\s*:/.test(line))return ['準備處理可能發生的例外','先執行 try 內的程式。遇到例外就跳過尚未執行的部分，往下尋找相符的 except。'];
      if(/^except\b/.test(line))return ['比對能處理的例外型別','先從上到下比對例外類別。符合時執行該區塊，不符合就繼續找下一個處理方式。'];
      if(/^finally\s*:/.test(line))return ['離開前先做收尾','控制權離開相關的 try 區塊前會執行 finally。即使前面準備回傳或發生例外，也要留意這段清理程式的效果。'];
      if(/^(?:nonlocal|global)\b/.test(line))return ['指定名字來自哪一層','global 對應模組層的名稱。nonlocal 找外層函式已有的綁定。指定後再賦值可以改變那一層的名稱。'];
      if(/^(?:\w+\.)*\w+\s*=\s*(?:fr|rf|f)["']/i.test(line))return ['把運算結果放進文字','f 開頭的字串會計算單層大括號內的運算式，再把格式化的結果放到對應位置。完成的值是字串。'];
      if(/^(?:\w+\.)*\w+\s*=\s*lambda\b/.test(line))return ['準備稍後使用的函式','lambda 會建立一個函式。先找到冒號左邊接收的參數，再看右邊的運算式。等呼叫它時，才會計算那個運算式。'];
      if(/(?:^|=\s*)(?:collections\.)?deque\(/.test(line))return ['建立雙端佇列','傳入的項目依序排入。左側是第一項，右側是最後一項，兩端都能加入或取出。空的 deque() 則先建立一個空容器。'];
      if(/\.popleft\(\)/.test(line))return ['從佇列左端取走一項','先看左端是哪一筆。popleft 會把它移出並交給呼叫處，下一筆就排到最前面。若容器已經空了，這個操作會引發 IndexError。'];
      if(/\.appendleft\(/.test(line))return ['加到左端','這次加入的值會排到原本第一項之前。若佇列有長度上限且已滿，最右端的項目會被移除。'];
      if(/^(?:\w+\.)*\w+\s*=\s*sum\(/.test(line))return ['把資料逐一加總','sum 會一筆一筆取得值並相加，走完才得到總和。省略起始值時從 0 開始，所以空序列的總和也是 0。'];
      if(/^(?:\w+\.)*\w+\s*=\s*(?:min|max)\(/.test(line))return ['選出極值','min 選最小項，max 選最大項。有 key 時先計算比較依據，再交回被選中的原項目。比較依據相同就採用先遇到的項目。'];
      if(/\.append\s*\(/.test(line))return ['在原串列後面加一格','append 就地修改串列，也會影響所有能到達同一串列的名字。方法本身回傳 None，不能用回傳值取代串列。'];
      if(/\bdeepcopy\s*\(/.test(line))return ['複製巢狀結構','一次深層複製會記錄已複製過的物件。副本內仍可能有兩條路通往同一個物件，可以展開內層編號核對。'];
      if(/\.copy\s*\(/.test(line))return ['建立外層複本','對內建串列和字典，copy 產生新的外層容器，內層值可能仍與原容器共用。別只看兩邊的文字是否相同。'];
      if(/\b(?:heappush|heappop|heapify|heapreplace)\s*\(/.test(line))return ['保持最小堆積的規則','heapq 把最小的元素放在索引 0。heappush 加入資料並向上調整，heappop 取出最小值再修復順序。看第一格和總長度就能驗證這一步。'];
      if(/\bnext\s*\(/.test(line))return ['向迭代器要下一項','這次取值會推進迭代器。資料用完時，有指定預設值就傳回預設值，否則會出現 StopIteration。'];
      if(/\.(?:difference_update|add|discard)\s*\(/.test(line))return ['更新集合','內建 set 的 add 加入尚未出現的項目，discard 移除指定項目，difference_update 移除與另一組重疊的部分。比較前後有哪些成員。'];
      if(/\.insert\s*\(/.test(line))return ['在指定位置之前插入','內建串列的 insert 會在指定位置加入項目，後方項目會往後移。索引和原本指到的內容可能因此不同。'];
      if(/\.extend\s*\(/.test(line))return ['逐項加到尾端','extend 會逐一取出來源的項目放進原串列。對照 append 的效果，想一想把 [1, 2] 放進去後，長度會增加多少。'];
      if(/\.sort\s*\(/.test(line))return ['改變原串列順序','list.sort 會就地整理順序並回傳 None。比較物件編號和元素位置，留意其他名稱也能看到重新排列的結果。'];
      if(/\bsorted\s*\(/.test(line))return ['取得一份排序後的串列','sorted 會收集來源中的元素，依比較規則排列成新串列。原本的串列仍維持先前的順序。'];
      if(/\bmap\(\s*(?:int|float|str)\s*,/.test(line))return ['逐筆轉換資料','map 準備一個可以依序取值的物件。解包、迴圈或 list 開始取用時，才把指定的轉換套到每一筆資料。'];
      if(/\bzip\s*\(/.test(line))return ['同時走訪多組資料','zip 每次各取一項配成一組。預設在最短的那組用完時結束，若要求 strict=True，長度不合會拋出例外。'];
      if(/\bint\s*\(/.test(line))return ['轉成整數','先算括號裡的值，再交給 int。十進位整數文字會轉成可計算的數值，原字串仍是文字。轉換失敗會出現例外。'];
      if(/\binput\s*\(/.test(line))return ['拿到一行文字','input 讀到換行為止並去掉行尾換行，傳回字串。就算畫面上只有數字，還是要先轉型才能做數值運算。'];
      if(/\.split\s*\(/.test(line))return ['把文字切成欄位','split 會回傳一份新的串列。省略分隔符時按連續空白分組，指定分隔符時還要留意空欄。'];
      if(/\benumerate\s*\(/.test(line))return ['同時取得位置和內容','enumerate 每次交出計數和一個元素。計數預設從 0 開始，若指定 start，第一筆就從那個數開始。'];
      if(/\brange\s*\(/.test(line))return ['逐次取出整數','range 的終點不包含在內。先讀起點、終點與每次移動量，再對照每一輪拿到的整數。'];
      if(/\byield\b/.test(line))return ['暫停並交出資料','yield 暫停這一次的計算，區域名字會保留下來。下一次向產生器要資料，才從暫停處繼續。'];
      if(/\bawait\b/.test(line))return ['等候非同步結果','如果等待的操作還沒完成，這裡可以讓其他工作先執行。恢復時仍能讀到這個呼叫的區域資料。'];
      if(/\bArgumentParser\(/.test(line))return ['建立命令列解析器','先準備一個用來記住選項規則的物件。接著可以加入參數的名稱、型別和預設值，稍後才用它讀取引數。'];
      if(/\.parse_args\(/.test(line))return ['依規則讀取命令列引數','依照先前的設定辨認選項，把文字轉成要求的型別，再讓程式透過屬性讀取。傳入串列時直接讀取這組測試引數。'];
      if(/\.add_subparsers\(/.test(line))return ['準備多個子命令','讓同一個工具能依指令名稱走不同的路徑。找出各個 add_parser 建立的名字，再看輸入選中了哪一個。'];
      if(/\.add_parser\(/.test(line))return ['建立一個子命令','這個命令可以有自己的參數。先記住命令名稱，再比對使用者輸入的第一個命令是否相同。'];
      if(/\.set_defaults\(/.test(line))return ['記住預設值','解析器會保留這些設定。若存入的是函式本身，可以在解析完成後再呼叫它。'];
      if(/\.add_argument\s*\(/.test(line))return ['說明可以接收的引數','把名稱、資料型別或預設值登記給命令列解析器。之後呼叫 parse_args 才會依照這些規則解讀輸入。'];
      if(/\.executescript\s*\(/.test(line))return ['依次執行多句 SQL','三個引號之間的文字組成一個字串。對照各句 SQL 的順序，看資料表何時建立、哪些資料在查詢前就已寫入。'];
      if(/\.close\s*\(/.test(line))return ['結束這次使用','先看關閉的是檔案、連線還是其他資源。物件名稱還能留在畫面上，但關閉後通常不能再透過它繼續讀寫。'];
      if(/\.writestr\s*\(/.test(line))return ['把內容寫入壓縮檔','第一個引數決定壓縮檔中的項目名稱，另一個指定內容。找寫入前後封裝資料的讀寫位置，留意關閉時還要完成目錄。'];
      if(/\b(?:fetchone|fetchall)\s*\(/.test(line))return ['從查詢結果取資料','fetchone 取下一列，沒有資料時得到 None。fetchall 取走所有剩餘的列。先確認有沒有資料，再決定要取哪一欄。'];
      if(/\.(?:execute|executemany)\s*\(/.test(line))return ['執行資料庫指令','先辨認 SQL 在查詢或修改哪些資料。若有問號參數，按順序對照傳入的欄位。寫入後再觀察交易何時提交。'];
      if(/\.(?:commit|rollback)\s*\(/.test(line))return ['檢查這次交易的邊界','commit 確認目前交易的修改。rollback 可撤銷仍在交易中的修改，已提交的部分會保留。'];
      if(/\.get\s*\(/.test(line))return ['使用方法取得資料','先辨認左邊物件的型別。字典的 get 找不到鍵時會交回預設值，佇列的 get 則是在取工作。'];
      if(/\.start\s*\(/.test(line))return ['啟動一份工作','以 Thread 為例，start 安排另一條執行緒執行工作。主程式和工作者可以交錯前進，哪一行先完成要看這次的紀錄。'];
      if(/\.join\s*\(\s*\)/.test(line))return ['等待對應的工作結束','Thread.join 等待這個執行緒結束。若用的是工作佇列，join 則等待交付的項目都被標記為完成。'];
      if(/\.join\s*\(/.test(line))return ['把多段文字接起來','以 str.join 為例，點號左邊的字串是分隔符。分隔符只出現在相鄰項目之間，每個項目都需要是字串。'];
      if(/\.(?:wait|set|clear)\s*\(\s*\)/.test(line)&&!line.includes('.clear('))return ['觀察等候與通知','先看物件型別。Event.set 把旗標設成真，讓等候這個事件的工作得以繼續。若使用 Barrier，必須等約定數量的參與者都抵達。'];
      if(/\basyncio\.run\s*\(/.test(line))return ['執行主要協程','asyncio.run 管理事件迴圈，讓傳入的協程能逐步完成。遇到等待時，其他已排入的工作也有機會繼續。'];
      if(/\.create_task\s*\(/.test(line))return ['排入一個非同步工作','把協程交給事件迴圈安排。工作有自己的暫停點和結果，建立工作後還要等它執行完成。'];
      if(/\.task_done\s*\(/.test(line))return ['標記一項工作已完成','取走一項資料只改變佇列中等候取出的數量。task_done 才把未完成的工作數減一，這會影響等待中的 join。'];
      if(/\.result\s*\(/.test(line))return ['取得背景工作的結果','先看是 Future 或非同步 Task。已成功完成時會拿到回傳值，失敗則在這裡看到例外。尚未完成時，各種工作類型的等待規則不同。'];
      if(/\blen\s*\(/.test(line))return ['計算目前長度','len 問的是這一層有幾個項目。巢狀的串列算一個項目，內容不會被自動攤開。'];
      if(/\bprint\s*\(/.test(line))return ['顯示運算結果','先求出引數，再轉成輸出文字。預設用一個空格分隔並在最後換行。函式交回給呼叫端的值要另外看 return。'];
      if(/\[[^,\[\]]*:[^,\[\]]*\]/.test(line)&&!/\{|\blambda\b/.test(line))return ['取一段範圍','切片依次指定起點、終點與間距，終點那一格不包含在內。對內建串列取切片會建立外層副本，元素仍可能共用。'];
      if(/^[*\w]+(?:\s*,\s*[*\w]+)+\s*=(?!=)/.test(line))return ['把結果依次拆開','先取得右側的各個項目，再依位置交給左側的名字。沒有星號時，項目數必須剛好與接收的數量相同。'];
      if(/^\w+\s*=\s*\[/.test(line))return ['建立一份串列','先算出各項的值，再把它們依序放進串列。索引從 0 開始。若重複使用同一個物件，請用圖上的編號判斷是否共用。'];
      if(/^(\w+)\s*=\s*(\w+)\s*$/.test(line))return ['為值取名','先找右邊的物件，再讓等號左邊的名稱指向它。賦值本身不會把整份資料複製一遍。'];
    }
    if((/^\/\//.test(line)&&bluePark)||(/^#/.test(line)&&!bluePark))return ['留給讀者看的註解','註解說明意圖，這次執行不會把這段文字當成一般敘述運算。'];
    if(/^[{}]+;?$/.test(line)&&bluePark)return ['辨認區塊邊界','檢查大括號包住哪一段工作。離開這一層時，其中的區域名字會離開可見範圍，外層物件仍可能保留更新。'];
    if(/\+=|-=|\*=|\/=/.test(line))return ['利用舊值更新','先讀取左側目前的值，再套用指定運算並寫回。對照變化前後，留意這一輪用了哪個數。'];
    if(/\bsort(?:ed)?\b/.test(line))return ['依規則排序','先確定排序的比較依據，再看相同鍵值的處理。觀察排序前後還有哪些相同資料，只是換了位置。'];
    if(/\b(?:for|while)\b/.test(line))return ['控制重複次數','第一輪從初始狀態開始，下一輪要沿用上一輪留下的結果。留意何時停止，以及最後一次是否仍有更新。'];
    if(/\b(?:if|elif)\b/.test(line))return ['先判斷再選路','把目前的值代進判斷式，只有條件成立才進入對應區塊。等號是否包含在邊界內，可能影響最後一筆。'];
    if(line.includes('?')&&line.includes(':'))return ['從兩個結果選一個','問號前面先做判斷。成立時採用問號後的分支，否則選冒號後的分支，只有選到的那邊會參與求值。'];
    if(/\[.+\]/.test(line))return ['沿著索引或鍵找到資料','先認出外層容器，再逐層找出指定的位置或鍵。每多一對中括號，就要確認這一層的物件能接受哪種索引。'];
    if(/(^|[^!<>=])=(?!=)/.test(line))return ['算完右側，再看左側','先找出右側用到的值與運算順序，再觀察左側的名稱和結果。比較前後的型別與編號，能分辨內容更新和名稱改指。'];
    const call=/^(?:\w+(?:::|\.))*(\w+)\s*\(/.exec(line);
    if(call)return ['呼叫 '+call[1],'先找括號裡的引數，再對照呼叫結束後的內容與輸出。'+(bluePark?'若想看引數是否被修改，要檢查參數型別和物件編號。':'若引數是容器，要注意函式有沒有就地改變同一個物件。')];
    return ['沿著執行順序閱讀','對照目前的程式行、作用範圍與輸出。即使看不到新的變數，這一行也可能呼叫函式、改變控制流程或操作未展開的資料。']
  }
  const joins=l=>l.map(x=>x.who).join('、');
  // Render substitutions only for simple source forms with actual scalar
  // snapshots. Nothing here interprets, evaluates or executes the displayed text.
  function flow(v){
    const {point:p,old,now,changes,groups,active}=v;
    if(!active||p.hint==='held'||v.code.length>280)return;
    const kind=p.kind,frame=active[0],lines=v.code.trim().replace(/;\s*$/,'');
    const find=(names,k)=>[...names.values()].findLast(n=>n.who===k&&n.fid===frame);
    const scalar=b=>b&&b.obj&&!b.obj[2].length&&/^(?:float|int|bool|short|double|long|char|str|long long|unsigned int|long unsigned int|unsigned long|size_t|string)$/.test(b.obj[0])&&
      b.obj[1].length<=25&&!/[?…]|^\.\.\.$/.test(b.obj[1])?b.obj[1]:null;
    const answer=(a,b,c)=>a&&b&&c?[a,b,c]:null;
    if(kind==='true'||kind==='false'){
      const tested=bluePark?/^(?:if|while)\s*\(([^()]+)\)/.exec(lines):/^(?:if|elif|while)\s+(.+?)\s*:$/.exec(lines);
      const cmp=tested?.[1].trim().match(/^(\w+)\s*(==|!=|<=|>=|<|>)\s*(-?\w+(?:\.\d+)?)$/);
      if(cmp){
        const a=scalar(find(old,cmp[1])),b=/^-?\d/.test(cmp[3])?cmp[3]:scalar(find(old,cmp[3]));
        if(a&&b)return answer(a,cmp[2]+' '+b,kind==='true'?'成立':'不成立')
      }
    }
    if(!['eval','declare','read','init','advance','item','return'].includes(kind))return;
    const stmt=lines.replace(bluePark?/^if\s*\([^()]+\)\s*/:/^$/,'');
    if(!bluePark){
      const app=stmt.match(/^(\w+)\.append\(([^()]{1,45})\)$/);
      if(app){
        const b=find(now,app[1]),last=b?.obj?.[2]?.at(-1);
        if(b?.was&&b.obj[0]==='list'&&last&&+last[0]===parseInt(b.obj[1])-1)
          return answer(app[1]+' · '+ident(b.id),'加入 '+shorten(last[1],18),b.obj[1])
      }
    }
    if(!bluePark&&kind==='return'&&p.hint&&p.hint.length<=26){
      const parts=stmt.match(/^return\s+(-?\w+(?:\.\d+)?)\s*(\*\*|\/\/|[+*/%-])\s*(-?\w+(?:\.\d+)?)$/);
      if(parts){
        const val=k=>/^-?\d/.test(k)?k:scalar(find(now,k));
        const a=val(parts[1]),b=val(parts[3]);
        if(a&&b)return answer(a,parts[2]+' '+b,'回傳 '+p.hint)
      }
    }
    const lhs=/^(\w+)\s*(?:[+*/%-]?=(?!=)|\+\+|--)/.exec(stmt)?.[1];
    const change=changes.find(x=>x.fid===frame&&x.who===lhs)||changes.find(x=>x.fid===frame&&x.flag==='&')||changes.find(x=>x.fid===frame);
    if(!change)return;
    const {who,id,obj,was}=change;
    const tick=bluePark&&stmt.match(/^(?:(\+\+|--)\s*(\w+)|(\w+)\s*(\+\+|--))$/);
    if(tick&&who===(tick[2]||tick[3])&&was&&scalar(change))
      return answer(scalar(was),(tick[1]||tick[4])[0]+' 1',who+' = '+scalar(change));
    const assign=stmt.match(/^(?:(?:const|short|unsigned|long|double|bool|float|int|auto|char|size_t|std::size_t)(?:\s+|(?=&)))*&?\s*(\w+)\s*(\+=|-=|\*=|\/=|%=|=(?!=))\s*(.+)$/);
    if(assign&&assign[1]===who){
      const rhs=assign[3],left=scalar(was),target=scalar(change);
      const copy=/^(\w+)$/.test(rhs)&&find(old,rhs);
      const aliases=groups.get(id).names.filter(n=>change.key!==n.key);
      if(bluePark&&change.flag==='&'&&aliases.length&&change.change==='write'){
        return answer(who+' '+assign[2]+' '+(scalar(copy)||shorten(rhs,20)),ident(id),aliases[0].who+' = '+shorten(summary(obj),18))
      }
      if(assign[2]==='='&&copy&&copy.id===id&&who!==copy.who)return answer(copy.who,ident(id),who+' 共用');
      if(!target)return;
      if(assign[2]!=='='){
        const by=scalar(copy)||(/^-?\d+(?:\.\d+)?$/.test(rhs)&&rhs);
        if(left&&by)return answer(left,assign[2][0]+' '+by,who+' = '+target);
        if(left&&rhs.length<=28&&!/[;{}]/.test(rhs))return answer(left,assign[2][0]+' ('+rhs+')',who+' = '+target);
        return
      }
      const calc=/^(-?\w+(?:\.\d+)?)\s*(\*\*|\/\/|[+*/%-])\s*(-?\w+(?:\.\d+)?)$/.exec(rhs);
      if(calc){
        const val=k=>/^-?\d/.test(k)?k:scalar(find(old,k));
        const x=val(calc[1]),y=val(calc[3]);
        if(x&&y)return answer(x,calc[2]+' '+y,who+' = '+target)
      }
      if(copy&&scalar(copy))return answer(rhs,scalar(copy),who+' = '+target);
      const cast=/^(int|float|str)\((\w+)\)$/.exec(rhs);
      if(cast){
        const val=scalar(find(old,cast[2]));
        if(val)return answer(val,cast[1]+'(…)',who+' = '+target)
      }
    }
    if(kind==='item'&&changes.length===1&&scalar(change))return answer('取出項目',who,scalar(change));
    if(change.change==='bind'&&was&&change.id!==was.id)
      return answer(who,ident(was.id)+' → '+ident(change.id),shorten(summary(obj),24));
  }
  function inside(v,change){
    const refs=[],seen=new Set();
    function walk(id,path,depth=0){
      if(depth>3||refs.length>=3||seen.has(id))return;
      if(v.point.touched.has(id)){
        const prev=v.prior(id),now=v.get(id);
        if(prev&&now&&summary(prev)!==summary(now))refs.push([id,path,value(prev),value(now)]);
        return
      }
      const obj=v.get(id);
      seen.add(id);
      for(const [key,,to] of obj?.[2]||[]){
        if(to<=0||refs.length>=3)continue;
        const indexed=/^(dict|Counter|OrderedDict|defaultdict|list|tuple|deque|bytearray)$/.test(obj[0]);
        const part=indexed?'['+key+']':/^\w+$/.test(key)?'.'+key:' → '+key;
        walk(to,path+part,depth+1)
      }
      seen.delete(id)
    }
    walk(change.id,change.who);
    if(!refs.length)return change.who+' 仍連到 '+ident(change.id)+'，變動發生在內層。展開格子能繼續追下去。';
    const [id,first,before,after]=refs[0];
    const same=refs.find(([target,name])=>target===id&&name!==first);
    return shorten(first,44)+(same?' 和 '+shorten(same[1],44)+' 都':' ')+
      '連到 '+ident(id)+'，內容從 '+before+' 變成 '+after+'。'
  }
  function story(v){
    const {point:p,active,added,changes,now,previous,removed,groups,lines}=v;
    const line=v.code.trim(),kind=p.kind;
    const here=active?label(active[1]):'外層';
    const after=previous?.stack?.at(-1)?.[1];
    const back=after?label(after):'函式';
    const cpp=bluePark;
    const enter=kind==='enter',init=enter&&!previous;
    const last=p.i+1===v.number;
    let [name,why]=concept(line);
    const next=v.next;
    if(init){
      name=cpp?(here==='main'?'進入 main，從這裡開始':'進入 '+here):'準備讀取第一行';
      why=cpp?'標頭和型別宣告在編譯階段就已處理。現在進入函式，往下走一步就能看到第一個動作。':'這是主程式的起點，還沒執行第一行。先看測資，再按「下一步」讀第一行造成的變化。'
    }else if(enter&&p.atClass){
      name='開始定義類別 '+here;
      why='Python 會先執行類別主體，收集共用的屬性和方法。這一層的名字會用來建立類別，之後呼叫這個類別才會產生實例。'
    }else if(enter){
      name='進入 '+here;
      why='開一層新的呼叫，區域名稱只在這次呼叫中使用。'+(cpp?'對照參數和外層變數的格號，辨認按值傳遞與參考。':'引數綁到參數名稱後，物件仍可由不同的名字共同指向。')
    }else if(kind==='finish'){
      name='主程式執行完畢';
      why='畫面保留最後一個時間點的名稱和輸出，方便核對。這份快照無法告訴你物件實際被回收的時刻。'
    }else if(kind==='return'&&p.atClass){
      name=here+' 的類別主體完成';
      why='屬性和方法已經收集完畢。現在要離開類別主體，下一步再看外層如何取得這個類別。'
    }else if(kind==='return'){
      name=cpp?'準備從 '+here+' 回傳':here+' 回傳 '+shorten(p.hint,35);
      why=cpp?'即將求出回傳運算式的值。若裡面還有函式呼叫，會先進入該函式。離開時才清理這一層的區域物件。':'return 把結果交給呼叫端，這一步本身不會把回傳值印出來。沒有指定回傳值時會得到 None。'
    }else if(kind==='leave'&&previous?.atClass){
      name='回到 '+here+' 建立類別';
      why='類別主體的暫時名稱已離開當前的呼叫。建立類別時會使用剛剛準備好的屬性，之後仍可以透過類別讀取。'
    }else if(kind==='leave'||kind==='unwind'){
      name=(kind==='unwind'?'因例外退出 ':'離開 ')+back;
      why=!active&&cpp&&last?'main 結束，區域物件已離開作用域。標準輸出仍然保留，可往回看最後一次印出的來源。':
        (cpp?'這一層的自動區域物件會在離開時結束生命週期。參考名稱消失不會銷毀外層物件。':'這一層的區域名稱不再顯示。若其他名稱仍指向同一物件，仍能繼續使用。')+(active?'接下來回到 '+here+'。':'')
    }else if(kind==='yield'||kind==='resume'){
      name=kind==='yield'?'暫停，交出 '+shorten(p.hint,35):'從 '+here+' 繼續';
      why='這個呼叫還保有先前的區域狀態。暫停時控制權交還外面，下次恢復會沿用同一個呼叫的進度。'
    }else if(kind==='exception'||kind==='catch'){
      name=kind==='catch'?'進入例外處理':'遇到 '+p.hint;
      why='發生例外後，程式會尋找相符的處理區塊。若有接住，接下來能在該區塊繼續。沒有處理的例外會再往外傳。'
    }else if(kind==='comprehension'){
      name='推導式正在走訪資料';
      why='同一行裡的迴圈每次會取下一項。圖上保留外層變數，並顯示暫時使用的名字。等整個推導式算完，結果才會交給外層。'
    }else if(kind==='define'&&p.atClass&&/^class /.test(line)&&previous?.kind==='enter'){
      name='準備 '+here+' 的屬性';
      why='這裡為類別主體準備獨立的名稱空間。下一步會在這一層執行程式。等主體跑完後，才會把完成的類別交給外層名稱。'
    }else if(kind==='define'||kind==='import'){
      name=kind==='import'?'載入需要的工具':/^class /.test(line)?'定義類別':'定義函式';
      why=kind==='import'?'把指定模組或名稱帶進程式，後續的程式行才能使用。圖解會省略函式庫內部資料。':/^class /.test(line)?'類別主體完成後，名稱指向新建立的類別。建立實例時才會準備個別實例的資料。':'def 先建立函式並綁定名稱，預設引數在定義時求值。執行到呼叫點才會開始跑函式內的步驟。'
    }else if(kind==='false'||kind==='true'){
      const yes=kind==='true',test=/!\s*\(\s*(?:std::)?cin\s*>>/.test(line),loop=/^\s*(?:for|while)\b/.test(line);
      name=test?(yes?'輸入檢查未通過':'輸入通過檢查'):yes?'條件成立':'條件不成立';
      why=test?(line.includes('||')?'這裡檢查讀取失敗或其他不合法的情況。':'驚嘆號會把讀取的成功與失敗反過來看。')+
        (yes?'條件成立，進入這一段處理。':'結果為 false，略過這段，繼續使用讀進來的資料。'):
        (loop?(yes?'這輪可以執行迴圈本體。':'離開迴圈，不再執行下一輪。'):(yes?'執行符合條件的分支。':'略過這段，接著看是否還有別的分支。'))+
        '這次判斷的結果是 '+(cpp?(yes?'true':'false'):(yes?'True':'False'))+'。'
      if(cpp&&/^(?:if|while)\s*\(\s*(?:std::)?cin\s*>>/.test(line)){
        const single=/^(?:if|while)\s*\(\s*(?:std::)?cin(?:\s*>>\s*\w+)+\s*\)/.test(line);
        name=single?(yes?'成功讀入資料':'這次沒能讀完'):(yes?'讀取條件成立':'讀取條件不成立');
        why='>> 嘗試取出資料，串流會在條件位置回報這次讀取是否成功。'+
          (single?(yes?'輸入值已經存入變數，接著可以使用。':'可能是資料已用完或格式不合。這次不會進入區塊。'):
            '還要依照 && 或 || 的順序判斷是否需要檢查後面的條件。這裡顯示完整條件的結果。')
      }
    }else if(kind==='merge'||kind==='scope'){
      name=kind==='merge'?'分支在這裡會合':'離開這個區塊';
      why='現在看區塊結束後留下的狀態，這個記號表示控制流程的交界。上一個判斷已經決定實際走過哪一段。'
    }else if(kind==='init'||kind==='advance'||kind==='item'||kind==='done'){
      name=({init:'設定迴圈的起點',advance:'更新下一輪的位置',item:'取出這一輪的資料',done:'離開迴圈'})[kind];
      why=({init:'開始前先做一次初始化。接下來檢查條件，成立才跑第一輪。',advance:'迴圈本體完成或遇到 continue，先執行更新式，再檢查下一輪是否還能進入。',item:'這次迭代取出一項資料，交給本輪使用。比較前後的名稱與值，找出每一輪沿用的資料。',done:cpp?'控制權回到迴圈後方。在迴圈內宣告的區域名稱不再可見，外層的累積結果保留下來。':'已經沒有下一項可以取。若先前曾有取到資料，迴圈變數通常仍保留最後取得的值。'})[kind]
    }else if(kind==='break'||kind==='continue'||kind==='throw'||kind==='del'){
      [name,why]=({break:['跳出迴圈','提早結束這一層迴圈，本輪後面的敘述也不再執行。'],continue:['略過本輪後半段','接下來會回到迴圈控制處，嘗試開始下一輪。'],throw:['拋出例外','中止一般的執行順序，尋找能夠處理這個例外的 catch 區塊。'],del:['移除名稱或項目','刪掉一條連結不保證物件立刻消失。請看是否還有其他路徑可以取得它。']})[kind]
    }else if(kind==='declare'&&name==='沿著執行順序閱讀'){
      const item=changes.find(n=>n.change==='new');
      if(item){
        name='建立 '+item.who+' 這個物件';
        why=item.obj[1]==='?'?'這一行宣告了名稱。還不能確認它的內容已經初始化，先找接下來的賦值或填入操作。':
          '這個區塊多了一個名為 '+item.who+' 的物件。先看它的型別 '+shorten(item.obj[0],35)+'，再看初值或建構過程留下的狀態。離開區塊時留意這個名字。'
      }
    }else if(kind==='declare'&&name==='算完右側，再看左側'){
      name='建立變數並設定初值';why='先找出宣告的型別，再看用什麼資料初始化。後面若直接對同一個名字賦值，請對照它的格號是否有改變。'
    }
    if(!cpp&&kind==='eval'&&changes.length){
      const dest=changes.find(n=>n.fid===active?.[0]&&n.who===/^(\w+)\s*=/.exec(line)?.[1]);
      const type=dest?.obj?.[0];
      if(dest&&/^\w+\s*=\s*\{/.test(line)&&type==='dict'){
        name='用鍵和值建立字典';
        why='每一組冒號左邊是鍵，右邊是對應的值。同一個鍵再次出現時，後面的值會取代前面的值。'+
          (/\bfor\b/.test(line)?'這個推導式每輪算出一組鍵和值。':dest.obj[2].length?'如果值本身也是容器，可以展開下一層，沿著編號查找。':'這次得到空字典，之後可以用鍵加入資料。')
      }else if(dest&&type==='set'&&/^\w+\s*=\s*(?:\{|set\()/.test(line)){
        name='把不同的項目收進集合';
        why='集合只保留不重複的項目。可以用 in 檢查是否存在，不要把畫面上的排列當成索引順序。'
      }else if(dest&&type==='str'&&/^\w+\s*=\s*["']/.test(line)&&name==='算完右側，再看左側'){
        name='把文字交給 '+dest.who;
        why='引號表示這裡是一段文字，畫面保留引號來分辨型別。之後取用 '+dest.who+' 時會取得它指向的字串。'
      }else if(dest&&type==='list'&&/^\w+\s*=\s*\[.*\bfor\b/.test(line)&&name==='建立一份串列'){
        name='收好推導式的結果';
        why='先讀 for 後面的資料來源，符合篩選條件才計算前面的運算式。走完後，'+dest.who+' 指向這次收集出的串列。'
      }
    }
    if(kind==='eval'&&/^[\w.]+(?:\[[^\]]{1,55}\])+\s*=(?!=)/.test(line)){
      name='沿著索引或鍵寫入';
      why=(cpp?'先算出要寫入的值，再用方括號找到目標。依容器型別，括號裡可以是從 0 開始的位置，也可以是查找用的鍵。':'先計算等號右邊的值。從左到右，每一對方括號會帶你進入下一層，最後一對指定要寫入的位置。')+
        '留意是否還有其他名稱能讀到這一格。'
    }
    if(cpp&&kind==='eval'&&/^(?:else\s+)?(?:if|for|while)\s*\(/.test(line)&&['控制重複次數','先判斷再選路'].includes(name)){
      name=/\bif\s*\(/.test(line)?'執行選到的分支':'執行這一輪的運算';
      why='同一行有條件和執行內容。這一步已經走到條件後方的敘述，可以對照這一輪造成的變化。回到上一個停點可看先前的狀態。'
    }
    const call=previous?.kind==='leave'&&previous.prev;
    const callee=call?.stack?.at(-1)?.[1];
    if((kind==='eval'||kind==='declare')&&callee&&/^\w+$/.test(callee)&&line.includes(callee+'(')&&
       (name==='呼叫 '+callee||name==='算完右側，再看左側'||name==='建立變數並設定初值')){
      const returned=!cpp&&call.kind==='return'&&call.hint;
      name='回到 '+here+'，完成 '+callee+' 的呼叫';
      why=callee+' 已經執行完畢。'+(returned?'它把 '+shorten(returned,38)+' 交回這一行。':'現在回到呼叫它的程式行。')+
        (changes.length?'留意呼叫端在這一步接著保存了什麼。':'回看函式內的寫入，再確認哪些變化留在呼叫端。')
    }
    const path=flow(v);
    if(cpp&&kind==='declare'&&changes.some(n=>n.obj[1]==='?')){
      const missing=changes.filter(n=>n.obj[1]==='?').map(n=>n.who).join('、');
      name='先宣告，等資料寫入';
      why='圖解還不能確認 '+shorten(missing,44)+' 的初值，所以先保留空白提示。一般區域整數不會自動從 0 開始，請先成功讀入、賦值或用 {} 初始化，再拿來計算。'
    }
    if(kind==='declare'&&changes[0]?.flag==='static'){
      name='回到同一個靜態物件';
      why='區域 static 只初始化一次。離開這次呼叫後，名稱會暫時離開畫面，原本儲存的內容仍保留到下次進入。'
    }
    if(path&&cpp&&path[1][0]==='S'&&!path[2].endsWith(' 共用')&&changes.some(x=>x.flag==='&'&&x.change==='write')){
      name='透過參考寫回原來的物件';
      why='左邊的名字是參考。右邊的值算好後，就經由這個名字寫進 '+path[1]+'，所以外層連到同一格的名字也會讀到更新。'
    }else if(path&&path[2].endsWith(' 共用')){
      name='兩個名字指向同一個物件';
      why=path[0]+' 已經連到 '+path[1]+'，這裡讓 '+path[2].slice(0,-3)+' 也連過去。'+(cpp?'這個參考綁定之後，往它寫入就會改動同一個物件。':'接下來要分清楚「改這個物件」和「讓名字改指別處」。')
    }else if(path&&/^[+*/%-]/.test(path[1])&&['算完右側，再看左側','利用舊值更新','建立變數並設定初值','由右邊推導型別'].includes(name)){
      name='算出 '+path[2].split(' = ')[0]+' 的新值';
      why='把已知的值代進去，這次用 '+path[0]+' '+path[1]+' 得到 '+path[2].split(' = ').slice(1).join(' = ')+'。'+
          (cpp?'再按左邊變數的型別存放結果。':'計算完成後，左邊的名字才會指向結果。')
    }
    const details=[];
    for(const change of changes){
      const {who,id,was,obj}=change;
      const other=groups.get(id).names.filter(x=>x.key!==change.key);
      const target=ident(id);
      const dest=cpp&&obj?.[2].find(e=>e[0]==='get'&&e[2]<0);
      const shares=dest&&[...now.values()].filter(x=>x.id!==id&&x.obj?.[2].some(e=>e[0]==='get'&&e[2]===dest[2]));
      if(shares?.length&&change.change==='new'){
        details.push(who+' 放在 '+target+'，和 '+joins(shares.slice(0,3))+' 指向同一個 '+ident(dest[2])+(dest[1]?'，目前內容是 '+dest[1]:'')+'。')
      }else if(change.change==='new'&&other.length){
        details.push(who+' 和 '+joins(other.slice(0,3))+' 共用 '+target+'，目前是 '+value(obj)+'。')
      }else if(change.change==='new')details.push(who+' → '+target+'，'+obj?.[0]+' 的值是 '+value(obj)+'。');
      else if(change.change==='bind')details.push(who+' 從 '+ident(was.id)+' 改指 '+target+'，'+(value(was.obj)===value(obj)?'顯示內容一樣，物件編號改變了。':'從 '+value(was.obj)+' 變成 '+value(obj)+'。'));
      else if(change.change==='inner')details.push(inside(v,change));
      else if(change.change==='write'&&groups.get(id).names[0]===change){
        const old=value(was.obj),fresh=value(obj);
        details.push(joins(groups.get(id).names)+' '+target+(old===fresh?' 的細節有更新，請比較格子或容量。':' 從 '+old+' 變成 '+fresh+'。'))
      }
    }
    if(removed.length)details.push(joins(removed.slice(0,6))+(removed.length>6?' 等名稱':'')+' 離開目前可見範圍。');
    if(added)details.unshift('輸出新增 '+quote(added.replace(/\n/g,'↵'))+'。↵ 表示換行。');
    if(p.hint==='held')details.unshift('其他工作仍可能修改共享資料。這裡暫停讀值，保留上次觀察，未取得的值以 … 表示。');
    return {name,why,details,next:next?.line,here,path}
  }
  return {story,concept}
})();
