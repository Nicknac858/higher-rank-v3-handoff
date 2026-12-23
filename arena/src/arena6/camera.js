// All five destinations share one polar rig. Interpolate the heading relative to
// the lens so the look target doesn't jump when selection changes mid-flight.
import {TEAM_ANGLE} from '../tournament/teams.js';
const pi=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
// Blend cubic and quintic ease for quicker pickup with a soft landing.
const smooth=k=>k*k*(.99+k*(6.04+k*(4.02*k-10.05)));
export function cameraRig(camera){
  const angle=i=>TEAM_ANGLE[i]*pi/180;
  let view='floor',selected=4,pose,trip,elapsed=0,az=0,tilt=0,zoom=1;
  let x=0,y=0,tx=0,ty=0,orbitTarget=0,freeze=false;
  const velocity=Array(7).fill(0);
  const limits=[2.6,10,5,.64,.55,32,10];
  function shot(){
    const a=angle(selected),aspect=camera.aspect,phone=aspect<.88;
    const fov=(v,limit)=>2*Math.atan(Math.tan(v*pi/360)*Math.max(1,limit/aspect))*180/pi;
    // Azimuth, radius, height, heading relative to radial, elevation, vertical FOV, focus distance.
    if(view==='floor'){
      const h=(phone?12.85:7.42)+tilt,r=(phone?20.3:17.35)*zoom;
      return [az,r,h,0,Math.atan2((phone?1.3:1.18)-h,r),fov(phone?38:39,phone?1.06:1.5),r];
    }
    if(view==='duo')return phone?[a-.052,9.12,2.36,.11,.035,fov(65,.61),2.7]:
      [a-.162,8.11,2.345,.273,.003,fov(53,1.52),1.88];
    if(view==='gear')return phone?[a-.148,7.27,2.066,.427,-.094,fov(57,.56),.8]:
      [a-.155,7.155,2.11,.459,-.168,fov(50,1.38),.715];
    if(view==='seat')return [a-.008,6.38,2.28,0,-.041,fov(phone?76:75,phone?.71:1.32),1.38];
    const r=4.89*zoom,h=2.68+tilt;
    return [az,r,h,0,Math.atan2(3.29-h,r),fov(65,.71),r];
  }
  function go(n,i,reduced,first=false){
    const old=view,stationary=old===n&&selected===i&&!first&&trip&&elapsed>=trip.duration;
    if(n==='prize'&&old!==n){az=orbitTarget=pose?.[0]??angle(i);tilt=0;zoom=1}
    if(n==='floor'&&old!==n){
      az=orbitTarget=pose?.[0]??0;
      zoom=1;tilt=0;
    }
    view=n;selected=i;freeze=reduced;
    const end=shot();
    if(first){
      pose=end.slice();
      if(n==='floor'&&!freeze)pose=[az-.62,24.7,11.9,0,-.34,end[5]+5,22];
    }
    const start=(pose??end).slice();
    start[3]+=x;start[4]+=y;
    tx=ty=x=y=0;
    end[0]=start[0]+Math.atan2(Math.sin(end[0]-start[0]),Math.cos(end[0]-start[0]));
    if(n==='floor'||n==='prize')az=orbitTarget=end[0];
    const sweep=Math.abs(end[0]-start[0]);
    const high=Math.max(start[1],end[1])>12,inside=Math.min(start[1],end[1])<6.9;
    const cross=inside&&(Math.max(start[1],end[1])>6||sweep>.28);
    const aisle=inside&&sweep>.28;
    const lift=stationary?0:aisle?1.26:high?.74:cross?(old==='prize'||n==='prize'?.34:.79):sweep>.18?.24:0;
    // Retain the incoming velocity on a redirect. Let it die away near the
    // start of the new arc instead of stopping the lens or overshooting a seat.
    const carry=first||freeze||stationary?null:velocity.slice();
    trip={start,end,lift,carry,duration:freeze||stationary||first&&n!=='floor'?0:high?1.53+Math.max(0,sweep-1)*.42:.74+Math.min(.89,sweep*.56)+(cross?.21:0)};
    elapsed=0;
  }
  function apply(dt){
    elapsed+=dt;
    const {start,end,lift,duration,carry}=trip;
    const previous=pose;
    const p=duration?clamp(elapsed/duration,0,1):1,k=smooth(p);
    if(p<1){
      if(view==='floor'||view==='prize'){
        const pan=(orbitTarget-az)*(1-Math.exp(-dt*11));
        az+=pan;start[0]+=pan;end[0]+=pan;
      }
      const tail=elapsed*Math.exp(-elapsed*7)*(1-p)**3;
      pose=start.map((v,i)=>v+(end[i]-v)*k+(carry?carry[i]*tail:0));
      pose[2]+=lift*4*k*(1-k);
    }else{
      const speed=freeze?1:1-Math.exp(-dt*11);
      az+=(orbitTarget-az)*speed;
      pose=shot();
    }
    if(dt>0&&previous){
      for(let i=0;i<7;i++)velocity[i]=freeze?0:clamp((pose[i]-previous[i])/dt,-limits[i],limits[i]);
    }
    const blend=freeze?1:1-Math.exp(-dt*9);
    x+=(tx-x)*blend;y+=(ty-y)*blend;
    let [a,r,h,yaw,pitch,fov,focus]=pose;
    camera.position.set(Math.sin(a)*r,h,Math.cos(a)*r);
    camera.rotation.order='YXZ';
    camera.rotation.set(pitch+y,a-yaw-x,0,'YXZ');
    camera.fov=fov;camera.updateProjectionMatrix();camera.updateMatrixWorld();
    return {moving:p<1||Math.abs(orbitTarget-az)>.001,focus};
  }
  function orbit(dx,dy=0,immediate=false){
    if(view!=='floor'&&view!=='prize')return;
    if(trip.duration>elapsed){
      // Steer the ongoing dive without snapping to the destination radius.
      // Keep a wheel impulse inertial even during the arrival.
      if(immediate){trip.start[0]+=dx;trip.end[0]+=dx;az+=dx}
      orbitTarget+=dx;
      return;
    }
    orbitTarget+=dx;
    if(immediate||freeze)az=orbitTarget;
    tilt=view==='prize'?clamp(tilt+dy*.55,-.68,1.85):clamp(tilt+dy,-2.3,3.4);
  }
  function look(u,v){
    tx=(view==='seat'?.46:view==='gear'?.126:.093)*u;
    ty=(view==='seat'?.24:.083)*v;
  }
  return {go,apply,orbit,look,
    scale(f){
      if(elapsed<trip.duration)return;
      zoom=view==='prize'?clamp(zoom*f,.67,1.12):clamp(zoom*f,.84,1.19);
    },
    center(){
      zoom=1;tilt=0;
      const start=pose.slice();
      az=orbitTarget=Math.round(start[0]/(2*pi))*2*pi;
      trip={start,end:shot(),lift:0,duration:freeze?0:.95+Math.abs(az-start[0])*.36};elapsed=0;
    },
    resize(){if(trip){const next=shot();trip.end[5]=next[5]}},
    get pose(){return pose},get moving(){return trip&&elapsed<trip.duration}};
}
