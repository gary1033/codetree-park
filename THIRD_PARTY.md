# CodeTree 網頁執行環境

課堂在第一次執行時從同站取得所需的壓縮檔，並比對 [下載大小與 SHA-256](src/runtime/assets.json)。程式碼和標準輸入透過瀏覽器的 MessageChannel 傳入 Worker。快取只有公開的引擎檔，草稿則依章節存在當地瀏覽器。完整授權見 [執行引擎](docs/engine/NOTICES.txt) 和 [編輯器](docs/engine/editor-LICENSE.txt)。

## 編輯器

[CodeMirror 6](https://codemirror.net/) 及 [Lezer](https://lezer.codemirror.net/) 提供語法上色、行號、鍵盤編輯與搜尋。相關 MIT 授權附在每份課程頁與離線包中。網站直接使用已建置的 [編輯器](src/runtime/editor.min.js)。只有修改編輯器時需要 Node.js 及 npm。

```powershell
npm.cmd ci --prefix tools/editor --ignore-scripts --no-audit --no-fund
npm.cmd run build --prefix tools/editor
```

## Python

- [CPython 3.13.18](https://www.python.org/downloads/release/python-31318/) 依 PSF 授權散布。[建置程式](tools/python-wasm/compile.py) 以 [Emscripten 3.1.74](https://github.com/emscripten-core/emscripten/tree/3.1.74) 編譯單執行緒版和多執行緒版，連結 [SQLite 3.55.0](https://www.sqlite.org/2026/sqlite-amalgamation-3550000.zip) 與 [zlib 1.3.2](https://zlib.net/fossils/zlib-1.3.2.tar.gz)。
- [封裝程式](tools/python-wasm/package.py) 移除測試、圖形桌面、安裝工具等模組，保留 `concurrent.futures.thread` 和 SQLite。因瀏覽器沒有本機 socket pair，`asyncio` 的內部喚醒通道改用 `os.pipe()`。JavaScript 載入器停用 WebSocket。每次使用全新的記憶體檔案系統執行單一腳本。
- 在已啟動 Docker 的環境執行下列命令可建置比對檔案。腳本會抓取有固定雜湊的原始碼與固定映像，編譯階段停用容器網路。輸出保留在 `.checks/python-sdk/`，不覆蓋已部署的檔案。以 Windows、Python 3.13 及 Linux amd64 容器驗證。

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
