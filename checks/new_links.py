# -*- coding: utf-8 -*-
"""Public education page status, title & final URL. Reuses a local audit until --refresh."""
from links import check, ROOT, cf, json, sys, catalog
from catalog import rows
folder=ROOT/'.artifacts'
folder.mkdir(exist_ok=True)
data=folder/'extension-links.json'
existing={r[0]:r for r in json.loads(data.read_text('utf-8'))} if data.exists() else {}
if '--refresh' in sys.argv:existing={}
allr=catalog()
selected=[k for k,*_ in rows('explore.psv')]
def run(k):
    row=existing.get(k)
    return row if row and row[1]==200 and row[2] and row[3]==allr[k]['url'] else check((k,allr[k]))
with cf.ThreadPoolExecutor(max_workers=6) as ex: result=list(ex.map(run,selected))
data.write_text(json.dumps(result,ensure_ascii=False,indent=1),'utf-8')
for k,s,t,u,v in result:
    if s!=200 or not t or '404' in t or '--all' in sys.argv:print(k,s,t[:92])
print(len(result),'entries checked')
