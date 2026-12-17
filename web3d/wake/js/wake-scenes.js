// WakeKorea 3D — scene builders on top of the shared WineKorea engine (world.js · hub.js · rooms.js · interiors.js).
// The campus is the real 3D WineKorea site (terrain, château with its real facade, stay houses, academy, garden, rail).
// On it: the WAKEKOREA main gate, category light-beacons, a flagship showroom pavilion, a help-desk pavilion and people.
// Inside: Vision Hall, Flagship Showroom, Help Desk (new) + reused interiors (footbath, café, stay room, sauna, lecture hall, train).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { std, box, cyl, at } from '../../js/world.js';
import { buildHub } from '../../js/hub.js';
import { BUILD, makeDoor, photoPanel } from '../../js/rooms.js';
import * as T from '../../js/textures.js';
import { I18N, PRODUCTS } from './wake-i18n.js';
import { ZT, ZONE_COLOR, ZONE_ICON, TIERS } from './wake-zones-i18n.js';
import { makePerson, makeWalker, seatAround, steam } from './people.js';

// ------------------------------------------------------------------ language + dynamic signs
let LANG = 'ko';
export const Z = () => ZT[LANG];
export const TT = () => I18N[LANG];
const SIGNS = [];
export function setSceneLang(l) { LANG = l; for (const s of SIGNS) { const old = s.mesh.material.map; s.mesh.material.map = s.make(); s.mesh.material.needsUpdate = true; old?.dispose(); } }
function dyn(mesh, make) { mesh.material.map = make(); mesh.material.needsUpdate = true; SIGNS.push({ mesh, make }); return mesh; }
function plane(w, h, opts = {}) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, side: opts.double ? THREE.DoubleSide : THREE.FrontSide, depthWrite: opts.depthWrite ?? true })); }

export const ROOM_NAMES = {
  ko: { footbath: '와인 족욕장', cafe: '티 라운지 카페', room: '해독 스테이 객실', sauna: '힐링 사우나', hall: '아카데미 강의장', platform: '와인열차 승강장', car1: '1호차 개별룸', eventcar: '4호차 와인바', vision: '비전홀', showroom: '플래그십 쇼룸', cs: '고객센터' },
  en: { footbath: 'Wine Footbath', cafe: 'Tea Lounge Café', room: 'Detox Stay Room', sauna: 'Healing Sauna', hall: 'Academy Hall', platform: 'Wine Train Platform', car1: 'Car 1 · Private Rooms', eventcar: 'Car 4 · Wine Bar', vision: 'Vision Hall', showroom: 'Flagship Showroom', cs: 'Help Desk' },
  ja: { footbath: 'ワイン足湯', cafe: 'ティーラウンジ', room: 'デトックス客室', sauna: 'ヒーリングサウナ', hall: 'アカデミー講義場', platform: 'ワイン列車ホーム', car1: '1号車 個室', eventcar: '4号車 ワインバー', vision: 'ビジョンホール', showroom: 'ショールーム', cs: 'カスタマーセンター' },
  'zh-TW': { footbath: '葡萄酒足浴', cafe: '茶點咖啡廳', room: '排毒住宿客房', sauna: '療癒桑拿', hall: '學院講堂', platform: '葡萄酒列車月台', car1: '1號車 包廂', eventcar: '4號車 酒吧', vision: '願景館', showroom: '旗艦展間', cs: '客服中心' },
  fr: { footbath: 'Bain de pieds au vin', cafe: 'Salon de thé', room: 'Chambre Détox', sauna: 'Sauna bien-être', hall: 'Amphi Académie', platform: 'Quai du Train du vin', car1: 'Voiture 1 · Salons', eventcar: 'Voiture 4 · Bar à vin', vision: 'Hall Vision', showroom: 'Showroom', cs: 'Service client' },
  de: { footbath: 'Wein-Fußbad', cafe: 'Tee-Lounge', room: 'Detox-Zimmer', sauna: 'Heil-Sauna', hall: 'Akademie-Hörsaal', platform: 'Weinzug-Bahnsteig', car1: 'Wagen 1 · Abteile', eventcar: 'Wagen 4 · Weinbar', vision: 'Vision Hall', showroom: 'Showroom', cs: 'Kundenservice' },
  it: { footbath: 'Pediluvio al vino', cafe: 'Sala da tè', room: 'Camera Detox', sauna: 'Sauna benessere', hall: 'Aula Academy', platform: 'Binario Treno del vino', car1: 'Carrozza 1 · Salottini', eventcar: 'Carrozza 4 · Wine bar', vision: 'Vision Hall', showroom: 'Showroom', cs: 'Assistenza' },
};
export const roomName = id => id === 'campus' ? Z().ui.toCampus : (ROOM_NAMES[LANG][id] || id);

// ------------------------------------------------------------------ canvas painters
function canvasTex(w, h, paint) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); paint(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const FONT = 'Pretendard Variable, Pretendard, "Malgun Gothic", "Noto Sans CJK KR", sans-serif';
function fit(g, text, maxW, weight, size, min = 14) { let s = size; g.font = `${weight} ${s}px ${FONT}`; while (g.measureText(text).width > maxW && s > min) { s -= 2; g.font = `${weight} ${s}px ${FONT}`; } return s; }
function wrapLines(g, text, maxW) {
  const out = []; let line = '';
  const tokens = String(text).split(/(\s+)/).flatMap(tk => g.measureText(tk).width > maxW ? [...tk] : [tk]);
  for (const tk of tokens) { const test = line + tk; if (g.measureText(test).width > maxW && line.trim()) { out.push(line.trim()); line = tk.trimStart(); } else line = test; }
  if (line.trim()) out.push(line.trim()); return out;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
// generic premium board: kicker · title · body lines
function board({ w = 1024, h = 640, kicker = '', title = '', lines = [], accent = '#c41230', bg = '#170a10', fg = '#f7efe8', gold = '#e8c46f', icon = '' } = {}) {
  return canvasTex(w, h, (g) => {
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, bg); grd.addColorStop(1, '#2a0d18');
    g.fillStyle = grd; rr(g, 6, 6, w - 12, h - 12, 34); g.fill();
    g.strokeStyle = gold; g.lineWidth = 5; g.stroke();
    g.fillStyle = accent; rr(g, 34, 44, 14, h - 88, 7); g.fill();
    let y = 64;
    if (kicker) { g.fillStyle = gold; fit(g, kicker, w - 140, 700, 30); g.textBaseline = 'top'; g.fillText(kicker, 74, y); y += 50; }
    g.fillStyle = fg; const ts = fit(g, (icon ? icon + ' ' : '') + title, w - 120, 800, 70, 26); g.textBaseline = 'top'; g.fillText((icon ? icon + ' ' : '') + title, 72, y); y += ts * 1.25 + 8;
    g.font = `600 34px ${FONT}`; g.fillStyle = '#eadbd2';
    for (const ln of lines) { for (const l of wrapLines(g, ln, w - 140)) { if (y > h - 50) break; g.fillText(l, 74, y); y += 46; } y += 6; }
  });
}
// single-line label with icon dot
function label(text, { w = 1024, h = 220, color = '#e8c46f', bg = 'rgba(18,8,12,.88)', sub = '', icon = '' } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; rr(g, 6, 6, w - 12, h - 12, h / 2.4); g.fill(); g.strokeStyle = color; g.lineWidth = 6; g.stroke();
    g.fillStyle = color; g.beginPath(); g.arc(h / 2, h / 2, h * .28, 0, 6.29); g.fill();
    g.fillStyle = '#1a0a10'; g.font = `900 ${h * .3}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, h / 2, h / 2 + 2);
    g.textAlign = 'left'; g.fillStyle = '#fbf3ea';
    if (sub) { fit(g, text, w - h - 50, 800, h * .34); g.fillText(text, h * .95, h * .38); g.fillStyle = color; fit(g, sub, w - h - 50, 600, h * .2); g.fillText(sub, h * .95, h * .72); }
    else { fit(g, text, w - h - 50, 800, h * .4); g.fillText(text, h * .95, h / 2 + 2); }
  });
}
function doorSign(text, sub, color) {
  return canvasTex(1024, 300, (g) => {
    g.fillStyle = 'rgba(18,8,12,.92)'; rr(g, 6, 6, 1012, 288, 40); g.fill(); g.strokeStyle = '#e8c46f'; g.lineWidth = 6; g.stroke();
    g.fillStyle = color; rr(g, 34, 40, 18, 220, 9); g.fill();
    g.fillStyle = '#f7f1e8'; fit(g, text, 900, 800, 92, 30); g.textBaseline = 'middle'; g.fillText(text, 84, sub ? 120 : 150);
    if (sub) { g.fillStyle = '#e6cf98'; fit(g, sub, 900, 600, 50, 20); g.fillText(sub, 86, 222); }
  });
}

// ------------------------------------------------------------------ shared loaders
const gltf = new GLTFLoader(); const glbCache = {};
function glb(name, onReady) { const p = glbCache[name] || (glbCache[name] = gltf.loadAsync(`wake/assets/models/${name}.glb`).then(r => r.scene).catch(() => new THREE.Group())); p.then(s => onReady(s.clone())); }
const texL = new THREE.TextureLoader(); const texCache = {};
function img(url) { if (texCache[url]) return texCache[url]; const t = texL.load(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (texCache[url] = t); }
export const productImg = p => 'wake/' + p.img;

// ------------------------------------------------------------------ door relabel (reused rooms carry WineKorea labels)
export function mapDoor(to, from) {
  if (to === 'restaurant') return from === 'cafe' ? 'footbath' : 'cafe';
  return ({ garden: 'campus', workshop: 'campus', gallery: 'campus', tasting: 'campus', cellar: 'campus', vineyard: 'campus', wedding: 'campus' })[to] || to;
}
export function relabelDoors(room) {
  for (const d of room.doors) {
    const target = mapDoor(d.to, room.id);
    d.g.traverse(o => {
      const p = o.geometry?.parameters;
      if (o.isMesh && p && Math.abs(p.width - 1.9) < .01 && Math.abs(p.height - .56) < .01) {
        const old = o.material.map; o.material.map = doorSign(roomName(target), target === 'campus' ? 'WAKEKOREA' : '', target === 'campus' ? '#e8c46f' : '#c41230'); o.material.needsUpdate = true; old?.dispose();
      }
    });
  }
}

// ------------------------------------------------------------------ CAMPUS
export const BEACONS = {
  vision: { x: 5, z: -6, door: [5, -12.2], view: { pos: [16, 9, 14], target: [5, 4, -14] } },
  showroom: { x: 17, z: 4, door: [21, 4], view: { pos: [4, 8, 20], target: [26, 3, 4] } },
  healing: { x: -14, z: 46, door: [-38, 50], view: { pos: [-6, 11, 64], target: [-26, 1, 42] } },
  detox: { x: -42, z: 22, door: [-48.6, 22], view: { pos: [-28, 12, 38], target: [-54, 3, 24] } },
  academy: { x: 46, z: 22, door: [51.6, 20.5], view: { pos: [30, 10, 34], target: [58, 4, 19] } },
  cs: { x: 4, z: 22, door: [9.4, 22], view: { pos: [-4, 6, 33], target: [14, 2, 22] } },
  train: { x: 0, z: 0, door: [0, 0], view: null }, // set from the hub rail station
};

export function buildCampus(world, ctx) {
  const hub = buildHub(world);
  const root = hub.root; const extra = new THREE.Group(); root.add(extra);
  const updaters = [];
  const rail = hub.rail;
  BEACONS.train.x = rail.stationPos.x; BEACONS.train.z = rail.stationPos.z - 9;
  BEACONS.train.door = [rail.stationPos.x, rail.stationPos.z - 5];
  BEACONS.train.view = { pos: [rail.stationPos.x + 26, 22, rail.stationPos.z - 46], target: [rail.stationPos.x, 3, rail.stationPos.z] };

  // ---- relabel the WineKorea campus as WAKEKOREA
  const S = hub.signs;
  if (S?.main) {
    const brand = T.textPlane('W A K E K O R E A', 3.6, { font: `900 200px ${FONT}`, color: '#fbfbf7', stroke: '#2b2b2b', strokeW: 14 });
    brand.position.copy(S.main.position); S.main.parent.add(brand);
    const back = brand.clone(); back.material = brand.material.clone(); back.material.color = new THREE.Color('#888'); back.position.z -= .25; S.main.parent.add(back);
    S.main.visible = false; S.mainBack.visible = false;
  }
  if (S?.academy) { const a = dyn(plane(16, 1.5), () => label(Z().zones.academy.title, { color: ZONE_COLOR.academy, icon: ZONE_ICON.academy, w: 1400, h: 130 })); a.position.copy(S.academy.position); S.academy.parent.add(a); S.academy.visible = false; }
  if (S?.rest) { const a = dyn(plane(12, 1.3), () => label(roomName('footbath') + ' · ' + roomName('cafe'), { color: ZONE_COLOR.healing, icon: ZONE_ICON.healing, w: 1300, h: 140 })); a.position.copy(S.rest.position); S.rest.parent.add(a); S.rest.visible = false; }
  for (const s of rail.signs || []) { const a = dyn(plane(17, 1.8), () => label(Z().zones.train.title, { color: ZONE_COLOR.train, icon: ZONE_ICON.train, w: 1500, h: 160 })); a.position.copy(s.position); a.rotation.copy(s.rotation); s.parent.add(a); s.visible = false; }

  // ---- fix horizontally stretched 88m flat facade plane so the real 3D ivy-stone château walls & windows read cleanly
  root.traverse(o => {
    const p = o.geometry?.parameters;
    if (o.isMesh && p && Math.abs(p.width - 88) < 1 && Math.abs(p.height - 7.2) < .5) o.visible = false;
  });

  // ---- WAKEKOREA main gate (front view: gate + château behind it)
  const gate = buildGate(); gate.group.position.set(-8, 0, 30); extra.add(gate.group); updaters.push(gate.update);
  // Crisp 3D cypress avenue framing both sides of the entrance approach (prevents flat/stretched side feel)
  const trunkM = std('#5a4030', { roughness: .9 }), cypM = std('#2d6126', { roughness: .92, flatShading: true });
  const lampGlass = new THREE.MeshStandardMaterial({ color: '#fff4dc', emissive: '#ffcf8a', emissiveIntensity: 1.5 });
  for (const z of [37, 45, 53]) {
    for (const x of [-15.2, -.8]) {
      extra.add(at(cyl(.14, .18, 1.4, trunkM, 8), x, .7, z));
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 4.6, 10), cypM); cone.position.set(x, 3.6, z); cone.castShadow = true; extra.add(cone);
      const lx = x < -8 ? -12.6 : -3.4;
      extra.add(at(cyl(.07, .09, 2.4, std('#222'), 8), lx, 1.2, z), at(new THREE.Mesh(new THREE.SphereGeometry(.17, 12, 8), lampGlass), lx, 2.48, z));
    }
  }
  // welcome carpet + banners in front of the château portico
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 36), std('#9a1028', { roughness: .9 })); carpet.rotation.x = -Math.PI / 2; carpet.position.set(5, .07, 6); carpet.receiveShadow = true; extra.add(carpet);
  for (const [x, z] of [[-1, -9], [11, -9], [-1, 8], [11, 8]]) extra.add(banner(x, z));

  // ---- pavilions
  const show = showroomPavilion(); show.position.set(30, 0, 4); extra.add(show);
  const csP = csPavilion(updaters); csP.position.set(14, 0, 22); extra.add(csP);
  // detox signboard beside the stay houses
  const ds = dyn(plane(6, 3.2), () => board({ w: 1100, h: 590, kicker: Z().zones.detox.short, title: TT().detoxHero, lines: [TT().detoxSub], accent: ZONE_COLOR.detox })); ds.position.set(-43, 2.6, 31); ds.rotation.y = 1.1; extra.add(ds);
  extra.add(at(box(.18, 1.2, .18, std('#333')), -43 - 1.3, .6, 31 + 2.6 * .89 / 2.2), at(box(.18, 1.2, .18, std('#333')), -43 + 1.3, .6, 31 - 2.6 * .89 / 2.2));

  // ---- category beacons (light columns + floating gems + labels)
  const beacons = {};
  for (const [zone, b] of Object.entries(BEACONS)) { const bc = makeBeacon(zone, b, ctx); extra.add(bc.group); beacons[zone] = bc; updaters.push(bc.update); world.clickable(bc.hit, () => ctx.goZone(zone)); }

  // ---- people: strollers and guests at the tea tables
  const people = new THREE.Group(); extra.add(people);
  const paths = [
    [[-40, 33], [-12, 33], [-11, 52], [-40, 53]], [[-40, 33], [-12, 33], [-11, 52], [-40, 53]], [[-5.5, 36], [-5.5, 84], [-10.5, 84], [-10.5, 36]],
    [[-30, -9], [32, -9], [32, -4.5], [-30, -4.5]], [[-30, -9], [32, -9], [32, -4.5], [-30, -4.5]], [[17, -5.5], [43, -5.5], [43, 14], [17, 14]],
    [[-1, 31.2], [40, 31.2], [40, 33.6], [-1, 33.6]], [[-22, 12], [-2, 12], [-2, 22], [-22, 22]], [[-48, 36], [-30, 30], [-24, 58], [-46, 62]],
  ];
  paths.forEach((p, i) => { for (let k = 0; k < (i % 3 === 0 ? 2 : 1); k++) { const w = makeWalker(p, { u: (i * .17 + k * .025) % 1, speed: .75 + (i % 4) * .08 }); people.add(w.group); updaters.push(w.update); } });
  const teaUpd = [];
  for (const t of hub.tables) {
    const p = t.getWorldPosition(new THREE.Vector3());
    const guests = seatAround(people, p.x, p.z, 2 + (Math.round(p.x * 7) % 2 ? 1 : 0), 1.7, .5, { slots: 4, start: .4 });
    guests.forEach(gp => updaters.push(gp.update));
    teaUpd.push(steam(people, p.x + .15, .95, p.z, 3));
  }
  updaters.push(...teaUpd);

  // ---- walkable campus room for the first-person controller
  const blockers = [
    { x: 62, z: 18, r: 17 }, { x: -66, z: 26, r: 17 }, { x: -44, z: 52, r: 7.5 }, { x: 30, z: 4, r: 10.5 }, { x: 14, z: 22, r: 5.3 },
    { x: -12.7, z: 30, r: 1.2 }, { x: -3.3, z: 30, r: 1.2 }, { x: -35, z: 6, r: 1.8 }, { x: -21, z: 6, r: 1.8 },
  ];
  for (let x = -24; x <= -14; x += 2) blockers.push({ x, z: 30, r: 1.1 });
  for (let x = -2; x <= 8; x += 2) blockers.push({ x, z: 30, r: 1.1 });
  for (const t of hub.tables) { const p = t.getWorldPosition(new THREE.Vector3()); blockers.push({ x: p.x, z: p.z, r: 2.4 }); }
  const room = { id: 'campus', outdoor: true, group: root, origin: new THREE.Vector3(0, 0, 0), doors: [], spots: [], blockers, bounds: [-84, 84, -10, rail.stationPos.z - 3], spawn: [-8, 46, 0], pitch: -0.03, eye: 1.65 };

  return {
    hub, root, room, gate, beacons,
    update(dt, t) { hub.update(dt, t); for (const u of updaters) u(dt, t); },
  };
}

function glbShadows(s) { s.traverse(o => { if (o.isMesh) { const tr = o.material?.transparent; o.castShadow = !tr; o.receiveShadow = true; if (tr) { o.material.depthWrite = false; o.renderOrder = 2; } } }); return s; }

function buildGate() {
  // modelled in Blender (scratch/build_wake_buildings.py → wake_gate.glb); the two leaves swing open on their hinge nodes
  const g = new THREE.Group(); let leaves = [];
  let crown = null;
  glb('wake_gate', s => { g.add(glbShadows(s)); leaves = [['GateLeaf_L', -1], ['GateLeaf_R', 1]].map(([n, sd]) => ({ pivot: s.getObjectByName(n), s: sd })).filter(l => l.pivot); });
  let open = 0, target = 0;
  return { group: g, open() { target = 1; }, close() { target = 0; }, update(dt) { open += (target - open) * Math.min(1, dt * 1.6); leaves.forEach(({ pivot, s }) => pivot.rotation.y = -s * open * 1.75); } };
}
function banner(x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(at(cyl(.06, .06, 6.2, std('#cfcfcf', { metalness: .8, roughness: .3 }), 8), 0, 3.1, 0));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 3.4), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .8, map: canvasTex(256, 720, (gg, w, h) => { gg.fillStyle = '#b5122d'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#e8c46f'; gg.fillRect(0, 30, w, 8); gg.fillRect(0, h - 38, w, 8); gg.save(); gg.translate(w / 2, h / 2); gg.rotate(-Math.PI / 2); gg.font = `900 92px ${FONT}`; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillStyle = '#fff6e0'; gg.fillText('WAKE', 0, 0); gg.restore(); }) }));
  flag.position.set(.62, 4.3, 0); g.add(flag); return g;
}

function makeBeacon(zone, b, ctx) {
  const color = new THREE.Color(ZONE_COLOR[zone]);
  const g = new THREE.Group(); g.position.set(b.x, 0, b.z);
  const colMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { c: { value: color }, t: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform vec3 c; uniform float t; varying vec2 vUv; void main(){ float a = pow(1.-vUv.y, 1.6) * .6 * (.78 + .22*sin(t*2.2 - vUv.y*14.)); a *= smoothstep(0., .04, vUv.y); gl_FragColor = vec4(c*a, a); }',
  });
  const col = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.3, 30, 28, 1, true), colMat); col.position.y = 15; g.add(col);
  const ringM = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .6, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.8, 48), ringM); ring.rotation.x = -Math.PI / 2; ring.position.y = .08; g.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .18, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = .07; g.add(disc);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.9), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .9, metalness: .4, roughness: .2 })); gem.position.y = 7.5; g.add(gem);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.5, .06, 8, 48), new THREE.MeshBasicMaterial({ color, toneMapped: false })); halo.position.y = 7.5; g.add(halo);
  const lab = dyn(plane(7.2, 1.55, { depthWrite: false }), () => label(Z().zones[zone].short.replace(/^\d+\s*/, ''), { color: ZONE_COLOR[zone], icon: ZONE_ICON[zone], sub: Z().zones[zone].title, w: 1200, h: 260 }));
  lab.position.y = 10.2; lab.renderOrder = 10; g.add(lab);
  const hit = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 13, 12), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 6.5; g.add(hit);
  return {
    group: g, hit,
    update(dt, t) {
      colMat.uniforms.t.value = t; gem.rotation.y += dt * 1.2; gem.position.y = 7.5 + Math.sin(t * 1.5 + b.x) * .35; halo.rotation.x = Math.PI / 2 + Math.sin(t * .8) * .3; halo.position.y = gem.position.y;
      const k = (t * .6) % 1; ring.scale.setScalar(1 + k * 1.6); ringM.opacity = .6 * (1 - k);
      const cam = ctx.world.camera; lab.quaternion.copy(cam.quaternion);
      const d = cam.position.distanceTo(g.getWorldPosition(_v)); lab.scale.setScalar(THREE.MathUtils.clamp(d / 38, .55, 3.2));
    },
  };
}
const _v = new THREE.Vector3();

function showroomPavilion() {
  // Blender model (showroom_pavilion.glb) + live 7-language fascia sign
  const g = new THREE.Group();
  glb('showroom_pavilion', s => g.add(glbShadows(s)));
  const sg = dyn(plane(9.5, 1.3), () => label(Z().zones.showroom.title, { color: ZONE_COLOR.showroom, icon: ZONE_ICON.showroom, w: 1300, h: 180 })); sg.position.set(-10.66, 6.95, 0); sg.rotation.y = -Math.PI / 2; g.add(sg);
  const L = new THREE.PointLight('#ffd9b0', 60, 26, 1.6); L.position.set(0, 4, 0); g.add(L);
  return g;
}
function csPavilion(updaters) {
  // Blender model (cs_pavilion.glb) + Mani hologram and live sign
  const g = new THREE.Group();
  glb('cs_pavilion', s => g.add(glbShadows(s)));
  const mani = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.9), new THREE.MeshBasicMaterial({ map: img('assets/mascot/mani_wave.png'), transparent: true, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }));
  mani.position.set(0, 2.0, 0); mani.renderOrder = 3; g.add(mani);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 2.4, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#b9a4ff', transparent: true, opacity: .14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })); cone.position.y = 1.9; cone.rotation.x = Math.PI; g.add(cone);
  const sg = dyn(plane(8, 1.25), () => label(Z().zones.cs.title, { color: ZONE_COLOR.cs, icon: ZONE_ICON.cs, w: 1300, h: 200 })); sg.position.set(-5.45, 5.75, 0); sg.rotation.y = -Math.PI / 2; g.add(sg);
  updaters.push((dt, t) => { mani.position.y = 2.0 + Math.sin(t * 1.6) * .12; mani.rotation.y = Math.sin(t * .5) * .6 - Math.PI / 2; });
  return g;
}
// ------------------------------------------------------------------ interiors
let slot = 0;
function newRoom(id, world) { const room = { id, group: new THREE.Group(), origin: new THREE.Vector3(40000 + (slot++) * 700, 0, 0), doors: [], spots: [], blockers: [], bounds: [-5, 5, -5, 5], spawn: [0, 0, 0], updaters: [] }; room.group.position.copy(room.origin); world.scene.add(room.group); return room; }
function finishRoom(room) {
  room.update = (dt, t) => {
    for (const u of room.updaters) u(dt, t);
    for (const d of room.doors) { d.open += ((d.opening ? 1 : 0) - d.open) * Math.min(1, dt * 4); d.leaves.forEach(({ pivot, s }) => pivot.rotation.y = s * d.open * 1.35); d.arrow.material.opacity = .45 + .35 * Math.sin(t * 3); }
  };
  return room;
}
function terrazzo(base = '#efe9e1') {
  const t = canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = ['#c9b8a6', '#9a7f6a', '#e3d6c8', '#b5122d', '#d4a94f', '#f9f6f1'][i % 6]; g.globalAlpha = .55; const s = 1 + Math.random() * 5; g.fillRect(Math.random() * w, Math.random() * h, s, s * (.6 + Math.random())); } g.globalAlpha = 1; });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function shell(room, W, D, H, { floor, wall, ceil }) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [wall, wall, ceil, floor, wall, wall].map(x => { const c = x.clone(); c.side = THREE.BackSide; return c; }));
  m.position.y = H / 2; m.receiveShadow = true; room.group.add(m); return m;
}

// ---------- 01 Vision Hall (company · products · compensation · business system)
function buildVision(ctx) {
  const room = newRoom('vision', ctx.world); const g = room.group;
  const R = 12, H = 8;
  const fl = new THREE.Mesh(new THREE.CircleGeometry(R, 64), new THREE.MeshStandardMaterial({ map: terrazzo('#f1ebe3'), roughness: .3, metalness: .05 })); fl.material.map.repeat.set(4, 4); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  const inlay = new THREE.Mesh(new THREE.RingGeometry(3.6, 3.85, 64), std('#d4a94f', { metalness: .9, roughness: .25 })); inlay.rotation.x = -Math.PI / 2; inlay.position.y = .01; g.add(inlay);
  const wallTex = canvasTex(2048, 512, (gg, w, h) => { const gr = gg.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a0a16'); gr.addColorStop(1, '#7a0c22'); gg.fillStyle = gr; gg.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 64) { gg.fillStyle = 'rgba(232,196,111,.55)'; gg.fillRect(x, 0, 3, h); } });
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 72, 1, true), new THREE.MeshStandardMaterial({ map: wallTex, side: THREE.BackSide, roughness: .7 })); wall.position.y = H / 2; g.add(wall);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), std('#1d0810', { side: THREE.BackSide })); dome.position.y = H; dome.scale.y = .35; g.add(dome);
  for (const [r, y] of [[R - .3, H - .1], [8, H + 2.6], [4, H + 3.6]]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(r, .07, 8, 96), new THREE.MeshBasicMaterial({ color: '#ffe2a8', toneMapped: false })); ring.rotation.x = Math.PI / 2; ring.position.y = y; g.add(ring); }
  // central monument (Blender GLB) on a dais
  g.add(at(cyl(3.2, 3.4, .35, std('#f6f2ea', { roughness: .25, metalness: .1 }), 48), 0, .17, 0));
  const mon = new THREE.Group(); mon.position.y = .35; g.add(mon); glb('wake_monument', s => { s.scale.setScalar(.85); mon.add(s); });
  room.updaters.push(dt => mon.rotation.y += dt * .15);
  // 4 totems: company · products · compensation · business system
  const icons = ['◆', '✦', '₩', '▲'];
  [-62, -21, 21, 62].forEach((deg, i) => {
    const a = THREE.MathUtils.degToRad(deg), x = Math.sin(a) * 7.6, z = -Math.cos(a) * 7.6 + 1.5;
    const tg = new THREE.Group(); tg.position.set(x, 0, z); tg.rotation.y = Math.atan2(-x, -(z - 3)); g.add(tg);
    tg.add(at(box(2.5, 4.4, .5, std('#1c0a10', { roughness: .4, metalness: .3 })), 0, 2.2, 0));
    tg.add(at(box(2.62, .1, .62, std('#d4a94f', { metalness: .9, roughness: .3 })), 0, 4.45, 0), at(box(2.62, .1, .62, std('#d4a94f', { metalness: .9, roughness: .3 })), 0, .05, 0));
    const face = dyn(plane(2.3, 4.0), () => { const tt = Z().vision.totems[i]; return board({ w: 560, h: 980, kicker: `STEP 0${i + 1}`, title: tt.t, icon: icons[i], lines: tt.l, accent: '#c41230' }); });
    face.position.set(0, 2.2, .26); tg.add(face);
    world_click(ctx, face, () => ctx.openStaff(i === 2 ? 'academy' : i === 3 ? 'academy' : 'docent'));
    room.blockers.push({ x, z, r: 1.6 });
  });
  // package-tier staircase (22만 → 330만), rising toward the vision band
  const stepM = std('#f4efe7', { roughness: .3 }); const edgeM = new THREE.MeshBasicMaterial({ color: '#ffd27a', toneMapped: false });
  TIERS.forEach((v, i) => {
    const y = .25 + i * .32, z = -6 - i * .62;
    g.add(at(box(6.4 - i * .3, .32, .62, stepM), 0, y - .16, z), at(box(6.4 - i * .3, .03, .04, edgeM), 0, y + .005, z + .3));
    const lb = dyn(plane(1.6, .3), () => label(Z().vision.won(v), { color: '#e8c46f', icon: String(i + 1), w: 560, h: 110 })); lb.position.set(0, y - .15, z + .315); g.add(lb);
  });
  const tierT = dyn(plane(4.4, .6), () => label(Z().vision.tiers, { color: '#e8c46f', icon: '₩', w: 1100, h: 150 })); tierT.position.set(0, 3.0, -10.2); g.add(tierT);
  // vision band (real company vision text) + 4 vision keywords
  const band = dyn(plane(15, 2.1), () => canvasTex(2200, 310, (gg, w, h) => { gg.fillStyle = 'rgba(20,6,12,.82)'; rr(gg, 4, 4, w - 8, h - 8, 40); gg.fill(); gg.strokeStyle = '#e8c46f'; gg.lineWidth = 5; gg.stroke(); gg.fillStyle = '#e8c46f'; fit(gg, Z().vision.title, w - 120, 700, 46); gg.textAlign = 'center'; gg.textBaseline = 'top'; gg.fillText(Z().vision.title, w / 2, 34); gg.fillStyle = '#fff6ea'; fit(gg, Z().vision.quote, w - 140, 800, 70, 30); gg.fillText(Z().vision.quote, w / 2, 120); }));
  band.position.set(0, 5.7, -11.6); g.add(band);
  Z().vision.keys.forEach((_, i) => {
    const a = THREE.MathUtils.degToRad(-50 + i * 33.3), x = Math.sin(a) * 11.6, z = -Math.cos(a) * 11.6;
    const k = dyn(plane(3.0, .9), () => label(Z().vision.keys[i], { color: '#e8c46f', icon: '★', w: 900, h: 260 }));
    k.position.set(x, 3.6, z); k.lookAt(0, 3.6, 0); g.add(k);
  });
  // real WineKorea front photo + glowing 16:9 "비움·채움·깨움" Cinema Screen (clickable for fullscreen with audio!)
  const ph = photoPanel('main_front', 2.6); ph.position.set(-6.6, 2.4, 9.6); ph.rotation.y = Math.PI * .82; g.add(ph);
  const vid = document.createElement('video');
  vid.src = 'wake/assets/video/wake-vision.mp4'; vid.loop = true; vid.muted = true; vid.playsInline = true; vid.crossOrigin = 'anonymous';
  vid.play().catch(() => {});
  const vTex = new THREE.VideoTexture(vid); vTex.colorSpace = THREE.SRGBColorSpace;
  const vFrame = new THREE.Group(); vFrame.position.set(6.8, 2.75, 9.2); vFrame.rotation.y = -Math.PI * .82; g.add(vFrame);
  vFrame.add(at(box(5.0, 2.95, .14, std('#1d0810', { metalness: .5, roughness: .3 })), 0, 0, -.08));
  const vScr = new THREE.Mesh(new THREE.PlaneGeometry(4.7, 2.64), new THREE.MeshBasicMaterial({ map: vTex, toneMapped: false }));
  vFrame.add(vScr);
  world_click(ctx, vScr, () => ctx.openVisionFilm?.({ nextHub: false }));
  const vCap = dyn(plane(4.2, .45), () => label('🎬 ' + TT().detoxHero.slice(0, 26), { color: '#e8c46f', icon: '▶', w: 1100, h: 120 }));
  vCap.position.set(0, -1.72, .05); vFrame.add(vCap);
  // visitors
  for (const [x, z, ry, pose] of [[-3.2, 5, 2.6, 'browse'], [3.6, 4.2, -2.5, 'stand'], [-5.6, -1.5, 1.6, 'browse'], [2, 7.5, 3.1, 'stand']]) { const p = makePerson().setPose(pose); p.group.position.set(x, 0, z); p.group.rotation.y = ry; g.add(p.group); room.updaters.push(p.update); }
  g.add(new THREE.HemisphereLight('#ffeedd', '#3a1018', 1.3));
  const sp = new THREE.SpotLight('#fff0d0', 260, 30, .5, .5, 1.2); sp.position.set(0, H + 2, 3); sp.target.position.set(0, 1, 0); g.add(sp, sp.target);
  for (const [x, z] of [[-6, 2], [6, 2], [0, -8]]) { const L = new THREE.PointLight('#ffd8a8', 26, 18, 1.5); L.position.set(x, 5, z); g.add(L); }
  makeDoor(ctx, room, { to: 'campus', x: 0, z: 11.4, wall: 'S', label: roomName('campus'), sub: 'WAKEKOREA', kind: 'arch', w: 2.6, h: 3.4 });
  room.blockers.push({ x: 0, z: 0, r: 3.8 });
  room.bounds = [-9.5, 9.5, -5.4, 10.6]; room.spawn = [0, 9.6, 0]; room.pitch = .02; room.wakeSpawn = [0, 9.4, 0];
  return finishRoom(room);
}
function world_click(ctx, mesh, fn) { ctx.world.clickable(mesh, fn, on => mesh.scale.setScalar(on ? 1.03 : 1)); }

// ---------- 02 Flagship Showroom (benchmarked on beauty flagship stores)
function productBox(p, scale = 1) {
  const front = new THREE.MeshStandardMaterial({ map: img(productImg(p)), roughness: .38 });
  const side = std('#f7f2ec', { roughness: .45 }), edge = std('#a3102a', { roughness: .4 });
  const m = new THREE.Mesh(new RoundedBoxGeometry(.36 * scale, .38 * scale, .14 * scale, 2, .012 * scale), [edge, edge, side, side, front, side]);
  m.castShadow = true; return m;
}
function beautyBottle(color, h = .24) {
  const g = new THREE.Group();
  const pts = [[0, 0], [.05, 0], [.055, .01], [.055, h * .72], [.03, h * .82], [.022, h * .86], [0, h * .86]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 28), new THREE.MeshPhysicalMaterial({ color, roughness: .06, transmission: .45, thickness: .2, clearcoat: 1, transparent: true, opacity: .92 })));
  g.add(at(cyl(.028, .028, h * .2, std('#d4a94f', { metalness: .95, roughness: .2 }), 16), 0, h * .95, 0));
  return g;
}
function buildShowroom(ctx) {
  const room = newRoom('showroom', ctx.world); const g = room.group;
  const W = 22, D = 16, H = 5.4;
  const floorT = terrazzo('#efe7dd'); floorT.repeat.set(5, 4);
  shell(room, W, D, H, { floor: new THREE.MeshStandardMaterial({ map: floorT, roughness: .28, metalness: .05 }), wall: std('#c9a27a', { map: T.woodTexture('#d8b48c', '#b08a62', 26), roughness: .55 }), ceil: std('#f6f1ea') });
  for (let x = -8; x <= 8; x += 4) g.add(at(box(.18, .05, D - 2, new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff1dc', emissiveIntensity: 1.4 })), x, H - .05, 0));
  // 5 arched backlit niches = 5 category bays on the back wall
  const bays = [
    { items: ['cleanzyme', 'wake_wi', 'cumin'] }, { items: ['blackzyme', 'cleanzyme', 'blackzyme'] }, { items: ['wakepower', 'wake_x100', 'wakepower'] }, { items: ['immune', 'cumin', 'immune'] }, { beauty: true },
  ];
  const glassShelf = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .05, transmission: .7, transparent: true, opacity: .5 });
  bays.forEach((bay, i) => {
    const x = -8 + i * 4, z = -D / 2 + .05;
    const ng = new THREE.Group(); ng.position.set(x, 0, z); g.add(ng);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(3, 3.6), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(256, 320, (gg, w, h) => { const gr = gg.createRadialGradient(w / 2, h * .45, 10, w / 2, h * .5, h * .7); gr.addColorStop(0, '#fff7ea'); gr.addColorStop(1, i === 4 ? '#f2c9d2' : '#e8c9a4'); gg.fillStyle = gr; gg.fillRect(0, 0, w, h); }) }));
    back.position.set(0, 2.2, .02); ng.add(back);
    // arch frame
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.5, .12, 10, 32, Math.PI), std('#f6efe6', { roughness: .4 })); arch.position.set(0, 3.9, .1); ng.add(arch);
    ng.add(at(box(.24, 3.9, .3, std('#f6efe6', { roughness: .4 })), -1.5, 1.95, .1), at(box(.24, 3.9, .3, std('#f6efe6', { roughness: .4 })), 1.5, 1.95, .1));
    for (let s = 0; s < 3; s++) {
      const y = .9 + s * .95; ng.add(at(box(2.8, .04, .5, glassShelf), 0, y, .3));
      for (let k = 0; k < 3; k++) {
        let obj;
        if (bay.beauty) { obj = beautyBottle(['#f8d7de', '#e9d7c2', '#ffffff', '#d9c1e8', '#f3c3a6'][(s * 3 + k) % 5], .2 + ((k + s) % 3) * .04); obj.position.set(-.9 + k * .9, y + .02, .3); }
        else { const p = PRODUCTS.find(q => q.id === bay.items[(k + s) % bay.items.length]); obj = productBox(p, .95); obj.position.set(-.9 + k * .9, y + .2, .32); world_click(ctx, obj, () => ctx.openProduct(p)); }
        ng.add(obj);
      }
    }
    const hd = dyn(plane(3, .5), () => label(Z().show.bays[i], { color: i === 0 ? ZONE_COLOR.detox : i === 4 ? ZONE_COLOR.showroom : '#e8c46f', icon: String(i + 1), w: 900, h: 150 })); hd.position.set(0, 4.75, .2); ng.add(hd);
    if (bay.beauty) { const nt = dyn(plane(2.6, .3), () => label(Z().show.beautyNote, { color: ZONE_COLOR.showroom, icon: '✿', w: 1000, h: 115 })); nt.position.set(0, .45, .45); ng.add(nt); }
    const L = new THREE.PointLight('#ffe7c4', 9, 5, 1.6); L.position.set(0, 3.5, 1.2); ng.add(L);
  });
  // central marble island with the hero product on a turntable under a spotlight
  const marble = new THREE.MeshPhysicalMaterial({ color: '#f7f4ef', roughness: .18, clearcoat: 1, clearcoatRoughness: .1 });
  g.add(at(new THREE.Mesh(new RoundedBoxGeometry(5.6, .95, 2.4, 4, .12), marble), 0, .475, .6));
  g.add(at(box(5.7, .05, 2.5, std('#d4a94f', { metalness: .95, roughness: .2 })), 0, .95, .6));
  const turn = new THREE.Group(); turn.position.set(0, 1.0, .6); g.add(turn);
  turn.add(at(cyl(.75, .8, .08, std('#1b0b10', { metalness: .4, roughness: .3 }), 40), 0, .04, 0));
  const hero = PRODUCTS[0]; const hb = productBox(hero, 2.4); hb.position.y = .55; turn.add(hb); world_click(ctx, hb, () => ctx.openProduct(hero));
  const cloche = new THREE.Mesh(new THREE.SphereGeometry(.85, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0, transmission: .95, thickness: .05, transparent: true, opacity: .25 })); cloche.position.y = .08; cloche.scale.y = 1.6; turn.add(cloche);
  const heroLab = dyn(plane(2.2, .34), () => label(Z().show.hero + ' · ' + (hero.name[LANG] || hero.name.ko), { color: ZONE_COLOR.detox, icon: '◎', w: 1200, h: 170 })); heroLab.position.set(0, .62, 1.82); g.add(heroLab);
  room.updaters.push(dt => turn.rotation.y += dt * .5);
  const spot = new THREE.SpotLight('#fff2dc', 160, 14, .32, .45, 1.2); spot.position.set(0, H - .2, .6); spot.target.position.set(0, 1, .6); spot.castShadow = true; g.add(spot, spot.target);
  // side product plinths with stacked boxes
  [[-7, 3.5], [7, 3.5], [-4.5, 5.2], [4.5, 5.2]].forEach(([x, z], i) => {
    g.add(at(new THREE.Mesh(new RoundedBoxGeometry(1.2, .8, 1.2, 3, .08), marble), x, .4, z));
    const p = PRODUCTS[(i + 1) % PRODUCTS.length];
    for (let k = 0; k < 3; k++) { const b = productBox(p, 1); b.position.set(x - .25 + k * .25, .99, z + (k % 2) * .12); b.rotation.y = (k - 1) * .25; g.add(b); world_click(ctx, b, () => ctx.openProduct(p)); }
    const tb = productBox(p, 1); tb.position.set(x, 1.37, z); g.add(tb); world_click(ctx, tb, () => ctx.openProduct(p));
    room.blockers.push({ x, z, r: 1.1 });
  });
  // LED wall (east) with cycling 7-language brand lines + mirror vanity (west)
  const ledC = document.createElement('canvas'); ledC.width = 1024; ledC.height = 512; const lg = ledC.getContext('2d'); const ledT = new THREE.CanvasTexture(ledC); ledT.colorSpace = THREE.SRGBColorSpace;
  const led = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.2), new THREE.MeshBasicMaterial({ map: ledT, toneMapped: false })); led.position.set(W / 2 - .06, 2.6, .5); led.rotation.y = -Math.PI / 2; g.add(led);
  let ledK = -1;
  room.updaters.push((dt, t) => {
    if ((t * 12 | 0) === ledK) return; ledK = t * 12 | 0;
    const k = Math.floor(t / 3.5) % 3; const ph = (t % 3.5) / 3.5;
    const gr = lg.createLinearGradient(0, 0, 1024, 512); gr.addColorStop(0, '#2a0812'); gr.addColorStop(.5 + .3 * Math.sin(t * .6), '#a3102a'); gr.addColorStop(1, '#1b0a2a'); lg.fillStyle = gr; lg.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 40; i++) { lg.fillStyle = `rgba(255,220,160,${.08 + .06 * Math.sin(t * 2 + i)})`; lg.beginPath(); lg.arc((i * 97 + t * 40) % 1024, (i * 53) % 512, 3 + (i % 5), 0, 6.29); lg.fill(); }
    const txt = Z().show.led[k]; lg.globalAlpha = Math.min(1, ph * 4, (1 - ph) * 4); lg.fillStyle = '#fff6e6'; fit(lg, txt, 920, 900, 96, 30); lg.textAlign = 'center'; lg.textBaseline = 'middle'; lg.fillText(txt, 512, 256); lg.globalAlpha = 1;
    lg.fillStyle = '#e8c46f'; lg.font = `700 30px ${FONT}`; lg.fillText('WAKEKOREA', 512, 440);
    ledT.needsUpdate = true;
  });
  const mirror = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.4), new THREE.MeshPhysicalMaterial({ color: '#e6ecef', metalness: 1, roughness: .04 })); mirror.position.set(-W / 2 + .06, 2.3, .5); mirror.rotation.y = Math.PI / 2; g.add(mirror);
  for (let k = 0; k < 10; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff4dc', emissiveIntensity: 1.5 })); b.position.set(-W / 2 + .12, 1.2 + (k < 5 ? 0 : 2.2), -1.5 + (k % 5)); g.add(b); }
  g.add(at(box(1.2, .9, 4.4, marble), -W / 2 + .6, .45, .5));
  for (let k = 0; k < 6; k++) { const b = beautyBottle(['#f8d7de', '#ffffff', '#e9d7c2'][k % 3], .22); b.position.set(-W / 2 + .7, .9, -1.2 + k * .65); g.add(b); }
  // shoppers + staff
  for (const [x, z, ry, pose] of [[-6, -4.6, Math.PI, 'browse'], [2.2, -4.8, Math.PI, 'browse'], [-2.6, 3.4, 2.4, 'stand'], [6.2, 1.6, -1.6, 'browse']]) { const p = makePerson().setPose(pose); p.group.position.set(x, 0, z); p.group.rotation.y = ry; g.add(p.group); room.updaters.push(p.update); }
  const staff = makePerson({ top: '#1d1d1f', bottom: '#1d1d1f' }).setPose('present'); staff.group.position.set(-1.6, 0, -1.1); g.add(staff.group); room.updaters.push(staff.update);
  g.add(new THREE.HemisphereLight('#fff5ea', '#7a5a44', 1.25));
  for (const [x, z] of [[-6, 2], [6, 2], [0, 5]]) { const L = new THREE.PointLight('#ffe1bc', 22, 16, 1.5); L.position.set(x, 4.4, z); g.add(L); }
  makeDoor(ctx, room, { to: 'campus', x: 0, z: D / 2, wall: 'S', label: roomName('campus'), sub: 'WAKEKOREA', kind: 'glass', w: 2.4, h: 3 });
  room.blockers.push({ x: -1.6, z: .6, r: 1.6 }, { x: 1.6, z: .6, r: 1.6 }, { x: 0, z: .6, r: 1.4 });
  room.bounds = [-9.8, 9.8, -5.6, 7.2]; room.spawn = [0, 6.6, 0];
  return finishRoom(room);
}

// ---------- 06 Help Desk (Mani hologram + microphone)
function buildCS(ctx) {
  const room = newRoom('cs', ctx.world); const g = room.group;
  const W = 15, D = 13, H = 4.6;
  const ft = terrazzo('#f3f0f7'); ft.repeat.set(4, 3);
  shell(room, W, D, H, { floor: new THREE.MeshStandardMaterial({ map: ft, roughness: .3 }), wall: std('#f4f1fa'), ceil: std('#faf8ff') });
  for (let x = -5; x <= 5; x += 2.5) { const lr = new THREE.Mesh(new THREE.TorusGeometry(.7, .04, 8, 40), new THREE.MeshBasicMaterial({ color: '#d9ccff', toneMapped: false })); lr.rotation.x = Math.PI / 2; lr.position.set(x, H - .1, 0); g.add(lr); }
  // reception desk
  const desk = new THREE.Mesh(new RoundedBoxGeometry(6, 1.05, 1.1, 4, .14), std('#a3102a', { roughness: .35 })); desk.position.set(0, .525, -3.4); g.add(desk);
  g.add(at(box(6.1, .06, 1.2, std('#f6f2ea', { roughness: .2 })), 0, 1.08, -3.4));
  const logo = T.textPlane('WAKEKOREA', .32, { font: `900 120px ${FONT}`, color: '#f6d98d' }); logo.position.set(0, .62, -2.83); g.add(logo);
  // Mani hologram on a glowing pedestal
  g.add(at(cyl(1, 1.15, .3, std('#2a1b3a', { metalness: .5, roughness: .3 }), 40), 0, .15, -1));
  const halo = new THREE.Mesh(new THREE.TorusGeometry(1.05, .05, 8, 48), new THREE.MeshBasicMaterial({ color: '#b9a4ff', toneMapped: false })); halo.rotation.x = Math.PI / 2; halo.position.set(0, .32, -1); g.add(halo);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1, 3, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#b9a4ff', transparent: true, opacity: .12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); beam.position.set(0, 1.8, -1); g.add(beam);
  const maniMat = new THREE.MeshBasicMaterial({ map: img('assets/mascot/mani_wave.png'), transparent: true, toneMapped: false, depthWrite: false, side: THREE.DoubleSide });
  const mani = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.85), maniMat); mani.position.set(0, 1.55, -1); g.add(mani);
  const sparkG = new THREE.BufferGeometry(); const sp = []; for (let i = 0; i < 80; i++) sp.push((Math.random() - .5) * 1.8, Math.random() * 2.8, (Math.random() - .5) * 1.8); sparkG.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const sparks = new THREE.Points(sparkG, new THREE.PointsMaterial({ color: '#ffe8ff', size: .05, transparent: true, opacity: .8, depthWrite: false })); sparks.position.set(0, .3, -1); g.add(sparks);
  room.maniPose = pose => { maniMat.map = img(`assets/mascot/mani_${pose}.png`); maniMat.needsUpdate = true; };
  room.updaters.push((dt, t) => { mani.position.y = 1.55 + Math.sin(t * 1.8) * .08; mani.quaternion.copy(ctx.world.camera.quaternion); sparks.rotation.y += dt * .4; halo.scale.setScalar(1 + .05 * Math.sin(t * 3)); });
  // microphone stand: press to talk to Mani
  const mic = new THREE.Group(); mic.position.set(0, 0, 1.6); g.add(mic);
  const metal = std('#2b2b30', { metalness: .85, roughness: .3 });
  mic.add(at(cyl(.28, .3, .04, metal, 32), 0, .02, 0), at(cyl(.02, .02, 1.35, metal, 10), 0, .7, 0));
  const boom = new THREE.Group(); boom.position.y = 1.37; boom.rotation.x = .5; mic.add(boom);
  boom.add(at(cyl(.015, .015, .3, metal, 8), 0, .15, 0));
  const head = new THREE.Mesh(new THREE.CapsuleGeometry(.05, .1, 6, 14), std('#3a3a42', { metalness: .7, roughness: .35 })); head.position.y = .36; boom.add(head);
  const grill = new THREE.Mesh(new THREE.SphereGeometry(.058, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c9c9d2', metalness: .9, roughness: .4, wireframe: true })); grill.position.y = .41; boom.add(grill);
  const micRing = new THREE.Mesh(new THREE.RingGeometry(.45, .55, 48), new THREE.MeshBasicMaterial({ color: '#b9a4ff', transparent: true, opacity: .7, depthWrite: false })); micRing.rotation.x = -Math.PI / 2; micRing.position.y = .03; mic.add(micRing);
  const micLab = dyn(plane(1.9, .42, { double: true }), () => label(Z().cs.mic, { color: ZONE_COLOR.cs, icon: '♪', w: 900, h: 200 })); micLab.position.set(0, 1.95, 0); mic.add(micLab);
  const micHit = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 2.2, 12), new THREE.MeshBasicMaterial({ visible: false })); micHit.position.y = 1.1; mic.add(micHit);
  ctx.world.clickable(micHit, () => ctx.openCS(true), on => micRing.material.opacity = on ? 1 : .7);
  room.updaters.push((dt, t) => { const k = (t * .8) % 1; micRing.scale.setScalar(1 + k * .6); micRing.material.opacity = .8 * (1 - k); micLab.quaternion.copy(ctx.world.camera.quaternion); });
  room.blockers.push({ x: 0, z: 1.6, r: .7 }, { x: 0, z: -1, r: 1.3 });
  // 6 AI staff wall
  const roles = ['docent', 'academy', 'metrics', 'expand', 'pref', 'events'];
  roles.forEach((rid, i) => {
    const x = (i % 3 - 1) * 3.6, y = 3.35 - Math.floor(i / 3) * 1.25;
    const p = dyn(plane(2.1, 1.05), () => { const r = TT().staffRoles[i]; return board({ w: 760, h: 380, kicker: `${r.no} · 24H`, title: r.name, icon: r.icon, lines: [r.role], accent: '#7c3aed', bg: '#1b1029' }); });
    p.position.set(x, y, -D / 2 + .05); g.add(p); world_click(ctx, p, () => ctx.openStaff(rid));
  });
  const wallT = dyn(plane(5, .55), () => label(Z().cs.staffWall + ' · ' + Z().zones.cs.title, { color: ZONE_COLOR.cs, icon: '♪', w: 1400, h: 150 })); wallT.position.set(0, 4.25, -D / 2 + .06); g.add(wallT);
  // lounge sofas + plants + two waiting guests
  const sofaM = std('#ece6f6', { roughness: .9 });
  for (const s of [-1, 1]) { const sg = new THREE.Group(); sg.position.set(s * 6.1, 0, .8); sg.rotation.y = -s * Math.PI / 2; g.add(sg); sg.add(at(box(2.6, .45, .9, sofaM), 0, .23, 0), at(box(2.6, .6, .22, sofaM), 0, .65, -.45)); room.blockers.push({ x: s * 6.1, z: .8, r: 1.4 }); const gp = makePerson().sitAt(.46); gp.group.position.set(.6, 0, .05); sg.add(gp.group); room.updaters.push(gp.update); }
  for (const [x, z] of [[-6.6, -5.6], [6.6, -5.6], [-6.6, 5.6], [6.6, 5.6]]) { g.add(at(cyl(.32, .26, .55, std('#6a5a7a'), 14), x, .28, z)); const pl = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 1), std('#4f8a34', { flatShading: true })); pl.position.set(x, 1.05, z); pl.scale.y = 1.5; g.add(pl); }
  g.add(new THREE.HemisphereLight('#ffffff', '#a89cc0', 1.5));
  for (const [x, z] of [[-4, 0], [4, 0], [0, -2]]) { const L = new THREE.PointLight('#f3eaff', 18, 14, 1.5); L.position.set(x, 3.8, z); g.add(L); }
  makeDoor(ctx, room, { to: 'campus', x: 4.5, z: D / 2, wall: 'S', label: roomName('campus'), sub: 'WAKEKOREA', kind: 'glass', w: 2, h: 2.8 });
  room.bounds = [-6.8, 6.8, -2.6, 5.8]; room.spawn = [4.5, 5, .35]; room.wakeSpawn = [4.2, 4.6, .68];
  return finishRoom(room);
}

export const NEW_ROOMS = { vision: buildVision, showroom: buildShowroom, cs: buildCS };

// ------------------------------------------------------------------ decorate reused WineKorea interiors for WakeKorea
function detoxBoardTex() {
  return canvasTex(1400, 960, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, '#071c1c'); grd.addColorStop(1, '#0f2f2d'); g.fillStyle = grd; rr(g, 6, 6, w - 12, h - 12, 40); g.fill();
    g.strokeStyle = '#2dd4bf'; g.lineWidth = 6; g.stroke();
    g.fillStyle = '#5eead4'; fit(g, Z().detox.title, w - 120, 700, 40); g.textBaseline = 'top'; g.fillText(Z().detox.title, 60, 44);
    g.fillStyle = '#f0fffb'; const ts = fit(g, TT().detoxHero, w - 120, 800, 58, 26); g.fillText(TT().detoxHero, 60, 98);
    // body silhouette with 5 organs
    const cx = 330, top = 230;
    g.fillStyle = 'rgba(240,255,251,.12)'; g.strokeStyle = 'rgba(240,255,251,.5)'; g.lineWidth = 3;
    g.beginPath(); g.arc(cx, top + 40, 42, 0, 6.29); g.fill(); g.stroke();
    rr(g, cx - 95, top + 92, 190, 360, 70); g.fill(); g.stroke();
    const organs = [[cx - 40, top + 210, '#ff8a65'], [cx + 55, top + 245, '#a78bfa'], [cx - 50, top + 300, '#facc15'], [cx, top + 330, '#f472b6'], [cx + 45, top + 380, '#34d399']];
    const names = TT().detoxOrgans;
    organs.forEach(([x, y, c], i) => {
      g.fillStyle = c; g.globalAlpha = .9; g.beginPath(); g.ellipse(x, y, 34, 24, i * .5, 0, 6.29); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = c; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 36, y); g.lineTo(600, 250 + i * 92); g.stroke();
      g.fillStyle = c; g.beginPath(); g.arc(600, 250 + i * 92, 9, 0, 6.29); g.fill();
      g.fillStyle = '#f0fffb'; fit(g, `${i + 1}. ${names[i].k}`, 700, 800, 40, 20); g.textBaseline = 'middle'; g.fillText(`${i + 1}. ${names[i].k}`, 624, 236 + i * 92);
      g.fillStyle = '#b9e8df'; fit(g, names[i].v, 700, 500, 26, 14); g.fillText(names[i].v, 626, 270 + i * 92);
    });
    // 3 steps row
    Z().detox.steps.forEach((s, i) => {
      const x = 60 + i * 440, y = h - 160;
      g.fillStyle = 'rgba(45,212,191,.16)'; rr(g, x, y, 410, 110, 24); g.fill(); g.strokeStyle = '#2dd4bf'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#5eead4'; fit(g, `0${i + 1} ${s.k}`, 380, 800, 40, 18); g.textBaseline = 'top'; g.fillText(`0${i + 1} ${s.k}`, x + 22, y + 14);
      g.fillStyle = '#e6fffa'; fit(g, s.v, 380, 500, 28, 14); g.fillText(s.v, x + 22, y + 66);
    });
  });
}
export function decorateRoom(id, room, ctx) {
  const g = room.group; room.wakeUpd = room.wakeUpd || [];
  const add = u => room.wakeUpd.push(u);
  if (id === 'room') { // detox stay room
    const b = dyn(plane(3.4, 2.33), detoxBoardTex); b.position.set(-6.94, 1.65, .4); b.rotation.y = Math.PI / 2; g.add(b);
    const ped = new THREE.Group(); ped.position.set(6.1, 0, -3.0); g.add(ped);
    ped.add(at(cyl(.4, .45, .7, std('#e9f7f4', { roughness: .3 }), 28), 0, .35, 0));
    glb('detox_orb', s => { s.scale.setScalar(.42); s.position.y = .7; ped.add(s); add(dt => s.rotation.y += dt * .5); });
    room.blockers.push({ x: 6.1, z: -3.0, r: .7 }); room.wakeSpawn = [1.4, 2.4, Math.PI / 2 * .92];
    const guest = makePerson({ top: '#ffffff', bottom: '#e9e2d4' }).sitAt(.48); guest.holdCup(); guest.group.position.set(4, 0, 1.25); guest.group.rotation.y = Math.PI; g.add(guest.group); add(guest.update);
  }
  if (id === 'sauna') {
    const b = dyn(plane(2.4, 1.65), detoxBoardTex); b.position.set(3.45, 1.7, .4); b.rotation.y = -Math.PI / 2; g.add(b);
    for (const x of [-1.1, 1.1]) { const p = makePerson({ top: '#f3efe6', bottom: '#f3efe6' }).sitAt(.68); p.group.position.set(x, 0, -2.15); g.add(p.group); add(p.update); }
  }
  if (id === 'footbath') { // guests with their feet in the warm wine baths
    for (let i = 1; i <= 4; i++) {
      const z = -11 + i * 4.4;
      for (const s of (i % 2 ? [-1, 1] : [1])) { const p = makePerson().setPose('bath'); p.sitAt(.66); p.state.pose = 'bath'; p.group.position.set(s * 1.25, 0, z + (s > 0 ? .3 : -.3)); p.group.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(p.group); add(p.update); }
    }
  }
  if (id === 'cafe') { // tea lounge guests
    [[-4, -2], [4, -2], [-4, 2.5], [0, 2.5]].forEach(([x, z], i) => { seatAround(g, x, z, i % 2 ? 2 : 3, .9, .45, { slots: 4, start: Math.PI / 4 * 0 }).forEach(p => add(p.update)); add(steam(g, x + .2, .9, z, 3)); });
  }
  if (id === 'hall') { // academy: 50 students at 2-3 person seminar tables + "비움·채움·깨움" placard + 3-color product side banners
    // Replace default chairs/desks with custom 2-3 person seminar tables for 50 students
    room.zone.set({ hall: 'L', layout: 'lecture', people: 0 });
    room.zone.group.traverse(o => {
      const p = o.geometry?.parameters;
      if (o.isMesh && p && Math.abs(p.width - 5.2) < .01 && Math.abs(p.height - 2.6) < .01) {
        dyn(o, () => board({ w: 1040, h: 520, kicker: 'WAKE BUSINESS ACADEMY', title: Z().zones.academy.title, lines: TT().academyModules.map(m => `${m.step} · ${m.title}`), accent: '#f0b429' }));
      }
    });
    // Presenter on stage
    const pr = makePerson({ top: '#1d1d1f', bottom: '#1d1d1f' }).setPose('present');
    pr.group.position.set(2.6, .35, -7.5); g.add(pr.group); add(pr.update);

    // Overhead Placard (플랭카드): "비움 · 채움 · 깨움"
    const placard = dyn(plane(12.4, 1.05), () => canvasTex(1600, 140, (gg, w, h) => {
      const gr = gg.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, '#0f766e'); gr.addColorStop(.5, '#9f1239'); gr.addColorStop(1, '#b45309');
      gg.fillStyle = gr; rr(gg, 4, 4, w - 8, h - 8, 22); gg.fill();
      gg.strokeStyle = '#f3d48c'; gg.lineWidth = 5; gg.stroke();
      gg.fillStyle = '#fff9ee'; fit(gg, Z().show.led[0], w - 120, 900, 74, 32);
      gg.textAlign = 'center'; gg.textBaseline = 'middle';
      gg.fillText(Z().show.led[0], w / 2, h / 2 + 2);
    }));
    placard.position.set(0, 3.68, -8.55); g.add(placard);

    // 5 rows × 4 wide 2-3 person tables (2 + 3 + 3 + 2 = 10 students/row × 5 rows = 50 students!)
    const deskTopM = std('#d8c09e', { roughness: .42 });
    const skirtM = std('#5c1426', { roughness: .75 });
    const legM = std('#2b2b30', { metalness: .6, roughness: .4 });
    const chairM = std('#7a1b33', { roughness: .65 });
    const noteM = std('#faf6ef', { roughness: .8 });
    const bottleM = new THREE.MeshPhysicalMaterial({ color: '#cceeff', roughness: .1, transmission: .6, transparent: true, opacity: .7 });
    const tableCols = [
      { cx: -7.8, w: 2.1, seats: 2 },
      { cx: -2.7, w: 3.1, seats: 3 },
      { cx: 2.7, w: 3.1, seats: 3 },
      { cx: 7.8, w: 2.1, seats: 2 },
    ];
    for (let r = 0; r < 5; r++) {
      const cz = -4.6 + r * 2.15;
      for (const col of tableCols) {
        // 2-3 person seminar table with front modesty skirt & legs
        g.add(
          at(box(col.w, .06, .72, deskTopM), col.cx, .75, cz),
          at(box(col.w - .08, .48, .05, skirtM), col.cx, .49, cz - .32),
          at(box(.06, .74, .64, legM), col.cx - col.w / 2 + .08, .37, cz),
          at(box(.06, .74, .64, legM), col.cx + col.w / 2 - .08, .37, cz)
        );
        // Seat 2 or 3 students neatly at each table
        for (let s = 0; s < col.seats; s++) {
          const sx = col.cx + (s - (col.seats - 1) / 2) * .96;
          // Chair (seat + backrest + legs)
          g.add(
            at(box(.46, .06, .44, chairM), sx, .45, cz + .56),
            at(box(.46, .48, .06, chairM), sx, .71, cz + .77),
            at(box(.04, .45, .04, legM), sx - .19, .22, cz + .38),
            at(box(.04, .45, .04, legM), sx + .19, .22, cz + .38),
            at(box(.04, .45, .04, legM), sx - .19, .22, cz + .74),
            at(box(.04, .45, .04, legM), sx + .19, .22, cz + .74)
          );
          // Notebook & water bottle on desk
          g.add(at(box(.28, .015, .21, noteM), sx, .79, cz + .05));
          if ((r + s) % 2 === 0) g.add(at(cyl(.028, .028, .16, bottleM, 10), sx + .22, .86, cz - .12));
          // Seated listening student
          const p = makePerson().setPose('listen');
          p.sitAt(.46); p.state.pose = 'listen';
          p.group.position.set(sx, 0, cz + .55);
          p.group.rotation.y = Math.PI;
          g.add(p.group); add(p.update);
        }
      }
    }

    // Side Standing Banners: 3 distinct color-coded products (Image + Title ONLY!) on both Left & Right walls
    const bannerSpecs = [
      { pid: 'cleanzyme', bg1: '#0b4f4a', bg2: '#072a28', accent: '#2dd4bf', z: -4.2 },
      { pid: 'blackzyme', bg1: '#7f102c', bg2: '#360715', accent: '#fb7185', z: 0.4 },
      { pid: 'wake_x100', bg1: '#92400e', bg2: '#3b1906', accent: '#fbbf24', z: 5.0 },
    ];
    const standM = std('#2b2b30', { metalness: .8, roughness: .3 });
    for (const side of [-1, 1]) {
      const bx = side * 12.2;
      const rotY = -side * Math.PI / 2;
      for (const bs of bannerSpecs) {
        const prod = PRODUCTS.find(x => x.id === bs.pid);
        if (!prod) continue;
        const bg = new THREE.Group(); bg.position.set(bx, 0, bs.z); bg.rotation.y = rotY; g.add(bg);
        // Aluminum standing banner frame
        bg.add(at(box(1.36, .08, .38, standM), 0, .04, 0), at(box(1.32, 2.52, .05, standM), 0, 1.38, -.03));
        // Distinct colored banner backing
        const backMat = new THREE.MeshBasicMaterial({
          toneMapped: false,
          map: canvasTex(512, 1024, (gg, w, h) => {
            const gr = gg.createLinearGradient(0, 0, 0, h);
            gr.addColorStop(0, bs.bg1); gr.addColorStop(1, bs.bg2);
            gg.fillStyle = gr; gg.fillRect(0, 0, w, h);
            gg.strokeStyle = bs.accent; gg.lineWidth = 14; gg.strokeRect(14, 14, w - 28, h - 28);
            gg.fillStyle = bs.accent; gg.fillRect(14, 14, w - 28, 28);
            gg.fillRect(14, h - 42, w - 28, 28);
          })
        });
        bg.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1.24, 2.44), backMat), 0, 1.38, .005));
        // Real product photo (clean square hero inside banner)
        const pPhoto = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.08), new THREE.MeshBasicMaterial({ map: img(productImg(prod)), toneMapped: false }));
        pPhoto.position.set(0, 1.72, .02); bg.add(pPhoto);
        // Product title ONLY (dynamic 7-language!)
        const pTitle = dyn(plane(1.12, .38), () => canvasTex(640, 200, (gg, w, h) => {
          gg.fillStyle = 'rgba(0,0,0,.38)'; rr(gg, 8, 12, w - 16, h - 24, 24); gg.fill();
          gg.strokeStyle = bs.accent; gg.lineWidth = 5; gg.stroke();
          gg.fillStyle = '#fff9f0'; fit(gg, prod.name[LANG] || prod.name.ko, w - 56, 900, 62, 24);
          gg.textAlign = 'center'; gg.textBaseline = 'middle';
          gg.fillText(prod.name[LANG] || prod.name.ko, w / 2, h / 2 + 2);
        }));
        pTitle.position.set(0, .82, .025); bg.add(pTitle);
        world_click(ctx, pPhoto, () => ctx.openProduct(prod));
      }
    }
    room.wakeSpawn = [0, 7.6, 0];
  }
  const inner = room.update;
  room.update = (dt, t) => { inner?.(dt, t); for (const u of room.wakeUpd) u(dt, t); };
}
export { BUILD };
