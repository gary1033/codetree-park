# CodeTree 練習

選擇一個練習包，下載後解壓即可在各自的目錄學習。

## Git 時光島

[下載 Git 練習包](https://gary1033.github.io/codetree-park/practice/CodeTree-git.zip)　·　[課程地圖](https://gary1033.github.io/codetree-park/git.html#map)　·　[試著合併兩條分支](https://gary1033.github.io/codetree-park/git.html#learn/G21)

解壓至其他專案以外的新資料夾。「講義」內有八區共 40 個單元，搭配網站同課號的模擬練習庫使用。要改用本機 Git，請從 `README.md` 開始，依序試做第一次提交、合併衝突、兩份本機副本同步。所有實驗都能在自己的電腦完成。

## 數學島雙語實作

[下載數學島練習包](https://gary1033.github.io/codetree-park/practice/CodeTree-math.zip)　·　[線上教學](https://gary1033.github.io/codetree-park/math.html#catalog)　·　[64 個實作專題](https://gary1033.github.io/codetree-park/math.html#projects)

解壓後進入 `CodeTree-math`。每個課號的資料夾都含 `README.md`、`cases.tsv`、兩種語言的起始程式與參考解。先從 [M40B](https://gary1033.github.io/codetree-park/math.html#learn/M40B/lab) 了解內積，修改 `M40B/starter.py` 或 `M40B/starter.cpp`。在含有 `check.py` 的目錄開啟 PowerShell。

```powershell
python check.py M40B python
python check.py M40B cpp
python check.py MR16 python --reference
python check.py MR16 cpp --compiler cl --reference
```

檢查工具需要 Python 3.10 以上。C++ 題預設使用支援 C++20 的 g++。最後一行適用於 Visual Studio 的 x64 開發人員 PowerShell。`--reference` 選用隨附的參考解，省略時檢查自己修改的 `starter`。工具會在電腦上執行程式，只執行自己信任的檔案。

每題由一行整數輸入計算一個數值。前 3 組是課堂挑戰，第 4 組是加測。專題另有 2 或 3 組情境，每組都有設計理由。相對誤差容許 5×10⁻¹⁰，絕對誤差容許 5×10⁻¹¹，任一達標即可。完整作品另請依講義記錄推導、獨立驗證及延伸分析。本機結果由自己保留，網站不會從本機讀取執行紀錄。

## C++ 分級課程

[分級課表](https://gary1033.github.io/codetree-park/cpp.html#courses)包含 84 個方向，各有入門、實作、進階和方向專題。18 個大區各有一份整合專題。可以從[第一堂](https://gary1033.github.io/codetree-park/cpp.html#learn/C01A)開始，或先選[想做的作品](https://gary1033.github.io/codetree-park/cpp.html#courses/projects)安排先修。

[下載 354 份講義和練習](https://gary1033.github.io/codetree-park/practice/CodeTree-cpp-coursebook.zip)。先讀 `01-basics/C01A/lesson.md`，修改同目錄的 `task.cpp`，在有 `check.py` 的資料夾開啟 PowerShell。自動檢查需 Python 3.10 以上與 C++20 編譯器，預設用 g++。使用 Visual Studio 時可在 x64 開發人員 PowerShell 加上 `--compiler cl`。

```powershell
python check.py C01A --example --input "4"
python check.py C01A
python check.py C01A --extra
python check.py C01D --project
python check.py C01D --answer --project
```

第四行用七組測資檢查你寫的 `01-basics/C01D/task.cpp`，第五行改測參考解。還沒改寫時失敗是預期結果。測完輸出後，依講義核對作品的三項驗收條件。

每堂 `lesson.md` 附這份範例用到的語法和解答修改位置，`syntax.md` 可查全部 180 則寫法與例子。

進入 `native/README.md` 尋找 102 份實作，也可到[本機專案目錄](https://gary1033.github.io/codetree-park/cpp.html#courses/native)依工具篩選和單獨下載。62 份附除錯挑戰。其他專案請先確認說明中的軟體、裝置和環境需求。

## Python 分級課程

[分級課表](https://gary1033.github.io/codetree-park/python.html#courses)有 84 個方向，每個方向都有入門、實作與進階，18 個大區各有一份專題。

[下載 270 份講義和練習](https://gary1033.github.io/codetree-park/practice/CodeTree-python-coursebook.zip)。在解壓後含有 `check.py` 的資料夾開啟 PowerShell。先讀 `01-basics/P01A/lesson.md`，跑過範例後編輯同目錄的 `task.py`。加測會多給一筆新輸入和推導。

```powershell
python check.py P01A --example
python check.py P01A
python check.py P01A --extra
```

[延伸作品與除錯練習](https://gary1033.github.io/codetree-park/practice/CodeTree-python-projects.zip)另附安裝說明與試跑方式。

## 24 章主線

- [Python 練習包](https://gary1033.github.io/codetree-park/practice/CodeTree-python.zip) · [說明](python/README.md)
- [C++ 練習包](https://gary1033.github.io/codetree-park/practice/CodeTree-cpp.zip) · [說明](cpp/README.md)

兩個主線壓縮檔都已附上 data 中的練習資料，原始碼與環境說明依課程分開。第一個 `snapshot` 函式是待完成的練習，`--check` 初次執行預期會失敗。

## 選修起步題

- [Python 選修練習包](https://gary1033.github.io/codetree-park/practice/CodeTree-python-electives.zip)
- [C++ 選修練習包](https://gary1033.github.io/codetree-park/practice/CodeTree-cpp-electives.zip)

每一包有 12 題，每題附 5 項本機檢查與一份參考解。先讀包內說明，完成自己的版本後再打開 `answers`。
