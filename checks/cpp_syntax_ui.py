"""Traverse every C++ syntax entry, source annotation and reference diff."""
import argparse
from playwright.sync_api import sync_playwright
from cpp_course_ui import open_page, route, pages


def verify_references(p):
    links = p.evaluate("""() => [...document.querySelectorAll('[data-syntax-entry]')].map(row=>{
        const k=row.dataset.syntaxEntry, v=DATA.cppSyntax[k];
        const [uid,n,which]=v.use;
        if (row.querySelector('summary code').textContent!==v.label ||
            row.querySelector('p').textContent!==v.text.replaceAll(String.fromCharCode(96),'') ||
            row.querySelector('a').hash!=='#learn/'+uid+'/syntax/'+k ||
            !!row.querySelector('pre')!==(which==='code')) throw Error(k);
        return [k,uid,n,which];
    })""")
    assert len(links)==len({key for key,*_ in links})==180
    return links


def groups(browser,base,items):
    # Keep below the rapid hash-change throttle on WebKit.
    for i in range(0,len(items),45):
        p, errors = open_page(browser,base,'terms/syntax')
        for item in items[i:i+45]:
            yield p,item
            assert not errors, (item,errors)
        p.context.close()


def all_entries(browser,base):
    p, errors = open_page(browser,base,'terms/syntax')
    links = verify_references(p)
    lessons = p.evaluate("Object.keys(DATA.coursebook)")
    assert not errors
    p.context.close()
    for p,(key,uid,n,field) in groups(browser,base,links):
        route(p,'learn/'+uid+'/syntax/'+key)
        assert p.evaluate("""([key,n,field])=>{
            const panel=document.querySelector('.syntax-panel[open]');
            const line=document.querySelector('.cue-line-on');
            return panel?.querySelector('[aria-pressed=true]')?.dataset.syntaxKey===key &&
                Number(line?.dataset.cppLine)===n &&
                (field==='solution')===!!line.closest('.unit-answer[open]') &&
                panel.querySelector('.syntax-fragment').textContent===line.lastElementChild.textContent.trim()
        }""",[key,n,field]), (key,uid,n,field)
    print('180 live syntax links, including all 5 solution-only entries, match the source.',flush=True)
    total = [0,0,0]
    for p,uid in groups(browser,base,lessons):
        route(p,'learn/'+uid+'/task')
        result = p.evaluate(r"""uid=>{
          const u=DATA.coursebook[uid], root=document.querySelector('[data-current-unit]');
          const original=u.code.trimEnd().split('\n'), answer=u.solution.trimEnd().split('\n');
          const check=(flag,part)=>{if(!flag)throw Error(uid+' '+part)};
          check(root.dataset.currentUnit===uid,'navigation');
          check(!root.querySelector('.unit-answer').open,'answer initially closed');
          root.querySelector('.unit-answer').open=true;
          const patches=[...root.querySelectorAll('.syntax-compare')],rebuild=original.slice();
          check(patches.length===u.edits.length&&patches.length>0,'missing edits');
          const marks=[];
          for(let i=patches.length-1;i>=0;--i){
            const [a,b,c,d]=u.edits[i],el=patches[i];
            const old=el.querySelector('.diff-before code'),fresh=el.querySelector('.diff-after code');
            check((a===b)===!old&&(c===d)===!fresh,'wrong patch type');
            check(!old||old.textContent===original.slice(a,b).join('\n'),'wrong original lines');
            check(!fresh||fresh.textContent===answer.slice(c,d).join('\n'),'wrong solution lines');
            rebuild.splice(a,b-a,...(fresh?fresh.textContent.split('\n'):[]));
            for(let j=c;j<d;++j)marks.push(j+1)
          }
          check(rebuild.join('\n')===answer.join('\n'),'patch not reversible');
          check(root.querySelectorAll('.solution-new').length===marks.length,'new line count');
          for(const [field,area,lines,keys] of [
            ['code','.unit-walk',original,u.syntax],
            ['solution','.unit-answer',answer,u.answerSyntax]
          ]){
            const section=root.querySelector(area),rows=[...section.querySelectorAll('[data-cpp-line]')];
            check(rows.length===lines.length,'missing lines');
            for(let j=0;j<rows.length;j++){
              check(Number(rows[j].dataset.cppLine)===j+1 && rows[j].lastElementChild.textContent===lines[j],'line '+(j+1));
              if(field==='solution')check(rows[j].classList.contains('solution-new')===marks.includes(j+1),'color');
            }
            const buttons=[...section.querySelectorAll('[data-syntax-key]')];
            check(buttons.length===keys.length,'missing buttons');
            buttons.forEach((button,i)=>{
              const [n,k]=keys[i], v=DATA.cppSyntax[k];
              check(button.textContent===v.label && k===button.dataset.syntaxKey,'wrong key');
              button.click();
              const panel=button.closest('details');
              check(panel.open && button.getAttribute('aria-pressed')==='true','did not open');
              check(rows[n-1].classList.contains('cue-line-on'),'line not selected');
              check(panel.querySelector('.syntax-fragment').textContent===lines[n-1].trim(),'wrong line');
              check(panel.querySelector('.syntax-note').textContent.includes(v.text.replaceAll(String.fromCharCode(96),'')),'text');
              check(panel.querySelector('a').hash==='#terms/syntax/'+k,'index');
            });
          }
          return [u.syntax.length,u.answerSyntax.length,patches.length];
        }""",uid)
        total = [n+m for n,m in zip(total,result,strict=True)]
    print(f'{len(lessons)} lessons, {total[0]} source and {total[1]} solution annotations, '
          f'{total[2]} edit blocks. All selections match and all reference solutions reconstructed.')


if __name__=='__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--live',action='store_true')
    cli.add_argument('--browser',choices=['chromium','firefox','webkit'],default='chromium')
    args = cli.parse_args()
    with sync_playwright() as pw, pages(args.live) as site:
        browser = getattr(pw,args.browser).launch()
        all_entries(browser,site)
        browser.close()
