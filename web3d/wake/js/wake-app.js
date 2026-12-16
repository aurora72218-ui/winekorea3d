// 웨이크코리아 3D 가상체험관 — Blender GLB + Three.js 인터랙티브 + 7개국어 3D 간판/요정 마니 + 6명 24시간 AI 직원
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LANGS, ROOM_ORDER, PRODUCTS, I18N } from './wake-i18n.js';

const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const loaderGLB = new GLTFLoader();
const texLoader = new THREE.TextureLoader();

const state = {
  lang: localStorage.getItem('wk-wake-lang') || 'ko',
  room: 'courtyard',
  voiceOn: false,
  started: false,
  busy: false,
  tipIdx: 0,
  staffRole: 'docent',
  doneModules: new Set(JSON.parse(localStorage.getItem('wk-wake-acad') || '[]')),
};
if (!I18N[state.lang]) state.lang = 'ko';
const T = () => I18N[state.lang];

// ---------------------------------------------------------------- Three.js Renderer & Smooth Natural Movement
const container = $('#scene');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#16080e');
scene.fog = new THREE.FogExp2('#16080e', 0.022);

const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.1, 160);
camera.rotation.order = 'YXZ';

// Warm architectural lighting
const hemi = new THREE.HemisphereLight('#fff2e6', '#2a1018', 1.15);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffe4c4', 1.55);
sun.position.set(10, 18, 12);
scene.add(sun);
const rim = new THREE.PointLight('#ff5a7a', 1.1, 28);
rim.position.set(-8, 6, -6);
scene.add(rim);

// Preload Blender GLB models once (reused cleanly across rooms!)
const glbCache = {};
async function loadGLB(name) {
  if (glbCache[name]) return glbCache[name].clone();
  try {
    const gltf = await loaderGLB.loadAsync(`assets/models/${name}.glb`);
    glbCache[name] = gltf.scene;
    return gltf.scene.clone();
  } catch {
    return new THREE.Group();
  }
}

// High-DPI dynamic multilingual 3D signboard texture
function makeSignTexture(title, sub = '', accent = '#c41230') {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 1024, 256);
  g.addColorStop(0, '#1f0810'); g.addColorStop(1, '#3b0a18');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#e8c46f'; ctx.lineWidth = 8; ctx.strokeRect(10, 10, 1004, 236);
  ctx.fillStyle = accent; ctx.fillRect(10, 10, 1004, 24);
  ctx.fillStyle = '#f8e6b8'; ctx.font = 'bold 54px Pretendard, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(title, 512, sub ? 116 : 136, 940);
  if (sub) {
    ctx.fillStyle = '#f2e4dc'; ctx.font = '600 29px Pretendard, sans-serif';
    ctx.fillText(sub, 512, 184, 940);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePhotoTex(path) {
  const t = texLoader.load(path);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Walking ripple indicator on floor
const rippleGeo = new THREE.RingGeometry(0.18, 0.36, 36);
rippleGeo.rotateX(-Math.PI / 2);
const rippleMat = new THREE.MeshBasicMaterial({ color: '#e8c46f', transparent: true, opacity: 0, side: THREE.DoubleSide });
const ripple = new THREE.Mesh(rippleGeo, rippleMat);
ripple.position.y = 0.03;
scene.add(ripple);
let rippleT = 0;

// Smooth damped camera & walking controller (mouse drag + touch swipe + tap-to-walk + WASD)
const nav = {
  pos: new THREE.Vector3(0, 1.65, 9),
  targetPos: new THREE.Vector3(0, 1.65, 9),
  yaw: 0, targetYaw: 0,
  pitch: -0.04, targetPitch: -0.04,
  walkPhase: 0,
  bounds: 11,
  keys: new Set(),
};

function spawnRipple(pt) {
  ripple.position.set(pt.x, 0.03, pt.z);
  rippleT = 1.0;
}

// Room management & clickable interactables
let roomGroup = new THREE.Group();
scene.add(roomGroup);
let clickables = [];
let animatedMeshes = [];
let dynamicSigns = []; // { mesh, getTitle, getSub, accent }
let floorMesh = null;

function clearRoom() {
  scene.remove(roomGroup);
  roomGroup = new THREE.Group();
  scene.add(roomGroup);
  clickables = [];
  animatedMeshes = [];
  dynamicSigns = [];
  floorMesh = null;
}

function addSign(w, h, pos, rotY, getTitle, getSub, accent = '#c41230') {
  const mat = new THREE.MeshBasicMaterial({ map: makeSignTexture(getTitle(), getSub?.() || '', accent) });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(...pos); m.rotation.y = rotY;
  roomGroup.add(m);
  dynamicSigns.push({ mesh: m, getTitle, getSub, accent });
  return m;
}

function refresh3DSigns() {
  for (const s of dynamicSigns) {
    s.mesh.material.map?.dispose();
    s.mesh.material.map = makeSignTexture(s.getTitle(), s.getSub?.() || '', s.accent);
    s.mesh.material.needsUpdate = true;
  }
}

function addPortalDoor(pos, rotY, targetRoomId, accent = '#e8c46f') {
  const g = new THREE.Group();
  g.position.set(...pos); g.rotation.y = rotY;
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 3.3, 0.22),
    new THREE.MeshStandardMaterial({ color: '#3b0a18', metalness: 0.35, roughness: 0.35 })
  );
  frame.position.y = 1.65;
  g.add(frame);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 2.9),
    new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
  );
  glow.position.set(0, 1.6, 0.13);
  glow.userData = { type: 'door', to: targetRoomId };
  g.add(glow);
  clickables.push(glow);
  // Dynamic 7-language door signboard
  const mat = new THREE.MeshBasicMaterial({ map: makeSignTexture(T().rooms[targetRoomId].short, '', '#c41230') });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.62), mat);
  sign.position.set(0, 3.65, 0.14);
  g.add(sign);
  dynamicSigns.push({ mesh: sign, getTitle: () => T().rooms[targetRoomId].short, getSub: () => '', accent: '#c41230' });
  roomGroup.add(g);
}

function addFloorAndWalls(photoPath, floorColor = '#241219', wallAccent = '#2b0d17', size = 24) {
  const fl = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.65, metalness: 0.12 })
  );
  fl.rotation.x = -Math.PI / 2;
  roomGroup.add(fl);
  floorMesh = fl;

  // Subtle floor grid rings for natural spatial depth
  const grid = new THREE.GridHelper(size, 16, '#5c2434', '#2e121c');
  grid.position.y = 0.01;
  roomGroup.add(grid);

  // Curved real-photo panoramic backdrop wall (reuses WineKorea clean real facility photos!)
  if (photoPath) {
    const tex = makePhotoTex(photoPath);
    const cyl = new THREE.Mesh(
      new THREE.CylinderGeometry(size * 0.56, size * 0.56, 8.5, 48, 1, true, Math.PI * 0.2, Math.PI * 1.6),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide })
    );
    cyl.position.y = 4.2;
    roomGroup.add(cyl);
  }
  // Subtle warm ceiling ring light
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(6.5, 0.08, 12, 48),
    new THREE.MeshBasicMaterial({ color: '#f3d48c' })
  );
  ring.rotation.x = Math.PI / 2; ring.position.y = 7.4;
  roomGroup.add(ring);
}

// ---------------------------------------------------------------- Build Each of the 6 WakeKorea Rooms
async function buildRoom(id) {
  clearRoom();
  nav.pos.set(0, 1.65, 8.8);
  nav.targetPos.set(0, 1.65, 8.8);
  nav.yaw = 0; nav.targetYaw = 0;
  nav.pitch = -0.04; nav.targetPitch = -0.04;
  nav.bounds = 10.5;

  if (id === 'courtyard') {
    scene.background = new THREE.Color('#1a0c12');
    addFloorAndWalls('../assets/photos/clean/main_panorama2.jpg', '#2b241d', '#3a101d', 28);
    // Blender 3D WakeKorea Hero Monument
    const mon = await loadGLB('wake_monument');
    mon.position.set(0, 0, -2.0);
    roomGroup.add(mon);
    animatedMeshes.push({ obj: mon, spin: 0.14 });
    // Multilingual main hero signboard
    addSign(7.2, 1.8, [0, 5.1, -2.0], 0, () => T().rooms.courtyard.sign, () => T().subBrand, '#c41230');
    // Glowing portals to key WakeKorea zones
    addPortalDoor([-6.2, 0, -4.5], 0.45, 'detox', '#2dd4bf');
    addPortalDoor([-2.4, 0, -7.2], 0.15, 'products', '#e8c46f');
    addPortalDoor([2.4, 0, -7.2], -0.15, 'business', '#f43f5e');
    addPortalDoor([6.2, 0, -4.5], -0.45, 'academy', '#fbbf24');
  }

  else if (id === 'detox') {
    scene.background = new THREE.Color('#09191a');
    addFloorAndWalls('../assets/photos/clean/restaurant.jpg', '#102424', '#0f2d2c', 24);
    // Blender 3D 5-Organ Detox Centerpiece
    const orb = await loadGLB('detox_orb');
    orb.position.set(0, 0, -1.5); orb.scale.setScalar(1.35);
    roomGroup.add(orb);
    animatedMeshes.push({ obj: orb, spin: 0.42, bob: 0.08 });
    // Hero Detox Signboard ("해독 시스템을 통해 가벼운 몸의 느낌으로 리프레시해요" in all 7 languages!)
    addSign(8.4, 2.1, [0, 4.9, -4.8], 0, () => T().detoxHero, () => T().detoxSub, '#0d9488');
    // 5 floating organ plaques around the Blender orb
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(ang) * 4.4, z = -1.5 + Math.sin(ang) * 3.4;
      addSign(2.6, 0.9, [x, 1.75, z], -ang + Math.PI / 2, () => T().detoxOrgans[i].k, () => '5-ORGAN DETOX', '#0f766e');
    }
    addPortalDoor([-6.5, 0, 2.5], 1.1, 'courtyard', '#e8c46f');
    addPortalDoor([6.5, 0, 2.5], -1.1, 'products', '#e8c46f');
  }

  else if (id === 'products') {
    scene.background = new THREE.Color('#190810');
    addFloorAndWalls('../assets/photos/clean/gallery.jpg', '#241118', '#330c18', 26);
    addSign(7.8, 1.85, [0, 5.2, -6.2], 0, () => T().rooms.products.sign, () => T().rooms.products.sub, '#c41230');
    // Place all 7 real WakeKorea flagship products on Blender-exported pedestals in a curved gallery arc!
    const pedBase = await loadGLB('showroom_pedestal');
    for (let i = 0; i < PRODUCTS.length; i++) {
      const p = PRODUCTS[i];
      const ang = ((i - 3) / 3) * 0.95;
      const x = Math.sin(ang) * 7.2, z = -Math.cos(ang) * 6.4 + 2.2;
      const ped = pedBase.clone();
      ped.position.set(x, 0, z);
      roomGroup.add(ped);

      // Real product image frame above pedestal (clickable!)
      const pTex = makePhotoTex(p.img);
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(1.42, 1.48, 0.1),
        [
          new THREE.MeshStandardMaterial({ color: '#c9973e', metalness: 0.7, roughness: 0.25 }),
          new THREE.MeshStandardMaterial({ color: '#c9973e', metalness: 0.7, roughness: 0.25 }),
          new THREE.MeshStandardMaterial({ color: '#c9973e', metalness: 0.7, roughness: 0.25 }),
          new THREE.MeshStandardMaterial({ color: '#c9973e', metalness: 0.7, roughness: 0.25 }),
          new THREE.MeshBasicMaterial({ map: pTex }),
          new THREE.MeshStandardMaterial({ color: '#3b0a18' }),
        ]
      );
      frame.position.set(x, 1.98, z);
      frame.rotation.y = -ang;
      frame.userData = { type: 'product', product: p };
      roomGroup.add(frame);
      clickables.push(frame);
      animatedMeshes.push({ obj: frame, bob: 0.04, phase: i * 0.9 });

      // Multilingual product name plaque
      addSign(1.75, 0.45, [x, 3.02, z], -ang, () => p.name[state.lang] || p.name.ko, () => '', '#c41230');
    }
    addPortalDoor([-7.2, 0, 3.5], 1.2, 'detox', '#2dd4bf');
    addPortalDoor([7.2, 0, 3.5], -1.2, 'business', '#f43f5e');
  }

  else if (id === 'business') {
    scene.background = new THREE.Color('#160711');
    addFloorAndWalls('../assets/photos/clean/tasting.jpg', '#1f101a', '#2c0b1d', 24);
    const mon = await loadGLB('wake_monument');
    mon.position.set(0, 0, -3.5); mon.scale.setScalar(0.85);
    roomGroup.add(mon);
    animatedMeshes.push({ obj: mon, spin: 0.18 });
    addSign(7.8, 1.9, [0, 5.0, -4.5], 0, () => T().rooms.business.sign, () => T().rooms.business.sub, '#c41230');
    // 4 interactive system pillars (Company / Products / Comp Plan / Business System)
    const keys = [
      () => T().nav[0], () => T().nav[2], () => T().nav[1], () => T().btnStaff
    ];
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 3.6;
      const m = addSign(2.9, 1.0, [x, 2.0, -0.8 - Math.abs(i - 1.5) * 0.6], -x * 0.06, keys[i], () => `STEP 0${i + 1}`, '#9f1239');
      m.userData = { type: 'openStaff', role: i === 3 ? 'metrics' : 'academy' };
      clickables.push(m);
    }
    addPortalDoor([-6.6, 0, 2.5], 1.1, 'products', '#e8c46f');
    addPortalDoor([6.6, 0, 2.5], -1.1, 'academy', '#fbbf24');
  }

  else if (id === 'academy') {
    scene.background = new THREE.Color('#140c10');
    addFloorAndWalls('../assets/photos/clean/main_front.jpg', '#221712', '#2c1814', 24);
    // Blender 3D Academy Podium
    const pod = await loadGLB('academy_podium');
    pod.position.set(0, 0, -2.5); pod.scale.setScalar(1.25);
    roomGroup.add(pod);
    addSign(8.2, 2.0, [0, 4.6, -5.8], 0, () => T().rooms.academy.sign, () => T().rooms.academy.sub, '#b45309');
    // Curved lecture seating rows
    const seatMat = new THREE.MeshStandardMaterial({ color: '#6b1227', roughness: 0.5 });
    for (let r = 0; r < 3; r++) {
      for (let c = -3; c <= 3; c++) {
        const ch = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.75, 0.65), seatMat);
        ch.position.set(c * 1.35, 0.38, 1.5 + r * 1.9);
        roomGroup.add(ch);
      }
    }
    addPortalDoor([-6.6, 0, 2.8], 1.1, 'business', '#f43f5e');
    addPortalDoor([6.6, 0, 2.8], -1.1, 'stay', '#2dd4bf');
  }

  else if (id === 'stay') {
    scene.background = new THREE.Color('#130c18');
    addFloorAndWalls('../assets/photos/clean/footbath.jpg', '#251a14', '#2a1820', 24);
    const orb = await loadGLB('detox_orb');
    orb.position.set(0, 0, -2.2);
    roomGroup.add(orb);
    animatedMeshes.push({ obj: orb, spin: 0.25, bob: 0.06 });
    addSign(7.8, 1.9, [0, 4.9, -5.0], 0, () => T().rooms.stay.sign, () => T().rooms.stay.sub, '#6d28d9');
    addPortalDoor([-6.4, 0, 2.6], 1.1, 'academy', '#fbbf24');
    addPortalDoor([6.4, 0, 2.6], -1.1, 'courtyard', '#e8c46f');
  }
}

// ---------------------------------------------------------------- Room Transitions & Smooth Navigation Input
async function goRoom(id) {
  if (state.busy || !I18N.ko.rooms[id]) return;
  state.busy = true;
  $('#fade').classList.add('on');
  await sleep(340);
  state.room = id;
  await buildRoom(id);
  renderRoomUI();
  renderDrawerForRoom(id, false);
  $('#fade').classList.remove('on');
  state.busy = false;
  if (state.voiceOn) playManiVoice(id);
}

// Pointer / Touch look + tap-to-walk raycasting
const raycaster = new THREE.Raycaster();
const ptr = new THREE.Vector2();
let dragging = false, movedDist = 0, lastX = 0, lastY = 0;

renderer.domElement.addEventListener('pointerdown', e => {
  dragging = true; movedDist = 0; lastX = e.clientX; lastY = e.clientY;
});
window.addEventListener('pointermove', e => {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  movedDist += Math.hypot(dx, dy);
  nav.targetYaw += dx * 0.0042;
  nav.targetPitch = Math.max(-0.55, Math.min(0.45, nav.targetPitch + dy * 0.0032));
});
window.addEventListener('pointerup', e => {
  if (!dragging) return;
  dragging = false;
  if (movedDist > 9 || !state.started) return;
  // Tap / Click interaction!
  const rect = renderer.domElement.getBoundingClientRect();
  ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(ptr, camera);

  const hits = raycaster.intersectObjects(clickables, false);
  if (hits.length) {
    const ud = hits[0].object.userData;
    if (ud.type === 'door') return goRoom(ud.to);
    if (ud.type === 'product') return openProductModal(ud.product);
    if (ud.type === 'openStaff') return openStaffModal(ud.role);
  }
  if (floorMesh) {
    const fhit = raycaster.intersectObject(floorMesh, false);
    if (fhit.length) {
      const p = fhit[0].point;
      nav.targetPos.x = Math.max(-nav.bounds, Math.min(nav.bounds, p.x));
      nav.targetPos.z = Math.max(-nav.bounds, Math.min(nav.bounds, p.z));
      spawnRipple(nav.targetPos);
    }
  }
});

renderer.domElement.addEventListener('wheel', e => {
  if (!state.started) return;
  const fwd = new THREE.Vector3(-Math.sin(nav.yaw), 0, -Math.cos(nav.yaw));
  nav.targetPos.addScaledVector(fwd, -Math.sign(e.deltaY) * 1.4);
  nav.targetPos.x = Math.max(-nav.bounds, Math.min(nav.bounds, nav.targetPos.x));
  nav.targetPos.z = Math.max(-nav.bounds, Math.min(nav.bounds, nav.targetPos.z));
}, { passive: true });

window.addEventListener('keydown', e => nav.keys.add(e.code));
window.addEventListener('keyup', e => nav.keys.delete(e.code));
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Animation Loop with smooth exponential damping & natural walking head-bob
const clock = new THREE.Clock();
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // Keyboard smooth velocity
  const speed = 5.5 * dt;
  const fwd = new THREE.Vector3(-Math.sin(nav.yaw), 0, -Math.cos(nav.yaw));
  const right = new THREE.Vector3(Math.cos(nav.yaw), 0, -Math.sin(nav.yaw));
  if (nav.keys.has('KeyW') || nav.keys.has('ArrowUp')) nav.targetPos.addScaledVector(fwd, speed);
  if (nav.keys.has('KeyS') || nav.keys.has('ArrowDown')) nav.targetPos.addScaledVector(fwd, -speed);
  if (nav.keys.has('KeyA') || nav.keys.has('ArrowLeft')) nav.targetPos.addScaledVector(right, -speed);
  if (nav.keys.has('KeyD') || nav.keys.has('ArrowRight')) nav.targetPos.addScaledVector(right, speed);
  nav.targetPos.x = Math.max(-nav.bounds, Math.min(nav.bounds, nav.targetPos.x));
  nav.targetPos.z = Math.max(-nav.bounds, Math.min(nav.bounds, nav.targetPos.z));

  // Smooth exponential damping
  const damp = 1 - Math.exp(-6.5 * dt);
  const prevX = nav.pos.x, prevZ = nav.pos.z;
  nav.pos.lerp(nav.targetPos, damp);
  nav.yaw += (nav.targetYaw - nav.yaw) * (1 - Math.exp(-9 * dt));
  nav.pitch += (nav.targetPitch - nav.pitch) * (1 - Math.exp(-9 * dt));

  const moved = Math.hypot(nav.pos.x - prevX, nav.pos.z - prevZ);
  if (moved > 0.004) nav.walkPhase += moved * 3.8;
  const bob = Math.sin(nav.walkPhase) * Math.min(moved * 1.4, 0.04);

  camera.position.set(nav.pos.x, 1.65 + bob, nav.pos.z);
  camera.rotation.set(nav.pitch, nav.yaw, 0, 'YXZ');

  // Floor ripple decay
  if (rippleT > 0) {
    rippleT = Math.max(0, rippleT - dt * 1.7);
    ripple.scale.setScalar(1 + (1 - rippleT) * 2.1);
    rippleMat.opacity = rippleT * 0.85;
  }

  // Gentle Blender GLB & product motion
  for (const a of animatedMeshes) {
    if (a.spin) a.obj.rotation.y += a.spin * dt;
    if (a.bob) a.obj.position.y += Math.sin(t * 2.2 + (a.phase || 0)) * a.bob * dt * 2;
  }
  renderer.render(scene, camera);
}
tick();

// ---------------------------------------------------------------- Fairy Docent "마니" (7-Language Voice)
const maniAudio = new Audio();
maniAudio.preload = 'none';
let maniPlaying = false;

function setManiPose(pose) {
  $('#mascotImg').src = `../assets/mascot/mani_${pose}.png`;
}
function stopManiVoice() {
  maniAudio.pause(); maniAudio.currentTime = 0; maniPlaying = false;
  $('#mascotSpeak').textContent = T().maniSpeak;
}
function playManiVoice(roomId, { toggle = false } = {}) {
  if (toggle && maniPlaying && !maniAudio.paused) { stopManiVoice(); setManiPose('idle'); return; }
  stopManiVoice();
  maniPlaying = true;
  setManiPose('talk');
  $('#mascotSpeak').textContent = T().maniStop;
  maniAudio.src = `assets/audio/${state.lang}/${roomId}.mp3?v=1`;
  maniAudio.onended = () => { maniPlaying = false; $('#mascotSpeak').textContent = T().maniSpeak; setManiPose('cheer'); };
  maniAudio.onerror = () => { maniPlaying = false; $('#mascotSpeak').textContent = T().maniSpeak; };
  maniAudio.play().catch(() => { maniPlaying = false; $('#mascotSpeak').textContent = T().maniSpeak; });
}

// ---------------------------------------------------------------- UI Rendering (7 Languages Synchronized!)
function renderLangButtons() {
  const html = LANGS.map(l => `<button class="lang-btn ${l.code === state.lang ? 'active' : ''}" data-lang="${l.code}">${l.flag} ${l.short}</button>`).join('');
  $('#langSwitch').innerHTML = html;
  $('#introLangs').innerHTML = html;
  $('#mascotLangs').innerHTML = LANGS.map(l => `<button class="m-lang ${l.code === state.lang ? 'active' : ''}" data-lang="${l.code}">${l.short}</button>`).join('');
}

function setLang(code, { speak = true } = {}) {
  if (!I18N[code]) return;
  state.lang = code;
  localStorage.setItem('wk-wake-lang', code);
  document.documentElement.lang = code;
  renderLangButtons();
  applyAllUIText();
  refresh3DSigns();
  if (!$('#staffModal').hidden) renderStaffModal();
  if (state.started && speak) {
    state.voiceOn = true; syncVoiceBtn();
    playManiVoice(state.room);
  }
}

function syncVoiceBtn() {
  $('#btnVoice').setAttribute('aria-pressed', state.voiceOn);
  $('#btnVoice').innerHTML = `🎙️ <b>${state.voiceOn ? T().voiceOn : T().voiceOff}</b>`;
}

function applyAllUIText() {
  const t = T();
  $('#introTitle').textContent = t.brand;
  $('#introSub').textContent = t.subBrand;
  $('#introDetox').textContent = '✨ ' + t.detoxHero;
  $('#btnStartVoice').textContent = t.startVoice;
  $('#btnStartQuiet').textContent = t.startQuiet;
  $('#introHint').textContent = t.hintMove;
  $('#btnStaff').textContent = t.btnStaff;
  $('#btnWineLink').textContent = t.btnWineLink;
  $('#mascotName').textContent = t.maniName;
  $('#mascotSpeak').textContent = maniPlaying ? t.maniStop : t.maniSpeak;
  $('#mascotNext').textContent = t.maniNext;
  syncVoiceBtn();

  // Crimson Official Top Navigation Bar
  const navMap = ['courtyard', 'business', 'products', 'products', 'products', 'products', 'staff', 'academy'];
  $('#crimsonNav').innerHTML = t.nav.map((label, i) => `<button data-nav="${navMap[i]}">${label}</button>`).join('');

  // Bottom 6-Room Tabs
  $('#tabs').innerHTML = ROOM_ORDER.map(rid => `<button class="${rid === state.room ? 'active' : ''}" data-room="${rid}">${t.rooms[rid].short}</button>`).join('');

  renderRoomUI();
  if ($('#drawer').classList.contains('on')) renderDrawerForRoom(state.room, true);
}

function renderRoomUI() {
  const t = T(), r = t.rooms[state.room];
  $('#roomBanner').hidden = !state.started;
  $('#rbTitle').textContent = r.title;
  $('#rbSub').textContent = r.sub;
  $('#rbActions').innerHTML = `
    <button class="btn teal sm" id="btnOpenDetail">📋 ${r.short}</button>
    <button class="btn gold sm" id="btnOpenAcad">${t.btnAcademy}</button>
    <button class="btn crimson sm" id="btnOpenStaff2">${t.btnStaff}</button>
  `;
  $('#btnOpenDetail').onclick = () => renderDrawerForRoom(state.room, true);
  $('#btnOpenAcad').onclick = () => { if (state.room !== 'academy') goRoom('academy'); renderDrawerForRoom('academy', true); };
  $('#btnOpenStaff2').onclick = () => openStaffModal('docent');

  state.tipIdx = 0;
  $('#mascotText').textContent = r.tips[0];
  $('#mascotBubble').hidden = false;
  setManiPose(state.room === 'detox' ? 'cheer' : state.room === 'courtyard' ? 'wave' : 'talk');
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.room === state.room));
}

// ---------------------------------------------------------------- Right Drawer (Detox / Products / Business / Academy / Stay)
function renderDrawerForRoom(id, open = true) {
  const t = T();
  const r = t.rooms[id];
  $('#drTitle').textContent = r.title;
  let h = '';
  if (id === 'detox') {
    h += `<div class="card-item detox"><h4>✨ ${t.detoxHero}</h4><p style="margin:0">${t.detoxSub}</p></div>`;
    h += t.detoxOrgans.map((o, i) => `<div class="card-item"><h4>0${i + 1}. ${o.k}</h4><p style="margin:0;color:#d9c8c0">${o.v}</p></div>`).join('');
  } else if (id === 'products') {
    h += `<div class="prod-grid">${PRODUCTS.map(p => `
      <button class="prod-tile" data-pid="${p.id}">
        <img src="${p.img}" alt="${p.name[state.lang]}">
        <div class="pt-in"><div class="pt-tag">${p.tag}</div><div class="pt-name">${p.name[state.lang]}</div></div>
      </button>`).join('')}</div>`;
  } else if (id === 'academy') {
    const pct = Math.round((state.doneModules.size / t.academyModules.length) * 100);
    h += `<div class="card-item detox"><h4>🎓 ${t.btnAcademy} (${pct}%)</h4><div class="progress"><i style="width:${pct}%"></i></div></div>`;
    h += t.academyModules.map(m => {
      const done = state.doneModules.has(m.id);
      return `<div class="acad-item ${done ? 'done' : ''}">
        <button class="acad-check" data-mod="${m.id}">${done ? '✓' : ''}</button>
        <div><div style="font-size:11px;color:#e8c46f;font-weight:700">${m.step} · ${m.dur}</div>
        <div style="font-weight:700;margin:2px 0">${m.title}</div>
        <div style="font-size:12px;color:#cab8b0">${m.desc}</div></div>
      </div>`;
    }).join('');
  } else {
    h += `<div class="card-item"><h4>${r.title}</h4><p style="margin:0">${r.sub}</p></div>`;
    h += `<div class="card-item detox"><h4>✨ ${t.detoxHero}</h4><p style="margin:0">${t.answers.detox}</p></div>`;
    h += `<div class="card-item"><h4>💼 ${t.nav[1]}</h4><p style="margin:0">${t.answers.plan}</p></div>`;
    h += `<button class="btn crimson" style="width:100%;justify-content:center" id="drToStaff">${t.btnStaff}</button>`;
  }
  $('#drBody').innerHTML = h;
  $('#drBody').onclick = e => {
    const pt = e.target.closest('[data-pid]');
    if (pt) { const p = PRODUCTS.find(x => x.id === pt.dataset.pid); if (p) openProductModal(p); }
    const mc = e.target.closest('[data-mod]');
    if (mc) {
      const mid = mc.dataset.mod;
      if (state.doneModules.has(mid)) state.doneModules.delete(mid); else state.doneModules.add(mid);
      localStorage.setItem('wk-wake-acad', JSON.stringify([...state.doneModules]));
      renderDrawerForRoom('academy', true);
    }
    if (e.target.closest('#drToStaff')) openStaffModal('docent');
  };
  if (open) $('#drawer').classList.add('on');
}

function openProductModal(p) {
  $('#prodCard').innerHTML = `
    <img src="${p.img}" alt="${p.name[state.lang]}">
    <div class="pc-in">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <span style="font-size:11px;color:#e8c46f;font-weight:700">${p.tag}</span>
        <button class="icon-x" id="pmClose">×</button>
      </div>
      <h3>${p.name[state.lang]}</h3>
      <p>${p.desc[state.lang]}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn crimson sm" href="${p.url}" target="_blank" rel="noopener">🛒 wakekor.co.kr</a>
        <button class="btn pill sm" id="pmAsk">🤖 ${T().staffRoles[0].name}</button>
      </div>
    </div>`;
  $('#prodModal').hidden = false;
  $('#pmClose').onclick = () => $('#prodModal').hidden = true;
  $('#pmAsk').onclick = () => { $('#prodModal').hidden = true; openStaffModal('docent'); };
}

// ---------------------------------------------------------------- 24/7 AI Staff Center (6 Roles + Live Charts)
function staffVisualHTML(roleId) {
  if (roleId === 'metrics') {
    const pts = [18, 28, 39, 52, 68, 86, 108, 134, 165, 210, 275, 340];
    const poly = pts.map((v, i) => `${26 + i * 44},${112 - v * 0.28}`).join(' ');
    return `<div style="font-size:12px;font-weight:700;color:#e8c46f;margin-bottom:4px">📈 24M Member & Revenue Growth (+340% / +48% Post-Detox)</div>
      <svg viewBox="0 0 540 128" style="width:100%;height:110px;display:block">
        <polyline fill="none" stroke="#2dd4bf" stroke-width="3.5" points="${poly}"/>
        ${pts.map((v, i) => `<circle cx="${26 + i * 44}" cy="${112 - v * 0.28}" r="4" fill="#e8c46f"/>`).join('')}
      </svg>`;
  }
  if (roleId === 'pref') {
    const bars = [
      { l: '5-Organ Detox', p: 42, c: '#2dd4bf' },
      { l: 'Business Academy', p: 24, c: '#e8c46f' },
      { l: 'Stay & Healing Camp', p: 19, c: '#f472b6' },
      { l: 'Product Experience', p: 15, c: '#fb923c' },
    ];
    return bars.map(b => `<div style="margin-bottom:6px;font-size:11.5px">
      <div style="display:flex;justify-content:space-between"><span>${b.l}</span><b>${b.p}%</b></div>
      <div style="height:7px;background:rgba(255,255,255,.1);border-radius:99px;overflow:hidden;margin-top:2px">
        <div style="width:${b.p}%;height:100%;background:${b.c}"></div>
      </div></div>`).join('');
  }
  if (roleId === 'expand') {
    return `<div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px">
      ${LANGS.map(l => `<span class="btn pill sm" style="pointer-events:none">${l.flag} ${l.label} LIVE</span>`).join('')}
    </div>`;
  }
  return '';
}

function answerStaff(roleId, q) {
  const a = T().answers;
  const s = q.toLowerCase();
  if (/해독|오장|detox|デトックス|排毒|clean|간|장/.test(s)) return a.detox;
  if (/제품|상품|product|製品|產品|클린|블랙|x-100|큐민|이뮨/.test(s)) return a.product;
  if (/보상|수당|플랜|plan|報酬|獎勵|sv|vip/.test(s)) return a.plan;
  if (/아카데미|학습|교육|academy|アカデミー|學院|step/.test(s)) return a.academy;
  if (/매출|증감|성장|추이|revenue|growth|売上|營收/.test(s)) return a.metrics;
  if (/확장|글로벌|해외|expand|global|拡張|擴展/.test(s)) return a.expand;
  if (/선호|인기|랭킹|pref|top|人気|排行/.test(s)) return a.pref;
  if (/이벤트|소식|세미나|event|news|イベント|活動/.test(s)) return a.events;
  const map = { docent: a.company, academy: a.academy, metrics: a.metrics, expand: a.expand, pref: a.pref, events: a.events };
  return map[roleId] || a.company;
}

function renderStaffModal() {
  const t = T();
  $('#staffTitle').textContent = t.staffTitle;
  $('#staffSub').textContent = t.staffSub;
  $('#staffInput').placeholder = t.staffAskPh;
  $('#staffSend').textContent = t.staffSend;

  $('#staffList').innerHTML = t.staffRoles.map(r => `
    <button class="staff-tab ${r.id === state.staffRole ? 'active' : ''}" data-srole="${r.id}">
      <b>${r.no}. ${r.icon} ${r.name}</b><span>${r.role}</span>
    </button>`).join('');

  const cur = t.staffRoles.find(r => r.id === state.staffRole) || t.staffRoles[0];
  $('#staffVisual').innerHTML = staffVisualHTML(cur.id);
  $('#staffChat').innerHTML = `<div class="msg ai"><b>${cur.icon} ${cur.name}</b><br>${cur.greet}</div>`;
  $('#staffQuick').innerHTML = cur.quick.map(q => `<button type="button" data-q="${q}">${q}</button>`).join('');
}

function pushStaffQA(q) {
  const chat = $('#staffChat');
  chat.insertAdjacentHTML('beforeend', `<div class="msg user">${q}</div>`);
  const ans = answerStaff(state.staffRole, q);
  chat.insertAdjacentHTML('beforeend', `<div class="msg ai">${ans}</div>`);
  chat.scrollTop = chat.scrollHeight;
}

function openStaffModal(roleId = 'docent') {
  state.staffRole = roleId;
  $('#staffModal').hidden = false;
  renderStaffModal();
}

// ---------------------------------------------------------------- Boot & Wire Events
(async function boot() {
  renderLangButtons();
  applyAllUIText();
  $('#progBar').style.width = '40%';
  await buildRoom('courtyard');
  $('#progBar').style.width = '100%';
  $('#startRow').hidden = false;

  const start = withVoice => {
    state.started = true;
    state.voiceOn = withVoice;
    syncVoiceBtn();
    $('#loader').classList.add('out');
    setTimeout(() => $('#loader').remove(), 650);
    $('#topbar').classList.add('on');
    $('#tabs').classList.add('on');
    $('#mascot').hidden = false;
    renderRoomUI();
    if (withVoice) playManiVoice(state.room);
  };
  $('#btnStartVoice').onclick = () => start(true);
  $('#btnStartQuiet').onclick = () => start(false);

  // Language switches (intro, topbar, mascot)
  document.addEventListener('click', e => {
    const lb = e.target.closest('[data-lang]');
    if (lb) setLang(lb.dataset.lang, { speak: state.started });
    const nb = e.target.closest('[data-nav]');
    if (nb) {
      const target = nb.dataset.nav;
      if (target === 'staff') openStaffModal('docent');
      else goRoom(target);
    }
    const tb = e.target.closest('#tabs [data-room]');
    if (tb) goRoom(tb.dataset.room);
  });

  $('#btnHome').onclick = () => goRoom('courtyard');
  $('#btnVoice').onclick = () => {
    state.voiceOn = !state.voiceOn; syncVoiceBtn();
    if (state.voiceOn) playManiVoice(state.room); else stopManiVoice();
  };
  $('#btnStaff').onclick = () => openStaffModal('docent');
  $('#drClose').onclick = () => $('#drawer').classList.remove('on');
  $('#staffClose').onclick = () => $('#staffModal').hidden = true;
  $('#staffModal').onclick = e => { if (e.target.id === 'staffModal') $('#staffModal').hidden = true; };
  $('#prodModal').onclick = e => { if (e.target.id === 'prodModal') $('#prodModal').hidden = true; };

  $('#staffList').onclick = e => {
    const b = e.target.closest('[data-srole]');
    if (b) { state.staffRole = b.dataset.srole; renderStaffModal(); }
  };
  $('#staffQuick').onclick = e => {
    const q = e.target.closest('[data-q]')?.dataset.q;
    if (q) pushStaffQA(q);
  };
  $('#staffForm').onsubmit = e => {
    e.preventDefault();
    const q = $('#staffInput').value.trim();
    if (!q) return;
    $('#staffInput').value = '';
    pushStaffQA(q);
  };

  // Mascot controls
  $('#mascotClose').onclick = () => { stopManiVoice(); $('#mascotBubble').hidden = true; setManiPose('idle'); };
  $('#mascotBtn').onclick = () => {
    const bub = $('#mascotBubble');
    bub.hidden = !bub.hidden;
    if (!bub.hidden) { state.voiceOn = true; syncVoiceBtn(); playManiVoice(state.room); }
    else { stopManiVoice(); setManiPose('idle'); }
  };
  $('#mascotSpeak').onclick = () => { state.voiceOn = true; syncVoiceBtn(); playManiVoice(state.room, { toggle: true }); };
  $('#mascotNext').onclick = () => {
    const tips = T().rooms[state.room].tips;
    state.tipIdx = (state.tipIdx + 1) % tips.length;
    $('#mascotText').textContent = tips[state.tipIdx];
    setManiPose(state.tipIdx % 2 === 0 ? 'talk' : 'cheer');
  };
})();
