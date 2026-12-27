if(u.area==='01'){
  figure('M01A',([n])=>{
    const test=i=>i%4===2?orange:i%2?muted:teal;
    return diagram('票號的前件與結論',times(24,i=>{
      const x=8+i%8*47,y=7+Math.floor(i/8)*36;
      return (i+1===n?box(x-3,y-3,48,34,ink):'')+tile(x,y,42,28,i+1,test(i+1),i%2?'white':ink)
    }),116)+legend([['偶數且 4 的倍數',teal],['反例',orange],['奇數',dim]],'深框是正在檢查的第 '+n+' 張票。')
  });
  figure('M01B',([n,k],v)=>{
    const xs=i=>16+24*i,y=i=>139-7.5*i;
    return panel('每根直條是一份檔案，深色線是容量上限',times(n,i=>box(xs(i),y(i+1),17,139-y(i+1),i+1>=k?orange:teal,2)+word(xs(i)+8,156,i+1))+
      line(5,y(k),384,y(k),ink,2)+center(16,'上限 '+k+' MB　·　超出或相等 '+v+' 份'),165,'橫軸是檔案編號。檔案高度碰到黑線就違規，空目錄沒有違規者。')
  },1);
  figure('M01C',([n],r)=>{
    const pos=Math.floor(n/2),x=i=>24+344*i/(n||1);
    return panel('在中間站固定一輛車',line(x(0),69,x(n),69)+times(n+1,i=>dot(x(i),69,5,i===pos?orange:teal))+
      line(x(0),46,x(pos),46,teal,4)+line(x(pos),22,x(n),22,sky,4)+needle(x(pos),69,orange,50)+
      center(99,'左端相距 '+pos+'　／　右端相距 '+(n-pos)+'　／　半徑 '+r),112,'橘點是固定車位。取左右較遠的距離。若站點數為偶數，另一個中央站也能做到。')
  });
  figure('M02A',([a,b],v)=>{
    const x=i=>196+6.6*i,X=2*a+1,Y=2*b+1;
    return panel('在數線上疊加兩個奇數',line(11,120,381,120)+times(55,i=>dot(x(i-27),120,i%2?2:1.3,dim))+
      line(x(0),32,x(X),32,sky,5)+dot(x(X),32,5,sky)+line(x(X),32,x(X),73,dim,1)+
      line(x(X),73,x(X+Y),73,orange,5)+dot(x(X+Y),73,5,orange)+line(x(X+Y),73,x(X+Y),120,teal,1.5)+dot(x(X+Y),120,5)+
      word(x(X/2),19,'從 0 走 '+X)+word(x(X+Y/2),61,'再走 '+Y)+center(145,'落點 '+(2*v)+' = 2 × ('+v+')'),157,'每個奇數都跨到另一種奇偶性。兩次移動後回到偶數格。')
  });
  figure('M02B',([k],m)=>{
    const side=Math.abs(2*k+1);
    return panel('奇數邊長的方陣，去掉中心後成對',tiles(side,side,(i,j)=>{
      const n=j*side+i;
      return n<m?teal:n===m?orange:sky
    },174,196,5,34)+center(201,m+' 格 ＋ 中心 1 格 ＋ '+m+' 格'),214,'正方形邊長取絕對值 '+side+'。旋轉半圈，藍綠兩側一一配對，只有橘格留在原處。')
  });
  figure('M02C',([p,q],v)=>meter([['p²',p*p],['2q²',2*q*q,sky],['差',v,orange]],'最大公因數是 '+gcd(p,q)+'。滑桿只能示範有限輸入，完整結論仍要用互質條件與反證。'));
  figure('M02D',([n,k],ok)=>{
    const a=k*k,b=(k+1)**2,x=j=>18+j*356/144;
    return panel('候選平方根的左閉右開區間',line(18,69,374,69)+line(x(a),69,x(b),69,teal,6)+dot(x(a),69,4,ink)+
      disk(x(b),69,4,ink,'white')+needle(x(n),69,ok?teal:orange,30)+center(20,'n = '+n+'　·　'+(ok?'落在區間內':'落在區間外'))+
      center(103,'左含 '+a+'　　　　右不含 '+b),116,'左端實點、右端空心。左式要允許等號，右式必須嚴格小於。')
  },1);
  figure('M03A',([n],v)=>{
    const w=Math.min(28,160/Math.max(1,n));
    return panel('階梯座位，每排增加一席',times(n,j=>tape(j+1,170-(n-j)*w,i=>j===n-1?orange:teal,196-(j+1)*w/2,(j+1)*w,w*.83))+
      center(195,n?(v-n)+' ＋ '+n+' ＝ '+v+' 席':'第 0 排之前，座位總數為 0'),208,'綠色保留前面的排數，橘色標出最後加入的整排。試著倒放，觀察每次少掉幾席。')
  });
  figure('M03B',([n],v)=>panel('正方形外增加一層奇數格',tiles(n,n,(i,j)=>i===n-1||j===n-1?orange:teal,164,196,4,34)+
    center(194,n?(n-1)+'² ＋ '+(2*n-1)+' ＝ '+v+' ＝ '+n+'²':'初始化 s = 0'),208,'每次加入右側和底端的橘色折角，交會的那一格只加一次。'));
  figure('M03D',([n,x],v)=>{
    const l=Math.min(n,x*3),r=Math.min(n,l+3);
    return panel('將等值票號圈在兩個邊界內',times(n,i=>tile(7+i%10*38,8+Math.floor(i/10)*33,34,28,Math.floor(i/3),i>=l&&i<r?teal:muted,i>=l&&i<r?'white':ink))+
      center(133,'左界 '+l+'　·　右界 '+r+'　·　相差 '+v),148,'由左至右、由上而下排票，格內是票號。綠色代表索引在 ['+l+', '+r+') 的票。')
  },1);
  figure('MR01',([n],k)=>{
    const cap=k*(k+1)/2;
    let j=0;
    return panel('逐排填滿座位直到達到需求',times(k,r=>tape(r+1,8+11*r,()=>j++<n?teal:muted,196-7*(r+1),14*(r+1),9))+
      center(30+11*k,'需求 '+n+'　·　容量 '+cap+'　·　空位 '+(cap-n)),45+11*k,k?'少開最後一排就只剩 '+(cap-k)+' 席，無法坐下所有人。':'零需求可以不開放任何一排。')
  });
}
