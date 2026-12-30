"""Editable, single-page exercises with checks against rendered DOM state."""
from hashlib import sha256

from .. import ROOT, lesson

PREFIX = 'W'
INFO = dict(name='Web 前端島', short='Web', lab='網頁試作室', focus='W35',
            lead='從一張樂園公告開始，練習手機排版、表單和按鈕，最後做出互動售票台。',
            intro='改寫 HTML、CSS 或 JavaScript，按「更新預覽」操作網頁。「檢查作品」會另開測試畫面，保留你的操作。',
            description='以 HTML、CSS 和 JavaScript 製作網頁，在隔離的預覽中比較手機與桌面版面、觀察事件並驗收互動。')
MDN = 'https://developer.mozilla.org/en-US/docs/'
CORE = MDN+'Learn_web_development/Core/'
AREAS = [
    ('結構廣場','把內容寫成有意義的網頁','從標題、清單、連結到語意區塊，做一張開園公告。','castle',[],
     'MDN · HTML 內容結構',CORE+'Structuring_content'),
    ('表單小站','讓每個欄位都能被理解','補上標籤、欄位限制和正確的按鈕，做一張預約單。','oak',[4],
     'MDN · 表單元素',MDN+'Web/HTML/Reference/Elements/form'),
    ('樣式花園','用 CSS 表達層次','練習選擇器、繼承、盒模型和自訂屬性，替導覽卡配色。','carousel',[4],
     'MDN · CSS 樣式基礎',CORE+'Styling_basics'),
    ('排版街區','讓元件有秩序地排列','用 Flexbox 處理單列對齊，用 Grid 切出欄位與間距。','mill',[14],
     'MDN · CSS 排版',CORE+'CSS_layout'),
    ('響應碼頭','讓同一頁適合不同寬度','比較 320 和 640 像素寬的畫面，處理換行、彈性寬度與斷點。','crane',[19],
     'MDN · 響應式設計',CORE+'CSS_layout/Responsive_Design'),
    ('腳本工坊','讓資料走進畫面','用變數、條件和陣列計算，透過 DOM 更新頁面上的文字。','lab',[4],
     'MDN · JavaScript 與 DOM',CORE+'Scripting/DOM_scripting'),
    ('事件劇場','讓網頁回應使用者','從按一下到連續操作，觀察事件、狀態、介面之間的關係。','wheel',[9,29],
     'MDN · 事件入門',CORE+'Scripting/Events'),
    ('互動市集','做出可操作的售票台','結合原生控制項、可及性、輸入檢查與計算，保留清楚的狀態回饋。','web',[24,34],
     'MDN · HTML 與無障礙',CORE+'Accessibility/HTML'),
]

BASE_STYLE = """body { margin: 16px; color: #22394d; font: 16px/1.6 system-ui, sans-serif; }
h1, h2, p { margin: 0 0 12px; }
h1 { font-size: 26px; }
h2 { font-size: 21px; }
button, input, select { font: inherit; }
button, select, input:not([type="checkbox"]) { padding: 5px 10px; border: 1px solid #a6abb9; border-radius: 7px; }
button { cursor: pointer; color: #fff; background: #83355f; }
button:disabled { opacity: .5; cursor: default; }
output { display: block; margin-block: 10px; font-weight: 700; }
:focus-visible { outline: 3px solid #1b65ac; outline-offset: 2px; }
"""
PANELS = '<div class="rides">\n  <div>摩天輪</div>\n  <div>小火車</div>\n  <div>海盜船</div>\n</div>'
PAINT = '.rides > div { background: #fbe1e8; padding: 12px; border-radius: 8px; }\n'
DISPLAY = '<h2>今日售票</h2>\n<output id="result">等待計算</output>'
RESULT = "const out = document.querySelector('#result');\n"
COUNTER = '<button type="button" id="plus">加一張</button>\n<output id="result">0</output>'
NUM = '<label for="qty">張數</label>\n<input type="number" id="qty" min="1" max="6" value="1">\n<output id="result">80 元</output>'
QTY = "const qty = document.querySelector('#qty');\n"+RESULT


TICKET = """<section class="booth">
  <h2>星光樂園 <small>單次入場券</small></h2>
  <div class="order">
    <div>
      <label for="ticket">票別</label>
      <select id="ticket">
        <option value="80">全票 80 元</option>
        <option value="40">半票 40 元</option>
      </select>
    </div>
    <div>
      <label for="qty">張數</label>
      <input id="qty" type="number" min="1" max="6" required value="1">
    </div>
  </div>
  <div class="payment">
    <span>應付金額</span>
    <output id="result" aria-live="polite">80 元</output>
  </div>
</section>"""
TICKET_STYLE = """
/* 票卡外觀。先把上方的排版補齊。 */
.booth {
  max-width: 540px;
  margin: auto;
  background: #fff9ed;
  border: 2px solid #293951;
  border-radius: 14px;
  padding: 14px 18px;
  box-shadow: 0 4px #ffc96c;
}
.booth h2, .payment, .order > div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.booth h2 { color: #822049; }
.booth small { color: #61543d; font-size: 14px; }
.booth select, .booth input { background: white; color: #22394d; }
.booth input { width: 4em; }
.order > div { flex: 1; flex-wrap: wrap; }
.payment {
  border-top: 2px dashed #d4ab74;
  margin-top: 14px;
  padding-top: 10px;
}
.payment output { margin: 0; font-size: 21px; color: #822049; }
"""


def runtime(load):
    vendor = ROOT.parent/'runtime/acorn'
    parser = (vendor/'acorn.js').read_bytes()
    if sha256(parser).hexdigest() != '840268a5cb67a29a8a1e69db9fd1ed42bcb21f0ba9946c23e557c108247960dc':
        raise ValueError('Unexpected Acorn asset')
    return dict(base=BASE_STYLE, parser=parser.decode(), frame=load('studios/web/frame.js'),
                license=(vendor/'LICENSE').read_text('utf8'))


def document(title, code):
    return ('<!doctype html>\n<html lang="zh-Hant-TW">\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width,initial-scale=1">\n'
            f'<title>{title}</title>\n<style>\n{BASE_STYLE}{code["css"]}\n</style>\n'
            f'<body>\n{code["html"]}\n<script>\n{code["js"]}\n</script>\n</body>\n</html>\n')


def files(units):
    return {f'{part}/{k}.html':document(k+' '+u['title'],u[field])
            for part,field in [('練習','starter'),('參考','answer')] for k,u in units.items()}


def web(title, term, idea, task, start, answer, tests, hint, more, quiz,
        focus='html', html='', css='', js='', widths=(480,), samples=()):
    def code(value):
        page = dict(html=html,css=css,js=js)
        page.update(value if isinstance(value,dict) else {focus:value})
        return page
    if samples:
        task += (' 檢查時也會替換欄位的初始值。' if 'field' in samples[0] else
                 ' 請保留最外層的 '+'、'.join(samples[0]['variables'])+' 宣告。檢查時會代入其他資料。')
    return lesson(title,term,idea,task,code(start),code(answer),hint,more,quiz,
                  focus=focus,tests=tests,widths=widths,samples=samples)


def sample(label,result,**values):
    return dict(label=label,variables=values,tests=[text('#result',result)])


def text(selector, value):
    return ('text',selector,str(value))


def style(selector, key, *values):
    return ('style',selector,key,*values)


def event(selector, value=None):
    return ('click',selector) if value is None else ('input',selector,str(value))


UNITS = [
    web('公告的第一個標題','h1 · p',
        'HTML 用成對的標籤描述內容。h1 是頁面的主標題，p 是段落。文字看起來一樣，元素在文件中的角色可能不同。',
        '用一個 h1 顯示「星光樂園」，在它後方用 p 顯示「九點開園」。',
        '<p>星光樂園</p>\n<p>九點開園</p>', '<h1>星光樂園</h1>\n<p>九點開園</p>',
        [('count','h1',1),text('h1','星光樂園'),text('h1 + p','九點開園')],
        '把第一行的起始、結束標籤都從 p 改成 h1。留意結束標籤裡的斜線。',
        '改成 h2 再預覽。假設字體大小可以改，如何判斷哪個才是主標題？',
        ('哪個元素表達最高階的章節標題？','h1','p','strong','h1 表示第一級標題。段落與強調文字都有不同的用途。')),
    web('依序列出遊園行程','ol · li',
        '清單的父元素決定項目是否有順序。ol 是有序清單，ul 是無序清單，每項內容要用獨立的 li 包住。',
        '做一份有序清單，依序放入「取票」、「入園」、「搭車」三項。',
        '<ul>\n  <li>取票</li>\n  <li>入園</li>\n</ul>',
        '<ol>\n  <li>取票</li>\n  <li>入園</li>\n  <li>搭車</li>\n</ol>',
        [('count','ol > li',3),*[text(f'ol > li:nth-child({i})',s) for i,s in enumerate(['取票','入園','搭車'],1)]],
        '用 ol 包住三個同層的 li。項目本身不必輸入數字。',
        '在入園之前插入「看地圖」，檢查瀏覽器如何重排編號。',
        ('取消行程順序，只列出三座想玩的設施，哪個元素最合適？','ul','ol','h2','ul 表示各個項目沒有必要的先後關係。')),
    web('連到同頁的票價區','a · href · id',
        'href 以 # 開頭時，後面是同一份文件中的目標識別碼。id 要在頁內唯一。連結文字也要讓人知道目的地。',
        '保留標題的 id="price"，讓「看票價」連結指向該標題。只使用頁內連結。',
        '<a>看票價</a>\n<h2 id="price">票價</h2>',
        '<a href="#price">看票價</a>\n<h2 id="price">票價</h2>',
        [text('a[href="#price"]','看票價'),('count','#price',1),text('h2#price','票價')],
        'a 的開始標籤需要 href="#price"。標題的 id 不必加上井號。',
        '把目標改成 tickets，同時更新 href 和 id。預覽會在框內捲到目標。',
        ('href="#price" 要尋找哪個目標？','id="price"','class="price"','id="#price"','井號標示片段，實際的識別碼不含開頭的井號。')),
    web('替設施表加上表頭','table · th · scope',
        '二維資料適合使用表格。tr 是一列，th 是表頭，td 是資料格。scope="col" 說明這格標示的是整欄。',
        '保留兩列。第一列用兩個 th，內容為「設施」「票價」，設定 scope="col"。第二列保留「摩天輪」「80」。',
        '<table>\n<tr><td>設施</td><td>票價</td></tr>\n<tr><td>摩天輪</td><td>80</td></tr>\n</table>',
        '<table>\n<tr><th scope="col">設施</th><th scope="col">票價</th></tr>\n<tr><td>摩天輪</td><td>80</td></tr>\n</table>',
        [('count','table tr',2),text('tr th[scope="col"]:first-child','設施'),text('tr th[scope="col"]:nth-child(2)','票價'),
         text('tr td:first-child','摩天輪'),text('tr td:nth-child(2)','80')],
        '只改第一列的儲存格。每個 th 都需要標明作用範圍。',
        '在第三列加入小火車與 50。哪兩個表頭可以解釋這一列？',
        ('若某個表頭標記的是整列，scope 應使用哪個值？','row','col','cell','row 指向資料列，col 指向資料欄。')),
    web('做一張開園公告','main · section · 標題層次',
        'main 包住頁面主要內容。section 整理一個有主題的區塊，區塊標題通常比整頁標題低一級。',
        '建立唯一的 main，內含 h1「今日公告」和一個 section。區塊內放 h2「維修」與 p「小火車暫停」。',
        '<div>今日公告</div>\n<div>維修</div>\n<div>小火車暫停</div>',
        '<main>\n  <h1>今日公告</h1>\n  <section>\n    <h2>維修</h2>\n    <p>小火車暫停</p>\n  </section>\n</main>',
        [('count','main',1),text('main > h1','今日公告'),text('main > section > h2','維修'),text('main > section > p','小火車暫停')],
        '先用 main 包住全部內容。再把維修標題與段落包進同一個 section。',
        '新增一段「表演」，與「維修」並列。該用 h2 還是 h3？',
        ('兩個同層的公告區塊應如何下標題？','兩個都用 h2','一律改成 h1','第二個必定用 h3','標題層級呈現內容關係，同層區塊應使用相同層級。')),

    web('點標籤就能輸入','label · for',
        'label 的 for 對應控制項的 id。文字靠近欄位只代表視覺上相鄰，明確關聯後點標籤也能聚焦欄位。',
        '把「姓名」標籤和文字輸入框 #guest 關聯起來，保留 id。',
        '<label>姓名</label>\n<input id="guest" type="text">',
        '<label for="guest">姓名</label>\n<input id="guest" type="text">',
        [text('label[for="guest"]','姓名'),('prop','input#guest','type','text'),('labelled','#guest','姓名')],
        'for 的值填 guest，不加井號。試著按一下文字。',
        '只保留 placeholder，再輸入名字。原本用來解釋欄位的文字還看得到嗎？',
        ('標籤 for 應對應欄位的哪個屬性？','id','value','type','id 負責識別欄位。value 是欄位內容，type 指定控制項類型。')),
    web('張數要落在範圍內','number · min · max · required',
        'number 欄位能檢查數字。min、max 限定範圍，required 拒絕空白，step 設定容許的間隔。前端限制方便輸入，真正服務仍須在後端驗證。',
        '保留 #qty，設定必填的數字欄，允許 1 至 6 的整數。空白、0、1.5、7 要判為無效。',
        '<label for="qty">張數</label>\n<input id="qty" type="number">',
        '<label for="qty">張數</label>\n<input id="qty" type="number" min="1" max="6" step="1" required>',
        [('prop','#qty','type','number'),('labelled','#qty','張數'),
         *[('valid','#qty',v,ok) for v,ok in [('',False),('0',False),('1',True),('1.5',False),('6',True),('7',False)]]],
        '在 input 上加 min、max、step 與 required。數字欄預設的 step 也是 1。',
        '把 max 改為 4，手動輸入 5。瀏覽器可能允許輸入，但欄位有效性會改變。',
        ('要拒絕完全沒填的值，哪個屬性最直接？','required','min','step','min 約束有填入的數值。空值是否允許要由 required 指定。')),
    web('畫面和資料分開','select · option · value',
        '下拉選單可以向人顯示易懂的名稱，同時保留給程式使用的值。selected 表示初始選取項目。',
        '保留 #ticket 選單和標籤。依序放「全票」值 full、「半票」值 half，預設選取半票。',
        '<label for="ticket">票別</label>\n<select id="ticket">\n  <option>全票</option>\n</select>',
        '<label for="ticket">票別</label>\n<select id="ticket">\n  <option value="full">全票</option>\n  <option value="half" selected>半票</option>\n</select>',
        [('labelled','#ticket','票別'),('count','#ticket option',2),text('#ticket option[value="full"]:first-child','全票'),
         text('#ticket option[value="half"]:nth-child(2)','半票'),('prop','#ticket','value','half')],
        'option 的標籤內放顯示文字。開頭標籤的 value 放程式值，第二個選項加 selected。',
        '讓全票成為初始選項，觀察顯示的文字與 value 有何不同。',
        ('畫面顯示「半票」，指定 value="half"。選單 value 是什麼？','half','半票','selected','選取該選項時讀到 value 指定的字串。')),
    web('預覽不應送出表單','button · type',
        '一般表單裡沒有指定 type 的按鈕通常會觸發送出。預覽或加減張數的按鈕應明確使用 type="button"。',
        '在 form 內依序保留「預覽」和「預約」。前者是一般按鈕，後者是送出按鈕，兩個都明確指定 type。',
        '<form>\n  <button>預覽</button>\n  <button>預約</button>\n</form>',
        '<form>\n  <button type="button">預覽</button>\n  <button type="submit">預約</button>\n</form>',
        [text('form button[type="button"]:first-of-type','預覽'),text('form button[type="submit"]:nth-of-type(2)','預約')],
        'button 是元素名，也是其中一個 type 值。送出的 type 值是 submit。',
        '加入第三個 type="reset" 的按鈕與文字欄位，測試能否回到初始值。預覽中不會真的送出。',
        ('只想調整數量，適合哪一種按鈕？','type="button"','type="submit"','type="reset"','一般按鈕沒有表單送出的預設行為。')),
    web('拼出預約單','form · name · 原生驗證',
        'id 讓標籤找到欄位，name 是組成表單資料時的欄名。使用者需要清楚知道要填什麼，以及按下按鈕會做什麼。',
        '在 form 內加入標籤「信箱」和必填的 email 欄位，id 與 name 均為 email。再放一個 type="submit" 的「預約」按鈕。',
        '<form>\n  <input>\n  <button>預約</button>\n</form>',
        '<form>\n  <label for="email">信箱</label>\n  <input type="email" id="email" name="email" required>\n  <button type="submit">預約</button>\n</form>',
        [('count','form input#email[name="email"][type="email"]',1),('labelled','#email','信箱'),
         ('valid','#email','',False),('valid','#email','abc',False),('valid','#email','a@example.org',True),text('form button[type="submit"]','預約')],
        '先完成 W06 的標籤關聯，再補 type、name 和 required。',
        '使用範例信箱 a@example.org，比較漏打 @ 和完全空白的提示。請勿填入個人資料。',
        ('控制項的哪個屬性會當作送出資料的欄名？','name','id','placeholder','name 參與建立表單資料。id 主要用來識別元素及建立關聯。')),
    web('只替公告改色','class · 選擇器',
        'CSS 規則由選擇器與宣告組成。句點接類別名可選出具有該 class 的元素，避免影響其他段落。',
        '只將 .alert 的文字設為 #9d174d，保留普通段落原有的 #22394d。',
        'p { color: #9d174d; }','.alert { color: #9d174d; }',
        [style('.alert','color','rgb(157, 23, 77)'),style('p:not(.alert)','color','rgb(34, 57, 77)')],
        '把 p 換成 .alert。注意 HTML 的 class 值沒有句點。',
        '替普通段落也加上 alert 類別，看看哪些段落會一起改色。',
        ('類別名為 alert 的 CSS 選擇器是什麼？','.alert','#alert','alert','句點選類別，井號選 id，直接寫名稱則選元素。'),
        'css','<p>今日正常開園</p>\n<p class="alert">末班車 17:30</p>'),
    web('文字沿著階層傳下去','繼承 · font-size',
        '文字顏色和字級通常可從父元素繼承。若子元素本身已有指定值，會使用自己的值。邊框、內距通常不繼承。',
        '讓 .sign 和裡面的 span 都呈現 20px，外部的 p 保留 16px。',
        '.sign span { font-size: 20px; }','.sign { font-size: 20px; }',
        [style('.sign','fontSize','20px'),style('.sign span','fontSize','20px'),style('p','fontSize','16px')],
        '在 .sign 設一個字級，讓裡面的 span 繼承它。',
        '只替 span 加上 14px。父元素的字級是否被反向改小？',
        ('父元素指定字級時，沒有另設字級的 span 通常怎麼顯示？','繼承父元素的字級','固定 12px','隱藏文字','font-size 是會繼承的屬性，除非子元素另有套用值。'),
        'css','<div class="sign">月台 <span>A</span></div>\n<p>遊園列車</p>'),
    web('卡片到底有多寬','box-sizing · padding · border',
        '預設 content-box 的 width 只計內容。切成 border-box，設定的 width 會包含左右內距和邊框。外距仍另外計算。',
        '讓 .ticket 的實際外框寬度為 200px，保留四邊各 16px 內距與 2px 實線邊框，使用 border-box。',
        '.ticket { width: 200px; padding: 16px; border: 2px solid teal; }',
        '.ticket {\n  box-sizing: border-box;\n  width: 200px;\n  padding: 16px;\n  border: 2px solid teal;\n}',
        [style('.ticket','boxSizing','border-box'),('width','.ticket',200),style('.ticket','padding','16px'),
         style('.ticket','borderWidth','2px'),style('.ticket','borderStyle','solid')],
        '加上 box-sizing: border-box。比較前後外框的寬度數字。',
        '切回 content-box，算算 200 + 16 × 2 + 2 × 2 是否等於畫面量到的寬度。',
        ('200px 的 border-box 扣除左右各 16px 內距與 2px 邊框，內容寬幾像素？','164','200','236','兩側共占 36 像素，內容剩 164 像素。'),
        'css','<div class="ticket">海灣通行證</div>'),
    web('同一色票重複用','CSS 自訂屬性 · var()',
        '自訂屬性以兩個連字號開頭。把品牌色放在共同祖先，再用 var() 引用它，換色時只需調整一處。',
        '在 :root 設 --accent 為 #046c68，讓標題文字和按鈕背景都隨這個變數改變。',
        ':root { --accent: #046c68; }\nh2 { color: #046c68; }',
        ':root { --accent: #046c68; }\nh2 { color: var(--accent); }\nbutton { background: var(--accent); }',
        [style('h2','color','rgb(4, 108, 104)'),style('button','backgroundColor','rgb(4, 108, 104)'),
         ('variable',':root','--accent','#903050'),style('h2','color','rgb(144, 48, 80)'),style('button','backgroundColor','rgb(144, 48, 80)')],
        '兩個屬性都要讀取 var(--accent)。驗收還會換一個顏色測試。',
        '改成 #903050。觀察文字與按鈕是否一起換色。',
        ('只改 --accent，哪個宣告會跟著換色？','color: var(--accent)','color: teal','color: #046c68','var() 讀取自訂屬性的當前值，寫死的顏色不會自動更新。'),
        'css','<h2>樂園通行證</h2>\n<button type="button">查看票券</button>'),
    web('畫出限定通行證','類別組合 · 盒模型',
        '共用外框可以放在 .pass，只有同時帶有 special 類別的卡片才需要覆寫邊框。兩個類別之間若加空格，會改為尋找後代。',
        '兩張 .pass 都要有 12px 內距、8px 圓角和 2px 實線框。一般卡邊框 #24506a，限定卡 #a53162。',
        '.pass { padding: 4px; }',
        '.pass {\n  padding: 12px;\n  border-radius: 8px;\n  border: 2px solid #24506a;\n}\n.pass.special { border-color: #a53162; }',
        [*[style(s,k,v) for s in ['.pass:not(.special)','.pass.special'] for k,v in
           [('padding','12px'),('borderRadius','8px'),('borderWidth','2px'),('borderStyle','solid')]],
         style('.pass:not(.special)','borderColor','rgb(36, 80, 106)'),style('.pass.special','borderColor','rgb(165, 49, 98)')],
        '先寫共用的邊框，再用 .pass.special 覆寫 border-color。',
        '把 .pass.special 改成 .pass .special。當兩個 class 都在同一個元素上，結果為何改變？',
        ('同一元素上同時有 pass 和 special，該用哪個選擇器？','.pass.special','.pass .special','pass > special','相連的類別選擇器會要求同一個元素同時符合兩個條件。'),
        'css','<p class="pass">一般通行證</p>\n<p class="pass special">限定通行證</p>'),

    web('讓三座設施排成一列','display · flex · gap',
        '設為 flex 的容器會把直接子元素排成彈性項目。主軸預設沿著文字排列方向，gap 控制相鄰項目的空隙。',
        '將 .rides 改成彈性容器，讓三個項目排成同一橫列，相隔 12px。',
        PAINT+'.rides { gap: 12px; }',PAINT+'.rides { display: flex; gap: 12px; }',
        [style('.rides','display','flex'),style('.rides','columnGap','12px'),('columns','.rides',3)],
        '把 display: flex 寫在包住三個項目的 .rides 上。',
        '把 gap 改成 0 再改成 24px。第一項和容器外緣的距離改變了嗎？',
        ('要讓三個子項目參與同一個 Flexbox，display: flex 加在哪裡？','共同的父元素','最後一個子項目','各自的文字上','父容器指定排版方式，直接子元素才會以共同的主軸排列。'),
        'css',PANELS),
    web('標題靠左按鈕靠右','justify-content · align-items',
        '橫向 Flexbox 的 justify-content 負責主軸上的空間，align-items 處理交叉軸。space-between 把剩餘空間放到項目之間。',
        '維持橫向 Flexbox。讓 .bar 內的文字和按鈕分居左右兩端，垂直置中。',
        '.bar { display: flex; height: 90px; }',
        '.bar {\n  display: flex;\n  height: 90px;\n  justify-content: space-between;\n  align-items: center;\n}',
        [style('.bar','display','flex'),style('.bar','justifyContent','space-between'),style('.bar','alignItems','center'),('columns','.bar',2)],
        '先設定主軸 space-between，再用 align-items: center 調整高度方向。',
        '改成 flex-direction: column。觀察主軸與交叉軸對應的方向。',
        ('在預設橫向排列裡，什麼設定能使項目垂直置中？','align-items: center','gap: 0','justify-content: center','交叉軸沿垂直方向，align-items 控制其對齊。'),
        'css','<div class="bar">\n  <span>今日行程</span>\n  <button type="button">新增</button>\n</div>'),
    web('兩欄設施清單','Grid · fr',
        '格線容器可以直接指定欄位。兩個 1fr 將可分配的寬度等分成兩份，第三個子元素會排到下一列。',
        '把 .rides 設為 Grid，兩欄等寬，水平與垂直間距都是 10px。',
        PAINT+'.rides { display: grid; }',
        PAINT+'.rides {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 10px;\n}',
        [style('.rides','display','grid'),('columns','.rides',2),('equal','.rides'),style('.rides','gap','10px')],
        'grid-template-columns 可以寫 1fr 1fr，也能用 repeat(2, 1fr)。',
        '把分配比例改成 2fr 1fr，比較兩欄在扣掉間距後的寬度。',
        ('兩個 1fr 之間有 10px 間距，如何計算欄寬？','先扣間距再等分','直接用容器的一半','每欄扣兩次間距','當內容不限制最小尺寸時，fr 等分的是排除間距後的可用空間。'),
        'css',PANELS),
    web('讓頭條橫跨兩欄','grid-column · 格線編號',
        '格線由邊界編號。1 是第一條線，-1 代表明確格線的最後一條線。1 / -1 讓元素橫跨所有明確欄位。',
        '保留 .rides 的兩欄 Grid，讓第一個項目單獨占滿整列，另外兩項在第二列平分寬度。',
        PAINT+'.rides { display:grid; grid-template-columns: 1fr 1fr; gap:10px; }',
        PAINT+'.rides { display:grid; grid-template-columns: 1fr 1fr; gap:10px; }\n.rides > :first-child { grid-column: 1 / -1; }',
        [style('.rides','display','grid'),('banner','.rides')],
        '用 :first-child 選第一個項目，再指定它的起訖格線。',
        '把 Grid 改成三欄。比較 grid-column: 1 / -1 和 1 / 3 的占用範圍。',
        ('明確設定三欄時，grid-column: 1 / -1 會跨幾欄？','三欄','一欄','兩欄','-1 由終點倒數，指到最後一條明確格線。'),
        'css',PANELS),
    web('排好兩張售票卡','巢狀 Grid 與 Flexbox',
        '外層決定卡片如何分欄，內層處理每張卡的文字與按鈕。每一層有各自的直接子元素，排版規則分開設定。',
        '讓 .board 為兩欄等寬 Grid，相隔 16px。每個 article 用直向 Flexbox 排列，內部間距 8px。',
        'article { background: #e6f4f2; padding: 12px; }',
        'article { background: #e6f4f2; padding: 12px;\n  display: flex; flex-direction: column; gap: 8px;\n}\n.board { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }',
        [style('.board','display','grid'),('columns','.board',2),('equal','.board'),style('.board','columnGap','16px'),
         *[style('article:'+pos,key,val) for pos in ['first-child','last-child'] for key,val in [('display','flex'),('flexDirection','column'),('rowGap','8px')]]],
        '外面的 .board 先分兩欄。每張 article 再設定 display: flex 和 flex-direction: column。',
        '把第二張卡的標題拉長，觀察內層與外層各自控制什麼。',
        ('要把每張卡中的按鈕放到文字下方，應調整哪個容器？','各自的 article','最外層的 body','只改按鈕文字','article 直接包住文字與按鈕。外層排的是兩張卡本身。'),
        'css','<div class="board">\n  <article><b>全票</b><button>購買</button></article>\n  <article><b>半票</b><button>購買</button></article>\n</div>'),
    web('窄螢幕不要超出去','百分比 · max-width',
        '固定寬度在小螢幕可能超出可視範圍。使用百分比隨父元素縮小，再用 max-width 限制大螢幕上的上限。預覽頁左右各留 16px。',
        '讓 .pass 填滿可用寬度，最多 400px。在 320px 寬時應為 288px，在 640px 寬時為 400px。',
        '.pass { background:#f9dce7; width:400px; }',
        '.pass { background:#f9dce7; width:100%; max-width:400px; }',
        [('width','.pass',288,400),('fits','body')],
        'width 設為 100%，另外寫 max-width: 400px。',
        '改成 width: 100vw。它會把 body 的兩側邊距扣掉嗎？',
        ('父元素只有 288px 可用時，width:100% 且 max-width:400px 會多寬？','288px','400px','688px','百分比跟著父元素的內容寬度，最大值只限制上界。'),
        'css','<div class="pass">星光通行證</div>',widths=(320,640)),
    web('空間不足就換行','flex-wrap · 最小尺寸',
        '彈性容器預設不換行。當項目有最小寬度、又需要保留文字空間時，用 wrap 允許剩下的項目另起一行。',
        '保留每張卡至少 120px 與 8px 間距。320px 預覽第一排放兩張，640px 第一排放三張，頁面不橫向溢出。',
        PAINT+'.rides { display:flex; gap:8px; }\n.rides > div { min-width:120px; box-sizing:border-box; }',
        PAINT+'.rides { display:flex; gap:8px; flex-wrap:wrap; }\n.rides > div { min-width:120px; box-sizing:border-box; }',
        [style('.rides','flexWrap','wrap'),style('.rides','gap','8px'),style('.rides > div','minWidth','120px'),('columns','.rides',2,3),('fits','body')],
        '替父容器補 flex-wrap: wrap。三張至少要 376px 才能同列。',
        '改成每張至少 150px，預測 320px 畫面第一排可以容納幾張。',
        ('三張各 120px，兩個間隔各 8px，至少要多寬才能同排？','376px','360px','384px','三張卡只有兩個相鄰間隔，所以是 360 加 16。'),
        'css',PANELS,widths=(320,640)),
    web('在五百像素換欄','@media · min-width',
        '先設窄螢幕的基本樣式。當預覽框的可視寬度達到斷點，媒體查詢內的宣告才會參與套用。斷點測的是視窗寬度。',
        '將 .rides 設為 Grid。小於 500px 一欄，從 500px 起三欄等寬，保留 10px 間距。',
        PAINT+'.rides { display:grid; gap:10px; }',
        PAINT+'.rides { display:grid; gap:10px; }\n@media (min-width: 500px) {\n  .rides { grid-template-columns: repeat(3, 1fr); }\n}',
        [style('.rides','display','grid'),style('.rides','gap','10px'),('columns','.rides',1,1,3,3),('equal','.rides'),('fits','body')],
        '使用 @media (min-width: 500px) 包住寬版規則，驗收也會比較 499 與 500。',
        '把 min-width 改成 501px。觀察哪個邊界測試會失敗。',
        ('在剛好 500px 寬時，min-width: 500px 成立嗎？','成立','要 501px 才成立','只在小於 500px 時成立','最小寬度條件包含指定的邊界。'),
        'css',PANELS,widths=(320,499,500,640)),
    web('處理很長的票券編號','overflow-wrap · 文字換行',
        '長串沒有空格的文字可能超出盒子。overflow-wrap: anywhere 允許必要時在字中斷行，保留可閱讀的完整內容。',
        '保留編號與 16px 字級。讓 .code 在 320px 和 640px 都能顯示全文，不裁切、不產生橫向捲動。使用 overflow-wrap: anywhere。',
        '.code { background:#edf1ff; font-size:16px; }',
        '.code { background:#edf1ff; font-size:16px; overflow-wrap:anywhere; }',
        [text('.code','PARK-'+'A'*52),style('.code','overflowWrap','anywhere'),style('.code','fontSize','16px'),
         ('fits','.code'),('fits','body')],
        '修改處理長字串的斷行規則。只設 overflow: hidden 會藏起文字。',
        '試著替編號每四碼增加一個空格，看看斷行點如何改變。',
        ('若要讀到完整編號，直接用 overflow: hidden 有什麼風險？','超出的文字可能被裁掉','字串會自動換成中文','瀏覽器會改寫編號','裁切只改變可見區域，沒有替長字串增加合適的換行位置。'),
        'css','<p class="code">PARK-'+'A'*52+'</p>',widths=(320,640)),
    web('讓售票卡適合手機','行動優先 · 可按範圍',
        '版面改變時，控制項仍需容易操作。這個練習替購票按鈕保留至少 44px 高度，同時讓文字和按鈕能隨容器重排。',
        '將 .bar 設成 Flexbox，間距 12px。小於 480px 時直排，從 480px 起橫排，按鈕至少 44px 高，內容不能橫向溢出。',
        '.bar { display:flex; gap:12px; }',
        '.bar { display:flex; gap:12px; flex-direction:column; }\nbutton { min-height:44px; }\n@media (min-width:480px) {\n  .bar { flex-direction:row; }\n}',
        [style('.bar','display','flex'),style('.bar','gap','12px'),style('.bar','flexDirection','column','column','row','row'),
         ('heightMin','button',44),('columns','.bar',1,1,2,2),('fits','body')],
        '先寫 flex-direction: column，再以媒體查詢切回 row。用 min-height 保留按鈕可按高度。',
        '把按鈕文字改為「購買本日限定套票」，在窄螢幕檢查是否仍能完整閱讀。',
        ('按鈕文字可能換成兩行時，為什麼用 min-height？','內容需要時仍可增高','高度會永遠固定','可以省略按鈕文字','最小高度保留下限，也允許內容把控制項撐高。'),
        'css','<div class="bar">\n  <span>全日通行證 · 120 元</span>\n  <button type="button">購票</button>\n</div>',widths=(320,479,480,640)),

    web('把總價寫上看板','const · textContent',
        '瀏覽器把 HTML 整理成文件物件模型，簡稱 DOM。querySelector 用 CSS 選擇器找到第一個元素，textContent 會把指定的值當文字放進去。',
        '計算單價 price 乘張數 qty。將「240 元」寫入 #result，試著修改張數再預覽。',
        'const price = 80;\nconst qty = 3;\n'+RESULT+"out.textContent = price + ' 元';",
        'const price = 80;\nconst qty = 3;\n'+RESULT+"out.textContent = price * qty + ' 元';",
        [text('#result','240 元')],
        '先做乘法，再把算好的數字和單位接起來。',
        '將 qty 改成 5 再預覽。若剛才直接寫「240 元」，這次結果會跟著變嗎？',
        ('document.querySelector("#result") 會找什麼？','第一個 id 為 result 的元素','所有 result 類別','一個變數的數值','querySelector 接受 CSS 選擇器。# 指定元素的 id。'),
        'js',DISPLAY,samples=[sample('每張 45 元，買 2 張','90 元',price=45,qty=2),
                              sample('每張 120 元，買 5 張','600 元',price=120,qty=5)]),
    web('字串相加還是數字相加','Number · value',
        'input 的 value 讀回來是字串。加號遇到字串可能做文字串接。先用 Number 轉成數字，再進行加法。',
        '讀取 #qty 的初始字串值 2，再加上一張贈票，把 3 寫到 #result。修改 HTML 中的初始值後也要能計算。',
        QTY+'out.textContent = qty.value + 1;', QTY+'out.textContent = Number(qty.value) + 1;',
        [text('#result',3)],
        '先確認 Number(qty.value) 是數字，才加 1。',
        '把 HTML 的 value 改為 4 再預覽，對比結果 5 和字串 41。',
        ('JavaScript 的 "2" + 1 結果是什麼？','字串 "21"','數字 3','數字 2','有一邊是字串時，加號會做串接。要做數值加法先轉型。'),
        'js',NUM.replace('value="1"','value="2"'),
        samples=[dict(label=f'張數 {v}',field=['#qty',str(v)],tests=[text('#result',v+1)]) for v in (4,6)]),
    web('判斷是否開放入場','if · else · 邊界',
        '條件成立才進入 if 的區塊，否則執行 else。門檻的文字「至少」包含剛好相等的情況。',
        '剩餘座位 seats 至少等於需求 need 時顯示「可入場」，不足時顯示「候補」。',
        "const seats = 3;\nconst need = 3;\n"+RESULT+"if (seats > need) {\n  out.textContent = '可入場';\n} else {\n  out.textContent = '候補';\n}",
        "const seats = 3;\nconst need = 3;\n"+RESULT+"if (seats >= need) {\n  out.textContent = '可入場';\n} else {\n  out.textContent = '候補';\n}",
        [text('#result','可入場')],
        '兩邊都是 3 時，嚴格大於不成立。需要一個包含等號的比較。',
        '將 seats 改成 2，再改成 4，確認兩個分支都曾被執行。',
        ('需求為 3，座位也有 3，哪個比較成立？','seats >= need','seats > need','seats < need','兩個值相等。大於等於會包含這個邊界。'),
        'js',DISPLAY,samples=[sample('剩 2 席，需要 3 席','候補',seats=2,need=3),
                              sample('剩 5 席，需要 4 席','可入場',seats=5,need=4)]),
    web('篩出預算內的票','Array.filter · join',
        '陣列保存一串值。filter 對每個值執行條件函式，保留成立者組成新陣列。join 把陣列項目用指定的分隔文字連起來。',
        '保留陣列中不超過 80 的所有票價和原先順序，在 #result 顯示「50、80、0」。',
        "const prices = [50, 120, 80, 0];\n"+RESULT+"const cheap = prices.filter(p => p < 80);\nout.textContent = cheap.join('、');",
        "const prices = [50, 120, 80, 0];\n"+RESULT+"const cheap = prices.filter(p => p <= 80);\nout.textContent = cheap.join('、');",
        [text('#result','50、80、0')],
        '條件寫在箭頭右邊。保留剛好 80 與免費的 0。',
        '在陣列開頭再加一個 50。觀察 filter 會不會順便幫忙去重。',
        ('篩選後原本的 prices 會發生什麼事？','原陣列仍保留四個值','被改成三個值','自動排序','此處回呼只做比較。filter 把通過條件的值收進新陣列。'),
        'js',DISPLAY,samples=[sample('重複與邊界 [80, 81, 80, 12]','80、80、12',prices=[80,81,80,12]),
                              sample('全部超出預算 [120, 90]','',prices=[120,90])]),
    web('把優惠票價排成一行','Array.map · 樣板字串',
        'map 將每個輸入對應成一個輸出，元素數量不變。樣板字串用反引號包住，${...} 內能放計算式。',
        '把原本的三個票價都換算成半價，顯示「25 元 / 40 元 / 60 元」。',
        "const prices = [50, 80, 120];\n"+RESULT+"out.textContent = prices.join(' / ');",
        "const prices = [50, 80, 120];\n"+RESULT+"const half = prices.map(p => `${p / 2} 元`);\nout.textContent = half.join(' / ');",
        [text('#result','25 元 / 40 元 / 60 元')],
        '先用 map 處理每個價格，除以 2 後附上「 元」。最後用 join 串接。',
        '如果多出 75 元一張的票，半價帶有小數。請先說明你的捨入規則再改寫。',
        ('把三個票價各換成半價，要保留三筆對應，最適合哪個方法？','map','filter','join','map 是逐項轉換，filter 負責挑選，join 則把結果串成文字。'),
        'js',DISPLAY,samples=[sample('不同票價 [100, 0, 20, 80]','50 元 / 0 元 / 10 元 / 40 元',prices=[100,0,20,80]),
                              sample('只有一種票 [70]','35 元',prices=[70])]),
    web('點一下打開售票窗','click · addEventListener',
        'addEventListener 登記事件發生時要呼叫的函式。沒有按下按鈕前，畫面應留在初始狀態。',
        '初始文字為「尚未開放」。每次按下 #open，都把 #result 改成「開始售票」。',
        RESULT+"const openBtn = document.querySelector('#open');\nout.textContent = '開始售票';",
        RESULT+"const openBtn = document.querySelector('#open');\nopenBtn.addEventListener('click', () => {\n  out.textContent = '開始售票';\n});",
        [text('#result','尚未開放'),event('#open'),text('#result','開始售票'),event('#open'),text('#result','開始售票')],
        '把文字更新放到 click 的回呼函式裡。更新預覽後先看一次，再按按鈕。',
        '新增第二個按鈕把狀態改回「尚未開放」。兩個按鈕是否能多次交替？',
        ('登記事件監聽器時，何時執行裡面的回呼？','事件發生時','每一秒','只在建立變數時','登記動作讓瀏覽器知道事件發生後該呼叫哪個函式。'),
        'js','<button id="open" type="button">開放</button>\n<output id="result">尚未開放</output>'),
    web('連點三下要記得','let · 狀態 · 重複事件',
        '每次點擊都會進入同一個回呼，但函式內宣告的區域變數會重新建立。把計數值放在回呼外面，才能從上次的值繼續。',
        '張數從 0 開始。每按 #plus 一次加 1，連續三次都要正確更新 #result。',
        RESULT+"document.querySelector('#plus').addEventListener('click', () => {\n  let count = 0;\n  count += 1;\n  out.textContent = count;\n});",
        RESULT+"let count = 0;\ndocument.querySelector('#plus').addEventListener('click', () => {\n  count += 1;\n  out.textContent = count;\n});",
        [text('#result',0),*[step for i in range(1,4) for step in [event('#plus'),text('#result',i)]]],
        '把 let count = 0 移到登記監聽器之前。',
        '每次改成加 2。連按三次後重新更新預覽，張數會從哪裡開始？',
        ('為什麼起始程式按三下仍顯示 1？','每次進入函式都把 count 設回 0','按鈕只能按一次','let 不能改值','變數宣告在回呼內，每次事件都會建立一個新的區域計數值。'),
        'js',COUNTER),
    web('輸入張數就重算','input · 事件目標',
        'input 事件會在使用者改動欄位內容時觸發。事件物件的 target 指向觸發事件的元素，可讀取當下的 value。',
        '單價 80 元，初始 1 張。輸入不同張數後立即把新的「金額 元」寫入 #result，無須按確定。',
        QTY+"qty.addEventListener('click', e => {\n  out.textContent = Number(e.target.value) * 80 + ' 元';\n});",
        QTY+"qty.addEventListener('input', e => {\n  out.textContent = Number(e.target.value) * 80 + ' 元';\n});",
        [text('#result','80 元'),event('#qty',3),text('#result','240 元'),event('#qty',2),text('#result','160 元')],
        '換用 input 事件。click 不代表欄位的值確實改變。',
        '先清空內容再輸入負數，討論為何正式表單還需要額外驗證。',
        ('用鍵盤修改張數時，希望立刻更新金額，該監聽哪個事件？','input','click','mouseover','input 對應使用者對欄位內容的修改。滑鼠移動或按一下都不代表內容改變。'),
        'js',NUM),
    web('切換收藏的外觀','classList.toggle · 狀態',
        'classList.toggle 會加上缺少的類別，或移除已存在的類別，並回傳切換後是否擁有它。CSS 負責呈現該狀態。',
        '每次按 #star 切換 active 類別。初始無 active，按一次出現，再按一次消失。',
        "const star = document.querySelector('#star');\nstar.addEventListener('click', () => {\n  star.classList.add('active');\n});",
        "const star = document.querySelector('#star');\nstar.addEventListener('click', () => {\n  star.classList.toggle('active');\n});",
        [('count','#star.active',0),event('#star'),('count','#star.active',1),event('#star'),('count','#star.active',0)],
        'add 只會加上類別。可以改成只有一個參數的 toggle。',
        '修改 .active 的背景色。如何讓看不到顏色的人也知道目前狀態？',
        ('已含 active 的按鈕再呼叫 toggle("active")，結果為何？','移除類別並回傳 false','再加一次 active','類別不變','省略第二個參數時，toggle 會反轉該類別是否存在。'),
        'js','<button type="button" id="star">收藏</button>','button.active { background:#046c68; }'),
    web('加減票不會變成負數','事件共用狀態 · 下限',
        '加和減都會改變同一個計數。把更新邏輯集中到一個函式，先套用下限，再把一致的結果顯示出來。',
        '初始 0 張。按 #plus 加 1，按 #minus 減 1，最少為 0。每次都更新 #result。測試會先減再連按。',
        RESULT+"let n = 0;\nfunction change(delta) {\n  n = n + delta;\n  out.textContent = n;\n}\ndocument.querySelector('#plus').addEventListener('click', () => change(1));",
        RESULT+"let n = 0;\nfunction change(delta) {\n  n = Math.max(0, n + delta);\n  out.textContent = n;\n}\ndocument.querySelector('#plus').addEventListener('click', () => change(1));\ndocument.querySelector('#minus').addEventListener('click', () => change(-1));",
        [text('#result',0),*[step for btn,n in [('minus',0),('plus',1),('plus',2),('minus',1),('minus',0),('minus',0)]
                              for step in [event('#'+btn),text('#result',n)]]],
        'Math.max(0, n + delta) 會取兩者較大的值。記得替第二顆按鈕也登記事件。',
        '加上最多 6 張的上限。加到 6 張後再減一次，結果應該是 5。',
        ('只有畫面不顯示負數，但內部 n 可以變負，會有什麼問題？','下次加一可能仍顯示零','每次都會多加兩張','按鈕位置會改變','狀態本身也要符合範圍。否則畫面顯示的值與下一次計算所用的值不同。'),
        'js','<h2>入場券張數</h2>\n<div class="counter">\n  <button id="minus" type="button">減一張</button>\n  '+COUNTER+'\n</div>',
        css='.counter { display: flex; align-items: center; gap: 12px; }\n#result { order: 1; font-size: 24px; min-width: 2em; text-align: center; }\n#plus { order: 2; }'),

    web('展開資訊也要說明狀態','aria-expanded · hidden',
        '按鈕的 aria-expanded 讓輔助技術知道內容是否展開。與被控制區塊的 hidden 同步，收合時 hidden 為真，aria-expanded 是字串 false。',
        '按下 #toggle 展開或收合 #info，同步更新按鈕的 aria-expanded。初始收合。',
        "const btn = document.querySelector('#toggle');\nconst info = document.querySelector('#info');\nbtn.addEventListener('click', () => {\n  info.hidden = !info.hidden;\n});",
        "const btn = document.querySelector('#toggle');\nconst info = document.querySelector('#info');\nbtn.addEventListener('click', () => {\n  info.hidden = !info.hidden;\n  btn.setAttribute('aria-expanded', String(!info.hidden));\n});",
        [('attr','#toggle','aria-controls','info'),('attr','#toggle','aria-expanded','false'),('prop','#info','hidden',True),
         event('#toggle'),('attr','#toggle','aria-expanded','true'),('prop','#info','hidden',False),
         event('#toggle'),('attr','#toggle','aria-expanded','false'),('prop','#info','hidden',True)],
        '新狀態以 !info.hidden 表示展開。用 setAttribute 更新按鈕的無障礙狀態。',
        '改成預設展開，觀察起始 HTML 的 hidden 與 aria-expanded 要怎麼一起改。',
        ('內容可見時，按鈕的 aria-expanded 應是什麼？','true','false','hidden','可見的展開區塊對應 expanded 為真，hidden 則應為假。'),
        'js','<button id="toggle" type="button" aria-controls="info" aria-expanded="false">票券說明</button>\n<p id="info" hidden>當日可用一次。</p>'),
    web('勾選後才能繼續','change · checked · disabled',
        '核取方塊的目前狀態由 checked 提供。按鈕的 disabled 是布林值。每次 change 事件都要處理勾選與取消兩個方向。',
        '初始 #next 停用。勾選 #agree 時啟用，取消勾選要再次停用。保留標籤「已讀說明」。',
        "const agree = document.querySelector('#agree');\nconst next = document.querySelector('#next');\nagree.addEventListener('change', () => {\n  next.disabled = false;\n});",
        "const agree = document.querySelector('#agree');\nconst next = document.querySelector('#next');\nagree.addEventListener('change', () => {\n  next.disabled = !agree.checked;\n});",
        [('labelled','#agree','已讀說明'),('prop','#next','disabled',True),event('#agree'),('prop','#next','disabled',False),
         event('#agree'),('prop','#next','disabled',True)],
        '用 !agree.checked 取得與勾選狀態相反的布林值。',
        '試著只用鍵盤 Tab 和空白鍵勾選。檢查下一顆按鈕能不能取得焦點。',
        ('應讀哪個屬性判斷方塊目前是否勾選？','checked','value','name','checked 是目前的勾選狀態。value 是控制項要送出的值。'),
        'js','<input id="agree" type="checkbox"><label for="agree">已讀說明</label>\n<button type="button" id="next" disabled>繼續</button>'),
    web('把錯誤留在輸入旁','checkValidity · 即時回饋',
        '欄位已經有最小、最大、間隔和必填規則。checkValidity() 可以詢問瀏覽器目前是否通過限制，顯示適當提示，修正後再恢復計價。',
        '保留原生限制與 aria-live。輸入 1 到 6 的整數時顯示總價，空白、0、1.5 或超過 6 時，顯示「請輸入 1 至 6」。',
        QTY+"qty.addEventListener('input', () => {\n  out.textContent = Number(qty.value) * 80 + ' 元';\n});",
        QTY+"qty.addEventListener('input', () => {\n  out.textContent = qty.checkValidity()\n    ? Number(qty.value) * 80 + ' 元'\n    : '請輸入 1 至 6';\n});",
        [('attr','#result','aria-live','polite'),*[s for val,expect in [('',None),(0,None),('1.5',None),(7,None),(6,480),(1,80)]
          for s in (event('#qty',val),text('#result','請輸入 1 至 6' if expect is None else f'{expect} 元'))]],
        '在回呼中先檢查 qty.checkValidity()，再決定更新金額或提示。',
        '刪掉 required 後只把輸入清空。範圍檢查會拒絕空白嗎？',
        ('使用者把 7 改成 6 時，畫面該怎麼變？','清除錯誤並顯示 480 元','保留錯誤直到重整','顯示 560 元','應在每次 input 重新判斷。修正後要顯示有效結果。'),
        'js',NUM.replace('min="1"','required min="1"').replace('<output','<output aria-live="polite"')),
    web('按名稱搜尋設施','querySelectorAll · forEach · includes',
        'querySelectorAll 取得當下符合的元素集合。每次輸入時逐一檢查文字是否包含關鍵字，設定 hidden。空字串包含在每個字串中。',
        '依 #search 的內容篩選三個 li。只顯示含關鍵字的項目，找不到時全部隱藏，清空時全部復原。',
        "const search = document.querySelector('#search');\nconst items = document.querySelectorAll('li');\nsearch.addEventListener('input', () => {\n  items.forEach(item => { item.hidden = false; });\n});",
        "const search = document.querySelector('#search');\nconst items = document.querySelectorAll('li');\nsearch.addEventListener('input', () => {\n  items.forEach(item => {\n    item.hidden = !item.textContent.includes(search.value);\n  });\n});",
        [('visibleList','li','小火車|雲霄車|摩天輪'),event('#search','車'),('visibleList','li','小火車|雲霄車'),
         event('#search','摩天'),('visibleList','li','摩天輪'),event('#search','魚'),('visibleList','li',''),
         event('#search',''),('visibleList','li','小火車|雲霄車|摩天輪')],
        'includes 為真時要顯示，所以 hidden 需要取相反的值。每次都要更新每一列。',
        '輸入前後有空格的關鍵字，再用 trim() 去掉頭尾空格，觀察差異。',
        ('只隱藏不符合的項目，卻忘了讓符合的項目復原，會發生什麼事？','清空搜尋仍可能看不見舊項目','所有項目永遠都會顯示','會自動新增清單','同一個 DOM 元素會保留上一次的 hidden 值。每次重新篩選都需更新它。'),
        'js','<label for="search">找設施</label>\n<input type="search" id="search">\n<ul><li>小火車</li><li>雲霄車</li><li>摩天輪</li></ul>'),
    web('完成互動售票台','表單 · 共用更新函式 · 響應式排版',
        '一張訂單同時由票別和張數決定。讓兩個控制項都呼叫同一個更新函式，先檢查輸入，再計算總額。最後在窄螢幕和寬螢幕重做相同操作。',
        '保留標籤、票價和張數限制。全票 80、半票 40，張數限 1 到 6。票別或張數改變都要更新 #result，無效時寫「張數有誤」。寬度小於 480px 時 .order 直排，從 480px 起橫排，不可水平溢出。',
        dict(css='.order { display: flex; gap: 18px; }\n'+TICKET_STYLE,js=QTY+"const ticket = document.querySelector('#ticket');\nfunction total() {\n  out.textContent = Number(qty.value) * 80 + ' 元';\n}\nqty.addEventListener('input', total);"),
        dict(css='.order { display: flex; flex-direction: column; gap: 18px; }\n@media (min-width: 480px) {\n  .order { flex-direction: row; }\n}\n'+TICKET_STYLE,
             js=QTY+"const ticket = document.querySelector('#ticket');\nfunction total() {\n  out.textContent = qty.checkValidity()\n    ? Number(qty.value) * Number(ticket.value) + ' 元'\n    : '張數有誤';\n}\nqty.addEventListener('input', total);\nticket.addEventListener('change', total);\ntotal();"),
        [('labelled','#qty','張數'),('labelled','#ticket','票別'),('attr','#result','aria-live','polite'),
         ('columns','.order',1,1,2,2),('fits','body'),text('#result','80 元'),event('#qty',3),text('#result','240 元'),
         ('change','#ticket','40'),text('#result','120 元'),event('#qty',7),text('#result','張數有誤'),
         ('change','#ticket','80'),text('#result','張數有誤'),event('#qty',0),text('#result','張數有誤'),
         event('#qty',1),text('#result','80 元'),event('#qty',''),text('#result','張數有誤'),
         event('#qty','1.5'),text('#result','張數有誤'),event('#qty',6),text('#result','480 元')],
        '本題要同時改 CSS、JavaScript。版面參考 W25，驗證參考 W38。替票別的 change 和張數的 input 都登記 total。',
        '加一種 60 元的優待票。測試切換票別、清空張數、恢復到 6，並在兩種寬度確認輸出可讀。',
        ('使用者先輸入錯誤張數，再改票別，總價區應顯示什麼？','仍顯示張數有誤','改用上次有效的總價','自動顯示零元','每次重新計算都要先確認整份輸入有效，票別的改變不會修好張數。'),
        'js',TICKET,widths=(320,479,480,640)),
]
