areas['10']=(id,a,b,c)=>{
  switch(id){
    case 'M28A':return [2*a+1/b,
      tex`時間間隔 $h=\frac1{${b}}$。展開 $(${a}+h)^2-${a}^2$，位移為 $${2*a}h+h^2$。`,
      tex`因為 $h>0$，可以除以 $h$，得到 $${2*a}+\frac1{${b}}$。和瞬時速度相差一個 $h$。`];
    case 'M28B':return [6*a+7,
      tex`兩邊長為 $${a}+2=${a+2}$ 和 $3\times ${a}+1=${3*a+1}$，各自的變化率為 1 與 3。`,
      tex`兩條新增窄帶對瞬時面積變化的貢獻相加，得 $1\times ${3*a+1}+3\times ${a+2}=${6*a+7}$。`];
    case 'M28C':return [.5/sqrt(a),
      tex`讀值為 $${a}$ 時，原座標為 $x=\sqrt{${a}}\approx ${nf(sqrt(a))}$。`,
      tex`原函數的斜率是 $2x\approx ${nf(2*sqrt(a))}$。斜率非零，反函數取倒數 $\frac1{2\sqrt{${a}}}$。`];
    case 'M28D':{
      const h=c/10,p=a*b*b+3*b,v=2*a*b+3;
      return [a*h*h,
        tex`在起點用斜率乘延遲再加原位置，切線預估為 $${sg(p)}+${sg(v)}\times ${nf(h)}=${nf(p+v*h)}$。`,
        tex`真位置是 $${nf(p+v*h+a*h*h)}$。減去預估，常數和一次項都抵掉，只剩 $${sg(a)}\times ${nf(h)}^2$。`]
    }
    case 'M29A':return [a*a*(b-1)/b,
      tex`每個矩形寬 $\Delta t=\frac{${a}}{${b}}$。第 $i$ 個左端點的高度是 $2i\Delta t$，從 $i=0$ 開始。`,
      tex`索引 0 到 $${b-1}$ 相加為 $${tri(b-1)}$，總面積為 $2\times(\frac{${a}}{${b}})^2\times ${tri(b-1)}$。`];
    case 'M29B':return [a*(a-4),
      tex`速度的原函數可取 $F(t)=t^2-4t$，起點為 $F(0)=0$。`,
      tex`終點減起點得 $${a}^2-4\times ${a}=${a*(a-4)}$。向後走的部分會扣掉，這裡求的是淨位移。`];
    case 'M29C':return [log1p(a*a),
      tex`用 $u=1+t^2$ 代換，原本的區間 $[0,${a}]$ 變成 $[1,${1+a*a}]$。`,
      tex`對 $\frac1u$ 積分，終點減起點，得到 $\ln(${1+a*a})-\ln 1=\ln(${1+a*a})$。`];
    case 'M29D':return [(5*a+6*b)/60,
      tex`第一段平均功率 $\frac{2+8}{2}=5$ 瓦，持續 $${a}$ 分。第二段平均功率 $\frac{8+4}{2}=6$ 瓦，持續 $${b}$ 分。`,
      tex`能量合計 $5\times ${a}+6\times ${b}=${5*a+6*b}$ 瓦分鐘，再除以 60 換成瓦時。`];
    case 'M30A':return [2*a+b,
      tex`固定 $y=${b}$，此時 $2y^2=${2*b*b}$ 是常數，對 $x$ 微分為零。`,
      tex`$x^2$ 和 $xy$ 對 $x$ 的導數分別是 $2x$ 與 $y$。代入得到 $${sg(2*a)}+${sg(b)}=${2*a+b}$。`];
    case 'M30B':return [14*a-3,
      tex`第一條路徑 $x=${2*a}$，$\frac{dx}{dt}=2$，貢獻 $2\times ${2*a}\times 2=${8*a}$。`,
      tex`第二條路徑 $\frac{dy}{dt}=${2*a-1}$，貢獻 $3\times ${sg(2*a-1)}=${3*(2*a-1)}$。兩項相加。`];
    case 'M30C':{
      const z=a*b+a*a,g=z-c;
      return [g*(b+2*a),
        tex`先正向求 $z=wx+w^2=${z}$。損失對 $z$ 的導數是 $${sg(z)}-${sg(c)}=${g}$。`,
        tex`$wx$ 路徑傳回 $${sg(g)}\times ${sg(b)}=${g*b}$，$w^2$ 路徑傳回 $${sg(g)}\times ${sg(2*a)}=${2*a*g}$。兩條路都用到 $w$，所以要相加。`]
    }
    case 'M30D':{
      const z=a*b-1,h=max(0,z);
      return [z>0?(2*z-c)*2*b:0,
        tex`先算 $z=${sg(a)}\times ${sg(b)}-1=${z}$，經過 ReLU 得 $h=${h}$，預測值為 $2h=${2*h}$。`,
        z>0?tex`因 $z>0$，局部導數為 1。反傳得到 $(${2*h}-${sg(c)})\times2\times1\times ${sg(b)}$。`:z===0?tex`在折點 $z=0$ 上，本題選 0 作為 ReLU 的次梯度，回傳 0。`:tex`因 $z<0$，ReLU 的局部導數是 0，這條路徑沒有貢獻。`]
    }
    case 'MR10':return [b*b*(.5+(a-2)*b/3),
      tex`先微分再積分，被積函數為 $t+${sg(a-2)}t^2$。第一項積到 $${b}$ 得 $\frac{${b}^2}2=${nf(b*b/2)}$。`,
      tex`第二項積分為 $${sg(a-2)}\times \frac{${b}^3}3\approx ${nf((a-2)*b**3/3)}$。把全段的兩項相加。`]
  }
};
