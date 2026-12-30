// A single animation clock per page. Pausing never disables selection or navigation.
const Park=(()=>{
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const key='codetree.park.motion';
  const pauseIcon='<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="currentColor"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>';
  const playIcon='<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true" fill="currentColor"><path d="M6 3 21 12 6 21Z"/></svg>';
  let paused=reduce.matches,active=null,time=.8,frame=0,previous=0,visible=true;
  const savedPause=()=>{try{return localStorage.getItem(key)==='pause'}catch{return false}};
  if(savedPause())paused=true;
  function motionButton(){
    document.documentElement.classList.toggle('park-paused',paused);
    document.querySelectorAll('[data-motion]').forEach(button=>{
      button.innerHTML=paused?playIcon:pauseIcon;
      button.title=paused?'播放地圖動畫':'暫停地圖動畫';
      button.setAttribute('aria-label',button.title)
    })
  }
  function loop(now){
    frame=0;
    if(!active||document.hidden||!visible||document.querySelector('dialog[open]'))return;
    const elapsed=Math.min(100,now-(previous||now-40));
    const moving=active.moving?.();
    if(elapsed>=(moving?15:39)){
      if(!paused)time+=elapsed*.001;
      previous=now;active.draw(time,now)
    }
    if(!paused||moving)request()
  }
  function request(){
    if(!frame&&active&&visible&&!document.hidden)frame=requestAnimationFrame(loop)
  }
  function repaint(){
    if(active){active.draw(time,performance.now());if(!paused||active.moving?.())request()}
  }
  function stop(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;previous=0;
    if(active)active.dispose?.();
    active=null;
  }
  function setPaused(value,store){
    paused=value;
    if(store)try{localStorage.setItem(key,value?'pause':'play')}catch{}
    motionButton();active?.changeMotion?.(paused);repaint()
  }
  function attach(el,make){
    stop();motionButton();visible=true;
    const controller=make(el);
    let prevWidth=-1,prevHeight=-1;
    function resize(){
      const w=el.clientWidth,h=el.clientHeight;
      if(!w||!h||prevWidth===w&&prevHeight===h)return;
      prevWidth=w;prevHeight=h;
      controller.resize(w,h);repaint()
    }
    const ro=new ResizeObserver(resize);
    const io=new IntersectionObserver(entries=>{
      if(active!==scope)return;
      visible=entries[0].isIntersecting;
      if(visible){previous=0;repaint()}
    });
    const scope=controller,cleanup=controller.dispose;
    scope.dispose=()=>{ro.disconnect();io.disconnect();cleanup?.()};
    active=scope;ro.observe(el);io.observe(el);resize();
    return scope
  }
  document.addEventListener('visibilitychange',()=>{previous=0;if(!document.hidden)repaint()});
  window.addEventListener('pageshow',()=>{previous=0;repaint()});
  // Full-page dialogs cover the map. Resume only once they close.
  document.addEventListener('close',()=>{previous=0;repaint()},true);
  reduce.addEventListener('change',e=>setPaused(e.matches||savedPause(),false));
  window.addEventListener('storage',e=>{if(e.key===key)setPaused(reduce.matches||savedPause(),false)});
  window.addEventListener('pageshow',e=>{if(e.persisted)setPaused(reduce.matches||savedPause(),false)});
  document.addEventListener('click',e=>{if(e.target.closest('[data-motion]'))setPaused(!paused,true)});
  function landing(el){
    const canvas=el.querySelector('canvas');
    const ctx=canvas.getContext('2d',{alpha:false});
    const buttons=el.querySelectorAll('.course');
    let scene;
    function resize(width,height){
      const stacked=width<510;
      const tall=stacked || height>510&&(width<900 || width/height<1.075);
      el.classList.toggle('portrait',tall);
      el.classList.toggle('stacked',stacked);
      const rows=stacked?[2,2,2,2,2,1]:tall?[3,3,3,2]:[4,3,4];
      const pixel=Math.max(width/2220,Math.min(width/(stacked?480:tall?930:1300),height/(tall?1200:705)));
      const w=canvas.width=Math.round(width/pixel),h=canvas.height=Math.round(height/pixel);
      const top=(el.querySelector('.hero').getBoundingClientRect().bottom-el.getBoundingClientRect().top+5)/pixel;
      const labelHeight=Math.max(...Array.from(buttons,b=>b.offsetHeight))/pixel;
      ctx.imageSmoothingEnabled=false;
      scene=ParkArt.landing(w,h,tall,rows,top,labelHeight);
      buttons.forEach((e,i)=>{
        const {x,y}=scene.bases[i];
        const unit=scene.scale*pixel;
        e.style.left=x*pixel+'px';
        e.style.top=(y+scene.offset)*pixel+'px';
        e.style.setProperty('--hitW',302*unit+'px');
        e.style.setProperty('--hitH',198*unit+'px');
      })
    }
    function draw(t){if(scene)scene.art.draw(ctx,t)}
    return {draw,resize}
  }
  return {attach,stop,repaint,request,landing,motionButton,get paused(){return paused},get time(){return time}}
})();
