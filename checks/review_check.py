# -*- coding: utf-8 -*-
"""Exercise all 120 choices in an offline, isolated browser profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from collections import Counter
from urllib.parse import unquote
import sys,json
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'src'))
from pathways import make_data
from discovery_notes import question_md
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    ctx=browser.new_context(accept_downloads=True,offline=True,reduced_motion='reduce')
    page=ctx.new_page()
    page.set_default_timeout(4800)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:errors.append(r.url) if r.url.startswith('http') else None)
    L=page.locator
    def go(fragment,sel=None):
        page.goto(base+'#'+fragment)
        if sel:L(sel).first.wait_for()
    def dump(css):
        with page.expect_download() as d:L(css).first.click()
        assert not d.value.failure()
        return d.value.path().read_bytes().decode()
    def receive(obj,msg):
        page.evaluate("document.querySelector('#message').textContent=''")
        L('#file').set_input_files(dict(name='checks.json',mimeType='application/json',buffer=json.dumps(obj).encode()))
        page.wait_for_function('s=>document.querySelector("#message").textContent.includes(s)',arg=msg)
    def fits():
        assert page.evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth+1'),page.url
    for tr in ('python','cpp'):
        base=(root/(tr+'.html')).as_uri()
        data=make_data(tr)
        items=data['atlas']['topics']
        assert len(items)==len(set(t['prompt']['question'] for t in items))==60
        assert sorted(Counter(x['prompt']['correct'] for x in items).values())==[20,20,20]
        go('quiz')
        old=page.evaluate("state")
        assert not old.pop('review')
        L('.review-launch').click()
        L('.review-step').first.wait_for()
        assert L('.review-step').count()==5
        for i,t in enumerate(items):
            size=[(320,680),(390,844),(768,1024),(930,750),(1366,768)][i%5]
            page.set_viewport_size(dict(width=size[0],height=size[1]))
            id,q=t['id'],t['prompt']
            page.wait_for_url(base+'#review/'+id)
            L('[data-recall="'+id+'"]').wait_for()
            assert L('.recall h3').text_content()==q['question']
            assert L('.recall-option span').all_text_contents()==q['choices']
            assert L('.recall-answer').count()==0
            assert L('.review-step[aria-current]').get_attribute('href')=='#review/'+id
            fits()
            key=q['correct'];wrong=(key+1)%3
            def guess(n):
                L('[data-guess="'+str(n)+'"]').click()
                assert L('.recall-answer p').text_content()==q['reason']
                assert L('.recall-option.is-right').evaluate('el=>getComputedStyle(el).opacity')=='1'
                assert L('.recall-option.is-right span').text_content()==q['choices'][key]
                assert page.evaluate('state.review')[id]==n
                fits()
            guess(wrong)
            assert L('.review-step.is-revisit[aria-current]').count()==1
            assert L('.review-wrong a[href="#review/'+id+'"]').count()==1
            if i in (0,18,32,53):
                page.reload()
                assert L('.recall-option.is-wrong span').text_content()==q['choices'][wrong]
                L('.recall-card .endnav a').first.click()
                L('.recall-inline summary').click()
                assert L('.recall-answer p').inner_text()==q['reason']
                sheet=dump('[data-sheet]')
                assert question_md(data,t).split('\n\n[')[0].strip() in sheet
                fits()
                L('.crumb a').first.click()
                L('.review-step').first.wait_for()
            L('[data-recheck]').click()
            assert L('.recall-answer').count()==0 and page.evaluate("state.review")[id]==wrong
            guess((key+2)%3)
            assert L('.recall-option.is-wrong').count()==1
            if i not in (0,12,49):
                L('[data-recheck]').click();guess(key)
                assert L('.review-step.is-solved[aria-current]').count()==1
                assert L('.recall-option.is-wrong').count()==0
            L('.recall-card .endnav a').last.click()
        L('.review-summary').wait_for()
        assert '答對 57 題' in L('.review-summary').text_content()
        saved=json.loads(dump('[data-action=export]'))
        assert '待複習 3 題' in dump('[data-action=markdown]')
        assert {k:v for k,v in saved.items() if k!='review'}==old
        for bad in (None,[0],{'unknown':0},{'__proto__':1},{id:-1},{id:3},{id:'A'},{id:True}):
            receive(dict(saved,review=bad),'有效的 CodeTree')
            assert page.evaluate('state')==saved
        receive(old,'已合併')
        assert page.evaluate('state')==saved
        go('branches','#x-status')
        L('#x-status').select_option('untested');assert L('.topic-row').count()==0
        L('#x-status').select_option('mistake');assert L('.topic-row').count()==3
        L('.topic-row a').first.click()
        L('.recall-inline summary').click()
        L('[data-recheck]').click()
        L('[data-guess="'+str(items[0]['prompt']['correct'])+'"]').click()
        L('.crumb a').first.click()
        L('.tree-list').first.wait_for()
        assert L('.topic-row').count()==2
        go('review','#review-select')
        L('#review-select').select_option(data['atlas']['groups'][5]['id'])
        page.wait_for_url(base+'#review/'+items[25]['id'])
        L('.review-wrong summary').click()
        L('.review-wrong a').first.click()
        page.wait_for_url(base+'#review/'+items[12]['id'])
        go('progress','.review-summary')
        receive(saved,'已合併')
        assert '待複習 2 題' in L('.review-summary').text_content()
        page.evaluate("([key,old])=>localStorage.setItem(key,JSON.stringify(old))",['codetree.learning.v2.'+tr,old])
        page.reload()
        assert page.evaluate('state.review')=={}
        receive(saved,'已合併')
        assert page.evaluate('state')==saved
        print('OK',tr,'60 self-checks, review queue, filters, inline and full view, Markdown, JSON round-trip, 5 sizes.')
    assert not errors,errors
    browser.close()
