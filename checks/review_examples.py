# -*- coding: utf-8 -*-
"""Check a subset of the question keys against runnable, independent examples."""
import sys,subprocess,sqlite3,uuid
from pathlib import Path
from itertools import combinations
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'src'))
from pathways import make_data
from collections import Counter

expected={}
for name in ('python','cpp'):
    for t in make_data(name)['atlas']['topics']:
        q=t['prompt']
        expected[name,t['id']]=q['choices'][q['correct']]
counts=Counter()
def test(lang,key,start):
    assert expected[lang,key].startswith(str(start)),(lang,key,start,expected[lang,key])
    counts[lang]+=1

g=(k for k in (2,4,6))
assert next(g)==2
test('python','iterators',f'{list(g)} 和 {list(g)}')
class Demo:
    @property
    def total(self):return 1
try:Demo().total=7
except AttributeError as e:test('python','descriptors','拋出 '+type(e).__name__)
else:raise AssertionError()
class Log:
    def __enter__(self):return self
    def __exit__(self,*args):return False
marker=ValueError()
try:
    with Log():raise marker
except ValueError as err:
    assert err is marker
    test('python','context','原例外繼續')
else:raise AssertionError()
v=0
a,b=v,v
v=a+1
v=b+1
test('python','schedule',v)
db=sqlite3.connect(':memory:')
db.execute('create table items(v int)')
db.execute('create table loans(id int primary key)')
db.execute('insert into items values (3)')
db.execute('insert into loans values (1)')
db.commit()
try:
    with db:
        db.execute('update items set v=v-1')
        db.execute('insert into loans values (1)')
except sqlite3.IntegrityError:
    assert db.execute('select v from items').fetchone()==(3,)
    assert db.execute('select count(*) from loans').fetchone()==(1,)
    test('python','sql','庫存回到交易前')
else:raise AssertionError()
running=db.execute('with t(n,k) as (values (1,2),(2,5),(3,3)) select sum(k) over (order by n rows unbounded preceding) from t order by n').fetchall()
test('python','warehouse','、'.join(str(n[0]) for n in running))
db.close()
test('python','optimize',3-0.1*2*3)
test('python','game',2*30)
test('python','sound',8000//800)
test('python','symbolic',2*2+3)
test('python','simulate',max(0,4-1))
jobs=[(0,3,6),(3,6,7),(1,5,10)]
test('python','dp',max(sum(j[2] for j in subset) for n in range(4) for subset in combinations(jobs,n)
                       if all(a[1]<=b[0] or b[1]<=a[0] for a,b in combinations(subset,2))))
print('Python:',counts['python'],'question keys matched.')
out=root/'.checks'/'examples'/uuid.uuid4().hex
out.mkdir(parents=True)
(out/'samples.cpp').write_text(r"""
#include <algorithm>
#include <concepts>
#include <iostream>
#include <memory>
#include <ranges>
#include <string>
#include <utility>
#include <vector>
#include <variant>
struct Bad{ bool operator<(const Bad&)const{return true;} };
template<class T> concept CanLess=requires(T a, T b) { {a<b} -> std::convertible_to<bool>; };
static_assert(CanLess<Bad>);
int sink(std::string&){return 1;}
int sink(std::string&&){return 2;}
template<class T> bool f(T&& x){return sink(x)==1 && sink(std::forward<T>(x))==2;}
constexpr int twice(int i){return i*2;}
struct ParseError{int pos;};
int main(){
    Bad a;
    std::cout<<(a<a)<<' '<<f(std::string("sample"))<<' ';
    std::vector<int> v{3};
    auto view=v | std::views::transform(twice);
    v.front()=5;
    std::cout<<*view.begin()<<' ';
    int input{};
    if(!(std::cin>>input))return 1;
    std::cout<<twice(input)<<' ';
    auto p=std::make_unique<int>(8);
    auto *raw=p.get();
    auto q=std::move(p);
    std::cout<<(!p && q.get()==raw)<<' ';
    std::variant<int,ParseError> ok{0}, error{ParseError{2}};
    std::cout<<(std::get<int>(ok)==0 && std::get<ParseError>(error).pos==2)<<' ';
    int d[5]={0};
    for(int w=2;w<=4;++w)d[w]=std::max(d[w],d[w-2]+3);
    std::cout<<d[4]<<' ';
    std::vector<int> tree{2,5,1,4};
    tree[1]=3;
    std::cout<<tree[1]+tree[2]<<' ';
    std::string s="ababa";
    for(auto n=s.size()-1; n>0; --n)if(s.substr(0,n)==s.substr(s.size()-n)){std::cout<<n;break;}
}
""",encoding='utf-8')
subprocess.run(['g++','-std=c++20','-Wall','-Wextra','-Werror','samples.cpp','-o','samples.exe'],check=True,cwd=out,timeout=60)
data=list(map(int,subprocess.check_output([out/'samples.exe'],cwd=out,timeout=10,text=True,input='13\n').split()))
assert data[:6]==[1,1,10,26,1,1]
for name,value in zip(['concepts','forwarding','ranges','constexpr','ownership','errors','knapsack','segment','strings'],
                     ['不能','左值',data[2],'可以，這次','q 擁有原物件','用有標記',*data[6:]],strict=True):
    test('cpp',name,value)
test('cpp','mapping',int.from_bytes(bytes([2,1]),'little'))
test('cpp','replica',min(len(set(x)&set(y)) for x in combinations(range(5),3) for y in combinations(range(5),3)))
test('cpp','gpu',f'CPU，9 毫秒對 {sum([5,2,4])} 毫秒')
test('cpp','transform',(1+3)*2)
steps,rest=divmod(4+28,10)
test('cpp','physics',f'{steps} 步，剩 {rest} 毫秒')
test('cpp','audio',480*1000//48000)
test('cpp','image',90*(-1+0+1))
test('cpp','pid',2*(10-7))
print('C++20 examples and arithmetic:',counts['cpp'],'question keys matched.')
