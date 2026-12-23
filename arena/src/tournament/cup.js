// The championship cup: the trophy from the owner's own proposal artwork, built in 3D.
// A faceted blue crystal held in polished chrome: six blade ribs rising into horns, chevron bands down
// every face, crossed bands at the waist, on a black marble base. It turns slowly; light crawls
// through veins inside the crystal and fires like lightning.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DIM } from '../arena.js';
import { shockMaterial, nameplate } from './trophy.js';

const PED_TOP = DIM.stageH + 0.32;
const SCALE = 1.0;
const N = 6; // faces of the cup
const LIFT = 0.16; // the marble block is this much taller than the first build
const Y0 = 1.02 + LIFT; // where the crystal starts (above the stem collar)
const Y1 = 3.3 + LIFT; // the rim
const HORN = 0.65; // how far the ribs rise above the rim
const H_TOTAL = Y1 + HORN;
const TAU = Math.PI * 2;

// the cup's outline: [height 0..1, radius at the ribs]
const PROF = [[-0.1, 0.33], [0, 0.3], [0.1, 0.215], [0.22, 0.25], [0.42, 0.45], [0.62, 0.7], [0.82, 0.93], [1.0, 1.06], [1.1, 1.12]];
function rAt(t) {
  let i = 1;
  while (i < PROF.length - 3 && t > PROF[i + 1][0]) i++;
  const [p0, p1, p2, p3] = [PROF[i - 1], PROF[i], PROF[i + 1], PROF[i + 2]];
  const u = (t - p1[0]) / (p2[0] - p1[0]);
  const m1 = ((p2[1] - p0[1]) / (p2[0] - p0[0])) * (p2[0] - p1[0]);
  const m2 = ((p3[1] - p1[1]) / (p3[0] - p1[0])) * (p2[0] - p1[0]);
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * p1[1] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[1] + (u3 - u2) * m2;
}
const yAt = (t) => Y0 + t * (Y1 - Y0);
const ang = (i) => ((i + 0.5) / N) * TAU; // rib i
const vertexPt = (i, t, scale = 1, out = 0) => {
  const r = rAt(t) * scale + out;
  return new THREE.Vector3(r * Math.sin(ang(i)), yAt(t), r * Math.cos(ang(i)));
};
const faceNormal = (i) => new THREE.Vector3(Math.sin(((i + 1) / N) * TAU), 0, Math.cos(((i + 1) / N) * TAU));
// a point on face i (between ribs i and i+1): s across, t up, lift = out of the face
const facePt = (i, s, t, lift = 0, scale = 1) => vertexPt(i, t, scale).lerp(vertexPt(i + 1, t, scale), s).addScaledVector(faceNormal(i), lift);

// collects triangles; every face is turned to look away from its `inside` point
function mesher() {
  const pos = [];
  const n = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), c = new THREE.Vector3();
  const put = (p) => pos.push(p.x, p.y, p.z);
  const api = {
    tri(a, b, c3, inside) {
      n.crossVectors(e1.subVectors(b, a), e2.subVectors(c3, a));
      c.copy(a).add(b).add(c3).multiplyScalar(1 / 3).sub(inside);
      if (n.dot(c) < 0) { put(a); put(c3); put(b); } else { put(a); put(b); put(c3); }
    },
    quad(a, b, c4, d, inside) { api.tri(a, b, c4, inside); api.tri(a, c4, d, inside); },
    build(crease = 0.5) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.computeVertexNormals();
      return crease ? toCreasedNormals(g, crease) : g;
    },
  };
  return api;
}

// a raised chrome band on face i: a ridge with two sloped sides, following path(u) = [s, t]
function band(m, i, path, segs, bw, h, lift = 0) {
  const at = (u) => {
    const [s, t] = path(u);
    return {
      b: facePt(i, s, t - bw / 2, lift), t: facePt(i, s, t + bw / 2, lift), r: facePt(i, s, t, lift + h),
      bi: facePt(i, s, t - bw / 2, -0.07), ti: facePt(i, s, t + bw / 2, -0.07), in: facePt(i, s, t, -0.3),
    };
  };
  let p = at(0);
  for (let k = 1; k <= segs; k++) {
    const q = at(k / segs);
    m.quad(p.b, q.b, q.r, p.r, p.in);
    m.quad(p.r, q.r, q.t, p.t, p.in);
    m.quad(p.bi, q.bi, q.b, p.b, p.r);
    m.quad(p.t, q.t, q.ti, p.ti, p.r);
    p = q;
  }
}

function cupGeometry(fine) {
  const L = fine ? 36 : 18;
  // ---- the crystal: a six-sided stone following the outline, with a cut crown on top ----
  const cm = mesher();
  const CS = 0.955; // the stone sits just inside the chrome
  const axis = (y) => new THREE.Vector3(0, y, 0);
  for (let i = 0; i < N; i++) {
    for (let k = 0; k < L; k++) {
      const t0 = -0.02 + (k / L) * 1.02, t1 = -0.02 + ((k + 1) / L) * 1.02;
      cm.quad(vertexPt(i, t0, CS), vertexPt(i + 1, t0, CS), vertexPt(i + 1, t1, CS), vertexPt(i, t1, CS), axis(yAt((t0 + t1) / 2)));
    }
  }
  // The crown breaks the plane of the rim. Two hand-cut pentagonal shields
  // share a ridge and a narrow girdle. This keeps the gem solid at grazing angles.
  const m = mesher();
  const capY = Y1 + 0.54;
  const bezel = mesher();
  for (const sign of [-1, 1]) {
    const rim = [[0, 0.54, 0.32], [0.54, 0.29, 0.55], [0.43, -0.06, 0.898],
      [0, -0.425, 0.912], [-0.43, -0.06, 0.898], [-0.54, 0.29, 0.55]];
    const centre = new THREE.Vector3(0, Y1 + 0.075, 0.897 * sign);
    const inside = axis(Y1 - 0.24);
    const edge = rim.map(([x, y, z]) => new THREE.Vector3(x, Y1 + y, z * sign));
    const step = (p, s, h) => p.clone().lerp(centre, s).addScaledVector(new THREE.Vector3(0, 0, sign), h);
    for (let j = 0; j < edge.length; j++) {
      const a = edge[j], b = edge[(j + 1) % edge.length];
      const x = step(a, 0.27, 0.044), y = step(b, 0.27, 0.044);
      cm.quad(a, b, y, x, inside);
      cm.tri(x, y, centre, inside);
      const l = a.clone(), r = b.clone();
      l.z = r.z = 0;
      cm.quad(l, r, b, a, inside);
      m.quad(step(a, -0.08, -0.02), step(b, -0.08, -0.02), step(b, -0.01, 0.04), step(a, -0.01, 0.04), inside);
      m.quad(step(a, -0.01, 0.04), step(b, -0.01, 0.04), step(b, 0.06, 0.018), step(a, 0.06, 0.018), inside);
      bezel.quad(step(a, 0.06, 0.018), step(b, 0.06, 0.018), step(b, 0.098, 0.006), step(a, 0.098, 0.006), inside);
    }
  }
  // Seat the jewel in a sloping shoulder instead of a flat circular lid.
  for (let i = 0; i < N; i++) cm.tri(vertexPt(i, 1, CS), vertexPt(i + 1, 1, CS), axis(Y1 + 0.12), axis(Y1 - 0.6));
  const crystal = cm.build(0.22);
  const tips = [];
  for (let i = 0; i < N; i++) {
    const wing = i % 3 === 1;
    const er = new THREE.Vector3(Math.sin(ang(i)), 0, Math.cos(ang(i)));
    const et = new THREE.Vector3(Math.cos(ang(i)), 0, -Math.sin(ang(i)));
    // A ground edge, broad reflective face, dark milled groove and two
    // narrow polished edges on each spar. All strips share their vertices.
    const sections = [[0,-0.42],[-0.98,-0.08],[-1,0.14],[-0.72,0.45],[-0.59,0.26],
      [-0.48,0.4],[-0.075,1],[0.075,1],[0.48,0.4],[0.59,0.26],[0.72,0.45],[1,0.14],[0.98,-0.08]];
    let prev;
    function section(c, w, depth) {
      const row = sections.map(([x,z]) => c.clone().addScaledVector(et,x*w).addScaledVector(er,z*depth));
      if (prev) {
        const mid = c.clone().lerp(prev.c, 0.5);
        row.forEach((v, j) => {
          const k = (j + 1) % row.length;
          const shell = [3,4,8,9].includes(j) ? bezel : m;
          shell.quad(prev.row[j], prev.row[k], row[k], v, mid);
        });
      }
      prev = { c, row };
    }
    for (let k = 0; k <= L; k++) {
      const t = -0.03 + (k / L) * 1.03;
      const flare = Math.max(0, t);
      const sweep = wing ? 0.16 * Math.sin(Math.PI * flare) * flare : 0;
      section(vertexPt(i, t, 1, sweep), 0.056 + (wing ? 0.165 : 0.094) * flare,
        0.065 + (wing ? 0.215 : 0.095) * flare);
    }
    const top = vertexPt(i, 1);
    const height = wing ? HORN : 0.145;
    const reach = wing ? 0.31 : 0.104;
    const count = fine ? 10 : 5;
    for (let k = 1; k < count; k++) {
      const u = k / count;
      const c = top.clone().addScaledVector(er, reach * u * (1.25 - 0.25 * u));
      c.y += u * height;
      section(c, (wing ? 0.221 : 0.15) * (1-u), (wing ? 0.28 : 0.16) * (1-u*u));
    }
    const tip = top.clone().addScaledVector(er, reach);
    tip.y += height;
    prev.row.forEach((v, j, row) => m.tri(v, row[(j + 1) % row.length], tip, prev.c));
    tips.push(tip);
    const S = fine ? 10 : 5;
    for (const [t, dip, width] of [[0.36,0.13,0.051], [0.58,0.14,0.065], [0.8,0.16,0.078]]) {
      for (const sign of [-1,1]) {
        const path = u => [0.5 + sign * 0.47 * u, t + dip * u];
        band(m, i, path, S, width, 0.082, 0.015);
        band(bezel, i, u => [path(u)[0],path(u)[1] - width * 0.65], S, width * 0.34, 0.04);
      }
    }
    // Interlaced polished feet rise to the first chevron.
    band(m, i, u => [0.04 + 0.92 * u, 0.345 * u], S+3, 0.055, 0.05);
    band(m, i, u => [0.96 - 0.92 * u, 0.345 * u], S+3, 0.055, 0.065, 0.024);
  }
  return { crystal, chrome: m.build(0.29), bezel: bezel.build(0.24), tips, capY };
}

// black marble: a dark stone with thin pale veins that wrap round seamlessly
function marbleTexture() {
  const W = 1024, H = 512;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.fillStyle = '#07080b';
  g.fillRect(0, 0, W, H);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let k = 0; k < 14; k++) { // faint clouds in the stone
    const x = rnd() * W, y = rnd() * H, r = 60 + rnd() * 160;
    for (const dx of [-W, 0, W]) {
      const grd = g.createRadialGradient(x + dx, y, 0, x + dx, y, r);
      grd.addColorStop(0, 'rgba(120,130,160,0.07)');
      grd.addColorStop(1, 'rgba(120,130,160,0)');
      g.fillStyle = grd;
      g.fillRect(x + dx - r, y - r, r * 2, r * 2);
    }
  }
  const vein = (x, y, dir, len, width, alpha, depth) => {
    const pts = [[x, y]];
    for (let s = 0; s < len; s++) {
      dir += (rnd() - 0.5) * 0.7;
      x += Math.cos(dir) * 14; y += Math.sin(dir) * 14;
      pts.push([x, y]);
      if (depth < 2 && rnd() < 0.07) vein(x, y, dir + (rnd() < 0.5 ? 0.9 : -0.9), 6 + rnd() * 14, width * 0.6, alpha * 0.7, depth + 1);
    }
    for (const dx of [-W, 0, W]) {
      g.beginPath();
      pts.forEach(([px, py], j) => (j ? g.lineTo(px + dx, py) : g.moveTo(px + dx, py)));
      g.strokeStyle = `rgba(232,238,255,${alpha})`;
      g.lineWidth = width;
      g.stroke();
    }
  };
  g.lineCap = 'round'; g.lineJoin = 'round';
  for (let k = 0; k < 20; k++) vein(rnd() * W, rnd() * H, rnd() * TAU, 18 + rnd() * 40, 0.6 + rnd() * 1.9, 0.19 + rnd() * 0.56, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// the base: a chrome foot, an eight-sided block of black marble, a chrome cap
function baseGeometry() {
  const M = 8;
  const a8 = (i) => ((i + 0.5) / M) * TAU;
  const P = (i, r, y) => new THREE.Vector3(r * Math.sin(a8(i)), y, r * Math.cos(a8(i)));
  const axis = (y) => new THREE.Vector3(0, y, 0);
  const pos = [], uv = [];
  const put = (p, u, v) => { pos.push(p.x, p.y, p.z); uv.push(u, v); };
  const TOP = 0.6 + LIFT;
  const marbleLevels = [[1.0, 0.085], [0.99, 0.17], [0.84, TOP]];
  for (let i = 0; i < M; i++) {
    for (let k = 0; k < marbleLevels.length - 1; k++) {
      const [r0, y0] = marbleLevels[k], [r1, y1] = marbleLevels[k + 1];
      const a = P(i, r0, y0), b = P(i + 1, r0, y0), c = P(i + 1, r1, y1), d = P(i, r1, y1);
      const u0 = (i / M) * 2, u1 = ((i + 1) / M) * 2;
      // (winding: counter-clockwise seen from outside)
      put(a, u0, y0); put(b, u1, y0); put(c, u1, y1); put(a, u0, y0); put(c, u1, y1); put(d, u0, y1);
    }
  }
  const marble = new THREE.BufferGeometry();
  marble.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  marble.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  marble.computeVertexNormals();
  const m = mesher();
  const levels = (ls) => {
    for (let i = 0; i < M; i++) for (let k = 0; k < ls.length - 1; k++) m.quad(P(i, ls[k][0], ls[k][1]), P(i + 1, ls[k][0], ls[k][1]), P(i + 1, ls[k + 1][0], ls[k + 1][1]), P(i, ls[k + 1][0], ls[k + 1][1]), axis((ls[k][1] + ls[k + 1][1]) / 2 - 0.2));
  };
  levels([[1.06, 0], [1.06, 0.045], [1.005, 0.085]]); // foot
  levels([[0.88, TOP], [0.88, TOP + 0.045], [0.72, TOP + 0.09]]); // cap
  // underside of the cap's lip, so no gap shows above the marble
  levels([[0.8, TOP - 0.002], [0.88, TOP]]);
  const metal = m.build(0.3);
  return { marble, metal };
}

// what the chrome sees: soft boxes overhead, a ring of blue truss lights, magenta and blue strips at
// the horizon, points of crowd light. Sharp (no blur), so the facets show clean, bright reflections.
function cupEnvironment(renderer) {
  const env = new THREE.Scene();
  const lit = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide });
  env.add(new THREE.Mesh(new THREE.SphereGeometry(90, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = mix(vec3(0.02,0.024,0.04), vec3(0.06,0.07,0.1), smoothstep(-0.25, 0.3, h)); c = mix(c, vec3(0.02,0.022,0.035), smoothstep(0.45, 1.0, h)); gl_FragColor = vec4(c, 1.0); }',
  })));
  const box = (w, h, x, y, z, hex, k) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit(hex, k)); b.position.set(x, y, z); b.lookAt(0, 2, 0); env.add(b); };
  // overhead soft boxes
  box(34, 12, -16, 34, 22, 0xffffff, 2.0);
  box(26, 10, 28, 30, 6, 0xf2f6ff, 1.8);
  box(24, 9, 2, 34, -28, 0xeef3ff, 1.6);
  // tall panels round the horizon: every blade catches a long white streak next to a dark gap
  const PANELS = [[0.15, 0xffffff, 1.7, 17], [1.1, 0xdfe9ff, 1.0, 9], [1.75, 0x3f8cff, 1.1, 7], [2.5, 0xffffff, 1.45, 15], [3.4, 0xff46ad, 0.65, 6], [4.1, 0xffffff, 1.6, 17], [5.0, 0xd6e4ff, 0.95, 9], [5.65, 0x4a7dff, 1.0, 7]];
  for (const [a, hex, k, w] of PANELS) box(w, 46, Math.sin(a) * 52, 10, Math.cos(a) * 52, hex, k);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(26, 1.0, 8, 96), lit(0x2f8bff, 2.2));
  ring.rotation.x = Math.PI / 2; ring.position.y = 22; env.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(15, 0.7, 8, 96), lit(0xff3da8, 1.8));
  ring2.rotation.x = Math.PI / 2; ring2.position.y = 28; env.add(ring2);
  // the stage below: a lit, glossy floor. The cup flares outward, so most of its chrome looks down
  // at this: rings of white and blue light and the glow of the desks give it bright streaks.
  const floor = new THREE.Mesh(new THREE.CircleGeometry(80, 48), lit(0x5a6c9c, 0.2));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -14; env.add(floor);
  for (const [r, tube, hex, k] of [[9, 0.9, 0xffffff, 1.5], [19, 1.1, 0x3f8cff, 1.5], [31, 1.3, 0xf2f6ff, 1.25], [46, 1.6, 0xff46ad, 0.6]]) {
    const fr = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 6, 96), lit(hex, k));
    fr.rotation.x = Math.PI / 2; fr.position.y = -12; env.add(fr);
  }
  for (let i = 0; i < 10; i++) { // the ten desks' screens and light lines
    const a = (i / 10) * TAU + 0.2;
    const d = new THREE.Mesh(new THREE.BoxGeometry(5, 0.4, 2.2), lit(i % 3 ? 0xffffff : 0x7fb0ff, 1.6));
    d.position.set(Math.sin(a) * 25, -11, Math.cos(a) * 25); d.rotation.y = a; env.add(d);
  }
  let s = 11;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const dot = new THREE.SphereGeometry(0.5, 6, 4);
  for (let i = 0; i < 90; i++) {
    const a = rnd() * TAU, y = 1 + rnd() * 14, r = 55;
    const d = new THREE.Mesh(dot, lit([0x9fc8ff, 0xffffff, 0xff7ac8, 0x5a8bff][i % 4], 1.5 + rnd() * 2));
    d.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    env.add(d);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  const tex = pmrem.fromScene(env, 0).texture;
  pmrem.dispose();
  return tex;
}

// the crystal: a physically shaded stone (it reflects the arena) with light inside it
function crystalMaterial(envMap, fine) {
  const u = { uCamObj: { value: new THREE.Vector3() }, uTime: { value: 0 }, uIgnite: { value: 0 }, uSurge: { value: 0 } };
  const opts = { color: 0x010a30, metalness: 0.0, roughness: 0.065, envMap, envMapIntensity: 0.24 };
  const mat = fine ? new THREE.MeshPhysicalMaterial({ ...opts, clearcoat: 0.48, clearcoatRoughness: 0.04 }) : new THREE.MeshStandardMaterial(opts);
  mat.defines = { ...(mat.defines || {}), CUP_LAYERS: fine ? 2 : 1, CUP_NORM: fine ? '1.5' : '1.0' };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObj; varying vec3 vFacet;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position; vFacet = normal;');
    shader.fragmentShader = shader.fragmentShader
      // stage spotlights would put white glare on the stone and wash its colour out: keep their highlights small
      .replace('vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;', 'vec3 totalSpecular = min(reflectedLight.directSpecular, vec3(0.35)) + min(reflectedLight.indirectSpecular, vec3(0.9));')
      .replace('#include <common>', /* glsl */ `#include <common>
        varying vec3 vObj; varying vec3 vFacet;
        uniform vec3 uCamObj;
        uniform float uTime, uIgnite, uSurge;
        float cupHash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float cupNoise(vec3 x){
          vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(cupHash(i), cupHash(i + vec3(1,0,0)), f.x), mix(cupHash(i + vec3(0,1,0)), cupHash(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(cupHash(i + vec3(0,0,1)), cupHash(i + vec3(1,0,1)), f.x), mix(cupHash(i + vec3(0,1,1)), cupHash(i + vec3(1,1,1)), f.x), f.y), f.z);
        }
        vec3 cupHash3(vec3 p){ p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
        // the stone is made of shards: returns (distance to the nearest crack, this shard's own number)
        vec2 cupShards(vec3 x){
          vec3 n = floor(x), f = fract(x);
          float f1 = 8.0, f2 = 8.0, id = 0.0;
          for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
            vec3 g = vec3(float(i), float(j), float(k));
            vec3 o = cupHash3(n + g);
            vec3 r = g + o - f;
            float d = dot(r, r);
            if (d < f1) { f2 = f1; f1 = d; id = dot(o, vec3(0.5, 0.3, 0.2)); } else if (d < f2) { f2 = d; }
          }
          return vec2(sqrt(f2) - sqrt(f1), id);
        }`)
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
        {
          vec3 vd = normalize(vObj - uCamObj); // the line of sight, in the stone's own space
          // Refract the view into the crystal in object space. Face normals
          // separate the apparent depth of the veins at each ground edge.
          vec3 stoneN = normalize(vFacet);
          vec3 ray = refract(vd, faceforward(stoneN, vd, stoneN), 0.655);
          // lit from within: brightest where the line of sight passes close to the stone's axis
          vec2 o = vObj.xz; vec2 d2 = vd.xz / max(length(vd.xz), 1e-3);
          float miss = abs(o.x * d2.y - o.y * d2.x);
          float heart = exp(-miss * miss * 3.2 / max(dot(o, o), 0.02));
          vec3 cracks = vec3(0.0);
          float shade = 0.0;
          for (int k = 0; k < CUP_LAYERS; k++) {
            float fk = float(k);
            vec3 p = vObj + ray * (0.035 + 0.24 * fk); // two depths: fine cracks near the surface, big shards deeper; they slide past each other as it turns
            // bend the space a little so the cracks run jagged, not as a honeycomb
            p += 0.16 * (vec3(cupNoise(p * 2.7), cupNoise(p * 2.7 + 7.1), cupNoise(p * 2.7 + 13.3)) - 0.5);
            vec2 sh = cupShards(p * (k == 0 ? vec3(5.2, 2.6, 5.2) : vec3(2.4, 1.5, 2.4)) + fk * 5.7);
            // Integrate subpixel inclusions over the pixel footprint. Keep total
            // energy stable as the stone recedes and avoid a sparkling staircase.
            float width = k == 0 ? .036 : .07;
            float footprint = max(width,min(.24,fwidth(sh.x)*1.2));
            float crack = (width / footprint)*(1.-smoothstep(0.,footprint,sh.x));
            // not every edge is cracked: fractures run for a while and stop, like real stone
            crack *= smoothstep(0.3, 0.62, cupNoise(p * 1.9 + 3.0 + fk * 9.0));
            // lightning: a shard's cracks fire now and then, each at its own moment, with a fast flicker
            float fire = smoothstep(0.6, 0.88, cupNoise(vec3(sh.y * 23.0 + fk * 3.1, uTime * 1.5 + fk * 5.0, p.y * 0.8)));
            float flick = 0.85 + 0.15 * sin(uTime * 9.0 + sh.y * 60.0);
            shade += (0.4 + 1.2 * sh.y) / (1.0 + fk);
            cracks += mix(vec3(0.03, 0.3, 1.0), vec3(0.7, 0.9, 1.0), fire) * crack * (0.5 + 3.2 * fire * flick) / (1.0 + fk * 0.6);
          }
          shade /= CUP_NORM;
          float rimF = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.5);
          // deep blue at the edges of each face, electric blue toward the heart. Kept saturated: almost no
          // red or green and not too bright, because the film-style tone curve turns bright blue pale.
          float glint = exp(-abs(vObj.x) * 14.0) * smoothstep(2.9, 3.7, vObj.y);
          float depthTint = 0.76 + 0.24 * sin(11.0 * vObj.y + 2.0 * vd.x + 0.47 * uTime);
          vec3 body = mix(vec3(0.0, 0.014, 0.19), vec3(0.0, 0.16, 1.0), heart * depthTint) * (0.4 + 1.0 * shade) + vec3(0.0, 0.08, 0.45) * rimF * 0.3;
          float flash = dot(reflect(vd,stoneN),normalize(vec3(.78*sin(.39*uTime),.62,.85)));
          body += vec3(.17,.58,.92)*smoothstep(.968,.999,flash) + vec3(.008,.24,.6)*glint;
          // Second, deeper reflection in the cut facets.
          vec3 internal = reflect(ray,stoneN);
          float ribbon = abs(internal.y-.22*internal.x-.29-.09*sin(.67*uTime));
          body += vec3(.026,.21,.49)*exp(-ribbon*16.)*(.34+.66*heart);
          totalEmissiveRadiance += (body + cracks) * (0.1 + 0.9 * uIgnite + 0.5 * uSurge);
        }`);
  };
  mat.customProgramCacheKey = () => `cup-crystal-c-${fine ? 2 : 1}`;
  mat.userData.u = u;
  return mat;
}

const _p = new THREE.Vector3();

export function buildCup({ accent, renderer, detail = 1 }) {
  const fine = detail > 0;
  const root = new THREE.Group();
  const body = new THREE.Group(); // everything that rises out of the pedestal
  root.add(body);
  const turn = new THREE.Group(); // everything that turns
  body.add(turn);

  const envMap = cupEnvironment(renderer);
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1.0, roughness: 0.097, envMap, envMapIntensity: 1.08 });
  chromeMat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      'vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;',
      'vec3 totalSpecular = min(reflectedLight.directSpecular, vec3(0.52)) + min(reflectedLight.indirectSpecular, vec3(0.93));',
    );
  };
  chromeMat.customProgramCacheKey = () => 'cup-chrome';
  const marbleMat = fine
    ? new THREE.MeshPhysicalMaterial({ map: marbleTexture(), metalness: 0.0, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, envMap, envMapIntensity: 1.0 })
    : new THREE.MeshStandardMaterial({ map: marbleTexture(), metalness: 0.0, roughness: 0.14, envMap, envMapIntensity: 1.0 });
  const gemMat = crystalMaterial(envMap, fine);

  const geo = cupGeometry(fine);
  const graphite = new THREE.MeshStandardMaterial({ color: 0x485579, metalness: 0.96, roughness: 0.22, envMap });
  turn.add(new THREE.Mesh(geo.bezel, graphite));
  const base = baseGeometry();
  const crystal = new THREE.Mesh(geo.crystal, gemMat);
  turn.add(crystal, new THREE.Mesh(geo.chrome, chromeMat), new THREE.Mesh(base.marble, marbleMat), new THREE.Mesh(base.metal, chromeMat));
  crystal.onBeforeRender = (r, s, camera) => {
    gemMat.userData.u.uCamObj.value.copy(camera.position);
    crystal.worldToLocal(gemMat.userData.u.uCamObj.value);
  };
  // the turned chrome stem between base and cup
  const stem = new THREE.LatheGeometry([[0.69, 0.83], [0.71, 0.845], [0.71, 0.865], [0.6, 0.89], [0.43, 0.935], [0.35, 0.99], [0.372, 1.03], [0.34, 1.07], [0.315, 1.1]].map(([r, y]) => new THREE.Vector2(r, y + LIFT)), fine ? 128 : 64);
  turn.add(new THREE.Mesh(stem, chromeMat));
  if(fine){
    // Two concentric turned profiles catch the environment at grazing angles.
    const collar = new THREE.LatheGeometry(
      [[.682,.825],[.707,.831],[.701,.84],[.681,.845],[.675,.82]].map(([r,y])=>new THREE.Vector2(r,y+LIFT)),128);
    const fillet = new THREE.LatheGeometry(
      [[.343,.978],[.365,.986],[.365,1.002],[.353,1.011]].map(([r,y])=>new THREE.Vector2(r,y+LIFT)),128);
    turn.add(new THREE.Mesh(collar,graphite),new THREE.Mesh(fillet,graphite));
  }

  // the name collar under the stem: the name four times round; the nearest one turns to face the camera
  const bandMap = nameplate();
  bandMap.wrapS = THREE.RepeatWrapping;
  bandMap.anisotropy = Math.min(8,renderer.capabilities.getMaxAnisotropy());
  bandMap.repeat.x = 4;
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.69, 0.69, 0.14, 96, 1, true, -Math.PI, TAU), new THREE.MeshBasicMaterial({ map: bandMap, color: new THREE.Color(0.7, 0.7, 0.7), toneMapped: false }));
  plate.position.y = 0.76 + LIFT;
  body.add(plate);

  const keyLight = new THREE.PointLight(0xeaf1ff, 0, 10, 1.4);
  keyLight.position.set(2.6, 4.4, 3.0);
  const stoneLight = new THREE.PointLight(0x3a8bff, 0, 8, 1.4); // the crystal's light on the stage and the desks
  root.add(keyLight, stoneLight);

  const shock = new THREE.Mesh(new THREE.CircleGeometry(DIM.stageR, 128), shockMaterial(0x4aa0ff));
  shock.rotation.x = -Math.PI / 2;
  shock.position.y = DIM.stageH + 0.012;
  shock.visible = false;
  shock.renderOrder = 2;
  root.add(shock);

  let shockAt = -10;
  let spin = 0.26;

  return {
    root,
    top: new THREE.Vector3(0, PED_TOP + H_TOTAL * SCALE, 0),
    arcRate: 0.7,
    pulse(time) { shockAt = time; },
    // where the lightning jumps: from the tip of one horn across the crown to another
    sample(from, to) {
      const i = (Math.random() * N) | 0;
      from.copy(geo.tips[i]);
      turn.localToWorld(from);
      if (to) {
        if (Math.random() < 0.45) to.set((Math.random() - 0.5) * 0.5, geo.capY + 0.08, (Math.random() - 0.5) * 0.5);
        else to.copy(geo.tips[(i + 2 + ((Math.random() * 3) | 0)) % N]);
        turn.localToWorld(to);
      }
    },
    faceName(camera, dt, motion) {
      plate.getWorldPosition(_p);
      const az = Math.atan2(camera.position.x - _p.x, camera.position.z - _p.z) - root.rotation.y - body.rotation.y;
      const step = TAU / 4;
      let d = az - plate.rotation.y;
      d -= Math.round(d / step) * step;
      plate.rotation.y += motion ? d * Math.min(1, dt * 3) : d;
    },
    update({ time, dt, rise, ignite, surge, motion }) {
      const k = 1 - Math.pow(1 - rise, 3);
      body.visible = rise > 0.001;
      body.position.y = PED_TOP - (1 - k) * (H_TOTAL * SCALE + 0.1);
      body.scale.setScalar(SCALE);
      // it turns, slowly; the Drop in whips it round
      spin += dt * motion * (0.2 + 6.5 * surge);
      turn.rotation.y = spin;
      chromeMat.envMapRotation.y = .16*Math.sin((motion ? time : 0)*.38) + .08*surge;
      const u = gemMat.userData.u;
      u.uTime.value = motion ? time : 3.0;
      u.uIgnite.value = ignite;
      u.uSurge.value = surge;
      keyLight.intensity = 7 * rise;
      stoneLight.position.set(0, body.position.y + 2.5 * SCALE, 0);
      stoneLight.intensity = 9 * ignite + 20 * surge;
      const s = (time - shockAt) / 1.5;
      shock.visible = s >= 0 && s < 1 && !!motion;
      shock.material.uniforms.uK.value = Math.min(1, Math.max(0, s));
    },
  };
}
