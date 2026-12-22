"""PE19　每項測試開新的瀏覽器環境，使用專為練習建立的頁面。"""
from playwright.sync_api import sync_playwright, expect

page_html = """<!doctype html><meta charset="utf-8">
<label>任務<input id="title"></label>
<button id="add">新增</button><ul id="tasks"></ul>
<script>
const list = document.querySelector('#tasks');
const field = document.querySelector('#title');
const items = JSON.parse(localStorage.getItem('items') || '[]');
function save() { localStorage.setItem('items', JSON.stringify(items)); }
function draw() {
  list.replaceChildren();
  for (const item of items) {
    const row = document.createElement('li');
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = item.done;
    box.onchange = () => { item.done = box.checked; save(); };
    label.append(box, item.text);
    row.append(label);
    list.append(row);
  }
}
draw();
document.querySelector('#add').onclick = () => {
  const text = field.value.trim();
  if (text) { items.push({text, done:false}); field.value = ''; save(); draw(); }
};
</script>"""


def test(browser, scenario, help_button=False, disabled=False):
    with browser.new_context() as context:
        html = ('<button>說明</button>' if help_button else '') + page_html
        if disabled:
            html += "<script>document.querySelector('#add').onclick = null</script>"
        context.route("**/*", lambda r: r.fulfill(content_type="text/html; charset=utf-8", body=html))
        page = context.new_page()
        page.goto("https://lesson.test/")
        page.get_by_label("任務").fill("  " if scenario == "blank" else "練習")
        page.get_by_role("button", name="新增", exact=True).click()
        rows = page.get_by_role("listitem")
        if scenario == "blank":
            expect(rows).to_have_count(0)
            return
        try:
            expect(rows).to_have_count(1, timeout=1200)
        except AssertionError:
            if disabled:
                print("成功抓到按鈕能點、清單卻沒更新的錯誤")
                return
            raise
        assert not disabled
        task = page.get_by_role("checkbox", name="練習")
        task.check()
        if scenario == "reload":
            page.reload()
        expect(task).to_be_checked()


with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for extra in (False, True):
        for case in ("blank", "check", "reload"):
            test(browser, case, help_button=extra)
            print("說明按鈕", extra, case, "通過")
    test(browser, "check", disabled=True)
    browser.close()
