# Git 時光島練習包

「講義」收錄 8 區共 40 個單元，每課從網站同課號的情境開始。網頁中的 C1、C2 是教學編號，本機 Git 會顯示真正的提交識別碼。練習站的 `../park.git` 只在模擬情境或下方實驗三建立後才存在。

## 實驗一　用真實 Git 建立本機版本

將練習包解壓縮到專案以外的新資料夾。用 PowerShell 在解壓後的根目錄執行。確認 `park` 裡只有範例的兩個文字檔，並且尚未有 `.git`。使用支援 `git init -b`、`switch` 和 `restore` 的 Git。若查不到 Git，請參考 [Git 下載頁](https://git-scm.com/downloads)。

~~~powershell
git --version
Set-Location -LiteralPath .\park
Get-ChildItem -Force
git init -b main
git config --local user.name "Park Student"
git config --local user.email "student@example.invalid"
git status --short
git add park.txt time.txt
git diff --staged
git commit -m "建立園區簡介和開園時間"
git log --oneline
~~~

上面使用練習署名，僅寫入這個練習庫。正式專案請使用團隊認可的作者資料。若檢查結果不符，先停下來確認資料夾。成功時應只有一筆提交，兩個檔案都在其中。

## 實驗二　兩條分支修改同一行

沿用實驗一的 `park` 資料夾。每個指令區塊之間都要自己存檔。

1. 執行 `git switch -c gate`，用文字編輯器把 `park.txt` 的唯一一行改成「星光樂園 北門入園」，儲存為 UTF-8。
2. 執行下列命令，回到主線後重新開啟 `park.txt`，確認原本的簡介回來了。

~~~powershell
git add park.txt
git commit -m "標記入口"
git switch main
~~~

3. 在主線把同一行改成「星光樂園 週一休園」，儲存後執行下列命令。預期合併會因同一行衝突而停下來。

~~~powershell
git add park.txt
git commit -m "公告休園日"
git merge gate
git status --short
~~~

4. 重新載入檔案，找到兩邊的文字。把整份內容整理成「星光樂園 北門入園 週一休園」一行，移除所有衝突標記。檢查內容正確後再提交。

~~~powershell
git add park.txt
git diff --staged
git commit -m "整合入口與休園公告"
git log --oneline --graph --all --decorate
git show HEAD:park.txt
~~~

核對兩個父提交與一行完整公告。若要放棄尚未完成的合併，先確認開始時目錄乾淨且現在的編輯不需保留，再在練習庫使用 `git merge --abort`。

## 實驗三　兩份本機副本

回到解壓根目錄，確認 `park.git`、`desk`、`visitor` 三個名稱尚未使用。以下命令只建立本機資料夾。在推送前檢查 `git remote -v`，兩行應該都指向剛建立的本機 `park.git`。如有任何其他位置，請先停止。

~~~powershell
Set-Location -LiteralPath ..
git clone --bare .\park .\park.git
git clone .\park.git .\desk
git clone .\park.git .\visitor
git -C desk config --local user.name "Park Desk"
git -C desk config --local user.email "desk@example.invalid"
git -C desk remote -v
~~~

在編輯器把 `desk/time.txt` 改成 `10:00`。確認遠端為自己的本機副本後執行。

~~~powershell
git -C desk add time.txt
git -C desk commit -m "延後一小時開園"
git -C desk push origin main
git -C visitor fetch origin
git -C visitor diff main origin/main
git -C visitor show HEAD:time.txt
git -C visitor merge --ff-only origin/main
git -C visitor show HEAD:time.txt
~~~

比較兩次 `show`。抓取後仍是九點，整合後才變成十點。整套實驗無須建立線上倉庫或登入任何帳號。

延伸閱讀可查閱 [Git 官方入門](https://git-scm.com/docs/gittutorial)、[合併](https://git-scm.com/docs/git-merge)、[抓取](https://git-scm.com/docs/git-fetch)和[推送](https://git-scm.com/docs/git-push)。
