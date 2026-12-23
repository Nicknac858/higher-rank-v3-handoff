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
import { trim,houseLights } from './workshop.js';
import {FXAAEffect} from 'postprocessing';
import {badge,glaze,ink} from './identity.js';

const clamp=T.MathUtils.clamp;
export async function buildTour(canvas,params,ui){
  const q=detectQuality(params),test=params.has('test');
  if(!q.ok||params.has('nogl'))throw Error('Hardware WebGL2 unavailable');
  const software=q.software&&!test;
  const ultra=params.get('q')==='high'||params.get('q')==='film';
  const economy=software&&!ultra;
  if(economy)Object.assign(q,{dpr:Math.min(1,Math.sqrt(630000/(innerWidth*innerHeight))),cheap:true,profile:'light',crowd:3500,dust:90,spots:9,washes:0,realSpots:1,trussSegs:48});
  // Respect device pixels on dense phones, bounded by actual render area.
  if(!economy&&q.mobile&&!q.cheap&&q.tier>1){
    q.dpr=Math.min(devicePixelRatio||1,ultra?3:2.35,Math.sqrt((ultra?3.6e6:2.05e6)/(innerWidth*innerHeight)));
  }
  if(q.cheap&&q.mobile)q.dpr=Math.min(1.25,q.dpr);
  const typeReady=document.fonts.load('900 96px "Archivo HR"').catch(()=>{});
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
  const lite=(q.mobile&&!ultra)||q.cheap||q.tier===1,detail=lite?0:1;
  const crystalDetail=Number(q.tier>1&&!economy);
  await typeReady;
  const stage=buildDuoStage({accent:accent.hex,accentCss:accent.css,materials:arena.M,detail,closeLens:true,badge:t=>badge(t,detail),trimColor:ink});
  for(const p of stage.pods){
    glaze(p.screenMat);glaze(p.plateMat);
    p.trim=new T.Color(ink(p.i));
    p.pipingMat.color.copy(p.trim).multiplyScalar(.47);
    p.pipingMat.emissive.copy(p.trim);
  }
  houseLights(scene,detail);
  const accessories=trim(stage,detail);
  // Hold the light rig fixed in world space while the close-up trim changes desk.
  const sweeps=accessories.children.filter(part=>part.renderOrder===3);
  for(const part of sweeps)scene.attach(part);
  let wash=0;
  const cup=buildCup({accent:accent.hex,renderer,detail:crystalDetail});
  const key=new T.DirectionalLight(0xe3efff,2.77),rim=new T.DirectionalLight(0x899cff,3.35);
  const soft=new T.HemisphereLight(0xc1ddff,0x3748cd,1.05);
  const cameraLight=new T.PointLight(0xc8e7ff,6,6,1.65);
  key.position.set(6,10,9);rim.position.set(-6,7,-10);
  scene.add(arena.root,stage.root,cup.root,key,rim,soft,cameraLight);
  arena.M.chair.color.setHex(0x1a2233);
  arena.M.chair.normalScale.set(.7,.7);
  // Reflect the seated players' platform directly. Reuse the existing reflection
  // target and the polished-epoxy shader, rather than allocating a second mirror.
  const edge=new T.PointLight(0x87cdff,4.85,4.2,1.55);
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
    .replace('0.55 + 0.42 * rough','0.29 + 0.36 * rough')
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
  // Anti-alias the final picture on mobile and integrated graphics, including
  // bloom and pixel-shader edges. Use per-sample geometry on desktop as well.
  const samples=lite||test||software||innerWidth*innerHeight*q.dpr*q.dpr>4.9e6?0:Math.min(2,q.msaa);
  const composer=new EffectComposer(renderer,{frameBufferType:type,multisampling:samples});
  composer.addPass(new RenderPass(scene,camera));
  const focusPass=(!lite&&!params.has('nodof'))||params.has('dof') ?
    new DepthOfFieldEffect(camera,{focusDistance:12,focusRange:22,bokehScale:1.65,resolutionScale:.63}):null;
  if(focusPass)composer.addPass(new EffectPass(camera,focusPass));
  composer.addPass(new EffectPass(camera,
    new BloomEffect({mipmapBlur:true,luminanceThreshold:1.07,luminanceSmoothing:.35,intensity:.51,radius:.61,levels:5,resolutionScale:lite?.42:.72}),
    new ToneMappingEffect({mode:ToneMappingMode.ACES_FILMIC})));
  const edges=new FXAAEffect();
  edges.minEdgeThreshold=.036;
  edges.maxEdgeThreshold=.122;
  composer.addPass(new EffectPass(camera,edges));
  const gov=new Governor(resize,q.mobile&&!ultra?26:q.targetMs);
  // Allow recovery on 60 Hz panels once the device sustains vsync.
  gov.fastMs=Math.max(17.6,gov.fastMs);
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const floor=Math.min(q.dpr,ultra?1.36:q.cheap?.78:q.mobile?1.14:1);
    const dpr=test?clamp(Number(params.get('dpr'))||.65,.25,2.4):Math.max(floor,q.dpr*gov.current.res);
    camera.aspect=w/h;
    renderer.setPixelRatio(dpr);composer.setSize(w,h,false);
    reflection.setSize(w*dpr,h*dpr,(lite?.45:.61)*Math.max(.58,gov.current.refl));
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
      focusPass.cocMaterial.focusRange=clamp(focus*focus*4.95,1.65,39);
    }
    const motion=Number(!paused),sel=view==='floor'?hot:view==='prize'?-1:selected;
    const mix=paused||fastInput?1:1-Math.exp(-dt*7);
    cameraLight.position.copy(camera.position);cameraLight.position.y+=1.2;
    cameraLight.intensity=clamp(focus*1.1,.62,4.4);
    const a=rig.pose[0]+.23;
    edge.position.set(5.97*Math.sin(a),3.05,5.97*Math.cos(a));
    arena.update({time,power:powerAt(time+15,!motion),motion,camera,viewHeight:innerHeight*renderer.getPixelRatio(),pixelRatio:renderer.getPixelRatio()});
    arena.anim.halo.position.y=13;
    arena.anim.crowd.material.uniforms.uScale.value*=q.mobile?1.29:.98;
    arena.anim.pedestalBeam.material.uniforms.uIntensity.value*=.035;
    for(const l of arena.anim.leds)if(l.group==='ticker')l.mesh.material.uniforms.uIntensity.value*=.32;
    arena.anim.dust.material.uniforms.uFocus.value=focus;
    u.uReflPower.value=1.32;
    // Restrain the lettering on the rim so that the desk hardware stays readable.
    for(const l of arena.anim.leds)if(l.group==='stage')l.mesh.material.uniforms.uIntensity.value*=.54;
    for(const pool of u.uPoolCols.value)pool.multiplyScalar(.21);
    for(const p of stage.pods)p.hot+=(Number(p.i===sel)-p.hot)*mix;
    stage.update({time,motion,selection:sel,strike:0});
    wash+=((sel>=0?.67:.18)-wash)*mix;
    accessories.userData.wash(time,motion,wash);
    for(const p of stage.pods){
      p.screenMat.color.setScalar(.95+.13*p.hot);
      p.plateMat.color.setScalar(.96+.12*p.hot);
      p.slot.uniforms.uColor.value.copy(p.trim).multiplyScalar(.027+.19*p.hot);
      p.stripMat.uniforms.uColor.value.copy(p.trim);
      p.pipingMat.emissiveIntensity*=.19;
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
      if(slowFrames>=4){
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
    if(!test&&(fastInput||(!paused&&count<=12))){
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
