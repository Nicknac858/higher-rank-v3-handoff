// Camera shots for the tournament page. A shot is held in cylindrical coordinates around the
// stage so that moving between shots always orbits the centre and never cuts through the trophy.
import * as THREE from 'three';
import { DESK_R } from './layout.js';

const shot = (th, r, y, look, fov, lift = 0) => ({ th, r, y, lx: look[0], ly: look[1], lz: look[2], fov, lift });

export function shots(aspect) {
  const tall = aspect < 0.9;
  // narrow landscape windows widen the lens so the side stations stay in frame
  const wideFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(19)) * Math.max(1,1.6/aspect)));
  const short = innerHeight < 705;
  const stage = tall
    ? shot(.13,24,19,[0,1.25,0], Math.max(56, 2*Math.atan(.24/aspect)*180/Math.PI), short ? .13 : .075)
    : shot(-.15,19.2,10.3,[-3.26*Math.min(1.45,Math.max(1,aspect/1.6)),1.55,-.45],wideFov,0);
  return {
    tall,
    gate: tall ? shot(0, 42, 10, [0, 5.2, 0], 58, 0.1) : shot(0, 28.5, 9.4, [0, 4.2, 0], 40, 0.12),
    stage,
    // Slightly over the near shoulder. Keep the duo and the crown inside
    // the same frame. Reserve space at the side or below for team controls.
    team: (angle) => {
      const x = tall ? -0.23 : -1.08;
      const z = tall ? 3.7 : 3.2;
      const sin = Math.sin(angle), cos = Math.cos(angle);
      return shot(angle + (tall ? 0.044 : 0.136), DESK_R + (tall ? 6.2 : 5.35),
        tall ? 3.48 : 3.13, [sin*z+cos*x, tall ? 1.67 : 2.21, cos*z-sin*x],
        tall ? 59 : 48, tall ? 0.02 : 0.012);
    },
    station: angle => {
      const z = tall ? 1.2 + 1.94 / Math.max(.32,aspect) : 3.04 + Math.max(0,1.66-aspect)*1.4;
      const x = tall ? .42 : .74;
      const yaw = tall ? Math.atan2(x,z-1.35) : Math.atan2(x,z-1.35)+.11;
      const y = tall ? 3.43 : 2.22;
      const pitch = tall ? .269 : -.032;
      const dx = x - Math.sin(yaw)*4;
      const dz = DESK_R + z - Math.cos(yaw)*4;
      const sin = Math.sin(angle), cos = Math.cos(angle);
      const frame = shot(angle + Math.atan2(x,DESK_R+z),Math.hypot(DESK_R+z,x),y,
        [sin*dz+cos*dx,y-4*Math.tan(pitch),cos*dz-sin*dx],tall ? 59 : 51);
      frame.close = 1;
      return frame;
    },
    trophy: tall ? shot(0.5, 12.5, 4.0, [0, 3.0, 0], 52, 0.06) : shot(0.5, 10.2, 3.8, [0, 3.0, 0], 40, 0.065),
  };
}

const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const lerp = THREE.MathUtils.lerp;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createRig() {
  let from = null;
  let to = null;
  let t0 = 0;
  let dur = 0;
  let dip = 0;
  let swing = 0;
  const current = shot(0, 31, 8.4, [0, 4.7, 0], 40);
  const look = new THREE.Vector3();

  function evaluate(now) {
    if (!to) return current;
    if (!from || dur <= 0) return Object.assign(current, {close:0}, to);
    const k = ease(THREE.MathUtils.clamp((now - t0) / dur, 0, 1));
    const arc = Math.sin(Math.PI * k);
    current.close = lerp(from.close || 0, to.close || 0, k);
    current.th = from.th + wrap(to.th - from.th) * k + swing * arc;
    current.y = lerp(from.y, to.y, k) - dip * arc;
    for (const key of ['r', 'lx', 'ly', 'lz', 'fov', 'lift']) current[key] = lerp(from[key], to[key], k);
    return current;
  }

  return {
    // jump or travel to a shot; dip/swing bend the path (used by the dive into the stage)
    go(next, now, seconds = 0, bend = {}) {
      from = seconds > 0 ? { ...evaluate(now) } : null;
      to = { ...next };
      t0 = now;
      dur = seconds;
      dip = bend.dip || 0;
      swing = bend.swing || 0;
    },
    // keep the same travel but update the destination (window resize)
    retarget(next) { to = { ...next }; },
    busy(now) { return !!from && now - t0 < dur; },
    apply(camera, now, { time, pointer, motion }) {
      const s = evaluate(now);
      const grip = 1 - .8 * (s.close || 0);
      const th = s.th + grip * (motion ? Math.sin(time * 0.1) * 0.028 + pointer.x * 0.05 : 0);
      const y = s.y + grip * (motion ? Math.sin(time * 0.13) * 0.08 - pointer.y * 0.35 : 0);
      camera.position.set(s.r * Math.sin(th), y, s.r * Math.cos(th));
      look.set(s.lx, s.ly, s.lz);
      camera.lookAt(look);
      camera.fov = s.fov;
      // lift the stage up the frame by tilting, not shifting the lens (the floor mirror needs that)
      camera.rotateX(-s.lift * THREE.MathUtils.degToRad(s.fov));
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      return camera.position.distanceTo(look);
    },
  };
}
