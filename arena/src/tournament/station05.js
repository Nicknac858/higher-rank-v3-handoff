// The close-up rig is attached to just one station. All trim is batched by
// finish, with fewer facets and fewer stitches on mobile and integrated GPUs.
import * as THREE from 'three';
import { beamMaterial } from '../materials.js';
import { merge, rbox } from '../arena.js';
import { leatherGrain, boxUV } from '../gear/esports.js';
import { SEATS, CHAIR_Z } from './layout.js';

export function dressStation(group, detail, yaw=.46) {
  const alloy = [], soft = [], light = [], thread = [], weave = [];
  const seg = detail ? 32 : 16;
  const place = (g, x, y, z) => g.translate(x,y,z);
  const tube = (pts, radius, n = 12) => new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, radius, detail ? 6 : 4, false);
  // Use the existing chair pivot and rake. Positive Z faces the spectator.
  const back = (g, x) => g.rotateX(.17).translate(x,.52,CHAIR_Z+.215);
  for (const x of SEATS) {
    const top = new THREE.Shape();
    top.moveTo(-.11,.67);
    top.bezierCurveTo(-.095,.88,-.155,.905,0,.903);
    top.bezierCurveTo(.155,.905,.095,.88,.11,.67);
    top.lineTo(0,.626);
    top.closePath();
    const plate = new THREE.ExtrudeGeometry(top,{depth:.018,bevelSegments:2,steps:1,bevelSize:.008,bevelThickness:.008,curveSegments:10});
    soft.push(back(plate.translate(0,0,.065),x));
    for(const s of [-1,1]) {
      const path = new THREE.CatmullRomCurve3([
        [.222,.034],[.212,.15],[.18,.30],[.203,.41],[.258,.54],[.218,.602],[.15,.65],[.132,.715],[.12,.835],[.08,.879],[0,.89]
      ].map(([u,v]) => new THREE.Vector3(u*s,v,v<.65?.073:.089)));
      soft.push(back(new THREE.TubeGeometry(path,36,.009,5,false), x));
      // Separate thread segments catch the highlights at the bends.
      const stitches = detail ? 66 : 34;
      for(let k=0;k<stitches;k++) {
        const a=path.getPointAt(k/stitches), b=path.getPointAt((k+.62)/stitches);
        const d=b.clone().sub(a);
        const stitch=new THREE.BoxGeometry(.0025,d.length(),.0023);
        stitch.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));
        thread.push(back(stitch.translate((a.x+b.x)*.5-s*.013,(a.y+b.y)*.5,(a.z+b.z)*.5+.001),x));
      }
      // Chamfered shoulder inlays, handle and brushed pivot washers.
      alloy.push(back(tube([[s*.135,.68,.072],[s*.145,.63,.076],[s*.195,.59,.077],[s*.176,.576,.076],[s*.131,.609,.073],[s*.125,.661,.071],[s*.135,.68,.072]],.005,18),x));
      for(const y of [.16,.51]) {
        alloy.push(back(new THREE.TorusGeometry(.010,.002,4,12).translate(s*.142,y,.074),x));
      }
      light.push(back(tube([[s*.106,.085,.08],[s*.084,.28,.08],[s*.139,.528,.08],[s*.116,.597,.08]],.002),x));
    }
    // Diamond-quilted insert, tucked inside the stitched spine.
    for(let j=0;j<10;j++) {
      const y=.103+j*.032, width=.055+Math.abs(y-.26)*.14;
      const coords=[[-width,y+.019,.094],[0,y,.094],[width,y+.019,.094]];
      weave.push(back(tube(coords,.0018,5),x));
    }
    // Display mount and matte cable sleeve with alternating strands.
    alloy.push(tube([[x+.18,.743,-.285],[x+.18,.96,-.285],[x+.09,1.05,-.25],[x,1.1,-.17]],.014));
    alloy.push(place(rbox(.09,.012,.07,.004,1),x+.18,.748,-.285));
    const cord = new THREE.CatmullRomCurve3([[.303,.759,.142],[.34,.75,.056],[.27,.746,-.072],[.105,.746,-.237]]
      .map(([u,v,w])=>new THREE.Vector3(x+u,v,w)));
    soft.push(new THREE.TubeGeometry(cord,24,.004,5,false));
    if(detail) for(let k=0;k<28;k++) {
      const p=cord.getPointAt(k/28), t=cord.getTangentAt(k/28);
      const braid=new THREE.TorusGeometry(.0041,.00085,3,6);
      braid.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),t));
      thread.push(braid.translate(p.x,p.y,p.z));
    }
  }
  // A real suspended headset. Band in the YZ plane, paired cushions, sliders,
  // aluminium ear shells, illuminated inlay and flexible microphone boom.
  const X=SEATS[0]-.206, Y=1.056, Z=CHAIR_Z+.308;
  const hp = (g,u=0,v=0,w=0) => g.rotateY(yaw).translate(X+u,Y+v,Z+w);
  const local = (g,u,v,w) => hp(g.translate(u,v,w));
  const arc=(r,t) => new THREE.TorusGeometry(r,t,detail?8:5,seg,Math.PI).rotateY(Math.PI/2);
  alloy.push(local(arc(.126,.009),0,.085,0));
  soft.push(local(arc(.114,.012),0,.085,0));
  for (const s of [-1,1]) {
    const disc = (r,h,z) => local(new THREE.CylinderGeometry(r,r*.966,h,seg).rotateX(Math.PI/2),0,0,z*s);
    const ring = (r,t,z) => local(new THREE.TorusGeometry(r,t,detail?8:5,seg),0,0,z*s);
    soft.push(ring(.052,.018,.082),disc(.058,.036,.108),disc(.045,.01,.135));
    alloy.push(disc(.061,.015,.126),ring(.044,.002,.141));
    light.push(ring(.052,.0019,.135));
    for (const dy of [-.004,.007]) for (const sign of [-1,1]) {
      light.push(local(new THREE.BoxGeometry(.02,.005,.002).rotateZ(-sign*.49),sign*.008,dy,s*.142));
    }
    soft.push(local(rbox(.026,.057,.02,.005,1),0,.073,s*.126));
    alloy.push(hp(tube([[-.056,0,s*.107],[-.038,.046,s*.122],[0,.061,s*.126],[.038,.046,s*.122],[.056,0,s*.107]],.005)));
  }
  soft.push(hp(tube([[.039,-.031,.111],[.073,-.086,.128],[.061,-.164,.096],[-.016,-.184,.069]],.004)));
  soft.push(local(rbox(.042,.015,.016,.006,1),-.019,-.184,.069));
  // Hanging cable follows the shoulder, then drops to the rear of the chair.
  soft.push(tube([[X+.098*Math.sin(yaw),Y-.048,Z+.098*Math.cos(yaw)],[X-.045,.89,Z+.119],[X-.109,.59,Z+.09],[X-.12,.334,Z-.046],[X-.117,.23,.75],[X-.126,.63,.23]],.004,22));
  alloy.push(place(rbox(1.99,.029,.025,.004,1),0,.716,.368));
  light.push(place(new THREE.BoxGeometry(1.97,.003,.002),0,.703,.382));
  const grain=leatherGrain();
  const leather=new THREE.MeshStandardMaterial({color:0x364661,roughness:.52,normalMap:grain,normalScale:new THREE.Vector2(.47,.47)});
  const metal=new THREE.MeshStandardMaterial({color:0x94abcc,metalness:.76,roughness:.26,envMapIntensity:1.35});
  const glint=new THREE.MeshBasicMaterial({color:new THREE.Color(.025,1.09,1.72)});
  const seam=new THREE.MeshStandardMaterial({color:0x879fba,roughness:.63});
  const detailRoot=new THREE.Group();
  group.add(detailRoot);
  for(const g of soft) boxUV(g,.05);
  for(const [geos,mat] of [[soft,leather],[alloy,metal],[light,glint],[thread.concat(weave),seam]]) {
    detailRoot.add(new THREE.Mesh(merge(geos),mat));
  }
  // Crossing washes behind the trophy. The same haze shader as the arena.
  const beams = [];
  const cone = new THREE.CylinderGeometry(.007,.102,1,18,1,true).translate(0,-.5,0);
  for (const [x,z,aim] of [[-6,-9,-2],[3.6,-11,-2.4],[-10,-12,-3.4],[1,-9,3.2]]) {
    const mat = beamMaterial(0x76baff);
    mat.uniforms.uCheap.value = detail ? 0 : 1;
    const beam = new THREE.Mesh(cone,mat);
    beam.position.set(x,11,z);
    beam.scale.setScalar(13);
    beam.renderOrder=3;
    beams.push({beam, aim});
    detailRoot.add(beam);
  }
  detailRoot.userData.wash = (time,motion,weight) => {
    for(const {beam,aim} of beams) {
      const t = motion ? time : 0;
      beam.rotation.z = aim*.112 + .079*Math.sin(t*.31+aim) + .026*Math.cos(t*.73+aim*3);
      beam.material.uniforms.uTime.value = t;
      beam.material.uniforms.uIntensity.value = weight * 1.07;
    }
  };
  return detailRoot;
}
