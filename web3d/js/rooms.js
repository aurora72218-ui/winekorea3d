// Walk-through rooms (MR style). Every room: { group, origin, bounds, spawn, doors[], blockers[], update?, tools? }
// Real photos are used wherever a photo of that place exists (backdrops, murals, framed panels).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, box, cyl, at } from './world.js';
import { ZONES, makeBottle } from './interiors.js';
import { barrelGeometry, buildVineyard, gardenTable } from './hub.js';
import * as T from './textures.js';
import { WINES, SETS, RESTAURANT, TRAIN, COMPANY } from './data.js';
import { ROOMS, BUILDINGS } from './tour.js';

const rnd = T.rand;
let slot = 0;
const origin = () => new THREE.Vector3(20000 + (slot++) * 600, 0, 0);
const won = n => n.toLocaleString('ko-KR') + '원';

// ---------- real photo textures: cleaned version first (text removed), original as fallback ----------
const photoCache = new Map();
const CLEAN = new Set(['footbath', 'gallery', 'garden_panorama', 'grapes', 'main_front', 'main_panorama2', 'restaurant', 'soap', 'tasting', 'train', 'wedding', 'tunnel']);
export function photo(name) {
  if (photoCache.has(name)) return photoCache.get(name);
  const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const img = new Image();
  img.onload = () => { t.image = img; t.needsUpdate = true; t.userData.aspect = img.width / img.height; t.userData.onload?.forEach(f => f(t)); };
  img.onerror = () => { if (!img.dataset.fallback) { img.dataset.fallback = 1; img.src = `assets/photos/${name}.jpg`; } };
  img.src = CLEAN.has(name) ? `assets/photos/clean/${name}.jpg` : `assets/photos/${name}.jpg`;
  if (!CLEAN.has(name)) img.dataset.fallback = 1;
  t.userData.onload = [];
  photoCache.set(name, t); return t;
}
function whenLoaded(t, f) { if (t.image) f(t); else t.userData.onload.push(f); }

// flat photo panel (fits its height, width follows the photo aspect once loaded)
export function photoPanel(name, h, { frame = true, lit = true, maxW = null } = {}) {
  const g = new THREE.Group();
  const t = photo(name);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, toneMapped: false, color: lit ? '#ffffff' : '#d8d8d8' }));
  g.add(m);
  let fr = null;
  if (frame) { fr = new THREE.Mesh(new THREE.BoxGeometry(1, 1, .06), std('#1a1412', { roughness: .4 })); fr.position.z = -.035; g.add(fr); }
  const fit = (tx) => { let w = h * (tx.userData.aspect || 1.5), hh = h; if (maxW && w > maxW) { w = maxW; hh = w / (tx.userData.aspect || 1.5); } m.scale.set(w, hh, 1); fr?.scale.set(w + .14, hh + .14, 1); };
  fit({ userData: { aspect: 1.45 } }); whenLoaded(t, fit);
  return g;
}

// curved photo backdrop (matte painting) with soft top/side fades so it melts into the 3D scene
function fadeMask(top = .12, side = .06, bottom = 0) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d');
  const v = g.createLinearGradient(0, 0, 0, 256); v.addColorStop(0, '#000'); v.addColorStop(top, '#fff'); v.addColorStop(1 - bottom - 1e-3, '#fff'); v.addColorStop(1, bottom ? '#000' : '#fff');
  g.fillStyle = v; g.fillRect(0, 0, 256, 256);
  g.globalCompositeOperation = 'multiply';
  const h = g.createLinearGradient(0, 0, 256, 0); h.addColorStop(0, '#000'); h.addColorStop(side, '#fff'); h.addColorStop(1 - side, '#fff'); h.addColorStop(1, '#000');
  g.fillStyle = h; g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
export function photoBackdrop(name, { radius = 30, height = 18, y = -1, arc = null, top = .1, side = .06 } = {}) {
  const t = photo(name);
  const mat = new THREE.MeshBasicMaterial({ map: t, toneMapped: false, side: THREE.BackSide, transparent: true, alphaMap: fadeMask(top, side), depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  mesh.renderOrder = 5; // after far rings/sky so they never paint over the photo
  const build = (tx) => {
    const a = arc ?? (tx.userData.aspect || 2) * height / radius;
    const g = new THREE.CylinderGeometry(radius, radius, height, 64, 1, true, Math.PI - a / 2, a);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); // seen from inside: un-mirror
    g.translate(0, y + height / 2, 0);
    mesh.geometry.dispose(); mesh.geometry = g;
  };
  build({ userData: { aspect: 2 } }); whenLoaded(t, build);
  return mesh;
}

// ---------- doors: real doors between spaces (reference: "실제 문과 통로로 걸어 다니며") ----------
const WALL = { S: { ry: Math.PI, into: [0, -1] }, N: { ry: 0, into: [0, 1] }, E: { ry: -Math.PI / 2, into: [-1, 0] }, W: { ry: Math.PI / 2, into: [1, 0] } };
function signTex(label, sub, color) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 300; const g = c.getContext('2d');
  g.fillStyle = 'rgba(18,8,12,.92)'; g.beginPath(); g.roundRect(6, 6, 1012, 288, 40); g.fill();
  g.strokeStyle = '#c9a45c'; g.lineWidth = 6; g.stroke();
  g.fillStyle = color; g.beginPath(); g.roundRect(34, 40, 18, 220, 9); g.fill();
  g.fillStyle = '#f7f1e8'; g.font = '800 92px Pretendard Variable, Malgun Gothic, sans-serif'; g.textBaseline = 'middle';
  g.fillText(label, 84, sub ? 120 : 150);
  if (sub) { g.fillStyle = '#e6cf98'; g.font = '600 50px Pretendard Variable, Malgun Gothic, sans-serif'; g.fillText(sub, 86, 222); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function makeDoor(ctx, room, { to, x, z, wall = 'S', label, sub = '', kind = 'door', color = '#c9a45c', w = 1.8, h = 2.6 }) {
  const W = WALL[wall];
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = W.ry;
  const frameM = std(kind === 'arch' ? '#8a7a66' : '#2a1d16', { roughness: .5, metalness: kind === 'glass' ? .6 : .1 });
  const brass = std('#c9a45c', { metalness: .9, roughness: .3 });
  const leafM = kind === 'glass' ? new THREE.MeshPhysicalMaterial({ color: '#2a3036', roughness: .08, metalness: .3, transmission: .2, transparent: true, opacity: .75 })
    : kind === 'train' ? std('#9a1a6e', { roughness: .35 }) : std('#5a3a24', { map: T.woodTexture('#6a4428', '#3a2414', 6), roughness: .6 });
  if (kind === 'gate') { // free-standing garden gate
    g.add(at(box(.25, h + .4, .25, std('#6a5a48')), -w / 2 - .15, (h + .4) / 2, 0), at(box(.25, h + .4, .25, std('#6a5a48')), w / 2 + .15, (h + .4) / 2, 0));
    const arch = new THREE.Mesh(new THREE.TorusGeometry(w / 2 + .15, .11, 8, 24, Math.PI), std('#6a5a48')); arch.position.y = h + .4; g.add(arch);
    const vines = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.16, 0), std('#4f8a34', { flatShading: true }), 40);
    const M = new THREE.Matrix4(); for (let i = 0; i < 40; i++) { const a = i / 39 * Math.PI; M.makeTranslation(Math.cos(a) * (w / 2 + .15) + (rnd() - .5) * .1, h + .4 + Math.sin(a) * (w / 2 + .15), (rnd() - .5) * .2); vines.setMatrixAt(i, M); } g.add(vines);
  } else {
    g.add(at(box(.18, h + .2, .3, frameM), -w / 2 - .09, (h + .2) / 2, 0), at(box(.18, h + .2, .3, frameM), w / 2 + .09, (h + .2) / 2, 0), at(box(w + .36, .2, .3, frameM), 0, h + .1, 0));
    if (kind === 'arch') { const a = new THREE.Mesh(new THREE.TorusGeometry(w / 2 + .09, .12, 8, 24, Math.PI), frameM); a.position.y = h; g.add(a); }
  }
  // two door leaves that swing open on the way through
  const leaves = [];
  if (kind !== 'gate') for (const s of [-1, 1]) {
    const pivot = new THREE.Group(); pivot.position.set(s * w / 2, 0, 0);
    const leaf = box(w / 2 - .02, h, .06, leafM); leaf.position.set(-s * (w / 4), h / 2, 0); pivot.add(leaf);
    const knob = at(cyl(.025, .025, .5, brass, 8), -s * (w / 2 - .14), h * .45, .06); pivot.add(knob);
    g.add(pivot); leaves.push({ pivot, s });
  }
  // light spill + floor arrow so doors read as "go here"
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: kind === 'gate' ? 0 : .18, depthWrite: false }));
  glow.position.set(0, h / 2, -.05); g.add(glow);
  const arrow = new THREE.Mesh(new THREE.CircleGeometry(.5, 3), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .75, depthWrite: false }));
  arrow.rotation.x = -Math.PI / 2; arrow.rotation.z = Math.PI / 2; arrow.position.set(0, .03, 1.2); arrow.scale.set(.6, 1, 1); g.add(arrow);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.9, .56), new THREE.MeshBasicMaterial({ map: signTex(label, sub, color), transparent: true, toneMapped: false }));
  sign.position.set(0, h + (kind === 'gate' || kind === 'arch' ? 1.55 : .65), .2); g.add(sign);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(w + .6, h + 1.4, 1.2), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = (h + 1) / 2; g.add(hit);
  room.group.add(g);
  const d = { to, x, z, wall, into: W.into, g, leaves, label, open: 0, arrow };
  ctx.world.clickable(hit, () => ctx.go(to, room.id), on => { sign.scale.setScalar(on ? 1.08 : 1); glow.material.opacity = on ? .35 : (kind === 'gate' ? 0 : .18); });
  room.doors.push(d);
  return d;
}
function animateDoors(room, dt, t) {
  for (const d of room.doors) {
    d.open += ((d.opening ? 1 : 0) - d.open) * Math.min(1, dt * 4);
    d.leaves.forEach(({ pivot, s }) => pivot.rotation.y = s * d.open * 1.35);
    d.arrow.material.opacity = .45 + .35 * Math.sin(t * 3);
  }
}

// little pulsing info spot: click → caption card
function infoSpot(ctx, room, pos, title, text) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(.09, 16, 12), new THREE.MeshBasicMaterial({ color: '#ffd28a', toneMapped: false }));
  const ring = new THREE.Mesh(new THREE.RingGeometry(.13, .17, 32), new THREE.MeshBasicMaterial({ color: '#ffd28a', transparent: true, side: THREE.DoubleSide, toneMapped: false }));
  const g = new THREE.Group(); g.position.set(...pos); g.add(m, ring); room.group.add(g);
  const hit = new THREE.Mesh(new THREE.SphereGeometry(.35), new THREE.MeshBasicMaterial({ visible: false })); g.add(hit);
  ctx.world.clickable(hit, () => ctx.info(title, text));
  room.spots.push({ g, ring });
}

function base(id) {
  const room = { id, meta: ROOMS[id], group: new THREE.Group(), origin: origin(), doors: [], spots: [], blockers: [], bounds: [-5, 5, -5, 5], spawn: [0, 0, 0] };
  room.group.position.copy(room.origin);
  return room;
}
function shell(room, W, D, H, { floor, wall, ceil }) {
  const g = new THREE.BoxGeometry(W, H, D);
  const mats = [wall, wall, ceil, floor, wall, wall].map(m => { const c = m.clone(); c.side = THREE.BackSide; return c; });
  const m = new THREE.Mesh(g, mats); m.position.y = H / 2; m.receiveShadow = true; room.group.add(m); return m;
}
function rep(mat, rx, ry) { const m = mat.clone(); if (m.map) { m.map = m.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(rx, ry); } return m; }
function finish(room, extraUpdate) {
  const inner = room.update;
  room.update = (dt, t) => { inner?.(dt, t); extraUpdate?.(dt, t); animateDoors(room, dt, t); room.spots.forEach(s => { s.ring.scale.setScalar(1 + .25 * Math.sin(t * 3)); s.ring.lookAt(s.ring.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, 1))); }); };
  return room;
}
const B = id => BUILDINGS.find(b => b.id === id);

// wrap an existing interior zone (interiors.js) as a walkable room
function wrapZone(id, ctx) {
  const z = ZONES[id](ctx.world, { toastTexture: ctx.toastTexture, openToast: ctx.openToast, showWine: ctx.showWine });
  const room = base(id);
  room.group = z.group; room.origin = z.origin; room.zone = z; room.update = z.update;
  return room;
}

// ======================================================================= rooms
export const BUILD = {
  // ---------------- 00 정원: real château panorama + one door per building ----------------
  garden(ctx) {
    const room = base('garden'); const g = room.group; ctx.world.scene.add(g);
    room.outdoor = true;
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(140, 64), new THREE.MeshStandardMaterial({ map: T.grassTexture(), roughness: 1, color: '#e2edcf' }));
    lawn.material.map.repeat.set(60, 60); lawn.rotation.x = -Math.PI / 2; lawn.receiveShadow = true; g.add(lawn);
    // far forest ring all around, then the real château panorama in front
    const hills = document.createElement('canvas'); hills.width = 2048; hills.height = 256; const hg = hills.getContext('2d');
    hg.fillStyle = '#2f5a26'; hg.beginPath(); hg.moveTo(0, 256);
    for (let x = 0; x <= 2048; x += 16) hg.lineTo(x, 70 + Math.sin(x * .006) * 30 + Math.sin(x * .021) * 14 + Math.sin(x * .05) * 6);
    hg.lineTo(2048, 256); hg.fill();
    for (let i = 0; i < 2600; i++) { const x = rnd() * 2048, y = 90 + rnd() * 166; hg.fillStyle = ['#24501f', '#3a6e2c', '#4d8636', '#2f6128'][i % 4]; hg.beginPath(); hg.arc(x, y, 3 + rnd() * 6, 0, 6.28); hg.fill(); }
    const ht = new THREE.CanvasTexture(hills); ht.colorSpace = THREE.SRGBColorSpace;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(95, 95, 26, 64, 1, true), new THREE.MeshBasicMaterial({ map: ht, transparent: true, side: THREE.BackSide, toneMapped: false, color: '#c8d8c0' }));
    ring.position.y = 11; ring.renderOrder = 1; g.add(ring);
    // the real château photo (text removed) stands where the château is; its building base sits on our horizon
    g.add(photoBackdrop('main_panorama2', { radius: 62, height: 42, y: -12.6, top: .02, side: .07 }));
    // stone path, lamps, barrels with flowers (3D foreground that leads into the photo)
    const stone = new THREE.MeshStandardMaterial({ map: T.tileTexture('#cfc7b8', '#bdb4a3'), roughness: .9 }); stone.map = stone.map.clone(); stone.map.repeat.set(2, 14); stone.map.needsUpdate = true;
    const path = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 44), stone); path.rotation.x = -Math.PI / 2; path.position.set(0, .02, -14); path.receiveShadow = true; g.add(path);
    const bulb = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffcf8a', emissiveIntensity: 1.2 });
    const barrelG = barrelGeometry(.45, .75), barrelM = new THREE.MeshStandardMaterial({ map: T.barrelTexture() });
    for (let z = -2; z >= -30; z -= 7) for (const x of [-2.9, 2.9]) {
      g.add(at(cyl(.05, .07, 3, std('#222'), 8), x, 1.5, z), at(new THREE.Mesh(new THREE.SphereGeometry(.18, 12, 8), bulb), x, 3.05, z));
      const b = new THREE.Mesh(barrelG, barrelM); b.position.set(x * 1.25, .37, z - 3.5); b.castShadow = true; g.add(b);
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(.36, 1), std(['#e2334a', '#f6f0e8', '#f29a3a'][Math.abs(z) % 3], { flatShading: true })); f.position.set(x * 1.25, .95, z - 3.5); g.add(f);
    }
    // a few young trees like the photo
    for (const [x, z] of [[-9, -6], [9, -7], [-13, 3], [13, 2], [-7, -18], [8, -19]]) {
      g.add(at(cyl(.08, .12, 2.6, std('#5a4030'), 6), x, 1.3, z));
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), std('#6aa845', { flatShading: true })); c.position.set(x, 3.2, z); c.scale.y = 1.2; c.castShadow = true; g.add(c);
    }
    // building doors (gates) around the visitor — each opens only its own category building
    const gates = [
      { b: 'A', to: 'gallery', ang: 0, d: 15, kind: 'arch' },
      { b: 'B', to: 'footbath', ang: 38, d: 13 },
      { b: 'D', to: 'hall', ang: 72, d: 12 },
      { b: 'C', to: 'room', ang: -40, d: 13 },
      { b: 'E', to: 'vineyard', ang: -76, d: 12 },
      { b: 'F', to: 'platform', ang: 150, d: 11 },
    ];
    for (const q of gates) {
      const a = q.ang * Math.PI / 180, x = Math.sin(a) * q.d, z = -Math.cos(a) * q.d + 6;
      const bd = B(q.b);
      const d = makeDoor(ctx, room, { to: q.to, x, z, wall: 'N', label: `${bd.icon} ${bd.name}`, sub: bd.rooms.map(r => ROOMS[r].title.split('·')[0].trim()).join(' · '), kind: q.kind || 'gate', color: bd.color, w: q.kind === 'arch' ? 2.4 : 1.9, h: q.kind === 'arch' ? 3.2 : 2.5 });
      d.g.rotation.y = Math.atan2(-x, 8 - z); // face the visitor
      d.building = q.b;
    }
    infoSpot(ctx, room, [-2.4, 1.6, -6], '샤토마니 본관', '1996년 설립 · 영동 포도농민 300여 명이 주주인 국내 최대 와이너리. 담쟁이 본관 정면 아치 문은 와인갤러리로 이어져요.');
    infoSpot(ctx, room, [3.4, 1.4, 1], '테루아', '추풍령·민주지산·마니산이 감싼 고산 분지. 낮과 밤의 기온 차가 10℃ 이상이라 전국 최고 당도의 포도가 자라요.');
    room.bounds = [-16, 16, -14, 14]; room.spawn = [0, 8, 0]; room.pitch = -0.02;
    return finish(room);
  },

  // ---------------- 01 본관 · 와인동 ----------------
  gallery(ctx) {
    const room = wrapZone('gallery', ctx);
    // the real gallery photo as a wall mural behind the visitor
    const mural = photoPanel('gallery', 3.6, { maxW: 11 }); mural.position.set(-4.5, 2.05, 7.88); mural.rotation.y = Math.PI; room.group.add(mural);
    makeDoor(ctx, room, { to: 'garden', x: 7.5, z: 8, wall: 'S', label: '정원으로', sub: '본관 정문', kind: 'arch' });
    makeDoor(ctx, room, { to: 'tasting', x: 9, z: -8, wall: 'N', label: '개인셀러 · 시음', sub: '와인동 2', kind: 'door', color: '#8c1d3f' });
    infoSpot(ctx, room, [11.6, 4.25, -1], '신년 축배 영상', '회장님이 와인을 따라 주며 "2027년에도 와인코리아와 함께 성공하세요" — 스크린을 누르면 소리와 함께 크게 볼 수 있어요.');
    room.bounds = [-10.8, 10.8, -6.8, 7.2]; room.spawn = [7.5, 6, 0];
    room.blockers = WINES.map((w, i) => { const a = -Math.PI * .78 + i / (WINES.length - 1) * Math.PI * .56; return { x: Math.cos(a + Math.PI / 2) * 6.2 + 1.5, z: Math.sin(a + Math.PI / 2) * 6.2 - 2.5, r: .75 }; });
    return finish(room);
  },
  tasting(ctx) {
    const room = base('tasting'); const g = room.group; ctx.world.scene.add(g);
    const W = 14, D = 10, H = 3.6;
    shell(room, W, D, H, { floor: rep(new THREE.MeshStandardMaterial({ map: T.tileTexture('#4a3c32', '#3e322a'), roughness: .3, metalness: .1 }), 5, 4), wall: std('#3a2a22', { map: T.brickTexture(), color: '#9a8a80' }), ceil: std('#20160f') });
    const wood = std('#5a3820', { map: T.woodTexture('#6a4428', '#3a2414', 8) });
    // tasting bar with Château Mani bottles and silver tasting cups
    g.add(at(box(6, 1.05, .9, wood), 0, .52, -2.4), at(box(6.2, .06, 1.05, std('#e8dfd0', { roughness: .3 })), 0, 1.08, -2.4));
    WINES.slice(0, 6).forEach((w, i) => { const b = makeBottle(w); b.position.set(-2.2 + i * .88, 1.11, -2.55); b.scale.setScalar(.9); g.add(b); });
    const silver = std('#d8d8d8', { metalness: .95, roughness: .18 });
    for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.09, .06, .05, 20), silver); c.position.set(-2 + i * .8, 1.14, -2.05); g.add(c); g.add(at(new THREE.Mesh(new THREE.TorusGeometry(.03, .008, 6, 12), silver), -1.88 + i * .8, 1.15, -2.05)); }
    // personal cellar lockers (와인 개인셀러) along the west wall
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
      const lk = box(1, .95, .45, std('#4a2e1a', { map: T.woodTexture('#5a3820', '#2a1a0e', 4) })); lk.position.set(-W / 2 + .25, .5 + r * 1, -3.8 + c * 1.1); g.add(lk);
      const pl = T.textPlane(`${String(r * 6 + c + 1).padStart(2, '0')}`, .12, { font: '700 60px Pretendard Variable, sans-serif', color: '#e6cf98' }); pl.position.set(-W / 2 + .49, .7 + r * 1, -3.8 + c * 1.1); pl.rotation.y = Math.PI / 2; g.add(pl);
    }
    const lt = T.textPlane('와인 개인셀러', .3, { font: '800 80px Pretendard Variable, sans-serif', color: '#f3e3c0' }); lt.position.set(-W / 2 + .5, 3.25, -1); lt.rotation.y = Math.PI / 2; g.add(lt);
    // gift-set shelves (와인상품관)
    g.add(at(box(.5, 2.4, 5, wood), W / 2 - .3, 1.2, -1));
    SETS.forEach((s, i) => { const bx = box(.36, .42, .9, std('#5c1a2b', { roughness: .4 })); bx.position.set(W / 2 - .35, .6 + (i % 2) * .7, -2.6 + Math.floor(i / 2) * 1.6 + (i % 2) * .4); g.add(bx); });
    const st = T.textPlane('선물세트 샤토1~4호 · 55,000~60,000원', .22, { font: '700 60px Pretendard Variable, sans-serif', color: '#e6cf98' }); st.position.set(W / 2 - .56, 2.65, -1); st.rotation.y = -Math.PI / 2; g.add(st);
    // real photos
    const p1 = photoPanel('tasting', 1.7); p1.position.set(-3.6, 2, -D / 2 + .05); g.add(p1);
    const p2 = photoPanel('main_front', 1.9); p2.position.set(3.9, 2, -D / 2 + .05); g.add(p2);
    const bulb = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffbf70', emissiveIntensity: 2.2 });
    for (let x = -4; x <= 4; x += 2) { g.add(at(cyl(.005, .005, .8, std('#111'), 4), x, H - .4, -2.4), at(new THREE.Mesh(new THREE.SphereGeometry(.1, 12, 8), bulb), x, H - .85, -2.4)); }
    g.add(new THREE.HemisphereLight('#ffe0b8', '#3a2418', 1.1));
    for (const x of [-3, 3]) { const L = new THREE.PointLight('#ffcf90', 22, 14, 1.4); L.position.set(x, 3, -1); g.add(L); }
    makeDoor(ctx, room, { to: 'gallery', x: -4, z: D / 2, wall: 'S', label: '와인갤러리', sub: '와인동 1' });
    makeDoor(ctx, room, { to: 'cellar', x: 0, z: -D / 2, wall: 'N', label: '200m 오크통 토굴', sub: '와인동 3 · 13℃', kind: 'arch', color: '#c9a45c', w: 2, h: 2.6 });
    infoSpot(ctx, room, [0, 1.5, -1.9], '와인 시음잔 7,000원', '전통 시음잔을 사면 샤토마니 와인을 자유롭게 시음할 수 있어요. 9–17시.');
    room.bounds = [-6.3, 6.3, -1.6, 4.4]; room.spawn = [-4, 3.2, 0];
    return finish(room);
  },
  cellar(ctx) {
    const room = wrapZone('cellar', ctx); const z = room.zone;
    z.external = true;
    room.rail = true; room.railLength = z.total; room.railPoint = u => z.path.getPointAt(u); room.railTangent = u => z.path.getTangentAt(Math.min(.999, Math.max(.001, u)));
    room.onRail = u => { z.extU = u; ctx.onRail?.(u, z.total); };
    // the real barrel photo at the apex of the U and as framed panels on the way
    const apex = z.path.getPointAt(.5);
    const pnl = photoPanel('tunnel', 2.2); pnl.position.set(apex.x, 1.75, apex.z - 2.8); room.group.add(pnl);
    const p2 = photoPanel('tunnel', 1.3); const q = z.path.getPointAt(.12); p2.position.set(q.x + 2.75, 2.2, q.z); p2.rotation.y = -Math.PI / 2; room.group.add(p2);
    const d1 = makeDoor(ctx, room, { to: 'tasting', x: -9, z: 1.6, wall: 'S', label: '시음 · 개인셀러', sub: '와인동 2', kind: 'arch', w: 2, h: 2.4 });
    const d2 = makeDoor(ctx, room, { to: 'garden', x: 9, z: 1.6, wall: 'S', label: '토굴 출구 · 정원', sub: '본관 밖으로', kind: 'arch', w: 2, h: 2.4 });
    d1.railU = 0; d2.railU = 1;
    room.spawn = [-9, 0, 0]; room.eye = 1.62;
    return finish(room);
  },

  // ---------------- 02 온실 · 체험·식음동 ----------------
  footbath(ctx) {
    const room = wrapZone('footbath', ctx);
    // the real footbath photo continues the corridor at the far end
    const back = photoPanel('footbath', 5.0, { frame: false, maxW: 8.9 }); back.position.set(0, 2.55, -15.88); room.group.add(back);
    makeDoor(ctx, room, { to: 'garden', x: -2.4, z: 16, wall: 'S', label: '정원으로', sub: '온실 입구', kind: 'glass' });
    makeDoor(ctx, room, { to: 'restaurant', x: 4.5, z: -9, wall: 'E', label: '온실 레스토랑', sub: '체험·식음동 2', kind: 'glass', color: '#3f7a2c' });
    infoSpot(ctx, room, [1.5, 1.2, 2.2], '와인 족욕 7,000원', '따뜻한 와인 족욕물에 20분. 7세 이하 무료, 인원 제한 없이 10–17시.');
    room.bounds = [-2.9, 2.9, -14.8, 15.2]; room.spawn = [-2.4, 14, 0];
    room.blockers = [0, 1, 2, 3, 4, 5].map(i => ({ x: 0, z: -11 + i * 4.4, r: 1.45 }));
    return finish(room);
  },
  restaurant(ctx) {
    const room = base('restaurant'); const g = room.group; ctx.world.scene.add(g);
    const W = 18, D = 16, H = 5;
    shell(room, W, D, H, { floor: rep(std('#9a6a40', { map: T.woodTexture('#a8743e', '#6a4424', 10) }), 4, 4), wall: std('#f2f2ee'), ceil: new THREE.MeshStandardMaterial({ color: '#e8f4ff', emissive: '#d8ecff', emissiveIntensity: .7 }) });
    // real restaurant photo on the wall you face when you come in (continues the vine-covered hall)
    const back = photoPanel('restaurant', 4.8, { frame: false, maxW: 9 }); back.position.set(W / 2 - .06, 2.45, -2.6); back.rotation.y = -Math.PI / 2; g.add(back);
    const back2 = photoPanel('restaurant', 3.2, { maxW: 6 }); back2.position.set(0, 2.2, -D / 2 + .06); g.add(back2);
    // glass roof frame + vine canopy
    for (let x = -W / 2; x <= W / 2; x += 2) g.add(at(box(.08, .08, D, std('#dcdcdc', { metalness: .5 })), x, H - .15, 0));
    const leaves = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.2, 1.2), new THREE.MeshStandardMaterial({ map: T.leafSprite(), alphaTest: .4, side: THREE.DoubleSide }), 750);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i < 750; i++) { q.setFromEuler(new THREE.Euler(-Math.PI / 2 + (rnd() - .5) * .7, rnd() * 6, 0)); M.compose(v.set((rnd() - .5) * W, H - .3 - rnd() * .45, (rnd() - .5) * D), q, s.setScalar(.6 + rnd() * .6)); leaves.setMatrixAt(i, M); }
    g.add(leaves);
    // picnic tables (like the photo) and round tables with red parasols
    const wood = std('#8a5e3a', { map: T.woodTexture('#9a6a40', '#5e3a1f', 6) });
    for (const [x, z] of [[-5, 2], [-5, -2.5], [0, 2], [0, -2.5], [5, 2], [5, -2.5]]) {
      g.add(at(box(2.2, .08, .9, wood), x, .78, z), at(box(2.2, .06, .3, wood), x, .45, z + .7), at(box(2.2, .06, .3, wood), x, .45, z - .7));
      for (const dx of [-.9, .9]) g.add(at(box(.08, .78, .8, wood), x + dx, .39, z));
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(.04, .03, .12, 12), new THREE.MeshPhysicalMaterial({ color: '#fff', transmission: .9, transparent: true, opacity: .5 })); gl.position.set(x + .4, .88, z); g.add(gl);
      g.add(at(cyl(.035, .025, .05, std('#6a0a1e'), 12), x + .4, .86, z));
      room.blockers.push({ x, z, r: 1.2 });
    }
    for (const [x, z] of [[-7, 5.5], [7, 5.5]]) { const t = gardenTable('#c8343c'); t.position.set(x, 0, z); g.add(t); room.blockers.push({ x, z, r: 1.6 }); }
    // menu board
    const c = document.createElement('canvas'); c.width = 600; c.height = 820; const mg = c.getContext('2d');
    mg.fillStyle = '#1d140f'; mg.fillRect(0, 0, 600, 820); mg.strokeStyle = '#c9a45c'; mg.lineWidth = 8; mg.strokeRect(14, 14, 572, 792);
    mg.fillStyle = '#e6cf98'; mg.font = '800 48px Pretendard Variable, sans-serif'; mg.textAlign = 'center'; mg.fillText('MENU · 식사메뉴', 300, 92);
    mg.font = '600 30px Pretendard Variable, sans-serif'; mg.textAlign = 'left';
    RESTAURANT.forEach(([n, p], i) => { mg.fillStyle = '#f7f1e8'; mg.fillText(n, 46, 170 + i * 66); mg.fillStyle = '#e6cf98'; mg.textAlign = 'right'; mg.fillText(won(p), 556, 170 + i * 66); mg.textAlign = 'left'; });
    const mt = new THREE.CanvasTexture(c); mt.colorSpace = THREE.SRGBColorSpace;
    const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.05), new THREE.MeshBasicMaterial({ map: mt, toneMapped: false })); menu.position.set(-W / 2 + .05, 1.7, -3); menu.rotation.y = Math.PI / 2; g.add(menu);
    g.add(new THREE.HemisphereLight('#f4fbff', '#a07850', 2));
    const sun = new THREE.DirectionalLight('#fff1d6', 1.4); sun.position.set(-3, 10, 4); g.add(sun, sun.target);
    makeDoor(ctx, room, { to: 'footbath', x: -W / 2, z: 5, wall: 'W', label: '와인 족욕장', sub: '체험·식음동 1', kind: 'glass' });
    makeDoor(ctx, room, { to: 'cafe', x: W / 2, z: 5, wall: 'E', label: '상담카페 · 미팅', sub: '체험·식음동 3', kind: 'glass', color: '#3f7a2c' });
    infoSpot(ctx, room, [0, 1.3, -.2], '온실 레스토랑', '삼겹살·훈제오리 + 글라스 와인 20,000원. 단체 80명 이상 뷔페, 피로연·돌잔치 예약 ☎ 043-744-3211.');
    room.bounds = [-8.4, 8.4, -7.4, 7.4]; room.spawn = [-7, 5, -Math.PI / 2];
    return finish(room);
  },
  cafe(ctx) {
    const room = wrapZone('cafe', ctx);
    makeDoor(ctx, room, { to: 'restaurant', x: -5, z: 6, wall: 'S', label: '온실 레스토랑', sub: '체험·식음동 2', kind: 'glass' });
    makeDoor(ctx, room, { to: 'workshop', x: -8, z: -4.4, wall: 'W', label: '체험 공방', sub: '뱅쇼 · 천연비누', color: '#3f7a2c' });
    infoSpot(ctx, room, [0, 1.6, -4.8], '효소·미네랄 상담', '편하게 앉아 상담과 미팅을 할 수 있어요. 예약은 상단 [투어·대관 예약] → 상담카페 미팅.');
    room.bounds = [-7.4, 7.4, -4.4, 5.4]; room.spawn = [-5, 4.2, 0];
    room.blockers = [[-4, -2], [0, -2], [4, -2], [-4, 2.5], [0, 2.5], [4, 2.5]].map(([x, z]) => ({ x, z, r: 1.25 }));
    return finish(room);
  },
  workshop(ctx) {
    const room = base('workshop'); const g = room.group; ctx.world.scene.add(g);
    const W = 11, D = 9, H = 3.3;
    shell(room, W, D, H, { floor: rep(std('#a07850', { map: T.woodTexture('#b08458', '#7a5232', 10) }), 3, 3), wall: std('#f1e6d2', { map: T.plasterTexture('#f1e6d2') }), ceil: std('#faf6ef') });
    const wood = std('#8a5e3a', { map: T.woodTexture('#9a6a40', '#5e3a1f', 6) });
    for (const z of [-1.5, 1.5]) { g.add(at(box(5, .08, 1.3, wood), 0, .9, z)); for (const x of [-2.3, 2.3]) g.add(at(box(.1, .9, 1.2, wood), x, .45, z)); room.blockers.push({ x: -1.5, z, r: 1 }, { x: 1.5, z, r: 1 }); }
    // soap bars, oil bottles, vin chaud pot with fruit and steam
    const soapC = ['#f4efe2', '#e9d7b8', '#cfe3c8', '#f2d2d8'];
    for (let i = 0; i < 10; i++) g.add(at(box(.24, .08, .16, std(soapC[i % 4], { roughness: .7 })), -2 + i * .45, .98, -1.5));
    for (let i = 0; i < 5; i++) g.add(at(cyl(.06, .06, .22, new THREE.MeshPhysicalMaterial({ color: '#e8c050', transmission: .5, roughness: .1 }), 12), -1.6 + i * .8, 1.05, -1.1));
    g.add(at(cyl(.45, .38, .5, std('#6a6a6a', { metalness: .8, roughness: .3 }), 24), 1.3, 1.19, 1.5));
    g.add(at(cyl(.4, .4, .02, std('#5a0a1e', { roughness: .15 }), 24), 1.3, 1.42, 1.5));
    for (let i = 0; i < 6; i++) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(.08, 10, 8), std(['#f29a3a', '#e9d24a', '#c8342c'][i % 3])), 1.1 + (i % 3) * .2, 1.45, 1.4 + Math.floor(i / 3) * .2));
    for (let i = 0; i < 4; i++) g.add(at(cyl(.01, .01, .4, std('#7a4a2a'), 6), -1 + i * .3, .98, 1.7));
    const photoS = photoPanel('soap', 1.6); photoS.position.set(-2.4, 1.9, -D / 2 + .05); g.add(photoS);
    const photoT = photoPanel('tasting', 1.6); photoT.position.set(2.4, 1.9, -D / 2 + .05); g.add(photoT);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshBasicMaterial({ map: T.signTexture('체험 공방', ['뱅쇼 만들기 35,000원 · 40–50분', '천연비누 5,000원 · 패브리즈 10,000원']), toneMapped: false }));
    sign.position.set(W / 2 - .05, 1.9, 0); sign.rotation.y = -Math.PI / 2; g.add(sign);
    g.add(new THREE.HemisphereLight('#fff6e8', '#8a6a4a', 1.6));
    const L = new THREE.PointLight('#ffe0b0', 20, 14, 1.4); L.position.set(0, 2.9, 0); g.add(L);
    makeDoor(ctx, room, { to: 'cafe', x: -3.2, z: D / 2, wall: 'S', label: '상담카페', sub: '체험·식음동 3' });
    makeDoor(ctx, room, { to: 'garden', x: 3.2, z: D / 2, wall: 'S', label: '정원으로', sub: '체험·식음동 출구', kind: 'glass' });
    infoSpot(ctx, room, [1.3, 1.9, 1.5], '뱅쇼(Vin Chaud)', '사과·오렌지·레몬을 레드와인에 넣고 약불에 15분, 생강·설탕·시나몬을 넣고 5분 더. 따뜻한 와인이라는 뜻이에요.');
    room.bounds = [-5, 5, -3.9, 3.9]; room.spawn = [-3.2, 3, 0];
    return finish(room, (dt, t) => {});
  },

  // ---------------- 03 스테이 · 힐링동 ----------------
  room(ctx) {
    const room = wrapZone('room', ctx);
    makeDoor(ctx, room, { to: 'garden', x: 1.2, z: 4, wall: 'S', label: '정원으로', sub: '스테이동 출구' });
    makeDoor(ctx, room, { to: 'sauna', x: 7, z: 2.4, wall: 'E', label: '힐링 사우나', sub: '스테이동 2', color: '#5b3a70' });
    infoSpot(ctx, room, [-4.5, 1.7, -3.8], '창밖 풍경', '게스트하우스 창으로 담쟁이 본관이 보여요. 객실 타입·요금은 현장 확인 후 반영됩니다.');
    room.bounds = [-6.5, 6.5, -3.4, 3.5]; room.spawn = [1.2, 2.6, 0];
    room.blockers = [{ x: -4.5, z: -1.6, r: 1.5 }, { x: 4, z: 1.4, r: 1.3 }, { x: 4, z: 0, r: .8 }];
    return finish(room);
  },
  sauna(ctx) {
    const room = wrapZone('sauna', ctx);
    makeDoor(ctx, room, { to: 'room', x: -2.3, z: 3, wall: 'S', label: '객실', sub: '스테이동 1', w: 1.2, h: 2.2 });
    makeDoor(ctx, room, { to: 'garden', x: -3.5, z: -.9, wall: 'W', label: '정원으로', sub: '스테이동 출구', w: 1.2, h: 2.2 });
    room.bounds = [-3, 3, -1.3, 2.4]; room.spawn = [-2.3, 1.6, 0];
    return finish(room);
  },

  // ---------------- 04 아카데미동 ----------------
  hall(ctx) {
    const room = wrapZone('hall', ctx); const z = room.zone;
    const door = makeDoor(ctx, room, { to: 'garden', x: 0, z: 0, wall: 'S', label: '정원으로', sub: '아카데미동 출구' });
    const place = () => { const [W, D] = z.DIMS[z.state.hall]; door.g.position.set(W / 2 - 1.8, 0, D / 2); door.x = W / 2 - 1.8; door.z = D / 2; room.bounds = [-W / 2 + .6, W / 2 - .6, -D / 2 + 2.8, D / 2 - .5]; room.spawn = [W / 2 - 1.8, D / 2 - 1.4, 0.35]; };
    const prev = z.onLayout; z.onLayout = s => { prev?.(s); place(); };
    place();
    return finish(room);
  },

  // ---------------- 05 포도밭 · 예식 가든 ----------------
  vineyard(ctx) {
    const room = base('vineyard'); const g = room.group; ctx.world.scene.add(g); room.outdoor = true;
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(120, 48), new THREE.MeshStandardMaterial({ map: T.grassTexture(), roughness: 1, color: '#e2edcf' })); lawn.material.map.repeat.set(50, 50); lawn.rotation.x = -Math.PI / 2; g.add(lawn);
    const hills = new THREE.Mesh(new THREE.CylinderGeometry(90, 90, 30, 48, 1, true), new THREE.MeshBasicMaterial({ map: (() => { const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const h = c.getContext('2d'); h.fillStyle = '#35602a'; h.beginPath(); h.moveTo(0, 256); for (let x = 0; x <= 2048; x += 16) h.lineTo(x, 60 + Math.sin(x * .008) * 40 + Math.sin(x * .03) * 12); h.lineTo(2048, 256); h.fill(); for (let i = 0; i < 2500; i++) { h.fillStyle = ['#24501f', '#3a6e2c', '#4d8636'][i % 3]; h.beginPath(); h.arc(rnd() * 2048, 90 + rnd() * 166, 3 + rnd() * 6, 0, 6.28); h.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(), side: THREE.BackSide, transparent: true, toneMapped: false, color: '#cddcc4' }));
    hills.position.y = 13; g.add(hills);
    const vine = buildVineyard(); vine.group.position.set(0, 0, -36); vine.group.rotation.y = Math.PI / 2; g.add(vine.group); room.vine = vine;
    room.update = (dt, t) => vine.update(dt, t);
    // real photo board at the entrance
    const board = photoPanel('grapes', 1.5); board.position.set(-4.2, 1.6, -3.2); board.rotation.y = .35; g.add(board);
    g.add(at(box(.1, 1.4, .1, std('#5a4030')), -4.2, .7, -3.25));
    const s = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.2), new THREE.MeshBasicMaterial({ map: T.signTexture('포도따기 체험', ['매년 8월 · 1인 6,000원', '1인 2kg 박스 증정']), toneMapped: false }));
    s.position.set(4, 1.5, -3.2); s.rotation.y = -.35; g.add(s); g.add(at(box(.1, 1, .1, std('#5a4030')), 4, .5, -3.25));
    makeDoor(ctx, room, { to: 'garden', x: -6, z: 7, wall: 'S', label: '정원으로', sub: '본관 앞', kind: 'gate' });
    makeDoor(ctx, room, { to: 'wedding', x: 6, z: 7, wall: 'S', label: '야외 예식 가든', sub: '포도밭·예식 2', kind: 'gate', color: '#56702a' });
    room.bounds = [-20, 20, -62, 8]; room.spawn = [0, 5, 0];
    room.tools = 'season';
    return finish(room);
  },
  wedding(ctx) {
    const room = base('wedding'); const g = room.group; ctx.world.scene.add(g); room.outdoor = true;
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(120, 48), new THREE.MeshStandardMaterial({ map: T.grassTexture(), roughness: 1, color: '#e2edcf' })); lawn.material.map.repeat.set(50, 50); lawn.rotation.x = -Math.PI / 2; g.add(lawn);
    // the real wedding photo surrounds the ceremony area
    g.add(photoBackdrop('wedding', { radius: 26, height: 18, y: -2.2, top: .05, side: .08 }));
    // 3D foreground matching the photo: white chairs, aisle, oak-barrel flower arch
    const chairG = mergeGeometries([new THREE.BoxGeometry(.46, .05, .46).translate(0, .45, 0), new THREE.BoxGeometry(.46, .55, .05).translate(0, .75, -.21), new THREE.BoxGeometry(.04, .45, .04).translate(.2, .22, .2), new THREE.BoxGeometry(.04, .45, .04).translate(-.2, .22, .2), new THREE.BoxGeometry(.04, .45, .04).translate(.2, .22, -.2), new THREE.BoxGeometry(.04, .45, .04).translate(-.2, .22, -.2)]);
    const chairs = new THREE.InstancedMesh(chairG, std('#f7f7f3'), 72); const M = new THREE.Matrix4(); let k = 0;
    for (let r = 0; r < 6; r++) for (let c = 0; c < 12; c++) { const x = (c - 5.5) * .62 + (c >= 6 ? .9 : -.9); M.makeRotationY(Math.PI); M.setPosition(x, 0, -2 - r * .95); chairs.setMatrixAt(k++, M); }
    chairs.castShadow = true; g.add(chairs);
    const runner = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 8), std('#f3f0ea')); runner.rotation.x = -Math.PI / 2; runner.position.set(0, .02, -5.4); g.add(runner);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.5, .1, 8, 30, Math.PI), std('#ffffff')); arch.position.set(0, 1.1, -9.6); g.add(arch);
    const fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.2, 0), std('#ffffff'), 50); const c = new THREE.Color();
    for (let i = 0; i < 50; i++) { const a = i / 49 * Math.PI; M.makeTranslation(Math.cos(a) * 1.5, 1.1 + Math.sin(a) * 1.5, -9.6); fl.setMatrixAt(i, M); fl.setColorAt(i, c.set(i % 3 ? '#f7c6d4' : '#ffffff')); } g.add(fl);
    const barrelG = barrelGeometry(.4, .7), barrelM = new THREE.MeshStandardMaterial({ map: T.barrelTexture() });
    for (const x of [-1.6, 1.6]) { const b = new THREE.Mesh(barrelG, barrelM); b.position.set(x, .35, -9.6); g.add(b); }
    makeDoor(ctx, room, { to: 'vineyard', x: -5, z: 4, wall: 'S', label: '포도밭', sub: '포도밭·예식 1', kind: 'gate' });
    makeDoor(ctx, room, { to: 'garden', x: 5, z: 4, wall: 'S', label: '정원으로', sub: '본관 앞', kind: 'gate' });
    infoSpot(ctx, room, [0, 1.3, -1.4], '와이너리 예식', '야외·실내 예식 선택, 레스토랑 피로연까지. 대관료 무료 · 상담 ☎ 043-744-3211.');
    room.bounds = [-8, 8, -9, 3.5]; room.spawn = [0, 2.6, 0];
    room.blockers = [{ x: -2.6, z: -4.4, r: 2.3 }, { x: 2.6, z: -4.4, r: 2.3 }];
    return finish(room);
  },

  // ---------------- 06 국악와인열차 ----------------
  platform(ctx) {
    const room = base('platform'); const g = room.group; ctx.world.scene.add(g); room.outdoor = true;
    const ground = new THREE.Mesh(new THREE.CircleGeometry(150, 48), new THREE.MeshStandardMaterial({ map: T.grassTexture(), roughness: 1, color: '#d8e4c4' })); ground.material.map.repeat.set(60, 60); ground.rotation.x = -Math.PI / 2; g.add(ground);
    g.add(at(box(80, .9, 6, std('#c9c3b8', { map: T.tileTexture('#cfc8bc', '#c2bbaf') })), 0, .45, 2));
    g.add(at(box(80, .06, .35, std('#e8c440')), 0, .93, -.75));
    for (const zz of [-3.2, -1.8]) g.add(at(box(80, .16, .12, std('#777', { metalness: .8, roughness: .3 })), 0, .25, zz));
    const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(.3, .12, 2.6), std('#5a4636'), 130); const M = new THREE.Matrix4();
    for (let i = 0; i < 130; i++) { M.makeTranslation(-40 + i * .62, .1, -2.5); sleepers.setMatrixAt(i, M); } g.add(sleepers);
    // the train: purple → magenta livery like the real 국악와인열차
    for (let i = 0; i < 4; i++) {
      const isLoco = i === 0;
      const body = new THREE.Mesh(new RoundedBoxGeometry(19, 3.6, 3.1, 4, .5), [std('#9a1a6e'), std('#9a1a6e'), std('#2a2a2e'), std('#222'), new THREE.MeshStandardMaterial({ map: T.trainTexture(isLoco, i), roughness: .35 }), new THREE.MeshStandardMaterial({ map: T.trainTexture(isLoco, i), roughness: .35 })]);
      body.position.set(-24 + i * 20, 2.35, -2.5); g.add(body);
    }
    const carDoor = makeDoor(ctx, room, { to: 'car1', x: -2, z: -.9, wall: 'N', label: '1호차 탑승', sub: '가족·연인 개별룸', kind: 'train', color: '#a3195b', w: 1.3, h: 2.3 });
    carDoor.g.position.y = .95;
    // canopy and signs
    for (let x = -30; x <= 30; x += 10) g.add(at(cyl(.12, .12, 3.6, std('#5c1a2b'), 8), x, 2.7, 4.6));
    g.add(at(box(70, .25, 3.6, std('#5c1a2b')), 0, 4.55, 3.4));
    const sign = T.textPlane('국악와인열차 · 영동역 ⇄ 서울역', .6, { font: '800 100px Pretendard Variable, Malgun Gothic, sans-serif', color: '#ffe8b0', bg: '#5c1a2b', pad: 30 }); sign.position.set(0, 3.95, 4.6); sign.rotation.y = Math.PI; g.add(sign);
    // real train photo poster + route & timetable board
    const poster = photoPanel('train', 2); poster.position.set(-7, 2.2, 5.4); poster.rotation.y = Math.PI; g.add(poster);
    const c = document.createElement('canvas'); c.width = 900; c.height = 600; const tg = c.getContext('2d');
    tg.fillStyle = '#1d0f16'; tg.fillRect(0, 0, 900, 600); tg.strokeStyle = '#c9a45c'; tg.lineWidth = 8; tg.strokeRect(12, 12, 876, 576);
    tg.fillStyle = '#e6cf98'; tg.font = '800 44px Pretendard Variable, sans-serif'; tg.fillText('국악와인열차 당일 일정', 40, 76);
    tg.font = '600 28px Pretendard Variable, sans-serif';
    TRAIN.day.forEach((d, i) => { tg.fillStyle = '#e6cf98'; tg.fillText(d.t, 40, 140 + i * 70); tg.fillStyle = '#f7f1e8'; tg.fillText(`${d.place} · ${d.what}`.slice(0, 34), 150, 140 + i * 70); });
    const tt = new THREE.CanvasTexture(c); tt.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(3, 2), new THREE.MeshBasicMaterial({ map: tt, toneMapped: false })); board.position.set(7, 2.2, 5.4); board.rotation.y = Math.PI; g.add(board);
    makeDoor(ctx, room, { to: 'garden', x: 14, z: 5, wall: 'S', label: '정원으로', sub: '연계버스 10분', kind: 'gate' });
    infoSpot(ctx, room, [3, 1.9, 1.2], '노선', '서울 08:30 → 영등포 · 수원 · 평택 · 대전 → 영동 10:40 → 연계버스로 와인코리아. 오후 난계국악체험촌 · 옥계폭포.');
    room.bounds = [-30, 30, .2, 4.4]; room.spawn = [13, 4, 1.25]; room.eye = 2.55;
    return finish(room);
  },
  car1(ctx) { return trainCar(ctx, 'car1'); },
  eventcar(ctx) { return trainCar(ctx, 'eventcar'); },
};

function trainCar(ctx, id) {
  const room = base(id); const g = room.group; ctx.world.scene.add(g);
  const L = 20, W = 3, H = 2.6;
  const wood = std('#4a2a1c', { map: T.woodTexture('#5a3220', '#2a160c', 10) });
  shell(room, W, L, H, { floor: rep(std('#4a2a34', { roughness: .8 }), 1, 6), wall: wood, ceil: std('#e8dccb') });
  // windows with landscape moving past (영동 가는 길)
  const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const lg = c.getContext('2d');
  const sky = lg.createLinearGradient(0, 0, 0, 256); sky.addColorStop(0, '#bcd8ee'); sky.addColorStop(.6, '#e8f0f0'); lg.fillStyle = sky; lg.fillRect(0, 0, 2048, 256);
  lg.fillStyle = '#7aa858'; lg.beginPath(); lg.moveTo(0, 256); for (let x = 0; x <= 2048; x += 16) lg.lineTo(x, 120 + Math.sin(x * .01) * 20 + Math.sin(x * .04) * 8); lg.lineTo(2048, 256); lg.fill();
  for (let i = 0; i < 160; i++) { lg.fillStyle = ['#4d8636', '#3a6e2c', '#6aa845'][i % 3]; lg.beginPath(); lg.arc(rnd() * 2048, 150 + rnd() * 60, 8 + rnd() * 14, 0, 6.28); lg.fill(); }
  const lt = new THREE.CanvasTexture(c); lt.colorSpace = THREE.SRGBColorSpace; lt.wrapS = THREE.RepeatWrapping; lt.repeat.set(.5, 1);
  const winM = new THREE.MeshBasicMaterial({ map: lt, toneMapped: false });
  for (const s of [-1, 1]) for (let z = -8; z <= 8; z += 2.6) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.8, .9), winM); w.position.set(s * (W / 2 - .02), 1.45, z); w.rotation.y = -s * Math.PI / 2; g.add(w); }
  const sconce = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffd59a', emissiveIntensity: 2 });
  for (const s of [-1, 1]) for (let z = -9; z <= 9; z += 2.6) g.add(at(new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), sconce), s * (W / 2 - .08), 2.1, z + 1.3));
  const seatM = std('#6a1428', { roughness: .7 }), cover = std('#f4f0e8');
  if (id === 'car1') { // private rooms: booths with tables and wine
    for (const s of [-1, 1]) for (let z = -7.5; z <= 7.5; z += 2.6) {
      g.add(at(box(.9, .45, .9, seatM), s * .95, .23, z - .7), at(box(.9, .7, .2, seatM), s * .95, .7, z - 1.1), at(box(.9, .45, .9, seatM), s * .95, .23, z + .7), at(box(.9, .7, .2, seatM), s * .95, .7, z + 1.1));
      g.add(at(box(.6, .05, .5, wood), s * 1.1, .75, z), at(cyl(.03, .03, .75, std('#222'), 6), s * 1.1, .37, z));
      g.add(at(cyl(.03, .025, .1, new THREE.MeshPhysicalMaterial({ color: '#fff', transmission: .9, transparent: true, opacity: .5 }), 10), s * 1.05, .83, z + .1));
    }
    const p = photoPanel('train_room', .8); p.position.set(0, 1.7, -L / 2 + .05); g.add(p);
    makeDoor(ctx, room, { to: 'platform', x: 0, z: L / 2, wall: 'S', label: '승강장으로', sub: '하차', kind: 'train', w: 1.1, h: 2.1 });
    makeDoor(ctx, room, { to: 'eventcar', x: .9, z: -L / 2, wall: 'N', label: '이벤트칸 · 와인바', sub: '2·3·5·6호차 · 4호차', kind: 'glass', color: '#a3195b', w: 1, h: 2.1 });
    room.bounds = [-.3, .3, -9.3, 9.3];
  } else { // event car: seats with white headrest covers, centre stage, wine bar
    for (const s of [-1, 1]) for (let z = -8; z <= 4; z += 1.5) { g.add(at(box(.55, .45, .55, seatM), s * 1.05, .23, z), at(box(.55, .8, .14, seatM), s * 1.05, .8, z + .26), at(box(.45, .22, .03, cover), s * 1.05, 1.06, z + .18)); }
    g.add(at(box(2.4, .2, 1.6, std('#2a1a12')), 0, .1, 6.6));
    const stage = T.textPlane('국악 중앙무대', .22, { font: '800 70px Pretendard Variable, sans-serif', color: '#e6cf98' }); stage.position.set(0, 2.2, 7.6); stage.rotation.y = Math.PI; g.add(stage);
    g.add(at(box(2.2, 1, .5, wood), 0, .5, -9.4));
    WINES.slice(0, 5).forEach((w, i) => { const b = makeBottle(w); b.position.set(-.9 + i * .45, 1, -9.4); b.scale.setScalar(.75); g.add(b); });
    const bar = T.textPlane('4호차 와인바 · 영동 와인', .2, { font: '800 70px Pretendard Variable, sans-serif', color: '#e6cf98' }); bar.position.set(0, 1.95, -9.9); g.add(bar);
    const p = photoPanel('train_event', .7); p.position.set(-1.45, 1.6, -6); p.rotation.y = Math.PI / 2; g.add(p);
    const p2 = photoPanel('train', .7); p2.position.set(1.45, 1.6, -6); p2.rotation.y = -Math.PI / 2; g.add(p2);
    makeDoor(ctx, room, { to: 'car1', x: 0, z: L / 2, wall: 'S', label: '1호차 개별룸', sub: '국악와인열차', kind: 'glass', w: 1.1, h: 2.1 });
    room.bounds = [-.35, .35, -8.6, 5.6];
  }
  g.add(new THREE.HemisphereLight('#fff2e0', '#4a2a22', 1.2));
  for (const z of [-6, 0, 6]) { const Lp = new THREE.PointLight('#ffe2b8', 10, 8, 1.4); Lp.position.set(0, 2.3, z); g.add(Lp); }
  room.spawn = [0, id === 'car1' ? 8.6 : 4.6, 0];
  return finish(room, dt => { lt.offset.x += dt * .06; });
}
