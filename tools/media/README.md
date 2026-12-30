# 教學影片來源

逐行圖解和數學島影片由這裡的 Python 腳本與 HTML 範本產生。在專案根目錄執行下列 PowerShell 指令。需要 Python、Playwright 和 Chromium。輸出 MP4 時另需 Python 套件 `imageio-ffmpeg`。

## 驗證與預覽

使用 `--check` 在記憶體中檢查畫面，保留既有輸出。

~~~powershell
python -B -X utf8 tools/media/steps/film.py --check
python -B -X utf8 tools/media/math/film.py --check
~~~

移除 `--check` 可產生預覽圖與章節資料。改用 `--render` 可輸出完整影片。

~~~powershell
python -B -X utf8 tools/media/steps/film.py --render
python -B -X utf8 tools/media/math/film.py --render
~~~

- 逐行圖解的輸出位於 `.artifacts/media/steps/`，影片名稱為 `code-steps.mp4`。
- 數學島的輸出位於 `.artifacts/media/math/`，影片名稱為 `math-study.mp4`。畫面取自 `docs/math.html`。

產物由 Git 忽略。腳本不會更新 `preview/` 內已發布的影片。

## 更新逐行教案

逐行圖解使用本機 `docs/python.html` 與 `docs/cpp.html` 的 P01B、C01C 課程和執行引擎。缺少 `.artifacts/media/steps/lesson.json` 時，影片腳本會自動擷取四組執行紀錄。檢查模式只在記憶體中使用這些資料。

更新課程網頁後，可重新擷取紀錄並與既有 JSON 比對。

~~~powershell
python -B -X utf8 tools/media/steps/getfilm.py --check
~~~

若要依據目前課程覆寫 `lesson.json`，執行 `python -B -X utf8 tools/media/steps/getfilm.py`。接著重新驗證影片。
