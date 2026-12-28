"""Test the delivered page, including the per-step live figures and the symbol index.

Runs with empty profiles and no personal files. Use --live to check GitHub Pages.
"""
import argparse
from collections import Counter

from math_ui import at, finish, fresh, get, pages, sync_playwright


WALK = r"""({area,tune})=>{
  const errors=[],metrics={lessons:0,steps:0,displays:0,notes:0,sliders:0,animated:0,inline:0,followed:0,intervals:0};
  const check=(ok,...what)=>{if(!ok&&errors.length<12)errors.push([location.hash,...what])};
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const restore=el=>{
    const copy=el.cloneNode(true);
    for(const node of copy.querySelectorAll('.katex')){
      node.replaceWith('$'+node.querySelector('annotation').textContent+'$')
    }
    return copy.textContent
  };
  function fits(el){
    if(el.clientWidth)check(el.scrollWidth<=el.clientWidth+2,'overflow',el.tagName,el.className,
      el.scrollWidth,el.clientWidth,el.querySelector('annotation')?.textContent)
  }
  for(const id of regions[area].ids){
    history.replaceState(null,'',mathLink(id));route();
    const u=U[id],preserved=JSON.stringify([state.samples,state.badges,state.review]);
    check($('.eq:not([hidden])').dataset.page==='0','first');
    $('#show-steps').click();
    all('main details').forEach(el=>{if(!el.closest('#work'))el.open=true});
    for(const el of all('.ask'))el.querySelector('button').click();
    const afterQuiz=JSON.stringify([state.samples,state.badges,state.review]);
    const ids=all('main [id]').map(el=>el.id);
    check(ids.length===new Set(ids).size,'DOM id collision');
    check(restore($('.teach'))===u.teach,'concept text');
    check(restore($('.lesson-title p'))===u.lead,'prompt');
    check(!$('.katex-error'),'KaTeX error');
    const frames=all('.eq:not([hidden])');
    check(frames.length===u.steps.length,'frame count');
    for(const [i,el] of frames.entries()){
      const s=u.steps[i],q=sel=>el.querySelector(sel),list=sel=>[...el.querySelectorAll(sel)];
      check(q('.proof-copy h3').textContent.endsWith(s.title),'title',i);
      check(restore(q('.proof-copy>p'))===s.why,'why',i);
      check(restore(q('.proof-insight'))===s.look,'figure note',i);
      check(same(list('.calc .tex-scroll annotation').map(a=>a.textContent),s.lines),'math source',i);
      check(same(list('.calc .line-reason').map(restore),s.notes),'line explanations',i);
      check(s.lines.length===s.notes.length,'caption count',i);metrics.notes+=s.notes.length;
      check(q('.tex-source pre').textContent===s.lines.map(latexBlock).join('\n\n'),'raw LaTeX',i);
      check(list('.katex-display').length===s.lines.length,'display count',i);
      check(list('.calc .katex-mathml math[display="block"]').length===s.lines.length,'MathML',i);
      check(s.terms.length>0 && same(list('.why-terms dt b').map(el=>el.textContent),
        s.terms.map(k=>MATH.symbols[k][1])),'glossary',i);
      const knobs=list('[data-tune]');
      check(knobs.length===u.params.length,'parameter count',i);
      function pointIs(point){
        check(!!q('.proof-drawing svg[aria-label]')&&!/undefined|NaN|Infinity/.test(q('.proof-drawing').innerHTML),'drawing',i,point);
        check(same(knobs.map(a=>+a.value),point),'input',i,point);
        check(same(list('output').map(a=>+a.value),point),'output',i,point);
        check(q('.proof-out b').textContent===fmt(valueAt(u,point)),'result',i,point);
        check(same(list('.proof-numbers li').map(restore),MathWork(u,point).slice(1)),'numeric substitution',i,point);
        check(!!q('.proof-numbers .katex-mathml'),'numeric MathML',i,point);
        if(innerWidth<=360){
          list('.proof-numbers,.proof-numbers li,.proof-tune label,.proof-example').forEach(fits)
        }
      }
      pointIs(s.point);
      if(tune){
        const [axis,start]=s.motion;
        const geometry=()=>list('.proof-drawing svg').map(svg=>svg.innerHTML.replace(/<text.*?<\/text>/g,'')).join('');
        const baseGraph=geometry();
        const probes=list('[data-probe]');
        if(probes.length){
          const selected=q('[data-probe][aria-pressed="true"]');
          for(const btn of probes){
            btn.click();
            check(btn.getAttribute('aria-pressed')==='true','interval selection',i);
            check((geometry()===baseGraph)===(btn===selected),'interval diagram',i);
            check(q('[data-restore]').disabled===(btn===selected),'interval reset button',i);
            pointIs(s.point);
            fits(q('.probe-strip'));fits(q('.probe-plot'));metrics.intervals++
          }
          q('[data-restore]').click();
          check(selected.getAttribute('aria-pressed')==='true'&&geometry()===baseGraph,'interval reset',i);
          if(id==='M27B'){
            check(q('[data-fill][aria-pressed="true"]').dataset.fill===String(+(i===3)),'point closure at step',i);
            q('[data-probe="4"]').click();
            check(q('.probe-plot').textContent.includes('局部放大 × 120'),'inset',i);
            const before=geometry();
            q('[data-fill][aria-pressed="false"]').click();
            check(geometry()!==before&&q('.proof-insight').hidden,'fill toggled',i);
            pointIs(s.point);
            q('[data-restore]').click();
            check(geometry()===baseGraph,'point closure reset',i)
          }
        }
        q('[data-compare]').click();
        const source=s.point.slice();source[axis]=start;
        pointIs(source);
        check(q('[data-carry]').disabled && q('.proof-change').textContent.includes(u.params[axis].label),'animation start',i);
        check(geometry()!==baseGraph,'unchanged geometry',i,source,s.point);
        q('[data-compare]').click();
        pointIs(s.point);
        check(geometry()===baseGraph,'animation not restored',i);
        metrics.animated++;
        for(const [j,k] of knobs.entries()){
          const p=s.point.slice(),{lo,hi}=u.params[j];
          p[j]=p[j]===lo?hi:lo;
          k.value=p[j];k.dispatchEvent(new Event('input',{bubbles:true}));
          pointIs(p);
          check(q('.proof-insight').hidden&&!q('.proof-change').hidden,'changed caption',i,j);
          q('[data-restore]').click();
          check(!q('.proof-insight').hidden&&q('[data-restore]').disabled,'reset',i,j);
          metrics.sliders++
        }
        pointIs(s.point)
      }
      metrics.steps++; metrics.displays+=s.lines.length
    }
    check(afterQuiz===JSON.stringify([state.samples,state.badges,state.review]),'preview changed progress',preserved);
    check(!/undefined|NaN|Infinity/.test($('#proof').textContent),'invalid');
    check(document.documentElement.scrollWidth<=innerWidth+1,'document overflow',document.documentElement.scrollWidth);
    all('.tex-scroll,.teach,.assume,.proof-copy,.proof-copy p,.calc .math-line,.proof-rail,.proof-out,.why-terms,summary,.ask,.ask h3,.ask button,.reason,.ask button>span,.milestone>span,.guide-snippet p,.guide-snippet,.test-ideas,.eq,.calc,.proof-try,.tex-source pre,#live-steps li').forEach(fits);
    check(all('main .katex').every(x=>x.querySelector('.katex-mathml annotation[encoding="application/x-tex"]')&&
      x.querySelector('.katex-html[aria-hidden=true]')),'missing accessible markup');
    // A valid TeX parse need not produce valid native MathML grouping.
    for(const x of all('main :is(mover,munder,msub,msup,msubsup,munderover,mroot,mfrac)')){
      const tag=x.localName,arity=tag==='msubsup'||tag==='munderover'?3:2;
      check(x.childElementCount===arity,'MathML grouping',tag,x.closest('math').querySelector('annotation').textContent)
    }
    metrics.lessons++;metrics.inline+=all('main .katex').length-all('main .katex-display').length;
    if(tune){
      // Keep the clock stopped and manually advance one authored equation at a time.
      $('#play-proof').click();$('#play-proof').click();
      for(const [j,s] of u.steps.entries())for(const [r,tex] of s.lines.entries()){
        const page=$('.eq:not([hidden])'),current=page.querySelector('.current-line');
        check(+page.dataset.page===j&&current?.offsetHeight>0,'follow frame',j,r);
        check(current?.querySelector('.tex-scroll annotation')?.textContent===tex,'highlight',j,r);
        const reason=current.querySelector('.line-reason');
        check(reason.clientWidth>0&&restore(reason)===s.notes[r],'follow reason',j,r);
        const prev=page.querySelector('.previous-line');
        check(r?prev?.querySelector('.tex-scroll annotation').textContent===s.lines[r-1]&&
          !prev.querySelector('.line-reason').clientWidth:!prev,'context',j,r);
        check([...page.querySelectorAll('.calc .math-line')].filter(x=>x.offsetHeight).length===(r?2:1),'unrevealed rows',j,r);
        check(!!page.querySelector('.proof-copy>p').offsetHeight===(r===s.lines.length-1),'end summary',j,r);
        [reason,current.querySelector('.tex-scroll'),$('#follow-bar'),$('.follow-nav'),page].forEach(fits);
        const last=j===u.steps.length-1&&r===s.lines.length-1;
        check($('#next-line').disabled===last,'last line',j,r);
        if(!last)$('#next-line').click();
        metrics.followed++
      }
      check($('#play-proof').textContent.includes('重新播放'),'replay after step-through');
      $('#play-proof').click();$('#play-proof').click();
      check($('.eq:not([hidden])').dataset.page==='0','back at beginning');
      $('#exit-follow').click();
      check($('#follow-bar').hidden&&!$('.current-line'),'exit follow');
      check(afterQuiz===JSON.stringify([state.samples,state.badges,state.review]),'follow changed progress')
    }
  }
  return {metrics,errors}
}"""


def all_steps(browser, base, widths):
    for width in widths:
        total = Counter()
        stride=1 if width==widths[0] else 4
        for block in range(0,16,stride):
            # Use separate documents to stay below browser history write limits.
            p, errors, _ = fresh(browser, base)
            p.on('console',lambda msg:errors.append(msg.text[:200]) if msg.type=='error' else None)
            p.set_viewport_size(dict(width=width, height=920))
            at(p, base, 'learn/M01A/proof/1', '.calc')
            p.evaluate("""async()=>{
              await Promise.all([...document.fonts].filter(f=>f.family.includes('KaTeX')).map(f=>f.load()));
              await document.fonts.ready
            }""")
            for area in range(block,block+stride):
                result = p.evaluate(WALK, {'area':area,'tune':width==widths[0]})
                assert not result['errors'], (width,result['errors'])
                total.update(result['metrics'])
            finish(p, errors)
        assert total['lessons']==208 and total['steps']>=669 and total['displays']==total['notes']>=1685
        if width==widths[0]:
            assert total['followed']==total['notes'] and total['intervals']==32, total
        print('PASS',width,'px',dict(total),flush=True)


def dictionary(browser, base):
    p, errors, _ = fresh(browser, base)
    at(p, base, 'catalog')
    L = p.locator
    L('#query').fill('√')
    assert L('[data-row="M25C"]').count()
    L('#query').fill('角落面積除以時間')
    assert L('[data-row="M28B"]').count()
    L('#query').fill('檢定力')
    assert L('[data-row="M24A"]').count()
    L('a[href="#symbols"]').first.click()
    L('#symbol-query').wait_for()
    report=p.evaluate(r"""()=>{
      const cards=all('.symbol-card');
      return [cards.length,cards.every(el=>{
        const i=+el.dataset.definition,[tex,name,help]=MATH.symbols[i];
        const links=[...el.querySelectorAll('a')];
        return el.querySelector('annotation').textContent===tex&&el.querySelector('h2').textContent===name
          &&el.querySelector('p').textContent===help && el.querySelector('code').textContent===tex
          &&links.length===keys.filter(k=>U[k].steps.some(s=>s.terms.includes(i))).length
          &&links.length>0 &&links.every(a=>{
            const [view,k,mode,n]=a.hash.split('/');
            return view==='#learn'&&mode==='proof'&&U[k].steps.findIndex(s=>s.terms.includes(i))===+n-1
          })
      })]
    }""")
    assert report[0]>=154 and report[1], report
    for width in [320,390,768,861,1400]:
        p.set_viewport_size(dict(width=width,height=900))
        assert p.evaluate("""document.documentElement.scrollWidth<=innerWidth+1&&
          all('.symbol-card').every(el=>el.scrollWidth<=el.clientWidth+1)"""),width
    names=['檢定力','圓周率']
    for q,expected in [('π',names),(r'\pi',names),('Π',['逐項相乘','投影']),
                       ('σ',['sigma，母體標準差','sigma，奇異值']),('Σ',['逐項相加']),
                       ('√',['平方根']),(r'\sqrt',['平方根']),('根號',['平方根']),('∂',['偏微分']),
                       (r'\leq',['小於或等於','分段規則']),('O(h^3)',['大 O，三次量級的上界']),
                       ('O(G)',['勝算']),('重抽樣',['重抽樣統計量']),('單位矩陣',['單位矩陣'])]:
        L('#symbol-query').fill(q)
        assert L('.symbol-card h2').all_text_contents()==expected,(q,L('.symbol-card h2').all_text_contents())
    L('[data-symbol="π"]').click()
    L('#symbol-area').select_option('08')
    assert L('.symbol-card h2').all_text_contents()==['檢定力']
    L('.symbol-card a').first.click()
    L('.eq:not([hidden]) .why-terms').wait_for()
    assert p.url.endswith('#learn/M24A/proof/3')
    assert '檢定力' in L('.eq:not([hidden]) .why-terms').text_content()
    finish(p,errors)
    print('PASS',report[0],'definitions, first-use links, Unicode and LaTeX queries')


def playback(browser,base):
    p, errors, requests = fresh(browser, base)
    p.clock.install()
    at(p,base,'learn/M38D/proof/2','#proof')
    L=p.locator
    assert L('#step-label').text_content()=='2 / 3'
    assert L('[aria-current="step"]').get_attribute('data-proof-step')=='1'
    assert L('.proof-out b').text_content()=='2'
    L('#program-stdin').fill('12 34')
    before=p.evaluate("JSON.stringify([state.badges,state.samples,state.review])")
    p.evaluate("document.querySelector('[data-tune=\"1\"]').value='0';document.querySelector('[data-tune=\"1\"]').dispatchEvent(new Event('input'))")
    assert L('.proof-out b').text_content()=='22'
    assert L('.proof-insight').is_hidden()
    note=L('.eq:not([hidden]) .line-reason').first
    assert note.is_visible()
    L('#explain-proof').click()
    assert note.is_hidden() and L('#explain-proof').get_attribute('aria-expanded')=='false'
    assert L('.eq:not([hidden]) .math-line .tex-scroll').first.is_visible()
    L('#explain-proof').click()
    assert note.is_visible() and L('.proof-out b').text_content()=='22'
    L('[data-restore]').click()
    assert L('.proof-out b').text_content()=='2' and L('.proof-insight').is_visible()
    # Manual playback can be requested even with OS-level reduced motion.
    L('[data-compare="1"]').click()
    p.clock.fast_forward(300)
    assert L('[data-carry="1"]').is_disabled()
    assert L('.mini-head b').text_content().startswith('j = 3')
    assert float(L('.proof-out b').text_content())>2
    assert L('.proof-change').is_visible()
    L('[data-compare="1"]').click()
    assert L('.proof-out b').text_content()=='2' and L('[data-carry="1"]').is_enabled()
    assert p.evaluate("JSON.stringify([state.badges,state.samples,state.review])")==before
    L('[data-compare="1"]').click()
    p.clock.run_for(4000)
    assert L('.proof-pair').is_visible() and '起點結果 22，終點結果 2。' in L('.proof-pair').text_content()
    L('[data-tune="1"]').fill('15')
    assert L('.proof-pair').is_hidden()
    L('[data-carry="1"]').click()
    assert L('#reading').text_content()=='12'
    assert p.evaluate('currentPoint(U.M38D)')==[3,15]
    assert L('#program-stdin').input_value()=='12 34'
    filename,md = get(p,'#sheet-md')
    assert filename=='M38D-lab.md'
    for reason in p.evaluate('U.M38D.steps.flatMap(s=>s.notes)'):
        assert reason in md.decode('utf8'),reason
    assert all(s in md.decode() for s in [r'\omega=',r'\sin(',r'\times','$$\n','M38D/proof/2','3 15','起點結果 22，終點結果 2。'])
    L('[data-proof-step="1"]').focus()
    p.keyboard.press('ArrowRight')
    assert p.url.endswith('/proof/3')
    assert L('.eq:not([hidden]) .proof-out b').text_content()=='22'
    p.keyboard.press('Home')
    assert p.url.endswith('/proof/1')
    L('#play-proof').click()
    assert L('#play-proof').get_attribute('aria-pressed')=='true' and not L('.comparing').count()
    assert L('#line-label').text_content()=='第 1 步　1 / 2 行'
    assert L('.current-line .line-reason').is_visible()
    p.clock.fast_forward(8100)
    assert L('#line-label').text_content()=='第 1 步　2 / 2 行'
    assert L('.previous-line .line-reason').is_hidden() and L('.previous-line .tex-scroll').is_visible()
    p.clock.fast_forward(8100)
    assert L('#step-label').text_content()=='2 / 3' and p.url.endswith('/proof/2')
    L('#play-proof').click()
    p.clock.fast_forward(12500)
    assert L('#step-label').text_content()=='2 / 3' and L('#line-label').text_content()=='第 2 步　1 / 3 行'
    L('#prev-line').click()
    assert p.url.endswith('/proof/1')
    L('#next-line').click()
    assert p.url.endswith('/proof/2')
    L('#follow-pace').select_option('4')
    L('#play-proof').click()
    p.clock.fast_forward(4100)
    assert L('#line-label').text_content()=='第 2 步　2 / 3 行'
    L('#follow-pace').select_option('0')
    p.clock.fast_forward(24000)
    assert L('#line-label').text_content()=='第 2 步　2 / 3 行'
    L('#exit-follow').click()
    assert L('#follow-bar').is_hidden() and L('.eq:not([hidden]) .line-reason:visible').count()==3
    L('#show-steps').click()
    assert L('.eq:not([hidden]) .proof-drawing').count()==3
    assert L('[data-page="1"] [data-tune="1"]').input_value()=='15'
    assert not p.evaluate('Object.keys(state.badges).length')
    p.emulate_media(reduced_motion='no-preference')
    p.wait_for_function('!Park.paused')
    L('#play-proof').click()
    assert L('.comparing').count()==1 and p.url.endswith('/proof/1')
    p.clock.fast_forward(8100)
    p.clock.fast_forward(8100)
    assert L('.comparing').count()==1 and p.url.endswith('/proof/2')
    L('.trailhead a[href="#catalog/13"]').click()
    L('#query').wait_for()
    p.clock.fast_forward(26000)
    assert p.url.endswith('#catalog/13')
    at(p,base,'learn/M27B/proof/3','#proof')
    L('#program-stdin').fill('36')
    L('#proof [data-probe="4"]').click()
    L('#proof [data-fill="1"]').click()
    L('#proof [data-carry]').click()
    assert L('#program-stdin').input_value()=='36'
    assert L('#lab [data-fill="1"]').get_attribute('aria-pressed')=='true'
    assert L('#lab [data-probe="4"]').get_attribute('aria-pressed')=='true'
    assert '局部放大 × 120' in L('#lab .probe-plot').text_content()
    filename,record=get(p,'#sheet-md')
    assert filename=='M27B-lab.md' and '左右距離 0.01，補點後' in record.decode()
    L('#lab-reset').click()
    assert L('#lab [data-fill="0"]').get_attribute('aria-pressed')=='true'
    assert L('#lab [data-probe="0"]').get_attribute('aria-pressed')=='true'
    at(p,base,'learn/M20D/proof/3','#proof')
    L('#show-steps').click()
    assert L('#rerun-ci').count()==1
    assert len(requests)==1,requests
    finish(p,errors)
    print('PASS local sliders, animation, reset, lab transfer, Markdown export, keyboard, URL, reduced motion, teardown')


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--browser',choices=['chromium','firefox','webkit'],default='chromium')
    cli.add_argument('--widths',type=int,nargs='+',default=[320,1366])
    cli.add_argument('--only',choices=['playback','dictionary','all_steps'],nargs='+')
    cli.add_argument('--live',action='store_true')
    args=cli.parse_args()
    with pages(args.live) as base,sync_playwright() as pw:
        browser=getattr(pw,args.browser).launch()
        print(args.browser,browser.version,base,flush=True)
        for test in [dictionary,playback,all_steps]:
            if not args.only or test.__name__ in args.only:
                if test is all_steps:
                    all_steps(browser,base,args.widths)
                else:
                    test(browser,base)
        browser.close()


if __name__=='__main__':
    main()
