// The photographic cameras stay fixed. Move the lights and their pools, never the image.
export function house(canvas) {
  const ctx=canvas.getContext('2d');
  const positions=[[853,222],[452,173],[866,206],[1280,197]];
  const globes=Array.from({length:110},(_,i)=>[Math.random()*1672, Math.random()*248+71,Math.random()*5,i]);
  let paused=true, camera=0, frame, last=0, time=0;
  canvas.width=1254;
  canvas.height=706;
  ctx.scale(.75,.75);
  function glow(x,y,rx,ry,color){
    ctx.save();
    ctx.translate(x,y);ctx.scale(rx,ry);
    const g=ctx.createRadialGradient(0,0,.02,0,0,1);
    g.addColorStop(0,color);g.addColorStop(1,'rgba(12,90,226,0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  function paint(now){
    if(paused||document.hidden)return;
    frame=requestAnimationFrame(paint);
    if(now-last<37)return;
    time+=Math.min(.085,(now-last)/1000);
    last=now;
    const t=time;
    ctx.clearRect(0,0,1672,942);
    const [cx,cy]=positions[camera];
    const k=.57+.24*Math.sin(1.74*t)+.19*Math.sin(2.6*t+2);
    glow(cx,cy, camera===3?184:87,camera===3?155:72,'rgba(68,170,255,'+(.16+.48*k)+')');
    const glint=cx+Math.sin(.69*t)*41;
    glow(glint,cy-31,44,1.9,'rgba(175,223,255,'+.72*k+')');
    glow(glint,cy-31,6,6,'rgba(243,250,255,'+.82*k+')');
    for(const [x,y,seed,j] of globes){
      if(Math.abs(x-cx)<140||camera===3&&x<785)continue;
      const v=Math.sin(t*(1.2+seed*.17)+seed*4+j);
      if(v>.56)glow(x,y,3.3,3.3,'rgba(100,182,255,'+(v-.56)+')');
    }
    // Fixtures are focused behind the trophy. The lower ends of the cones feather out.
    for(let j=0;j<4;j++){
      const src=387+j*313;
      if(camera===3&&src<900)continue;
      const dst=src+Math.sin(t*(.35+.047*j)+j*3)*275+136*Math.cos(t*.71+j*2.4);
      const y=camera===0?520:355;
      ctx.save();
      ctx.transform(1,0,(dst-src)/y,1,src,0);
      const g=ctx.createLinearGradient(0,0,0,y);
      g.addColorStop(0,'#83bcff08');g.addColorStop(.36,'#84bcff05');g.addColorStop(1,'#407fff00');
      ctx.fillStyle=g;
      for(let i=1;i<8;i++){
        ctx.beginPath();ctx.moveTo(-5-i,-5);ctx.lineTo(5+i,-5);ctx.lineTo(26+14*i,y);ctx.lineTo(-26-14*i,y);ctx.fill();
      }
      ctx.restore();
      if(camera===0){
        glow(dst,530,117,16,'#68baff28');
        glow(dst,594,24,159,'#4aaeff17');
      }
    }
  }
  function resume(){
    cancelAnimationFrame(frame);
    if(!paused&&!document.hidden)frame=requestAnimationFrame(paint);
    else ctx.clearRect(0,0,1672,942);
  }
  document.addEventListener('visibilitychange',resume);
  return (n,stopped)=>{camera=n;paused=stopped;resume()};
}
