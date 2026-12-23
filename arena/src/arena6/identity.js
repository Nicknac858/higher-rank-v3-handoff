// Physical nameplates and matching monitor graphics. One mip chain per duo,
// shared between both monitors and the recessed display facing the audience.
import * as T from 'three';

const inks=['#ffd77e','#ffb765','#ffe9af','#fcbd76','#58d7ff','#7a9aff','#48eadb','#83c3ff','#a09aff','#41baff'];
export const ink=i=>inks[i];

export function badge(team,fine){
  const c=document.createElement('canvas'),ctx=c.getContext('2d',{alpha:false});
  c.width=fine?1024:512;c.height=c.width*9/16;
  ctx.scale(c.width/1024,c.width/1024);
  const color=inks[team.id-1],gold=team.confirmed;
  function ramp(x0,y0,x1,y1,stops){
    const g=ctx.createLinearGradient(x0,y0,x1,y1);
    for(const [i,v] of stops.entries())g.addColorStop(i/(stops.length-1),v);
    return g;
  }
  const panel=(path,paint)=>{
    ctx.fillStyle=paint;ctx.fill(new Path2D(path));
  };
  const alloy=ramp(0,120,0,425,['#536681','#f8ffff','#b1c3e1','#55789a','#142342','#aadaff']);
  const focus=ctx.createRadialGradient(623,300,40,623,300,570);
  focus.addColorStop(0,gold?'#663910':'#073884');
  focus.addColorStop(.73,'#061126');focus.addColorStop(1,'#020616');
  ctx.fillStyle=focus;ctx.fillRect(0,0,1024,576);
  ctx.save();
  ctx.transform(1,0,-.15,1,44,0);
  for(let j=-14;j<148;j++){
    ctx.fillStyle=j%10?'#bfeaff08':'#def8ff19';
    ctx.fillRect(j*8,0,2,576);
  }
  for(const end of [false,true]){
    ctx.save();
    if(end){ctx.translate(1024,576);ctx.rotate(Math.PI)}
    panel('M-64 0H228L123 93V410L-64 534Z',ramp(0,0,155,280,[color+'90','#080f20','#010613']));
    panel('M-60 480L74 390V83L160 0H174L85 86V398L-60 502Z',alloy);
    panel('M99 102L114 91V408L99 419Z',color);
    panel('M122 219L142 204V382L122 397Z',color+'4b');
    panel('M233 40H737L702 49H221Z',ramp(225,0,725,0,[color,color+'00']));
    ctx.restore();
  }
  // Inset rank mark and broad type, legible from the other side of the floor.
  for(let i=0;i<2;i++){
    ctx.save();ctx.translate(185,222+71*i);
    panel('M0 42L65 0L130 42V86L65 44L0 86Z',ramp(0,0,0,86,['#fff',color,color+'92']));
    ctx.restore();
  }
  const label=(str,x,w,h,fill)=>{
    ctx.save();
    ctx.font='900 256px "Archivo HR",Arial,sans-serif';
    const metric=ctx.measureText(str);
    ctx.translate(x,288+h/2);ctx.scale(w/metric.width,h/(metric.actualBoundingBoxAscent||184));
    ctx.lineJoin='round';ctx.lineWidth=7;ctx.strokeStyle='#000718';ctx.strokeText(str,0,8);
    ctx.fillStyle='#264f82';ctx.fillText(str,0,5);
    ctx.fillStyle=fill;ctx.fillText(str,0,0);
    ctx.restore();
  };
  label('TEAM',345,253,111,ramp(0,-199,0,0,['#fff','#e6edff','#b9e0ff','#fff']));
  label(String(team.id).padStart(2,'0'),622,207,177,ramp(0,-199,0,0,['#fff',color,color,'#f6ffff']));
  ctx.restore();
  panel('M0 0H1024V94L0 314Z',ramp(0,0,0,313,['#adcafd05','#e4faff19']));
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}

// Angle-dependent reflection of the light bars in the glass. Keep the lighting
// in view space so the highlight slides as the lens crosses the desk.
export function glaze(material){
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vLens;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nvLens = -mvPosition.xyz;');
    shader.fragmentShader='varying vec3 vLens;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 lens = normalize(vLens);
      float strip = lens.x + .19*lens.y + .27;
      float flank = 1.-smoothstep(.0,.045,min(min(vMapUv.x,1.-vMapUv.x),min(vMapUv.y,1.-vMapUv.y)));
      outgoingLight *= 1.-.32*flank;
      outgoingLight += vec3(.4,.68,1.)*(.045*exp(-62.*strip*strip)+.12*flank*flank+.14*pow(max(0.,1.-lens.z),2.));
      #include <opaque_fragment>`);
  };
  material.customProgramCacheKey=()=>'arena-panel-glass';
}
