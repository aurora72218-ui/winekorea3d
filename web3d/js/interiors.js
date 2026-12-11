// Interior zones. Each one is built only when first opened (기획서 09: 존별 지연 로딩)
// and placed far from the hub, so hub and zone never draw together.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, box, cyl, at } from './world.js';
import { barrelGeometry } from './hub.js';
import * as T from './textures.js';
import { WINES, SETS, HALLS } from './data.js';

const rnd = T.rand;
let slot = 0;
const nextOrigin = () => new THREE.Vector3(3000 + (slot++) * 400, 0, 0);

function room(w, d, h, { floor, wall, ceil }) {
  const g = new THREE.BoxGeometry(w, h, d);
  const m = new THREE.Mesh(g, [wall, wall, ceil, floor, wall, wall].map(x => { const c = x.clone(); c.side = THREE.BackSide; return c; }));
  m.position.y = h / 2; m.receiveShadow = true;
  return m;
}
function repeatMat(mat, rx, ry) { const m = mat.clone(); if (m.map) { m.map = m.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(rx, ry); } return m; }
function sprite(color = '#fff', opacity = .5, size = 1) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color, transparent: true, opacity, depthWrite: false }));
  s.scale.setScalar(size); return s;
}
function frame(photo, w, h) {
  const g = new THREE.Group();
  g.add(at(box(w + .16, h + .16, .06, std('#1b1b1b', { roughness: .4 })), 0, 0, 0));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: T.photoTexture(photo), toneMapped: false }));
  p.position.z = .035; g.add(p);
  return g;
}
function chairGeo() {
  return mergeGeometries([
    new THREE.BoxGeometry(.46, .06, .46).translate(0, .45, 0), new THREE.BoxGeometry(.46, .5, .05).translate(0, .73, -.21),
    new THREE.BoxGeometry(.04, .45, .04).translate(.2, .22, .2), new THREE.BoxGeometry(.04, .45, .04).translate(-.2, .22, .2),
    new THREE.BoxGeometry(.04, .45, .04).translate(.2, .22, -.2), new THREE.BoxGeometry(.04, .45, .04).translate(-.2, .22, -.2)]);
}
export function bottleGeometry(slim = false) {
  const s = slim ? .8 : 1;
  const pts = [[0, 0], [.037 * s, 0], [.039 * s, .01], [.039 * s, .2], [.034 * s, .235], [.016, .27], [.014, .31], [.016, .315], [.015, .33], [0, .33]];
  return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0] * 2.4, p[1] * 2.4)), 32);
}
export function makeBottle(w) {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: w.glass, roughness: .08, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, transmission: 0 });
  const b = new THREE.Mesh(bottleGeometry(w.slim), glass); b.castShadow = true; g.add(b);
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(.0945 * (w.slim ? .8 : 1), .0945 * (w.slim ? .8 : 1), .26, 32, 1, true),
    new THREE.MeshStandardMaterial({ map: T.labelTexture(w), transparent: true, roughness: .6, alphaTest: .05 }));
  lab.position.y = .27; lab.rotation.y = -Math.PI / 2; g.add(lab);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .15, 16), std(w.cap, { roughness: .35, metalness: .3 }));
  cap.position.y = .735; g.add(cap);
  return g;
}

// ---------------------------------------------------------------- zones
export const ZONES = {
  // ---------- 1-a 해독·미팅 상담카페 ----------
  cafe(world) {
    const o = nextOrigin(), g = new THREE.Group(); g.position.copy(o);
    const W = 16, D = 12, H = 4.4;
    g.add(room(W, D, H, {
      floor: repeatMat(std('#8a5e3a', { map: T.woodTexture('#a0703f', '#6a4424', 10) }), 3, 3),
      wall: std('#efe3cf', { map: T.plasterTexture('#efe3cf') }), ceil: std('#f6efe2'),
    }));
    const wood = std('#7a5232', { map: T.woodTexture('#8a5e3a', '#4a2e18', 6) });
    const cg = chairGeo();
    const chairs = new THREE.InstancedMesh(cg, std('#5c1a2b', { roughness: .6 }), 24); let k = 0;
    const M = new THREE.Matrix4(), q = new THREE.Quaternion();
    const tables = [[-4, -2], [0, -2], [4, -2], [-4, 2.5], [0, 2.5], [4, 2.5]];
    tables.forEach(([x, z]) => {
      g.add(at(cyl(.6, .6, .05, wood, 24), x, .76, z)); g.add(at(cyl(.05, .25, .76, std('#2a2a2a'), 10), x, .38, z));
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; q.setFromEuler(new THREE.Euler(0, -a + Math.PI / 2, 0)); M.compose(new THREE.Vector3(x + Math.cos(a) * .9, 0, z + Math.sin(a) * .9), q, new THREE.Vector3(1, 1, 1)); chairs.setMatrixAt(k++, M); }
      // tea cups
      g.add(at(cyl(.05, .04, .08, std('#ffffff'), 12), x + .2, .83, z));
    });
    chairs.castShadow = true; g.add(chairs);
    // counter with enzyme / mineral jars
    g.add(at(box(6, 1.1, .8, wood), 0, .55, -5.2));
    g.add(at(box(6.2, .06, 1, std('#e8e0d0')), 0, 1.13, -5.2));
    for (let i = 0; i < 9; i++) g.add(at(cyl(.12, .12, .34, new THREE.MeshPhysicalMaterial({ color: ['#e2a33a', '#8fbf5a', '#c84a3a'][i % 3], roughness: .1, transmission: .3 }), 14), -2.4 + i * .6, 1.33, -5.2));
    g.add(at(box(6, 2, .3, wood), 0, 2.6, -5.85));
    const s = T.textPlane('해독 · 미팅 상담카페', .55, { font: '800 90px Pretendard Variable, Malgun Gothic, sans-serif', color: '#f6e4bd' });
    s.position.set(0, 2.9, -5.68); g.add(s);
    // windows with the vineyard view (photo) and wall photos
    const win = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.4), new THREE.MeshBasicMaterial({ map: T.photoTexture('restaurant'), toneMapped: false }));
    win.position.set(W / 2 - .02, 2.1, 0); win.rotation.y = -Math.PI / 2; g.add(win);
    g.add(at(box(.1, 2.6, 7.2, std('#ffffff')), W / 2 - .06, 2.1, 0));
    const f1 = frame('main_front', 1.6, 1.75); f1.position.set(-W / 2 + .05, 2.2, -2); f1.rotation.y = Math.PI / 2; g.add(f1);
    const f2 = frame('grapes', 2.2, 1.5); f2.position.set(-W / 2 + .05, 2.2, 2.4); f2.rotation.y = Math.PI / 2; g.add(f2);
    // plants and pendant lamps
    for (const [x, z] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) { g.add(at(cyl(.35, .28, .6, std('#6a5a4a')), x, .3, z)); const p = new THREE.Mesh(new THREE.IcosahedronGeometry(.7, 1), std('#4f8a34', { flatShading: true })); p.position.set(x, 1.2, z); p.scale.y = 1.4; g.add(p); }
    const bulb = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffcf8a', emissiveIntensity: 2.5 });
    tables.forEach(([x, z]) => { g.add(at(cyl(.005, .005, 1.4, std('#222'), 4), x, H - .7, z)); g.add(at(cyl(.08, .3, .25, std('#2a2a2a', { side: THREE.DoubleSide }), 16), x, H - 1.45, z)); g.add(at(new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), bulb), x, H - 1.5, z)); });
    const amb = new THREE.HemisphereLight('#fff4e0', '#6a4a3a', 1.4); g.add(amb);
    for (const [x, z] of [[-4, 0], [4, 0]]) { const L = new THREE.PointLight('#ffd7a0', 30, 14, 1.5); L.position.set(x, 3.4, z); g.add(L); }
    world.scene.add(g);
    return {
      group: g, origin: o,
      views: { main: { pos: [5.5, 2.6, 5.5], target: [0, 1, -1] }, seat: { pos: [.9, 1.15, 2.5 + .9], target: [0, .9, -2] } },
      limits: { min: 1.5, max: 9 },
      tools: [{ label: '테이블 좌석 뷰', view: 'seat' }, { label: '전체 보기', view: 'main' }],
    };
  },

  // ---------- 1-b 와인 족욕체험장 ----------
  footbath(world) {
    const o = nextOrigin(), g = new THREE.Group(); g.position.copy(o);
    const W = 9, D = 32, H = 5.2;
    const floorM = repeatMat(new THREE.MeshStandardMaterial({ map: T.brickTexture(), roughness: .9 }), 3, 10);
    g.add(room(W, D, H, { floor: floorM, wall: std('#f3f0ea', { map: T.plasterTexture('#f3f0ea') }), ceil: new THREE.MeshStandardMaterial({ color: '#e8f4ff', emissive: '#cfe6ff', emissiveIntensity: .6 }) }));
    // windows left
    const winM = new THREE.MeshStandardMaterial({ map: T.windowTexture(false), roughness: .4 });
    for (let z = -13; z <= 13; z += 3.2) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.2), winM); w.position.set(-W / 2 + .02, 2.2, z); w.rotation.y = Math.PI / 2; g.add(w); }
    // brick wall right
    const bw = new THREE.Mesh(new THREE.PlaneGeometry(D, H), repeatMat(new THREE.MeshStandardMaterial({ map: T.brickTexture() }), 8, 1.4)); bw.position.set(W / 2 - .02, H / 2, 0); bw.rotation.y = -Math.PI / 2; g.add(bw);
    // vine canopy (leaf cards)
    const leafM = new THREE.MeshStandardMaterial({ map: T.leafSprite(), alphaTest: .4, side: THREE.DoubleSide, roughness: .8 });
    const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.2, 1.2), leafM, 1100);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i < 1100; i++) {
      q.setFromEuler(new THREE.Euler(-Math.PI / 2 + (rnd() - .5) * .9, rnd() * 6.28, (rnd() - .5) * .6));
      M.compose(v.set((rnd() - .5) * W, H - .5 - rnd() * .9, (rnd() - .5) * D), q, s.setScalar(.7 + rnd() * .8)); leaves.setMatrixAt(i, M);
    }
    g.add(leaves);
    for (let z = -15; z <= 15; z += 2.5) g.add(at(box(W, .04, .04, std('#6a4a2a')), 0, H - .4, z));
    // footbath troughs with warm wine water
    const waterM = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform float t; varying vec2 vUv;
        void main(){ vec2 p=vUv*vec2(6.,3.); float r = sin(p.x*3.+t*1.7)*sin(p.y*4.-t*1.3)*.5+.5; r += .5*sin(length(vUv-.5)*30.-t*3.);
          vec3 c = mix(vec3(.30,.03,.10), vec3(.62,.12,.22), r*.5); c += pow(max(r-.6,0.),3.)*1.2;
          gl_FragColor = vec4(c,1.); }`,
    });
    const rim = std('#9a6a3a', { map: T.woodTexture('#a8743e', '#6a4424', 4) });
    for (let i = 0; i < 6; i++) {
      const z = -11 + i * 4.4;
      g.add(at(box(2.6, .56, 2.2, rim), 0, .28, z));
      g.add(at(box(2.6, .1, .24, rim), 0, .61, z - .98));
      g.add(at(box(2.6, .1, .24, rim), 0, .61, z + .98));
      g.add(at(box(.24, .1, 1.72, rim), -1.18, .61, z));
      g.add(at(box(.24, .1, 1.72, rim), 1.18, .61, z));
      const water = new THREE.Mesh(new THREE.PlaneGeometry(2.12, 1.72), waterM); water.rotation.x = -Math.PI / 2; water.position.set(0, .59, z); g.add(water);
      for (let k = 0; k < 3; k++) { const st = sprite('#ffffff', .18, 1.6); st.position.set((rnd() - .5) * 1.2, 1 + k * .5, z); st.userData.steam = { base: 1 + k * .5, ph: rnd() * 6 }; g.add(st); }
      // grapes floating
      for (let k = 0; k < 5; k++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(.055, 8, 6), std('#3a1450', { roughness: .3 })), (rnd() - .5) * 1.5, .605, z + (rnd() - .5) * 1.1));
    }
    // benches and barrels with flowers
    const benchM = std('#b98a52', { map: T.woodTexture('#c0915a', '#7a5232', 6) });
    for (const x of [-3.4, 3.4]) { g.add(at(box(.9, .45, D - 4, benchM), x, .45, 0)); }
    const barrelG = barrelGeometry(.45, .7), barrelM = new THREE.MeshStandardMaterial({ map: T.barrelTexture() });
    for (let i = 0; i < 6; i++) for (const x of [-1.9, 1.9]) {
      const b = new THREE.Mesh(barrelG, barrelM); b.position.set(x, .35, -12 + i * 4.6 + (x > 0 ? 1.6 : 0)); g.add(b);
      const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(.2, 1), std(['#e2334a', '#f2a03a', '#ffffff'][i % 3], { flatShading: true })); fl.position.set(x, .78, b.position.z); g.add(fl);
    }
    for (const x of [-4, 4]) for (let z = -14; z <= 14; z += 1.4) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(.26, 1), std(rnd() < .2 ? '#e8556a' : '#4f8a34', { flatShading: true })); p.position.set(x, .98, z); p.scale.y = .8; g.add(p); }
    // globe lamps
    const globeM = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4dc', emissiveIntensity: 1.6 });
    for (let z = -12; z <= 12; z += 8) { g.add(at(new THREE.Mesh(new THREE.SphereGeometry(.35, 20, 14), globeM), 0, H - 1.3, z)); g.add(at(cyl(.01, .01, .9, std('#333'), 4), 0, H - .75, z)); }
    const sign = T.signTexture('와인 족욕 체험', ['1인 7,000원 · 7세 이하 무료', '약 20분 · 10–17시 · 인원 상관없이']);
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshBasicMaterial({ map: sign, toneMapped: false })); sp.position.set(0, 2.6, -D / 2 + .05); g.add(sp);
    const fbPhoto = frame('footbath', 3.4, 2.2); fbPhoto.position.set(W / 2 - .06, 2.2, 0); fbPhoto.rotation.y = -Math.PI / 2; g.add(fbPhoto);
    g.add(new THREE.HemisphereLight('#f4fbff', '#a07850', 2.2));
    const sun = new THREE.DirectionalLight('#fff1d6', 1.6); sun.position.set(-3, 10, 4); g.add(sun, sun.target); sun.target.position.set(0, 0, 0);
    world.scene.add(g);
    return {
      group: g, origin: o,
      views: { main: { pos: [2.6, 1.9, 13.5], target: [0, .8, 2] }, bath: { pos: [1.3, 1.1, -3.6], target: [0, .5, -6.6] } },
      limits: { min: 1, max: 14 },
      tools: [{ label: '족욕탕 가까이', view: 'bath' }, { label: '전체 보기', view: 'main' }],
      update(dt, t) { waterM.uniforms.t.value = t; g.children.forEach(c => { if (c.userData.steam) { const s = c.userData.steam; c.position.y = s.base + ((t * .25 + s.ph) % 1) * 1.2; c.material.opacity = .22 * (1 - ((t * .25 + s.ph) % 1)); } }); },
    };
  },

  // ---------- 1-c 200m U자형 오크통 토굴 ----------
  cellar(world) {
    const o = nextOrigin(), g = new THREE.Group(); g.position.copy(o);
    // U path: 82 m in, a 9 m turn, 82 m back ≈ 192 m (기업개요: 총 약 200m U자형, 1·2·3호 토굴)
    const R = 9, Lg = 82;
    const path = new THREE.CurvePath();
    path.add(new THREE.LineCurve3(new THREE.Vector3(-R, 0, 0), new THREE.Vector3(-R, 0, -Lg)));
    const arcPts = []; for (let i = 0; i <= 24; i++) { const a = Math.PI - i / 24 * Math.PI; arcPts.push(new THREE.Vector3(Math.cos(a) * R, 0, -Lg - Math.sin(a) * R)); }
    path.add(new THREE.CatmullRomCurve3(arcPts));
    path.add(new THREE.LineCurve3(new THREE.Vector3(R, 0, -Lg), new THREE.Vector3(R, 0, 0)));
    const total = path.getLength();
    // arch profile swept along the path
    const prof = []; const rw = 2.9, wallH = 1.3;
    prof.push([-rw, 0], [-rw, wallH]);
    for (let i = 1; i < 16; i++) { const a = Math.PI - i / 16 * Math.PI; prof.push([Math.cos(a) * rw, wallH + Math.sin(a) * rw * .85]); }
    prof.push([rw, wallH], [rw, 0]);
    const segs = 360, pos = [], uv = [], idx = [];
    const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      const u = i / segs, p = path.getPointAt(u), t = path.getTangentAt(u); side.crossVectors(t, up).normalize();
      prof.forEach(([x, y], j) => { pos.push(p.x + side.x * x, y, p.z + side.z * x); uv.push(u * total / 3, j / (prof.length - 1) * 4); });
      if (i < segs) for (let j = 0; j < prof.length - 1; j++) { const a = i * prof.length + j, b = a + prof.length; idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); tg.setIndex(idx); tg.computeVertexNormals();
    const stone = new THREE.MeshStandardMaterial({ map: T.stoneTexture(), roughness: .95, side: THREE.DoubleSide, color: '#c8b8a0' });
    g.add(new THREE.Mesh(tg, stone));
    // floor ribbon
    const fp = [], fi = [], fu = [];
    for (let i = 0; i <= segs; i++) { const u = i / segs, p = path.getPointAt(u), t = path.getTangentAt(u); side.crossVectors(t, up).normalize(); fp.push(p.x - side.x * rw, .01, p.z - side.z * rw, p.x + side.x * rw, .01, p.z + side.z * rw); fu.push(0, u * total / 2, 1, u * total / 2); if (i < segs) { const k = i * 2; fi.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2)); fg.setIndex(fi); fg.computeVertexNormals();
    g.add(new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: T.tileTexture('#5a4a3e', '#4a3c32'), roughness: .7, side: THREE.DoubleSide })));
    // barrels on racks in leg 1 (1호 토굴: 오크통 숙성) — ~100 barrels
    const bG = barrelGeometry(.42, .95); bG.rotateZ(Math.PI / 2); bG.rotateY(Math.PI / 2);
    const barrels = new THREE.InstancedMesh(bG, new THREE.MeshStandardMaterial({ map: T.barrelTexture(), roughness: .7 }), 120);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
    let k = 0;
    for (let z = -4; z > -Lg + 4 && k < 120; z -= 2.6) for (const sx of [-1, 1]) for (const tier of [0, 1]) {
      if (k >= 120) break;
      q.setFromEuler(new THREE.Euler(0, Math.PI / 2, 0));
      M.compose(v.set(-R + sx * 2.1, .45 + tier * .88, z), q, s); barrels.setMatrixAt(k++, M);
    }
    barrels.count = k; g.add(barrels);
    const rackM = std('#a0a0a0', { metalness: .7, roughness: .4 });
    for (const sx of [-1, 1]) for (const y of [.02, .9]) g.add(at(box(.08, .06, Lg - 6, rackM), -R + sx * 2.1 + .3, y, -Lg / 2));
    // bottle racks in leg 3 (병입와인 5만여 병) — bottle ends facing the aisle
    const bottleEnd = new THREE.CylinderGeometry(.04, .04, .05, 8); bottleEnd.rotateZ(Math.PI / 2);
    const nB = 4800; const bottles = new THREE.InstancedMesh(bottleEnd, std('#1a2a14', { roughness: .2, metalness: .3 }), nB);
    const c = new THREE.Color(); k = 0;
    for (let z = -6; z > -Lg + 6 && k < nB; z -= .1) for (const sx of [-1, 1]) for (let r = 0; r < 12 && k < nB; r++) {
      M.makeTranslation(R + sx * 2.55, .3 + r * .1, z); bottles.setMatrixAt(k, M); bottles.setColorAt(k, c.set(rnd() < .7 ? '#2a0a10' : '#3a4a1a')); k++;
    }
    bottles.count = k; g.add(bottles);
    for (const sx of [-1, 1]) g.add(at(box(.3, 1.4, Lg - 10, std('#3a2a20', { map: T.woodTexture('#4a3020', '#2a1a10', 8) })), R + sx * 2.72, .95, -Lg / 2));
    // personal cellars in the turn (와인 개인셀러)
    for (let i = 2; i <= 22; i += 2) {
      const a = Math.PI - i / 24 * Math.PI; const r = R + 2.6;
      const cell = new THREE.Group(); const px = Math.cos(a) * r, pz = -Lg - Math.sin(a) * r;
      cell.position.set(px, 0, pz); cell.rotation.y = Math.atan2(-px, -(pz + Lg));
      cell.add(at(box(1.5, 2, .2, std('#3a2416', { map: T.woodTexture('#4a2e1a', '#2a1a0e', 6) })), 0, 1, 0));
      const plate = T.textPlane(`개인셀러 ${String(i / 2).padStart(2, '0')}`, .14, { font: '700 60px Pretendard Variable, sans-serif', color: '#e6cf98' }); plate.position.set(0, 1.6, .12); cell.add(plate);
      g.add(cell);
    }
    // lamps along the vault + a lantern that follows the visitor
    const bulbM = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffb860', emissiveIntensity: 3 });
    const lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 10, 8), bulbM, 64);
    for (let i = 0; i < 64; i++) { const p = path.getPointAt(i / 63); M.makeTranslation(p.x, wallH + rw * .85 - .25, p.z); lamps.setMatrixAt(i, M); }
    g.add(lamps);
    g.add(new THREE.HemisphereLight('#ffcf9a', '#5a4230', .95));
    const lantern = new THREE.PointLight('#ffc885', 42, 28, 1.3); g.add(lantern);
    const fixed = []; for (const u of [.05, .25, .45, .55, .75, .95]) { const L = new THREE.PointLight('#ffb86a', 26, 20, 1.4); const p = path.getPointAt(u); L.position.set(p.x, 2.8, p.z); g.add(L); fixed.push(L); }
    // signs along the way
    const signs = [
      [.03, '1호 토굴 · 오크통 숙성', ['오크통 100여 개에서 장기 숙성', '토굴 전체 1,200㎡ · 1·2·3호']],
      [.22, '상온 13℃', ['사계절 같은 온도와 습도', '와인이 천천히 익어 갑니다']],
      [.47, '2호 토굴 · 와인 개인셀러', ['나만의 와인을 맡겨 두는 셀러']],
      [.62, '3호 토굴 · 병입 와인 저장', ['병입와인 5만여 병이 잠들어 있어요']],
      [.97, '총 약 200m · U자형 토굴', ['영동군 와인저장 지하토굴 개발활용 (1999)']],
    ];
    signs.forEach(([u, title, lines]) => {
      const p = path.getPointAt(u), t = path.getTangentAt(u);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .9), new THREE.MeshBasicMaterial({ map: T.signTexture(title, lines), toneMapped: false }));
      m.position.set(p.x, 1.9, p.z).addScaledVector(t, 6); m.lookAt(p.x - t.x * 10 + g.position.x, 1.9, p.z - t.z * 10 + g.position.z);
      m.position.y = 2.15; g.add(m);
    });
    world.scene.add(g);
    let walkU = 0, auto = false, closeup = false;
    const z = {
      group: g, origin: o, walk: true, path, total,
      views: { main: { pos: [-R + .01, 1.65, 1.5], target: [-R, 1.5, -6] } },
      limits: { min: .1, max: 6 },
      get u() { return walkU; },
      setU(u) { walkU = THREE.MathUtils.clamp(u, 0, 1); closeup = false; },
      setAuto(on) { auto = on; if (on) closeup = false; },
      get auto() { return auto; },
      setCloseup(on) { closeup = on; if (on) { auto = false; walkU = Math.min(walkU, 0.35); } },
      update(dt) {
        if (z.external) { const p = path.getPointAt(z.extU ?? 0); lantern.position.set(p.x, 2.4, p.z); return; }
        if (auto) { walkU += dt / 95; if (walkU >= 1) { walkU = 1; auto = false; z.onAutoEnd?.(); } z.onProgress?.(walkU); }
        const p = path.getPointAt(walkU), ahead = path.getPointAt(Math.min(1, walkU + .012)), back = walkU > .99 ? path.getPointAt(walkU - .01) : null;
        const dir = (back ? p.clone().sub(back) : ahead.clone().sub(p)).normalize();
        const bob = closeup ? 0 : Math.sin(walkU * total * 2.2) * .03;
        if (closeup) {
          // 오크통 클로즈업 뷰 (기획서 06: 오크통 클로즈업)
          world.camera.position.set(p.x + o.x + 0.5, 1.05, p.z + o.z);
          world.controls.target.set(p.x + o.x - 2.1, 0.9, p.z + o.z - 0.6);
        } else {
          world.camera.position.set(p.x + o.x, 1.65 + bob, p.z + o.z);
          world.controls.target.set(p.x + o.x + dir.x * 4, 1.5, p.z + o.z + dir.z * 4);
        }
        world.camera.lookAt(world.controls.target);
        lantern.position.set(p.x, 2.4, p.z);
      },
    };
    return z;
  },

  // ---------- 1-d 와인갤러리 ----------
  gallery(world, ctx) {
    const o = nextOrigin(), g = new THREE.Group(); g.position.copy(o);
    const W = 24, D = 16, H = 4.4;
    const floor = repeatMat(new THREE.MeshStandardMaterial({ map: T.tileTexture('#4a3c36', '#3e322d'), roughness: .12, metalness: .25 }), 6, 4);
    g.add(room(W, D, H, { floor, wall: std('#2c2624'), ceil: std('#1d1917') }));
    const whiteWall = std('#d8d2c8', { roughness: .85 });
    // display walls with the real photos
    const photos = ['main_front', 'main_panorama2', 'footbath', 'tunnel', 'gallery', 'wedding', 'grapes', 'tasting'];
    g.add(at(box(14, 2.6, .2, whiteWall), -2, 1.9, -D / 2 + .2));
    photos.slice(0, 4).forEach((p, i) => { const f = frame(p, 2.6, 1.7); f.position.set(-7.6 + i * 3.6, 1.95, -D / 2 + .35); g.add(f); });
    const side = at(box(.2, 2.6, 12, whiteWall), -W / 2 + .2, 1.9, 1); g.add(side);
    photos.slice(4).forEach((p, i) => { const f = frame(p, 2.4, 1.6); f.position.set(-W / 2 + .35, 1.95, -3.6 + i * 3); f.rotation.y = Math.PI / 2; g.add(f); });
    // the CEO toast screen (기획서: 와인갤러리 대형 스크린 고정)
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.6), new THREE.MeshBasicMaterial({ map: ctx.toastTexture, toneMapped: false }));
    screen.position.set(W / 2 - .18, 2.2, -1); screen.rotation.y = -Math.PI / 2; g.add(screen);
    g.add(at(box(.15, 3.9, 6.7, std('#111')), W / 2 - .06, 2.2, -1));
    world.clickable(screen, () => ctx.openToast());
    const sLabel = T.textPlane('대표이사님 신년 축배 ▶ 눌러서 크게 보기', .28, { font: '700 64px Pretendard Variable, sans-serif', color: '#e6cf98' });
    sLabel.position.set(W / 2 - .2, .25, -1); sLabel.rotation.y = -Math.PI / 2; g.add(sLabel);
    // pedestals with the eight Château Mani wines
    const pedM = std('#f3f0ea', { roughness: .5 });
    const bottles = [];
    WINES.forEach((w, i) => {
      const a = -Math.PI * .78 + i / (WINES.length - 1) * Math.PI * .56;
      const r = 6.2, x = Math.cos(a + Math.PI / 2) * r + 1.5, z = Math.sin(a + Math.PI / 2) * r - 2.5;
      const ped = at(box(.8, 1.05, .8, pedM), x, .525, z); g.add(ped);
      const b = makeBottle(w); b.position.set(x, 1.05, z); b.userData.base = 1.05; b.rotation.y = rnd() * .6 - .3; g.add(b);
      const name = T.textPlane(w.name.replace('샤토마니 ', ''), .12, { font: '700 54px Pretendard Variable, sans-serif', color: '#3a2a2a' });
      name.position.set(x, .7, z + .41); g.add(name);
      world.clickable(b, () => ctx.showWine(w), (on) => { b.userData.hover = on; });
      bottles.push(b);
      const spot = new THREE.SpotLight('#fff1d8', 18, 7, .32, .6, 1.2); spot.position.set(x, H - .1, z + .4); spot.target = b; g.add(spot);
    });
    // gift sets shelf
    g.add(at(box(5, .9, .9, std('#2a0a14')), -6, .45, 5.5));
    SETS.forEach((s, i) => {
      const bx = box(1, .38, .7, std('#5c1a2b', { roughness: .4 })); at(bx, -7.6 + i * 1.1, 1.1, 5.5); g.add(bx);
      const lab = T.textPlane(s.name, .14, { font: '800 60px Pretendard Variable, sans-serif', color: '#e6cf98' }); lab.position.set(-7.6 + i * 1.1, 1.1, 5.86); g.add(lab);
    });
    const shelfSign = T.textPlane('선물 세트 샤토1~4호', .22, { font: '800 64px Pretendard Variable, sans-serif', color: '#f3e3c0' }); shelfSign.position.set(-6, 1.65, 5.9); g.add(shelfSign);
    // track lights
    const dotM = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4dd', emissiveIntensity: 3 });
    const dots = new THREE.InstancedMesh(new THREE.CylinderGeometry(.06, .06, .04, 10), dotM, 40);
    const M = new THREE.Matrix4(); for (let i = 0; i < 40; i++) { M.makeTranslation(-W / 2 + 1 + (i % 10) * 2.4, H - .03, -D / 2 + 2 + Math.floor(i / 10) * 3.6); dots.setMatrixAt(i, M); }
    g.add(dots);
    g.add(new THREE.HemisphereLight('#fff2e0', '#2a1a14', .75));
    for (const x of [-6, 4]) { const L = new THREE.PointLight('#ffe2b8', 16, 18, 1.4); L.position.set(x, 3.6, -2); g.add(L); }
    world.scene.add(g);
    return {
      group: g, origin: o, bloom: false,
      views: { main: { pos: [1.5, 2.1, 6.8], target: [1.5, 1.25, -2.5] }, screen: { pos: [5.4, 2.1, -1], target: [W / 2, 2.1, -1] }, wall: { pos: [-2, 1.95, 1.2], target: [-2, 1.95, -D / 2] } },
      limits: { min: 1, max: 12 },
      tools: [{ label: '와인 진열', view: 'main' }, { label: '사진 갤러리', view: 'wall' }, { label: '축배 스크린', view: 'screen' }],
      update(dt, t) { bottles.forEach((b, i) => { const tgt = b.userData.base + (b.userData.hover ? .12 : 0); b.position.y += (tgt - b.position.y) * Math.min(1, dt * 8); b.rotation.y += dt * (b.userData.hover ? 1.2 : .12); }); },
    };
  },

  // ---------- 2-a 객실 ----------
  room(world) {
    const o = nextOrigin(), g = new THREE.Group(); g.position.copy(o);
    const W = 14, D = 8, H = 3;
    g.add(room(W, D, H, { floor: repeatMat(std('#a07850', { map: T.woodTexture('#b08458', '#7a5232', 12) }), 3, 2), wall: std('#f3ebde', { map: T.plasterTexture('#f2e8d8') }), ceil: std('#faf6ef') }));
    const fabric = std('#f7f4ee', { roughness: .95 }), wine = std('#6a1a30', { roughness: .9 }), wood = std('#6a4a30', { map: T.woodTexture('#7a5232', '#4a2e18', 6) });
    // bedroom (west half)
    g.add(at(box(2.4, .5, 2.2, wood), -4.5, .25, -1.6));
    g.add(at(box(2.3, .3, 2.1, fabric), -4.5, .62, -1.6));
    g.add(at(box(2.32, .06, .9, wine), -4.5, .79, -.95));
    g.add(at(box(2.4, 1.2, .12, wood), -4.5, .9, -2.75));
    for (const x of [-5.1, -3.9]) g.add(at(box(.7, .2, .4, fabric), x, .85, -2.4));
    for (const x of [-6.2, -2.8]) { g.add(at(box(.5, .5, .45, wood), x, .25, -2.4)); g.add(at(cyl(.1, .14, .35, std('#e6d7b8'), 12), x, .7, -2.4)); g.add(at(cyl(.2, .26, .3, std('#fff3dc', { emissive: '#ffd59a', emissiveIntensity: 1.2 }), 16), x, 1, -2.4)); }
    // window with château view (photo)
    const view = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.6), new THREE.MeshBasicMaterial({ map: T.photoTexture('main_panorama2'), toneMapped: false }));
    view.position.set(-4.5, 1.7, -D / 2 + .02); g.add(view);
    g.add(at(box(3.2, .1, .2, std('#fff')), -4.5, .88, -D / 2 + .1));
    for (const x of [-6.4, -2.6]) g.add(at(box(.5, 2.4, .1, std('#c9b090')), x, 1.6, -D / 2 + .15));
    // living (east half)
    g.add(at(box(2.8, .45, .9, std('#5c1a2b', { roughness: .9 })), 4, .22, 1.4));
    g.add(at(box(2.8, .7, .25, std('#5c1a2b', { roughness: .9 })), 4, .6, 1.8));
    g.add(at(box(1.4, .4, .7, wood), 4, .2, 0));
    const glassM = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: .05, transmission: .9, transparent: true, opacity: .5 });
    for (const x of [3.7, 4.3]) { g.add(at(cyl(.035, .03, .12, glassM, 12), x, .5, 0)); g.add(at(cyl(.03, .025, .04, std('#6a0a1e'), 12), x, .47, 0)); }
    const b = makeBottle(WINES[0]); b.position.set(4, .4, -.15); b.scale.setScalar(.8); g.add(b);
    g.add(at(box(2.6, 1.4, .08, std('#111', { roughness: .2 })), 4, 1.5, -D / 2 + .06));
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.4), std('#c9b28a')); rug.rotation.x = -Math.PI / 2; rug.position.set(4, .01, .4); g.add(rug);
    const art = frame('grapes', 1.4, 1); art.position.set(W / 2 - .05, 1.6, 0); art.rotation.y = -Math.PI / 2; g.add(art);
    g.add(new THREE.HemisphereLight('#fff6e8', '#8a6a4a', 1.5));
    const L = new THREE.PointLight('#ffe0b0', 16, 14, 1.5); L.position.set(0, 2.6, 0); g.add(L);
    const sunL = new THREE.DirectionalLight('#fff1d6', 1.2); sunL.position.set(-4, 3, -6); g.add(sunL, sunL.target); sunL.target.position.set(-4, 0, 0);
    world.scene.add(g);
    return {
      group: g, origin: o,
      views: { main: { pos: [-1.5, 1.7, 3.3], target: [-4.5, .8, -1.8] }, bed: { pos: [-1.5, 1.7, 3.3], target: [-4.5, .8, -1.8] }, living: { pos: [6.4, 1.6, 3.4], target: [4, .6, 0] } },
      limits: { min: .5, max: 6 },
      tools: [{ label: '침실 뷰', view: 'bed' }, { label: '거실 뷰', view: 'living' }],
      note: '객실 타입·객실 수는 현장 확인 후 추가됩니다',
    };
  },

  // ---------- 2-b 사우나 ----------
  sauna(world) {
    const o = nextOrigin(), g = new THREE.Group(); g.position.copy(o);
    const W = 7, D = 6, H = 3;
    const wood = std('#c0905a', { map: T.woodTexture('#c8985e', '#8a5a34', 14) });
    g.add(room(W, D, H, { floor: wood, wall: wood, ceil: wood }));
    const bench = std('#d8a868', { map: T.woodTexture('#dcae70', '#9a6a3a', 6) });
    g.add(at(box(W - .4, .45, 1, bench), 0, .45, -D / 2 + .7));
    g.add(at(box(W - .4, .45, 1, bench), 0, 1.0, -D / 2 + .5 - .3));
    g.add(at(box(2.4, .45, 1, bench), -W / 2 + 1.5, .45, 0));
    // stove with glowing stones
    g.add(at(box(.9, .8, .7, std('#2a2a2a', { metalness: .6, roughness: .4 })), W / 2 - .9, .4, 1.5));
    const stones = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.1, 0), new THREE.MeshStandardMaterial({ color: '#5a4a44', emissive: '#ff5a1a', emissiveIntensity: .8, flatShading: true }), 30);
    const M = new THREE.Matrix4(); for (let i = 0; i < 30; i++) { M.makeTranslation(W / 2 - .9 + (rnd() - .5) * .6, .85 + rnd() * .12, 1.5 + (rnd() - .5) * .45); stones.setMatrixAt(i, M); } g.add(stones);
    g.add(at(cyl(.18, .15, .25, std('#9a6a3a', { map: T.barrelTexture() }), 14), W / 2 - 1.8, .13, 1.6));
    const sign = T.signTexture('사우나 · 힐링', ['하루를 마무리하는 따뜻한 쉼', '운영 시간은 현장 확인 후 안내'], { bg: '#3a2416' });
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .9), new THREE.MeshBasicMaterial({ map: sign, toneMapped: false })); sp.position.set(0, 2.1, D / 2 - .04); sp.rotation.y = Math.PI; g.add(sp);
    const steam = []; for (let i = 0; i < 6; i++) { const s = sprite('#fff', .15, 1.4); s.position.set(W / 2 - .9 + (rnd() - .5) * .6, 1.2, 1.5); s.userData.ph = rnd(); g.add(s); steam.push(s); }
    g.add(new THREE.HemisphereLight('#ffcf9a', '#6a3a1a', 1));
    const L = new THREE.PointLight('#ff9a50', 20, 10, 1.4); L.position.set(0, 2.5, 0); g.add(L);
    world.scene.add(g);
    return {
      group: g, origin: o, bloom: true,
      views: { main: { pos: [-1.5, 1.6, 2.2], target: [.6, .9, -1] } },
      limits: { min: .5, max: 4 },
      update(dt, t) { steam.forEach(s => { const k = (t * .3 + s.userData.ph) % 1; s.position.y = 1 + k * 1.6; s.material.opacity = .2 * (1 - k); }); },
    };
  },

  // ---------- 3 아카데미 강의장 (좌석 배치 전환) ----------
  hall(world) {
    const o = nextOrigin(), g = new THREE.Group(); g.position.copy(o);
    const DIMS = { L: [26, 18], M: [18, 13], S: [11, 9] };
    const H = 4.2;
    const roomMesh = room(1, 1, H, { floor: std('#8a6a4a', { map: T.woodTexture('#9a7a58', '#6a4a30', 16) }), wall: std('#ece6dc', { map: T.plasterTexture('#ece6dc') }), ceil: std('#f4f0ea') });
    g.add(roomMesh);
    const stage = box(1, .35, 2.6, std('#3a2a22')); g.add(stage);
    const screenTex = T.signTexture('WINE KOREA ACADEMY', ['와인마스타 · 대표 강연 · CEO 특별 패키지', '강의 60분 → 투어 30분 → 족욕·시음 30분']);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 2.6), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false })); g.add(screen);
    const lectern = box(.7, 1.1, .5, std('#5c1a2b')); g.add(lectern);
    const MAXC = 132;
    const chairs = new THREE.InstancedMesh(chairGeo(), std('#5c1a2b', { roughness: .6 }), MAXC);
    const desks = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, .05, .5).translate(0, .74, 0), std('#c9b08a', { roughness: .5 }), 70);
    const deskLegs = new THREE.InstancedMesh(new THREE.BoxGeometry(1.2, .7, .04).translate(0, .37, .2), std('#555'), 70);
    const rounds = new THREE.InstancedMesh(new THREE.CylinderGeometry(.75, .75, .05, 24).translate(0, .74, 0), std('#f4f0e8'), 24);
    const roundLegs = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .3, .74, 10).translate(0, .37, 0), std('#444'), 24);
    chairs.castShadow = true; g.add(chairs, desks, deskLegs, rounds, roundLegs);
    g.add(new THREE.HemisphereLight('#ffffff', '#8a7a6a', 1.6));
    const L1 = new THREE.PointLight('#fff2dc', 40, 30, 1.2); L1.position.set(0, 3.8, 0); g.add(L1);
    const panelM = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffffff', emissiveIntensity: 1.0 });
    const panelG = new THREE.PlaneGeometry(1.2, 1.2); panelG.rotateX(Math.PI / 2);
    const panels = new THREE.InstancedMesh(panelG, panelM, 30); g.add(panels);
    world.scene.add(g);

    const st = { hall: 'L', layout: 'lecture', people: 60 };
    const cur = [], tgt = [], deskT = [], roundT = [];
    for (let i = 0; i < MAXC; i++) { cur.push({ x: 0, z: 0, r: 0, s: 0 }); tgt.push({ x: 0, z: 0, r: 0, s: 0 }); }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    function layout() {
      const [W, D] = DIMS[st.hall];
      roomMesh.scale.set(W, 1, D);
      stage.scale.set(W * .5, 1, 1); stage.position.set(0, .175, -D / 2 + 1.3);
      screen.position.set(0, 2.5, -D / 2 + .05); screen.scale.setScalar(Math.min(1, W / 12));
      lectern.position.set(W * .18, .9, -D / 2 + 1.6);
      let k = 0; for (let x = -W / 2 + 2; x < W / 2 - 1; x += 3) for (let z = -D / 2 + 2; z < D / 2 - 1; z += 3) { M.makeTranslation(x, H - .03, z); panels.setMatrixAt(k++, M); } panels.count = k; panels.instanceMatrix.needsUpdate = true;
      const n = Math.min(st.people, MAXC);
      const x0 = -W / 2 + 1.4, x1 = W / 2 - 1.4, z0 = -D / 2 + 3.4, z1 = D / 2 - 1;
      const seats = [];
      deskT.length = 0; roundT.length = 0;
      if (st.layout === 'lecture') { // 강의식: desks for two, rows facing the stage
        const cols = Math.max(1, Math.floor((x1 - x0 + .2) / 1.5)), rowsMax = Math.max(1, Math.floor((z1 - z0) / 1.25));
        for (let r = 0; r < rowsMax && seats.length < n; r++) for (let c = 0; c < cols && seats.length < n; c++) {
          const cx = x0 + .65 + c * 1.5 + (c >= cols / 2 ? .5 : 0) - .25, cz = z0 + r * 1.25;
          if (cx > x1) continue;
          deskT.push([cx, cz]);
          for (const dx of [-.33, .33]) if (seats.length < n) seats.push([cx + dx, cz + .5, 0]);
        }
      } else if (st.layout === 'theater') { // 극장식: chairs only, gentle arc
        const per = Math.max(1, Math.floor((x1 - x0) / .62));
        for (let r = 0; seats.length < n && r < 40; r++) for (let c = 0; c < per && seats.length < n; c++) {
          const x = x0 + .3 + c * .62 + (c >= per / 2 ? .6 : 0) - .3; if (x > x1) continue;
          const z = z0 - .6 + r * .95 + Math.pow((x / (W / 2)), 2) * -.6;
          if (z > z1) break; seats.push([x, z, Math.atan2(x, (D / 2 + 4)) * .6]);
        }
      } else { // 그룹식: round tables of 6
        const cols = Math.max(1, Math.floor((x1 - x0) / 2.9)), rowsMax = Math.max(1, Math.floor((z1 - z0 + .6) / 2.9));
        for (let r = 0; r < rowsMax && seats.length < n; r++) for (let c = 0; c < cols && seats.length < n; c++) {
          const tx = x0 + 1.4 + c * 2.9, tz = z0 + .6 + r * 2.9; roundT.push([tx, tz]);
          for (let i = 0; i < 6 && seats.length < n; i++) { const a = i / 6 * Math.PI * 2; seats.push([tx + Math.cos(a) * 1.1, tz + Math.sin(a) * 1.1, -a - Math.PI / 2]); }
        }
      }
      st.fit = seats.length;
      for (let i = 0; i < MAXC; i++) { const s = seats[i]; if (s) { tgt[i].x = s[0]; tgt[i].z = s[1]; tgt[i].r = s[2]; tgt[i].s = 1; } else { tgt[i].s = 0; } }
      desks.count = deskLegs.count = deskT.length; deskT.forEach(([x, z], i) => { M.makeTranslation(x, 0, z); desks.setMatrixAt(i, M); deskLegs.setMatrixAt(i, M); });
      rounds.count = roundLegs.count = roundT.length; roundT.forEach(([x, z], i) => { M.makeTranslation(x, 0, z); rounds.setMatrixAt(i, M); roundLegs.setMatrixAt(i, M); });
      [desks, deskLegs, rounds, roundLegs].forEach(m => m.instanceMatrix.needsUpdate = true);
      z.onLayout?.(st);
    }
    const z = {
      group: g, origin: o, state: st, DIMS,
      views: { main: { pos: [0, 3.1, 8.2], target: [0, 1.1, -4.5] }, top: { pos: [0, 22, 3], target: [0, 0, 0] }, stage: { pos: [0, 1.7, -4], target: [0, 1, 8] } },
      limits: { min: 2, max: 34 },
      set(p) { Object.assign(st, p); layout(); },
      update(dt) {
        for (let i = 0; i < MAXC; i++) {
          const c = cur[i], t = tgt[i], k = Math.min(1, dt * (4 + (i % 7)));
          c.x += (t.x - c.x) * k; c.z += (t.z - c.z) * k; c.r += (t.r - c.r) * k; c.s += (t.s - c.s) * k;
          q.setFromEuler(new THREE.Euler(0, c.r, 0)); M.compose(v.set(c.x, 0, c.z), q, sc.setScalar(Math.max(.001, c.s))); chairs.setMatrixAt(i, M);
        }
        chairs.instanceMatrix.needsUpdate = true;
      },
    };
    layout();
    return z;
  },
};
