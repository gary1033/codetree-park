# 專案目錄與本機工具

網站、教材和可重用的維護工具跟著 Git 走。測試暫存、開發環境與歷史資料分開放在專案根目錄，避免把本機資料一起發布。

## 目錄用途

| 位置 | 用途 | Git |
| --- | --- | --- |
| `src/`、`build.py`、`practice/` | 課程來源、建置程式、練習原始檔 | 追蹤，排除本機生成的練習包 |
| `checks/`、`tools/` | 測試、編譯、教案和影片工具、環境版本清單 | 追蹤，排除安裝產物 |
| `docs/`、`preview/` | GitHub Pages 發布檔、共用的 `docs/reader/` 教材和正式展示素材 | 追蹤 |
| 根目錄 HTML、`practice/CodeTree-*.zip` | 本機課堂、教材圖書館入口和各課練習包 | 忽略，保留使用中的檔案 |
| `.checks/` | 練習及離線驗收的暫存目錄 | 忽略 |
| `.cache/` | C++ 編譯、逐行追蹤快取、測試瀏覽器 | 忽略 |
| `.envs/` | Python 環境、Python SDK、第三方工具與授權來源 | 忽略 |
| `.artifacts/` | 測試報表、截圖、錄影、教案與影片預覽 | 忽略 |
| `.archive/` | 歷史備份、筆記草稿、早期版本快照和開發原稿 | 忽略，請另行備份 |
| `.codetree.local.json`、`.local/` | 個人設定與本機筆記位置 | 忽略 |

清理前先結束測試與編譯。可優先清理 `.cache/cxx/` 的 `.exe`、`.obj` 和 `.cache/trace-record/` 的 `.exe`、`.gch`。缺少這些檔案時，下一次測試會重新編譯。保留瀏覽器、已安裝套件、原始碼與錄影。`git clean -fdx` 會清除 Git 忽略的資料，可能連個人設定、歷史備份與本機環境一併移除。

`.archive/history/` 收納舊的 `.history/`，`.archive/offline/` 存放先前的網站驗收快照。`.archive/workbench/` 保留過去的實驗程式與素材，部分腳本依賴舊目錄或會寫入筆記，僅作歷史參考。日常工作請使用 `checks/` 與 `tools/` 內的版本。

## 執行與驗證

下列 PowerShell 指令從專案根目錄執行。先安裝相應的工具。瀏覽器測試需要 Python Playwright 和對應的瀏覽器，C++ 驗證需要支援 C++20 的 g++，逐行錄製還需要 Node.js。

### 教材圖書館與本機預覽

[教材圖書館](https://gary1033.github.io/codetree-park/reader.html)收錄十一座島與跨島導覽，共 1,507 份講義和 17 張互動地圖。公開建置從[課程原稿](../src/notes.py)、補充導讀和數學課表產生 `docs/reader/*.js`。選島時讀取相應目錄，開啟講義時載入所屬章節。

~~~powershell
python -B -X utf8 build.py --pages
python -B -X utf8 build.py
~~~

直接用瀏覽器開啟根目錄的 `index.html` 或 `reader.html`。本機入口沿用 `docs/reader/`，請保留目錄結構。更新內容時修改[編譯程式](../src/reader/publish.py)所引用的原稿，然後依上述順序重建。各課練習包仍位於 `practice/` 與 `docs/practice/`。

勾選紀錄、收藏和個人筆記存於瀏覽器。開啟「我的筆記」，可按「匯出 JSON」備份，或按「合併備份」匯入。`build.py --notes` 或 `--add-*` 是另外匯出本機筆記的選用指令，正常建置和閱讀都不需要執行。

### 測試與預覽

~~~powershell
# 驗證教材轉換、公開版、本機版及各島實驗
python -B -X utf8 checks/reader_markdown.py
python -B -X utf8 checks/reader_ui.py
python -B -X utf8 checks/pages_check.py
python -B -X utf8 checks/portable_check.py
python -B -X utf8 checks/studios_check.py
python -B -X utf8 checks/studios_offline.py --root docs

# 單獨預覽實作島，寫入 .artifacts/studios/local/
python -B -X utf8 tools/build_studio.py sql cpu

# 查閱正式課程封包，星號表示首組輸入未停在該行
python -B -X utf8 tools/step_listing.py python P01B
python -B -X utf8 tools/step_listing.py cpp 01

# 驗證一課，並在 Windows 反覆執行剛編譯的逐行範例
python -B -X utf8 checks/cpp_course_check.py --only C01A
python -B -X utf8 checks/step_record.py cpp --only C01A
python -B -X utf8 tools/step_repeat.py 3 C01A
~~~

- `portable_check.py` 直接讀取已建好的根目錄網頁，在離線瀏覽器檢查課堂與練習包。`studios_offline.py` 會在獨立暫存目錄解壓課程實驗室，結束後清除該次建立的副本。
- 完整逐行測試可執行 `python -B -X utf8 checks/step_batches.py cpp ui`。第一個參數可選 `python` 或 `cpp`，第二個可選 `ui` 或 `live`。每次建立獨立的 `.artifacts/visual/batches/` 子目錄。用 `python -B -X utf8 checks/step_batches_audit.py <報表子目錄>` 核對批次完整性。
- [影片製作與檢查](media/README.md)使用本機的公開版教材，預覽輸出到 `.artifacts/media/`。
- Python WebAssembly 建置使用 [build.ps1](python-wasm/build.ps1)。原始碼與建置目錄位於 `.envs/python-sdk/`，詳見[第三方授權與重建說明](../THIRD_PARTY.md)。

## Windows 開發環境

[課程套件](environments/requirements-lessons.txt)與 [Blender 套件](environments/requirements-blender.txt)記錄 Windows x64、CPython 3.13 的已安裝版本，包含間接依賴。這些清單供比對與重建使用，未包含套件檔、完整下載來源或瀏覽器執行檔。既有環境可以直接檢查。

~~~powershell
.\.envs\lessons-env\Scripts\python.exe -B -m pip check
.\.envs\blender-env\Scripts\python.exe -B -m pip check
~~~

在全新專案建立環境時，分別用 `py -3.13 -m venv .envs/lessons-env` 和 `py -3.13 -m venv .envs/blender-env`，再用各自的 Python 執行 `-m pip install -r` 搭配相應清單。搬移虛擬環境後，應重新驗證啟動路徑與套件。若需改用專案內的 Firefox 或 WebKit，可只在該次測試設定瀏覽器位置。

~~~powershell
$previous = $env:PLAYWRIGHT_BROWSERS_PATH
try {
    $env:PLAYWRIGHT_BROWSERS_PATH = (Resolve-Path -LiteralPath .cache/browsers).Path
    python -B -X utf8 checks/git_ui.py --browser firefox --only motion
} finally {
    $env:PLAYWRIGHT_BROWSERS_PATH = $previous
}
~~~

`checks/python_kit_check.py` 會將公開版 Python 專案包解壓到暫存目錄，使用兩套環境驗證 82 個程式。P09 會另建暫存環境並呼叫 pip 安裝範例，可能需要網路。若只想驗證視窗與遊戲，可用課程環境分別執行 `checks/python_kit_gui.py` 和 `checks/python_kit_game.py`。
