# CodeTree 程式冒險樂園

**[開始學習](https://gary1033.github.io/codetree-park/)　·　[Python 森林島](https://gary1033.github.io/codetree-park/python.html#map)　·　[C++ 機械島](https://gary1033.github.io/codetree-park/cpp.html#map)**

先在 [Python 全景](https://gary1033.github.io/codetree-park/python.html#map/panorama) 或 [C++ 全景](https://gary1033.github.io/codetree-park/cpp.html#map/panorama) 選一個方向，點進區內看支線、先修和課程。每門都有 **18 個大區、36 條區內支線**，各自保留 24 章主線和 60 章選修。Python 另有 **252 堂分級課和 18 份整合專題**。兩門進度分開保存。

[![Python 學習地圖全景，從左側的語言基礎到右側的專題實作](preview/CodeTree-Panorama.png)](https://gary1033.github.io/codetree-park/python.html#map/panorama)

[看操作示範](preview/CodeTree-Classroom.mp4)　·　[看 C++ 全景](preview/CodeTree-Cpp-Panorama.png)　·　[看區內支線](preview/CodeTree-District.png)　·　[下載離線網站](https://gary1033.github.io/codetree-park/CodeTree-Park.zip)　·　[下載 Obsidian 筆記包](https://gary1033.github.io/codetree-park/CodeTree-Obsidian.zip)

## Python 分級課程

**[打開 18 區課表](https://gary1033.github.io/codetree-park/python.html#courses)　·　[從 P01A 開始](https://gary1033.github.io/codetree-park/python.html#learn/P01A)　·　[查 270 個名詞](https://gary1033.github.io/codetree-park/python.html#terms)　·　[每週 10 小時計畫](https://gary1033.github.io/codetree-park/python.html#path/all)　·　[下載分級練習包](https://gary1033.github.io/codetree-park/practice/CodeTree-python-coursebook.zip)**

先從一張 120 元的門票開始。售票員輸入 `004`，加收每張 5 元手續費後，要印 485 還是 500？在[第一堂課](https://gary1033.github.io/codetree-park/python.html#learn/P01A)逐行讀懂輸入、型別與乘法，再[親手改寫](https://gary1033.github.io/codetree-park/python.html#learn/P01A/task)。先猜另一筆輸出，跑完三組，再按「加測一組」確認自己的程式能不能處理前面的零。

每個方向都有三堂不同的課。以[網站後端](https://gary1033.github.io/codetree-park/python.html#courses/web)的 API 設計為例，入門先[用方法和路徑找處理函式](https://gary1033.github.io/codetree-park/python.html#learn/PE12A)，實作時[驗證新增書籍的請求](https://gary1033.github.io/codetree-park/python.html#learn/PE12B)，進階再[區分重送與內容衝突](https://gary1033.github.io/codetree-park/python.html#learn/PE12C)。到[借閱服務專題](https://gary1033.github.io/codetree-park/python.html#learn/PR06)要同時維護庫存、交易和借閱明細。想接到實際框架，可往下讀 [FastAPI 延伸案例](https://gary1033.github.io/codetree-park/python.html#elective/api/project)。

[![網站後端課表，HTTP 和 SQLite 各有獨立的入門、實作、進階課程](preview/CodeTree-Python-Courses.png)](https://gary1033.github.io/codetree-park/python.html#courses/web)

### 每一堂怎麼練

1. **先讀例子。** 看關鍵名詞、兩段原理、常見錯法和逐段程式解說。若還缺基礎，點「排到這一課的完整路線」查看跨區先修。
2. **猜一次輸出。** 例如[迴圈何時停止](https://gary1033.github.io/codetree-park/python.html#learn/P04A/predict)，寫下預測後對照三步推導，再[逐行回放變數](https://gary1033.github.io/codetree-park/python.html#learn/P04A/replay)。每堂的回放都收錄三次原始範例執行。修改過的程式要到編輯器實際執行。
3. **完成自測和改寫。** 先回答觀念題，接著在「改寫任務」修改 TODO 所在的程式碼。觀念題答對且改寫按「跑 3 組」全部符合，這堂就完成。範例與改寫草稿分開保存在本機。
4. **換一組情境驗證。** 先看加測輸入，按「加測一組」用目前程式跑，再看預期結果與推導。加測會保留自訂輸入，也不改變完成條件。通過列出的測資仍可能漏掉其他情況，建議自己設計反例。
5. **做一份能交給別人驗收的作品。** 進階課與區末專題附自主實驗。專題另列三項驗收標準，留一筆失敗紀錄，說明修改前後的差異。

網頁使用 Python 標準函式庫演示核心原理，例如[手算注意力](https://gary1033.github.io/codetree-park/python.html#learn/PE34C)、[驗證量化結果](https://gary1033.github.io/codetree-park/python.html#learn/PR14)、[追蹤佇列延遲](https://gary1033.github.io/codetree-park/python.html#learn/PR17)。涉及外部服務、額外套件、視窗或實機的操作，請依延伸案例的本機指引進行。原有 84 章仍可單獨閱讀，和分級課分開計算。

[看第一堂課畫面](preview/CodeTree-Python-Lesson.png)　·　[在地圖上看同一方向的三個程度](preview/CodeTree-District.png)

### 18 區課表與專題

全修共 270 個單元，預排 255 小時，每週 10 小時約 26 週。入門、實作、進階、專題各排 30、45、75、150 分鐘。這是練習時段的估計，額外除錯、延伸作品另計。可改成每週 3、5、6 或 10 小時，按「設為我的目標」後從地圖續讀，也可下載週計畫。

表中「分級課」為本區的入門、實作與進階總數，另有一份專題。最右欄只排完成該專題需要的課程，包含專題本身和跨區先修。不同專題會共用基礎，時間不能直接相加。

| 大區課表 | 從這些方向選課 | 分級課 | 區末專題 | 只排專題與必要先修 |
| --- | --- | ---: | --- | --- |
| [01 語言基礎](https://gary1033.github.io/codetree-park/python.html#courses/basics) | 變數與物件、條件與例外、迴圈與資料串流、函式與作用域、字典與資料整理、測試與反例 | 18 堂 | [製作可以對帳的售票日報](https://gary1033.github.io/codetree-park/python.html#learn/PR01) | [12 堂 · 9 小時15 分](https://gary1033.github.io/codetree-park/python.html#path/PR01) |
| [02 工具開發](https://gary1033.github.io/codetree-park/python.html#courses/tools) | 資料模型與分工、排序與策略、模組與專案結構、命令列介面 | 12 堂 | [完成可切換格式的耗時報表工具](https://gary1033.github.io/codetree-park/python.html#learn/PR02) | [17 堂 · 12 小時30 分](https://gary1033.github.io/codetree-park/python.html#path/PR02) |
| [03 演算法解題](https://gary1033.github.io/codetree-park/python.html#courses/algorithms) | 查找與前綴和、排名與堆、圖與最短路、動態規劃、加權尋路、區間排程 | 18 堂 | [找出預算內評分最高的景點](https://gary1033.github.io/codetree-park/python.html#learn/PR03) | [17 堂 · 12 小時](https://gary1033.github.io/codetree-park/python.html#path/PR03) |
| [04 進階語法](https://gary1033.github.io/codetree-park/python.html#courses/internals) | 迭代協定、裝飾器與快取、資源生命週期、物件與描述器、型別與介面、抽象語法樹 | 18 堂 | [製作帶快取的運算式分析器](https://gary1033.github.io/codetree-park/python.html#learn/PR04) | [19 堂 · 14 小時30 分](https://gary1033.github.io/codetree-park/python.html#path/PR04) |
| [05 測試與協作](https://gary1033.github.io/codetree-park/python.html#courses/testing) | 單元測試與隔離、性質測試、測試替身、並行交錯測試、整合與持續驗證 | 15 堂 | [替通知流程建立可以重播的驗收報告](https://gary1033.github.io/codetree-park/python.html#learn/PR05) | [24 堂 · 19 小時](https://gary1033.github.io/codetree-park/python.html#path/PR05) |
| [06 網站後端](https://gary1033.github.io/codetree-park/python.html#courses/web) | HTTP 請求與回應、SQLite 與交易、API 設計、關聯模型與查詢、即時通知 | 15 堂 | [建立有交易與重送保護的借閱服務](https://gary1033.github.io/codetree-park/python.html#learn/PR06) | [16 堂 · 12 小時](https://gary1033.github.io/codetree-park/python.html#path/PR06) |
| [07 日常自動化](https://gary1033.github.io/codetree-park/python.html#courses/automation) | 檔案批次與預覽、試算表資料檢查、網頁結構與取值、網頁互動測試、文件抽取與版面 | 15 堂 | [建立保留來源的報表匯入器](https://gary1033.github.io/codetree-park/python.html#learn/PR07) | [16 堂 · 12 小時15 分](https://gary1033.github.io/codetree-park/python.html#path/PR07) |
| [08 非同步與並行](https://gary1033.github.io/codetree-park/python.html#courses/parallel) | 工作池與取消、鎖與執行緒協調、協程與錯誤傳遞、流量限制與佇列、記憶體與切塊、多行程工作分配 | 18 堂 | [製作有並行上限和錯誤明細的批次處理器](https://gary1033.github.io/codetree-park/python.html#learn/PR08) | [13 堂 · 9 小時30 分](https://gary1033.github.io/codetree-park/python.html#path/PR08) |
| [09 資料分析](https://gary1033.github.io/codetree-park/python.html#courses/analysis) | 資料清理與異常值、統計量與分層比較、座標與地理距離、圖表與互動篩選 | 12 堂 | [製作有資料品質指標的園區人流摘要](https://gary1033.github.io/codetree-park/python.html#learn/PR09) | [13 堂 · 9 小時45 分](https://gary1033.github.io/codetree-park/python.html#path/PR09) |
| [10 雲端維運](https://gary1033.github.io/codetree-park/python.html#courses/cloud) | 容器建置與分層、就緒檢查與更新、請求追蹤與延遲、快取與一致性、資料最小化 | 15 堂 | [產出版本上線前的檢查摘要](https://gary1033.github.io/codetree-park/python.html#learn/PR10) | [17 堂 · 11 小時30 分](https://gary1033.github.io/codetree-park/python.html#path/PR10) |
| [11 資料工程](https://gary1033.github.io/codetree-park/python.html#courses/engineering) | SQL 彙整與視窗、欄式查詢與執行計畫、分區處理與合併、事件重送與晚到、工作依賴與重試 | 15 堂 | [建立可重播且不重複入帳的分店流水線](https://gary1033.github.io/codetree-park/python.html#learn/PR11) | [22 堂 · 14 小時45 分](https://gary1033.github.io/codetree-park/python.html#path/PR11) |
| [12 科學計算](https://gary1033.github.io/codetree-park/python.html#courses/science) | 向量與線性迴歸、數值微分與誤差、數值最佳化、配對比較與重抽樣、時間序列驗證、筆記本與實驗重現 | 18 堂 | [替逐日預測製作可重現的比較報告](https://gary1033.github.io/codetree-park/python.html#learn/PR12) | [19 堂 · 13 小時15 分](https://gary1033.github.io/codetree-park/python.html#path/PR12) |
| [13 機器學習](https://gary1033.github.io/codetree-park/python.html#courses/ml) | 模型與驗證切分、分類評估與決策、分組驗證與調參、回報與強化學習 | 12 堂 | [訓練與驗收一個工單分類器](https://gary1033.github.io/codetree-park/python.html#learn/PR13) | [22 堂 · 17 小時](https://gary1033.github.io/codetree-park/python.html#path/PR13) |
| [14 深度學習](https://gary1033.github.io/codetree-park/python.html#courses/deep) | 神經元與反向傳播、影像運算與連通區、詞元與注意力、推論比對與量化 | 12 堂 | [驗收一個小型影像辨識網路的量化版本](https://gary1033.github.io/codetree-park/python.html#learn/PR14) | [19 堂 · 13 小時30 分](https://gary1033.github.io/codetree-park/python.html#path/PR14) |
| [15 生成式 AI](https://gary1033.github.io/codetree-park/python.html#courses/genai) | 向量搜尋與排序融合、檢索與受限生成、答案與證據評測、版本比較與發布 | 12 堂 | [打造會附來源也會拒答的園區問答](https://gary1033.github.io/codetree-park/python.html#learn/PR15) | [21 堂 · 15 小時](https://gary1033.github.io/codetree-park/python.html#path/PR15) |
| [16 遊戲與影音](https://gary1033.github.io/codetree-park/python.html#courses/media) | 介面與事件迴圈、遊戲計時與碰撞、取樣與頻譜分析、座標變換與網格 | 12 堂 | [重播一座可暫停的旋轉觀景台](https://gary1033.github.io/codetree-park/python.html#learn/PR16) | [12 堂 · 8 小時30 分](https://gary1033.github.io/codetree-park/python.html#path/PR16) |
| [17 模擬與機器人](https://gary1033.github.io/codetree-park/python.html#courses/devices) | 離散事件與排隊、感測串流與時間對齊、主題與服務品質 | 9 堂 | [重播虛擬測站的訊息延遲與過期判定](https://gary1033.github.io/codetree-park/python.html#learn/PR17) | [17 堂 · 13 小時15 分](https://gary1033.github.io/codetree-park/python.html#path/PR17) |
| [18 專題實作](https://gary1033.github.io/codetree-park/python.html#courses/project) | 套件資源與封裝、結果重現與效能 | 6 堂 | [交付可重播的分析工具與驗收報告](https://gary1033.github.io/codetree-park/python.html#learn/PR18) | [21 堂 · 15 小時](https://gary1033.github.io/codetree-park/python.html#path/PR18) |

### 把新課帶到本機

下載並解壓縮[分級練習包](https://gary1033.github.io/codetree-park/practice/CodeTree-python-coursebook.zip)，在放有 `check.py` 的目錄開啟 PowerShell。每堂有講義 `lesson.md`、範例 `example.py`、待改寫的 `task.py` 和參考解法 `answer.py`。建議使用 CPython 3.13。

```powershell
python check.py --list
python check.py P01A --example
python check.py P01A
python check.py P01A --extra
python check.py P01A --answer
```

先修改 `01-basics/P01A/task.py`，再跑第三、四行。未修改時出現不同結果是預期行為。整包只用 Python 標準函式庫，可在本機獨立執行。

## Python 延伸案例與原有主線

### 第 1 章，座位表的淺複製與深層複製

**[讀第 1 章](https://gary1033.github.io/codetree-park/python.html#week/1)　·　[逐步看變數](https://gary1033.github.io/codetree-park/python.html#week/1/replay)　·　[修好座位表備份](https://gary1033.github.io/codetree-park/python.html#week/1/fix)　·　[比較四種複製方法](https://gary1033.github.io/codetree-park/python.html#week/1/project)**

假設你想保留原始座位表，先做 `b = a.copy()`，再把 9 加到備份的第一列。回去看原表時，為什麼也多了 9？

1. **讀懂關係。** 在「逐段讀碼」選「淺複製」，看 a 和 b 指向不同外層，卻都能找到第一列 X。按「執行 append(9)」，再換成「逐列複製」比較。[看變化圖與解說](preview/CodeTree-Reading.png)。
2. **自己推算。** 在「逐步看變數怎麼變」選「淺複製」，點第 11 行的行號。此時還沒執行 `append`。按「下一步」，看看 a 和 b 的舊值與新值。也可以按「下一次輸出」或拖動進度條。
3. **親手修錯。** 在「除錯練習」先按「跑 3 組」。輸入 0 時，即使程式有錯也可能通過。改試 7，觀察哪幾格被一起寫入。修好後用另一個非零值驗收，遇到困難再看提示與解法。
4. **用作品檢查理解。** 比較直接指派、淺複製、深複製、逐列複製。原表如果本來就有兩格指向同一列，深複製能保護原表，但備份內的兩格仍可能共用一列。用「作品逐段拆解」追到共用關係從哪裡來。

[![第 1 堂在第 12 行執行前，兩個串列的第一列都變成含 1 和 9](preview/CodeTree-Replay.png)](https://gary1033.github.io/codetree-park/python.html#week/1/replay)

Python 的 24 堂主線和 60 堂選修都有目標、觀念、常見誤解、逐段讀碼、三組輸出推理、除錯練習與作品導讀。程式推演和逐步回放使用原始範例，修改自己的程式後請在編輯器執行。回放記錄 CPython 3.13 的一次實際執行，標出省略的長迴圈步驟。並行工作的先後次序可能改變。範例、除錯題和可線上實作的作品分開保存草稿。

每一堂的範例與除錯題都可在網頁執行。另有 32 堂作品能直接在瀏覽器改寫，例如[加權活動排程](https://gary1033.github.io/codetree-park/python.html#elective/dp/project)。其餘 52 堂的作品需要套件、檔案、視窗或其他本機功能，附完整原始碼、安裝指令和驗收方式，例如 [PyTorch 梯度核對](https://gary1033.github.io/codetree-park/python.html#elective/torch/project)和[固定時間步的接星星遊戲](https://gary1033.github.io/codetree-park/python.html#elective/game/project)。部署和硬體主題會說明哪些部分使用本機模擬。

### 在自己的電腦練習 Python

[下載 Python 作品與除錯包](https://gary1033.github.io/codetree-park/practice/CodeTree-python-projects.zip)。解壓後先看 `README.md`，在同層用 PowerShell 執行下列命令。

```powershell
python P01.py
python check.py P01
python check.py P01 --answer
```

第二行會測試 `exercises/P01.py`，起始檔刻意保留錯誤。修改並存檔後再跑一次。第三行只查 `answers/P01.py`，不會改動你的檔案。84 題共有 252 組除錯測資。84 堂作品共用 82 支程式，其中 P19、P20 共用資料清理與統計，P21、P22 共用模型訓練與評估。建議用 Python 3.13，安裝附加套件時可依作品建立各自的虛擬環境。

## 在瀏覽器直接寫程式

**[開啟 Python 編輯器](https://gary1033.github.io/codetree-park/python.html#week/1/run)　·　[開啟 C++ 編輯器](https://gary1033.github.io/codetree-park/cpp.html#week/1/run)　·　[看編譯錯誤與行號定位](preview/CodeTree-Errors.png)**

[![修改 Python 的複製方式並逐組比對輸出](preview/CodeTree-Runner.png)](https://gary1033.github.io/codetree-park/python.html#week/1/run)

1. 在任一章點「編輯執行」。每章有一份讀取標準輸入的完整程式，可以改寫、放大、還原、複製或下載。試試 C++ 第一章，把輸入換成 `7`，會依序印出 `true`、`10`、`17`。
2. 在「標準輸入」一次填好測資，可用空白或換行分隔。Python 用 `input()`，C++ 可用 `cin` 和 `getline`。按「執行程式」或 `Ctrl + Enter`（Mac 用 `⌘ + Enter`）。程式讀完輸入就會收到 EOF。
3. 查看標準輸出、錯誤訊息和結束碼。語法錯誤可按行號回到程式。耗時包含該次載入與編譯，適合觀察流程。若程式卡住可按「停止執行」。
4. 按「跑 3 組」讓目前的程式逐一處理本章範例。可切換檢查不同的輸出，原本輸入欄的文字會保留。比對結果不影響推演或自測進度。從講義與新版 Obsidian 學習單也能直接開啟各章編輯區。

**執行範圍**　使用支援 WebAssembly 的近期瀏覽器。首次執行約下載 4.6 MB 的 Python 環境或 43.8 MB 的 C++ 工具鏈，之後會嘗試使用本機快取。支援單檔 CPython 3.13（含 SQLite）與 Clang 23 C++20（32 位元 WASI）。無法連網、讀取本機磁碟或安裝外部套件。每次執行上限 8 秒，C++ 編譯另有 60 秒上限，程式可用記憶體上限 256 MiB，輸出上限約 64 KiB。多執行緒請用線上課堂或 localhost，部分瀏覽器需按「切換相容模式」再執行。

**草稿與離線使用**　程式和測資只存在本機瀏覽器，按課程與章節分開保存。進度匯出、分享連結和講義都不包含私人的程式。請用「下載目前的程式」另存作品。離線 ZIP 內含閱讀內容、推演與編輯器。第一次實際執行程式須連網，瀏覽器若保留引擎快取，之後可在同一個環境離線重跑一般範例。詳見[引擎來源、授權與重建方式](THIRD_PARTY.md)。

## 第一次走地圖

想做網站，可以從 [06 網站後端](https://gary1033.github.io/codetree-park/python.html#map/region-web) 選 [請求與資料庫](https://gary1033.github.io/codetree-park/python.html#map/region-web-1)，進入 [HTTP 與 API 客戶端](https://gary1033.github.io/codetree-park/python.html#elective/client)。將輸入切到 `broken`，想想為何伺服器回傳 200，客戶端還是讀不到書名。想接觸硬體，試試 [17 嵌入式控制](https://gary1033.github.io/codetree-park/cpp.html#map/region-devices) 裡的[感測與序列埠](https://gary1033.github.io/codetree-park/cpp.html#map/region-devices-1)。

[![放大後可以看每座島的課程數與時數，按底部五個分段定位](preview/CodeTree-Regions.png)](https://gary1033.github.io/codetree-park/python.html#map)

| 大區編號 | Python 森林島 | C++ 機械島 |
|---|---|---|
| 01–03 | [語言基礎](https://gary1033.github.io/codetree-park/python.html#map/region-basics) · [工具開發](https://gary1033.github.io/codetree-park/python.html#map/region-tools) · [演算法解題](https://gary1033.github.io/codetree-park/python.html#map/region-algorithms) | [語言基礎](https://gary1033.github.io/codetree-park/cpp.html#map/region-basics) · [建置與工程](https://gary1033.github.io/codetree-park/cpp.html#map/region-tools) · [STL 解題](https://gary1033.github.io/codetree-park/cpp.html#map/region-algorithms) |
| 04–07 | [進階語法](https://gary1033.github.io/codetree-park/python.html#map/region-internals) · [測試與協作](https://gary1033.github.io/codetree-park/python.html#map/region-testing) · [網站後端](https://gary1033.github.io/codetree-park/python.html#map/region-web) · [日常自動化](https://gary1033.github.io/codetree-park/python.html#map/region-automation) | [現代 C++](https://gary1033.github.io/codetree-park/cpp.html#map/region-modern) · [物件與資源](https://gary1033.github.io/codetree-park/cpp.html#map/region-objects) · [測試與交付](https://gary1033.github.io/codetree-park/cpp.html#map/region-quality) · [演算法競賽](https://gary1033.github.io/codetree-park/cpp.html#map/region-contest) |
| 08–11 | [非同步與並行](https://gary1033.github.io/codetree-park/python.html#map/region-parallel) · [資料分析](https://gary1033.github.io/codetree-park/python.html#map/region-analysis) · [雲端維運](https://gary1033.github.io/codetree-park/python.html#map/region-cloud) · [資料工程](https://gary1033.github.io/codetree-park/python.html#map/region-engineering) | [多執行緒](https://gary1033.github.io/codetree-park/cpp.html#map/region-threads) · [作業系統](https://gary1033.github.io/codetree-park/cpp.html#map/region-systems) · [並行與同步](https://gary1033.github.io/codetree-park/cpp.html#map/region-parallel) · [網路與儲存](https://gary1033.github.io/codetree-park/cpp.html#map/region-network) |
| 12–15 | [科學計算](https://gary1033.github.io/codetree-park/python.html#map/region-science) · [機器學習](https://gary1033.github.io/codetree-park/python.html#map/region-ml) · [深度學習](https://gary1033.github.io/codetree-park/python.html#map/region-deep) · [生成式 AI](https://gary1033.github.io/codetree-park/python.html#map/region-genai) | [數值與效能](https://gary1033.github.io/codetree-park/cpp.html#map/region-performance) · [編譯器工具](https://gary1033.github.io/codetree-park/cpp.html#map/region-compiler) · [高效能運算](https://gary1033.github.io/codetree-park/cpp.html#map/region-compute) · [圖學與遊戲](https://gary1033.github.io/codetree-park/cpp.html#map/region-graphics) |
| 16–18 | [遊戲與影音](https://gary1033.github.io/codetree-park/python.html#map/region-media) · [模擬與機器人](https://gary1033.github.io/codetree-park/python.html#map/region-devices) · [專題實作](https://gary1033.github.io/codetree-park/python.html#map/region-project) | [跨平台開發](https://gary1033.github.io/codetree-park/cpp.html#map/region-apps) · [嵌入式控制](https://gary1033.github.io/codetree-park/cpp.html#map/region-devices) · [專題實作](https://gary1033.github.io/codetree-park/cpp.html#map/region-project) |

- **移動地圖**　左右拖曳或點下方五個分段。鍵盤可用方向鍵選島，Home 和 End 到兩端，Enter 進區。「全景」一次看所有區，「放大」返回分段。金色招牌標出目前位置，準星可以回到該區。
- **選擇起點**　按「18 區總覽」查看主線與選修章數、時數和進度。切到[顯示起步先備](preview/CodeTree-Starting-Points.png)，可看各區首個未熟悉章節的直接需求。已知名稱也可按「找課程」或斜線鍵搜尋。
- **查看區內支線**　每個大區有 2 至 6 章。多條支線的區域可在頂端只選其中一條，例如「網站後端」能分開看「請求與資料庫」和「網站與即時服務」。最後一站會推薦後續支線或兩個大區。
- **規劃先備**　橋梁標示探索方向，可以自由跳區。選站後按「追溯先備」看完整關係，或在「路線目標與先備」按「連同先備一起走」。地圖上的時數只算區內章節，補強路線會另計未熟悉的先備。
- **進入課堂**　點地標看問題和先備，再按「進入課堂」。按「下一課」沿著目前路線前進，回到大地圖可按「繼續學習」。舊書籤、章節編號和已完成的進度仍可使用。
- **看完整路網**　「選路線」裡可打開 [Python 全圖](https://gary1033.github.io/codetree-park/python.html#map/network/P01) 或 [C++ 全圖](https://gary1033.github.io/codetree-park/cpp.html#map/network/C01)。[全景預覽](preview/CodeTree-Survey.png) 和 [橫向地圖影片](preview/CodeTree-Trails.mp4) 展示這個模式。

## 在一堂課裡學什麼？

[![Python 第一課，觀察淺複製後兩個名稱是否共用同一列](preview/CodeTree-Classroom.png)](https://gary1033.github.io/codetree-park/python.html#week/1)

1. 在 [Python 物件與複製](https://gary1033.github.io/codetree-park/python.html#week/1) 選「淺複製」。先讀兩個身分比較的結果，再預測修改一列後原始清單會變成什麼。點步驟可定位程式行。
2. 送出預測後看理由，換成「逐列複製」再試。看解答不增加答對數。每章可切換三組輸入，兩門共 **504 組**。「程式推演」以事先執行的結果引導答題。「編輯執行」會實際執行你修改的程式，也能把目前的 `.py` 或 `.cpp` 下載回電腦。
3. 試「換題想想」和「一分鐘自測」。再看「教材實例」的第二個情境和驗證方式。每個案例都有參考來源，搭配影片附觀看提示。可試讀 [C++ 條件變數](https://gary1033.github.io/codetree-park/cpp.html#week/17)。
4. 到「動手實作」完成作品和測試，再勾選任務。程式下方可以下載本課 Markdown 講義，內含所選範例、三組輸出、案例、自測解析、實作清單和課程連結，可放進 Obsidian。

[![C++ 第 17 章，以提早送達的通知說明等待條件，附驗證方法及教學影片](preview/CodeTree-Case.png)](https://gary1033.github.io/codetree-park/cpp.html#week/17)

地圖、文字、程式推演、案例、自測、講義和練習包可離線使用。影片由原作者提供，點「開啟播放器」才連到 YouTube。網路、地區、影片授權或本機檔案的瀏覽器限制可能影響播放，遇到限制可用「原影片」。章節內容可獨立閱讀。

## 從一個目標開始

每門可從 4 條主線、8 條跨域挑戰、15 條作品路線和 12 條領域路線中選擇。每個領域從一項常用的主線能力出發，再接上五個選修。39 條建議走法會重用站點，已經做完的任務會跟著你。

| 想試做的作品 | 看路線 | 看先備 |
|---|---|---|
| Python · 用事件紀錄重播並行錯誤 | [並行錯誤重播器](https://gary1033.github.io/codetree-park/python.html#map/extra-race) | [並行測試](https://gary1033.github.io/codetree-park/python.html#map/pre-PE09/PE09) |
| Python · 用公開論文做可查證的問答 | [論文證據搜尋器](https://gary1033.github.io/codetree-park/python.html#map/extra-paper) | [向量搜尋與檢索問答](https://gary1033.github.io/codetree-park/python.html#map/pre-PE37/PE37) |
| Python · 分析吉他單音的頻率偏差 | [吉他音高練習室](https://gary1033.github.io/codetree-park/python.html#map/extra-music) | [音訊分析](https://gary1033.github.io/codetree-park/python.html#map/pre-PE44/PE44) |
| C++ · 讓原生模組與 Godot 共享物理狀態 | [遊戲引擎實驗室](https://gary1033.github.io/codetree-park/cpp.html#map/extra-render) | [Godot 原生擴充](https://gary1033.github.io/codetree-park/cpp.html#map/pre-CE45/CE45) |
| C++ · 測試工作佇列的停止條件 | [併行佇列檢驗器](https://gary1033.github.io/codetree-park/cpp.html#map/extra-race) | [並行測試](https://gary1033.github.io/codetree-park/cpp.html#map/pre-CE30/CE30) |
| C++ · 製作小型語言的分析工具 | [自製語言與檢查工具](https://gary1033.github.io/codetree-park/cpp.html#map/extra-compiler) | [中介表示](https://gary1033.github.io/codetree-park/cpp.html#map/pre-CE58/CE58) |

1. **看方向**　拖曳地圖或下方的小地圖。點左上角「全景」看目前路線，按「找站點」搜尋名稱或編號。← → 沿路換站，↑ ↓ 切換平行道路，Enter 開啟課堂。滾輪、雙指或 ＋ − 縮放，0 定位目前站點。
2. **找先備**　道路代表建議走法。「追溯先備」會把基礎放在左邊，目標放在右邊。圖上會省略已能透過其他站連到的捷徑，站點說明保留所有直接先備。第 23 站需要一份分支作品，四條分支擇一即可。
3. **補足缺口**　按「選路線」後查看「路線目標與先備」。選「連同先備一起走」可把缺少的能力按順序排入，重複的站只會出現一次。「我已熟悉本站」會略過補課，任務完成率維持原值。估時以完整的未熟悉站點為單位。
4. **接下一條路**　按「學完這站能往哪裡走？」可從目前位置加入其他路線，或查看哪些站需要這項能力。手機和展開模式可以按「本站」，也可以再點一次目前的地標。網址可直接分享，進度只留在自己的瀏覽器。

[先備地圖範例](preview/CodeTree-Prerequisites.png)　·　[C++ 遊戲引擎路線預覽](preview/CodeTree-Engine.png)

## 先做一題，再決定要不要深入

[Python 選修自測](https://gary1033.github.io/codetree-park/python.html#review)　·　[C++ 選修自測](https://gary1033.github.io/codetree-park/cpp.html#review)　·　[Python 並行測試題](https://gary1033.github.io/codetree-park/python.html#review/schedule)　·　[C++ 遊戲時間步長題](https://gary1033.github.io/codetree-park/cpp.html#review/physics)

每門主線 24 題，可在章內作答、到「學習進度」查看待複習的章節。選修另有 60 道繁中自測題，每個領域五題。先預測結果或找出問題，再選 A、B、C 看解析。按「對應學習單」可直接開始做作品。也能在選修學習單展開「一分鐘自測」。答錯的題目會出現在自測區的複習清單，或在分支樹把狀態調成「自測待複習」。重新答對後會從清單移出。每題保存最近一次作答，沒有時間限制，與主線測驗、任務和印章分開計算。

各章下載的 Markdown 講義都有自測與可展開的答案，選修題亦收錄在 Obsidian 學習單。網頁自測紀錄只存於該課程的瀏覽器進度，可在「學習進度」匯出 JSON 備份或 Markdown 摘要。匯入時只補上本機尚未回答的題目。

## 想做什麼作品？

| 語言 | 探索地圖 | 按興趣選題 | 我的路線 | 12 題選修練習包 |
|---|---|---|---|---|
| Python | [動態群島](https://gary1033.github.io/codetree-park/python.html#atlas) · [分支樹](https://gary1033.github.io/codetree-park/python.html#branches) | [15 條作品路線](https://gary1033.github.io/codetree-park/python.html#routes) | [週計畫](https://gary1033.github.io/codetree-park/python.html#journey) | [題目、檢查與參考解](https://gary1033.github.io/codetree-park/practice/CodeTree-python-electives.zip) |
| C++ | [動態群島](https://gary1033.github.io/codetree-park/cpp.html#atlas) · [分支樹](https://gary1033.github.io/codetree-park/cpp.html#branches) | [15 條作品路線](https://gary1033.github.io/codetree-park/cpp.html#routes) | [週計畫](https://gary1033.github.io/codetree-park/cpp.html#journey) | [題目、檢查與參考解](https://gary1033.github.io/codetree-park/practice/CodeTree-cpp-electives.zip) |

1. 選「探索分支」後，點島嶼或招牌看五個方向。可用方向鍵選島。手機點島後會定位課程區，點「回到小島」可回到選擇處。每個領域完成五項選修會在招牌上顯示星號。
2. 在「分支樹」輸入主題、工具名、選修編號（PE01、CE01）或先備主線編號（P01、C01）。可依 5、10、15 小時、先備完成狀態和有無起步題篩選。另提供 [CS2023 的 17 個知識領域](https://csed.acm.org/knowledge-areas/) 入口，選修對應和提問由 CodeTree 編排，只提供學科切入點。
3. 從「作品路線」挑一個成果，或按 ＋ 自組。加入時跳過重複方向。移出仍保留勾選。「我的路線」可以調整順序，按每週可用的 3、5、6、10 小時分配未完成任務。已經做了一部分的任務須勾完整步才會扣除時數。時間不含先備補課、環境建置和延伸閱讀。
4. 選修學習單有一題繁中自測、一份優先讀物、一份影片、三步實作、可驗收的預期與常見誤區。可單獨下載 Markdown。起步題使用標準函式庫，每題有五項本機檢查。先讓作答版達到 5/5，再讀 answers 的解法，最後回到學習單做完整作品。

### 每週十小時的選修範例

| 作品 | 選修時數 | 每週 5 小時 | 每週 10 小時 |
|---|---:|---:|---:|
| [Python · 研究並行程式的正確性](https://gary1033.github.io/codetree-park/python.html#routes/4) | 40 | 8 週 | 4 週 |
| [Python · 做有引用的筆記問答](https://gary1033.github.io/codetree-park/python.html#routes/9) | 45 | 9 週 | 約 5 週 |
| [Python · 音樂分析工具](https://gary1033.github.io/codetree-park/python.html#routes/11) | 35 | 7 週 | 約 4 週 |
| [C++ · 驗證多執行緒工具](https://gary1033.github.io/codetree-park/cpp.html#routes/5) | 50 | 10 週 | 5 週 |
| [C++ · Godot 原生擴充](https://gary1033.github.io/codetree-park/cpp.html#routes/11) | 50 | 10 週 | 5 週 |

若兩門並學，把每週總額 10 小時拆成各 5 小時。每個週計畫預設把該門的時間用於所選方向。想同時走主線和選修，可以交替安排，避免把同一小時重複算進兩張計畫。硬體、GPU、手機或雲端的模擬與實機結果需分開記錄。

## 主線單元與教材

| 課程 | 進入點 | 教材庫 | 練習 |
|---|---|---|---|
| Python | [六題起點測驗](https://gary1033.github.io/codetree-park/python.html#quiz) · [P01 物件、別名與複製](https://gary1033.github.io/codetree-park/python.html#week/1) | [189 份教材](https://gary1033.github.io/codetree-park/python.html#library) | [下載 ZIP](https://gary1033.github.io/codetree-park/practice/CodeTree-python.zip) · [環境與題目](practice/python/README.md) |
| C++ | [六題起點測驗](https://gary1033.github.io/codetree-park/cpp.html#quiz) · [C01 值、參考與複製](https://gary1033.github.io/codetree-park/cpp.html#week/1) | [180 份教材](https://gary1033.github.io/codetree-park/cpp.html#library) | [下載 ZIP](https://gary1033.github.io/codetree-park/practice/CodeTree-cpp.zip) · [環境與題目](practice/cpp/README.md) |

教材按需求編入各門課，共用 27 份，去重後有 342 份。包括 93 個影音入口、165 份文件、68 份教學材料、6 本書、5 個互動網站和 5 個習題入口。閱讀免費標示指教材入口，不含硬體、書籍、雲端或額外服務。部分 LeetCode 題目可能要求瀏覽器驗證，Qt 官方文件若無法載入，該方向另附 Qt 的 GitHub 範例與文件原稿。每章另有站內搭配影片，共使用 158 支不同影片，有些與資源庫重複。章節的「案例與影音」提供觀看提示和書面教材的應用實例。教材庫可搜尋單元編號、分支名稱或關鍵字，也能依媒體類型、語言、費用及收藏篩選。

## 經典地圖操作

從大地圖下方選「經典地圖」或「主線清單」，也可以從章節路線的問號開啟。也可從首頁「快速選課」直接前往景點。[主線操作影片](preview/CodeTree-Park.mp4) 和 [探索地圖影片](preview/CodeTree-Atlas.mp4) 示範原有的分區和群島模式。

每座主線島有六個景點，主幹與專題之間有四條分支，地圖上的軌道供導覽，學習順序可以自選。

| 想做的事 | 操作 |
|---|---|
| 找一堂課 | 點景點或招牌，從課程清單選一個單元。在手機或展開模式，點底部「查看課程」也能打開清單。 |
| 找下一課 | 點準星「定位進度」。網站會依目前的優先順序找到第一個未完成單元。黃色招牌與芽苗機器人標示目前選擇。 |
| 放大與移動 | 使用加減按鈕、滑鼠滾輪或雙指縮放。放大後拖曳，點加減之間的全圖按鈕還原。 |
| 查閱地圖指南 | 右下角問號提供操作說明，旁邊可以暫停或播放動畫。若裝置已要求減少動態效果，預設靜止。 |
| 用鍵盤 | Tab 移到地圖或景點，方向鍵切換選擇，Enter 開啟。＋、− 縮放，放大時方向鍵移動畫面，0 回全圖。Esc 關閉對話框或離開展開模式。 |
| 收集印章 | 勾完一個單元的四項任務會計入完成數。完成同一景點的所有單元，在「學習進度」就會出現彩色印章。取消勾選會立即重新計算。 |

點「清單」可以直接查閱所有單元。原有的 `#tree/分支編號`、`#week/單元編號` 等網址和 Obsidian 筆記連結仍可使用。動畫不影響學習紀錄。

## 原有 24 章主線每週 10 小時怎麼用

- **分開專攻**　把正在學的那門課調到每週 10 小時，每週做兩個單元，約 12 週修完一門，再開始另一門。
- **同時學習**　保留每門課預設的每週 5 小時，每週各做一個單元，約 24 週完成兩門。
- **優先完成作品**　選一門課，先修主幹、任一分支及專題，共 12 個單元、約 60 小時。後續可以回頭補其餘分支。

| 單元順序 | Python | C++ |
|---|---|---|
| 01–06 | 物件、函式、生成器、例外與測試 | 值、參考、生命週期、資源管理與測試 |
| 07–10 | [工具開發](https://gary1033.github.io/codetree-park/python.html#map/region-tools) | [建置與工程](https://gary1033.github.io/codetree-park/cpp.html#map/region-tools) |
| 11–14 | [解題與面試](https://gary1033.github.io/codetree-park/python.html#map/region-algorithms) | [STL 與演算法](https://gary1033.github.io/codetree-park/cpp.html#map/region-algorithms) |
| 15–18 | [非同步與並行](https://gary1033.github.io/codetree-park/python.html#map/region-parallel) | [多執行緒](https://gary1033.github.io/codetree-park/cpp.html#map/region-threads) |
| 19–22 | [資料分析](https://gary1033.github.io/codetree-park/python.html#map/region-analysis)、[機器學習](https://gary1033.github.io/codetree-park/python.html#map/region-ml) | [數值與效能](https://gary1033.github.io/codetree-park/cpp.html#map/region-performance) |
| 23–24 | [可重現的分析專案](https://gary1033.github.io/codetree-park/python.html#week/24) | [可驗證的系統工具](https://gary1033.github.io/codetree-park/cpp.html#week/24) |

每門課主線共 120 小時，混合區內的選修不列入這 120 小時。右上角可分別選擇每週 3、5、6、10 小時及優先分支。調整順序後，清單和前後單元會一起更新，單元編號不變。

## 第一個小時

1. 用 10 分鐘做起點測驗，寫下自己為什麼選這個答案。
2. 用 15 分鐘看第一課講解，切換三組輸入，核對預測和案例。畫出程式中的名稱和值，預測修改一筆紀錄後，之前保留的快照會不會跟著改變。
3. 用 25 分鐘解壓該門課的練習包，依包內說明執行示範及 `--check`。初次檢查預期會失敗。修改練習副本的 `snapshot` 函式，讓五組案例全部通過。
4. 用 10 分鐘在該課的 Obsidian 單元筆記寫下預測、實際結果、修正原因與下一個想測的案例。

## 儲存和備份

- 要移到其他裝置，可解壓縮 [CodeTree-Park.zip](https://gary1033.github.io/codetree-park/CodeTree-Park.zip)，把三份 HTML 留在同一個資料夾，再用瀏覽器開啟 index.html。壓縮檔只含網站與內嵌練習，學習進度請另外匯出。Obsidian 按鈕需要同名的本機筆記庫和筆記路徑。
- 網頁的任務、程式推演、自測、收藏、偏好都按課程存在本機瀏覽器中。更換瀏覽器、移動頁面或清除資料前，請在各門課的「學習進度」分別匯出 JSON。私密瀏覽或瀏覽器儲存限制可能影響保存。
- 匯入同一門課的備份會合併主線與選修的勾選、答對的輸入組合、自評熟悉標記、已排入方向、收藏及未填的答案，保留現有答案和設定。Python 分級課會逐堂合併觀念題與改寫結果。舊版 v2 備份即使沒有分級課欄位也能匯入。程式草稿不含在進度 JSON 內，請用編輯器的下載功能另存。跨課程的備份會被拒絕。網頁也可匯出 Markdown，留作進度快照。

### 使用 Obsidian 筆記包

1. 下載 [CodeTree-Obsidian.zip](https://gary1033.github.io/codetree-park/CodeTree-Obsidian.zip)，解壓縮到新位置，在 Obsidian 中將 `CodeTree` 資料夾開成筆記庫。
2. 打開 `Python 與 C++ 精進之路/01 橫向學習地圖`。每門的 `08 橫向地圖` 內有大區總覽 Canvas、大區索引、路線指南、全站 Canvas 和先備索引。從總覽可點進各區的支線、起步先備和課堂。Python 分級課可從 `Python/09 分級課程/00 Python 分級課程索引` 開始。整包共 513 份 Markdown 筆記與 8 張 Canvas，含空白學習紀錄、學習單、練習包連結和自測解析。
3. 在網頁點「Obsidian」，確認目前選擇後按「在 Obsidian 開啟這份筆記」。已經有這套筆記時，展開「連到自己的筆記庫」，填入筆記庫名稱和課程資料夾相對位置。若使用完整筆記包，請保留資料夾結構以維持筆記內連結。
4. 網頁與 Obsidian 各自保存進度。第一次從本機版切到線上版時，可以從本機的「學習進度」分別匯出兩門課的 JSON，再到線上版各自匯入。網站不提供雲端帳號或自動同步。

## 維護與驗證

[Python 課程](src/python.psv)、[C++ 課程](src/cpp.psv)、[路線和測驗](src/pathways.py)與[教材目錄](src/resources.psv)供網站和筆記產生程式使用。[地圖繪圖程式](src/park-art.js)以 Canvas 畫出景點，並把固定地形暫存在記憶體中。[動畫時鐘](src/park.js)控制播放和暫停，[地圖互動](src/park-map.js)負責鏡頭和分支導覽。下列指令使用 Python 標準函式庫重建三份網頁、離線網站壓縮檔和六個練習包。

```powershell
python -X utf8 -B build.py
```

選修資料來自 [Python 方向](src/atlas-python.psv)、[C++ 方向](src/atlas-cpp.psv)、[作品路線](src/routes.psv)、[學科索引](src/fields.psv) 和 [延伸教材](src/explore.psv)。[起步題](src/labcontent.py) 會生成兩份選修 ZIP，嵌入各自的 HTML。[Python 自測題](src/selftest-python.psv) 與 [C++ 自測題](src/selftest-cpp.psv) 各有一題對應到每個選修，選項和答案保持固定順序。英文代號用來儲存選修進度，修改顯示名稱時請保留代號。

本機建置只寫入專案根目錄的網頁、網站壓縮檔和 `practice/` 練習包。以瀏覽器開啟 `index.html` 即可。首次產生本機筆記時可使用 `python -X utf8 -B build.py --notes`，預設輸出到 `.local/CodeTree`，遇到同名筆記就會停止。個人設定 `.codetree.local.json` 與本機產物由 Git 忽略。

已安裝兩門地圖時，執行 `python -X utf8 -B build.py --add-courses` 即可加入 Python 分級課程索引、18 份區域課表和 270 份課堂筆記。此模式只建立缺少的檔案，原有筆記與進度都會保留。若要閱讀新版本講義，可把最新的 Obsidian 筆記包解壓到另一個位置。

已安裝逐站地圖時，可用 `python -X utf8 -B build.py --add-regions` 新增每門的總覽 Canvas 和大區索引。若原有的「01 橫向學習地圖」仍是原始版本，會在檔案末尾附上入口。已編輯的入口會保持原樣。

尚未安裝逐站地圖時，可執行 `python -X utf8 -B build.py --add-maps` 補入橫向地圖入口與兩門的指南、先備索引和 Canvas。這個模式只會新增檔案，遇到內容不同的同名筆記會保留原檔並停止。

[Python 站點](src/stations-python.psv) 與 [C++ 站點](src/stations-cpp.psv) 記錄各站短名、增補先備與能力說明，[跨域路線](src/expeditions.psv) 收錄驗收條件。[資料檢查](src/trails.py) 會拒絕循環依賴和不存在的站點。[先備計算與道路](src/trail-graph.js)、[地形](src/trail-art.js)、[鏡頭](src/trail-camera.js)、[站點資訊](src/trail-ui.js) 與 [Obsidian 地圖](src/trail_notes.py) 共用同一份站點資料。

### 維護站內課堂

[區域地圖](src/regions.js) 從 [Python 分區表](src/regions-python.psv) 和 [C++ 分區表](src/regions-cpp.psv) 讀取每門的 18 大區與 36 條支線。[建置檢查](src/regions.py) 會驗證 84 個章節各自只歸屬一區、支線順序與推薦路線。[大區地標](src/region-art.js) 和 [Obsidian 大區總覽](src/region_notes.py) 共用這份資料。

[課堂頁](src/classroom.js) 接收[建置時檢查過的資料](src/classroom.py)。各章原稿分為 [Python](src/lessons-python.txt)、[C++](src/lessons-cpp.txt)，補充案例分別在 [Python 教材實例](src/cases-python.psv) 和 [C++ 教材實例](src/cases-cpp.psv)。每個案例都指向該章書目中的一項，正文與例子由本專案撰寫。[主線自測](src/core-checks.psv) 與選修共用作答介面。[影片目錄](src/players.json) 僅保存公開影片識別碼、作者、標題和自行編寫的導讀。

原稿以 `@@` 開始每一章，`@x` 代表可換的輸入，三個 `#>` 標記對應三行輸出。C++ 範例可在 `---` 前放置 main 以外的宣告。修改程式後，先檢閱變更，再以 `python -X utf8 -B checks/lesson_examples.py --record --python` 或 `--record --cpp` 更新對應的 `outputs-*.json`。建置會檢查原始碼和輸入的指紋。下列檢查不會覆寫預期輸出，`--solo` 會把每組 C++ 程式獨立編譯後執行。

```powershell
python -X utf8 -B checks/lesson_examples.py --solo
python -X utf8 -B checks/classroom_check.py
python -X utf8 -B checks/classroom_media.py
```

課堂測試用隔離的瀏覽器逐章核對程式碼、講義、互動題、進度、窄螢幕和分層地圖。播放器請求由本機測試替身攔截，影片目錄則另用 YouTube oEmbed 查公開中繼資料。來源核對不保證每個地區都能播放。執行 `checks/classroom_preview.py` 會截取公開版預覽圖，使用 `--film` 可錄製無聲操作影片，後者另需 imageio-ffmpeg。

### 維護 Python 分級課與專題

分級教材依 18 區存放，可參考[語言基礎原稿](src/curriculum/01-basics.txt)。[課程解析器](src/coursebook.py)檢查課號、題目、先備順序、各組輸入與逐段說明。[先修關係](src/curriculum/paths.psv)要與建議修課順序一致。每堂另有名詞解說、一份手算推導和一組改寫加測。可分別核對[網頁課堂](src/coursebook.js)、[週計畫](src/course-plan.js)、[筆記](src/course_notes.py)和[練習包](src/course_pack.py)。

更新範例程式或原始測資後，用 CPython 3.13 執行 `python -X utf8 -B checks/record_courses.py --record` 更新回放。下列檢查會逐筆執行原稿與參考解法，請先確認程式內容。網頁驗收使用 Playwright 和乾淨的瀏覽器設定檔，閱讀連結檢查使用 requests 並需要網路。

```powershell
python -X utf8 -B checks/coursebook_check.py
python -X utf8 -B checks/record_courses.py
python -X utf8 -B checks/course_readings.py
python -X utf8 -B build.py --pages
python -X utf8 -B checks/course_pack_check.py --pages
python -X utf8 -B checks/coursebook_ui.py --all
```

全套測 810 組範例、810 組改寫與 270 組加測。可用 `--area 6` 指定後端區，或在 `coursebook_ui.py` 加上 `--live` 核對公開版。預覽圖由 [course_preview.py](checks/course_preview.py) 從公開版擷取，預設存於本機暫存目錄，`--write` 會更新 `preview/`。更新封面後記得重建公開版。

### 維護 Python 精讀教材

[精讀原稿](src/intensive/01-basics.txt)按章節代碼對應到 [Python 範例](src/lessons-python.txt)。編號文字檔依序保存概念、段落最後一行、逐組推理、誤解、實作和修錯題。修錯題中以兩個空格接 `##` 標出要替換的那一行，左側為參考解，右側為起始版本。作品程式保存在 `src/intensive/demos/`，例如[第 1 堂的比較實驗](src/intensive/demos/P01.py)。相依套件與驗收記在 [demos.psv](src/intensive/demos.psv)，逐段導讀與變化題在 [workshops.txt](src/intensive/workshops.txt)。

若原始範例或輸入改變，檢閱程式後先用上方命令更新該語言的輸出，再用 CPython 3.13 執行 `python -X utf8 -B checks/record_walks.py --record`。回放只記錄專案內的固定範例，建置網站時不會執行讀者程式。更新任一段原始碼後，也要核對解說中的行號。下面的檢查以剛建好的公開版為準。

```powershell
python -X utf8 -B build.py --pages
python -X utf8 -B checks/record_walks.py
python -X utf8 -B checks/intensive_check.py
python -X utf8 -B checks/replay_check.py
python -X utf8 -B checks/intensive_ui.py --run
python -X utf8 -B checks/project_ui.py --run
python -X utf8 -B checks/project_pack_check.py --run
```

除錯介面測試會分別執行刻意留錯的程式和參考解。回放測試逐一核對程式行、變數、輸出和測資切換。作品頁測試將網頁可跑的作品和本機 Python 比對，也檢查其他作品的導讀和下載。壓縮包測試在暫存目錄重跑全部除錯題。需要額外環境的作品請依各章驗收步驟另測。

### 更新 GitHub Pages

GitHub Pages 從 `main` 的 `/docs` 發布。更動教材、畫面或練習後，先建置公開版本並在本機驗證，再將原始碼和 `docs/` 一起提交。推送到 `main` 後，Pages 會更新靜態網站。

```powershell
python -X utf8 -B build.py --pages
python -X utf8 -B checks/pages_check.py
python -X utf8 -B checks/regions_check.py
python -X utf8 -B checks/trails_check.py --pages
python -X utf8 -B checks/classroom_check.py --pages
python -X utf8 -B checks/runner_check.py --all
```

發布完成後，可用 `checks/pages_check.py --live`、`checks/regions_check.py --live`、`checks/trails_check.py --live`、`checks/classroom_check.py --live` 和 `checks/runner_check.py --live --all` 驗證線上版本。公開建置不載入個人設定，從教材原稿重新產生筆記包。網站使用相對連結，分享網址與筆記內的站外連結使用 [網站設定](src/site_config.py) 的 `SITE` 和 `REPO`。若另行部署，請修改這兩個值後重新建置。

### 功能測試

執行 `checks/portable_check.py` 會把網站解壓到獨立的中文路徑，在離線環境核對導覽、下載和進度。附加 `--vault` 會以唯讀方式核對已安裝的課程筆記和連結。自測題的瀏覽器檢查會走過所有選項，另有 29 題用程式與算例交叉核對答案。

驗證使用 Python 3.13。網頁檢查需要 Playwright 與 Chromium，練習檢查使用支援 C++20 的 g++，外部連結檢查使用 requests。部分練習網站會要求瀏覽器驗證，仍可依單元中的案例在本機自測。

```powershell
python -X utf8 -B checks/park_check.py
python -X utf8 -B checks/map.py
python -X utf8 -B checks/park_zoom.py
python -X utf8 -B checks/web_check.py
python -X utf8 -B checks/explorer_check.py
python -X utf8 -B checks/explorer_layout.py
python -X utf8 -B checks/review_check.py
python -X utf8 -B checks/review_examples.py
python -X utf8 -B checks/portable_check.py
python -X utf8 -B checks/lab_check.py
python -X utf8 -B checks/practice_check.py
python -X utf8 -B checks/links.py
```
