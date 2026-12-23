// Check the real camera between frames without starting a renderer.
import { PerspectiveCamera,Vector3 } from 'three';
import { strict as assert } from 'node:assert';
import {cameraRig} from '../src/arena6/camera.js';
import { STATIONS } from '../src/tournament/layout.js';
const paths=['floor','duo','gear','seat','prize','floor'];
let count=0;
for(const ratio of [.45,.56,.77,1,1.6,2.1]){
 const cam=new PerspectiveCamera(40,ratio,.042,350),rig=cameraRig(cam);
 const frames=k=>{for(let i=0;i<k;i++){rig.apply(1/60);count++;
  assert(cam.position.toArray().every(Number.isFinite));
  assert(cam.position.y>1.65);
  assert(cam.fov>30&&cam.fov<116);
 }};
 const move=(view,j)=>{
  const pos=cam.position.clone(),q=cam.quaternion.clone();
  rig.go(view,j,false);rig.apply(0);
  assert(pos.distanceTo(cam.position)<.0001);
  assert(q.angleTo(cam.quaternion)<.0001);
 };
 rig.go('floor',4,false,true);frames(28);
 const height=cam.position.y;
 rig.orbit(.2);frames(1);
 assert(Math.abs(height-cam.position.y)<.1,'rotating during entry must preserve the dive');
 frames(100);
 for(const j of [4,9,8,7,6,5,0,1,2,3]){
  for(const v of paths){
   move(v,j);frames(155);
   if(v==='gear'){
    const p=new Vector3(-.706,1.056,1.358).applyMatrix4(STATIONS[j].matrix).project(cam);
    assert(Math.abs(p.x)<.85&&Math.abs(p.y)<.81,'headset in view');
   }
  }
 }
 for(let i=0;i<52;i++){move(paths[i%paths.length],i%10);frames(3+(i%22))}
 rig.go('gear',3,true);frames(1);assert(!rig.moving);
 rig.go('prize',3,true);frames(1);
 const before=rig.pose.slice();
 rig.scale(.75);rig.orbit(.2,1.1,true);frames(1);
 assert(rig.pose[1]<before[1]&&rig.pose[2]>before[2],'pinch closer and tilt on the trophy');
 rig.go('floor',3,true);frames(1);assert(rig.pose[1]>16,'reset distance when leaving trophy');
 rig.go('duo',4,false);frames(132);
 rig.go('duo',9,false);frames(22);
 const last=rig.pose[0];frames(1);
 const atTurn=rig.pose[0];move('duo',8);frames(1);
 assert(rig.pose[0]-atTurn>(atTurn-last)*.65,'redirect carries angular speed');
}
console.log('PASS',count,'camera samples including redirected flights and reduced motion');
