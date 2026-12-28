"""End-to-end controls, editable runs and privacy. Synthetic data in fresh profiles."""
import argparse
from runner_check import pages, fresh, replace, sync_playwright, SITE

SAMPLES={
    'python':('P01B',5,4,'desk','gate','O2','宇','兩個名字共用串列'),
    'cpp':('C01C',10,5,'recorded','receipt','S3','38','複本與參考的差別')
}
PROGRAMS={
    'python':'''tag = "RUNNER_PRIVATE " + "\x60\x60\x60"
a = int(input())
b = int(input())
items = [a]
alias = items
alias.append(a + b)
print(a, b, *items)''',
    'cpp':'''#include <iostream>
int main() {
    const char* tag = "RUNNER_PRIVATE \x60\x60\x60";
    int a{}, b{};
    std::cin >> a >> b;
    int& alias = a;
    alias += b;
    std::cout << a << " " << b << "\\n";
}'''
}
VALUE='17\n-4'
OUTPUT={'python':'17 -4 17 13','cpp':'13 -4'}

def ready(p):
    p.wait_for_selector('.step-body:not([hidden]),.step-status.problem',state='attached',timeout=210000)
    assert not p.locator('.step-status.problem').count(),p.locator('.step-status').inner_text()

def snapshot(p):
    with p.expect_download() as got:
        p.locator('[data-act=note]').click()
    return got.value.suggested_filename,got.value.path().read_text(encoding='utf-8-sig')

def click(p,a):
    p.locator('.step-studio [data-act="'+a+'"]').first.click()

def jump(p,i):
    p.locator('[data-position]').evaluate("(e,i)=>{e.value=i;e.dispatchEvent(new Event('input'))}",i)

def store(p):
    return p.evaluate("()=>JSON.stringify({...localStorage})")


def test_compare(p,track):
    L=p.locator
    click(p,'compare')
    assert L('.step-table').is_visible() and not L('.step-objects').is_visible()
    table=L('.step-table')
    assert table.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
    if track=='cpp':
        L('[data-base]').fill('6')
        L('[data-base]').press('Tab')
        for text,a,b in [('recorded','0','38'),('receipt','0','38'),('points','50','38'),('balance','50','50')]:
            cells=table.locator('tbody tr').filter(has_text=text).locator('td').all_text_contents()
            assert len(cells)==2 and cells[0].split()[-1]==a and cells[1].split()[-1]==b,cells
        assert table.locator('tbody .mem-diff').count()==3
    else:
        assert L('[data-base]').input_value()=='4'
        for text in ('gate','desk'):
            cells=table.locator('tbody tr').filter(has_text=text).locator('td').all_text_contents()
            assert len(cells)==2 and '宇' not in cells[0] and '宇' in cells[1] and all('O2' in x for x in cells)
    name,text=snapshot(p)
    assert '兩步比較' in text and '回到基準步驟' in text and '內容改變' in text
    now=L('[data-position]').input_value()
    prev=L('[data-base]').input_value()
    click(p,'swap')
    assert int(L('[data-position]').input_value())+1==int(prev)
    assert int(L('[data-base]').input_value())==int(now)+1
    click(p,'swap')
    assert L('[data-position]').input_value()==now
    click(p,'setBase')
    assert not table.locator('tbody .mem-diff').count()
    click(p,'next')
    assert table.locator('tbody .mem-diff').count()
    click(p,'prev')
    click(p,'compare')
    assert L('.step-objects').is_visible() and not table.is_visible()

def test_fast(p,here,direct):
    # Model a fast drag, an immediate copy, then a close while another write is queued.
    def drag(position,close=False):
        return p.evaluate("""([pos,close])=>{
          const range=document.querySelector('[data-position]'),max=+range.max;
          for(let i=1;i<=127;i++){
            range.value=String(i===127?pos:i%(max+1));
            range.dispatchEvent(new Event('input'))
          }
          document.querySelector(close?'[data-act=close]':'[data-act=copy]').click()
          return window.savedStep
        }""",[position,close])
    first=here+direct.rsplit('/',1)[0]+'/2'
    url=drag(1)
    assert url==SITE+here.rsplit('/',1)[1]+direct.rsplit('/',1)[0]+'/2',url
    p.wait_for_url(first)
    drag(2,True)
    p.wait_for_timeout(450)
    assert not p.locator('.step-studio').count()
    assert p.url==here+direct.split('/trace')[0],p.url
    p.locator('[data-focus-step]').click()
    ready(p)
    p.wait_for_url(here+direct)

def startup_policy(p):
    calls=p.evaluate("""async ()=>{
      const orig=ProgramRunner.run,out=[];
      try{
        for(const state of ['prepare','run','compile','fault','printed','prepare-py']){
          let calls=0;
          ProgramRunner.run=async data=>{
            calls++;
            const phase=['run','compile'].includes(state)?state:'prepare';
            data.update({phase});
            return {phase,fault:state==='prepare-py'?'CompileError: WebAssembly.instantiate(…':state==='fault'?'other':'Failed to fetch',
                    stdout:state==='printed'?'once':'',stderr:'',code:1}
          };
          await StepEngine.trace({source:'sample'},'test','',new AbortController().signal,()=>{});
          out.push(calls)
        }
        return [out,bluePark]
      }finally{ProgramRunner.run=orig}
    }""")
    assert calls[0]==[2,1,1,1,1,1 if calls[1] else 2],calls

def test_studio(p,base,track,width):
    unit,pos,line,left,right,num,mark,query=SAMPLES[track]
    p.set_viewport_size({'width':width,'height':844 if width>340 else 705})
    here=base+track+'.html'
    p.goto(here+'#courses',wait_until='load')
    L=p.locator
    p.fill('#unit-search',query)
    assert L('[data-unit="'+unit+'"]').count(), (track,query)
    direct='#learn/'+unit+'/trace/1/'+str(pos)
    assert L('[data-step-trial]').get_attribute('href')==direct
    L('[data-step-trial]').click()
    ready(p)
    assert p.url==here+direct
    assert L('[data-position]').input_value()==str(pos-1)
    assert L('.step-lines [aria-current]').get_attribute('data-code-line')==str(line)
    group=L('.mem-grouping.shared').filter(has_text=left).filter(has_text=right)
    assert group.count()==1
    assert num in group.inner_text() and mark in group.inner_text()
    assert L('.step-reason[open]').count()
    assert L('.step-flow').count()
    if track=='cpp':
        assert L('.step-flow code').all_text_contents()==['receipt = 38','S3','recorded = 38']
        assert L('.mem-size').count()>=4
        L('[data-frame].top-frame').click()
        assert L('.mem-var').filter(has_text=left).count()==0
        L('[data-frame="0"]').click()
        assert group.is_visible()
    if width<=740:
        click(p,'detail')
        assert L('.step-studio').evaluate('e=>e.scrollTop')>25
        click(p,'detail')
        assert L('.step-studio').evaluate('e=>e.scrollTop')==0
    before=store(p)
    startup_policy(p)
    test_compare(p,track)
    test_fast(p,here,direct)
    click(p,'copy')
    p.wait_for_function('()=>window.savedStep')
    assert p.evaluate('window.savedStep')==SITE+track+'.html'+direct
    name,text=snapshot(p)
    assert name==f'CodeTree-{unit}-L{line}-{pos}.md'
    assert SITE+track+'.html'+direct in text and left in text and right in text and num in text
    L('.mem-var').filter(has_text=right).first.click()
    assert L('.mem-trail').is_visible() and right in L('.mem-trail').inner_text()
    assert L('.mem-var[aria-pressed=true]').count()==1
    click(p,'guide')
    assert L('.step-legend').is_visible()
    assert L('.step-objects').evaluate('e=>e.clientHeight')>74
    click(p,'guide')
    L('.mem-track-row [data-seek]').first.click()
    assert int(L('[data-position]').input_value())<pos-1
    click(p,'unpin')
    assert L('.mem-trail').is_hidden()
    jump(p,pos-1)
    click(p,'break')
    assert L('.step-lines .breakpoint').count()==1
    click(p,'prev')
    L('[data-speed]').select_option('900')
    click(p,'play')
    p.wait_for_function("""()=>document.querySelector('[data-act=play]').getAttribute('aria-pressed')==='false'""")
    assert p.url.endswith(direct)
    click(p,'break')
    click(p,'start')
    L('[data-act=play]').focus()
    p.keyboard.press('ArrowRight')
    assert L('[data-position]').input_value()=='1'
    p.keyboard.press('ArrowLeft')
    assert L('[data-position]').input_value()=='0'
    p.keyboard.press('Space')
    assert L('[data-act=play]').get_attribute('aria-pressed')=='true'
    p.keyboard.press('Space')
    assert L('[data-act=play]').get_attribute('aria-pressed')=='false'
    click(p,'guess')
    answers=L('[data-predict]')
    assert answers.count()>=2
    expected=p.evaluate("""async id=>{
        const u=DATA.coursebook[id],rows=(await StepEngine.records(id))[0];
        const m=StepModel.model(u.code,u.sample[0]+'\\n',rows);
        return StepPredict.select(m,0).actual
    }""",unit)
    choices=answers.all_text_contents()
    answers.nth((choices.index(expected)+1)%len(choices)).click()
    assert '再觀察一次' in L('.step-guess').inner_text()
    click(p,'guessAgain')
    L('[data-predict]').nth(choices.index(expected)).click()
    assert '答對了' in L('.step-guess').inner_text()
    click(p,'hideGuess')
    if track=='cpp':
        L('[data-code-line="1"]').click()
        assert '引入標頭' in L('.step-lesson').inner_text()
        click(p,'hide-why')
    L('[data-variants]').select_option('2')
    p.wait_for_url('**/trace/3/1')
    click(p,'lesson')
    p.wait_for_url(here+direct)
    assert query in L('.step-lesson').text_content()
    click(p,'hide-why')
    p.keyboard.press('Escape')
    L('.step-studio').wait_for(state='detached')
    assert p.url.endswith('#learn/'+unit)
    assert store(p)==before
    L('[data-focus-step]').click()
    ready(p)
    p.wait_for_url(here+direct)
    click(p,'close')
    assert L('[data-focus-step]').evaluate('e=>document.activeElement===e')
    # A course example must never reset the learner's source when passing the input.
    replace(p,PROGRAMS[track])
    L('[data-diagram]:not([data-focus-step])').first.click()
    ready(p)
    L('[data-variants]').select_option('1')
    second=L('.step-input code').text_content()
    click(p,'edit')
    assert L('#program-stdin').input_value()==second
    assert 'RUNNER_PRIVATE' in L('.cm-content').inner_text()
    print('PASS controls, memory, exercise, pause, links, notes and retained draft',unit,width,flush=True)

def conditional_input(p):
    src="""#include <iostream>
int main() {
    int first;
    if (!(std::cin >> first)) return 0;
    int extra;
    while (std::cin >> extra) {
        first += extra;
    }
    std::cout << first << "\\n";
}
"""
    display=p.evaluate(r"""async source=>{
      const seen=[];
      for(const input of ['0\n4\n2\n','bad\n','7\n']){
        const rep=await StepEngine.trace({source},'read.cpp',input,new AbortController().signal,()=>{});
        if(!rep.rows.length||rep.errors.length)throw Error(JSON.stringify(rep.errors)+rep.ordinary?.stderr?.slice(0,450));
        const m=StepModel.model(source,rep.output,rep.rows);
        const events=m.events.map(e=>{
          const v=m.view(e.i);
          return [e.line,e.kind,StepExplain.story(v).name,Object.fromEntries([...v.now.values()].map(x=>[x.who,x.obj?.[1]]))]
        });
        seen.push([rep.output,events])
      }
      return seen
    }""",src)
    assert [x[0] for x in display]==['6\n','','7\n'],display
    success,bad,end=[o[1] for o in display]
    assert success[1][2]=='先宣告，等資料寫入' and success[1][3]=={'first':'?'}
    assert success[2][1]=='false' and success[2][3]=={'first':'0'}
    assert [x[3]['extra'] for x in success if x[0]==6 and x[1]=='true']==['4','2']
    assert any(x[1]=='false' and x[0]==6 and '沒能讀完' in x[2] for x in success)
    assert bad[2][1]=='true' and bad[2][3]=={'first':'?'}
    assert all(x[3].get('extra','?')=='?' for x in end)
    print('PASS uninitialized local, conditional stdin, zero, invalid field and EOF',flush=True)

def test_drafts(p,track):
    L=p.locator
    button=L('[data-lab=diagram]')
    L('#program-stdin').fill(VALUE)
    protected=store(p)
    address=p.url
    # Stop while the original engine is preparing.
    p.evaluate("""()=>{
      document.querySelector('[data-lab=diagram]').click();
      document.querySelector('.step-status [data-act=cancel]').click();
    }""")
    assert not L('.step-studio').count()
    button.click()
    ready(p)
    assert not L('.step-no-trace').count(),L('.step-original').text_content()[:700]
    assert L('.step-alert').is_hidden(),L('.step-alert').text_content()[:640]
    assert not L('[data-act=copy]').count() and not L('[data-variants]').count()
    assert L('.step-input code').text_content()==VALUE
    click(p,'print')
    assert L('.step-terminal pre').text_content()==OUTPUT[track]
    assert L('.step-original pre').first.text_content().strip()==OUTPUT[track]
    assert L('.mem-grouping.shared').filter(has_text='alias').count()
    if track=='cpp':
        L('[data-code-line="6"]').click()
        assert '兩個名字' in L('.step-explain h3').text_content()
        L('[data-code-line="7"]').click()
        assert '寫回' in L('.step-explain h3').text_content()
    name,text=snapshot(p)
    assert PROGRAMS[track] in text and VALUE in text and '\x60\x60\x60\x60'+track in text
    assert '/trace/' not in text and 'RUNNER_PRIVATE' not in name
    assert p.url==address and store(p)==protected
    click(p,'close')
    assert L('#program-stdin').input_value()==VALUE
    assert 'RUNNER_PRIVATE' in L('.cm-content').inner_text()
    assert store(p)==protected
    # Confirm ordinary editor execution still works after tracing, and grades remain separate.
    L('[data-lab=execute]').click()
    p.wait_for_selector('[data-running=false]',timeout=210000)
    assert L('#program-stdout').text_content().strip()==OUTPUT[track]
    if track=='python':
        replace(p,'a = int(input())\nprint(a)\nprint(a // 0)')
        button.click()
        ready(p)
        assert 'ZeroDivisionError' in L('.step-original').text_content()
        assert not L('.step-no-trace').count(),L('.step-alert').text_content()
        jump(p, int(L('[data-position]').get_attribute('max'))-1)
        assert 'ZeroDivisionError' in L('.step-explain').inner_text()
        assert L('.step-terminal pre').text_content().strip()=='17'
        assert '分母' in L('.step-debug').text_content()
        click(p,'beforeError')
        assert L('.step-lines [aria-current]').get_attribute('data-code-line')=='2'
        click(p,'fixLine')
        assert '第 3 行' in L('.cursor-place').text_content()
        assert L('.cm-content').evaluate('e=>e.contains(document.activeElement)')
    bad='x = 1\nif True print(1)' if track=='python' else 'int main() {\n    int x = ;\n}'
    replace(p,bad)
    button.click()
    ready(p)
    assert L('.step-alert').is_visible()
    error=L('.step-original').text_content()+L('.step-alert').text_content()
    assert ('SyntaxError' if track=='python' else 'error:') in error,error[:620]
    assert L('.step-no-trace').count() and not L('[data-act=play]').is_visible()
    assert '第 2 行' in L('.step-debug').text_content(),error[:850]
    assert ('括號' if track=='python' else '運算式') in L('.step-debug').text_content()
    click(p,'fixLine')
    assert '第 2 行' in L('.cursor-place').text_content()
    assert L('.cm-content').evaluate('e=>e.contains(document.activeElement)')
    assert bad in L('.cm-content').inner_text() and L('#program-stdin').input_value()==VALUE
    if track=='cpp':conditional_input(p)
    print('PASS custom source, multiline input, cancellation, output and errors',track,flush=True)

def test_cases(p,base,track):
    here=base+track+'.html'
    L=p.locator
    k='P01' if track=='python' else 'C01'
    p.goto(here+'#week/1')
    L('[data-focus-step]').click()
    ready(p)
    g=p.evaluate('id=>DATA.stepLab.guides[id]',k)
    p.wait_for_url(here+f"#week/1/trace/{g['index']+1}/{g['at']+1}")
    click(p,'edit')
    assert p.url.endswith('#week/1/run') and L('.cm-content').is_visible()
    assert L('#program-stdin').input_value()==p.evaluate('([id,n])=>DATA.lessons[id].inputs[n]',[k,g['index']])
    assert L('[data-lab=diagram]').is_visible()
    elective=k[0]+'E01'
    address=p.evaluate('id=>Trails.href(id)',elective)
    p.goto(here+address+'/trace/1/3')
    ready(p)
    assert L('[data-position]').input_value()=='2'
    click(p,'close')
    assert p.url.endswith(address)
    if track=='python':
        p.goto(here+'#learn/P01C/trace/1/7')
        ready(p)
        assert L('.mem-inner .mem-inner').count()>=1
        assert '7' in L('.mem-inner .mem-inner').first.text_content()
        assert all(x in L('.step-changes').text_content() for x in ("trial[0]['qty']","trial[1]['qty']"))
        click(p,'compare')
        row=L('.step-table tbody tr').filter(has_text='trial')
        assert '內層改變' in row.text_content() and '[7]' in row.text_content()
        click(p,'compare')
        L('.mem-grouping.altered [data-cell][aria-expanded=true]').first.click()
        L('.mem-grouping.altered [data-cell][aria-expanded=false]').first.click()
        assert L('.mem-inner').count()
        click(p,'close')
        p.goto(here+'#learn/PE03A/trace/1/2')
        ready(p)
        assert '開始定義類別' in L('.step-explain').text_content()
        click(p,'next')
        assert '準備 Booth 的屬性' in L('.step-explain').text_content()
        jump(p,5)
        assert '類別主體完成' in L('.step-explain').text_content()
        jump(p,7)
        assert 'Booth' in L('.step-changes').text_content()
    else:
        p.goto(here+'#learn/CE45D/trace/1/8')
        ready(p)
        targets=L('.mem-grouping').filter(has_text='shared_ptr').locator('.resource')
        assert targets.count()==2 and targets.nth(0).inner_text()==targets.nth(1).inner_text()
        assert 'pos=0' in targets.first.text_content()
    click(p,'close')
    print('PASS legacy weekly and elective routes, deep object contents',track,flush=True)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--live',action='store_true')
    parser.add_argument('--browser',default='chromium')
    parser.add_argument('--width',default=1366,type=int)
    parser.add_argument('--skip-draft',action='store_true')
    parser.add_argument('--track',choices=['python','cpp','both'],default='both')
    args=parser.parse_args()
    with pages(args.live) as base,sync_playwright() as pw:
        b=getattr(pw,args.browser).launch()
        for t in (['python','cpp'] if args.track=='both' else [args.track]):
            p,errors,requests=fresh(b,base)
            # Keep the host clipboard intact.
            p.add_init_script("""Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.savedStep=s}})""")
            p.set_default_timeout(30000)
            test_studio(p,base,t,args.width)
            assert not any('/engine/' in r for r in requests)
            if not args.skip_draft:test_drafts(p,t)
            test_cases(p,base,t)
            assert not errors,errors[:4]
            p.context.close()
        b.close()

if __name__=='__main__':main()
