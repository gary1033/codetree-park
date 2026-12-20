# C++ 練習包

建議使用 g++ 13 或更新版本，編譯標準選 C++20。解壓後在這一層開啟 PowerShell。C01 只需編譯器及標準函式庫。

## C01　值、參考與複製

先預測兩行的輸出。改動原始檔後需要重新編譯。

```powershell
g++ --version
g++ -std=c++20 -Wall -Wextra -g .\week01.cpp -o .\week01.exe
.\week01.exe
.\week01.exe --check
```

snapshot 還沒有實作，第一次檢查預期會失敗。補完 TODO，重新編譯，再檢查 5 個案例。說明為什麼回傳的資料可以獨立修改。

## C06、C10、C18–19　測試紀錄

兩個 .tsv 都是虛構的測試結果，UTF-8、LF 換行，欄位用一個 Tab 隔開，不含引號和跳脫。首列為欄名。每行必須恰好四欄。

- id 為正整數（ASCII 十進位，1 至 1000000，無前導零）。僅保留同一 ID 第一筆合法紀錄。
- case 為非空的小寫英文字母字串。
- status 只接受 PASS 或 FAIL，大小寫必須相同。
- ms 為 1 到 6 位 ASCII 數字，允許前導零，空字串與負數無效。
- 先驗證欄位，再做重複檢查。首列不計入資料總數。

events.tsv 有 12 筆紀錄，5 筆失敗。依失敗次數降冪、同分按名稱升冪，結果是 login 2、search 2、save 1。dirty.tsv 額外含 4 筆不合規格紀錄。清理後的資料應與 events.tsv 一致。

需要較大資料時，先編譯產生器。固定種子 42，同樣的筆數可以重現結果。使用尚未存在的輸出檔名。

```powershell
g++ -std=c++20 -Wall -Wextra -O2 .\generate.cpp -o .\generate.exe
.\generate.exe 1000 small.tsv
.\generate.exe 10000 medium.tsv
.\generate.exe 100000 large.tsv
```

## C21–22　向量搜尋

points.tsv 是另一份獨立的座標檔。第一列為 id、x、y，以 Tab 分隔，id 是唯一英文字母。以原點查詢時 A 的平方距離為 0，B、C、D 均為 1，同距離依字母排序。

## C09、C23–24　建置與測試

以下命令供你寫好 CMakeLists.txt 並註冊測試後使用。需已安裝 CMake 和 Ninja。

```powershell
cmake -S . -B build -G Ninja -DCMAKE_CXX_COMPILER=g++
cmake --build build
ctest --test-dir build --output-on-failure --no-tests=error
```
