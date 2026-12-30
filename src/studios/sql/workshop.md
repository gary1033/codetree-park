先在「講義」裡選一課，再從「練習」開啟同課號的 SQL。需要時才看「參考」。網站內建 SQLite，可以不安裝程式直接操作。

如果電腦已有 SQLite 命令列工具，在解壓後的資料夾開啟 PowerShell，逐行輸入下列內容。第一行啟動 SQLite，後面三行在 SQLite 提示符號輸入。

~~~text
sqlite3 :memory:
.read 建表/平日.sql
.headers on
.read 練習/S01.sql
~~~

把練習檔另存副本，加上 price 欄位，再用 .read 讀取副本。輸入 .quit 離開。每換一天或重試寫入題，請用新的記憶體資料庫重新開始。三組資料各自獨立，請別把建表檔套用到實際資料庫。

三張表透過編號連接。rides 一列是一座設施，wait 是等待分鐘。guests 一列是一位遊客，points 是點數。sales 一列是一筆訂單，guest_id 和 ride_id 分別對應遊客和設施，qty 才是張數。同一天假設票價固定。

練習時比對欄位、列數、排序與缺值。S26 至 S35 要再檢查原表是否只改動預期的紀錄。S28 與 S29 可嘗試不合法的輸入。S31 至 S35 可以在指令之間插入 SELECT * FROM guests ORDER BY id; 檢視交易各階段。
