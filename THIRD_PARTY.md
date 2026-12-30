# CodeTree 網頁執行環境

課堂在第一次執行時從同站取得所需的壓縮檔，並比對 [下載大小與 SHA-256](src/runtime/assets.json)。程式碼和標準輸入透過瀏覽器的 MessageChannel 傳入 Worker。快取只有公開的引擎檔，草稿則依章節存在當地瀏覽器。完整授權見 [執行引擎](docs/engine/NOTICES.txt) 和 [編輯器](docs/engine/editor-LICENSE.txt)。

## SQL 與 Web 教室

SQL 與 Web 教室在建置時內嵌以下元件。離線包和公開版使用相同來源，兩者都無須從外站載入程式。每個教室的說明區保留相應的授權文字。

| 元件 | 用途及授權 | 建置時核對 |
| --- | --- | --- |
| [sql.js 1.17.0](https://www.npmjs.com/package/sql.js/v/1.17.0) | [JavaScript 載入器](src/runtime/sqljs/sql-wasm.js)及 [WebAssembly](src/runtime/sqljs/sql-wasm.wasm) 在 Worker 內執行記憶體資料庫。[MIT 授權](src/runtime/sqljs/LICENSE) | [SQL 建置模組](src/studios/sql/__init__.py)比對兩個原始檔的 SHA-256。 |
| [Acorn 8.19.2](https://www.npmjs.com/package/acorn/v/8.19.2) | [JavaScript 解析器](src/runtime/acorn/acorn.js)在獨立預覽畫面檢查教學語法與變數初始值。[MIT 授權](src/runtime/acorn/LICENSE) | [Web 建置模組](src/studios/web/__init__.py)比對原始檔的 SHA-256。 |

重取固定版本時，在空白工作目錄執行下列 PowerShell 指令。分別比對套件壓縮檔的完整性，再從各自的 `package/dist` 取出同名檔案、從 `package` 取出 LICENSE。

```powershell
npm.cmd pack sql.js@1.17.0 --ignore-scripts
npm.cmd pack acorn@8.19.2 --ignore-scripts
```

- sql.js 1.17.0　`sha512-HNdo5+2eSTEm7iLcfXUd2mjZX3Oe+5mJ0uDgIpirS7gSLHhZIw9kWDWxNcDVeFGEIBxJlkgo525g0CZJoH8GgA==`
- Acorn 8.19.2　`sha512-UlXz1bm+5jr58+6wbIbp2doUeFW8j+aQzLQjdP5o3jymYJ4GzQcYgqEKrMXG+4GSaQ3UB6pF6TmtxQwLmLq6gA==`

## 數學公式

[KaTeX 0.19.4](https://www.npmjs.com/package/katex/v/0.19.4) 的壓縮 JavaScript、CSS 及 20 個 WOFF2 字型存放在 [src/runtime/katex](src/runtime/katex)。[建置程式](src/maths/typesetting.py)把字型改以資料網址內嵌，並在數學頁保留 [MIT 授權](src/runtime/katex/LICENSE) 與 [SIL Open Font License 1.1 和字型版權聲明](src/runtime/katex/fonts/OFL.txt)。可對照[字型授權說明](https://github.com/KaTeX/KaTeX/issues/339)與 [SIL OFL 全文](https://openfontlicense.org/documents/OFL.txt)。

[瀏覽器端](https://katex.org/docs/browser)只排版本專案撰寫的公式。[課程設定](src/maths/proof.js)使用 [HTML 與 MathML 雙輸出](https://katex.org/docs/options)，啟用嚴格模式，關閉信任外部資源。讀者的筆記、程式與輸入不送入公式解析器。

更新時可用 `npm.cmd pack katex@0.19.4 --ignore-scripts` 取得原始套件。這一版 npm 壓縮檔的完整性值是 `sha512-A6BFAST8DIJsneMOcyX59AYfUi7CMul1Mr37YVBLGtXNaSvhY0LBLZPffzlrLtWz2eAtV2DYrR6RkK1rvq2aXw==`。核對 `package/dist` 下的同名字型和兩個壓縮檔、套件根目錄的 LICENSE 與字型授權後，再重新建置並測試離線開啟。

## 程式逐行圖解

C++ 課堂的 [語法分析器檔案](src/steps/parser)來自 [web-tree-sitter 0.25.10](https://www.npmjs.com/package/web-tree-sitter/v/0.25.10) 和 [tree-sitter-cpp 0.23.4](https://www.npmjs.com/package/tree-sitter-cpp/v/0.23.4)。前者提供 JavaScript 和 WebAssembly，後者提供 C++ 文法。三個檔案以 gzip 壓縮後連同兩份 [MIT 授權](src/steps/parser/web-tree-sitter-LICENSE.txt)和[文法授權](src/steps/parser/tree-sitter-cpp-LICENSE.txt)內嵌於 C++ 頁及離線包。自訂圖解在瀏覽器中的 Worker 分析語法。Python 使用內建的追蹤介面。

在空白工作目錄用下列指令取得指定版本，分開解壓兩個套件。先核對壓縮包的 SHA-512，再核對原始檔和 LICENSE。套件內的 `tree-sitter.js`、`tree-sitter.wasm` 和 `tree-sitter-cpp.wasm` 僅作壓縮，解壓後的大小、SHA-256、授權及網頁內容由 [step_invariants.py](checks/step_invariants.py) 檢查。

```powershell
npm.cmd pack web-tree-sitter@0.25.10 --ignore-scripts
npm.cmd pack tree-sitter-cpp@0.23.4 --ignore-scripts
```

| 套件 | npm integrity |
| --- | --- |
| web-tree-sitter | `sha512-Y09sF44/13XvgVKgO2cNDw5rGk6s26MgoZPXLESvMXeefBf7i6/73eFurre0IsTW6E14Y0ArIzhUMmjoc7xyzA==` |
| tree-sitter-cpp | `sha512-qR5qUDyhZ5jJ6V8/umiBxokRbe89bCGmcq/dk94wI4kN86qfdV8k0GHIUEKaqWgcu42wKal5E97LKpLeVW8sKw==` |

## 編輯器

[CodeMirror 6](https://codemirror.net/) 及 [Lezer](https://lezer.codemirror.net/) 提供語法上色、行號、鍵盤編輯與搜尋。相關 MIT 授權附在每份課程頁與離線包中。網站直接使用已建置的 [編輯器](src/runtime/editor.min.js)。只有修改編輯器時需要 Node.js 及 npm。

```powershell
npm.cmd ci --prefix tools/editor --ignore-scripts --no-audit --no-fund
npm.cmd run build --prefix tools/editor
```

## Python

- [CPython 3.13.18](https://www.python.org/downloads/release/python-31318/) 依 PSF 授權散布。[建置程式](tools/python-wasm/compile.py) 以 [Emscripten 3.1.74](https://github.com/emscripten-core/emscripten/tree/3.1.74) 編譯單執行緒版和多執行緒版，連結 [SQLite 3.55.0](https://www.sqlite.org/2026/sqlite-amalgamation-3550000.zip) 與 [zlib 1.3.2](https://zlib.net/fossils/zlib-1.3.2.tar.gz)。
- [封裝程式](tools/python-wasm/package.py) 移除測試、圖形桌面、安裝工具等模組，保留 `concurrent.futures.thread` 和 SQLite。因瀏覽器沒有本機 socket pair，`asyncio` 的內部喚醒通道改用 `os.pipe()`。JavaScript 載入器停用 WebSocket。每次使用全新的記憶體檔案系統執行單一腳本。
- 在已啟動 Docker 的環境執行下列命令可建置比對檔案。腳本會抓取有固定雜湊的原始碼與固定映像，編譯階段停用容器網路。輸出保留在 `.envs/python-sdk/`，不覆蓋已部署的檔案。以 Windows、Python 3.13 及 Linux amd64 容器驗證。

```powershell
.\tools\python-wasm\build.ps1
```

## C++20

- [CppPlaygroundSelfHosted](https://github.com/simfeo/CppPlaygroundSelfHosted/tree/0f052b37a5735a2f250e4bf0598331125bb50b1f) 的 [MIT 授權](src/runtime/WASI-LICENSE.txt) 涵蓋其 WASI 實作、解包器、編譯設定與例外回報流程。`docs/engine/` 的 `clang.wasm.gz`、`wasm-ld.wasm.gz` 和 `sysroot.tar.gz` 取自該版本的 [dist/vendor](https://github.com/simfeo/CppPlaygroundSelfHosted/tree/0f052b37a5735a2f250e4bf0598331125bb50b1f/dist/vendor)，以原檔散布。
- 工具鏈使用 [LLVM 23.1.1](https://github.com/llvm/llvm-project/tree/llvmorg-23.1.1) 和 [WASI SDK 33](https://github.com/WebAssembly/wasi-sdk/tree/wasi-sdk-33)。重建方式與補丁見[上游的 toolchain 目錄](https://github.com/simfeo/CppPlaygroundSelfHosted/tree/0f052b37a5735a2f250e4bf0598331125bb50b1f/tools/toolchain)。LLVM 專案採 Apache 2.0 附 LLVM 例外條款。WASI libc 與其元件的個別條款收錄於執行引擎授權檔。
- [本專案的編譯與執行流程](src/runtime/cpp.js) 將 Clang、連結器和編譯產物的執行分開，單獨接收標準輸出與錯誤訊息。WASI 主機加入分段 UTF-8 解碼和寫入上限。相同程式再次換測資可重用編譯結果，離開章節就捨棄該程式。

## 瀏覽器隔離與更新

[程式執行頁](src/runtime/session.html) 禁止連外。需要多執行緒時才註冊 [Service Worker](src/runtime/threads.js)，只有執行頁與主動選擇 `?threads=1` 的課堂導覽會附加隔離標頭。支援 [Document Isolation Policy](https://developer.chrome.com/blog/document-isolation-policy) 的瀏覽器可只隔離執行頁。相容模式使用 COOP / COEP，影音可另開一般模式。連結只會載入編輯器，執行必須由讀者主動觸發。

升級二進位檔時，先確認上游版本與授權，再更新雜湊清單。用 `python -X utf8 -B build.py --pages` 重建兩門課，依序執行 `checks/pages_check.py` 與 `checks/runner_check.py --all`。若原始檔輸出不再相同，應先釐清語意或平台差異。
