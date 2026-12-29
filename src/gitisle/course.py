"""Git 時光島. Each independent exercise starts with replayable, local teaching data."""
import re

AREAS = [
    ('起點車站', '第一次提交', '把一份園區簡介放進版本庫，留下能回頭查看的第一版。', 'factory'),
    ('快照工坊', '選擇提交內容', '同一個檔案可以同時有三個版本。練習只交出準備好的內容。', 'mill'),
    ('歷史鐘樓', '追查與還原', '沿著提交紀錄找出開園時間的變動，取回一份舊檔。', 'clock'),
    ('分支鐵道', '分支與切換', '開一條支線試寫新路線，確認沒問題再讓主線跟上。', 'coaster'),
    ('合流廣場', '合併與衝突', '看兩條歷史怎麼接在一起。遇到同一行的衝突，親自整理出最終版。', 'wheel'),
    ('協作港口', '遠端協作', '用本機和模擬的隊友倉庫練習同步、推送與處理拒絕。', 'crane'),
    ('救援基地', '修正與暫存工作', '分清楚還沒提交、只在本機和已經分享的錯誤，選擇合適的修法。', 'bot'),
    ('發版燈塔', '整理與發布', '挑選修正、整理個人分支，用標籤指出團隊要交付的版本。', 'beacon'),
]


def edit(file, text):
    return dict(file=file, text=text)


def peer(file, text):
    return dict(peer=file, text=text)


# These are text editor actions and real Git command forms, never a shell script.
INIT = 'git init -b main'
STATUS = 'git status'
SHORT = 'git status --short'
STAGED = 'git diff --staged'
LOG = 'git log --oneline'
GRAPH = 'git log --oneline --graph --all'
ADD = 'git add park.txt'
SAVE = 'git commit -m "新增樂園簡介"'
CLONE = 'git clone ../park.git .'
PUSH = 'git push origin main'
FETCH = 'git fetch origin'
FIRST = edit('park.txt', '星光樂園')
TIME = edit('time.txt', '09:00')
LATER = edit('time.txt', '10:00')
ROUTE = edit('map.txt', '北門到鐘樓')
GATE = edit('park.txt', '星光樂園 北門入園')
NOTE = edit('note.txt', '票價待確認')
ALERT = edit('park.txt', '星光樂園 週一休園')
FINAL = edit('park.txt', '星光樂園 北門入園 週一休園')
START = [FIRST, INIT]
TRACKED = [*START, ADD, SAVE]
PARK = [*TRACKED, TIME, 'git add time.txt', 'git commit -m "早上九點開園"']
HISTORY = [*PARK, LATER, 'git add time.txt', 'git commit -m "開園延後一小時"']
PATH = ['git switch -c tour', ROUTE, 'git add map.txt', 'git commit -m "新增鐘樓路線"']
TOUR = [*PARK, *PATH, 'git switch main']
UPDATE = [LATER, 'git add time.txt', 'git commit -m "更新時間"']
BOTH = [*TOUR, *UPDATE]
SPLIT = [*TRACKED, 'git switch -c gate', GATE, ADD, 'git commit -m "標示北門"',
         'git switch main', ALERT, ADD, 'git commit -m "標示休園日"']
MERGE = 'git merge gate'
SYNC = [CLONE, peer('time.txt', '10:00')]
LOCAL = [GATE, ADD, 'git commit -m "新增入口"']
CONFLICT = [*SPLIT, MERGE]
SCENES = {
    'blank': [], 'start': [FIRST], 'untracked': START, 'added': [*START, ADD],
    'first': TRACKED, 'dirty': [*TRACKED, GATE], 'twice': [*TRACKED, GATE, ADD, ALERT],
    'logfile': [*TRACKED, edit('run.log', 'debug')],
    'tracked-log': [*TRACKED, edit('run.log', 'debug'), 'git add run.log',
                    'git commit -m "不小心加入紀錄"', edit('.gitignore', '*.log')],
    'new': [FIRST, NOTE], 'pair': [*PARK, GATE, LATER], 'park': PARK,
    'history': HISTORY, 'tour': TOUR, 'tour-tip': [*PARK, *PATH],
    'diverged': BOTH, 'split': SPLIT, 'conflict': CONFLICT,
    'online': [CLONE], 'behind': SYNC, 'rejected': [*SYNC, *LOCAL],
    'work': [*PARK, GATE], 'typo': [*TRACKED, TIME, 'git add time.txt', 'git commit -m "九點關園"'],
    'review': [*BOTH, 'git switch tour'],
    'release': [CLONE, *LOCAL], 'shared': [CLONE, *LOCAL, PUSH],
}
UNITS = []


def lesson(title, scene, lead, idea, trap, steps, quiz, docs):
    i = len(UNITS)
    area = i // 5
    project = i % 5 == 4
    key = f'G{i + 1:02}'
    q, correct, second, third, why = quiz
    options = [second, third]
    answer = (1, 0, 2, 2, 1, 2, 0)[i % 7]
    options.insert(answer, correct)
    assert scene in SCENES and len(set(options)) == 3
    assert 2 <= len(steps) <= 16 and not re.search(r'[?*:|<>"#\[\]\\]', title)
    assert all(isinstance(cmd, dict) or cmd.startswith('git ') for cmd, _ in steps)
    # Practice challenges build on their region, but can be opened directly.
    prior = [UNITS[-1]['id']] if i else []
    if i and i % 5 == 0:
        prior = [UNITS[i - 2]['id']]
    UNITS.append(dict(id=key, title=title, area=f'{area + 1:02}', project=project,
                      minutes=(15 if project else 5) + len(steps), scene=scene, prior=prior,
                      lead=lead, idea=idea, trap=trap,
                      steps=[dict(action=cmd, tip=tip) for cmd, tip in steps],
                      quiz=dict(q=q, options=options, answer=answer, why=why),
                      docs=docs.split()))


lesson('讓 Git 記住這個資料夾', 'start',
    '你已經寫好 park.txt。要是明天改壞了，今天的檔案能找回來嗎？',
    'Git 在電腦上記錄專案的版本。版本庫保存歷史，工作目錄放你正在編輯的檔案。init 在目前資料夾建立版本庫，-b main 指定第一條分支的名字。',
    '建立版本庫後還沒有任何提交。GitHub 是託管版本庫的服務，在本機練習 Git 不需要註冊。',
    [(INIT, '在目前資料夾建立版本庫，把起始分支命名為 main。'),
     (STATUS, '檢查哪些檔案還沒交給 Git 追蹤。找找輸出中的 Untracked files。')],
    ('現在如果改壞 park.txt，能從這個版本庫取回初稿嗎？', '還不行，目前沒有提交', '可以，init 存了全部檔案', '可以，status 做了備份',
     'init 建立存放歷史的位置，status 只讀取狀態。要保存初稿，還要選取檔案並提交。'), 'init status')

lesson('把初稿放進暫存區', 'untracked',
    '園區簡介寫好了。先選定要收進第一版的檔案。',
    '暫存區（index）就像下一次提交的草稿。add 把當下的檔案內容放進去。之後如果又存檔，暫存區仍會記得上一次 add 的內容。',
    'add 不會建立一筆提交，也不會上傳檔案。要確認選對內容，可用 diff --staged。',
    [(ADD, '只選取 park.txt，看看暫存區新增了什麼。'),
     (STAGED, '預覽準備提交的文字。第一版還沒有前次提交，整份檔案都是新增。')],
    ('執行 add 之後，哪裡有了準備提交的初稿？', '暫存區', '遠端倉庫', '提交紀錄',
     '同一份初稿此時同時在工作目錄和暫存區。要形成歷史紀錄還差一次 commit。'), 'add diff')

lesson('留下第一筆提交', 'added',
    '暫存區裡已經有初稿。替這個版本寫一句讓未來的你看得懂的說明。',
    '提交（commit）會保存暫存區代表的整份專案快照，加上作者、訊息等資料。-m 後面是提交訊息。HEAD 標示目前所在的位置，通常透過目前分支指向一筆提交。',
    '練習站已預設作者。第一次在自己的電腦使用時，如果 Git 提示作者不明，請看「指令速查」的本機設定。',
    [(SAVE, '寫下這次變動的目的。可以自行替換引號內的訊息。'),
     (LOG, '用一行一筆的格式找出剛才的提交。'),
     (STATUS, '確認工作目錄乾淨，沒有待提交的變更。')],
    ('看到 working tree clean 能推論什麼？', '目前沒有 Git 要報告的檔案變更', '程式一定沒有錯', '同事已收到這筆提交',
     '乾淨表示這次狀態檢查沒有待處理的變更。測試是否通過、是否已推送，要另外確認。'), 'commit log status')

lesson('提交之前先看差異', 'dirty',
    '簡介加上了北門的位置。你想確認這次只改了入口說明。',
    '把同一檔案排成三欄來讀。diff 看工作目錄相對於暫存區的變動，diff --staged 看暫存區相對於 HEAD 的變動。減號標出移除的舊行，加號標出新增的行。',
    '一般的 diff 不會列出從未追蹤過的新檔。看到空白輸出時也要看看 status。',
    [('git diff', '先找出還沒有暫存的變更。'), (ADD, '確認北門資訊無誤後，更新暫存區。'),
     (STAGED, '從準備提交的角度再看一次。'),
     ('git commit -m "標示北門入口"', '保存這次修訂。')],
    ('add 之後沒再編輯，為什麼一般的 diff 沒有輸出？', '工作目錄和暫存區相同', 'Git 沒把修改存下來', '變更已經推到遠端',
     '這次差異移到了 HEAD 和暫存區之間，還可以用 git diff --staged 看見。'), 'diff add commit')

lesson('只交出園區簡介', 'new',
    '桌上有正式簡介 park.txt 和待確認的 note.txt。請建立版本庫，只把正式簡介交給同事檢閱。',
    '先看清楚資料夾內容，再挑出需要的檔案。最後用狀態確認草稿仍然留在工作目錄，而且沒被收入提交。',
    '一次加入整個目錄很方便，卻容易連私人的草稿、設定檔或產出物都一起提交。',
    [(INIT, '以 main 建立版本庫。'), (SHORT, '用簡短格式盤點兩個新檔。'),
     (ADD, '只暫存正式簡介。'), (STAGED, '確認預覽裡沒有 note.txt。'),
     (SAVE, '提交這次的介紹文字。'), (SHORT, '檢查剩下的檔案，確認只有草稿還沒追蹤。')],
    ('最後顯示 ?? note.txt，代表什麼？', '草稿還在工作目錄且未追蹤', '提交失敗', '草稿也已經存入第一版',
     '兩個問號表示未追蹤。這裡正好符合只交出 park.txt 的目標。'), 'init status add commit')

lesson('暫存之後又改了一行', 'first',
    '同事要先審北門資訊，休園公告待會才要交。兩次編輯都在 park.txt。',
    'add 保存的是執行當下的內容。先暫存北門版，再把檔案改成休園版，三欄就會各有不同的文字。一般的 commit 只收暫存區那一版。',
    '如果想把最後的修改一起提交，要再做一次 add。這一課刻意保留第二次修改。',
    [(GATE, '用練習編輯器把簡介改成北門版。'), (ADD, '只暫存北門版。'),
     (ALERT, '把工作目錄裡的文字換成休園版。'), ('git diff', '比較尚未暫存的修改。'),
     (STAGED, '確認準備提交的仍是北門版。'), ('git commit -m "補上入園地點"', '提交北門版，留下未暫存的修改。')],
    ('現在 HEAD 的 park.txt 有哪些資訊？', '北門入園', '週一休園', '北門和休園兩項都有',
     '暫存後的編輯留在工作目錄。第二次存檔沒有改動暫存區，提交仍採用北門版。'), 'add diff commit')

lesson('讀懂兩欄狀態碼', 'twice',
    'park.txt 顯示兩個 M。你想重新挑選提交內容，而且要保留編輯器裡的草稿。',
    'status --short 在一般狀態下用左欄表示暫存區相對於 HEAD 的變化，右欄表示工作目錄相對於暫存區的變化。M 是修改，A 是新增，空白表示該側沒有差異。',
    'restore --staged 從 HEAD 恢復暫存區。若暫存區存著一份獨有的中間版本，請先另存需要的內容。',
    [(SHORT, '先確認 MM，左邊和右邊各有一份修改。'), (STAGED, '看看準備撤下的是哪一版。'),
     ('git restore --staged park.txt', '只撤下暫存，保留工作目錄的休園版。'),
     (SHORT, '再看一次，這次只有右欄有 M。')],
    ('撤下暫存後，工作目錄裡是哪一版？', '仍然是休園版', '回到沒有任何說明的初稿', '換成暫存過的北門版',
     '這裡 restore 的目標是暫存區，工作目錄未被改寫。前後兩次 status 可以看出差別。'), 'status restore')

lesson('讓執行紀錄留在本機', 'logfile',
    '每次測試都會產生 run.log。希望以後不再看到這類未追蹤的紀錄。',
    '.gitignore 是一份文字規則。這裡用 *.log 表示名稱以 .log 結尾的檔案。把規則檔提交，同事取得新版本後也能沿用。',
    '忽略規則主要作用在未追蹤項目。已追蹤的檔案與過去的歷史不會因此消失。',
    [(SHORT, '先找到尚未追蹤的 run.log。'), (edit('.gitignore', '*.log'), '新增一條忽略所有 .log 檔的規則。'),
     (SHORT, '再看狀態。留意 run.log 還在檔案表裡。'), ('git add .gitignore', '選取規則檔。'),
     ('git commit -m "忽略執行紀錄"', '把共用規則寫進版本庫。')],
    ('為什麼狀態清單少了 run.log？', '未追蹤的紀錄符合忽略規則', 'Git 自動刪掉了檔案', 'Git 自動提交了檔案',
     '工作目錄仍保留檔案。可以在實際專案用 git check-ignore -v run.log 追查命中的規則。'), 'ignore status')

lesson('已經追蹤的檔案怎麼辦', 'tracked-log',
    '有人先提交了 run.log，後來才新增忽略規則。現在只想讓檔案留在本機。',
    'rm --cached 會從暫存區移除該路徑，保留目前工作目錄裡的檔案。提交之後，新版不再追蹤它，舊版仍有它。',
    '請先跟隊友確認影響。別人更新到這筆移除時，原本追蹤的檔案可能會被移除。真實機密若已外流，應先撤銷或輪替。',
    [('git add .gitignore', '先把共用規則放進暫存區。'), ('git rm --cached run.log', '只從暫存區移除紀錄。'),
     (STAGED, '檢查紀錄的移除與規則的新增。'), ('git commit -m "停止追蹤執行紀錄"', '保存新規則並停止追蹤紀錄。')],
    ('舊的提交裡還能找到 run.log 嗎？', '能，歷史快照仍有它', '不能，忽略規則會往回套用', '只有重新啟動 Git 才能找到',
     '這次提交只影響新的快照。忽略規則也無法清除既有歷史。'), 'rm ignore')

lesson('把公告分成兩次提交', 'pair',
    '你同時修改了入口和時間。入口必須先發布，時間還要另外審核。',
    '讓每筆提交只負責一個目的。這樣日後想單獨撤銷一項修改時，比較容易確認範圍。',
    '如果一起 add 兩個檔案，第一筆提交就會混入時間的修改。',
    [(SHORT, '盤點兩份已修改的檔案。'), (ADD, '只挑選入口。'), (STAGED, '核對第一筆範圍。'),
     ('git commit -m "標註入口"', '保存入口說明。'), ('git add time.txt', '再選時間。'),
     ('git commit -m "更新開園時間"', '時間獨立提交。'), (LOG, '核對最新兩筆提交各自的訊息。')],
    ('第一筆提交的快照含有 time.txt 嗎？', '有，保留原來的 09:00', '沒有，只存 park.txt', '有，而且已是 10:00',
     '提交是整體快照。第一筆沒有把新版時間放進暫存區，所以仍沿用舊時間。'), 'add commit log')

lesson('從最新一筆往回讀', 'history',
    '有人把開園時間延後了。先看整段歷史，再往回找一筆。',
    'log 預設從目前位置往祖先走。--oneline 讓每筆只佔一行。這裡用 C1、C2 等編號方便閱讀，實際 Git 會顯示提交識別碼的前幾碼。',
    '提交訊息是作者的說明，不能保證它和檔案變動一致。要查證內容還要看實際差異。',
    [(LOG, '由上往下讀訊息，找出跟時間有關的兩筆提交。'),
     ('git log --oneline -2', '把清單限制成最近兩筆，對照版本鐵道的最後兩站。')],
    ('在這段直線歷史中，第一行是哪筆？', '目前分支最新的提交', '最早的提交', '還沒提交的修改',
     '這裡 log 以 HEAD 為起點。未提交內容要用 status 或 diff 查看。'), 'log')

lesson('讀取某一版的檔案', 'history',
    '昨天開園時間是幾點？只想查資料，不想改動今天的檔案。',
    'HEAD~1 表示沿第一個父提交往回走一步。show 可以顯示提交引入的差異，加上冒號與檔名，就能直接讀出那個版本的檔案內容。',
    '合併提交可能有多個父提交。~1 固定沿第一個父提交走，和依時鐘找「上一筆」是兩種不同的查法。',
    [('git show HEAD', '查看最新提交的訊息和改動。'), ('git show HEAD~1:time.txt', '直接讀取上一版的時間。'),
     ('git show HEAD:time.txt', '讀取目前提交的時間，比較兩個結果。')],
    ('讀完上一版，工作目錄裡的時間變了嗎？', '仍是 10:00', '變回 09:00', '兩行都被寫入',
     'show 只顯示內容，工作目錄、暫存區和分支都留在原位。'), 'show revisions')

lesson('比較兩筆提交', 'history',
    '你要向同事說明，延期這一筆究竟改動了多少文字。',
    'diff A B 是從 A 走到 B 的差異。舊行前面是減號，新行前面是加號。把 A 和 B 互換，方向也會反過來。',
    '比較兩筆提交時，不會順便把未提交的修改算進去。省略兩個版本時則比較工作目錄和暫存區。',
    [('git diff HEAD~1 HEAD', '由之前的時間往現在看，找出加號的一行。'),
     ('git diff HEAD HEAD~1', '反過來看，觀察正負號交換。'), ('git diff', '比較目前工作目錄與暫存區。')],
    ('哪一組代表從 09:00 延後到 10:00？', '−09:00 與 +10:00', '−10:00 與 +09:00', '只有 +09:00',
     '把第一個版本當作出發點，先移除 09:00 再加入 10:00。'), 'diff revisions')

lesson('只取回一個舊檔', 'history',
    '營運方決定恢復原時間，但希望保留所有修改紀錄。',
    'restore --source=HEAD~1 time.txt 指定來源和路徑。沒有 --staged 時，預設只把內容放回工作目錄。你可以先檢查，之後再決定是否提交。',
    '這種操作會覆寫工作目錄中指定的檔案。真實專案請先確認沒有要保留的未提交內容。',
    [(STATUS, '先確認沒有待處理的修改。'), ('git restore --source=HEAD~1 time.txt', '從上一筆取回時間檔。'),
     ('git diff', '檢查工作目錄已是 09:00。'), (STAGED, '確認暫存區還沒有差異。')],
    ('目前 HEAD 指向哪裡？', '仍指向開園延後的那筆提交', '已往回移到上一筆', '已產生還原提交',
     'restore 複製檔案內容，不移動目前分支。要記錄這項決定，還要 add 和 commit。'), 'restore diff')

lesson('恢復原來的開園時間', 'history',
    '客服要一份可以追溯的更正紀錄。先查證舊時間，再把它做成最新一版。',
    '先讀、再改、最後查證。如此能保留「曾經延後」和「後來取消」兩個決策。',
    '直接改寫歷史會讓原決策難以追蹤。這次要用一筆新提交記錄更正。',
    [('git show HEAD~1:time.txt', '查證上一版的時間。'), ('git restore --source=HEAD~1 time.txt', '只取回時間檔。'),
     ('git add time.txt', '暫存更正。'), (STAGED, '檢查將要提交的方向。'),
     ('git commit -m "恢復九點開園"', '寫一筆新的更正紀錄。'), ('git show HEAD:time.txt', '核對最新提交。'), (LOG, '確認原本的決策還在。')],
    ('這次操作後共有幾筆提交？', '四筆', '兩筆', '三筆',
     '開始有三筆。show 和 restore 都不建立提交，最後 commit 增加一筆。'), 'show restore commit')

lesson('建立分支和切換分支', 'park',
    '想嘗試一條導覽路線，同時保留目前的主線。',
    '分支是一個指向提交的可移動名稱。branch tour 新增名稱，switch tour 才切換目前分支。剛建立時，兩個名稱可以指向同一筆提交。',
    '光是建立分支不會改變目前位置。提交前可以用 branch --show-current 確認。',
    [('git branch tour', '新增 tour 分支。'), ('git branch', '找出星號標示的目前分支。'),
     ('git switch tour', '把目前位置切到 tour。'), ('git branch --show-current', '只顯示目前分支名稱。')],
    ('切到剛建立的 tour，為什麼檔案沒有變？', '兩條分支還指向同一筆提交', '分支一律共用最新檔案', '切換失敗了',
     '兩個名字都指向 C2。下一筆提交才會使目前分支向前移動。'), 'branch switch')

lesson('在支線試寫新路線', 'park',
    '這次把建立和切換合成一步，接著只在 tour 新增路線檔。',
    'switch -c tour 會建立並切換分支。提交完成後，tour 移到新提交，main 仍留在原處。兩條線仍共享先前的歷史。',
    '分支只記錄提交的位置。沒有提交的工作不一定會留在原來那條分支。',
    [*zip(PATH, ['建立並切到 tour。','新增 map.txt，寫下要實驗的路線。','暫存新檔。','在 tour 留下第一筆路線提交。']),
     (GRAPH, '展開所有分支，找出 main 和 tour。')],
    ('此時 main 指向哪一筆？', '仍是早上九點開園的提交', '新增鐘樓路線的提交', '沒有任何提交',
     '提交讓目前的 tour 前進。建立支線不會自動替 main 接收新內容。'), 'switch commit log')

lesson('為什麼檔案不見了', 'tour-tip',
    '在 tour 已提交 map.txt。現在回 main 看看，再回來確認。',
    '切換分支會讓已追蹤的檔案符合目標快照。main 從未加入 map.txt，所以檔案會暫時從工作目錄消失。切回 tour 就能再次取得。',
    '真實 Git 有時能攜帶未提交變更，有時會拒絕覆寫。練習站要求先清理已追蹤的變更，避免混淆。',
    [('git switch main', '切回主線，觀察檔案表。'), ('git diff main tour', '比較兩條分支的快照。'),
     ('git switch tour', '切回支線，查看路線檔。')],
    ('在 main 看不到 map.txt，支線的提交還在嗎？', '還在，tour 仍然指向它', '已經被刪除', '只剩未追蹤的檔案',
     '工作目錄顯示的是目前檢出的內容。換一個分支，不會抹掉另一個分支指向的歷史。'), 'switch diff')

lesson('讓主線快轉到支線', 'tour',
    '導覽路線已驗收。主線在這段時間沒有其他提交，可以直接跟上。',
    '合併的方向很重要。在 main 執行 merge tour，目標是把 tour 納入 main。當 main 是 tour 的祖先，只移動名稱就能整合，這叫快轉（fast-forward）。',
    '--ff-only 要求只能快轉。兩邊若都新增了不同的提交，這個選項會讓操作停下來。',
    [('git branch --show-current', '先確定接收變動的是 main。'), ('git merge --ff-only tour', '讓 main 快轉到 tour。'),
     (GRAPH, '看兩個分支標記現在落在哪一點。')],
    ('剛才產生了新的合併提交嗎？', '沒有，只移動 main', '有，合併總是產生新提交', '有，且 tour 被移除',
     '原本的歷史已經是一直線。快轉只需要把 main 移到較新的位置。'), 'merge branch')

lesson('交付一條導覽支線', 'park',
    '完成一輪從開分支到整合的流程。在主線接受之前，先確認差異只有導覽地圖。',
    '把實驗限制在 tour，提交後回主線比較差異。只有在主線可以安全快轉時才更新。',
    '站在 tour 執行 merge main 會把方向弄反。合併前先確認目前分支。',
    [*zip(PATH, ['新建 tour 並切換。','建立鐘樓路線檔。','暫存路線。','在支線提交。']),
     ('git switch main', '回到接收修改的分支。'), ('git diff main tour', '從主線的角度審閱差異。'),
     ('git merge --ff-only tour', '只允許快轉整合。'), ('git show main:map.txt', '從主線提交中讀出交付內容。')],
    ('整合後再比較 main 和 tour，會看到什麼？', '沒有內容差異', '地圖仍只在 tour', '一定會出現衝突',
     '這時兩個名稱指向同一快照。之後任一分支都還能繼續前進。'), 'switch diff merge')

lesson('兩條線都前進了', 'diverged',
    'tour 新增了地圖，同時 main 更新了時間。兩邊各有一筆對方沒有的提交。',
    'Git 可以對照共同祖先和兩個分支末端，進行三方合併。這裡兩邊修改不同檔案，可以自動整合。新提交有兩個父提交，第一個是整合前的目前分支。',
    '歷史分岔不一定有檔案衝突。能自動合併也不代表程式邏輯正確，仍需測試。',
    [(GRAPH, '在版本鐵道找出分岔點 C2。點 C3 和 C4，比較地圖與開園時間。'), ('git merge --ff-only tour', '先嘗試只快轉。這次預期被拒絕，觀察分支沒有移動。'),
     ('git merge tour', '把 tour 合併到 main，看看哪兩條鐵軌接到 C5。'), (GRAPH, '列出提交圖，再點 C5 比較兩個父提交。地圖和十點開園的時間都在嗎？')],
    ('為什麼只能快轉的要求遭拒？', 'main 有一筆 tour 沒有的提交', '兩邊一定改到了同一行', '因為分支名稱不同',
     'main 並非 tour 的祖先。若直接移動 main，就無法保留主線那筆時間修改在這條歷史中。'), 'merge log')

lesson('讀懂衝突標記', 'split',
    'main 把簡介改成休園公告，gate 在同一行寫了入口說明。你要先辨認兩邊的內容。',
    '合併無法自動決定要用哪一版時，Git 會停下來。預設標記中，HEAD 下方是目前分支，中間的等號分隔兩側，最後一行會標示來源分支。',
    '此時暫存區對衝突路徑保存多個階段，還沒有唯一的最終版。練習表用「待解決」表示。',
    [(MERGE, '在 main 合併 gate，刻意觸發同一行的衝突。'), (SHORT, '查看 UU，兩邊都修改了這份檔案。'),
     ('git show HEAD:park.txt', '單獨讀取目前分支的文字。'), ('git show gate:park.txt', '再讀取來源分支的文字。')],
    ('在這次合併中，HEAD 那一側是什麼？', '主線的週一休園公告', '支線的北門入口', '合併後的最終版',
     '你站在 main 接收 gate。這一步先辨識內容，下堂課再整理最終版本。'), 'merge status show')

lesson('親手解決一個衝突', 'conflict',
    '公告和入口都必須保留。請把兩邊的文字整理成一行完整說明。',
    '編輯工作目錄，移除衝突標記並決定最終內容。再用 add 把答案交給暫存區，最後 commit 完成合併。只有存檔仍會顯示未解決。',
    '真實 Git 可以把含有衝突標記的文字暫存。練習站會攔下殘留標記，提醒你先檢查。',
    [(FINAL, '編輯 park.txt，保留北門入園與週一休園，移除標記。'),
     (ADD, '標記這個檔案已解決。'), (STAGED, '以 main 原來的版本為基準，檢查最後內容。'),
     ('git commit -m "合併入口與休園公告"', '建立合併提交。'), (GRAPH, '確認兩條歷史都接到新提交。')],
    ('解決衝突時，哪一步讓 Git 接受檔案的最終內容？', 'git add park.txt', '只在編輯器存檔', '再次執行 merge',
     'add 會將衝突的多個階段替換成你準備好的版本。最後再提交才能結束此次合併。'), 'merge add commit')

lesson('暫停這次合併', 'split',
    '遇到衝突時發現休園日期還沒核准。今天先回到整合前的狀態。',
    '合併進行中可以用 merge --abort 嘗試回到開始前。本例從乾淨狀態開始，因此能回到只有主線公告的工作目錄。',
    '若一開始就帶著未提交的修改，真實 Git 未必能完全復原。已經完成的合併也不能用這條命令取消。',
    [(STATUS, '動手之前先確認工作目錄乾淨。'), (MERGE, '讓合併停在衝突。'),
     ('git merge --abort', '取消進行中的合併。'), (STATUS, '確認衝突狀態已清除。'), (GRAPH, '檢查兩條分支仍各自保留提交。')],
    ('取消後 gate 的入口提交去哪了？', '仍留在 gate 分支上', '變成 main 最新一筆', '被一併刪除',
     '取消的是這次尚未完成的合併。兩條分支原有的提交都還在。'), 'merge status')

lesson('合併兩份園區公告', 'split',
    '營運主管核准了兩項資訊。從檢查分支到交付公告，完整做一次。',
    '這次要保留兩條分支的歷史，也要保留兩邊文字。最後分別查驗提交關係和檔案內容。',
    '只接受其中一側會遺漏訊息。衝突解決必須根據需求決定，不能單看哪一側比較新。',
    [('git branch --show-current', '確定要在 main 接收。'), (MERGE, '合併 gate。'), (SHORT, '找出衝突檔案。'),
     (FINAL, '把兩項資訊整合成一份公告。'), (ADD, '登記最終內容。'), (STAGED, '檢查沒有留下分隔標記。'),
     ('git commit -m "整合公告"', '建立合併提交。'), ('git show HEAD:park.txt', '檢查公告文字。'), (GRAPH, '確認歷史已接合。')],
    ('檔案已正確，還要怎樣確認這次保留了雙方歷史？', '檢查新提交有兩個父提交', '看檔案是不是兩行', '確認目錄名稱包含 main',
     '兩個父提交分別連回主線與入口分支，與文字排成幾行無關。'), 'merge add log')

lesson('複製一份團隊專案', 'blank',
    '加入團隊的第一天。練習站在隔壁目錄準備了一個名叫 park.git 的模擬倉庫。',
    'clone 取得既有版本庫的歷史，並檢出起始分支。這裡的點代表目前的空目錄。origin 是這個來源的預設簡稱，origin/main 是本機記住的遠端位置。',
    'Git 可以連到另一個資料夾或伺服器。這裡的 ../park.git 是教學情境，沒有連線或存取電腦上的真實路徑。',
    [(CLONE, '把隔壁的範例倉庫複製到目前的空目錄。'), ('git remote -v', '查看 origin 對應的來源。'),
     (GRAPH, '觀察 main 與 origin/main 的位置。')],
    ('origin 是什麼？', '這個版本庫為遠端設定的簡稱', 'GitHub 帳號名稱', '每一筆提交的作者',
     'origin 是 clone 常用的預設名稱。不同專案裡相同的名字可以指向不同位置。'), 'clone remote')

lesson('先抓回，再決定要不要合併', 'behind',
    '隊友把開園時間改成十點。想先看看內容，再決定是否採用。',
    'fetch 取回遠端的新歷史並更新遠端追蹤分支。main 和目前檢出的檔案仍留在原處。比較過 main 與 origin/main，再選擇是否整合。',
    'origin/main 是本機上次得知的位置。隊友又推送之後，本機要再次抓取才知道。',
    [(FETCH, '取得隊友的新提交。'), ('git diff main origin/main', '先看遠端比本機多了什麼。'),
     ('git show HEAD:time.txt', '確認本機提交仍是九點。'), ('git merge --ff-only origin/main', '接受修改，讓本機跟上。')],
    ('只有 fetch 完成時，工作目錄中的時間是幾點？', '09:00', '10:00', '時間檔會先消失',
     '這個例子中 fetch 只更新 origin/main。需要整合後才會把新版檢出到工作目錄。'), 'fetch merge diff')

lesson('只接受可快轉的更新', 'behind',
    '這次你沒有本機修改，想一次完成抓取與整合。',
    'pull 先抓取，再按指定方式整合。pull --ff-only origin main 要求本機能沿著原歷史前進才更新。把策略寫出來，方便團隊讀懂。',
    '若歷史分岔，抓取仍可能已完成，整合則會停下。先檢查分支圖再決定下一步。',
    [(STATUS, '查看目前工作目錄。'), ('git pull --ff-only origin main', '抓取 main，並且只接受快轉更新。'),
     ('git show HEAD:time.txt', '確認目前提交的時間已變。')],
    ('在這個情境，pull --ff-only 相當於哪兩個動作？', '先 fetch，再以快轉方式整合', '先 commit，再 push', '先開分支，再改檔',
     '先取得遠端提交，接著讓 main 前進到新位置。無法快轉時會停止整合。'), 'pull fetch merge')

lesson('把支線交給隊友審閱', 'online',
    '你準備了一條導覽支線。先推送自己的分支，請隊友審閱後再整合。',
    'push origin tour 請遠端更新 tour 分支。-u 設定上游，讓後續查詢知道要和哪條遠端追蹤分支比較。Pull Request 是託管平台上的審查流程。',
    '推送支線不會直接更新遠端 main，也不等於已建立 Pull Request 或完成審核。',
    [*zip(PATH, ['從主線建立 tour。','寫好路線。','選取地圖檔。','建立本機提交。']),
     ('git push -u origin tour', '把支線提交到模擬遠端，並設定上游。'), (GRAPH, '核對 origin/tour 和 origin/main。')],
    ('這次 push 直接更新了遠端哪一條分支？', 'tour', 'main', '所有分支',
     '指定的目的分支是 tour。若使用 GitHub，通常可以接著建立從 tour 到 main 的 Pull Request。'), 'push branch')

lesson('推送被拒絕之後', 'rejected',
    '你改了入口，隊友改了時間。兩邊從同一版出發，現在都已有新提交。',
    '遠端拒絕會讓現有歷史失去連接的更新。先 fetch 取得隊友的提交，再合併、核對兩份內容，讓推送保留雙方成果。',
    '避免用強制推送略過檢查。實際團隊可能要求走支線與審查流程，本情境允許整合後直接更新 main。',
    [(PUSH, '試推 main，預期被拒絕。'), (FETCH, '抓回隊友的提交。'), (GRAPH, '辨認分岔的歷史。'),
     ('git merge origin/main', '合併隊友的時間更新。'), ('git show HEAD:park.txt', '確認入口說明仍在。'),
     ('git show HEAD:time.txt', '確認隊友的十點更新。'), (PUSH, '把保留雙方歷史的結果推送到模擬遠端。')],
    ('為什麼第二次推送可以成功？', '原遠端提交已是新提交的祖先', '遠端只會拒絕第一次', '因為 fetch 會刪掉隊友的版本',
     '合併提交同時連到兩邊。遠端現在可以從原本的位置快轉到新結果。'), 'push fetch merge')

lesson('捨棄哪一份修改', 'twice',
    '北門版已暫存。後來誤把工作目錄改成休園版，現在決定只留下北門版。',
    '沒有指定來源的 restore 以暫存區為來源，把內容寫回工作目錄。加上 --staged 則改成從 HEAD 還原暫存區。先認清來源和目的地。',
    '還沒提交的內容可能無法找回。請只在練習站試做，實際操作前先另存需要的內容。',
    [('git diff', '確認要捨棄的是尚未暫存的休園版。'), (STAGED, '確認暫存區仍保有北門版。'),
     ('git restore park.txt', '用暫存區的內容還原工作目錄。'), (SHORT, '檢查只剩左側的 M。')],
    ('這次 restore 取回了哪個來源？', '暫存區裡的北門版', 'HEAD 裡的最初版', '遠端的最新檔案',
     '這裡沒有給 --source 也沒有加 --staged，來源是暫存區，目的地是工作目錄。'), 'restore diff')

lesson('暫時收起未完成的工作', 'work',
    '入口說明還沒寫完，卻臨時要去處理別的工作。',
    'stash push 可以收起已追蹤檔案的修改，讓目前的檔案回到提交狀態。list 列出收起的工作，pop 嘗試取回並在成功後移除該筆暫存工作。',
    '預設不包含未追蹤的新檔。真實 Git 若套用失敗可能有衝突，請檢查 stash list 和 status。',
    [('git stash push -m "入口草稿"', '替收起的工作取個容易辨認的名字。'), ('git stash list', '找到剛才收起的草稿。'),
     (STATUS, '確認目前乾淨。'), ('git stash pop', '重新取回草稿。'), ('git diff', '確認北門的文字回來了。')],
    ('這次成功 pop 後，草稿在哪裡？', '工作目錄中尚未提交', '已經推到遠端', '自動成為正式提交',
     '草稿已放回工作目錄。這次原本只有未暫存的修改，取回後仍需要自行 add 和 commit。'), 'stash status')

lesson('修正最後一筆訊息', 'typo',
    '檔案是早上九點開園，最後一筆提交卻寫成九點關園。還沒有分享給任何人。',
    'commit --amend 會以目前暫存區建立替代提交，沿用原來的父提交。本例先確認沒有額外的暫存變更，只修正訊息。新提交的識別碼會變。',
    '已分享的提交可能有人正在使用。不要直接改寫共同歷史。模擬器只允許修改未推送的一般提交。',
    [(LOG, '找出訊息錯字和原本的提交編號。'), (STAGED, '確認沒有要一起帶進去的新修改。'),
     ('git commit --amend -m "九點開園"', '替換最後一筆，訊息寫成「九點開園」。'), (LOG, '確認新訊息、編號與歷史長度。')],
    ('修正訊息後，為什麼識別碼也換了？', '訊息屬於提交內容，現在是另一筆提交', '開園檔案一定被改過', 'Git 每次執行 log 都會換編號',
     '新的提交取代原本的分支末端。這次檔案內容一樣，但提交訊息改了。'), 'commit log')

lesson('撤銷已分享的修改', 'shared',
    '入口公告推送後才發現不該刊登。隊友已經取得這一版。',
    'revert 用一筆新提交反向套用指定變動，讓舊提交留在歷史裡。--no-edit 表示採用預設的撤銷訊息。本課處理的是最後一筆一般提交。',
    'revert 先發生在本機。要讓同事取得修正，還需要依團隊流程推送或送審。',
    [('git show HEAD', '找出最近一筆帶來的入口變更。'), ('git revert --no-edit HEAD', '用新提交抵銷這筆變更。'),
     (LOG, '確認原提交和撤銷提交都看得見。'), (PUSH, '把更正推送到模擬遠端。')],
    ('舊的錯誤提交消失了嗎？', '仍在，後面多了一筆反向變更', '消失了，歷史少一筆', '只要重新整理就消失',
     '撤銷保留原本的歷史，後來的提交負責抵銷變動，方便其他人繼續同步。'), 'revert push')

lesson('插單修正開園時間', 'work',
    '入口草稿還沒完成，十點開園的公告卻得先交付。請保留草稿，只提交時間修正。',
    '先把正在做的事情收好，完成獨立的修正後再回來。這次草稿和修正改動不同檔案，取回時可以順利套用。',
    '如果兩次工作改到同一處，pop 可能衝突。本練習站在這種情況會保留原暫存工作並提示。',
    [('git stash push -m "入口草稿"', '先收起草稿。'), (LATER, '把時間改成 10:00。'),
     ('git add time.txt', '只暫存時間。'), ('git commit -m "更新營業時間"', '先交付時間修正。'),
     ('git stash pop', '取回未完成的入口草稿。'), ('git diff', '核對未提交的內容只剩入口。'),
     ('git show HEAD:time.txt', '確認最新提交仍有正確時間。')],
    ('這時最新提交裡的 park.txt 是哪一版？', '原本的星光樂園簡介', '新增北門的草稿', '檔案已被移除',
     '時間修正提交時草稿已收起。pop 只把修改帶回工作目錄，沒有更改這筆提交。'), 'stash commit')

lesson('單獨取用一筆修正', 'diverged',
    '主線已更新時間，現在只想帶入 tour 最後一筆的地圖修改。',
    'cherry-pick 取出指定提交相對於父提交的變更，套用到目前分支並建立新提交。來源分支不動。即使文字相同，兩筆提交的父提交也可能不同。',
    '挑一筆不會連帶搬來所有先前的依賴。真實專案要檢查是否缺少前置變更，並執行相關測試。',
    [('git show tour', '先查清楚支線末端改了什麼。'), ('git cherry-pick tour', '把這筆修正套用到 main。'),
     (GRAPH, '比較兩個路線提交的編號與父提交。'), ('git show main:time.txt', '確認主線時間仍是十點。')],
    ('這次新提交有幾個父提交？', '一個，接在原本的 main 後', '兩個，必然是合併提交', '沒有，因為地圖是新檔案',
     'cherry-pick 把變更重做在目前位置，不會把來源分支設成第二個父提交。'), 'cherry-pick show')

lesson('把個人分支接到新主線', 'review',
    '你的 tour 還沒推送。主線已更新時間，想先接上這次更新，再請同事審閱。',
    'rebase 會找出個人分支上需要重播的提交，依序套在新基底後面。這裡只有一筆地圖變更，重播後有新的父提交和識別碼。main 本身不會移動。',
    '這裡只演練未分享、線性且無衝突的支線。不要擅自改寫隊友已經依賴的歷史。',
    [(GRAPH, '先記下 tour 和 main 的位置。'), ('git rebase main', '把目前的 tour 重播到 main 後方。'),
     (GRAPH, '確認主線原位不動，tour 接在它之後。'), ('git diff main tour', '比較現在待審的內容。')],
    ('這次 rebase 改變了什麼？', 'tour 的基底和末端提交編號', 'main 被推送到遠端', 'main 和 tour 同時被刪除',
     '目前分支是 tour。它的地圖變更重播在新時間之後，因此主線和支線的差異只剩地圖。'), 'rebase log')

TAG = 'git tag -a v1.0 -m "樂園第一版"'
lesson('替交付版本加上標籤', 'park',
    '驗收通過了。希望未來直接用 v1.0 找到今天的版本，就算主線又更新也不受影響。',
    'tag 替歷史中的位置取名。-a 建立附註標籤，包含標記者、時間和說明。之後新增提交時，分支會移動，標籤仍指向當初選定的版本。',
    '標籤只是版本識別。建置、測試與真正部署需要另外完成。',
    [(TAG, '建立附有說明的 v1.0 標籤。'), ('git tag', '列出目前的標籤。'),
     *zip(UPDATE, ['把時間改成十點。','選取時間變動。','讓主線繼續前進。']),
     ('git show v1.0:time.txt', '從 v1.0 讀出原本的時間。')],
    ('主線前進後，v1.0 指向哪裡？', '仍在九點開園的那一版', '自動移到十點那一版', '自動產生 v1.1',
     '標籤沒有跟著分支移動，所以可以精確回查交付時的內容。'), 'tag show')

lesson('分別分享分支和標籤', 'release',
    '本機已完成入口更新。請把通過驗收的提交和對應標籤交給模擬遠端。',
    '在這裡的預設設定下，明確推送 main 只更新該分支。接著以標籤名稱為目標，才能把版本標記也交給遠端。可對照下方遠端狀態。',
    '真實專案可能有自動跟隨附註標籤的設定，或在收到標籤後自動發版。先了解團隊流程與權限。',
    [(TAG, '為目前版本加上 v1.0。'), (PUSH, '先單獨推送 main，觀察遠端標籤。'),
     ('git push origin v1.0', '明確推送 v1.0 標籤。'), ('git show v1.0', '查看本機標籤的說明與版本內容。')],
    ('只執行此處的 git push origin main，遠端多了什麼？', 'main 的提交，還沒有 v1.0 標籤', '所有本機標籤', '部署完成的網站',
     '分支和標籤各有名稱。明確指定要分享的標籤，才能在這次練習看到遠端也出現 v1.0。'), 'tag push')

lesson('完成一次導覽版本交付', 'online',
    '從剛複製的團隊專案開始。在 tour 開發導覽路線，換回主線驗收，最後發布第一版。',
    '把功能修改、審閱、整合和版本識別分開處理。練習站以檔案內容完成驗收，真實團隊還應執行測試與必要的審查。',
    '標籤要加在你真正驗收的提交上。若遠端在這段時間更新，應先處理分歧並重新驗收。',
    [*zip(PATH, ['建立 tour 並切換。','建立導覽路線檔。','把路線放進暫存區。','提交路線。']),
     ('git switch main', '回到主線。'), ('git diff main tour', '比較將要交付的差異。'),
     ('git merge --ff-only tour', '主線只接受快轉整合。'), ('git show HEAD:map.txt', '驗收地圖是北門到鐘樓。'),
     (TAG, '在驗收通過的版本加上 v1.0。'), (PUSH, '推送主線到模擬遠端。'),
     ('git push origin v1.0', '推送指定的標籤。'), (GRAPH, '核對分支、標籤和歷史。')],
    ('下週 main 又新增三筆提交，如何讀出本次交付的路線？', 'git show v1.0:map.txt', 'git show main:map.txt', 'git status',
     '標籤保留交付位置。main 指向當時最新進度，status 則用於檢查目前狀態。'), 'switch merge tag push')


def planner():
    return {u['id']: dict(track='git', topic=AREAS[int(u['area'])-1][1], math=[],
                          **{k: u[k] for k in ('title', 'area', 'prior', 'minutes')}) for u in UNITS}


assert len(AREAS) * 5 == len(UNITS) == 40
assert len({u['title'] for u in UNITS}) == len(UNITS)
