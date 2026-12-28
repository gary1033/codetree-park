"""Exercise both practice decks and verify each preview against the playback model."""
import argparse
from runner_check import pages,fresh,sync_playwright

# Prefer the UI fields to trusting an exported JS copy of the deck.
SWEEP=r"""()=>{
 const $=id=>document.getElementById('pr-'+id), sel=$('lesson');
 const out=[],rect=el=>el.scrollWidth-el.clientWidth;
 const fields=document.querySelectorAll('.pr-sheet,.pr-panels,.pr-source,.pr-id,.pr-before,.pr-picker,.pr-operate,#pr-answer,#pr-facts,#pr-bindings,#pr-question,#pr-statement,#pr-why,#pr-try,.pr-links,.practice-tools,.pr-find');
 if(getComputedStyle($('tabs')).display==='none'){$('choose').value='all';$('choose').onchange()}
 else $('tabs').querySelector('[data-filter=all]').click();
 for(let i=0;i<sel.length;i++){
   sel.selectedIndex=i;sel.onchange();
   const id=sel.value;
   const check=(ok,reason)=>{if(!ok)throw Error(id+' '+reason)};
   check($('code').textContent===id&&$('answer').hidden,'stale selection');
   check($('prev').disabled===(i===0)&&$('next').disabled===(i===sel.length-1),'previous/next buttons');
   $('answer').hidden=false;
   check(document.documentElement.scrollWidth<=innerWidth+2,'horizontal scroll');
   for(const el of fields)check(rect(el)<=2,el.id+' / '+el.className+' width '+rect(el));
   check($('facts').textContent.trim().length>0,'facts');
   out.push({id,question:$('question').textContent,why:$('why').textContent,experiment:$('try').textContent,
             code:$('statement').textContent,input:$('input').textContent,
             before:Array.from(document.querySelectorAll('#pr-bindings>div'),el=>[...el.children].map(x=>x.textContent)),
             urls:['start','at','begin','edit'].map(a=>$(a).hash)});
 }
 return out;
}"""
VERIFY=r"""async cards=>{
 const ids=Object.keys(DATA.stepLab.guides),plain=s=>s.replaceAll(String.fromCharCode(96),'');
 if(new Set(cards.map(x=>x.id)).size!==ids.length||cards.length!==ids.length)throw Error('coverage');
 let n=0,pairs=0;
 for(const c of cards){
   const id=c.id,u=DATA.coursebook[id]||DATA.lessons[id],g=DATA.stepLab.guides[id],idx=g.index;
   const step=g.at+1,route=DATA.coursebook[id]?'#learn/'+id:Trails.href(id);
   const trace=route+'/trace/'+(idx+1)+'/';
   const src=u.code??u.source.replaceAll('@x',u.inputs[idx]);
   const out=(u.sample?.[idx]??u.cases[idx].join('\n'))+'\n';
   const log=(await StepEngine.records(id))[idx], model=StepModel.model(src,out,log);
   const prev=model.view(g.at-1),target=model.view(g.at);
   const check=(ok,reason)=>{if(!ok)throw Error(id+' '+reason)};
   check(c.question===plain(g.ask)&&c.why===plain(g.why)&&c.experiment===plain(g.experiment),'wrong lesson');
   check(c.code===target.code.trim()&&g.line===target.point.line,'source');
   check(c.input===(u.inputs[idx]||'（空白）'),'input');
   check([trace+g.at,trace+step,trace+1,route+'/run'].every((h,i)=>c.urls[i]===h),'link');
   const objects=[...prev.now.values()];
   check(c.before.length===Math.min(objects.length,6),'snapshot size');
   for(const [label,key,data] of c.before){
      const clean=label.replace(/（內層）$/,'');
      const i=objects.findIndex(n=>StepModel.identifier(n.id)===key&&(clean===n.who||clean.endsWith('.'+n.who)));
      check(i!==-1,'name or ID not on previous screen '+label+' '+key);
      const [name]=objects.splice(i,1);
      const [kind,val,parts]=name.obj;
      if(!parts.length){
        const value=val==='?'?'尚未確認初始化':val==='...'?'暫停讀取':val;
        check((Array.from(value).length>64?Array.from(value).slice(0,63).join('')+'…':value)===data,'scalar '+kind+' '+label);
      }
      pairs++
   }
   n++
 }
 return [n,pairs]
}"""


def browse(b,base,t,widths):
    p,errors,requests=fresh(b,base)
    p.goto(base+'steps.html#practice/'+t)
    L=p.locator
    p.wait_for_selector('#practice:visible')
    assert L('#pr-lesson option').count()==8
    assert L('#card').is_hidden()
    L('#pr-next').click()
    assert L('#pr-position').text_content()=='2 / 8'
    L('#pr-prev').click()
    assert L('#pr-position').text_content()=='1 / 8'
    key,step=('P01B',5) if t=='python' else ('C01C',10)
    L('#pr-search').fill('missing-unit-404')
    assert L('#pr-empty').is_visible()
    L('#pr-reset').click()
    assert not L('#pr-empty').is_visible()
    L('#pr-search').fill(key.lower())
    assert L('#pr-code').text_content()==key
    L('#pr-search').press('ArrowLeft')
    assert p.evaluate('index')==0
    L('#pr-tabs [data-filter=shared]').click()
    assert L('#pr-search').input_value()==''
    L('#pr-lesson').select_option(key)
    p.wait_for_url(base+f'steps.html#practice/{t}/shared/{key}')
    p.reload()
    p.wait_for_selector('#practice:visible')
    assert L('#pr-code').text_content()==key and L('#pr-answer').is_hidden()
    L('#pr-reveal').click()
    assert L('#pr-answer').is_visible() and L('#pr-reveal').get_attribute('aria-expanded')=='true'
    assert ('O2' if t=='python' else 'S3') in L('#pr-why').text_content()
    L('#pr-reveal').click()
    assert L('#pr-answer').is_hidden()
    for idx,k in enumerate(['first','all','short','repeat','branch','stack','shared','output']):
        L('#pr-tabs [data-filter='+k+']').click()
        count=int(L('#pr-tabs [data-filter='+k+'] small').text_content())
        assert L('#pr-lesson option').count()==count>0
        assert L('#pr-choose').input_value()==k
    p.set_viewport_size(dict(width=390,height=840))
    L('#pr-choose').select_option('shared')
    L('#pr-lesson').select_option(key)
    assert not errors and not any('/engine/' in s for s in requests)
    L('#pr-start').click()
    p.wait_for_selector('.step-body:not([hidden])')
    assert L('[data-position]').input_value()==str(step-2)
    L('[data-act=next]').click()
    assert L('[data-position]').input_value()==str(step-1)
    assert L('.step-reason[open]').is_visible()
    assert L('.step-reason summary').text_content()==p.evaluate('id=>DATA.stepLab.guides[id].ask',key)
    p.goto(base+'steps.html#practice/'+t)
    p.wait_for_selector('#practice:visible')
    baseline=None
    for w in widths:
        p.set_viewport_size(dict(width=w,height=824))
        cards=p.evaluate(SWEEP)
        if baseline is None:baseline=cards
        assert cards==baseline
    L('#practice-back').click()
    L('#card').wait_for(state='visible')
    assert L('#practice').is_hidden()
    assert L('#practice-open').get_attribute('href')=='#practice/'+t
    L('#practice-open').click()
    L('#practice').wait_for(state='visible')
    L('[data-lang='+('python' if t=='cpp' else 'cpp')+']').click()
    p.wait_for_function('id=>document.querySelector("#pr-code").textContent===id',arg=('P01A' if t=='cpp' else 'C01A'))
    p.goto(base+t+'.html#map',wait_until='load')
    n,pairs=p.evaluate(VERIFY,baseline)
    assert not errors and not any('/engine/' in s for s in requests),errors[:2]
    print('PASS',t,n,'questions and lessons,',pairs,'visible object IDs,',4*n,'links,',widths,flush=True)
    p.context.close()


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--live',action='store_true')
    cli.add_argument('--browser',choices=['chromium','webkit','firefox'],default='chromium')
    cli.add_argument('--widths',type=int,nargs='+',default=[320,390,881,1111,1366])
    args=cli.parse_args()
    with pages(args.live) as base,sync_playwright() as pw:
        browser=getattr(pw,args.browser).launch()
        for language in ['python','cpp']:browse(browser,base,language,args.widths)
        browser.close()
