// Lazy Three.js stage. The cinematic cameras remain useful without hardware acceleration.
import * as T from 'three';
import {EffectComposer,RenderPass,EffectPass,BloomEffect,ToneMappingEffect,ToneMappingMode} from 'postprocessing';
import {buildArena,buildEnvironment} from '../arena.js';
import {setAccent} from '../textures.js';
import {powerAt} from '../choreography.js';
import {fogUniforms} from '../materials.js';
import {createReflection} from '../reflection.js';
import {detectQuality,Governor} from '../quality.js';
import {buildDuoStage} from '../tournament/stage.js';
import {buildCup} from '../tournament/cup.js';
import {TEAM_ANGLE} from '../tournament/teams.js';

const tau=Math.PI*2, clamp=T.MathUtils.clamp;
function chevrons(confirmed){
  const c=document.createElement('canvas');
  c.width=512;c.height=288;
  const g=c.getContext('2d');
  const color=confirmed?'#ffd192':'#53caff';
  const glow=g.createRadialGradient(256,144,0,256,144,240);
  glow.addColorStop(0,confirmed?'#382a25':'#0d3259');glow.addColorStop(1,'#020916');
  g.fillStyle=glow;g.fillRect(0,0,512,288);
  g.lineWidth=18;g.shadowBlur=20;g.strokeStyle=g.shadowColor=color;
  for(const y of [97,148]){
    g.beginPath();g.moveTo(198,y+38);g.lineTo(256,y);g.lineTo(314,y+38);g.stroke();
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
}

export async function buildTour(canvas,params,ui){
  const q=detectQuality(params),test=params.has('test');
  if(!q.ok||params.has('nogl')||q.software&&!test&&!params.has('force'))throw Error('Hardware WebGL2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:test});
  const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType;
  const camera=new T.PerspectiveCamera(40,1,.042,350);
  camera.layers.enable(1);
  const scene=new T.Scene();
  scene.fog=new T.FogExp2(fogUniforms.uFogColor.value.getHex(),fogUniforms.uFogDensity.value);
  scene.background=fogUniforms.uFogColor.value.clone();
  const accent={hex:0x493cff,css:'#493cff'};
  setAccent(accent.css);
  scene.environment=buildEnvironment(renderer);
  const arena=buildArena({quality:q,renderer,accent,booths:false,
    tickerItems:['HIGHER RANK','ZERO BUILD','DUOS','ONE TROPHY','INVITE ONLY']});
  const lite=q.mobile||q.cheap||q.tier===1,detail=lite?0:1;
  const marks=[chevrons(false),chevrons(true)];
  const stage=buildDuoStage({accent:accent.hex,accentCss:accent.css,materials:arena.M,detail,badge:t=>marks[+!!t.confirmed]});
  const cup=buildCup({accent:accent.hex,renderer,detail});
  const key=new T.DirectionalLight(0xceebff,3.9),rim=new T.DirectionalLight(0x8bb5ff,3.1);
  const soft=new T.HemisphereLight(0xc1ddff,0x3748cd,1.38);
  const cameraLight=new T.PointLight(0xc8e7ff,6,6,1.65);
  key.position.set(6,10,9);rim.position.set(-6,7,-10);
  scene.add(arena.root,stage.root,cup.root,key,rim,soft,cameraLight);
  arena.M.chair.color.setHex(0x273344);
  arena.M.chair.normalScale.set(.7,.7);
  // Reflect the seated players' platform directly. Reuse the existing reflection
  // target and the polished-epoxy shader, rather than allocating a second mirror.
  const mirror=arena.root.getObjectByProperty('material',arena.M.stageTop);
  const reflection=createReflection(renderer,{type});
  const deck=arena.floor.material;
  mirror.material=deck;
  // The apron shares the same planar coordinates. Hide both surfaces in the mirror pass.
  arena.floor.material=deck;
  const u=deck.uniforms;
  u.uTexMatrix.value=reflection.textureMatrix;
  u.tRefl.value=reflection.sharp;u.tReflBlur.value=reflection.blurred;
  u.uCheap.value=+lite;
  const hidden=[arena.floor,arena.anim.pedestalBeam,...arena.anim.beams.map(b=>b.beam),...arena.anim.hazes.map(h=>h.mesh)];
  if(lite){
    arena.anim.beams.forEach(b=>b.beam.material.uniforms.uCheap.value=1);
    hidden.push(arena.anim.crowd);
  }
  const composer=new EffectComposer(renderer,{frameBufferType:type,multisampling:lite||test?0:Math.min(2,q.msaa)});
  composer.addPass(new RenderPass(scene,camera));
  composer.addPass(new EffectPass(camera,
    new BloomEffect({mipmapBlur:true,luminanceThreshold:1.07,luminanceSmoothing:.35,intensity:.65,radius:.56,levels:5,resolutionScale:lite?.42:.72}),
    new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC})));
  const gov=new Governor(resize,q.targetMs);
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const dpr=(test?clamp(Number(params.get('dpr'))||.65,.25,1.6):q.dpr)*gov.current.res;
    camera.aspect=w/h;
    renderer.setPixelRatio(dpr);composer.setSize(w,h,false);
    reflection.setSize(w*dpr,h*dpr,(lite?.3:.48)*gov.current.refl);
  }
  resize();
  let active=false,view=0,selected=4,focus=-1,paused=false,stopped=false;
  let drag=null,az=0,tilt=0,zoom=1,travel,pose,time=6,raf,last=0,count=0;
  const down=new T.Vector3(0,-1,0),target=new T.Vector3(),ice=new T.Color(0x96ddff);
  const vector=new T.Vector3(),hitList=[],ray=new T.Raycaster();
  for(const p of stage.pods){
    const proxy=new T.Mesh(new T.BoxGeometry(2.22,1.6,2.22));
    proxy.position.set(0,.78,.6).applyMatrix4(p.group.matrixWorld);
    proxy.rotation.y=p.angle;proxy.updateMatrixWorld();proxy.userData.slot=p.i;
    hitList.push(proxy);
    p.power=1;p.slot.uniforms.uDraw.value=1;
  }
  const prize=new T.Mesh(new T.CylinderGeometry(1.02,.84,4.34,12));
  prize.position.y=3.08;prize.updateMatrixWorld();prize.userData.slot=-2;hitList.push(prize);
  function hit(e){
    ray.setFromCamera({x:e.clientX/innerWidth*2-1,y:1-e.clientY/innerHeight*2},camera);
    return ray.intersectObjects(hitList,false)[0]?.object.userData.slot??-1;
  }
  // Cylindrical travel keeps the camera outside the furniture. A raised
  // approach carries it over each headrest before settling between the monitors.
  function shot(){
    const a=TEAM_ANGLE[selected]*Math.PI/180,aspect=camera.aspect,tall=aspect<1;
    const fov=(degrees,width)=>2*Math.atan(Math.tan(degrees*Math.PI/360)*Math.max(1,width/aspect))*180/Math.PI;
    if(view===0)return [az,(tall?22:16.9)*zoom,(tall?15:8.4)+tilt,0,1.40,0,fov(tall?35:40,tall?1.10:1.42)];
    if(view===1)return [a+(tall?.04:-.139),tall?10.7:8.87,tall?3.1:2.39,tall?0:-.44,2.28,tall?2.7:3.74,fov(tall?54:52,tall?.74:1.31)];
    if(view===2)return [a-.008,6.17,2.24,-.02,2.66,0,fov(68,.75)];
    return [az,5.02,2.72,0,3.25,0,fov(64,.74)];
  }
  function drive(next,first=false){
    const start=pose?.slice()??next.slice();
    const end=next.slice();
    end[0]=start[0]+Math.atan2(Math.sin(next[0]-start[0]),Math.cos(next[0]-start[0]));
    const sweep=Math.abs(start[0]-end[0]);
    const descent=start[1]>11||end[1]>11;
    const crosses=Math.min(start[1],end[1])<7&&Math.max(start[1],end[1])>=6;
    const lift=crosses?1.76:descent?1.32:.46;
    travel={start,end,at:time,duration:paused||first?0:descent?1.49:.83+Math.min(.6,sweep*.38),lift};
  }
  function place(){
    const {start,end,at,duration,lift}=travel;
    const progress=duration?clamp((time-at)/duration,0,1):1;
    const k=progress*progress*(3-2*progress);
    pose=start.map((n,i)=>n+(end[i]-n)*k);
    let [theta,r,y,side,ty,z,fov]=pose;
    y+=lift*Math.sin(Math.PI*k);
    const a=TEAM_ANGLE[selected]*Math.PI/180;
    const s=Math.sin(a),c=Math.cos(a);
    camera.position.set(Math.sin(theta)*r,y,Math.cos(theta)*r);
    camera.lookAt(side*c+z*s,ty,z*c-side*s);
    camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();
    cameraLight.position.copy(camera.position);cameraLight.position.y+=1.2;
    cameraLight.intensity=view===1?8:3;
  }
  function draw(now){
    if(stopped||!active||document.hidden)return;
    const delta=last?Math.min(100,now-last):16.67,dt=delta/1000;
    last=now;time+=paused?0:dt;
    place();
    const motion=Number(!paused),sel=view===0?focus:view===3?-1:selected;
    const mix=paused?1:1-Math.exp(-dt*7);
    arena.update({time,power:powerAt(time+15,!motion),motion,camera,viewHeight:innerHeight*renderer.getPixelRatio(),pixelRatio:renderer.getPixelRatio()});
    arena.anim.halo.position.y=13;
    arena.anim.crowd.material.uniforms.uScale.value*=1.48;
    arena.anim.pedestalBeam.material.uniforms.uIntensity.value*=.035;
    u.uReflPower.value=1.34;
    for(const pool of u.uPoolCols.value)pool.multiplyScalar(.45);
    for(const p of stage.pods)p.hot+=(Number(p.i===sel)-p.hot)*mix;
    stage.update({time,motion,selection:sel,strike:0});
    for(const p of stage.pods){
      const col=p.team.confirmed?0xe2af65:0x438aff;
      p.slot.uniforms.uColor.value.setHex(col).multiplyScalar(.04+.37*p.hot);
      p.stripMat.uniforms.uColor.value.setHex(col);
      p.pipingMat.emissiveIntensity*=.36;
      p.pool.uniforms.uIntensity.value*=.35;
    }
    const follow=arena.anim.spots[0];
    if(follow&&sel>=0){
      const {beam:b,light}=follow;
      target.lerp(stage.pods[sel].anchor,mix);b.target.copy(target);
      b.dir.subVectors(b.target,b.pos);b.len=b.dir.length();b.dir.normalize();
      b.beam.quaternion.setFromUnitVectors(down,b.dir);b.head.quaternion.copy(b.beam.quaternion);
      b.beam.scale.setScalar(b.len);b.beam.material.uniforms.uColor.value.copy(ice);
      light.target.position.copy(b.target);light.color.copy(ice);light.intensity*=.65;
    }
    cup.update({time,dt,rise:1,ignite:1,surge:0,motion});
    cup.faceName(camera,dt,motion);
    scene.updateMatrixWorld();
    if(count++%(lite?2:1)===0||paused||drag||time-travel.at<travel.duration+.04)
      reflection.update(scene,camera,mirror,hidden);
    composer.render(dt);
    if(!paused&&!test)gov.sample(delta,now);
  }
  function loop(now){
    if(!active||document.hidden||stopped)return;
    try{draw(now)}catch(e){console.error(e);lost();return}
    if(!test&&!paused)raf=requestAnimationFrame(loop);
  }
  function resume(){
    cancelAnimationFrame(raf);last=0;
    if(active&&!stopped&&!document.hidden)raf=requestAnimationFrame(loop)
  }
  function moveNow(){
    drive(shot(),true);
    if(paused||test)resume();
  }
  function select(i){
    if(focus===i)return;
    focus=i;ui.hover(i);
    if(paused||test)resume();
  }
  const listeners=new AbortController(),options={signal:listeners.signal};
  function lost(){
    stopped=true;listeners.abort();cancelAnimationFrame(raf);ui.failed();
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost()},options);
  window.addEventListener('resize',()=>{resize();moveNow()},options);
  document.addEventListener('visibilitychange',resume,options);
  canvas.addEventListener('pointerdown',e=>{
    if(!active||!e.isPrimary||e.button!==0||!pose)return;
    canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,az,tilt,held:false};
  },options);
  canvas.addEventListener('pointermove',e=>{
    if(!active)return;
    if(drag){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.hypot(dx,dy)>8)drag.held=true;
      if(drag.held&&(view===0||view===3)){
        if(view===0)select(-1);
        az=drag.az-dx/innerWidth*tau;tilt=clamp(drag.tilt+dy/innerHeight*8,-2.5,3);
        moveNow()
      }
    }else if(e.pointerType!=='touch'){
      const i=hit(e);canvas.style.cursor=i!==-1||view===1?'pointer':view===0?'grab':'default';
      if(view===0)select(i);
    }
  },options);
  canvas.addEventListener('pointerup',e=>{
    if(!drag||!e.isPrimary)return;
    const tap=!drag.held;drag=null;
    if(tap)ui.pick(hit(e));
  },options);
  canvas.addEventListener('pointercancel',()=>{drag=null},options);
  canvas.addEventListener('wheel',e=>{
    if(view||e.ctrlKey)return;
    zoom=clamp(zoom+e.deltaY*.00045,.82,1.18);moveNow()
  },{...options,passive:true});
  drive(shot(),true);place();
  await renderer.compileAsync(scene,camera);
  if(test)window.__tour={
    sample(ms){draw(last+ms)},
    frame(){return {camera:camera.position.toArray(),view,selected,focus,count,
      points:stage.pods.map(p=>{vector.copy(p.anchor).project(camera);return [(vector.x+1)*innerWidth/2,(1-vector.y)*innerHeight/2]})}}
  };
  return {
    preview:select,
    set(enabled,n,i,reduced){
      const entering=!active;
      active=enabled;paused=reduced;view=n;selected=i;focus=-1;drag=null;
      if(view===3&&!entering&&pose)az=pose[0];
      if(view===0&&entering){zoom=1;tilt=0;az=0}
      if(active){
        if(entering&&n===0&&!paused)pose=[az-.33,23,11.8,0,1.98,0,shot()[6]];
        drive(shot(),entering&&n!==0);
      }
      resume()
    }
  };
}
