// Finish the physical desk, headset and shell in the chair's local coordinates.
// Keep one high-detail rig close to the lens. A shared instanced rig covers all
// other desks, so nothing disappears while the camera crosses the aisle.
import * as T from 'three';
import { merge, shadowMaterial, shadowPatch } from '../arena.js';
import { leatherGrain,boxUV } from '../gear/esports.js';
import { SEATS,CHAIR_Z } from '../tournament/layout.js';

function upholstery(detail) {
  const soft=[],welt=[],seams=[],silver=[],vents=[],blue=[],shade=[];
  const line=(pts,r=.002,n=12)=>new T.TubeGeometry(new T.CatmullRomCurve3(
    pts.map(p=>new T.Vector3(...p))),n,r,detail?7:5,false);
  const stitch=(pts,r,steps)=>{
    const path=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    for(let j=0;j<steps;j++){
      const a=path.getPointAt(j/steps), b=path.getPointAt((j+.58)/steps);
      const d=b.clone().sub(a),p=a.lerp(b,.5);
      seams.push(new T.CylinderGeometry(r,r,d.length(),4,1,true)
        .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(p.x,p.y,p.z));
    }
  };
  // Upholstery is a continuous surface with rolled edges and depressed seams.
  const pad=(fn,w,h)=>{
    const g=new T.PlaneGeometry(1,1,w,h),pos=g.attributes.position;
    for(let i=0;i<pos.count;i++)pos.setXYZ(i,...fn(pos.getX(i)*2,pos.getY(i)+.5));
    g.computeVertexNormals();
    soft.push(g);
  };
  function crown(u,t) {
    const y=.637+.267*t-.037*Math.pow(Math.abs(u),4)*Math.pow(t,4);
    const w=.134-.016*t-.027*t**10;
    const z=.065+.064*Math.sqrt(Math.max(0,(1-u*u)*Math.sin(Math.PI*t)))+.0012*Math.sin(u*44+t*6)*Math.abs(u)**4;
    return [w*u,y,z];
  }
  pad(crown,32,22);
  // Rolled inset on the head pillow. Follow the curved leather so the
  // highlights move with the stuffing without a flat decal or floating ID.
  for(const level of [.22,.28]){
    const row=Array.from({length:19},(_,i)=>{
      const u=(i-9)/11;
      const [x,y,z]=crown(u,level-.07*Math.abs(u));
      return [x,y,z+.0006];
    });
    welt.push(line(row,.0018,20));
    if(detail)stitch(row.map(([x,y,z])=>[x,y+.003,z+.0015]),.00072,26);
  }
  for(const s of [-1,1]){
    const contour=Array.from({length:23},(_,i)=>crown(s*.94,.045+.92*i/22));
    welt.push(line(contour,.003,24));
    stitch(contour.map(([a,b,c])=>[a-s*.006,b,c+.008]),.0011,34);
    function flank(u,t){
      const w=.043+.008*Math.cos(2*Math.PI*t)+.024*Math.exp(-Math.pow(7*(t-.78),2));
      const x=(.168-.034*Math.sin(t*Math.PI)+.051*Math.exp(-Math.pow(6*(t-.76),2)))*s+w*u;
      const puff=Math.sqrt(Math.max(0,(1-u*u)*Math.sin(Math.PI*t)));
      return [x,.018+.614*t-.04*t**12*(s*u+.5),.055+puff*(.044+.002*Math.cos(20*t+u))];
    }
    pad(flank,16,32);
    const edge=Array.from({length:28},(_,i)=>flank(s*.57,.044+.91*i/27));
    stitch(edge.map(([a,b,c])=>[a,b,c+.002]),.0011,detail?75:38);
    welt.push(line(edge,.002,28));

    for(let j=0;j<4;j++) vents.push(line([[s*.116,.49+j*.014,.09],[s*.14,.47+j*.014,.092]],.002,2));
  }
  const rim=welt.splice(0),slots=vents.splice(0);
  // Recessed grille, spring steel yoke hardware and a status pin on the boom.
  const place=g=>g.rotateY(-.24).translate(-.706,1.056,CHAIR_Z+.308);
  for(let i=0;i<3;i++)silver.push(place(new T.TorusGeometry(.049+.0029*i,.00065,5,48).translate(0,0,.142)));
  for(let j=0;j<36;j++){
    const a=Math.PI*2*j/36;
    vents.push(place(new T.BoxGeometry(.0016,.006,.0009).translate(0,.035,.141).rotateZ(a)));
  }
  // Fine inner ring, vent slots and brushed clamps around the earcup.
  silver.push(place(new T.TorusGeometry(.042,.00085,6,56).translate(0,0,.1418)));
  for(let j=0;j<48;j++){
    const a=Math.PI*2*j/48;
    if(j%12>8)continue;
    const slot=new T.BoxGeometry(.0014,.004,.0009).translate(0,.038,.142).rotateZ(a);
    (j%12===0?silver:vents).push(place(slot));
  }
  for(const s of [-1,1]){
    silver.push(place(new T.CylinderGeometry(.007,.007,.006,10).rotateX(Math.PI/2).translate(.052*s,.015,.12)));
    welt.push(place(line([[.006*s,.091,.119],[.006*s,.163,.078],[.006*s,.194,0],[.006*s,.163,-.078],[.006*s,.091,-.119]],.003,20)));
  }
  blue.push(place(new T.SphereGeometry(.003,8,6).translate(-.028,-.184,.077)));
  for (const x of SEATS) {
    shade.push(shadowPatch(.54,.23,x-.04,.746,.208),shadowPatch(.33,.26,x,.746,-.097),shadowPatch(.2,.18,x+.28,.746,.21));
  }
  // The shell and its trim share the rake and hinge of the original chair.
  const shell=gs=>SEATS.flatMap(x=>gs.map(g=>g.clone().rotateX(.17).translate(x,.52,CHAIR_Z+.215)));
  const leather=new T.MeshPhysicalMaterial({color:0x171d2a,roughness:.56,clearcoat:.19,clearcoatRoughness:.37,
    normalMap:leatherGrain(),normalScale:new T.Vector2(.41,.41),side:T.DoubleSide});
  const dark=new T.MeshStandardMaterial({color:0x080b12,roughness:.4});
  const metal=new T.MeshStandardMaterial({color:0xb9cceb,metalness:.72,roughness:.28,envMapIntensity:1.6});
  const satin=new T.MeshStandardMaterial({color:0x93b3cc,roughness:.62});
  const leatherParts=shell(soft);
  leatherParts.forEach(g=>boxUV(g,.087));
  return [[leatherParts,leather],[shell(rim).concat(welt),dark],
    [shell(seams),satin],[silver,metal],
    [shell(slots).concat(vents),dark],[blue,new T.MeshBasicMaterial({color:0x5fefff})],[shade,shadowMaterial()]];
}
export function trim(stage,detail) {
  const rig=stage.accessories;
  rig.children[0].material.color.setHex(0x151c29);
  rig.children[0].material.roughness=.45;
  rig.children[3].material.color.setHex(0x758597);
  // Duplicate the four standard materials, not the four theatrical lights.
  const base=rig.children.slice(0,4);
  const parts=upholstery(detail);
  // Use low-cost instancing for the cushions, thread only under the lens.
  const [cushions,material]=parts.shift();
  base.push(new T.Mesh(merge(cushions),material));
  for(const part of base) {
    const all=new T.InstancedMesh(part.geometry,part.material,stage.pods.length);
    for(const p of stage.pods)all.setMatrixAt(p.i,p.group.matrix);
    all.computeBoundingSphere();
    stage.root.add(all);
    part.visible=false;
  }
  for(const [group,mat] of parts)rig.add(new T.Mesh(merge(group),mat));
  return rig;
}

// A brushed plinth under the marble and stadium floodlights mounted to the
// balcony. The whole ring of luminaires shares one instanced draw and no
// additional shadow maps or scene lights.
export function houseLights(scene,detail){
  const metal=new T.MeshStandardMaterial({color:0x6f87a7,roughness:.26,metalness:.86,envMapIntensity:1.38});
  const blue=new T.MeshBasicMaterial({color:new T.Color(.059,.46,1.45),toneMapped:false});
  const turn=path=>new T.LatheGeometry(path.map(p=>new T.Vector2(...p)),detail?160:96);
  const step=turn([[1.353,.906],[1.373,.927],[1.373,.957],[1.35,.966],[1.328,.966]]);
  const lip=turn([[1.285,1.137],[1.296,1.154],[1.296,1.183],[1.26,1.224],[1.103,1.224]]);
  const semis=[];
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    semis.push(new T.CylinderGeometry(1.31,1.316,.018,12,1,true,a+.031,Math.PI/6-.062).translate(0,1.073,0));
  }
  scene.add(new T.Mesh(merge([step,lip]),metal),new T.Mesh(merge(semis),blue));
  const banks=new T.InstancedMesh(new T.PlaneGeometry(8,4.8),new T.ShaderMaterial({
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 st;
      varying float brightness;
      void main(){
        vec3 p = instanceMatrix[3].xyz;
        vec3 toward = normalize(cameraPosition - p);
        float cosine = max(0.,dot(toward,normalize(-p)));
        brightness = .13+.87*pow(cosine,36.);
        st = uv-.5;
        gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying float brightness;
      void main(){
        vec2 p = st*vec2(8.,4.8);
        vec2 cell = vec2(clamp(floor(p.x/.45+.5),-2.,2.),step(0.,p.y)-.5);
        float radius = length(p-cell*vec2(.45,.44));
        float aa = min(.17,fwidth(radius)*.65);
        float emitter = 1.-smoothstep(.12-aa,.165+aa,radius);
        float pool = exp(-dot(p,p)*.87);
        float streak = exp(-abs(p.y)*7.3-abs(p.x)*.92);
        vec3 color = vec3(1.97,2.72,3.45)*emitter+vec3(.14,.38,1.)*(pool*.45+streak*.48);
        gl_FragColor = vec4(color*brightness,1.);
      }`
  }),12);
  const unit=new T.Object3D();
  for(let i=0;i<12;i++){
    const a=(i+.5)*Math.PI/6;
    unit.position.set(41.74*Math.sin(a),10.52,41.74*Math.cos(a));
    unit.lookAt(0,1.1,0);unit.updateMatrix();
    banks.setMatrixAt(i,unit.matrix);
  }
  scene.add(banks);
}
