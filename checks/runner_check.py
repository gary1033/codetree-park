"""Run the editor through the real course UI using fresh browser profiles.

python -X utf8 -B checks/runner_check.py [--all] [--live] [--browser firefox]
All user input is synthetic. No remote compiler or third-party media is used.
"""
import argparse
import json
import re
import sys
import threading
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))
from site_config import SITE

PREFIX = urlsplit(SITE).path


class Site(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        if not self.path.startswith(PREFIX):
            self.send_error(404)
            return
        self.path = "/" + self.path[len(PREFIX) :]
        super().do_GET()


@contextmanager
def pages(live):
    if live:
        yield SITE
        return
    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Site, directory=str(ROOT / "docs"))) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield "http://127.0.0.1:" + str(server.server_port) + PREFIX
        finally:
            server.shutdown()
            thread.join()


def wait_result(p):
    p.wait_for_selector('[data-running="false"]', timeout=240000)
    return p.locator(".result-area").get_attribute("data-state")


def start(p, button="execute"):
    p.locator(f'[data-lab="{button}"]').click()
    state = wait_result(p)
    if p.locator("[data-lab=compat]").is_visible():
        with p.expect_navigation(wait_until="load"):
            p.locator("[data-lab=compat]").click()
        assert p.evaluate("crossOriginIsolated")
        p.locator(f'[data-lab="{button}"]').click()
        state = wait_result(p)
    return state


def fresh(browser, base):
    ctx = browser.new_context(
        viewport={"width": 1360, "height": 860}, reduced_motion="reduce", accept_downloads=True
    )
    ctx.set_default_timeout(10000)
    ctx.set_default_navigation_timeout(75000)
    page = ctx.new_page()
    errors = []
    requests = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    def record(req):
        url = req.url
        if not url.startswith("http"):
            return
        requests.append(url)
        if not url.startswith(base) or req.method != "GET" or req.post_data:
            errors.append(f"unexpected request {req.method} {url[:180]}")
        if "RUNNER_PRIVATE" in url:
            errors.append("private text in URL")

    ctx.on("request", record)
    return page, errors, requests


@contextmanager
def block_network(ctx):
    # Playwright WebKit's offline switch can reject even a one-line blob:
    # worker. Deny HTTP(S) explicitly there, keeping local workers usable.
    if ctx.browser.browser_type.name == "webkit":
        web = re.compile(r"^https?://")

        def block(route):
            route.abort("internetdisconnected")

        ctx.route(web, block)
        try:
            yield
        finally:
            ctx.unroute(web, block)
    else:
        ctx.set_offline(True)
        try:
            yield
        finally:
            ctx.set_offline(False)


def all_chapters(browser, base):
    p, errors, requests = fresh(browser, base)
    for track in ("python", "cpp"):
        bank = json.loads((ROOT / "src" / ("outputs-" + track + ".json")).read_text("utf-8-sig"))
        p.goto(base + track + ".html#week/1/run")
        urls = p.evaluate('() => Object.fromEntries(Trails.all.map(c=>[c,Trails.href(c)+"/run"]))')
        assert set(urls) == set(bank) and len(urls) == 84
        completed = 0
        for key, (_, *cases) in bank.items():
            p.evaluate("hash=>location.hash=hash", urls[key])
            p.wait_for_selector(f'[data-lesson="{key}"] .cm-content')
            assert p.evaluate('c=>DATA.lessons[c].editor.code.includes("@x")', key) is False
            state = start(p, "all")
            summary = p.locator(".run-status").inner_text()
            assert state == "ok" and "3 / 3" in summary, (
                key,
                summary,
                p.locator("#program-stdout").text_content()[:300],
                p.locator("#program-stderr").text_content()[:900],
            )
            observed = p.evaluate(
                """() => [...document.querySelectorAll('[data-result-case]')].map(b=>{
              b.click();
              return [document.querySelector('#program-stdout').textContent,
                      document.querySelector('#program-stderr').textContent,
                      document.querySelector('.run-summary').textContent]
            })"""
            )
            assert len(observed) == 3
            for (out, err, meta), target in zip(observed, cases):
                assert not err and "結束碼 0" in meta and out.splitlines() == target, (key, out, err, target)
                completed += 1
            assert not errors, errors[:3]
            if completed % 42 == 0:
                print(track, key, completed, "of 252 exact UI executions OK", flush=True)
        assert p.evaluate("Object.keys(state.study).length===0 && !state.masks.some(Boolean)")
        assert completed == 252
    print("All 168 chapters, 504 reference executions, original progress intact.", flush=True)
    p.context.close()


def replace(p, text):
    field = p.locator(".cm-content")
    field.focus()
    p.keyboard.press("Control+a")
    p.keyboard.insert_text(text)
    p.wait_for_function(
        't=>document.querySelector(".cm-content").innerText.replace(/\\n+$/,"")===t',
        arg=text.rstrip("\n"),
    )


def exercise(browser, base, track, full=True):
    p, errors, requests = fresh(browser, base)
    py = track == "python"
    code = "P01" if py else "C01"
    path = base + track + ".html"
    p.goto(path + "#week/1")
    L = p.locator
    val = lambda name: L("#program-" + name).text_content()
    click = lambda action: L('[data-lab="' + action + '"]').click()
    field = L("#program-stdin")
    p.wait_for_selector("[data-go-run]")
    assert not any("engine/" in req for req in requests)
    L("[data-go-run]").click()
    assert L(".cm-content").is_visible() and p.url.endswith("#week/1/run")
    assert not any("engine/" in req for req in requests), "download before run"
    original = p.evaluate("c=>DATA.lessons[c].editor.code", code)
    assert field.input_value() == ("直接指派" if py else "5")
    assert start(p) == "ok", val("stderr")
    assert val("stdout") == ("True\nTrue\n9\n" if py else "true\n10\n15\n")
    assert any("engine/" in req for req in requests)
    streamed = (
        'a, b = map(int, input().split())\nprint(input(), a + b)\nimport sys\nprint("注意", file=sys.stderr)'
        if py
        else (
            "#include <iostream>\n#include <string>\nint main() {\n"
            "    int a,b;\n    std::cin >> a >> b;\n    std::string line;\n"
            "    std::getline(std::cin >> std::ws, line);\n"
            '    std::cout << line << " " << a+b << "\\n";\n    std::cerr << "注意\\n";\n}'
        )
    )
    marker = "RUNNER_PRIVATE 測試 <img onerror=alert(1)>"
    source = streamed + "\n" + ("# " if py else "// ") + "RUNNER_PRIVATE"
    test = "4 -19\n" + marker
    replace(p, source)
    field.fill(test)
    assert L(".last-run").is_visible()
    L(".cm-content").focus()
    p.keyboard.press("Control+Enter")
    assert wait_result(p) == "notice", (track, val("stdout"), val("stderr"))
    assert val("stdout") == marker + " -15\n" and val("stderr") == "注意\n", (val("stdout"), val("stderr"))
    assert not L("#program-stdout img").count()
    assert "結束碼 0" in L(".run-summary").inner_text()
    assert not L(".reference-out").is_visible()
    assert not p.evaluate('JSON.stringify(state).includes("RUNNER_PRIVATE")')
    assert "RUNNER_PRIVATE" not in p.url
    assert not p.evaluate('Classroom.handout("' + code + '").includes("RUNNER_PRIVATE")')
    with p.expect_download() as waiting:
        click("download")
    assert waiting.value.path().read_text(encoding="utf-8") == source
    click("restore")
    assert field.input_value() != test
    click("undo")
    assert field.input_value() == test
    p.reload()
    p.wait_for_selector(".cm-content")
    assert field.input_value() == test
    assert "RUNNER_PRIVATE" in L(".cm-content").inner_text()
    assert not L(".result-detail").is_visible()
    before = len(requests)
    with block_network(p.context):
        assert start(p) == "notice" and val("stdout") == marker + " -15\n", val("stderr")
        assert not requests[before:], f"unexpected HTTP request on cached run: {requests[before:]}"
    p.evaluate("location.hash='#week/2/run'")
    p.wait_for_selector('[data-lesson$="02"] .cm-content')
    assert test != field.input_value() and "RUNNER_PRIVATE" not in L(".cm-content").inner_text()
    p.evaluate("location.hash='#week/1/run'")
    p.wait_for_selector('[data-lesson$="01"] .cm-content')
    assert field.input_value() == test
    L('[data-input-case="1"]').click()
    assert field.input_value() != test and "RUNNER_PRIVATE" in L(".cm-content").inner_text()
    L('[data-mode-tab="trace"]').click()
    assert "RUNNER_PRIVATE" not in L("#lesson-source").inner_text()
    L('[data-mode-tab="run"]').click()
    assert "RUNNER_PRIVATE" in L(".cm-content").inner_text()
    replace(p, 'print("已執行")\nprint(1 / 0)' if py else "#include <iostream>\nint main(){std::cout << 2}")
    assert start(p) == "error"
    assert ("ZeroDivisionError" if py else "expected ';'") in val("stderr"), val("stderr")
    assert ("執行錯誤" if py else "編譯失敗") == L(".run-status").inner_text()
    if py:
        assert val("stdout") == "已執行\n"
    assert L("[data-lab=line]").get_attribute("data-error-line") == "2"
    click("line")
    assert p.evaluate("document.activeElement.classList.contains('cm-content')")
    print(
        track,
        "OK edits, multiline stdin, stdout, stderr, error location, drafts, reset, cache and privacy",
        flush=True,
    )
    for width in (320, 390, 768, 820, 1366):
        p.set_viewport_size({"width": width, "height": 832})
        p.wait_for_timeout(65)
        assert p.evaluate("document.body.scrollWidth<=innerWidth"), width
        for selector in [".lab-bar", ".source-desk", ".console-desk", ".run-row", ".result-area"]:
            rect = L(selector).bounding_box()
            assert rect["x"] >= 0 and rect["x"] + rect["width"] <= width + 1, (selector, width, rect)
    click("expand")
    assert L("#playground.wide").is_visible()
    p.keyboard.press("Escape")
    assert not L("#playground.wide").count()
    click("wrap")
    assert L("[data-lab=wrap]").get_attribute("aria-pressed") == "false"
    click("restore")
    # CodeMirror virtualizes lines outside the viewport. Compare the complete document.
    with p.expect_download() as restored:
        click("download")
    assert restored.value.path().read_text(encoding="utf-8") == original
    field.fill("custom, keep this")
    assert start(p, "all") == "ok", (val("stderr"), L(".run-status").inner_text())
    assert L("[data-result-case]").count() == 3
    assert field.input_value() == "custom, keep this"
    replace(p, "print(0)" if py else "#include <iostream>\nint main(){std::cout<<0;}")
    assert start(p, "all") == "notice"
    assert L(".run-status").inner_text() == "0 / 3 組相同"
    assert p.evaluate("Object.keys(state.study).length===0 && !state.masks.some(Boolean)")
    if full:
        # A failed program must not suppress the other independent test cases.
        replace(
            p,
            "print(1 / (len(input()) - 4))"
            if py
            else '#include <iostream>\n#include <stdexcept>\nint main() {int n;std::cin>>n;if(n==0) throw std::runtime_error("zero");std::cout<<n;}',
        )
        assert start(p, "all") == "error"
        assert L("[data-result-case]").count() == 3
        assert L("[data-result-case][aria-pressed=true]").inner_text().endswith("錯誤")
        abnormal(p, py)
    p.goto(path + "#week/15/run")
    p.wait_for_selector('[data-lesson$="15"] .cm-content')
    assert start(p) == "ok", val("stderr")
    assert val("stdout") == ("4\n[2]\n26\n" if py else "1 3\n-1 4\n8\n")
    if "?threads=1" in p.url:
        L("[data-watch]").click()
        assert not L(".movie-frame iframe").count()
        assert L(".movie-frame a").get_attribute("href").endswith("#week/15/watch")
        with p.expect_navigation(wait_until="load"):
            click("normal")
        assert not p.evaluate("crossOriginIsolated")
    assert not errors, errors[:3]
    print(
        track, "OK responsive layout, batch verdicts, threading, same-site GET requests only", flush=True
    )
    p.context.close()


def abnormal(p, py):
    L = p.locator
    status = lambda: L(".run-status").inner_text()
    output = lambda: L("#program-stdout").text_content()
    err = lambda: L("#program-stderr").text_content()
    checks = (
        [
            ("if :\n    print(1)", "error", "SyntaxError"),
            ("print(input())\nprint(input())", "error", "EOFError"),
            ('open("only_once.txt","w").write("not persistent")', "ok", ""),
            ('open("only_once.txt").read()', "error", "FileNotFoundError"),
            ("import sys\nsys.exit(11)", "error", ""),
            ('print("a" * 1000000)', "error", "超過"),
        ]
        if py
        else [
            ("int func(); int main(){return func();}", "error", "undefined symbol"),
            ('#include <stdexcept>\nint main(){throw std::runtime_error("Oops");}', "error", "Oops"),
            ("int main(){return 11;}", "error", ""),
            ('#include <iostream>\nint main(){for(;;) std::cout << "x";}', "error", "超過"),
        ]
    )
    for source, kind, diagnostic in checks:
        replace(p, source)
        assert start(p) == kind and diagnostic in err(), (status(), err()[:200], diagnostic)
        assert len(output()) <= 65536
        if "11" in source:
            assert "結束碼 11" in L(".run-summary").inner_text()
    if not py:
        # Stop as soon as the compiler starts, even on a machine where the
        # compile phase is too short to reliably catch over Playwright's IPC.
        replace(p, "#include <iostream>\nint main(){std::cout << 13;}")
        p.evaluate("""() => {
            const label = document.querySelector('.run-status');
            const watch = new MutationObserver(() => {
                if (label.textContent !== '編譯 C++') return;
                watch.disconnect();
                document.querySelector('[data-lab=stop]').click();
            });
            watch.observe(label, {childList:true});
        }""")
        assert start(p) == "stopped", status()
        assert start(p) == "ok" and output() == "13", err()
    loop = "while True:\n    pass" if py else "int main(){for(;;){}}"
    replace(p, loop)
    L('[data-lab="execute"]').click()
    p.wait_for_function("document.querySelector('.run-status').textContent==='執行中'", timeout=60000)
    L("[data-lab=stop]").click()
    assert wait_result(p) == "stopped"
    assert start(p) == "error" and status() == "執行逾時", (status(), err())
    assert not L("iframe").count()
    L('[data-lab="execute"]').click()
    p.wait_for_function("document.querySelector('.run-status').textContent==='執行中'")
    p.evaluate("location.hash='#week/3'")
    p.wait_for_selector('[data-lesson$="03"]')
    assert not L("iframe").count()
    p.evaluate("location.hash='#week/1/run'")
    p.wait_for_selector('[data-lesson$="01"] .cm-content')
    L("[data-lab=restore]").click()
    assert start(p) == "ok"
    print(
        "Python" if py else "C++",
        "OK nonzero exit, language errors, output cap, stop, timeout and navigation recovery",
        flush=True,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true")
    parser.add_argument(
        "--all", action="store_true", help="Also execute all 504 reference cases through the UI"
    )
    parser.add_argument("--browser", choices=("chromium", "webkit", "firefox"), default="chromium")
    parser.add_argument("--smoke", action="store_true", help="Skip deliberate resource-limit tests")
    args = parser.parse_args()
    with pages(args.live) as base, sync_playwright() as pw:
        browser = getattr(pw, args.browser).launch()
        try:
            print(args.browser, browser.version, base, flush=True)
            for track in ("python", "cpp"):
                exercise(browser, base, track, not args.smoke)
            if args.all:
                all_chapters(browser, base)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
