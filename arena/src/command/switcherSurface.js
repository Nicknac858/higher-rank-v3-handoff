// An injection-moulded switch cap in local key units. The base is seated in
// the black collar. Vertex tint carries the light through the frosted edge.
// All legends live in one atlas, so changing camera buses costs no uploads.
import * as THREE from 'three';

function sheet(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return { ctx: canvas.getContext('2d'), map };
}

const sources = ['1','2','3','4','5','G1','G2','R','S','MV','A','B','K1','K2','CLR','BAR','BLK','AUX'];
function legend({ kind, c }) {
  if (kind === 'trans') return ['CUT','AUTO','MIX','DIP','WIPE','FTB'][c];
  if (kind === 'pad') return ['7','8','9','C','4','5','6','+','1','2','3','–','0','.','IN','GO'][c];
  if (kind === 'fn') return ['M','K','D','FX'][Math.floor(c / 11)] + (1 + c % 11);
  return sources[c];
}

export function lightPipes(keys) {
  const { ctx, map } = sheet(1024, 512);
  const cells = [];
  keys.forEach((key, i) => {
    const col = i % 16, row = Math.floor(i / 16);
    cells.push(col, 7 - row);
    ctx.save();
    ctx.translate(col * 64, row * 64);
    const hot = ctx.createRadialGradient(33, 34, 1, 32, 32, 36);
    hot.addColorStop(0, '#ffffff');
    hot.addColorStop(0.72, '#dadada');
    hot.addColorStop(0.89, '#adadad');
    hot.addColorStop(1, '#ebebeb');
    ctx.fillStyle = hot;
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = '#fcfcfc';
    ctx.lineWidth = 2;
    ctx.strokeRect(6, 6, 52, 52);
    const text = legend(key);
    ctx.fillStyle = '#3f3f3f';
    ctx.font = 'bold ' + (text.length > 2 ? 18 : 26) + 'px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(text, 32, 40, 47);
    ctx.restore();
  });

  const position = [], uv = [], color = [], indices = [];
  const profile = [[0.48,0,0.14],[0.48,0.21,0.46],[0.455,0.265,1.4],[0.415,0.29,0.88]];
  const octagon = [[-0.86,1],[0.86,1],[1,0.86],[1,-0.86],[0.86,-1],[-0.86,-1],[-1,-0.86],[-1,0.86]];
  profile.forEach(([r,h,k],j) => {
    octagon.forEach(([x,z],i) => {
      position.push(x*r,h,z*r);
      color.push(k,k,k);
      uv.push(0.5 + 0.44*x, 0.5 - 0.44*z);
      if (j) {
        const a = (j-1)*8+i, b = (j-1)*8+(i+1)%8;
        indices.push(a,b,a+8,b,b+8,a+8);
      }
    });
  });
  for (let i=1; i<7; i++) indices.push(24,24+i,25+i);
  const g = new THREE.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position', new THREE.Float32BufferAttribute(position,3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color,3));
  g.setAttribute('cell', new THREE.InstancedBufferAttribute(new Float32Array(cells),2));
  g.computeVertexNormals();
  const mat = new THREE.MeshBasicMaterial({ map, vertexColors: true, toneMapped: false });
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute vec2 cell;\n' + shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\n vMapUv = (cell + vMapUv) / vec2(16., 8.);');
  };
  mat.customProgramCacheKey = () => 'switch-cap-atlas-1';
  return new THREE.InstancedMesh(g,mat,keys.length);
}

// Laser-etched divisions, fasteners, index scales, and occlusion in the key
// wells share one physical surface. Millimetres in deck space, +z at the wrist.
export function controlPlate(keys) {
  const w = 1530, h = 470;
  const { ctx: g, map } = sheet(w,h);
  g.translate(w/2,h/2);
  g.fillStyle = '#272d38';
  g.fillRect(-765,-235,w,h);
  for (let y=-234; y<235; y++) {
    g.fillStyle = 'rgba(135,160,190,' + (0.032 + 0.031*Math.sin(y*37.9)) + ')';
    g.fillRect(-765,y,w,1);
  }
  const rect = (x,z,width,height,c) => { g.fillStyle=c; g.fillRect(x,z,width,height); };
  const disc = (x,z,r,c) => { g.fillStyle=c; g.beginPath(); g.arc(x,z,r,0,Math.PI*2); g.fill(); };
  const type = (x,z,t) => {
    g.font='bold 12px monospace';
    g.fillStyle='#c0c8d7';
    g.fillText(t,x,z);
  };
  for (const x of [-737,265,498,736]) {
    rect(x,-222,3,423,'#080b0f');
    rect(x+3,-222,1,423,'#697387');
    for (const z of [-204,182]) {
      disc(x,z,6,'#070912'); disc(x,z,4,'#64718b'); rect(x-3,z-1,6,2,'#070912');
    }
  }
  for (const k of keys) {
    const x=k.x*1000, z=k.z*1000, s=k.s*1000;
    g.shadowColor='#01030a'; g.shadowBlur=6; g.shadowOffsetY=3;
    rect(x-s*0.58,z-s*0.58,s*1.16,s*1.16,'#07090c');
  }
  g.shadowBlur=g.shadowOffsetY=0;
  for (const z of [-103,3]) rect(-726,z,961,2,'#77829c');
  for (let i=0; i<12; i++) {
    const x=-700+i*62;
    disc(x,-185,19,'#10131b');
    for (let j=0;j<=10;j++) {
      const a=j*0.49-2.45;
      rect(x+Math.sin(a)*21,-185-Math.cos(a)*21,2,3,'#afbacc');
    }
    type(x-7,-143,String(i+1).padStart(2,'0'));
  }
  type(52,-185,'HIGHER RANK');
  type(52,-162,'VISION MIXER');
  type(310,-170,'MEMORY');
  type(331,46,'TRANSITION');
  type(540,-60,'MIX    /    EFFECTS');
  for (let i=0;i<=20;i++) {
    const z=10+i*8, w=i%5===0?22:10;
    rect(581-w,z,w,2,'#98a5b9');
    rect(659,z,w,2,'#98a5b9');
    if (!(i%5)) type(691,z+4,String(100-i*5));
  }
  const geo = new THREE.PlaneGeometry(1.53,0.47);
  geo.rotateX(-Math.PI/2);
  const plate = new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    map, color:0xb3bdd8, metalness:0.67, roughness:0.35, envMapIntensity:0.13,
  }));
  plate.position.y=0.0277;
  return plate;
}
