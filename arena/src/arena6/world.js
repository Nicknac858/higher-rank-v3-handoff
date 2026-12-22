import * as T from 'three';
import {EffectComposer,RenderPass,EffectPass,BloomEffect,ToneMappingEffect,ToneMappingMode,DepthOfFieldEffect} from 'postprocessing';
import {buildArena,buildEnvironment} from '../arena.js';
import {setAccent} from '../textures.js';
import {powerAt} from '../choreography.js';
import {fogUniforms} from '../materials.js';
import {createReflection} from '../reflection.js';
import {detectQuality,Governor} from '../quality.js';
import {buildDuoStage} from '../tournament/stage.js';
import {buildCup} from '../tournament/cup.js';
import { cameraRig } from './camera.js';
import { trim } from './workshop.js';
import { SharpenEffect,GrainEffect } from '../effects.js';

const clamp=T.MathUtils.clamp;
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
  g.shadowBlur=0;
  g.strokeStyle='#9ff6ff18';g.lineWidth=.65;
  for(let j=0;j<512;j+=5){
    g.beginPath();g.moveTo(j*1.5,0);g.lineTo(j*1.5-235,288);g.stroke();
  }
  const glare=g.createLinearGradient(0,0,512,204);
  glare.addColorStop(0,'#90caff30');glare.addColorStop(.48,'#81aaff05');glare.addColorStop(.51,'#cedfff14');glare.addColorStop(1,'#090e2a00');
  g.fillStyle=glare;g.fillRect(0,0,512,288);
  const tex=new T.CanvasTexture(c);tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace;return tex;
}

export async function buildTour(canvas,params,ui){
  const q=detectQuality(params),test=params.has('test');
  if(!q.ok||params.has('nogl'))throw Error('Hardware WebGL2 unavailable');
  const software=q.software&&!test;
  if(software)Object.assign(q,{dpr:Math.min(.8,Math.sqrt(395000/(innerWidth*innerHeight))),cheap:true,profile:'light',crowd:3500,dust:90,spots:9,washes:0,realSpots:1,trussSegs:48});
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:test});
  const type=renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType;
  const camera=new T.PerspectiveCamera(40,1,.042,350);
  camera.layers.enable(1);
  const rig=cameraRig(camera);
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
  const stage=buildDuoStage({accent:accent.hex,accentCss:accent.css,materials:arena.M,detail,closeLens:true,badge:t=>marks[+!!t.confirmed]});
  const accessories=trim(stage,detail);
  // Hold the light rig fixed in world space while the close-up trim changes desk.
  const sweeps=accessories.children.filter(part=>part.renderOrder===3);
  for(const part of sweeps)scene.attach(part);
  let wash=0;
  const cup=buildCup({accent:accent.hex,renderer,detail});
  const key=new T.DirectionalLight(0xc1e1ff,2.62),rim=new T.DirectionalLight(0x739bff,3.1);
  const soft=new T.HemisphereLight(0xc1ddff,0x3748cd,1.05);
  const cameraLight=new T.PointLight(0xc8e7ff,6,6,1.65);
  key.position.set(6,10,9);rim.position.set(-6,7,-10);
  scene.add(arena.root,stage.root,cup.root,key,rim,soft,cameraLight);
  arena.M.chair.color.setHex(0x1a2233);
  arena.M.chair.normalScale.set(.7,.7);
  // Reflect the seated players' platform directly. Reuse the existing reflection
  // target and the polished-epoxy shader, rather than allocating a second mirror.
  const edge=new T.PointLight(0x6bbaff,4.1,3.8,1.55);
  scene.add(edge);
  arena.M.chair.clearcoat=.29;
  arena.M.plastic.roughness=.32;
  arena.M.chairMetal.color.setHex(0x627088);
  arena.M.metalDark.color.setHex(0x252f44);
  const mirror=arena.root.getObjectByProperty('material',arena.M.stageTop);
  const reflection=createReflection(renderer,{type});
  const deck=arena.floor.material;
  mirror.material=deck;
  // The apron shares the same planar coordinates. Hide both surfaces in the mirror pass.
  arena.floor.material=deck;
  deck.fragmentShader=deck.fragmentShader
    .replace('0.55 + 0.42 * rough','0.18 + 0.38 * rough')
    .replace('ruv.xy += distort','ruv.xy += .29 * distort')
    .replace('smoothstep(22.0, 13.0, r)','(1.0-smoothstep(13.0, 22.0, r))');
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
  const focusPass=(!lite&&!params.has('nodof'))||params.has('dof') ?
    new DepthOfFieldEffect(camera,{focusDistance:12,focusRange:22,bokehScale:2.7,resolutionScale:.46}):null;
  if(focusPass)composer.addPass(new EffectPass(camera,focusPass));
  composer.addPass(new EffectPass(camera,
    new BloomEffect({mipmapBlur:true,luminanceThreshold:1.07,luminanceSmoothing:.35,intensity:.62,radius:.66,levels:5,resolutionScale:lite?.42:.72}),
    new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC})));
  if(!software)composer.addPass(new EffectPass(camera,new SharpenEffect({amount:.36}),new GrainEffect({amount:.016,haze:.33})));
  const gov=new Governor(resize,q.targetMs);
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const dpr=(test?clamp(Number(params.get('dpr'))||.65,.25,1.6):q.dpr)*gov.current.res;
    camera.aspect=w/h;
    renderer.setPixelRatio(dpr);composer.setSize(w,h,false);
    reflection.setSize(w*dpr,h*dpr,(lite?.36:.55)*gov.current.refl);
  }
  resize();
  let view='floor',selected=4,hot=-1,paused=false,stopped=false;
  // On software WebGL one full frame can take seconds. Reuse the existing
  // renderer, but never queue more work than the browser can present.
  const gl=renderer.getContext();
  let fastInput=software,pending=false,fence=null,frameAt=0,slowFrames=0;
  let pointerMoved=false;
  let time=6,raf=0,last=0,count=0,ready=false;
  const down=new T.Vector3(0,-1,0),target=new T.Vector3(),ice=new T.Color(0x96ddff);
  const vector=new T.Vector3(),hitList=[],ray=new T.Raycaster();
  const headset=new T.Mesh(new T.BoxGeometry(.32,.49,.36));
  const prize=new T.Mesh(new T.CylinderGeometry(1,.77,4.08,16));
  prize.position.y=3.24;prize.updateMatrixWorld();prize.userData.slot=-2;
  for(const p of stage.pods){
    const proxy=new T.Mesh(new T.BoxGeometry(2.03,1.49,1.96));
    proxy.position.set(0,.75,.59).applyMatrix4(p.group.matrixWorld);
    proxy.rotation.y=p.angle;proxy.updateMatrixWorld();proxy.userData.slot=p.i;
    hitList.push(proxy);
    p.power=1;p.slot.uniforms.uDraw.value=1;
  }
  hitList.push(prize);
  function hit(x,y){
    ray.setFromCamera({x:x/canvas.clientWidth*2-1,y:1-y/canvas.clientHeight*2},camera);
    if(view==='duo'&&ray.intersectObject(headset,false).length)return -3;
    if(view!=='floor')return ray.intersectObject(prize,false).length?-2:selected;
    return ray.intersectObjects(hitList,false)[0]?.object.userData.slot??-1;
  }
  function draw(now){
    if(stopped||document.hidden)return;
    const delta=last?Math.max(0,Math.min(software?230:100,now-last)):16.67,dt=delta/1000;
    last=now;time+=paused?0:dt;
    const {moving,focus}=rig.apply(dt);
    if(focusPass){
      focusPass.cocMaterial.focusDistance=focus;
      focusPass.cocMaterial.focusRange=clamp(focus*focus*4.1,1.43,39);
    }
    const motion=Number(!paused),sel=view==='floor'?hot:view==='prize'?-1:selected;
    const mix=paused||fastInput?1:1-Math.exp(-dt*7);
    cameraLight.position.copy(camera.position);cameraLight.position.y+=1.2;
    cameraLight.intensity=clamp(focus*1.1,.62,4.4);
    const a=rig.pose[0]+.23;
    edge.position.set(5.97*Math.sin(a),3.05,5.97*Math.cos(a));
    arena.update({time,power:powerAt(time+15,!motion),motion,camera,viewHeight:innerHeight*renderer.getPixelRatio(),pixelRatio:renderer.getPixelRatio()});
    arena.anim.halo.position.y=13;
    arena.anim.crowd.material.uniforms.uScale.value*=1.07;
    arena.anim.pedestalBeam.material.uniforms.uIntensity.value*=.035;
    for(const l of arena.anim.leds)if(l.group==='ticker')l.mesh.material.uniforms.uIntensity.value*=.32;
    arena.anim.dust.material.uniforms.uFocus.value=focus;
    u.uReflPower.value=1.49;
    // Restrain the lettering on the rim so that the desk hardware stays readable.
    for(const l of arena.anim.leds)if(l.group==='stage')l.mesh.material.uniforms.uIntensity.value*=.54;
    for(const pool of u.uPoolCols.value)pool.multiplyScalar(.21);
    for(const p of stage.pods)p.hot+=(Number(p.i===sel)-p.hot)*mix;
    stage.update({time,motion,selection:sel,strike:0});
    wash+=((sel>=0?.67:.18)-wash)*mix;
    accessories.userData.wash(time,motion,wash);
    for(const p of stage.pods){
      const col=p.team.confirmed?0xe2af65:0x438aff;
      p.screenMat.color.setScalar(.95+.57*p.hot);
      p.pipingMat.color.setHex(p.team.confirmed?0xb38b54:0x3a6eaa);
      p.pipingMat.emissive.setHex(p.team.confirmed?0xffbf5c:0x1f79e1);
      p.slot.uniforms.uColor.value.setHex(col).multiplyScalar(.025+.245*p.hot);
      p.stripMat.uniforms.uColor.value.setHex(col);
      p.pipingMat.emissiveIntensity*=.185;
      p.pool.uniforms.uIntensity.value*=.35;
    }
    const follow=arena.anim.spots[0];
    if(follow&&sel>=0){
      const {beam:b,light}=follow;
      target.lerp(stage.pods[sel].anchor,mix);b.target.copy(target);
      b.dir.subVectors(b.target,b.pos);b.len=b.dir.length();b.dir.normalize();
      b.beam.quaternion.setFromUnitVectors(down,b.dir);b.head.quaternion.copy(b.beam.quaternion);
      b.beam.scale.setScalar(b.len);b.beam.material.uniforms.uColor.value.copy(ice);
      light.target.position.copy(b.target);light.color.copy(ice);light.intensity*=.34;
    }
    cup.update({time,dt,rise:1,ignite:1,surge:0,motion});
    cup.faceName(camera,dt,motion);
    scene.updateMatrixWorld();
    if(count++%(lite?3:1)===0||paused||fastInput||moving||!ready||test||pointerMoved)
      reflection.update(scene,camera,mirror,hidden);
    pointerMoved=false;
    composer.render(dt);
    if(!ready){ready=true;ui.ready()}
    if(!paused&&!test&&!software)gov.sample(delta,now);
  }
  function lost(e){
    if(stopped)return;
    stopped=true;cancelAnimationFrame(raf);listeners.abort();
    if(fence)gl.deleteSync(fence);
    ui.failed(e);
  }
  function loop(now){
    raf=0;
    if(stopped||document.hidden)return;
    if(fence){
      if(gl.clientWaitSync(fence,0,0)===gl.TIMEOUT_EXPIRED){
        raf=requestAnimationFrame(loop);
        return;
      }
      gl.deleteSync(fence);
      fence=null;
      if(!fastInput&&now-frameAt>270)slowFrames++;else slowFrames=0;
      if(slowFrames>=2){
        // Some browsers withhold the renderer name. If rendering consistently
        // falls below four frames a second, keep every angle usable on demand.
        fastInput=true;
        rig.go(view,selected,true);
        pending=true;
      }
    }
    if(!pending&&(fastInput||paused||test))return;
    pending=false;
    try{draw(now)}catch(e){lost(e);return}
    if(!test&&(fastInput||(!paused&&count<=8))){
      fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
      frameAt=now;gl.flush();
    }
    if(!test&&!paused&&!fastInput)raf=requestAnimationFrame(loop);
  }
  function resume(){
    pending=true;
    if(!raf&&!stopped&&!document.hidden)raf=requestAnimationFrame(loop)
  }
  const listeners=new AbortController(),options={signal:listeners.signal};
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost(new Error('context lost'))},options);
  window.addEventListener('resize',()=>{resize();rig.resize();resume()},options);
  document.addEventListener('visibilitychange',()=>{last=0;resume()},options);
  function set(n,i,reduced,initial=false){
    view=n;selected=i;paused=reduced;hot=-1;
    headset.position.set(-.706,1.056,1.358).applyMatrix4(stage.pods[i].group.matrixWorld);
    headset.rotation.y=stage.pods[i].angle;headset.updateMatrixWorld();
    rig.go(n,i,reduced||fastInput,initial);
    resume();
  }
  function xy(p){
    vector.copy(p).project(camera);
    return [(vector.x+1)*innerWidth/2,(1-vector.y)*innerHeight/2];
  }
  if(test)window.__tour={
    hit, sample(ms){draw(last+ms)},
    advance(ms){for(let n=ms;n>0;n-=16.67)rig.apply(Math.min(n,16.67)/1000);draw(last+1)},
    frame(){return {camera:camera.position.toArray(),pose:rig.pose,view,selected,hot,count,gear:xy(headset.position),
      points:stage.pods.map(p=>xy(p.anchor)),
      seats:stage.pods.map(p=>[-.5,.4].map(x=>xy(new T.Vector3(x,1.03,1.32).applyMatrix4(p.group.matrixWorld))))}}
  };
  rig.go('floor',4,true,true);rig.apply(0);
  arena.update({time,power:powerAt(21,false),motion:1,camera,viewHeight:innerHeight,pixelRatio:1});
  stage.pods[4].hot=.1;
  stage.update({time,motion:1,selection:4,strike:0});
  accessories.visible=true;
  await renderer.compileAsync(scene,camera);
  return {set,hit,
    nearest(){return stage.pods.reduce((a,b)=>camera.position.distanceToSquared(a.anchor)<=camera.position.distanceToSquared(b.anchor)?a:b).i},
    center(){rig.center();resume()},
    hover(i){if(hot!==i){hot=i;if(!fastInput)resume()}},
    orbit(dx,dy,immediate){pointerMoved=true;rig.orbit(dx,dy,immediate);resume()},
    scale(f){pointerMoved=true;rig.scale(f);resume()},
    look(x,y){if(!paused&&!fastInput){rig.look(x,y);resume()}}
  };
}
