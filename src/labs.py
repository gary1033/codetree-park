# -*- coding: utf-8 -*-
"""Generate deterministic, readable starter and reference files from one specification."""
import io, zipfile, json, textwrap, re
from labcontent import PY, CPP

def labs_for(track):
    return PY if track=='python' else CPP

def attach_labs(data):
    labs=labs_for(data['track'])
    a=data['atlas']
    for g in a['groups']:
        selected=[k for k in g['ids'] if k in labs]
        assert len(selected)==1
        g['warmup']=selected[0]
    for t in a['topics']:
        if t['id'] not in labs:continue
        ex=labs[t['id']]
        assert len(ex.cases)==5
        t['warmup']={'name':ex.title,'task':ex.task,'hint':ex.hint,'commands':commands(t['code'])}

def commands(code):
    if code.startswith('PE'):return f'python .\\{code}.py'
    return f'g++ -std=c++20 -Wall -Wextra .\\{code}.cpp -o .\\{code}.exe\nif ($LASTEXITCODE -eq 0) {{ .\\{code}.exe }}'

def python_lab(k,ex,answer):
    helper=''
    if k=='iterators':
        helper='''def limited(records):
    yield from records
    raise RuntimeError("Read past the required boundary")


'''
    if k=='linalg':
        helper='''def near(actual, expected):
    return (actual is not None and len(actual)==2
            and all(abs(x-y)<1e-8 for x,y in zip(actual,expected)))


'''
    tests='\n'.join(f'    ({case!r}, lambda: {case}),' for case in ex.cases)
    body=ex.body if answer else '# TODO 先看題目和下方五組案例，將這行改成你的實作。\nraise NotImplementedError("TODO: implement solve()")'
    return f'''# -*- coding: utf-8 -*-
"""{ex.title}

{ex.task}
"""
{ex.signature}
{textwrap.indent(body,"    ")}


{helper}checks = [
{tests}
]

if __name__ == "__main__":
    passed = 0
    for label, check in checks:
        reason = ""
        try:
            ok = bool(check())
        except Exception as exc:
            ok = False
            reason = f" ({{type(exc).__name__}}: {{exc}})"
        print("PASS" if ok else "FAIL", label + reason)
        passed += int(ok)
    print(f"{{passed}}/{{len(checks)}}")
    raise SystemExit(0 if passed == len(checks) else 1)
'''

def cpp_lab(k,ex,answer):
    body=(ex.body if answer else '// TODO 先看題目和下方五組案例，將這行改成你的實作。\nthrow std::logic_error("TODO: implement solve()");')
    extra={'strings':'using V = std::vector<int>;','network':'using S = std::vector<std::string>;',
           'lexer':'using S = std::vector<std::string>;','physics':'using V = std::vector<int>;',
           'gpu':'using V = std::vector<int>;\nusing Grid = std::pair<int,V>;',
           'constexpr':('' if answer else '// ')+'static_assert(solve(31)==961);',
           'audio':'''bool close_to(const std::vector<double>& a,const std::vector<double>& b) {
    if (a.size()!=b.size()) return false;
    for (std::size_t i=0;i<a.size();++i)
        if (!std::isfinite(a[i]) || std::abs(a[i]-b[i])>1e-7) return false;
    return true;
}'''}.get(k,'')
    tests='\n'.join(f'    check({json.dumps(case)}, [] {{ return {case}; }});' for case in ex.cases)
    # Starter signatures keep useful parameter names and compile cleanly before edits.
    signature=ex.signature
    if not answer:
        if k=='constexpr':
            body=body.split('\n')[0]+'\n(void)x;\nreturn -2;'
        else:
            names=re.findall(r' ([a-z]+)(?=, |\))',signature)
            body='\n'.join('(void)'+name+';' for name in names)+'\n'+body
    return f'''// {ex.title}
// {ex.task}
#include <algorithm>
#include <cctype>
#include <charconv>
#include <climits>
#include <cmath>
#include <iostream>
#include <numbers>
#include <optional>
#include <stdexcept>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

{signature} {{
{textwrap.indent(body,"    ")}
}}

{extra}

int main() {{
    int passed = 0;
    auto check = [&](const char* label, auto run) {{
        bool ok = false;
        try {{ ok = run(); }}
        catch (const std::exception& err) {{ std::cout << err.what() << " "; }}
        std::cout << (ok ? "PASS " : "FAIL ") << label << '\\n';
        if (ok) ++passed;
    }};
{tests}
    std::cout << passed << "/5\\n";
    return passed == 5 ? 0 : 1;
}}
'''
def bundle(data):
    track=data['track']
    lang=data['lang']
    labs=labs_for(track)
    renderer,ext=(python_lab,'.py') if track=='python' else (cpp_lab,'.cpp')
    items=[t for t in data['atlas']['topics'] if t['id'] in labs]
    files={}
    env=('Python 3.10 以上，全部只用標準函式庫。' if track=='python' else '需支援 C++20 的編譯器。命令以 MinGW-w64 的 g++ 為例。每次修改後需要重新編譯。')
    readme=f"""# {lang} 選修實驗室

每個領域挑一道起步題，先用 20 到 45 分鐘測一個核心觀念。這些練習是選修學習單的一部分，每題的五組測資不等於完整驗收。

{env} 請把整個 ZIP 解壓縮至新的資料夾，在該資料夾開 PowerShell。建議先保留一份題目備份。

1. 依照對應編號，先在紙上預測五組答案。
2. 直接執行未修改的題目，預期會看到 FAIL 和非零結束碼。這代表題目尚未完成。
3. 在對應檔案內完成 solve，保留下方的檢查。檢查全部通過會印出 5/5，並以 0 結束。
4. 另寫一組能讓錯誤解法失敗的測試，整理在哪些條件下成立。
5. 遇到困難再讀對應提示。完成後打開 answers 同名檔對照，並回到主題學習單挑戰完整作品。

| 單元 | 領域 | 起步題 |
|---|---|---|
"""
    notes=''
    for t in items:
        code,k=t['code'],t['id']
        ex=labs[k]
        file=code+ext
        group=data['atlas']['groups'][t['g']]['name']
        readme+=f"| [{code}]({file}) | {group} | {ex.title} |\n"
        for answer in (False,True):
            files[('answers/' if answer else '')+file]=renderer(k,ex,answer)
        notes+=f"""
## {code}　{ex.title}

{ex.task}

```powershell
{commands(code)}
```

<details>
<summary>先看提示</summary>

{ex.hint}

</details>

<details>
<summary>參考解與限制</summary>

{ex.lesson}

[開啟參考解](answers/{file})

</details>

**接續作品**　{t['lab']}

[讀物]({next(data['res'][r]['url'] for r in t['refs'] if data['res'][r]['kind']!='影片')}) · [影片]({next(data['res'][r]['url'] for r in t['refs'] if data['res'][r]['kind']=='影片')})
"""
    files={'README.md':readme+'\n'+notes,**files}
    stream=io.BytesIO()
    with zipfile.ZipFile(stream,'w') as output:
        for name,text in files.items():
            output.writestr(zipfile.ZipInfo(name,date_time=(2026,12,20,0,0,0)),text.encode('utf-8'),compress_type=zipfile.ZIP_DEFLATED)
    return stream.getvalue()
