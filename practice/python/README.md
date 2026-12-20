# Python 練習包

建議使用 Python 3.13。解壓後在這一層開啟 PowerShell。P01 只使用標準函式庫。

## P01　物件、別名與複製

先預測三行的輸出，觀察 b 改動了哪一層物件。

```powershell
python --version
python .\week01.py
python .\week01.py --check
```

檢查預期會先失敗。修正 snapshot 裡面的 TODO，再跑一次 --check，通過 5 例後自行加入兩列共用同一物件的反例。目標是快照中的每列都可以獨立修改。

## P06、P10、P18–20　測試紀錄

兩個 .tsv 都是虛構的測試結果，UTF-8、LF 換行，欄位用一個 Tab 隔開，不含引號和跳脫。首列為欄名。每行必須恰好四欄。

- id 為正整數（ASCII 十進位，1 至 1000000，無前導零）。僅保留同一 ID 第一筆合法紀錄。
- case 為非空的小寫英文字母字串。
- status 只接受 PASS 或 FAIL，大小寫必須相同。
- ms 為 1 到 6 位 ASCII 數字，允許前導零，空字串與負數無效。
- 先驗證欄位，再做重複檢查。首列不計入資料總數。

events.tsv 有 12 筆紀錄，5 筆失敗。依失敗次數降冪、同分按名稱升冪，結果是 login 2、search 2、save 1。dirty.tsv 額外含 4 筆不合規格紀錄。清理後的資料應與 events.tsv 一致。

需要較大資料時可執行下列命令。輸出路徑須尚未存在，重跑時請用另一個檔名。

```powershell
python .\generate.py 1000 --seed 42 --out small.tsv
python .\generate.py 10000 --seed 42 --out medium.tsv
python .\generate.py 100000 --seed 42 --out large.tsv
```

## P19–22　資料分析環境

以獨立環境安裝資料科學套件。直接執行該環境的 Python，無須調整 PowerShell 執行原則。

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install pandas numpy matplotlib scikit-learn
.\.venv\Scripts\python.exe -m pip freeze
```

P21 與 P22改用 scikit-learn 內建的 Iris。測試紀錄只用來練習統計，樣本太少，不適合宣稱能預測真實故障。
