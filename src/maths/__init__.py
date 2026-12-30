"""Compile authored mathematics courses. Check every point of the interactive grids."""
from pathlib import Path
import itertools
import hashlib
import io
import json
import math
import re
import textwrap
import zipfile
from pathways import uri
from site_config import PUBLIC, SITE

ROOT = Path(__file__).parent
INDEX = '數學島/00 數學島'
LEVELS = dict(A='基礎', B='應用', C='進階', D='方向專題', R='整合專題')
MINUTES = dict(A=30, B=45, C=75, D=90, R=150)
TITLES = ['離散數學', '機率與資料', '分析與計算', '幾何與工程']
TAGS = ['邏輯證明','組合計數','圖論偏序','離散最佳化','數與代數','機率模型','統計推論','實驗設計',
        '函數極限','微積分','數值方法','連續最佳化','幾何三角','線性代數','微分方程','訊號控制']

def required(ok, *what):
    if not ok:raise ValueError(' '.join(map(str, what)))

def areas():
    rows = (ROOT/'areas.psv').read_text('utf8').strip().splitlines()
    required(len(rows) == 16, 'area count')
    for i, row in enumerate(rows):
        name, a, b, c, mission = row.split('|')
        label = f'{i+1:02} {name}'
        yield dict(id=f'{i+1:02}', name=name, short=TAGS[i], family=TITLES[i//4], mission=mission,
                   topics=[a,b,c], uri=uri(f'數學島/{label}/00 {name}'))

def split(row, length):
    parts = [v.strip() for v in row.split('|')]
    required(len(parts)==length and all(parts), row)
    return parts

def quiz(key, number, row):
    q, good, a, b, why = split(row[1:],5)
    options = [good,a,b]
    required(len(set(options)) == 3, key, q)
    pos = hashlib.sha256((key + str(number)).encode()).digest()[0] % 3
    options[0], options[pos] = options[pos], options[0]
    return dict(q=q, options=options, answer=pos, why=why)

def parse(text):
    rows = text.strip().splitlines()
    header, *prior = rows.pop(0).split('|')
    key, title = header.strip().split(' ',1)
    required(re.fullmatch(r'M(\d\d[A-D]|R\d\d)',key),key)
    level = 'R' if key.startswith('MR') else key[-1]
    group = None if level=='R' else int(key[1:3])
    area = int(key[2:]) if group is None else (group-1)//3+1
    if prior:
        prior = prior[0].strip().split()
    elif group is None:
        prior = [f'M{area*3-j:02}C' for j in (2,1,0)]
    elif level != 'A':
        prior = [key[:-1]+chr(ord(level)-1)]
    desc = rows[:3]
    rows = rows[3:]
    from .typesetting import identify
    steps=[]
    while rows and not rows[0].startswith('>'):
        name,why,point,look = split(rows.pop(0),4)
        lines,notes=[],[]
        while rows and rows[0].startswith('  '):
            tex,note=split(rows.pop(0),2)
            required('$' not in tex and len(note)>=10 and note.count('$')%2==0,key,tex,note)
            lines.append(tex)
            notes.append(note)
        required(2<=len(lines)<=6,key,name,lines)
        required(len(why)>=36 and len(look)>=9 and all(t.count('$')%2==0 for t in (why,look)),key,name)
        steps.append(dict(title=name, lines=lines, notes=notes, why=why, point=list(map(int,point.split())), look=look,
                          terms=identify(key,lines,why,look,notes)))
    required(len(steps)>=3, key, 'at least three justified steps')
    fields={}
    for mark in ('>', '!', '?', '?', ':', '%'):
        line=rows.pop(0)
        required(line.startswith(mark), key, mark, line)
        if mark=='?':
            questions=fields.setdefault('questions',[])
            questions.append(quiz(key,len(questions),line))
        else:
            fields[mark]=line[1:].strip()
    deliver = []
    if level in 'DR':
        row=rows.pop(0)
        required(row.startswith('+'), key, 'project milestones')
        deliver=split(row[1:],3)
    required(rows[0].startswith('='), key, rows[:1])
    body='\n'.join(rows)[1:].strip()
    py, sep, cpp = body.partition('\n~')
    cpp = cpp.strip() if sep else py
    if '\n' not in py and not py.startswith('return '):
        py='return '+py
    if '\n' not in cpp and not cpp.startswith('return ') and ';' not in cpp:
        cpp='return '+cpp+';'
    param,result,task=split(fields[':'],3)
    params=[]
    for field in param.split():
        var,label,lo,hi=field.split(':')
        required(re.fullmatch('[a-z][a-z0-9]*',var) and int(lo)<int(hi), key, field)
        params.append(dict(var=var, label=label, lo=int(lo), hi=int(hi)))
    for step in steps:
        point=step['point']
        required(len(point)==len(params) and all(p['lo']<=x<=p['hi'] for p,x in zip(params,point)),key,point)
    required(len({tuple(s['point']) for s in steps})>=3,key,'choose distinct illustrated examples')
    cases=[]
    for case in fields['%'].split():
        values, expected=case.split(':')
        values=tuple(map(int,values.split(',')))
        required(len(values)==len(params) and math.isfinite(float(expected)),key,case)
        cases.append((values,expected))
    required(len(cases)==4 and len({t for t,e in cases})==4, key,'need four distinct inputs')
    required(any(not equal(e,cases[0][1]) for _,e in cases[1:3]),key,'graded inputs must distinguish outcomes')
    return dict(id=key, title=title, level=level, area=f'{area:02}', group=group, prior=prior,
        minutes=MINUTES[level], lead=desc[0], teach=desc[1], assume=desc[2], steps=steps,
        example=fields['>'], trap=fields['!'], questions=fields['questions'], milestones=deliver,
        params=params, result=result, task=task, tests=cases, py=py, cpp=cpp)
HELPERS = {
    'comb': '''long long comb(int n, int k) {
    if (k < 0 || k > n) return 0;
    long long c = 1;
    for (int j = 1; j <= k; ++j) c = c * (n - j + 1) / j;
    return c;
}''',
    'factorial': '''long long factorial(int n) {
    long long f = 1;
    for (int i = 2; i <= n; ++i) f *= i;
    return f;
}''',
    'pi':'const double pi = acos(-1.0);',
    'normal':'''double normal(double x) {
    return (1.0 + erf(x / sqrt(2.0))) / 2.0;
}''',
}

def program(unit, lang, blank=False):
    params=unit['params']
    name=', '.join(p['var'] for p in params)
    msg='請輸入範圍內的整數，依序為 ' + '、'.join(f"{p['var']} ({p['lo']}..{p['hi']})" for p in params)
    target = unit['result']
    if lang=='python':
        body=unit['py']
        guard=' and '.join(f"{p['lo']} <= {p['var']} <= {p['hi']}" for p in params)
        names=sorted(set(re.findall(r'\b[a-zA-Z_]\w*',body)) & set(dir(math)))
        imports='from math import '+', '.join(names)+'\n' if names else ''
        if re.search(r'\bnormal\(',body):
            imports+='from statistics import NormalDist\nnormal = NormalDist().cdf\n'
        logic=textwrap.indent('raise NotImplementedError("TODO 計算'+target+'")' if blank else body,'    ')
        return f'''{imports}
def solve({name}):
    # 回傳{target}
{logic}


if __name__ == "__main__":
    try:
        {name}{"," if len(params)==1 else ""} = map(int, input().split())
        if not ({guard}):
            raise ValueError
    except (ValueError, EOFError):
        raise SystemExit("{msg}")
    print(format(solve({name}), ".12g"))
'''.lstrip()
    body=unit['cpp']
    guard=' && '.join(f"{p['lo']} <= {p['var']} && {p['var']} <= {p['hi']}" for p in params)
    inputs=' >> '.join(p['var'] for p in params)
    helpers='\n\n'.join(s for k,s in HELPERS.items() if re.search(r'\b'+k+r'\b',body))
    if helpers: helpers+='\n\n'
    logic=textwrap.indent('// TODO 計算'+target+'\nreturn 0;' if blank else body,'    ')
    return f'''#include <iostream>
#include <iomanip>
#include <sstream>
#include <cmath>
#include <algorithm>
#include <numeric>
#include <vector>
#include <utility>
#include <string>
using namespace std;

{helpers}double solve(int {name.replace(', ', ', int ')}) {{
    // 回傳{target}
{logic}
}}

int main() {{
    string line, extra;
    getline(cin, line);
    istringstream in(line);
    int {name};
    if (!(in >> {inputs}) || in >> extra || !({guard})) {{
        cerr << "{msg}\\n";
        return 1;
    }}
    cout << setprecision(12) << solve({name}) << '\\n';
}}
'''

def equal(a,b):
    return math.isclose(float(a),float(b),rel_tol=5e-10,abs_tol=5e-11)

def materialize(unit):
    key=unit['id']
    code={lang:program(unit,lang) for lang in ['python','cpp']}
    env={'__name__':'codetree_math'}
    exec(compile(code['python'],key+'.py','exec'),env)
    grid={}
    dims=[range(p['lo'],p['hi']+1) for p in unit['params']]
    required(1<=len(dims)<=3 and math.prod(map(len,dims))<=20000,key,'oversized interactive grid')
    for point in itertools.product(*dims):
        try: value=float(env['solve'](*point))
        except Exception as err: raise ValueError(f'{key} {point} {err}') from err
        required(math.isfinite(value),key,point)
        grid[point]=int(value) if value.is_integer() else float(format(value,'.12g'))
    for point,answer in unit['tests']:
        required(point in grid and equal(grid[point],answer),key,point,answer,grid.get(point))
    unit['inputs']=[' '.join(map(str,point)) for point,e in unit['tests']]
    unit['answers']=[e for _,e in unit.pop('tests')]
    unit['code']=code
    unit['stub']={lang:program(unit,lang,True) for lang in code}
    unit['grid']=list(grid.values())
    del unit['py'],unit['cpp']
    return unit

def read_file(file):
    return [materialize(parse(s)) for s in re.split(r'(?m)^@',file.read_text('utf8')) if s.strip()]

def value_at(u, point):
    index=0
    for x,p in zip(point,u['params'],strict=True):
        required(p['lo']<=x<=p['hi'],u['id'],p['var'],x)
        index=index*(p['hi']-p['lo']+1)+(x-p['lo'])
    return u['grid'][index]


def attach_scenarios(units):
    """Keep extra project cases distinct from the three scored inputs and one extra."""
    seen=set()
    for row in (ROOT/'project-cases.psv').read_text('utf8').splitlines():
        key,stdin,stdout,title,why=split(row,5)
        u=units[key]
        point=list(map(int,stdin.split()))
        required(u['milestones'] and len(title)>=3 and len(why)>10,key,title)
        required(stdin==' '.join(map(str,point)) and stdin not in u['inputs'] and (key,stdin) not in seen,key,stdin)
        required(math.isfinite(float(stdout)) and equal(stdout,value_at(u,point)),key,stdin,stdout)
        u.setdefault('scenarios',[]).append(dict(stdin=stdin,stdout=stdout,title=title,why=why))
        seen.add((key,stdin))
    for key,u in units.items():
        if u['milestones']:
            size=math.prod(p['hi']-p['lo']+1 for p in u['params'])
            required(4+len(u.get('scenarios',[]))==min(size,7),key,'project case count')

def attach_motion(units):
    """A deliberate starting point for the animated comparison on each proof step."""
    rows=(ROOT/'motion.psv').read_text('utf8').splitlines()
    for (key,unit),row in zip(units.items(),rows,strict=True):
        name,changes=split(row,2)
        required(name==key,key,'motion key',name)
        names=[p['var'] for p in unit['params']]
        for s,change in zip(unit['steps'],changes.split(),strict=True):
            var,initial=change.split('=')
            index=names.index(var)
            source=s['point'].copy()
            source[index]=int(initial)
            required(source!=s['point'],key,s['title'],'unchanged parameter')
            value_at(unit,source)
            s['motion']=[index,source[index]]


def catalog():
    regions=list(areas())
    units={}
    for region in regions:
        num=int(region['id'])
        rows=read_file(ROOT/(region['id']+'.ctm'))
        ids=[f'M{n:02}{l}' for n in range(num*3-2,num*3+1) for l in 'ABCD']+['MR'+region['id']]
        required([u['id'] for u in rows]==ids,region['id'],'incorrect unit order')
        region['ids']=ids
        for u in rows:
            u['topic']=region['topics'][(u['group']-1)%3] if u['group'] else region['name']
            u['uri']=uri(f"數學島/{region['id']} {region['name']}/{u['id']} {u['title']}")
            units[u['id']]=u
    check_graph(units)
    attach_scenarios(units)
    attach_motion(units)
    return regions,units

def check_graph(units):
    seen=set()
    def visit(k, stack):
        required(k in units and k not in stack,'broken prerequisite',stack,k)
        if k in seen:return
        for parent in units[k]['prior']:
            visit(parent,stack+[k])
        seen.add(k)
    for key in units:visit(key,[])
def working_source(selected=range(1,17)):
    sections=[(ROOT/'working'/f'{n:02}.js').read_text('utf8') for n in selected]
    return (ROOT/'working.js').read_text('utf8').replace('// @AREAS@','\n'.join(sections))


def page(model, runners, load, render, logo):
    data={**model,'runners':runners,'uri':uri(INDEX),'online':SITE+'math.html'}
    # Only the planner consumes the independent practice islands.
    from gitisle.course import planner
    from studios import planner as studio_planner, directory
    data['studios']=directory()
    data['courses']={**model['courses'], **planner(), **studio_planner()}
    check_graph(data['courses'])
    from studios.paths import ROUTES, RELATED
    data['plans']=list(model['plans'])
    for number,name,goals,_ in ROUTES.values():
        required(number==len(data['plans'])+1, 'shared route number')
        data['plans'].append((name,goals))
    for key,(track,dest,_) in RELATED.items():
        valid=dest in data['units'] if track=='math' else data['courses'].get(dest,{}).get('track')==track
        required(key in data['courses'] and valid,'cross-island link',key,dest)
    required(all(k in data['courses'] or k in data['units'] for _,goals in data['plans'] for k in goals),'cross-island goal')
    from .typesetting import assets, glossary
    data['symbols']=glossary()
    fonts, typesetter=assets()
    modules='state art ocean directory notation experiment graphics workbench proof lesson plan diagnosis progress router'
    def module(name):
        script=load('maths/'+name+'.js')
        if name=='workbench':
            figures='\n'.join(p.read_text('utf8') for p in sorted((ROOT/'figures').glob('*.js')))
            script=script.replace('// @FIGURES@',figures)
        return script
    payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/')
    return render(load('maths/page.html'), LOGO=logo, CONTENT=payload, OCEAN=load('maths/ocean.html'),
                  KATEX=typesetter,
                  CSS=fonts+'\n'+'\n'.join(load(name+'.css') for name in ['site','playground','maths/ocean','maths/math','maths/proof']),
                  ICONS=load('icons.js'),PARK=load('park.js'),EDITOR=load('runtime/editor.min.js'),
                  ENGINE=load('engine.js'),LAB=load('playground.js'),
                  MODULES=working_source()+'\n'+'\n'.join(module(name) for name in modules.split())).encode('utf8')
