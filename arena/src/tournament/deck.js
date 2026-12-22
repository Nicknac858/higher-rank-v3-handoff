// Gloss on the raised deck. Trace only the surfaces that give a readable
// reflection at this scale. No second camera or offscreen colour buffer.
// Desk planes use local rays, so even the five broadcast views share the pass.
import * as THREE from 'three';
import { DIM } from '../dims.js';
import { STATIONS } from './layout.js';

export function deckReflections(stage, accent) {
  const uniforms = {
    uPower: { value: 0 }, uAccent: { value: new THREE.Color(accent) },
    uStage: { value: 0 },
  };
  const mat = fragmentShader => new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vPoint, vRay;
      void main() {
        mat4 basis = modelMatrix;
        #ifdef USE_INSTANCING
          basis *= instanceMatrix;
        #endif
        vec4 p = basis * vec4(position,1.);
        vRay = ((p.xyz - cameraPosition) * mat3(basis));
        vPoint = position;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 vPoint, vRay;
      uniform vec3 uAccent;
      uniform float uStage, uPower;
      float band(float x, float centre, float w) {
        return 1. - smoothstep(0., w, abs(x - centre));
      }
      void main() {
        if (vRay.y >= -0.001) discard;
        vec3 d = normalize(vRay);
        float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711,.00584))));
        float sheen = .66 + .28*grain + .06*sin(vPoint.z * 391.);
        vec3 c = vec3(0.);
        ${fragmentShader}
        gl_FragColor = vec4(c * sheen,1.);
      }`,
  });
  const g = new THREE.PlaneGeometry(2.56,3.35);
  g.rotateX(-Math.PI/2);
  g.translate(0,0.002,0);
  const desks = new THREE.InstancedMesh(g,mat(`
    if (abs(d.z) < .025) discard;
    float travel = (-.332-vPoint.z)/d.z;
    if (travel <= 0.) discard;
    vec3 hit = vPoint + travel*d;
    float y = -hit.y;
    float x = abs(hit.x);
    float blur = .03 + .085*y;
    float extent = 1. - smoothstep(1.05,1.28,abs(vPoint.x));
    extent *= 1. - smoothstep(1.12,1.67,abs(vPoint.z));
    float leg = band(x,.905,blur) * smoothstep(.04,.23,y) * (1.-smoothstep(.58,.71,y));
    float rail = band(y,.69,blur) * (1.-smoothstep(.85,1.04,x));
    float screen = band(y,.44,.21) * (1.-smoothstep(.12,.35,x));
    c = (vec3(.34,.48,.82)*leg + uAccent*.65*rail + vec3(.18,.22,.3)*screen)
      * uPower * extent * exp(-.68*travel) * (d.z > 0. ? 1. : .32);
  `), STATIONS.length);
  STATIONS.forEach(({matrix},i)=>desks.setMatrixAt(i,matrix));
  const disc = new THREE.CircleGeometry(4.48,80);
  disc.rotateX(-Math.PI/2);
  const plinth = new THREE.Mesh(disc,mat(`
    float r = length(vPoint.xz);
    if (r < 1.33) discard;
    // Intersect a mirrored lathed plinth. Fade chromatic detail with distance.
    vec2 t = d.xz / max(length(d.xz),.001);
    float side = abs(vPoint.x*t.y - vPoint.z*t.x);
    float run = -dot(vPoint.xz,t);
    if (run <= 0. || side >= 1.42) discard;
    float h = -d.y * (run - sqrt(max(0.,1.56-side*side))) / max(length(d.xz),.001);
    float edge = 1.-smoothstep(.9,1.42,side);
    float foot = band(h,.34,.13);
    float metal = band(h,1.14,.23) + .8*band(side,.7,.17)*band(h,.72,.48);
    float shaft = smoothstep(1.16,1.83,h) * band(side,0.,.84) * (1.-smoothstep(2.7,4.42,h));
    c = (mix(uAccent,vec3(.04,.37,1.),.64)*foot*.67 + vec3(.18,.31,.55)*metal
      + vec3(.015,.23,.98)*shaft) * uStage * edge * (1.-smoothstep(1.38,4.4,r));
  `));
  plinth.position.y = DIM.stageH + 0.002;
  desks.renderOrder = plinth.renderOrder = 2;
  stage.add(desks,plinth);
  return power => {
    uniforms.uPower.value = power.desks;
    uniforms.uStage.value = power.stage;
  };
}
