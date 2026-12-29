# CodeTree 程式冒險樂園

**[開始學習](https://gary1033.github.io/codetree-park/)　·　[Python 森林島](https://gary1033.github.io/codetree-park/python.html#map)　·　[C++ 機械島](https://gary1033.github.io/codetree-park/cpp.html#map)　·　[數學島](https://gary1033.github.io/codetree-park/math.html#map)　·　[Git 時光島](https://gary1033.github.io/codetree-park/git.html#map)**

[![進入 Python 森林島、C++ 機械島、數學島星象館與 Git 時光島](preview/CodeTree-Park.png)](https://gary1033.github.io/codetree-park/)

想先做實驗，可以直接[進數學島](https://gary1033.github.io/codetree-park/math.html#map)選地標，從[雙語專題](https://gary1033.github.io/codetree-park/math.html#projects)回推先修，或做[起點診斷](https://gary1033.github.io/codetree-park/math.html#diagnosis)。

學程式可在 [Python 全景](https://gary1033.github.io/codetree-park/python.html#map/panorama) 或 [C++ 全景](https://gary1033.github.io/codetree-park/cpp.html#map/panorama) 選一個方向，點進區內看支線、先修和課程。每門都有 **18 個大區、36 條區內支線**，各自保留 24 章主線和 60 章選修。兩門各有 **252 堂分級課和 18 份整合專題**，C++ 另有 84 份方向專題。可直接開啟 [C++ 課表](https://gary1033.github.io/codetree-park/cpp.html#courses) 或 [Python 課表](https://gary1033.github.io/codetree-park/python.html#courses)，兩門進度分開保存。

[![Python 學習地圖全景，從左側的語言基礎到右側的專題實作](preview/CodeTree-Panorama.png)](https://gary1033.github.io/codetree-park/python.html#map/panorama)

[看操作示範](preview/CodeTree-Classroom.mp4)　·　[看 C++ 全景](preview/CodeTree-Cpp-Panorama.png)　·　[看區內支線](preview/CodeTree-District.png)　·　[下載離線網站](https://gary1033.github.io/codetree-park/CodeTree-Park.zip)　·　[下載 Obsidian 筆記包](https://gary1033.github.io/codetree-park/CodeTree-Obsidian.zip)

## 逐行圖解與記憶體

兩個變數看起來都裝了同一份資料，改了其中一個，另一個會怎樣？

[開啟互動圖解教室](https://gary1033.github.io/codetree-park/steps.html)　·　[直接看 C++](https://gary1033.github.io/codetree-park/steps.html#cpp)　·　[下載有繁中解說的無聲示範](preview/CodeTree-Steps.mp4)

用約 100 秒看完四次執行。先猜輸出，再看箭頭指向哪裡。用左右鍵切換 19 個關鍵停點，按「看完整步驟」回到課程。改寫版可按「試著改寫」開啟編輯器，依照示範自己改一行。

[Python 先猜下一步](https://gary1033.github.io/codetree-park/steps.html#practice/python)和 [C++ 先猜下一步](https://gary1033.github.io/codetree-park/steps.html#practice/cpp)各有 8 題起步練習。看完目前的值和下一行，按「從前一步開始」，再按「下一步」核對。也能先「揭曉變化」看原因與改寫實驗。輸入課號或關鍵字可以在該語言的全部題目中搜尋。

觀察重點按範例那一次執行分類。[同一行再訪](https://gary1033.github.io/codetree-park/steps.html#practice/python/repeat)會核對同一條執行緒、同一行與相同的動作。試看 [Python 深層複製](https://gary1033.github.io/codetree-park/steps.html#practice/python/shared/P01C)或 [C++ 兩個智慧指標](https://gary1033.github.io/codetree-park/steps.html#practice/cpp/shared/CE45D)的共用資料。短題可選「15 步內」。

| 先打開這一步 | 沿著圖上的連線看 | 換你試試 |
| --- | --- | --- |
| [Python · 櫃檯的名單怎麼也變了？](https://gary1033.github.io/codetree-park/python.html#learn/P01B/trace/1/5) | `desk`、`gate` 都連到 O2。把「宇」加到 `gate`，從 `desk` 讀到的長度也變成 3。 | 把第 3 行改成 `gate = desk.copy()`，再看兩個編號。 |
| [C++ · 扣點後為什麼還是 50？](https://gary1033.github.io/codetree-park/cpp.html#learn/C01C/trace/1/10) | `points` 是複本。扣掉 12 後，`receipt` 把 38 寫進 `recorded` 共用的 S3，`balance` 仍為 50。 | 把 `int points` 改成 `int& points`，觀察剛進入 `redeem` 時的連線，再核對最後輸出。 |

[![兩個名字指向同一份名單](preview/CodeTree-Steps-Python.png)](https://gary1033.github.io/codetree-park/python.html#learn/P01B/trace/1/5)

**Python 354 個單元、C++ 438 個單元**都有「從頭看圖解」和「看第幾行」兩個入口。每門包含原有 84 個主線及選修案例，另有 270 個 Python 分級單元和 354 個 C++ 分級單元。每個單元有獨立的觀察題、指定停點、原因和改碼實驗，合計 2,376 組可直接播放的紀錄。

1. **先猜再走。** 選範例測資，按「猜下一步」。作答後會前進到實際結果，可以再試或跳下一題。點「本課重點」可以回到這堂課指定的測資和步驟。
2. **跟著一個名字。** 按名稱看歷次變化，點其中一格回到當時。點呼叫堆疊上的函式只看那一層，點「全部」恢復。展開內層物件，看[兩條路徑怎麼通往同一份資料](https://gary1033.github.io/codetree-park/python.html#learn/P01C/trace/1/7)。
3. **比較兩步。** 在[C++ 扣點的第 10 步](https://gary1033.github.io/codetree-park/cpp.html#learn/C01C/trace/1/10)按記憶體圖上的「比較兩步」，把基準改成 6。`points` 從 50 變 38，`receipt` 和 `recorded` 同時從 0 變 38。也可以先「固定目前」，再拖時間軸。表格分開標示呼叫編號、物件編號和可見的值。下載的筆記會保留對照。
4. **看多跑一輪的差別。** 點行號會到下一次走過那一行的位置。選「在此暫停」再播放，或用左右鍵逐步對照。焦點在播放鍵時，空白鍵播放或暫停。也可以拖時間軸、跳到下次變化或下次輸出。
5. **改一次，查證一次。**「帶入測資」會更新輸入欄並保留編輯器裡的程式。可以自行輸入多行資料，再按「圖解我的程式」。原稿和追蹤版在瀏覽器分開執行。輸出或結束碼不同時，以原稿為準。部分課程故意保留錯誤供改寫練習，請分開比較原始與改寫後的預期輸出。
6. **從錯誤回推。** 試著在 Python 寫 `count = 0`，下一行寫 `print(12 / count)`。按「圖解我的程式」後，選「看出錯前一步」檢查 `count`，再按「回到第 2 行修改」。遇到語法或編譯錯誤時，若診斷提供行號，可以直接回到編輯器選取該行。程式還沒開始跑時，就沒有前一步可看。
7. **留下關鍵一步。**「分享此步」只分享內建範例，網址記錄課號、組別與步數。「下載筆記」保存當前狀態與說明。自訂執行的筆記也含自己的完整程式與輸入，請自行保管。圖解、預測與課堂計分分開。

[![C++ 透過參考寫回外層物件](preview/CodeTree-Steps-Cpp.png)](https://gary1033.github.io/codetree-park/cpp.html#learn/C01C/trace/1/10)

想再深入，試試 [Python 的產生器如何記住加總進度](https://gary1033.github.io/codetree-park/python.html#learn/PE01B/trace/1/11)、[交易在何時提交](https://gary1033.github.io/codetree-park/python.html#learn/PE14B/trace/1/14)、[C++ 的兩個 42 分別存在哪裡](https://gary1033.github.io/codetree-park/cpp.html#learn/C04B/trace/1/6)、[清空佇列後多出來的 3](https://gary1033.github.io/codetree-park/cpp.html#learn/C23B/trace/1/34)和[兩個智慧指標共用一台車](https://gary1033.github.io/codetree-park/cpp.html#learn/CE45D/trace/1/8)。

### 圖上的數字怎麼看

- **Python** 的 O 是觀察到的物件編號。比較同時可見物件的編號，區分名稱改指、共用與就地修改。沒有顯示的物件仍可能被其他地方引用。可對照 [Python 物件與值](https://docs.python.org/3.13/reference/datamodel.html#objects-values-and-types)與 [行事件](https://docs.python.org/3.13/library/sys.html#sys.settrace)。
- **C++** 的 S 標記觀察到的物件。R 表示指標目標或資料起點，位置可能在不同時間重用。B 表示這次編譯的 `sizeof` 位元組數，容器另外配置的資料需分開看。內建紀錄使用 GCC 13，自訂執行使用瀏覽器上的 Clang 23，物件大小與容量可能不同。參見 C++ 草案的[參考](https://eel.is/c++draft/dcl.ref)與[生命週期](https://eel.is/c++draft/basic.life)。
- **一個停點對應一次觀察**。同一行可能執行很多次，也可能只有編譯、宣告或跨行運算。Python 在下一個行事件等時機記錄狀態。C++ 會在敘述、條件、進出函式等位置觀察，`return` 等跳轉前也會停一次。以原始碼和當步說明一起判讀。
- 編號限同次執行、同一條執行緒比較。圖解省略實體位址、函式庫內部細節、部分暫存物件、長容器和未支援的語法。並行排程、亂數與物件存留可能受追蹤影響。圖解只能解釋一次可見的過程，無法證明程式對所有輸入和所有執行順序都正確。內建範例可離線重播，改碼執行則沿用[網站執行環境](#在瀏覽器直接寫程式)。

## Git 時光島

[學習地圖](https://gary1033.github.io/codetree-park/git.html#map)　·　[第一堂課](https://gary1033.github.io/codetree-park/git.html#learn/G01)　·　[全部課程](https://gary1033.github.io/codetree-park/git.html#catalog)　·　[指令速查](https://gary1033.github.io/codetree-park/git.html#guide)　·　[自由練習](https://gary1033.github.io/codetree-park/git.html#lab)　·　[下載 Git 練習包](https://gary1033.github.io/codetree-park/practice/CodeTree-git.zip)

同事在 `tour` 加了導覽地圖，你在 `main` 把開園時間改成十點。哪一筆提交同時有這兩個改動？

[![Git 時光島八個大區與合流廣場的五個單元](preview/CodeTree-Git.png)](https://gary1033.github.io/codetree-park/git.html#area/05)

1. 進入 [G21 兩條線都前進了](https://gary1033.github.io/codetree-park/git.html#learn/G21)。一座車站是一筆提交，鐵軌連接它和父提交，小火車標出 `HEAD` 目前所在的版本。先點 C3 和 C4 看看各自的檔案。
2. 試一次只允許快轉的 `git merge --ff-only tour`。兩邊都從 C2 往前走了，這次操作會被拒絕。觀察鐵道上哪些位置保持不變。
3. 執行 `git merge tour`。點新車站 C5，打開[三版對照表](preview/CodeTree-Git-Snapshot.png)。地圖來自 C3，十點開園來自 C4。點表頭能回看父提交，這不會切換目前分支。

[![G21 的版本鐵道從 C2 分岔，到 C5 合併](preview/CodeTree-Git-Lab.png)](https://gary1033.github.io/codetree-park/git.html#learn/G21)

[看小火車切換分支、提交和合併](preview/CodeTree-Git-Train.mp4)。切換分岔的分支時，火車會經過共同祖先。合併時，留意另一條鐵軌上的光點怎麼和火車一起進站。鐵道下方可以跳過或重播動畫，重播不會再次執行 Git 指令。開啟系統的「減少動態效果」後，可按「重播」手動觀看。

八區共有 **32 堂引導課、8 個實作挑戰**。每堂都會準備獨立的練習庫。可輸入指令或按「執行範例」，挑戰遇到困難再開提示。做完操作，答對觀察題就能完成這一課。

- 從[第一次提交](https://gary1033.github.io/codetree-park/git.html#learn/G03)開始，再到 [G06](https://gary1033.github.io/codetree-park/git.html#learn/G06) 看工作目錄、暫存區和 HEAD 怎麼同時保有三版文字。
- 在 [G18](https://gary1033.github.io/codetree-park/git.html#learn/G18) 切換分支，找回看似消失的地圖。在 [G23](https://gary1033.github.io/codetree-park/git.html#learn/G23) 親手合併衝突的公告。
- 試試 [G30 推送被拒絕](https://gary1033.github.io/codetree-park/git.html#learn/G30) 和 [G40 交付版本](https://gary1033.github.io/codetree-park/git.html#learn/G40)。也能把 [Git 課程排入每週計畫](https://gary1033.github.io/codetree-park/math.html#plan/git-all)。

課堂與九種自由練習都使用瀏覽器內的 Git 模擬器。支援的操作、單行文字檔與合併限制列在「指令速查」。輸入的指令只改變練習庫，不會啟動終端機或連線。要用真正的 Git，請另解壓練習包，按 `README.md` 在新資料夾做三個本機實驗。

在[進度頁](https://gary1033.github.io/codetree-park/git.html#progress)可匯出與合併 JSON，保存通關、目前步驟、待練課號和收藏。重新開啟課堂會依步驟重建範例。自訂的提交訊息、操作紀錄和自由練習只保留在目前分頁，重新整理後不再保留。

## 數學島

[動態地圖](https://gary1033.github.io/codetree-park/math.html#map)　·　[起點診斷](https://gary1033.github.io/codetree-park/math.html#diagnosis)　·　[符號字典](https://gary1033.github.io/codetree-park/math.html#symbols)　·　[方向速查](https://gary1033.github.io/codetree-park/math.html#guide)　·　[專題選擇](https://gary1033.github.io/codetree-park/math.html#projects)　·　[跨島週計畫](https://gary1033.github.io/codetree-park/math.html#plan)　·　[雙語練習包](https://gary1033.github.io/codetree-park/practice/CodeTree-math.zip)

從左到右探索四條主線，點一座地標才打開區內課表。每區三個方向，每個方向依序有基礎、應用、進階、方向專題。再加一份大區整合專題，合計 **16 區、48 個方向、144 堂分級課、64 個實作專題**。全部 208 個單元都能在頁內閱讀、推導、做實驗與改寫程式。

[![點選線性代數地標，練習車廂旋轉與座標變換](preview/CodeTree-Math.png)](https://gary1033.github.io/codetree-park/math.html#map/14)

### 第一次讀推導，先試試摩天輪

[開啟第 3 號座艙的推導](https://gary1033.github.io/codetree-park/math.html#learn/M38D/proof/2)。這座摩天輪每分鐘轉一圈，半徑 10 公尺，中心離地 12 公尺。座艙從最高點出發，半分鐘後會離地多高？

1. 按「播放推導」，看上一行如何變成目前這一行。用「上一行」「下一行」自己換行，或選每行 4、8、15 秒。想先自己推一遍可切換到「只看公式」。
2. 按「看 t 從 0 到 30」。轉過半圈時，座艙從圓心上方 10 公尺移到下方 10 公尺。離地高度從 $12+10=22$ 變成 $12-10=2$ 公尺。再試 15 秒，看看橘色標尺是否指向圓心的高度。
3. 讀不懂 $\omega$，展開「符號怎麼讀？」就能知道它代表角頻率。「查看 LaTeX」可複製公式。想再試一組數字，拖曳滑桿並按「帶入實驗室」。這個操作會保留程式編輯器裡的輸入。

[![摩天輪的角速度、座艙位置與高度標尺](preview/CodeTree-Math-Proof.png)](https://gary1033.github.io/codetree-park/math.html#learn/M38D/proof/2)

| 想弄懂的問題 | 可以怎麼試 |
| --- | --- |
| [哪一張票能推翻規則？](https://gary1033.github.io/codetree-park/math.html#learn/M01A/proof/1) | 先看 7 號為何無法反駁「每個偶數都能被 4 整除」，再換到 6 號。 |
| [缺口處沒定義，為什麼極限仍存在？](https://gary1033.github.io/codetree-park/math.html#learn/M27B/proof/3) | 把左右距離縮到 0.01，在[局部放大圖](preview/CodeTree-Math-Limit.png)切換「原函數」與「補點後」，比較兩側座標。 |
| [面積成長率為什麼有兩項？](https://gary1033.github.io/codetree-park/math.html#learn/M28B/proof/1) | [逐行看新增的三塊面積](preview/CodeTree-Math-Follow.png)。把時間間隔 $h$ 從 1 縮到 0.01 秒，觀察橘色角落每秒貢獻的 $3h$ 如何趨近零。 |
| [起點、終點都為零，中間發生了什麼？](https://gary1033.github.io/codetree-park/math.html#learn/M47A/proof/3) | 把觀察時刻從 1 拉到 5，沿途記錄濾波器怎樣回應一次脈衝。 |

點步驟列可直接切換推導，網址會停在目前步驟。鍵盤聚焦在步驟時，用左右鍵、Home、End 移動。跟讀時可聚焦在播放或換行按鈕，用左右鍵換行、Esc 結束。若裝置設定減少動態效果，圖解仍可手動播放。

### 從向量投影接到程式實作

1. 打開[內積與帶符號的投影長度](https://gary1033.github.io/codetree-park/math.html#learn/M40B)。軌道方向是 $(3,4)$，長度為 5。風向量 $(5,0)$ 與軌道方向的內積是 $5\cdot3+0\cdot4=15$，除以 5 才得到沿軌道的投影長度 3。
2. 在[實驗室](https://gary1033.github.io/codetree-park/math.html#learn/M40B/lab)按「固定比較點」，把橘點拖到 $(-4,3)$。內積變為 $-12+12=0$，整陣風都朝側面。再試 $(-3,-4)$，看看負號代表什麼。
3. 按「送到程式」，用 [Python](https://gary1033.github.io/codetree-park/math.html#learn/M40B/run/python) 或 [C++](https://gary1033.github.io/codetree-park/math.html#learn/M40B/run/cpp) 執行同一組輸入。按「雙語對照」看兩種寫法，再到「動手挑戰」補完 `solve`。
4. 試做[用正交化拆掉重複特徵](https://gary1033.github.io/codetree-park/math.html#learn/M40D/project)，把投影用在兩欄感測資料上。[看同區四個作品](https://gary1033.github.io/codetree-park/math.html#projects/14)，先比對缺少的先修和所需時間。

[![向量、投影與當下輸入的逐步計算](preview/CodeTree-Math-Lab.png)](https://gary1033.github.io/codetree-park/math.html#learn/M40B/lab)

### 四座島一起學

- **跨島先修**　97 個 Python 和 91 個 C++ 單元有對應的數學建議，共 306 條連結。從程式課進入能循原路回到同一課與練習方式。數學課也會列出可以接著做的程式題。
- **逐步推導**　669 個步驟包含 1,685 行 LaTeX 公式，每行都附變形或判斷的理由。各步驟有對應的範例、圖解、參數比較和代入計算。另附 [154 條符號解釋](https://gary1033.github.io/codetree-park/math.html#symbols)和 [48 張方向速查與延伸練習](preview/CodeTree-Math-Guide.png)。
- **互動實驗**　每個單元都附主題圖解、整數輸入範圍、即時代入、逐格播放、比較點、參數曲線與數值表。能匯出 CSV 和 Markdown 實驗紀錄。可先試[抽樣區間](https://gary1033.github.io/codetree-park/math.html#learn/M20D/lab)、[學習率](https://gary1033.github.io/codetree-park/math.html#learn/M35B/lab)、[矩陣次序](https://gary1033.github.io/codetree-park/math.html#learn/M41B/lab)或[閉迴路追蹤器](https://gary1033.github.io/codetree-park/math.html#learn/MR16/lab)。
- **雙語實作**　兩種語言各有範例、挑戰和獨立草稿，可自訂標準輸入，檢查執行輸出與錯誤。每課 3 組課堂測資和第 4 組加測，64 個專題另有 191 組追加情境。共 1,023 組，每種語言都能核對。「專題測試」一次跑 6 或 7 組，保留目前輸入與進度。
- **診斷複習**　先做全島 16 題，也可選一區做 9 題。診斷只提供建議。課堂另有 416 道觀念與推導檢查題。[複習清單](https://gary1033.github.io/codetree-park/math.html#diagnosis/review)把觀念、推導、實驗、Python、C++ 分開記錄。答錯後隔 1 天重做，按期通過後隔 3 天、7 天再做。
- **共用時數**　[跨島週計畫](https://gary1033.github.io/codetree-park/math.html#plan)可選 3、5、6 或 10 小時。依先修排序、合併重複課程並扣除完成項目。可關閉程式課的建議數學先修。預覽後按「儲存跨島計畫」，也能下載 Markdown。四座島各自保存進度，也可以[加入 Git 課程](https://gary1033.github.io/codetree-park/math.html#plan/git-all)。

一般單元完成條件為觀念題、推導題、實驗目標和至少一種語言的挑戰「跑 3 組」。專題另需親自確認作品、獨立驗證和延伸分析三件事，並可匯出專題紀錄。網頁只自動核對核心計算，測資通過無法證明一般情形或整份作品的品質。

[看專題頁](preview/CodeTree-Math-Projects.png)　·　[看追蹤器實驗](preview/CodeTree-Math-Project.png)　·　[看跨島計畫](preview/CodeTree-Math-Plan.png)

### 16 區課表與整合專題

先選大區看三條分支，也可以點最右欄先看想做的作品，再從該課「排到這一課」回推所需先修。各區提供延伸閱讀與影音導讀，主教材可直接在站內學習。

| 大區 | 三個方向 | 整合專題 |
| --- | --- | --- |
| [01 邏輯與證明](https://gary1033.github.io/codetree-park/math.html#area/01) | 命題與量詞 · 直接證明與反證法 · 歸納與不變量 | [容量門檻與最小可行解](https://gary1033.github.io/codetree-park/math.html#learn/MR01/project) |
| [02 組合與計數](https://gary1033.github.io/codetree-park/math.html#area/02) | 加乘原理與容斥 · 排列、組合與交錯 · 遞迴計數與生成函數 | [禁止連續換車的路線計數](https://gary1033.github.io/codetree-park/math.html#learn/MR02/project) |
| [03 圖論與偏序](https://gary1033.github.io/codetree-park/math.html#area/03) | 圖與可達性 · 偏序與拓樸排序 · 線性延伸與狀態探索 | [建立交錯重播器與終值分布](https://gary1033.github.io/codetree-park/math.html#learn/MR03/project) |
| [04 離散最佳化](https://gary1033.github.io/codetree-park/math.html#area/04) | 路徑成本與最短路 · 貪婪與動態規劃 · 配對與最小成本流 | [有限運力的最低成本疏運](https://gary1033.github.io/codetree-park/math.html#learn/MR04/project) |
| [05 數與代數](https://gary1033.github.io/codetree-park/math.html#area/05) | 分數、比例與加權 · 方程與聯立消去 · 多項式與代數結構 | [多批量測校正與稽核](https://gary1033.github.io/codetree-park/math.html#learn/MR05/project) |
| [06 機率模型](https://gary1033.github.io/codetree-park/math.html#area/06) | 樣本空間與條件 · 貝氏更新與判斷 · 隨機變數與馬可夫鏈 | [告警後的設備狀態估計](https://gary1033.github.io/codetree-park/math.html#learn/MR06/project) |
| [07 統計推論](https://gary1033.github.io/codetree-park/math.html#area/07) | 期望、變異與共變 · 抽樣分布與區間 · 重抽樣與非參數推論 | [小樣本版本比較報告](https://gary1033.github.io/codetree-park/math.html#learn/MR07/project) |
| [08 實驗設計](https://gary1033.github.io/codetree-park/math.html#area/08) | 分派、分層與偏差 · 配對與效果量 · 檢定力與因果推論 | [程式效能實驗設計書](https://gary1033.github.io/codetree-park/math.html#learn/MR08/project) |
| [09 函數與極限](https://gary1033.github.io/codetree-park/math.html#area/09) | 圖形、合成與反函數 · 指數與對數 · 極限、連續與級數 | [不溢位的三類正規化](https://gary1033.github.io/codetree-park/math.html#learn/MR09/project) |
| [10 微積分](https://gary1033.github.io/codetree-park/math.html#area/10) | 切線與導數 · 積分與累積量 · 偏導、鏈鎖律與反傳 | [為整段軌跡反推加速度](https://gary1033.github.io/codetree-park/math.html#learn/MR10/project) |
| [11 數值方法](https://gary1033.github.io/codetree-park/math.html#area/11) | 浮點數與消去誤差 · 有限差分與收斂 · 條件數與求根 | [小增量的穩定反算與驗證](https://gary1033.github.io/codetree-park/math.html#learn/MR11/project) |
| [12 連續最佳化](https://gary1033.github.io/codetree-park/math.html#area/12) | 損失與凸性 · 梯度下降與步長 · 限制、投影與乘數 | [自動調整兩個預測器的混合權重](https://gary1033.github.io/codetree-park/math.html#learn/MR12/project) |
| [13 幾何與三角](https://gary1033.github.io/codetree-park/math.html#area/13) | 座標與距離 · 弧度、三角與旋轉 · 解析與計算幾何 | [旋轉探照燈的最近命中](https://gary1033.github.io/codetree-park/math.html#learn/MR13/project) |
| [14 線性代數](https://gary1033.github.io/codetree-park/math.html#area/14) | 向量、內積與投影 · 矩陣、基底與變換 · 特徵值與奇異值 | [將平面資料壓成一維主成分](https://gary1033.github.io/codetree-park/math.html#learn/MR14/project) |
| [15 微分方程](https://gary1033.github.io/codetree-park/math.html#area/15) | 初值與一階模型 · 二階運動與動態系統 · 數值積分與穩定性 | [熱傳導格點與穩定性實驗](https://gary1033.github.io/codetree-park/math.html#learn/MR15/project) |
| [16 訊號與控制](https://gary1033.github.io/codetree-park/math.html#area/16) | 取樣與傅立葉分析 · 系統響應與濾波 · 回授與離散控制 | [有雜訊的閉迴路追蹤器](https://gary1033.github.io/codetree-park/math.html#learn/MR16/project) |

### 每週 10 小時的跨島範例

以下試算從空白進度出發，納入建議的數學先修。開啟路線會把目標預覽在原計畫中，可先清空預覽再選想走的路線。全修[數學島](https://gary1033.github.io/codetree-park/math.html#plan/all)約 232 小時，預排 24 週。每週都保留整堂課，時間不足時移到下一週。複習、第二種語言的練習與作品深化另計。

| 路線預覽 | 含先修的單元數 | 核心課時 | 預排週數 |
| --- | ---: | ---: | ---: |
| [二分搜尋與證明](https://gary1033.github.io/codetree-park/math.html#plan/route-01) | 32 | 23 小時 45 分 | 3 |
| [並行交錯實驗](https://gary1033.github.io/codetree-park/math.html#plan/route-02) | 68 | 56 小時 30 分 | 6 |
| [路線與排程](https://gary1033.github.io/codetree-park/math.html#plan/route-03) | 36 | 24 小時 45 分 | 3 |
| [效能比較](https://gary1033.github.io/codetree-park/math.html#plan/route-04) | 66 | 55 小時 45 分 | 6 |
| [機器學習](https://gary1033.github.io/codetree-park/math.html#plan/route-05) | 57 | 39 小時 30 分 | 5 |
| [浮點數](https://gary1033.github.io/codetree-park/math.html#plan/route-06) | 23 | 15 小時 45 分 | 2 |
| [座標與圖學](https://gary1033.github.io/codetree-park/math.html#plan/route-07) | 27 | 19 小時 45 分 | 2 |
| [訊號與控制](https://gary1033.github.io/codetree-park/math.html#plan/route-08) | 61 | 49 小時 | 6 |

## C++ 分級課程

**[打開 18 區課表](https://gary1033.github.io/codetree-park/cpp.html#courses)　·　[第一堂課](https://gary1033.github.io/codetree-park/cpp.html#learn/C01A)　·　[選一份專題](https://gary1033.github.io/codetree-park/cpp.html#courses/projects)　·　[查 354 個名詞](https://gary1033.github.io/codetree-park/cpp.html#terms)　·　[查 180 則語法](https://gary1033.github.io/codetree-park/cpp.html#terms/syntax)　·　[每週 10 小時計畫](https://gary1033.github.io/codetree-park/cpp.html#path/all)　·　[下載分級練習包](https://gary1033.github.io/codetree-park/practice/CodeTree-cpp-coursebook.zip)**

小火車每張票 35 元，四位乘客付 140 元。現在每張加收 3 元，總額是 143 還是 152？在[第一堂的改寫任務](https://gary1033.github.io/codetree-park/cpp.html#learn/C01A/task)試兩個寫法，再輸入 0 和 1。想一想，為什麼只測一位乘客會漏掉錯誤？

| 值與參考 | 你會做什麼 | 自己怎麼驗證 |
| --- | --- | --- |
| [C01A 入門](https://gary1033.github.io/codetree-park/cpp.html#learn/C01A) | 用 `std::cin` 讀人數，計算車資，輸出金額 | 比較 `4`、`0` 和 `four` 的輸出、錯誤訊息與結束碼 |
| [C01B 實作](https://gary1033.github.io/codetree-park/cpp.html#learn/C01B) | 用 `if` 和 `else if` 寫出兩階段團體折扣 | 分別測試 4、5、9、10 人，看哪一位開始用新單價 |
| [C01C 進階](https://gary1033.github.io/codetree-park/cpp.html#learn/C01C) | 把扣點函式從傳值改成傳參考 | [回放 12 點的交易](https://gary1033.github.io/codetree-park/cpp.html#learn/C01C/replay)，看看收據和外面的餘額為什麼會不同 |
| [C01D 方向專題](https://gary1033.github.io/codetree-park/cpp.html#learn/C01D) | 在兩個櫃檯間轉移點數，拒絕交易時必須保留雙方餘額 | 先用 50 和 51 測試上限，再[下載交易簿](https://gary1033.github.io/codetree-park/cpp.html#learn/C01D/native)接連處理多筆交易 |
| [CR01 整合專題](https://gary1033.github.io/codetree-park/cpp.html#learn/CR01) | 結合輸入解析、容量檢查和租借紀錄 | [排出必要先修](https://gary1033.github.io/codetree-park/cpp.html#path/CR01)，再對照每一筆收據和剩餘空櫃數 |

[![C++ 多執行緒課表，從工作執行緒、鎖與原子操作走到各自的專題](preview/CodeTree-Cpp-Courses.png)](https://gary1033.github.io/codetree-park/cpp.html#courses/threads)

### 在網站完成一個方向

1. **找起點。** 在大區選一個方向。每個方向依序有 A 入門、B 實作、C 進階和 D 方向專題。若已有目標，打開[專題清單](https://gary1033.github.io/codetree-park/cpp.html#courses/projects)，按「排先修與專題」即可看到跨區先修和每週安排。已懂的內容可以直接跳過。
2. **逐段讀程式。** 先看名詞、兩段原理與常見錯誤，再預測輸出、對照推導。遇到不熟悉的寫法可點藍色行號。例如[建立工作執行緒的第 12 行](https://gary1033.github.io/codetree-park/cpp.html#learn/C15A/syntax/std::thread)，可切換 `std::thread` 和 lambda 的說明。三組回放顯示原始範例在指定敘述執行後的變數值。想看自己改過的結果，請用編輯器重新執行。
3. **改寫與驗證。** 修改含 `TODO` 的程式，輸入自訂測資，查看輸出或編譯診斷。答對觀念題，並讓「跑 3 組」全數通過，就會記為完成。可以用「加測一組」檢查另一種情況。試過自己的做法再展開參考解法，逐行對照刪除與新增的程式，對照以課堂原始範例為準。
4. **做出專題。** 每份專題另有 3 組情境和推導。用「專題測試」一次跑原本 3 組、加測 1 組與情境 3 組。再按題意交付作品、保存失敗紀錄，逐項確認 3 個驗收條件。這三個勾選與課堂完成度分開保存。通過 7 組只表示這些輸入的結果符合預期。
5. **在自己的環境重現。** 到[本機專案](https://gary1033.github.io/codetree-park/cpp.html#courses/native)按大區、工具或課號篩選。102 份專題各有一份對應的實作，能單獨下載。62 份附除錯挑戰，先跑原版，再按提示改動一處，找出是哪個測試擋下錯誤。其餘專案另列工具、相依套件、操作步驟和驗收結果。

每份本機專案都有三題**專案讀碼練習**。先試試[第 1 題，轉帳後哪一份餘額會改變](https://gary1033.github.io/codetree-park/cpp.html#learn/C01D/native/1)。對照目前的程式片段，看完解說可切到完整檔案，核對反白的行號。進階可試[屏障怎麼重現遺失更新](https://gary1033.github.io/codetree-park/cpp.html#learn/CE30D/native/2)，或[怎麼驗證 GPU 的每塊結果](https://gary1033.github.io/codetree-park/cpp.html#learn/CE38D/native/3)。306 題也收在專案的 `README.md` 和配套的 Obsidian 筆記裡。

如果剛接觸多執行緒，可以從[工作執行緒入門的語法清單](https://gary1033.github.io/codetree-park/cpp.html#terms/syntax/C15A)開始。在速查欄輸入課號與寫法，例如 `C15A thread`，即可回到該堂課的實例。

例如 [GPU 運算專題](https://gary1033.github.io/codetree-park/cpp.html#learn/CE38D)在網頁先檢查切塊與合併。要量測實際核心，請依[本機 CUDA 步驟](https://gary1033.github.io/codetree-park/cpp.html#learn/CE38D/native)逐塊比對 CPU 與 GPU。圖形、音訊、網路、行動裝置與嵌入式課程也逐一標明何時需要外部工具、裝置或模擬器。

[看第一堂課畫面](preview/CodeTree-Cpp-Lesson.png)　·　[看專題清單](preview/CodeTree-Cpp-Projects.png)　·　[看本機專案目錄](preview/CodeTree-Cpp-Native.png)　·　[看並行測試的讀碼練習](preview/CodeTree-Cpp-Reading.png)

### C++ 18 區課表與專題

全修共 354 個單元，預排 381 小時。入門、實作、進階、方向專題和整合專題各排 30、45、75、90 和 150 分鐘。每週 10 小時，保持單元完整時排成 40 週，也能選 3、5、6 小時。環境安裝、自訂實驗、額外除錯和延伸作品另計。原有 84 章仍可當作延伸案例，進度獨立。

中欄列出本區三種程度的課和每個方向的專題數。每區最後再加一份整合專題。右欄按先修關係排到指定作品，包含作品本身，各列會共用部分課程。

| 大區課表 | 從這些方向選課 | 分級課 + 方向專題 | 區末整合專題 | 只排整合專題與先修 |
| --- | --- | ---: | --- | --- |
| [01 語言基礎](https://gary1033.github.io/codetree-park/cpp.html#courses/basics) | 值與參考、生命週期、容器與迭代器、RAII 與移動、字串與除錯、測試與契約 | 18 堂 + 6 份 | [寄物櫃租借批次，結算成功與拒絕的紀錄](https://gary1033.github.io/codetree-park/cpp.html#learn/CR01) | [19 單元 · 19 小時 45 分](https://gary1033.github.io/codetree-park/cpp.html#path/CR01) |
| [02 建置與工程](https://gary1033.github.io/codetree-park/cpp.html#courses/tools) | 標頭與連結、模板與排序、CMake 建置、命令列工具 | 12 堂 + 4 份 | [交付一個可測試的排行榜命令列工具](https://gary1033.github.io/codetree-park/cpp.html#learn/CR02) | [29 單元 · 28 小時](https://gary1033.github.io/codetree-park/cpp.html#path/CR02) |
| [03 STL 解題](https://gary1033.github.io/codetree-park/cpp.html#courses/algorithms) | 雜湊表、優先佇列、最短路徑、STL 解題集 | 12 堂 + 4 份 | [園區導航，最低票價與同價路線條數](https://gary1033.github.io/codetree-park/cpp.html#learn/CR03) | [29 單元 · 28 小時](https://gary1033.github.io/codetree-park/cpp.html#path/CR03) |
| [04 現代 C++](https://gary1033.github.io/codetree-park/cpp.html#courses/modern) | 概念與約束、完美轉送、Ranges 檢視、編譯期計算、具名模組 | 15 堂 + 5 份 | [用概念和檢視組成團體票報價器](https://gary1033.github.io/codetree-park/cpp.html#learn/CR04) | [46 單元 · 43 小時 45 分](https://gary1033.github.io/codetree-park/cpp.html#path/CR04) |
| [05 物件與資源](https://gary1033.github.io/codetree-park/cpp.html#courses/objects) | 資源所有權、零複製借用、失敗契約、多型與策略、記憶體配置 | 15 堂 + 5 份 | [組合有容量限制的訂單試算服務](https://gary1033.github.io/codetree-park/cpp.html#learn/CR05) | [39 單元 · 38 小時](https://gary1033.github.io/codetree-park/cpp.html#path/CR05) |
| [06 測試與交付](https://gary1033.github.io/codetree-park/cpp.html#courses/quality) | 測試替身、記憶體診斷、套件管理、持續整合、動態連結 | 15 堂 + 5 份 | [把套件、DLL 契約和測試報告接成驗收流程](https://gary1033.github.io/codetree-park/cpp.html#learn/CR06) | [65 單元 · 62 小時 30 分](https://gary1033.github.io/codetree-park/cpp.html#path/CR06) |
| [07 演算法競賽](https://gary1033.github.io/codetree-park/cpp.html#courses/contest) | 並查集、網路流、背包問題、線段樹、字串比對 | 15 堂 + 5 份 | [聯隊出賽，整組報名的名額最佳化](https://gary1033.github.io/codetree-park/cpp.html#learn/CR07) | [48 單元 · 46 小時 15 分](https://gary1033.github.io/codetree-park/cpp.html#path/CR07) |
| [08 多執行緒](https://gary1033.github.io/codetree-park/cpp.html#courses/threads) | 工作執行緒、鎖與原子操作、條件變數、執行緒池 | 12 堂 + 4 份 | [平行處理影像列，依原始順序交回縮圖](https://gary1033.github.io/codetree-park/cpp.html#learn/CR08) | [56 單元 · 53 小時](https://gary1033.github.io/codetree-park/cpp.html#path/CR08) |
| [09 作業系統](https://gary1033.github.io/codetree-park/cpp.html#courses/systems) | 檔案系統、檔案映射、行程與管道、分頁策略、假共享 | 15 堂 + 5 份 | [製作檔案讀取軌跡與缺頁報表](https://gary1033.github.io/codetree-park/cpp.html#learn/CR09) | [67 單元 · 61 小時](https://gary1033.github.io/codetree-park/cpp.html#path/CR09) |
| [10 並行與同步](https://gary1033.github.io/codetree-park/cpp.html#courses/parallel) | 記憶體模型、協作取消、協程與排程、有界佇列、並行測試 | 15 堂 + 5 份 | [串接可取消的雙格串流處理器](https://gary1033.github.io/codetree-park/cpp.html#learn/CR10) | [62 單元 · 58 小時 45 分](https://gary1033.github.io/codetree-park/cpp.html#path/CR10) |
| [11 網路與儲存](https://gary1033.github.io/codetree-park/cpp.html#courses/network) | TCP 串流、服務契約、查詢計畫、儲存引擎、一致性模擬 | 15 堂 + 5 份 | [重播可確認的訂位前綴並查收據](https://gary1033.github.io/codetree-park/cpp.html#learn/CR11) | [64 單元 · 59 小時 15 分](https://gary1033.github.io/codetree-park/cpp.html#path/CR11) |
| [12 數值與效能](https://gary1033.github.io/codetree-park/cpp.html#courses/performance) | 資料與快取、浮點誤差、向量搜尋、效能報告 | 12 堂 + 4 份 | [驗收近鄰搜尋是否值得切換索引](https://gary1033.github.io/codetree-park/cpp.html#learn/CR12) | [47 單元 · 41 小時](https://gary1033.github.io/codetree-park/cpp.html#path/CR12) |
| [13 編譯器工具](https://gary1033.github.io/codetree-park/cpp.html#courses/compiler) | 詞法分析、語法分析、中介表示、靜態分析、腳本介面 | 15 堂 + 5 份 | [完成支援變數和負號的迷你計分語言](https://gary1033.github.io/codetree-park/cpp.html#learn/CR13) | [50 單元 · 48 小時 45 分](https://gary1033.github.io/codetree-park/cpp.html#path/CR13) |
| [14 高效能運算](https://gary1033.github.io/codetree-park/cpp.html#courses/compute) | 矩陣與 Eigen、平行迴圈、SIMD 指令、GPU 運算、模型推論 | 15 堂 + 5 份 | [交付支援不滿整批的雙工作者推論管線](https://gary1033.github.io/codetree-park/cpp.html#learn/CR14) | [69 單元 · 63 小時](https://gary1033.github.io/codetree-park/cpp.html#path/CR14) |
| [15 圖學與遊戲](https://gary1033.github.io/codetree-park/cpp.html#courses/graphics) | 座標與相機、光線追蹤、著色器、物理模擬、Godot 擴充 | 15 堂 + 5 份 | [做出有時間、遮擋與到站事件的月台小景](https://gary1033.github.io/codetree-park/cpp.html#learn/CR15) | [35 單元 · 32 小時 45 分](https://gary1033.github.io/codetree-park/cpp.html#path/CR15) |
| [16 跨平台開發](https://gary1033.github.io/codetree-park/cpp.html#courses/apps) | Qt 桌面、即時音訊、原生影像、網頁原生碼、行動裝置 | 15 堂 + 5 份 | [做一個按音量排序的跨平台媒體預覽器](https://gary1033.github.io/codetree-park/cpp.html#learn/CR16) | [42 單元 · 37 小時](https://gary1033.github.io/codetree-park/cpp.html#path/CR16) |
| [17 嵌入式控制](https://gary1033.github.io/codetree-park/cpp.html#courses/devices) | 按鍵去彈跳、序列通訊、即時排程、回授控制、ROS 2 節點 | 15 堂 + 5 份 | [交付有按鍵、訊框與週期回授的虛擬面板](https://gary1033.github.io/codetree-park/cpp.html#learn/CR17) | [65 單元 · 59 小時 15 分](https://gary1033.github.io/codetree-park/cpp.html#path/CR17) |
| [18 專題實作](https://gary1033.github.io/codetree-park/cpp.html#courses/project) | 可重用函式庫、系統專題 | 6 堂 + 2 份 | [發布第一版視窗統計器與可重現的驗收報告](https://gary1033.github.io/codetree-park/cpp.html#learn/CR18) | [18 單元 · 18 小時 15 分](https://gary1033.github.io/codetree-park/cpp.html#path/CR18) |

### 在自己的電腦練習 C++

解壓縮 [C++ 分級練習包](https://gary1033.github.io/codetree-park/practice/CodeTree-cpp-coursebook.zip)，在有 `check.py` 的資料夾開啟 PowerShell。每堂都有 `lesson.md`、`example.cpp`、`task.cpp`、`answer.cpp`。自動比對使用 Python 3.10 以上和 C++20 編譯器，預設為 g++。使用 Visual Studio 時，在 x64 開發人員 PowerShell 的命令末尾加上 `--compiler cl`。

```powershell
python check.py --list
python check.py C01A --example --input "4"
python check.py C01A
python check.py C01A --extra
python check.py C01D --project
python check.py C01D --answer --project
```

先修改 `01-basics/C01A/task.cpp` 再跑第三、四行。第五行檢查 `01-basics/C01D/task.cpp`，第六行檢查參考解法。原始待改檔會在部分測資失敗。也可以直接編譯單檔。練習包的 `native/README.md` 列有實作環境與所有本機專案的相對連結。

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

線上課表會在點選「下載練習包」時才取得整包檔案。下載離線網站後，六個網頁包含圖解教室和四座島的練習包。地圖、文字、程式推演、案例、自測、講義和練習包可離線使用。影片由原作者提供，點「開啟播放器」才連到 YouTube。網路、地區、影片授權或本機檔案的瀏覽器限制可能影響播放，遇到限制可用「原影片」。章節內容可獨立閱讀。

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

- 要移到其他裝置，可解壓縮 [CodeTree-Park.zip](https://gary1033.github.io/codetree-park/CodeTree-Park.zip)，把六份 HTML 留在同一個資料夾，再用瀏覽器開啟 index.html。壓縮檔只含網站與內嵌練習，學習進度請另外匯出。Obsidian 按鈕需要同名的本機筆記庫和筆記路徑。
- 網頁的任務、程式推演、自測、收藏、偏好都按課程存在本機瀏覽器中。更換瀏覽器、移動頁面或清除資料前，請在各門課的「學習進度」分別匯出 JSON。私密瀏覽或瀏覽器儲存限制可能影響保存。
- 在程式島匯入同一門課的備份會合併主線與選修的勾選、答對的輸入組合、自評熟悉標記、已排入方向、收藏及未填的答案，保留現有答案和設定。兩門分級課都會逐堂合併觀念題與改寫結果，C++ 也會合併已勾選的專題驗收項目。舊版 v2 備份即使沒有分級課欄位也能匯入。程式草稿不含在進度 JSON 內，請用編輯器的下載功能另存。程式島只接受所屬語言的進度備份，另可匯出 Markdown 留作進度快照。
- [數學進度](https://gary1033.github.io/codetree-park/math.html#progress)另用專屬的 JSON。匯入數學備份經確認後會取代目前的數學紀錄與跨島計畫，先匯出原有資料。程式島進度與編輯器草稿繼續保留。若離線單檔讀不到另一座島，可匯入 Python、C++ 或 Git 的已完成課號快照供排程，同站同瀏覽器有原始進度時優先讀取原始進度。

### 使用 Obsidian 筆記包

1. 下載 [CodeTree-Obsidian.zip](https://gary1033.github.io/codetree-park/CodeTree-Obsidian.zip)，解壓縮到新位置，在 Obsidian 中將 `CodeTree` 資料夾開成筆記庫。
2. 打開 `Python 與 C++ 精進之路/01 橫向學習地圖`。每門的 `08 橫向地圖` 內有大區總覽 Canvas、大區索引、路線指南、全站 Canvas 和先備索引。從總覽可點進各區的支線、起步先備和課堂。分級課可從 `Python/09 分級課程/00 Python 分級課程索引` 或 `C++/09 分級課程/00 C++ 分級課程索引` 開始。另有 `C++/09 分級課程/01 C++ 語法速查`，可以從課堂的行號索引點進語法說明。數學島可從「數學島/00 數學島」或「數學島/01 分支地圖」展開，區內含符號速查、練習解法和逐課講義。Git 時光島的入口是「Git 時光島/00 Git 時光島」，「01 學習地圖」串起八區講義。整包共 1,161 份 Markdown 筆記與 10 張 Canvas，含空白學習紀錄、學習單、練習包連結和自測解析。
3. 在網頁點「Obsidian」，確認目前選擇後按「在 Obsidian 開啟這份筆記」。已經有這套筆記時，展開「連到自己的筆記庫」，填入筆記庫名稱和課程資料夾相對位置。若使用完整筆記包，請保留資料夾結構以維持筆記內連結。
4. 在 Python 與 C++ 學習單的「逐行圖解與記憶體」先讀問題，點「先看前一步」預測，再打開指定停點。收合區塊附有實際紀錄中的狀態和解說。
5. 網頁與 Obsidian 各自保存進度。第一次從本機版切到線上版時，可以從本機的「學習進度」分別匯出四座島的 JSON，再到線上版各自匯入。網站不提供雲端帳號或自動同步。

## 維護與驗證

[Python 課程](src/python.psv)、[C++ 課程](src/cpp.psv)、[路線和測驗](src/pathways.py)與[教材目錄](src/resources.psv)供網站和筆記產生程式使用。[地圖繪圖程式](src/park-art.js)以 Canvas 畫出景點，並把固定地形暫存在記憶體中。[動畫時鐘](src/park.js)控制播放和暫停，[地圖互動](src/park-map.js)負責鏡頭和分支導覽。下列指令使用 Python 標準函式庫重建六份網頁、離線網站壓縮檔和九個練習包。

```powershell
python -X utf8 -B build.py
```

選修資料來自 [Python 方向](src/atlas-python.psv)、[C++ 方向](src/atlas-cpp.psv)、[作品路線](src/routes.psv)、[學科索引](src/fields.psv) 和 [延伸教材](src/explore.psv)。[起步題](src/labcontent.py) 會生成兩份選修 ZIP，嵌入各自的 HTML。[Python 自測題](src/selftest-python.psv) 與 [C++ 自測題](src/selftest-cpp.psv) 各有一題對應到每個選修，選項和答案保持固定順序。英文代號用來儲存選修進度，修改顯示名稱時請保留代號。

本機建置只寫入專案根目錄的網頁、網站壓縮檔和 `practice/` 練習包。以瀏覽器開啟 `index.html` 即可。首次產生本機筆記時可使用 `python -X utf8 -B build.py --notes`，預設輸出到 `.local/CodeTree`，遇到同名筆記就會停止。個人設定 `.codetree.local.json` 與本機產物由 Git 忽略。

已安裝兩門地圖時，執行 `python -X utf8 -B build.py --add-courses` 即可加入 Python 分級課程索引、18 份區域課表和 270 份課堂筆記。執行 `python -X utf8 -B build.py --add-cpp-courses` 可加入 C++ 索引、語法速查、18 份區域課表與 354 份課堂筆記。在已安裝的課程加入數學島可執行 `python -X utf8 -B build.py --add-math`，只新增數學島入口、16 份大區筆記、208 份課堂筆記和 1 張 Canvas。執行 `python -X utf8 -B build.py --add-git` 可加入 Git 入口、8 份分區課表、40 份課堂筆記與 1 張 Canvas。這四種模式只建立缺少的檔案，原有筆記與進度都會保留。若要閱讀新版本講義，可把最新的 Obsidian 筆記包解壓到另一個位置。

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

### 維護逐行圖解

[逐課觀察題](src/steps/guides/README.md)每列依序為課號、行號、問題、理由和新實驗。行號後可指定組別和這一行的第幾次觀察，例如 `17@1.3`。建置會對照程式、三組測資、預期輸出，以及紀錄中實際存在的行號與步驟。一般建置不執行學員草稿或重新錄製課程。

只在審閱課程範例後使用以下錄製指令。它會在本機執行指定的可信任範例，並核對標準輸出。Python 需 CPython 3.13，C++ 需 Node.js 及支援 C++20 的 g++。省略 `--only` 會涵蓋該語言全部單元。並行排序可變，錄製後請重看對應的教學停點。

```powershell
python -X utf8 -B checks/step_record.py python --only P01B --record
python -X utf8 -B checks/step_record.py cpp --only C01C --record
python -X utf8 -B checks/step_guides.py
python -X utf8 -B build.py --pages
python -X utf8 -B checks/step_invariants.py
python -X utf8 -B checks/step_interact.py
python -X utf8 -B checks/step_tour.py
python -X utf8 -B checks/step_practice.py
python -X utf8 -B checks/step_assets.py
python -X utf8 -B checks/step_ui.py --deep
python -X utf8 -B checks/step_live.py --track python --all --variants
python -X utf8 -B checks/step_live.py --track cpp --all --grouped --variants
```

[語意檢查](checks/step_invariants.py)驗證共用、複本、巢狀修改、生成器暫停、迴圈次序、資源和教材下載檔。[介面檢查](checks/step_ui.py)會走過全部紀錄，確認程式行、輸出、預測題、觀察點與不同螢幕的版面。`--deep` 逐步顯示少於 120 步的範例，較長的執行抽查五步。改用 `--every` 可在手機與桌機寬度逐一顯示所有停點。[執行檢查](checks/step_live.py)另外啟動瀏覽器內的實際引擎，比較原稿及追蹤版輸出與結束碼。可用 `--after` 和 `--until` 指定從 0 起算、含起點不含終點的區間。

[題庫檢查](checks/step_practice.py)會比對練習中的程式碼、前一步物件、解說與可跳轉的步數。[引擎下載測試](checks/step_assets.py)會模擬不完整的檔案、驗證失敗和取消下載，檢查重試時有無重複執行程式。[互動圖解教室檢查](checks/step_tour.py)涵蓋四次執行與對照範例。用 `python -X utf8 -B checks/step_preview.py --write` 可從本機建置好的網站更新上面的兩張課堂預覽。

### 維護 Git 時光島

[課程與情境](src/gitisle/course.py)定義每課起點、操作和觀察題。[模擬器](src/gitisle/engine.js)處理提交與分支，[版本鐵道](src/gitisle/railway.js)根據本機已知的提交與父子關係作圖。[小火車動畫](src/gitisle/train.js)比對操作前後的 HEAD，沿同一張圖上的 SVG 路徑移動。練習包和筆記共用[教材產生程式](src/gitisle/materials.py)。

建置兩種網站後，可用下列指令驗收。`--pages` 只重建 `docs/`。第一項檢查使用 Node.js 和 Git，在獨立的本機測試庫逐步比對檔案、暫存區、HEAD 和最後的歷史。第二項用 Playwright 操作瀏覽器，逐課檢查車站、鐵軌、觀察題、進度與跨島排程。

```powershell
python -X utf8 -B build.py
python -X utf8 -B build.py --pages
python -X utf8 -B checks/git_reference.py
python -X utf8 -B checks/git_ui.py
```

### 維護數學島

[大區與分支](src/maths/areas.psv)對應 16 份 `.ctm` 課稿。[課程編譯器](src/maths/__init__.py)核對先修、取值範圍與解答，再產生兩種語言的程式和互動格點。每個方向在[符號速查](src/maths/guides.psv)有一份延伸練習。[專題情境](src/maths/project-cases.psv)保存獨立的輸入、預期值和理由。[對照表](src/maths/bridges.txt)把程式課連回數學先修，[導讀](src/maths/readings.psv)補充延伸影音和閱讀章節。

在課稿中，以 `標題|本步理由|圖解參數|讀圖提示` 開始一個步驟。接著寫 2 至 6 行，每行用兩個空格縮排，格式為 `LaTeX|這一行的理由`。段落內的公式用 `$...$`。用 `\lvert`、`\rvert` 或 `\mid` 表示數學中的豎線，欄位分隔符號固定是 `|`。[符號對照](src/maths/symbols.psv)可按課號區分相同字形的用途。[動畫起點](src/maths/motion.psv)逐步指定要改變的參數及起始值。其他參數固定，每格都使用課堂允許的輸入。

[網頁](src/maths/proof.js)、[Obsidian](src/maths/worksheets.py) 和[練習包](src/maths/package.py)共用原稿。網頁將數學式排成可見公式並附 MathML，[KaTeX 與字型](THIRD_PARTY.md)直接內嵌，離線讀課文不需連線載入公式資源。

```powershell
python -X utf8 -B build.py --pages
python -X utf8 -B checks/math_check.py
python -X utf8 -B checks/math_grid.py
python -X utf8 -B checks/math_work.py
python -X utf8 -B checks/math_figures.py --all
python -X utf8 -B checks/math_proofs.py --widths 320 390 861 1366
python -X utf8 -B checks/math_ui.py
python -X utf8 -B checks/math_engine.py
python -X utf8 -B checks/math_check.py --run both --all
```

`math_grid.py` 比對 Python 與 C++，`math_work.py` 需要 Node.js，會重新計算每一個實驗輸入的代入步驟。`math_figures.py` 使用 Playwright 瀏覽器檢查圖形和標籤，`--all` 會逐一測試 182,429 組輸入。`math_engine.py` 用網站執行器核對各課的兩種參考程式。`math_check.py --run both --all` 會解壓並實際執行本機產生的練習程式，只在已信任的建置上使用。

`math_proofs.py` 逐課逐步核對公式來源、行間理由、符號連結、實驗數字和版面。在第一個測試寬度還會操作每一個滑桿、比較動畫的起點與終點、逐行跟讀。`math_work.py` 會同時用嚴格模式排版代入式。這些檢查涵蓋教材一致性與指定輸入的數值行為，推理的數學有效性仍需審閱。

可加 `--browser firefox` 或 `--browser webkit` 檢查數學頁操作。發佈後用 `python -X utf8 -B checks/math_proofs.py --live` 檢查線上版本。更新公開預覽時，先在最新的公開建置上執行 `python -X utf8 -B checks/math_preview.py --write`，再重新建置確保分享封面一致。

### 維護 C++ 分級課與專題

[分區原稿](src/cpp_courses/01-basics.txt)每堂以 `@@` 起頭。第一列包含課號、標題、輸入限制、欄位意義、[閱讀代號](src/cpp_courses/readings.psv)和可選的先修。B、C、D 自動接前一堂。`>>>` 和 `===` 之間放範例要改的部分，`===` 和 `<<<` 之間放參考解法。`#>` 對應分段解說，`@` 之後列出執行完這行要觀察的值，請只填沒有副作用的運算式。[解析器](src/cpp_coursebook.py)會檢查題目、先修、範例和回放是否一致。

[語法速查](src/cpp_courses/syntax.txt)依[原始範例與參考解法](src/cpp_syntax.py)標示每種寫法在該課首度出現的位置。改動程式後用 `checks/cpp_syntax_ui.py` 逐堂核對行號和解法對照。它會逐項點開說明，再把網頁列出的改動套用回原始範例，檢查能否得到完整參考解答。

[專題測資](src/cpp_courses/projects.psv)每份作品另列三組輸入、預期輸出和推導。[本機專案](src/cpp_workshops.py)使用獨立原始碼，例如 [CUDA](src/cpp_courses/native/cuda-sum.txt) 和 [C++20 交易簿](src/cpp_courses/native/portable/ledger.txt)。後者的 `!` 行記錄除錯用的檔名、修改前後片段和原因。修改範例、輸入或觀察欄位後，先檢查原始碼，再用 `python -X utf8 -B checks/cpp_course_check.py --only C01A --record` 只更新指定課號的回放。

```powershell
python -X utf8 -B checks/cpp_course_check.py --assertions --fresh --bounds
python -X utf8 -B checks/cpp_workshop_check.py
python -X utf8 -B build.py --pages
python -X utf8 -B checks/cpp_course_pack_check.py --pages --all
python -X utf8 -B checks/cpp_course_ui.py --all
python -X utf8 -B checks/cpp_syntax_ui.py
python -X utf8 -B checks/course_readings.py --cpp --pages
```

第一行驗證 1,062 組範例、1,062 組改寫解答、354 組加測、306 組專題情境與 1,062 次範例回放。`--bounds` 另以範例和解答檢查數值上下限、個別欄位超出範圍、超長字串與空白輸入。這一輪只檢查輸入處理、結束碼與錯誤訊息，演算法的輸出另依題目測資驗證。第二行在暫存目錄編譯 62 份專案的原版和刻意修改版，分別預期成功與測試失敗。其他 40 份專案按各自的說明另行驗證。在 Visual Studio 開發人員 PowerShell 可將第一行的 `--assertions` 換成 `--compiler cl`，第二行和練習包檢查則直接加上 `--compiler cl`。瀏覽器測試可用 `--area 8` 指定多執行緒區，或用 `--live --all` 檢查公開版。專題測試會重跑前三組與加測，整套共比對 3,192 次輸出，其中 408 次屬於重複檢查。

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

發布完成後，可用 `checks/math_ui.py --live`、`checks/math_engine.py --live`、`checks/pages_check.py --live`、`checks/regions_check.py --live`、`checks/trails_check.py --live`、`checks/classroom_check.py --live` 和 `checks/runner_check.py --live --all` 驗證線上版本。公開建置不載入個人設定，從教材原稿重新產生筆記包。網站使用相對連結，分享網址與筆記內的站外連結使用 [網站設定](src/site_config.py) 的 `SITE` 和 `REPO`。若另行部署，請修改這兩個值後重新建置。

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
