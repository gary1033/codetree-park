if(u.area==='13'){
  figure('M38A',([r,d],v)=>{
    const rad=d*Math.PI/180,scale=7*r;
    const loc=(angle,s=scale)=>[130+s*Math.cos(angle),110-s*Math.sin(angle)];
    const end=loc(rad);
    let arc='';
    for(let j=0;j<2;j++){
      const a=Math.min(360,Math.max(0,d-360*j));
      if(a)arc+=curve(list(73,i=>loc(i*a*Math.PI/12960,scale+j*4)),j?orange:teal,4.2)
    }
    return diagram('繞行角度與實際路程',disk(130,110,scale,dim)+line(130,110,130+scale,110,dim)+arc+
      line(130,110,...end,ink)+dot(...end,5,ink)+dot(130,110,3,ink)+
      word(300,61,'半徑 '+r+' 公尺')+word(300,97,Math.floor(d/360)+' 圈 ＋ '+d%360+'°')+word(300,133,'已走 '+pretty(v)+' 公尺'),217)+
      legend([['第一圈',teal],['第二圈',orange]],'起點在圓的最右端。第二圈的色帶略微向外錯開，實際半徑相同。經過整圈後，終點相同，但路程仍會增加。')
  },1);
  figure('M39D',([w,h,d],v)=>{
    const x=t=>124+t*10,y=t=>182-t*10,p=(a,b)=>[x(a+d),y(b)],pts=[[0,0],[w,0],[w,2],[2,2],[2,h],[0,h],[0,0]];
    return panel('凹多邊形的頂點順序與切割',line(15,182,384,182)+line(124,15,124,199)+
      box(x(d),y(2),10*w,20,'#a1d6c9',0)+box(x(d),y(h),20,(h-2)*10,'#a9cef0',0)+
      curve(pts.map(([a,b])=>p(a,b)),teal,2.2)+pts.map(([a,b])=>dot(...p(a,b),3,ink)).join('')+
      dot(...p(0,0),4.5,orange)+center(221,'面積 '+2*w+' ＋ '+2*(h-2)+' ＝ '+v),236,
      '從橘點沿底邊出發，經過凹角後繞回起點。拖動 d 可以看到園區平移，兩塊面積都沒變。')
  },2);
}
