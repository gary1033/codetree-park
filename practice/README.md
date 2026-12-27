# CodeTree 練習

選擇一個練習包，下載後解壓即可在各自的目錄學習。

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
