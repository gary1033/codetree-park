// The simulation has already finished when a trip begins. Only the drawing moves.
const RailMotion=(()=>{
  // Walk up both histories breadth first. A switch between diverged tips must
  // pass through a common ancestor, never a later merge that joins those tips.
  function paths(s,tip){
    const found=new Map([[tip,[tip]]]);
    for(const [id,path] of found){
      for(const parent of GitLab.node(s,id).parents){
        if(!found.has(parent))found.set(parent,[...path,parent])
      }
    }
    return found
  }
  function route(s,from,to){
    const up=paths(s,from),down=paths(s,to);
    if(up.has(to))return up.get(to);
    if(down.has(from))return down.get(from).reverse();
    let best;
    for(const [id,path] of up){
      if(!down.has(id))continue;
      const via=path.concat(down.get(id).slice(0,-1).reverse());
      if(!best||via.length<best.length)best=via
    }
    return best
  }
  function describe(before,s,op){
    if(!before||!GitLab.head(s))return;
    const from=GitLab.head(before),to=GitLab.head(s);
    if(from===to){
      if(before.branch!==s.branch)return {action:'同站換線',label:`C${to} · ${before.branch} → ${s.branch}`,ids:[to]};
      return
    }
    if(!from&&op==='commit')return {action:'首次提交',label:'C'+to,ids:[to],enter:true};
    if(op==='amend')return {action:'修改提交',label:`C${to} 取代 C${from}`,ids:[to]};
    const parents=GitLab.node(s,to).parents,created=to>before.nodes.length;
    if(created&&parents.length===2){
      return {action:'合併提交',label:`C${from} + C${parents[1]} → C${to}`,ids:[from,to],other:parents[1]}
    }
    const action=({switch:'切換分支',merge:'快轉合併',pull:'快轉更新',commit:'提交',
      revert:'還原提交','cherry-pick':'套用提交'})[op];
    if(!action||!from)return;
    const ids=route(s,from,to);
    // Amending a root while another branch keeps it can leave two roots.
    if(!ids)return {action,label:`C${from} → C${to} · 無共同祖先`,ids:[to]};
    const label=ids.length<=4?ids.map(id=>'C'+id).join(' → '):`C${from} → … → C${to}`;
    return {action,label,ids}
  }

  // Use the very paths that draw the rails, including their bends and direction.
  function segment(host,a,b){
    const reverse=a>b,key=reverse?b+'-'+a:a+'-'+b;
    const path=host.querySelector(`[data-edge="${key}"] path`);
    const length=path.getTotalLength(),glow=path.cloneNode();
    glow.setAttribute('class','rail-trace');
    glow.setAttribute('stroke-dasharray',length);
    path.parentNode.append(glow);
    return {path,reverse,length,glow}
  }
  const ease=t=>t*t*(3-2*t);
  function travel(t,turn){
    // Brake at the fork before setting off in the other direction.
    if(!turn||turn===1)return ease(t);
    return t<turn?turn*ease(t/turn):turn+(1-turn)*ease((t-turn)/(1-turn))
  }
  // When adding a stop changes the spacing, ease the old row into its new
  // positions first. Scale only the track, keeping pixel art and text crisp.
  function expand({host,nodes,step},previous,start){
    if(!previous?.step||nodes.size!==previous.stops.length+1)return;
    const origin=previous.stops[0].x,first=nodes.values().next().value.x;
    const scale=previous.stops.length>1?previous.step/step:1;
    if(first===origin&&scale===1)return;
    const lines=host.querySelector('.rail-lines');
    const signs=[...host.querySelectorAll('.rail-ref,.rail-stop,.locomotive')];
    const shifts=signs.map(el=>{
      const x=el.classList.contains('locomotive')?start.x:parseFloat(el.style.left);
      return origin-first+(x-first)*(scale-1)
    });
    return t=>{
      const k=1-ease(t);
      lines.style.transform=k?`translateX(${(origin-first*scale)*k}px) scaleX(${1+(scale-1)*k})`:'';
      signs.forEach((el,i)=>el.style.translate=k?`calc(-50% + ${shifts[i]*k}px) -50%`:'')
    }
  }
  function attach(board,trip,autoplay,previous){
    const {host,nodes,active:end}=board;
    const train=host.querySelector('.locomotive'),button=$('#rail-play');
    const start=nodes.get(trip.ids[0]);
    if(trip.ids.at(-2)>end.id)train.classList.add('reverse');
    const width=host.clientWidth,height=host.clientHeight;
    const panX=host.scrollWidth>width,panY=host.scrollHeight>height;
    let frame,watch,adjust;
    function center(x,y){
      if(panX)host.scrollLeft=x-width/2;
      if(panY)host.scrollTop=y-height/2
    }
    function finish(){
      watch?.disconnect();watch=null;
      cancelAnimationFrame(frame);frame=null;
      host.classList.remove('running');
      host.querySelectorAll('.rail-trace,.rail-spark').forEach(el=>el.remove());
      adjust?.(1);adjust=null;
      train.style.transform='';
      center(end.x,end.y);
      button.innerHTML=ic('play',16)+' 重播'
    }
    function play(manual){
      watch?.disconnect();watch=null;
      if(!manual&&Park.paused)return;
      const tracks=trip.ids.slice(1).map((id,i)=>segment(host,trip.ids[i],id));
      const joining=trip.other&&segment(host,trip.other,end.id);
      if(joining){
        const spark=document.createElementNS('http://www.w3.org/2000/svg','path');
        spark.setAttribute('class','rail-spark');
        spark.setAttribute('d','M-3 -8H3V-3H8V3H3V8H-3V3H-8V-3H-3Z');
        joining.glow.after(spark);joining.spark=spark
      }
      const length=tracks.reduce((n,v)=>n+v.length,0);
      const backtrack=tracks.reduce((n,v)=>n+(v.reverse?v.length:0),0);
      const turn=length&&backtrack/length;
      const duration=length?Math.min(2450,760+length*2.2):740;
      if(!manual&&length)adjust=expand(board,previous,start);
      const delay=adjust?220:0;
      button.innerHTML=ic('right',16)+' 跳過';
      host.classList.add('running');
      function draw(t){
        const k=travel(t,turn);
        let x=start.x,y=start.y,tilt=0,dir=1,lift=34;
        if(!length){
          // No invented edge for a first commit or two names at the same stop.
          if(trip.enter)x-=Math.min(95,start.x-22)*(1-k);
          lift+=Math.sin(t*Math.PI)**2*6
        }else{
          let distance=k*length;
          for(const part of tracks){
            const {path,reverse,glow,length:len}=part;
            const d=Math.min(len,Math.max(0,distance));
            glow.style.strokeDashoffset=(reverse?-1:1)*(len-d);
            if(distance>=0&&distance<=len){
              const at=reverse?len-d:d;
              const pos=path.getPointAtLength(at),ahead=path.getPointAtLength(Math.min(len,at+2));
              const back=path.getPointAtLength(Math.max(0,at-2));
              x=pos.x;y=pos.y;dir=reverse?-1:1;
              const between=ease(Math.min(1,d/46,(len-d)/46));
              tilt=Math.atan2(ahead.y-back.y,ahead.x-back.x)*.48*between;
              lift-=21*between
            }
            distance-=len
          }
          if(joining){
            joining.glow.style.strokeDashoffset=joining.length*(1-k);
            const pos=joining.path.getPointAtLength(joining.length*k);
            joining.spark.setAttribute('transform',`translate(${pos.x} ${pos.y})`)
          }
        }
        train.style.transform=`translate(${x-end.x}px,${y-end.y+34-lift}px) rotate(${tilt}rad) scaleX(${dir})`;
        center(x,y)
      }
      let began;
      function tick(now){
        began??=now;
        const elapsed=now-began,t=(elapsed-delay)/duration;
        if(t>=1||!manual&&Park.paused){finish();return}
        if(adjust){
          adjust(Math.min(1,elapsed/delay));
          if(t>=0)adjust=null
        }
        if(t>=0)draw(t);
        frame=requestAnimationFrame(tick)
      }
      draw(0);adjust?.(0);frame=requestAnimationFrame(tick)
    }
    button.onclick=()=>frame!=null?finish():play(true);
    if(autoplay&&!Park.paused){
      // On narrow screens the console comes first. Save the trip until the
      // learner scrolls down to the railway, without moving keyboard focus.
      const box=host.getBoundingClientRect();
      if(Math.min(innerHeight,box.bottom)-Math.max(0,box.top)>=box.height*.5)play(false);
      else{
        watch=new IntersectionObserver(entries=>{
          if(watch&&entries.some(e=>e.intersectionRatio>=.5))play(false)
        },{threshold:.5});
        watch.observe(host)
      }
    }
    return {get waiting(){return !!watch},stop(){finish();button.onclick=null}}
  }
  return {describe,attach}
})();
