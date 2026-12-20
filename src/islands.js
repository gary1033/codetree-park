// Still illustrations used by lesson lists, the stamp book and the unit receipt.
// Use exactly the same six scenes as the map. No clock runs on a reading page.
const souvenirCache=new Map();
function drawIsland(canvas,id){
  if(!souvenirCache.has(id)){
    const pic=ParkArt.island(DATA.track==='cpp',id);
    const stamp=document.createElement('canvas');
    stamp.width=pic.w;stamp.height=214;
    const ctx=stamp.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    pic.draw(ctx,1.8,0,-10);
    souvenirCache.set(id,stamp)
  }
  const sample=souvenirCache.get(id);
  canvas.width=sample.width;canvas.height=sample.height;
  canvas.getContext('2d').drawImage(sample,0,0)
}
const earned=b=>count(b)===b.ids.length;
const seals=()=>B.filter(earned).length;
function passport(){
  const num=seals();
  const prints=[0,...state.order,5].map(i=>{
    const b=B[i],ok=earned(b);
    return '<a class="seal '+(ok?'stamped':'waiting')+'" href="#tree/'+i+'" aria-label="'+b.name+'，'+(ok?'已集章':'已完成 '+count(b)+' / '+b.ids.length+' 個單元')+'">'+
      '<span class="stamp-pic">'+art(i)+(ok?'<i>'+ic('check',15)+'</i>':'')+'</span>'+
      '<span>'+b.name+'</span></a>'
  }).join('');
  return '<section class="passport panel" aria-labelledby="passport-title"><div class="booklet"><h2 id="passport-title">'+ic('ticket',24)+' 遊園集章冊</h2>'+
    '<div class="seal-total"><b>'+num+'</b> / 6 枚</div><p>'+(num===6?'全島完成，六枚印章都到手了！':'完成一個景點的所有單元，就能收集一枚印章。')+'</p></div>'+
    '<div class="stamp-row">'+prints+'</div></section>'
}
function souvenir(n){
  if(!done(n))return '';
  const b=B[W[n-1].b],ok=earned(b),remaining=b.ids.length-count(b);
  return '<div class="postcard '+(ok?'collected':'')+'">'+art(b.i)+'<div><strong>'+
    (ok?'收集到「'+b.name+'」印章！':tag(n)+' 已完成')+'</strong><small>'+
    (ok?'已收集 '+seals()+' / 6 枚景點印章':'再完成 '+remaining+' 個單元就能收集「'+b.name+'」印章。')+'</small></div>'+
    '<a href="'+(ok?'#progress':'#tree/'+b.i)+'">'+(ok?'查看集章冊':'回到地圖')+ic('arrow',16)+'</a></div>'
}
