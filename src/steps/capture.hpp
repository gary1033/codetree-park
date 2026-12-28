// CodeTree classroom observer. C++20, single translation unit, invoked only
// for a separate teaching run. No target addresses are written to the log.
// Pairs of simultaneous names are compared with addressof, never by value.
#pragma once
#include <iostream>
#include <cstdio>
#include <string>
#include <string_view>
#include <type_traits>
#include <memory>
#include <utility>
#include <vector>
#include <array>
#include <charconv>
#include <limits>
#include <exception>
#include <algorithm>
#ifdef CTV_WORKERS
#include <atomic>
#include <mutex>
#endif
namespace ctv_step {
using std::string;
using sv=std::string_view;
using std::to_string;
inline string clip(sv v) {
    if(v.size()<=116)return string(v);
    size_t n=112;
    while(n && (static_cast<unsigned char>(v[n])&192)==128)--n;
    return string(v.substr(0,n))+"...";
}
inline string q(sv v) {
    constexpr char hex[]="0123456789abcdef";
    string s="\"";
    for(unsigned char c:v) {
        if(c=='"'||c=='\\')s+='\\';
        if(c<32||c==127) {s+="\\u00";s+=hex[c/16];s+=hex[c%16];}
        else s+=static_cast<char>(c);
    }
    s+='"';return s;
}
inline void add(string& group,const string& item) {
    if(group.size())group+=',';
    group+=item;
}
template<class T> constexpr sv type() {
    sv text=__PRETTY_FUNCTION__;
    text.remove_prefix(text.find("T = ")+4);
    return text.substr(0,text.find(';')==sv::npos?text.size()-1:text.find(';'));
}
inline string type_label(sv s) {
    string t(s);
    for(sv p:{"std::__cxx11::","std::__1::","std::__2::","std::"}) {
        size_t at;
        while((at=t.find(p))!=string::npos)t.erase(at,p.size());
    }
    if(t.starts_with("basic_string<char"))return "string";
    if(t.starts_with("basic_string_view<char"))return "string_view";
    if(t.find("lambda")!=string::npos)return "lambda";
    return clip(t);
}
#ifdef CTV_WORKERS
inline std::mutex recorder;
inline std::atomic<int> next_thread{0};
inline thread_local int lane=++next_thread;
inline std::atomic<int> written{0};
#else
inline constexpr int lane=1;
inline int written=0;
#endif
#if defined(CTV_WORKERS) && !defined(CTV_BATCH)
// WASI's workers buffer their own stderr. Sending observations directly
// from different workers can reorder them at the browser. Accumulate in
// shared memory under the observation lock and drain once on main's exit.
inline string pending_log;
inline void drain_log(){
    std::lock_guard<std::mutex> guard(recorder);
    std::fwrite(pending_log.data(),1,pending_log.size(),stderr);
    pending_log.clear();
}
#else
inline void drain_log(){}
#endif
// Mirror byte counts only. Leave output, flags and formatting on cout.
struct tap:std::streambuf {
    std::streambuf* dest;
    tap():dest(std::cout.rdbuf(this)){}
    ~tap(){std::cout.rdbuf(dest);drain_log();}
    int sync() override{return dest->pubsync();}
    int_type overflow(int_type c) override {
        if(traits_type::eq_int_type(c,traits_type::eof()))return traits_type::not_eof(c);
        auto r=dest->sputc(traits_type::to_char_type(c));
        if(!traits_type::eq_int_type(r,traits_type::eof()))++written;
        return r;
    }
    std::streamsize xsputn(const char* a,std::streamsize n) override {
        auto r=dest->sputn(a,n);written+=static_cast<int>(r);return r;
    }
};
struct frame;
struct pin;
struct channel {
    frame* top=nullptr;
    pin* last=nullptr;
    int ids=0, calls=0;
    bool frozen=false;
    string stack;
    std::vector<std::pair<const void*,int>> targets;
    std::vector<std::pair<const void*,int>> static_ids;
    struct made {const void* address;sv kind;bool current;};
    std::vector<made> owned;
    int resource(const void* addr) {
        if(!addr)return 0;
        for(const auto& p:targets)if(p.first==addr)return p.second;
        if(targets.size()==512)return 0;
        int id=static_cast<int>(targets.size())+1;
        targets.emplace_back(addr,id);
        return id;
    }
};
// Non-trivial thread-local destructors would run during worker teardown.
// Keep per-lane trace bookkeeping alive until all ordinary workers have joined.
#ifdef CTV_WORKERS
inline channel lanes[128];
inline channel& here(){
    if(lane>=128){std::fputs("\036CT[0,\"limit\"]\n",stderr);std::exit(1);}
    return lanes[lane];
}
#else
inline channel single;
inline channel& here(){return single;}
#endif
inline size_t emitted=0,steps=0;
inline bool capped=false;
#ifdef CTV_BATCH
constexpr size_t limit=8388608,step_limit=12500;
#else
constexpr size_t limit=4800000,step_limit=12500;
#endif
inline void mark(int line,sv kind);
struct frame {
    frame* prior;
    string title;
    int id,end,exceptions;
    frame(sv name,int last):prior(here().top),title(name),id(++here().calls),
        end(last),exceptions(std::uncaught_exceptions()){here().top=this;}
    ~frame() {
        here().top=prior;
        mark(end,std::uncaught_exceptions()>exceptions?"unwind":"leave");
    }
};
struct snap {
    string value,parts,fields;
    int count=0;
    void cell(const string& key,const string& v,int to=0) {
        if(count++>=24)return;
        add(parts,"["+q(key)+","+q(clip(v))+","+to_string(to)+"]");
    }
    template<class T> void field(const string& key,const T& v);
    void resource(const string& key,const void* ptr,const string& label="") {
        if(ptr) {
            int r=here().resource(ptr);
            cell(key,label,-r);
        }
    }
};
template<class T> inline string simple(const T& x) {
    using V=std::remove_cv_t<T>;
    if constexpr(std::is_volatile_v<T>)return "volatile";
    else if constexpr(std::is_same_v<V,bool>) return x?"true":"false";
    else if constexpr(std::is_same_v<V,char>) {
        if(x>=' '&&x<127)return string("'")+x+"'";
        return to_string(static_cast<unsigned char>(x));
    } else if constexpr(std::is_integral_v<V>)return to_string(x);
    else if constexpr(std::is_floating_point_v<V>) {
        char buf[80];
        auto r=std::to_chars(buf,buf+sizeof buf,x);
        if(r.ec==std::errc{})return string(buf,r.ptr);
        return to_string(x);
    } else if constexpr(std::is_enum_v<V>)return to_string(static_cast<std::underlying_type_t<V>>(x));
    else if constexpr(std::is_same_v<V,string>)return "\""+clip(x)+"\"";
    else if constexpr(std::is_null_pointer_v<V>)return "nullptr";
    else return "<"+type_label(type<V>())+">";
}
template<class T> struct pair_type:std::false_type{};
template<class A,class B> struct pair_type<std::pair<A,B>>:std::true_type{};
template<class T> constexpr sv kind_of() {
    sv name=type<T>();
    if(name.starts_with("std::"))name.remove_prefix(5);
    if(name.starts_with("__")) {
        auto i=name.find("::");
        if(i!=sv::npos)name.remove_prefix(i+2);
    }
    return name.substr(0,name.find('<'));
}
// Text for one nested slot. Read only known owning containers and
// deliberately instrumented fields. Do not call operator<< on user types.
template<class T> inline string item(const T& v) {
    constexpr sv k=kind_of<T>();
    if constexpr(std::is_volatile_v<T>)return "volatile";
    else if constexpr(pair_type<T>::value)return item(v.first)+" : "+item(v.second);
    else if constexpr(std::is_array_v<T>||k=="array"||k=="vector"||k=="deque"||k=="list"||k=="set"||k=="map"){
        string result="[";
        int n=0;
        for(const auto& x:v){
            if(n++)result+=", ";
            if(n>8){result+="...";break;}
            result+=clip(item(x));
        }
        return clip(result+"]");
    }else if constexpr(k=="optional")return v.has_value()?item(*v):"nullopt";
    else if constexpr(k=="variant"){
        if(v.valueless_by_exception())return "valueless";
        return visit([](const auto& part){return ::ctv_step::item(part);},v);
    }else if constexpr(k=="unique_ptr"||k=="shared_ptr")return v?"owns":"nullptr";
    else if constexpr(requires(snap& s){ctv_public_fields(v,s);}){
        snap s;ctv_public_fields(v,s);
        return clip("{"+s.fields+"}");
    }else return simple(v);
}
template<class T> void snap::field(const string& name,const T& v){
    if(count>=20)return;
    string text=item(v);
    if constexpr(std::is_same_v<T,string>||std::is_same_v<T,sv>){
        if constexpr(std::is_same_v<T,sv>)text=to_string(v.size())+" bytes";
        if(!v.empty())resource(name,v.data(),text);
        else cell(name,text);
    }else cell(name,text);
    if(!fields.empty())fields+=", ";
    fields+=name+"="+clip(text);
}
struct pin {
    pin* prev;
    frame* owner;
    const void* address;
    sv kind;
    string name,old,flag;
    int id;
    bool once,ready=true;
    pin(sv key,const void* addr,sv type_name,sv mode):
        prev(here().last),owner(here().top),address(addr),kind(type_name),name(key),
        flag(mode),id(++here().ids),once(false) {
        if(mode=="static"){
            auto& prior=here().static_ids;
            auto existing=std::find_if(prior.begin(),prior.end(),[addr](const auto& pair){return pair.first==addr;});
            if(existing!=prior.end())id=existing->second;
            else prior.emplace_back(addr,id);
        }
        if(mode=="&"||mode=="static") {
            for(pin* p=prev;p;p=p->prev)
                if(address==p->address&&kind==p->kind){id=p->id;once=true;break;}
        }
        here().last=this;
    }
    virtual string chars(const char*,size_t) const{return "";}
    virtual string offset(const char*) const{return "";}
    virtual string read()=0;
    // An alias can be shown as a link using another observed binding;
    // do not dereference arbitrary pointers to display a picture.
    ~pin(){here().last=prev;}
};
inline int known(const void* addr,sv kind) {
    for(pin* p=here().last;p;p=p->prev)
        if(addr==p->address&&p->kind==kind)return p->id;
    return 0;
}
inline string at_byte(const char* c){
    if(c)for(pin* p=here().last;p;p=p->prev)if(p->ready&&!p->once){
        auto where=p->offset(c);
        if(!where.empty())return where;
    }
    return "";
}
// Admit direct typed make_shared/unique results. Keep a registration
// while a matching smart pointer is being observed. Never dereference raw
// addresses or smart pointers to arrays, opaque targets or worker targets.
template<class T> inline void factory(const T& x) {
    constexpr sv k=kind_of<T>();
    if constexpr(k=="unique_ptr"||k=="shared_ptr"){
        if constexpr(requires{static_cast<const void*>(x.get());*x;}){
            auto& owned=here().owned;
            if(x&&owned.size()<256)
                owned.push_back({x.get(),type<typename T::element_type>(),true});
        }
    }
}
template<class T> inline string owner_value(const T& x) {
#ifndef CTV_WORKERS
    using U=typename T::element_type;
    if constexpr(!std::is_volatile_v<U> && requires{*x;} &&
                 (std::is_arithmetic_v<U>||std::is_same_v<U,string>||
                  requires(snap& s){ctv_public_fields(*x,s);})) {
        for(auto& target:here().owned)
            if(target.address==x.get()&&target.kind==type<U>()){
                target.current=true;
                return item(*x);
            }
    }
#endif
    return "";
}
template<class T> inline snap view(const T& x) {
    using V=std::remove_cv_t<T>;
    constexpr sv k=kind_of<V>();
    snap s;
    if constexpr(std::is_volatile_v<T>)s.value="volatile";
    else if constexpr(std::is_same_v<V,void*>||std::is_same_v<V,const void*>) {
        s.value=x?"pointer":"nullptr";if(x)s.resource("*",x);
    } else if constexpr(std::is_pointer_v<V> && std::is_object_v<std::remove_pointer_t<V>>
                      && !std::is_volatile_v<std::remove_pointer_t<V>>) {
        s.value=x?"pointer":"nullptr";
        if(x) {
            int id=known(x,type<std::remove_cv_t<std::remove_pointer_t<V>>>());
            if(id)s.cell("*","",id);
            else if constexpr(std::is_same_v<std::remove_cv_t<std::remove_pointer_t<V>>,char>)s.resource("*",x,at_byte(x));
            else s.resource("*",x);
        }
    } else if constexpr(std::is_same_v<V,std::from_chars_result>||std::is_same_v<V,std::to_chars_result>){
        s.value=x.ec==std::errc{}?"ec = 0":x.ec==std::errc::invalid_argument?"invalid_argument":
                x.ec==std::errc::result_out_of_range?"result_out_of_range":"ec = "+simple(x.ec);
        s.resource("ptr",x.ptr,at_byte(x.ptr));
    } else if constexpr(std::is_same_v<V,string> || std::is_same_v<V,sv>) {
        if constexpr(std::is_same_v<V,string>)s.value=simple(x);
        else {
            s.value=to_string(x.size())+" bytes";
            for(pin* p=here().last;p;p=p->prev)if(p->ready&&!p->once){
                auto text=p->chars(x.data(),x.size());
                if(!text.empty()){s.value=text;break;}
            }
        }
        if(!x.empty())s.resource("data",x.data(),to_string(x.size())+" bytes");
    } else if constexpr(k=="span") {
        s.value="size = "+to_string(x.size());
        if(!x.empty())s.resource("data",x.data());
    } else if constexpr(k=="unique_ptr"||k=="shared_ptr") {
        s.value=x?"owns":"nullptr";
        if constexpr(k=="shared_ptr")s.value+=" ("+to_string(x.use_count())+")";
        if constexpr(std::is_convertible_v<decltype(x.get()),const void*>)
            if(x)s.resource("get",x.get(),owner_value(x));
    } else if constexpr(k=="weak_ptr")s.value=x.expired()?"expired":"count = "+to_string(x.use_count());
    else if constexpr(k=="optional")s.value=x.has_value()?item(*x):"nullopt";
    else if constexpr(k=="variant"){
        s.value=item(x);
        if(!x.valueless_by_exception())s.cell("index",to_string(x.index()));
    }
    else if constexpr(requires(snap& t){ctv_public_fields(x,t);}){
        ctv_public_fields(x,s);
        s.value="欄位 × "+to_string(s.count);
    }
    else if constexpr((k=="stop_source"||k=="stop_token")&&requires{x.stop_requested();})
        s.value=x.stop_requested()?"stop = true":"stop = false";
    else if constexpr((k=="future"||k=="shared_future")&&requires{x.valid();})
        s.value=x.valid()?"valid = true":"valid = false";
    else if constexpr((k=="thread"||k=="jthread")&&requires{x.joinable();})
        s.value=x.joinable()?"joinable = true":"joinable = false";
    else if constexpr(k=="unique_lock"&&requires{x.owns_lock();})
        s.value=x.owns_lock()?"owns_lock = true":"owns_lock = false";
    else if constexpr(k.starts_with("filesystem::")&&requires{x.generic_string();}){
        try{s.value=simple(x.generic_string());}
        catch(...){s.value="<path>";}
    }
    else if constexpr(k=="atomic" && requires { x.load(); })s.value=simple(x.load());
    else if constexpr(pair_type<V>::value){
        s.cell("first",item(x.first));s.cell("second",item(x.second));s.value="pair";
    } else if constexpr(k=="vector"||k=="deque"||k=="array"||k=="list"||k=="set"||k=="multiset"||
                   k=="map"||k=="multimap"||k=="unordered_map"||k=="unordered_set") {
        s.value="size = "+to_string(x.size());
        if constexpr(k=="vector")s.value+=" / cap = "+to_string(x.capacity());
        if constexpr((k=="vector"||k=="array") && requires { static_cast<const void*>(x.data()); })
            if(x.data())s.resource("data",x.data());
        size_t n=0;
        for(const auto& v:x) {
            if(n>=10){s.cell("...","+"+to_string(x.size()-n));break;}
            int id=0;
            if constexpr(!std::is_volatile_v<std::remove_reference_t<decltype(v)>>)
                id=known(std::addressof(v),type<std::remove_cvref_t<decltype(v)>>());
            s.cell(to_string(n++),item(v),id);
        }
    } else if constexpr(k=="stack"||k=="queue"||k=="priority_queue"){
        s.value="size = "+to_string(x.size());
        if(!x.empty()){
            if constexpr(k=="queue"){s.cell("front",item(x.front()));s.cell("back",item(x.back()));}
            else s.cell("top",item(x.top()));
        }
    } else if constexpr(k=="basic_ostringstream"||k=="basic_stringstream"||k=="basic_istringstream"){
        s.value=simple(x.str());
        s.cell("eof",simple(x.eof()));
        s.cell("fail",simple(x.fail()));
    } else s.value=simple(x);
    return s;
}
template<class T> struct watch: pin {
    const T& var;
    watch(sv key,const T& v,sv mode=""):pin(key,const_cast<const void*>(
           static_cast<const volatile void*>(std::addressof(v))),type<std::remove_cv_t<T>>(),mode),var(v){this->ready=(mode!="?");}
    string chars(const char* p,size_t n) const override {
        if constexpr(std::is_same_v<T,string>)if(n<=var.size()){
            const size_t extent=std::min(size_t(1024),var.size()-n);
            for(size_t i=0;i<=extent;++i)if(p==var.data()+i)return "\""+clip(sv(var.data()+i,n))+"\"";
        }
        return "";
    }
    string offset(const char* p) const override {
        if constexpr(std::is_same_v<T,string>){
            if(p==var.data()+var.size())return this->name+" 末端";
            for(size_t i=0;i<std::min(var.size(),size_t(1024));++i)if(p==var.data()+i)
                return this->name+"["+to_string(i)+"]";
        }
        return "";
    }
    string read() override {
        if(!this->ready)return "["+q(type_label(kind))+",\"?\",[],"+to_string(sizeof(T))+"]";
        snap info;
        if constexpr(std::is_array_v<T>){
            constexpr size_t n=std::extent_v<T>;
            info.value="size = "+to_string(n);
            if constexpr(!std::is_volatile_v<T>){
                info.resource("data",var);
                for(size_t i=0;i<n&&i<10;++i){
                    const auto id=known(std::addressof(var[i]),type<std::remove_cvref_t<decltype(var[i])>>());
                    info.cell(to_string(i),item(var[i]),id);
                }
                if(n>10)info.cell("...","+"+to_string(n-10));
            }
        }else info=view(var);
        return "["+q(type_label(kind))+","+q(clip(info.value))+",["+info.parts+"],"+to_string(sizeof(T))+"]";
    }
};
inline void mark(int line,sv kind) {
#ifdef CTV_WORKERS
    std::lock_guard<std::mutex> guard(recorder);
#endif
    if(capped)return;
    auto& data=here();
    string stack,updates;
    for(auto& p:data.owned)p.current=false;
    for(auto* f=data.top;f;f=f->prior) {
        string bindings;
        for(auto* p=data.last;p;p=p->prev)if(p->owner==f){
            string entry="["+q(p->name)+","+to_string(p->id)+","+q(p->flag)+"]";
            if(bindings.size())entry+=",";
            bindings=entry+bindings;
            if(p->once)continue;
            // A reference supplied to a worker can denote storage owned by
            // another thread. Keep the binding, never sample it without a join.
            if(!data.frozen&&!(lane!=1&&p->flag=="&")){
                auto state=p->read();
                if(state!=p->old){add(updates,q(to_string(p->id))+":"+state);p->old=state;}
            }else if(p->old.empty()){
                p->old="["+q(type_label(p->kind))+",\"...\",[],0]";
                add(updates,q(to_string(p->id))+":"+p->old);
            }
        }
        string row="["+to_string(f->id)+","+q(f->title)+",["+bindings+"]]";
        if(stack.size())row+=",";
        stack=row+stack;
    }
    if(!data.owned.empty())
        data.owned.erase(std::remove_if(data.owned.begin(),data.owned.end(),[](const auto& t){return !t.current;}),data.owned.end());
    bool repeat=stack==data.stack&&stack.size();
    data.stack=stack;
    string row="\036CT["+to_string(line)+","+q(kind)+","+to_string(lane)+","+
        (repeat?"null":"["+stack+"]")+",{"+updates+"},"+to_string(int(written))+","+
        (data.frozen?"\"held\"":"\"\"")+"]\n";
    if(emitted+row.size()>limit||++steps>step_limit){
        row="\036CT[0,\"limit\"]\n";capped=true;
    }
    emitted+=row.size();
#if defined(CTV_WORKERS) && !defined(CTV_BATCH)
    pending_log+=row;
#else
    std::fwrite(row.data(),1,row.size(),stderr);
#endif
}
inline bool branch(int n,bool yes){mark(n,yes?"true":"false");return yes;}
template<class T> inline void defined(T& x){
    for(auto* p=here().last;p;p=p->prev)if(p->address==static_cast<const volatile void*>(std::addressof(x))&&!p->ready){p->ready=true;p->flag.clear();return;}
}
template<class... T> inline bool input_ok(bool ok,T&... vars){
    if(ok)(defined(vars),...);
    return ok;
}
inline void hold(){here().frozen=true;}
inline void resume(){here().frozen=false;}
} // namespace ctv_step
