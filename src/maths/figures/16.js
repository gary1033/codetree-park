if(u.area==='16'){
  figure('M47A',([a,n])=>{
    const impulse=list(11,i=>i===2?a:0);
    return traces([['輸入脈衝',orange,impulse],['系統輸出',teal,sweep([a,n],1,11)]],n,
      '單次脈衝出現在第 2 格，依序以 1/4、1/2、1/4 的權重影響三格。離散點間的連線只供閱讀。',['n = 0','n = 10'])
  },1);
  figure('M47B',([a,b,n],v)=>{
    const left=[a,2*a,3*a,0,0],right=[0,b,2*b,3*b,0];
    return traces([['a 的響應',sky,left],['b 的響應',orange,right],['疊加輸出',teal,left.map((t,j)=>t+right[j])]],n,
      '第二份響應往後移一格。第 '+n+' 格為 '+left[n]+' ＋ ('+right[n]+') = '+v+'。離散點之間只用線連接。',['n = 0','n = 4'])
  },2);
  figure('M47C',([k],v)=>{
    const omega=Math.PI*k/32,signal=n=>Math.cos(omega*n),ns=list(25,i=>i);
    return traces([['輸入',sky,ns.map(signal)],['兩點平均',teal,ns.map(j=>(signal(j)+signal(j-1))/2)]],-1,
      '用已在運行的餘弦波示範，第一格也會參考前一格。理論增益 '+pretty(v)+'。最快交替的輸入會逐對抵消。',['第 0 格','第 24 格'],[-1,1])
  });
  figure('M48D',([x,k,m],v)=>{
    const X=i=>23+(i+4)*14.4;
    return panel('取整後只允許在整數格點之間移動',line(23,76,369,76)+times(25,i=>dot(X(i-4),76,i===12?5:2.7,i===12?ink:dim))+
      line(X(x),76,X(v),76,teal,4)+needle(X(x),76,sky,20)+word(X(x),38,'初 '+x,sky)+
      dot(X(v),76,5,orange)+line(X(v),76,X(v),100,orange)+word(X(v),121,'到 '+v,orange)+center(155,'目標 8　·　未取整步幅 '+pretty(k*Math.abs(8-x)/10)),167,
      v===x&&x!==8?'游標還在目標之外，但取整後無法前進。切到規則 1 再比一次。':m?'還有誤差時，至少走一格。抵達後保持靜止。':'先將步幅四捨五入，再用目標方向決定正負。')
  });
}
