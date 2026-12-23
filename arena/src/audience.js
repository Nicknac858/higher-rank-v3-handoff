// Seated spectators in the bowl. One shared alpha-cutout mesh uses several
// shoulder profiles, hairlines and raised arms. Lights stay at the existing
// wristband positions. All motion is computed in the vertex stage.
import * as THREE from 'three';

export function audience(points, uniforms, lite) {
  const atlas = document.createElement('canvas');
  atlas.width = 512;
  atlas.height = 96;
  const ctx = atlas.getContext('2d');
  for (let i=0; i<8; i++) {
    ctx.save();
    ctx.translate(i*64+32,96);
    const width = 17 + i%5;
    const head = -53 - (i*3)%8;
    ctx.lineCap='round';
    ctx.lineJoin='round';
    ctx.strokeStyle='#b0bdde';
    ctx.lineWidth=7;
    ctx.fillStyle='#667599';
    ctx.beginPath();
    ctx.moveTo(-width,0);
    ctx.quadraticCurveTo(-width-2,-42,-8,head+18);
    ctx.lineTo(-5,head+4);
    ctx.lineTo(5,head+4);
    ctx.lineTo(9,head+18);
    ctx.quadraticCurveTo(width+2,-40,width,0);
    ctx.fill();
    if (i===2 || i===5 || i===7) {
      ctx.beginPath();
      ctx.moveTo(11,head+24);
      ctx.lineTo(23,head+6);
      ctx.lineTo(i===2 ? 16 : 26,head-23);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0,head,7+i%3,10+i%2,i%2 ? 0.24 : -0.18,0,Math.PI*2);
    ctx.fill();
    ctx.strokeStyle='#eef6ff';
    ctx.lineWidth=1.75;
    ctx.beginPath();
    ctx.arc(0,head,8,Math.PI,Math.PI*1.76);
    ctx.moveTo(-width,-21);
    ctx.quadraticCurveTo(-width,-36,-9,head+18);
    ctx.stroke();
    ctx.restore();
  }
  const map = new THREE.CanvasTexture(atlas);
  const geo = new THREE.PlaneGeometry(1,1);
  const count = Math.min(lite ? 4300 : 9000, points.length);
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { ...uniforms, silhouettes: { value: map } },
    vertexShader: `
      varying vec2 vUV;
      varying vec3 vLight;
      uniform float uTime, uMotion, uPower, uWaveOn, uWave, uWaveWidth;
      uniform vec3 uWaveColor;
      void main() {
        float id = float(gl_InstanceID);
        float seed = fract(id * .618034);
        float t = uTime * uMotion;
        vec3 base = instanceMatrix[3].xyz;
        float angle = atan(base.x, base.z);
        float pulse = exp(-max(uWaveWidth,1.) * (1.-cos(angle-uWave))) * uWaveOn;
        vec3 p = position;
        float sway = sin(t*(.72+seed) + id*1.37 + .45*sin(.53*t+id));
        // Small local reactions propagate along a seating block, offset per person.
        float response = smoothstep(.57,.94,sin(5.*angle+.91*t+.32*base.y+.65*seed+.48*sin(.31*t)));
        float cheer = response*smoothstep(.22,.8,seed)*uMotion;
        p.x += uv.y*uv.y*(.071+.061*cheer)*sway;
        p.y += uv.y*(pulse*.11 + .021*sin(t*1.5+id)+cheer*(.116+.04*sin(t*4.4+id)));
        vUV = vec2((mod(id,8.)+mix(uv.x, 1.-uv.x, step(.5,seed)))/8.,uv.y);
        vec3 rim = mix(vec3(.045,.12,.4),vec3(.24,.16,.42),.41+.33*sin(6.*angle+base.y));
        vLight = (rim*(.33+.65*seed) + uWaveColor*pulse*.68+vec3(.07,.14,.25)*cheer)*uPower;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D silhouettes;
      varying vec2 vUV;
      varying vec3 vLight;
      void main() {
        vec4 texel = texture2D(silhouettes,vUV);
        if (texel.a < .44) discard;
        gl_FragColor = vec4(vLight*texel.r*texel.r,1.);
      }`,
  });
  const people = new THREE.InstancedMesh(geo,mat,count);
  const matrix = new THREE.Matrix4(), scale = new THREE.Vector3();
  for (let i=0;i<count;i++) {
    const [r,y,a] = points[i];
    const h = 1.08 + (i%9)*.022;
    matrix.makeRotationY(a+Math.PI);
    matrix.scale(scale.set(h*.67,h,1));
    matrix.setPosition((r+.17)*Math.sin(a),y-.04,(r+.17)*Math.cos(a));
    people.setMatrixAt(i,matrix);
  }
  return people;
}
