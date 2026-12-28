"""Check the four runs of the interactive tour, including both one-line edits."""
import argparse,json
from runner_check import pages, fresh, sync_playwright, ROOT

GENERATE=r"""async ([id,change])=>{
               const u=DATA.coursebook[id],input=u.inputs[0]+'\n',source=change?(bluePark?u.code.replace('int points,','int& points,'):u.code.replace('gate = desk','gate = desk.copy()')):u.code;
               const out=change?await StepEngine.trace({source},bluePark?'test.cpp':'test.py',input,new AbortController().signal,()=>{}):
                           {rows:(await StepEngine.records(id))[0],output:u.sample[0]+'\n',errors:[]};
               if(out.errors.length)throw Error(out.errors[0]);
               const model=StepModel.model(source,out.output,out.rows);
               return {id,source,input:input.trim(),frames:model.events.map((e,i)=>{
                 const v=model.view(i);
                 return {i:i+1,line:e.line,kind:e.kind,stack:e.stack.map(s=>StepModel.label(s[1])),output:v.output.trim(),objects:Array.from(v.groups.values(),g=>({id:StepModel.identifier(g.id),type:g.obj[0],value:StepModel.summary(g.obj),cells:g.obj[2],names:g.names.map(s=>[s.owner,s.who,s.flag])}))}
               })}
            }"""
def sources(browser,base,expected,only_ui):
    for track,key,id in [('python','list','P01B'),('cpp','ref','C01C')]:
        page,errors,_=fresh(browser,base)
        page.goto(base+track+'.html#map',wait_until='load')
        for change in range(1 if only_ui else 2):
            result=page.evaluate(GENERATE,[id,change])
            assert not errors,errors
            example=expected[key+str(change)]
            assert result==example,(key,change,len(result['frames']))
            print('PASS',key,'modified' if change else 'original',len(result['frames']),result['frames'][-1]['output'],flush=True)
        page.context.close()

CHECK="""i=>{
    show(i);
    const [chapter,step]=steps[i],demo=records[chapters[chapter][1]];
    const frame=demo.frames[step-1];
    const selected=document.querySelectorAll('#source .hot');
    if(selected.length!==1||+selected[0].querySelector('b').textContent!==frame.line)throw Error('line '+i);
    if(selected[0].querySelector('code').textContent!==demo.source.split('\\n')[frame.line-1])throw Error('source');
    const card=document.querySelector('#paper');
    const test=frame.objects.filter(o=>o.names[0][1]!=='cost');
    if(test.reduce((n,o)=>n+o.names.length,0)!==card.querySelectorAll('path.link').length)throw Error('arrows '+i);
    for(const o of test){
        if(!card.textContent.includes(o.id)||!o.names.every(n=>card.textContent.includes(n[1])))throw Error('object '+o.id);
    }
    if(document.querySelector('#run').textContent!==(frame.output||'還沒印出結果'))throw Error('stdout');
    const all=[...document.querySelectorAll('html,main,#source,#program,.line,.topic,#narration,#panes,article,#paper,nav,footer')];
    const bad=all.filter(e=>e.scrollWidth-e.clientWidth>2||e.tagName!=='HTML'&&e.scrollHeight-e.clientHeight>2)
        .map(e=>[e.id||e.className||e.tagName,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]);
    return bad;
}"""

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--live',action='store_true')
    cli.add_argument('--only-ui',action='store_true')
    cli.add_argument('--browser',choices=['chromium','webkit','firefox'],default='chromium')
    a=cli.parse_args()
    expected=json.loads((ROOT/'src/steps/tour.json').read_text('utf8'))
    with pages(a.live) as base, sync_playwright() as pw:
        browser=getattr(pw,a.browser).launch()
        p,errors,requests=fresh(browser,base)
        p.goto(base)
        p.locator('#guide').click()
        p.locator('a.tour-entry').click()
        p.wait_for_url(base+'steps.html')
        assert p.evaluate('records')==expected
        assert p.evaluate('steps.length')==19
        assert p.evaluate('steps.reduce((time,r)=>time+r[2],0)')==100.5
        for width in (320,360,390,768,880,881,1024,1366,1536,1920):
            p.set_viewport_size(dict(width=width,height=800))
            p.evaluate('size()')
            for i in range(19):
                bad=p.evaluate(CHECK,i)
                assert not bad,(width,i,bad)
        print('PASS all tour captions, code, output, links, object numbers and arrows at 10 widths')
        p.set_viewport_size(dict(width=390,height=844))
        for j,key in enumerate(('python','copy','cpp','reference')):
            p.locator('nav button').nth(j).click()
            p.wait_for_url(base+'steps.html#'+key)
            p.wait_for_function('n=>index===steps.findIndex(s=>s[0]===n)',arg=j)
            i=p.evaluate('index')
            p.keyboard.press('ArrowRight')
            assert p.evaluate('index')==i+1
            p.keyboard.press('ArrowLeft')
            assert p.evaluate('index')==i
            assert p.locator('#visit').get_attribute('href').endswith(('/run' if j%2 else '/trace/1/'+str(2 if j==0 else 5)))
        p.locator('#play').click()
        assert p.locator('#play').inner_text()=='暫停'
        p.locator('#play').click()
        assert p.locator('#play').inner_text()=='播放'
        assert not errors,errors
        assert not any('/engine/' in x for x in requests)
        p.context.close()
        sources(browser,base,expected,a.only_ui)
        browser.close()

if __name__=='__main__':main()
