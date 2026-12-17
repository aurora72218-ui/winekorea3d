// WakeKorea 3D — orchestrator: real 3D campus walk (first person) + aerial orbit + cinematic flights,
// category interiors, 7-language UI and 3D signage, fairy docent Mani, 24h AI staff, voice help desk (free STT), wine-train route.
import * as THREE from 'three';
import { World, isMobile } from '../../js/world.js';
import { FP } from '../../js/fp.js';
import { LANGS, PRODUCTS, I18N } from './wake-i18n.js';
import { ZT, ZONE_ORDER, ZONE_COLOR, ZONE_ICON, STT_LANG, WHISPER_LANG } from './wake-zones-i18n.js';
import { buildCampus, NEW_ROOMS, BUILD, decorateRoom, relabelDoors, mapDoor, setSceneLang, BEACONS, roomName, productImg } from './wake-scenes.js';

const $ = s => document.querySelector(s);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(() => r()));

// ------------------------------------------------------------------ smooth first-person walker (eases in/out, glides the camera)
class WakeFP extends FP {
  constructor(world) { super(world); this.vel = 0; this.camPos = new THREE.Vector3(); this.sYaw = 0; this.sPitch = 0; this.speedMul = 1; this.phase = 0; this.glide = false; }
  enter(room, pos, yaw, { glide = false } = {}) {
    this.glide = glide; this.vel = 0;
    if (glide) { this.camPos.copy(this.cam.position); const d = new THREE.Vector3(); this.cam.getWorldDirection(d); this.sYaw = Math.atan2(-d.x, -d.z); this.sPitch = Math.asin(THREE.MathUtils.clamp(d.y, -1, 1)); }
    super.enter(room, pos, yaw);
    this.speedMul = room.id === 'campus' ? 2.3 : 1;
  }
  update(dt) {
    if (!this.enabled || !this.room) return;
    const k = this.keys; let f = 0, s = 0, turn = 0;
    if (k.has('w') || k.has('arrowup')) f += 1; if (k.has('s') || k.has('arrowdown')) f -= 1;
    if (k.has('a')) s -= 1; if (k.has('d')) s += 1;
    if (k.has('arrowleft')) turn += 1; if (k.has('arrowright')) turn -= 1;
    this.yaw += turn * dt * 1.7;
    const vmax = 2.6 * this.speedMul;
    if (f || s) {
      this.target = null; this.vel += (vmax - this.vel) * Math.min(1, dt * 4);
      const d = this.dir(), side = new THREE.Vector3(-d.z, 0, d.x);
      this.pos.addScaledVector(d, f * dt * this.vel).addScaledVector(side, s * dt * this.vel * .8); this.clamp();
    } else if (this.target) {
      const d = this.target.clone().sub(this.pos); d.y = 0; const L = d.length();
      const want = Math.min(vmax, L * 1.6 + .25); this.vel += (want - this.vel) * Math.min(1, dt * 3.2);
      if (L < .05) { this.target = null; }
      else {
        this.pos.addScaledVector(d.normalize(), Math.min(L, dt * this.vel));
        if (L > 1.5) { const desired = Math.atan2(-d.x, -d.z); let dy = desired - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * Math.min(1, dt * .9); }
      }
      this.clamp();
    } else this.vel += (0 - this.vel) * Math.min(1, dt * 5);
    this.apply(dt);
  }
  apply(dt = 0) {
    const o = this.room.origin;
    this.phase += this.vel * dt * 2.1;
    const bob = Math.sin(this.phase * Math.PI) * .028 * Math.min(1, this.vel / 2.2);
    const want = new THREE.Vector3(o.x + this.pos.x, o.y + this.eye + bob, o.z + this.pos.z);
    if (!dt && !this.glide) { this.camPos.copy(want); this.sYaw = this.yaw; this.sPitch = this.pitch; }
    else if (dt) {
      const kp = 1 - Math.exp(-(this.glide ? 2.6 : 11) * dt), kr = 1 - Math.exp(-(this.glide ? 3 : 13) * dt);
      this.camPos.lerp(want, kp); this.sYaw += (this.yaw - this.sYaw) * kr; this.sPitch += (this.pitch - this.sPitch) * kr;
      if (this.glide && this.camPos.distanceTo(want) < .05) this.glide = false;
    }
    this.cam.position.copy(this.camPos);
    const look = new THREE.Vector3(-Math.sin(this.sYaw) * Math.cos(this.sPitch), Math.sin(this.sPitch), -Math.cos(this.sYaw) * Math.cos(this.sPitch));
    this.cam.lookAt(this.cam.position.clone().add(look));
    this.world.controls.target.copy(this.cam.position).add(look);
  }
}

// ------------------------------------------------------------------ state
const world = new World($('#scene'));
const fp = new WakeFP(world);
const state = { lang: localStorage.getItem('wk-wake-lang') || 'ko', room: null, roomObj: null, zone: 'campus', mode: 'intro', busy: false, voiceOn: false, evening: false, tipIdx: 0, staffRole: 'docent', done: new Set(JSON.parse(localStorage.getItem('wk-wake-acad') || '[]')) };
if (!ZT[state.lang]) state.lang = 'ko';
setSceneLang(state.lang);
const Z = () => ZT[state.lang], TT = () => I18N[state.lang];
const built = {};
const ZONE_OF = { campus: 'campus', vision: 'vision', showroom: 'showroom', footbath: 'healing', cafe: 'healing', room: 'detox', sauna: 'detox', hall: 'academy', cs: 'cs', platform: 'train', car1: 'train', eventcar: 'train' };
const GATE_SPAWN = [-8, 46, 0], HEAL_SPAWN = [-11, 58, Math.PI / 4];

const ctx = {
  world,
  go: (to, from) => go(mapDoor(to, from), from),
  info: (t, x) => say(`${t} · ${x}`, 4200), showWine() {}, openToast() {}, toastTexture: null, onRail() {},
  goZone: z => goZone(z), openProduct: p => openProduct(p), openStaff: r => openStaff(r), openCS: listen => openCS(listen), openVisionFilm: opts => openVisionFilm(opts),
};
let campus;

// ------------------------------------------------------------------ boot
const prog = p => $('#progBar').style.width = p + '%';
async function boot() {
  renderLang(); applyText();
  prog(20); await frame();
  campus = buildCampus(world, ctx);
  world.onEvening = on => campus.hub.setEvening(on);
  world.updaters.add((dt, t) => { dt = Math.max(0, dt); if (campus.root.visible) campus.update(dt, t); fp.update(dt); if (state.roomObj && state.room !== 'campus') state.roomObj.update?.(dt, t); ripple(dt); });
  prog(70); await frame();
  state.room = 'campus'; state.roomObj = campus.room; lighting(campus.room);
  world.controls.enabled = true; world.controls.autoRotate = true; world.controls.autoRotateSpeed = .35;
  world.jumpTo([150, 120, 230], [-6, 0, 22]);
  world.start();
  prog(100); $('#startRow').hidden = false;
  // Auto-open the translucent "비움 · 채움 · 깨움" brand film right when the site opens (non-destructive, replayable anytime!)
  if (!new URLSearchParams(location.search).has('qa')) openVisionFilm({ nextHub: false, onLaunch: true });
}
setTimeout(boot, 0); // after every module-level binding below is initialised

async function start(voice) {
  state.voiceOn = voice; syncVoice();
  $('#loader').classList.add('out'); setTimeout(() => $('#loader').remove(), 700);
  world.controls.autoRotate = false; cine();
  // establishing shot → front view of the WAKEKOREA gate with the château behind it
  state.busy = true;
  await world.flyTo([-8, 5.2, 54], [-8, 3.2, 16], 2.6, { arc: .05 });
  campus.gate.open(); await sleep(900);
  $('#topbar').classList.add('on'); $('#tabs').classList.add('on'); $('#mascot').hidden = false;
  enterCampus(GATE_SPAWN, true);
  state.busy = false; setZone('campus', false);
  // After the opening video on launch and the gate opening, present the Category Selection Hub directly!
  openCatHub();
}

// ------------------------------------------------------------------ rooms & movement
function ensure(id) {
  if (built[id]) return built[id];
  let r;
  if (NEW_ROOMS[id]) r = NEW_ROOMS[id](ctx);
  else { r = BUILD[id](ctx); decorateRoom(id, r, ctx); }
  r.group.visible = false; relabelDoors(r);
  return (built[id] = r);
}
function lighting(r) {
  const outdoor = !!r.outdoor;
  world.sun.visible = outdoor; world.hemi.visible = outdoor; world.sky.visible = outdoor; world.horizon.visible = outdoor;
  world._fog = world._fog || world.scene.fog;
  world.scene.fog = outdoor ? world._fog : null;
  world.scene.background = outdoor ? null : new THREE.Color('#0b0507');
  world.scene.environmentIntensity = outdoor ? .55 : .42;
  world.bloom.enabled = !isMobile && (outdoor ? state.evening : !!r.zone?.bloom);
  if (outdoor) world.setEvening(state.evening);
}
function hideCurrent() {
  if (state.room === 'campus') campus.root.visible = false; else if (state.roomObj) state.roomObj.group.visible = false;
}
function enterCampus(spawn, glide = false) {
  campus.root.visible = true; state.room = 'campus'; state.roomObj = campus.room; state.mode = 'walk';
  world.controls.enabled = false; lighting(campus.room);
  fp.enter(campus.room, [spawn[0], spawn[1]], spawn[2], { glide });
  renderModeBtn();
}
function spawnFromZone(zone) {
  if (zone === 'healing') return HEAL_SPAWN;
  const b = BEACONS[zone]; if (!b) return GATE_SPAWN;
  const dx = b.x - b.door[0], dz = b.z - b.door[1], L = Math.hypot(dx, dz) || 1;
  return [b.x + dx / L * 1.5, b.z + dz / L * 1.5, Math.atan2(-dx, -dz)];
}
async function show(id, from = null, opts = {}) {
  hideCurrent(); closeOverlays();
  if (id === 'campus') { enterCampus(opts.spawn || (from ? spawnFromZone(ZONE_OF[from]) : GATE_SPAWN)); }
  else {
    const r = ensure(id); r.group.visible = true;
    state.room = id; state.roomObj = r; state.mode = 'walk'; world.controls.enabled = false; lighting(r);
    const back = from && r.doors.find(d => mapDoor(d.to, r.id) === from);
    if (from === 'campus' && r.wakeSpawn) { fp.enter(r, [r.wakeSpawn[0], r.wakeSpawn[1]], r.wakeSpawn[2]); }
    else if (back) { const ry = back.g.rotation.y, ix = Math.sin(ry), iz = Math.cos(ry); fp.enter(r, [back.g.position.x + ix * 1.9, back.g.position.z + iz * 1.9], Math.atan2(-ix, -iz)); fp.clamp(); }
    else fp.enter(r, [r.spawn[0], r.spawn[1]], r.spawn[2]);
    renderModeBtn();
  }
  setZone(opts.zone || ZONE_OF[id] || 'campus', id !== 'campus' || !from);
}
async function fadeShow(id, from, opts) {
  $('#fade').classList.add('on'); await sleep(420);
  await show(id, from, opts);
  await sleep(60); $('#fade').classList.remove('on');
}
// walk through a door (turn → open → fade)
async function go(to, from = state.room) {
  if (state.busy) return; state.busy = true;
  const cur = state.roomObj, door = cur?.doors?.find(d => mapDoor(d.to, cur.id) === to);
  if (door) {
    door.opening = true;
    const look = Math.atan2(-(door.g.position.x - fp.pos.x), -(door.g.position.z - fp.pos.z));
    const y0 = fp.yaw; let dy = look - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    for (let i = 1; i <= 24; i++) { fp.yaw = y0 + dy * (i / 24) * (2 - i / 24); await frame(); }
    await sleep(360);
  }
  await fadeShow(to, from);
  if (door) door.opening = false;
  state.busy = false;
}
// category move: cinematic flight over the campus, then through the building door
async function goZone(zone) {
  if (state.busy || !campus) return;
  closeOverlays();
  if (zone === 'campus') { if (state.room !== 'campus') { state.busy = true; await fadeShow('campus', null, { spawn: GATE_SPAWN, zone: 'campus' }); state.busy = false; } else { enterCampus(GATE_SPAWN, true); setZone('campus', true); } return; }
  if (zone === 'train') return trainCinematic();
  state.busy = true;
  if (state.room !== 'campus') { await fadeShow('campus', null, { spawn: spawnFromZone(zone), zone: 'campus' }); }
  const b = BEACONS[zone];
  fp.disable(); cine();
  await world.flyTo(b.view.pos, b.view.target, 2.2, { arc: .16 });
  if (zone === 'healing') { enterCampus(HEAL_SPAWN, true); setZone('healing', true); state.busy = false; return; }
  const entry = { vision: 'vision', showroom: 'showroom', detox: 'room', academy: 'hall', cs: 'cs' }[zone];
  await world.flyTo([b.door[0] + (b.x - b.door[0]) * 1.4, 2.2, b.door[1] + (b.z - b.door[1]) * 1.4], [b.door[0], 1.8, b.door[1]], 1.1, { arc: 0 });
  await fadeShow(entry, 'campus');
  state.busy = false;
}
// aerial ↔ walk on the campus
function cine() { const c = world.controls; c.enabled = true; c.minDistance = .5; c.maxDistance = 1500; c.maxPolarAngle = Math.PI * .495; state.mode = 'cine'; }
async function toggleMode() {
  if (state.busy || state.room !== 'campus') { if (state.room !== 'campus') goZone('campus'); return; }
  state.busy = true;
  if (state.mode === 'walk' || state.mode === 'cine') {
    state.lastWalk = [fp.pos.x, fp.pos.z, fp.yaw];
    fp.disable(); world.controls.enabled = true; world.controls.minDistance = 20; world.controls.maxDistance = 420; world.controls.maxPolarAngle = Math.PI * .47;
    await world.flyTo([88, 72, 162], [-6, 0, 22], 2.2, { arc: .1 }); state.mode = 'aerial';
    hint(Z().ui.tap);
  } else {
    const s = state.lastWalk || GATE_SPAWN;
    enterCampus([s[0], s[1], s[2]], true);
  }
  renderModeBtn(); setZone(state.zone, false); state.busy = false;
}

// wine-train route: follow the train into the station, show the route, offer boarding
async function trainCinematic() {
  state.busy = true;
  if (state.room !== 'campus') await fadeShow('campus', null, { zone: 'train' });
  setZone('train', false);
  const rail = campus.hub.rail, sp = rail.stationPos;
  fp.disable(); cine();
  await world.flyTo([sp.x - 150, 30, sp.z + 70], [sp.x - 210, 2, sp.z + 40], 2.2, { arc: .15 });
  showRoute(0);
  playMani('train');
  const tmpV = new THREE.Vector3();
  let k = 0; const follow = (dt) => {
    const lead = rail.leadPos(), dir = rail.leadDir();
    const side = new THREE.Vector3(-dir.z, 0, dir.x);
    tmpV.copy(lead).addScaledVector(side, 26).addScaledVector(dir, -18); tmpV.y = lead.y + 12;
    world.camera.position.lerp(tmpV, 1 - Math.exp(-1.6 * dt)); world.controls.target.lerp(lead, 1 - Math.exp(-3 * dt));
    k = Math.min(1, k + dt / 13); showRoute(k);
  };
  world.updaters.add(follow);
  await rail.arrive(13);
  world.updaters.delete(follow); showRoute(1);
  const b = BEACONS.train; await world.flyTo(b.view.pos, b.view.target, 1.8, { arc: .05 });
  say(Z().train.arrived, 3500);
  state.mode = 'aerial'; renderModeBtn(); state.busy = false;
}

// ------------------------------------------------------------------ zone UI (banner, tabs, Mani)
function setZone(zone, speak) {
  state.zone = zone; state.tipIdx = 0;
  const z = Z().zones[zone];
  $('#roomBanner').hidden = false;
  $('#rbTitle').innerHTML = `<i style="--c:${ZONE_COLOR[zone]}">${ZONE_ICON[zone]}</i> ${z.title}`;
  $('#rbSub').textContent = state.room !== 'campus' && ZONE_OF[state.room] === zone && !['vision', 'showroom', 'cs'].includes(state.room) ? `${roomName(state.room)} · ${z.sub}` : z.sub;
  const ui = Z().ui, A = [];
  if (zone === 'healing') A.push(['footbath', `♨ ${roomName('footbath')}`], ['cafe', `☕ ${roomName('cafe')}`]);
  if (zone === 'detox') A.push(['room', `🛏 ${roomName('room')}`], ['sauna', `♨ ${roomName('sauna')}`], ['drawer', `◎ ${Z().detox.title}`]);
  if (zone === 'academy') A.push(['drawer', TT().btnAcademy]);
  if (zone === 'showroom') A.push(['drawer', `✦ ${TT().nav[2]}`], ['shop', `🛒 ${TT().nav[3]}`]);
  if (zone === 'vision') A.push(['film', '🎬 비움·채움·깨움'], ['drawer', `◆ ${Z().vision.title}`], ['staff:docent', TT().staffRoles[0].icon + ' ' + TT().staffRoles[0].name]);
  if (zone === 'cs') A.push(['cs', Z().cs.mic], ['staff:docent', TT().btnStaff]);
  if (zone === 'train') A.push(['watch', Z().train.watch], ['board', Z().train.board]);
  if (zone === 'campus') A.push(['film', '🎬 비움·채움·깨움'], ['cathub', '🗂 카테고리'], ['mode', state.mode === 'aerial' ? ui.walk : ui.aerial]);
  if (state.room !== 'campus' && zone !== 'campus') A.push(['campus', `⌂ ${ui.toCampus}`]);
  $('#rbActions').innerHTML = A.map(([k, l]) => `<button class="btn ${k === 'cs' || k === 'board' ? 'crimson' : 'pill'} sm" data-act="${k}">${l}</button>`).join('');
  document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.zone === zone));
  $('#mascotText').textContent = z.tips[0]; $('#mascotBubble').hidden = false;
  setPose(zone === 'campus' ? 'wave' : zone === 'detox' || zone === 'healing' ? 'cheer' : 'talk');
  if (zone === 'vision') startVisionKinetic(speak && state.voiceOn);
  else stopVisionKinetic();
  if (speak && state.voiceOn) playMani(zone);
}
$('#rbActions').onclick = e => {
  const k = e.target.closest('[data-act]')?.dataset.act; if (!k) return;
  if (['footbath', 'cafe', 'room', 'sauna'].includes(k)) { if (state.room === 'campus') { const zone = ZONE_OF[k]; const b = BEACONS[zone === 'healing' ? 'healing' : zone]; state.busy = true; fp.disable(); cine(); world.flyTo([b.door[0] + (b.x - b.door[0]) * 1.4, 2.4, b.door[1] + (b.z - b.door[1]) * 1.4], [b.door[0], 1.6, b.door[1]], 1.4, { arc: .05 }).then(() => fadeShow(k, 'campus')).then(() => state.busy = false); } else go(k); return; }
  if (k === 'drawer') return renderDrawer(state.zone);
  if (k === 'film') return openVisionFilm({ nextHub: false });
  if (k === 'cathub') return openCatHub();
  if (k === 'shop') return window.open('https://www.wakekor.co.kr/kr/shopping/shopping.php', '_blank', 'noopener');
  if (k.startsWith('staff:')) return openStaff(k.slice(6));
  if (k === 'cs') return openCS(true);
  if (k === 'watch') return trainCinematic();
  if (k === 'board') { state.busy = true; fadeShow('platform', 'campus').then(() => state.busy = false); return; }
  if (k === 'mode') return toggleMode();
  if (k === 'campus') return state.room === 'campus' ? null : (state.busy = true, fadeShow('campus', state.room).then(() => state.busy = false));
};

// ------------------------------------------------------------------ fairy docent Mani (zone voices in 7 languages)
const maniAudio = new Audio(); maniAudio.preload = 'none'; let maniPlaying = false;
function setPose(p) { $('#mascotImg').src = `assets/mascot/mani_${p}.png`; if (state.room === 'cs') built.cs?.maniPose?.(p); }
function stopMani() { maniAudio.pause(); maniPlaying = false; $('#mascotSpeak').textContent = TT().maniSpeak; if ('speechSynthesis' in window) speechSynthesis.cancel(); }
function playMani(zone, toggle = false) {
  if (toggle && maniPlaying) { stopMani(); stopVisionKinetic(); setPose('idle'); return; }
  stopMani(); maniPlaying = true; setPose('talk'); $('#mascotSpeak').textContent = TT().maniStop;
  maniAudio.src = `wake/assets/audio/${state.lang}/${zone}.mp3?v=2`;
  maniAudio.onended = () => { maniPlaying = false; $('#mascotSpeak').textContent = TT().maniSpeak; setPose('cheer'); };
  maniAudio.onerror = () => { maniPlaying = false; $('#mascotSpeak').textContent = TT().maniSpeak; };
  if (zone === 'vision') startVisionKinetic(true);
  maniAudio.play().catch(() => { maniPlaying = false; $('#mascotSpeak').textContent = TT().maniSpeak; });
}
$('#mascotBtn').onclick = () => { const b = $('#mascotBubble'); b.hidden = !b.hidden; if (!b.hidden) { state.voiceOn = true; syncVoice(); playMani(state.zone); } else { stopMani(); setPose('idle'); } };
$('#mascotClose').onclick = () => { stopMani(); $('#mascotBubble').hidden = true; setPose('idle'); };
$('#mascotSpeak').onclick = () => { state.voiceOn = true; syncVoice(); playMani(state.zone, true); };
$('#mascotNext').onclick = () => { const tips = Z().zones[state.zone].tips; state.tipIdx = (state.tipIdx + 1) % tips.length; $('#mascotText').textContent = tips[state.tipIdx]; setPose(state.tipIdx % 2 ? 'cheer' : 'talk'); };
// Mani speaking Help Desk answers using the EXACT same neural fairy voice MP3 model (Gemini Leda KO + Azure Neural 6 langs)
function playManiCS(key, fallbackText) {
  stopMani();
  maniPlaying = true;
  setPose('talk');
  $('#mascotSpeak').textContent = TT().maniStop;
  maniAudio.src = `wake/assets/audio/cs/${state.lang}/${key}.mp3?v=1`;
  maniAudio.onended = () => { maniPlaying = false; $('#mascotSpeak').textContent = TT().maniSpeak; setPose('cheer'); };
  maniAudio.onerror = () => {
    maniPlaying = false;
    $('#mascotSpeak').textContent = TT().maniSpeak;
    // Fallback only if static MP3 fails to load
    if ('speechSynthesis' in window && fallbackText) {
      const u = new SpeechSynthesisUtterance(fallbackText.replace(/[①②③④⑤⑥⑦]/g, ''));
      u.lang = STT_LANG[state.lang]; u.pitch = 1.45; u.rate = 1.04;
      u.onstart = () => setPose('talk'); u.onend = () => setPose('cheer');
      speechSynthesis.speak(u);
    }
  };
  maniAudio.play().catch(() => { maniPlaying = false; $('#mascotSpeak').textContent = TT().maniSpeak; });
}

// ------------------------------------------------------------------ language (UI + 3D signs + door labels + voices)
function renderLang() {
  const btn = l => `<button class="lang-btn ${l.code === state.lang ? 'active' : ''}" data-lang="${l.code}">${l.flag} ${l.short}</button>`;
  $('#langSwitch').innerHTML = LANGS.map(btn).join(''); if ($('#introLangs')) $('#introLangs').innerHTML = LANGS.map(btn).join('');
  $('#mascotLangs').innerHTML = LANGS.map(l => `<button class="m-lang ${l.code === state.lang ? 'active' : ''}" data-lang="${l.code}">${l.short}</button>`).join('');
}
function setLang(code) {
  if (!ZT[code]) return;
  state.lang = code; localStorage.setItem('wk-wake-lang', code); document.documentElement.lang = code;
  setSceneLang(code); for (const r of Object.values(built)) relabelDoors(r);
  renderLang(); applyText();
  if (state.mode !== 'intro') { setZone(state.zone, false); if (state.voiceOn || maniPlaying) { state.voiceOn = true; syncVoice(); playMani(state.zone); } }
  if (!$('#staffModal').hidden) renderStaff();
  if (!$('#csModal').hidden) renderCSText();
  if ($('#drawer').classList.contains('on')) renderDrawer(state.zone);
}
function syncVoice() { $('#btnVoice').setAttribute('aria-pressed', state.voiceOn); $('#btnVoice').innerHTML = `🎙️ <b>${state.voiceOn ? TT().voiceOn : TT().voiceOff}</b>`; }
function renderModeBtn() { $('#btnMode').textContent = state.room === 'campus' && state.mode !== 'aerial' ? Z().ui.aerial : Z().ui.walk; }
function applyText() {
  const t = TT(), z = Z();
  if ($('#loader')) { $('#introTitle').textContent = 'WAKEKOREA 3D'; $('#introSub').textContent = t.subBrand; $('#introDetox').textContent = '✨ ' + t.detoxHero;
  $('#btnStartVoice').textContent = t.startVoice; $('#btnStartQuiet').textContent = t.startQuiet; $('#introHint').textContent = z.ui.tap; }
  $('#btnStaff').textContent = t.btnStaff; $('#btnWineLink').textContent = t.btnWineLink;
  $('#mascotName').textContent = t.maniName; $('#mascotSpeak').textContent = maniPlaying ? t.maniStop : t.maniSpeak; $('#mascotNext').textContent = t.maniNext;
  syncVoice(); renderModeBtn();
  const navMap = ['vision', 'vision', 'showroom', 'url:https://www.wakekor.co.kr/kr/shopping/shopping.php', 'url:https://www.wakekor.co.kr/kr/shoppingsv/shopping.php', 'url:https://www.wakekor.co.kr/kr/shoppingvip/shopping.php', 'cs', 'url:https://www.wakekor.co.kr/'];
  $('#crimsonNav').innerHTML = t.nav.map((l, i) => `<button data-nav="${navMap[i]}">${l}</button>`).join('');
  $('#tabs').innerHTML = ZONE_ORDER.map(zz => `<button data-zone="${zz}" class="${zz === state.zone ? 'active' : ''}" style="--c:${ZONE_COLOR[zz]}"><i>${ZONE_ICON[zz]}</i>${z.zones[zz].short.replace(/^\d+\s*/, '')}</button>`).join('');
}

// ------------------------------------------------------------------ drawer (detox · products · academy · vision)
function renderDrawer(zone) {
  const t = TT(), z = Z(); let h = '';
  $('#drTitle').textContent = z.zones[zone].title;
  if (zone === 'detox') {
    h += `<div class="card-item detox"><h4>✨ ${t.detoxHero}</h4><p>${t.detoxSub}</p></div>`;
    h += t.detoxOrgans.map((o, i) => `<div class="card-item"><h4>0${i + 1}. ${o.k}</h4><p>${o.v}</p></div>`).join('');
    h += z.detox.steps.map((s, i) => `<div class="card-item detox"><h4>STEP ${i + 1} · ${s.k}</h4><p>${s.v}</p></div>`).join('');
  } else if (zone === 'showroom') {
    h += `<div class="prod-grid">${PRODUCTS.map(p => `<button class="prod-tile" data-pid="${p.id}"><img src="${productImg(p)}" alt=""><div class="pt-in"><div class="pt-tag">${p.tag}</div><div class="pt-name">${p.name[state.lang]}</div></div></button>`).join('')}</div>`;
  } else if (zone === 'academy') {
    const pct = Math.round(state.done.size / t.academyModules.length * 100);
    h += `<div class="card-item detox"><h4>🎓 ${t.btnAcademy} · ${pct}%</h4><div class="progress"><i style="width:${pct}%"></i></div></div>`;
    h += t.academyModules.map(m => `<div class="acad-item ${state.done.has(m.id) ? 'done' : ''}"><button class="acad-check" data-mod="${m.id}">${state.done.has(m.id) ? '✓' : ''}</button><div><small>${m.step} · ${m.dur}</small><b>${m.title}</b><p>${m.desc}</p></div></div>`).join('');
  } else if (zone === 'vision') {
    h += `<div class="card-item"><h4>${z.vision.title}</h4><p>${z.vision.quote}</p><p class="keys">${z.vision.keys.map(k => `<span>★ ${k}</span>`).join('')}</p></div>`;
    h += z.vision.totems.map((tt, i) => `<div class="card-item"><h4>STEP 0${i + 1} · ${tt.t}</h4><p>${tt.l.join(' · ')}</p></div>`).join('');
    h += `<div class="card-item detox"><h4>${t.nav[1]}</h4><p>${t.answers.plan}</p></div>`;
  } else {
    h += `<div class="card-item"><h4>${z.zones[zone].title}</h4><p>${z.zones[zone].sub}</p></div><div class="card-item detox"><h4>✨ ${t.detoxHero}</h4><p>${t.answers.detox}</p></div>`;
  }
  $('#drBody').innerHTML = h; $('#drawer').classList.add('on');
}
$('#drBody').onclick = e => {
  const pt = e.target.closest('[data-pid]'); if (pt) return openProduct(PRODUCTS.find(p => p.id === pt.dataset.pid));
  const mc = e.target.closest('[data-mod]'); if (mc) { const id = mc.dataset.mod; state.done.has(id) ? state.done.delete(id) : state.done.add(id); localStorage.setItem('wk-wake-acad', JSON.stringify([...state.done])); renderDrawer('academy'); }
};
function openProduct(p) {
  if (!p) return;
  $('#prodCard').innerHTML = `<img src="${productImg(p)}" alt=""><div class="pc-in"><div class="pc-top"><span>${p.tag}</span><button class="icon-x" id="pmClose">×</button></div><h3>${p.name[state.lang]}</h3><p>${p.desc[state.lang]}</p><div class="pc-act"><a class="btn crimson sm" href="${p.url}" target="_blank" rel="noopener">🛒 wakekor.co.kr</a><button class="btn pill sm" id="pmAsk">♪ ${Z().cs.title}</button></div></div>`;
  $('#prodModal').hidden = false; $('#pmClose').onclick = () => $('#prodModal').hidden = true; $('#pmAsk').onclick = () => { $('#prodModal').hidden = true; openCS(false, p.name[state.lang]); };
}

// ------------------------------------------------------------------ answers (shared by help desk and AI staff)
const KW = [
  ['train', /열차|기차|오시는|가는 ?길|교통|주소|위치|train|direction|get there|how to get|address|列車|アクセス|行き方|火車|交通|地址|gare|venir|accès|adresse|zug|anreise|adresse|treno|arrivare|indirizzo/i, 'train'],
  ['detox', /해독|오장|장청소|신장|대장|소장|detox|cleans|liver|kidney|intestin|デトックス|五臓|腸|排毒|五臟|清腸|détox|foie|rein|entgift|leber|niere|darm|fegato|reni/i, 'detox'],
  ['product', /제품|상품|클린자임|블랙자임|x-?100|파워|이뮨|큐민|웨이크위|화장품|뷰티|product|enzyme|beauty|cosmetic|製品|酵素|化粧品|產品|美妝|produit|produkt|kosmetik|prodott/i, 'showroom'],
  ['plan', /보상|수당|플랜|직급|패키지|sv|vip|compens|bonus|commission|報酬|獎勵|獎金|rémun|vergüt|compens|provvig/i, 'vision'],
  ['academy', /아카데미|교육|학습|강의|커리큘럼|academy|course|learn|training|アカデミー|学習|學院|課程|académ|formation|akadem|lernen|formazione/i, 'academy'],
  ['metrics', /매출|회원 ?수|증감|성장|추이|revenue|growth|sales|member|売上|会員|營收|會員|chiffre|croissance|umsatz|wachstum|fattur|crescita/i, null],
  ['expand', /확장|해외|글로벌|expan|global|overseas|拡張|海外|擴展|全球|internation|espans|estero/i, null],
  ['pref', /선호|인기|랭킹|popular|prefer|ranking|best|人気|ランキング|人氣|偏好|populaire|beliebt|popolar/i, null],
  ['events', /이벤트|소식|세미나|행사|공지|event|news|seminar|promo|イベント|お知らせ|活動|消息|événement|actualit|veranstalt|neuigkeit|evento|novità/i, null],
  ['cs', /고객센터|상담|배송|주문|마이오피스|문의|support|delivery|order|my office|サポート|配送|注文|客服|配送|訂單|livraison|commande|lieferung|bestellung|consegna|ordine/i, 'cs'],
  ['company', /회사|웨이크|와인코리아|누구|비전|company|about|who|vision|wake|会社|ビジョン|公司|願景|entreprise|unternehmen|azienda/i, 'vision'],
  ['hello', /안녕|반가|hello|hi\b|hey|こんにちは|你好|哈囉|bonjour|salut|hallo|ciao/i, null],
];
function answerQ(q, role) {
  const a = TT().answers, b = Z().answers2;
  for (const [key, re, zone] of KW) if (re.test(q)) {
    const text = key === 'product' ? a.product : key === 'company' ? a.company : (a[key] || b[key]);
    return { key, text, zone };
  }
  const roleMap = { academy: a.academy, metrics: a.metrics, expand: a.expand, pref: a.pref, events: a.events };
  if (role && roleMap[role]) return { key: role, text: roleMap[role], zone: null };
  return { key: 'fallback', text: b.fallback, zone: null };
}

// ------------------------------------------------------------------ voice help desk: free STT (Web Speech API → Whisper in-browser fallback) + Mani neural voice
let rec = null, listening = false, recStop = null, whisper = null;
function renderCSText() {
  const c = Z().cs; $('#csTitle').textContent = c.title; $('#csSub').textContent = c.sub; $('#csInput').placeholder = c.typePh; $('#csSend').textContent = c.send;
  $('#csMic').textContent = listening ? '■' : '🎙️'; $('#csMicLabel').textContent = listening ? c.listening : c.mic;
}
function csMsg(who, text, zone) {
  const box = $('#csChat');
  box.insertAdjacentHTML('beforeend', `<div class="msg ${who}">${who === 'ai' ? `<img src="assets/mascot/mani_talk.png" alt="">` : ''}<div><b>${who === 'ai' ? Z().cs.mani : Z().cs.you}</b><br>${text}${zone ? `<br><button class="btn pill sm" data-gozone="${zone}">→ ${Z().zones[zone].short}</button>` : ''}</div></div>`);
  box.scrollTop = box.scrollHeight;
}
function csStatus(t) { $('#csStatus').textContent = t || ''; }
function handleQuestion(q) {
  q = (q || '').trim(); if (!q) { csStatus(''); return; }
  csMsg('user', q); csStatus(Z().cs.thinking);
  const ans = answerQ(q);
  // Play Mani's exact neural voice immediately inside the user-gesture / recognition callback
  setTimeout(() => {
    csMsg('ai', ans.text, ans.zone);
    csStatus('');
    state.voiceOn = true; syncVoice();
    playManiCS(ans.key, ans.text);
  }, 180);
}
function openCS(listenNow = false, preset = '') {
  $('#csModal').hidden = false; renderCSText();
  const isFirst = !$('#csChat').children.length;
  if (isFirst) csMsg('ai', Z().answers2.hello);
  if (preset) handleQuestion(preset);
  else if (listenNow) toggleMic();
  else if (isFirst && state.voiceOn) playManiCS('hello', Z().answers2.hello);
}
function micUI(on) { listening = on; $('#csMic').classList.toggle('on', on); renderCSText(); if (on) setPose('wave'); }
async function toggleMic() {
  if (listening) { try { rec ? rec.stop() : recStop?.(); } catch {} return; }
  // Stop Mani's audio first so the microphone never hears Mani's own voice
  stopMani();
  csStatus('');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR && !state.forceWhisper) {
    let finalText = '', lastTranscript = '', switchedToWhisper = false;
    rec = new SR();
    rec.lang = STT_LANG[state.lang];
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    rec.onresult = e => {
      let txt = '';
      for (const r of e.results) txt += r[0].transcript;
      lastTranscript = txt.trim();
      if (lastTranscript) csStatus('“' + lastTranscript + '”');
      if (e.results[e.results.length - 1].isFinal) finalText = lastTranscript;
    };
    rec.onerror = e => {
      if (e.error === 'not-allowed' || e.error === 'audio-capture') csStatus(Z().cs.denied);
      else if (e.error === 'no-speech') csStatus(state.lang === 'ko' ? '목소리가 들리지 않았어요. 마이크를 다시 눌러 가까이서 말해 주세요!' : 'No speech detected — tap the mic and speak again!');
      else if (['network', 'service-not-allowed', 'language-not-supported'].includes(e.error)) {
        state.forceWhisper = true; switchedToWhisper = true; csStatus(Z().cs.unsupported);
      }
    };
    rec.onend = () => {
      micUI(false); rec = null;
      const spoken = (finalText || lastTranscript).trim();
      if (spoken) handleQuestion(spoken);
      else if (switchedToWhisper) toggleMic();
    };
    try { rec.start(); micUI(true); } catch { micUI(false); state.forceWhisper = true; toggleMic(); }
    return;
  }
  // Free Whisper (open-source, runs in the browser — no key, no cost)
  csStatus(Z().cs.unsupported);
  const stream = await navigator.mediaDevices?.getUserMedia({ audio: true }).catch(() => null);
  if (!stream) { csStatus(Z().cs.denied); return; }
  const mr = new MediaRecorder(stream), chunks = [];
  mr.ondataavailable = e => { if (e.data && e.data.size > 0) chunks.push(e.data); };
  mr.onstop = async () => {
    stream.getTracks().forEach(t => t.stop()); micUI(false); recStop = null;
    try {
      if (!whisper) {
        csStatus(Z().cs.loadingModel);
        const { pipeline } = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.1.2');
        whisper = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny');
      }
      csStatus(Z().cs.thinking);
      const ac = new AudioContext({ sampleRate: 16000 });
      const ab = await ac.decodeAudioData(await new Blob(chunks).arrayBuffer());
      const out = await whisper(ab.getChannelData(0), { language: WHISPER_LANG[state.lang], task: 'transcribe' });
      const spoken = (out?.text || '').trim();
      if (spoken) handleQuestion(spoken);
      else csStatus(state.lang === 'ko' ? '음성을 인식하지 못했어요. 다시 말씀해 주세요!' : 'Could not hear clearly — please try again!');
    } catch (err) { csStatus(String(err).slice(0, 120)); }
  };
  mr.start(); micUI(true); recStop = () => mr.stop();
  setTimeout(() => { if (mr.state === 'recording') mr.stop(); }, 8000);
}
$('#csMic').onclick = toggleMic;
$('#csClose').onclick = () => { $('#csModal').hidden = true; if (listening) toggleMic(); };
$('#csForm').onsubmit = e => { e.preventDefault(); const q = $('#csInput').value; $('#csInput').value = ''; handleQuestion(q); };
$('#csChat').onclick = e => { const z = e.target.closest('[data-gozone]')?.dataset.gozone; if (z) { $('#csModal').hidden = true; goZone(z); } };

// ------------------------------------------------------------------ 24h AI staff (6 roles)
function staffVisual(role) {
  const note = `<div class="sample">${Z().ui.sample}</div>`;
  if (role === 'metrics') { const pts = [18, 28, 39, 52, 68, 86, 108, 134, 165, 210, 275, 340]; const poly = pts.map((v, i) => `${26 + i * 44},${112 - v * .28}`).join(' '); return `${note}<svg viewBox="0 0 540 128"><polyline fill="none" stroke="#2dd4bf" stroke-width="3.5" points="${poly}"/>${pts.map((v, i) => `<circle cx="${26 + i * 44}" cy="${112 - v * .28}" r="4" fill="#e8c46f"/>`).join('')}</svg>`; }
  if (role === 'pref') return note + [['5-Organ Detox', 42, '#2dd4bf'], ['Business Academy', 24, '#e8c46f'], ['Stay & Healing', 19, '#f472b6'], ['Products', 15, '#fb923c']].map(([l, p, c]) => `<div class="bar"><span>${l}</span><b>${p}%</b><i style="width:${p}%;background:${c}"></i></div>`).join('');
  if (role === 'expand') return `<div class="chips">${LANGS.map(l => `<span>${l.flag} ${l.label}</span>`).join('')}</div>`;
  return '';
}
function renderStaff() {
  const t = TT(); $('#staffTitle').textContent = t.staffTitle; $('#staffSub').textContent = t.staffSub; $('#staffInput').placeholder = t.staffAskPh; $('#staffSend').textContent = t.staffSend;
  $('#staffList').innerHTML = t.staffRoles.map(r => `<button class="staff-tab ${r.id === state.staffRole ? 'active' : ''}" data-srole="${r.id}"><b>${r.no}. ${r.icon} ${r.name}</b><span>${r.role}</span></button>`).join('');
  const cur = t.staffRoles.find(r => r.id === state.staffRole) || t.staffRoles[0];
  $('#staffVisual').innerHTML = staffVisual(cur.id);
  $('#staffChat').innerHTML = `<div class="msg ai"><b>${cur.icon} ${cur.name}</b><br>${cur.greet}</div>`;
  $('#staffQuick').innerHTML = cur.quick.map(q => `<button type="button" data-q="${q}">${q}</button>`).join('');
}
function staffQA(q) { const c = $('#staffChat'); c.insertAdjacentHTML('beforeend', `<div class="msg user">${q}</div>`); const a = answerQ(q, state.staffRole); c.insertAdjacentHTML('beforeend', `<div class="msg ai">${a.text}</div>`); c.scrollTop = c.scrollHeight; }
function openStaff(role = 'docent') { state.staffRole = role; $('#staffModal').hidden = false; renderStaff(); }
$('#staffList').onclick = e => { const b = e.target.closest('[data-srole]'); if (b) { state.staffRole = b.dataset.srole; renderStaff(); } };
$('#staffQuick').onclick = e => { const q = e.target.closest('[data-q]')?.dataset.q; if (q) staffQA(q); };
$('#staffForm').onsubmit = e => { e.preventDefault(); const q = $('#staffInput').value.trim(); if (q) { $('#staffInput').value = ''; staffQA(q); } };
$('#staffClose').onclick = () => $('#staffModal').hidden = true;

// ------------------------------------------------------------------ wine-train route overlay
function showRoute(k) {
  const z = Z().train, el = $('#route'); el.hidden = false;
  const stops = z.stops.concat(['WAKEKOREA']);
  el.innerHTML = `<div class="rt-head"><b>▶ ${z.title}</b><button class="icon-x" id="rtClose">×</button></div><p>${z.sub}</p>
    <div class="rt-line"><i style="width:${Math.round(k * 100)}%"></i>${stops.map((s, i) => `<span class="${k * (stops.length - 1) >= i - .02 ? 'on' : ''}" style="left:${i / (stops.length - 1) * 100}%"><em></em>${s}</span>`).join('')}</div>
    <div class="rt-act"><button class="btn pill sm" data-act2="watch">${z.watch}</button><button class="btn crimson sm" data-act2="board">${z.board}</button></div>`;
  $('#rtClose').onclick = () => el.hidden = true;
  el.querySelector('[data-act2="watch"]').onclick = () => { if (!state.busy) trainCinematic(); };
  el.querySelector('[data-act2="board"]').onclick = () => { if (state.busy) return; el.hidden = true; state.busy = true; fadeShow('platform', 'campus').then(() => state.busy = false); };
}

// ------------------------------------------------------------------ 3D Remotion-style Kinetic Typography ("비움 → 채움 → 깨움") synced to Mani
const VK_WORDS = {
  ko: [
    { k: '01 · EMPTY', m: '비움', s: '몸의 부담을 부드럽게 비워내다', c: '#2dd4bf' },
    { k: '02 · FILL', m: '채움', s: '30년 발효 바이오로 활력을 채우다', c: '#f43f5e' },
    { k: '03 · AWAKEN', m: '깨움', s: 'WAKEKOREA와 빛나는 내일을 깨우다', c: '#f5c85c' },
  ],
  en: [
    { k: '01 · DETOX', m: 'Empty', s: 'Gently clear away heaviness', c: '#2dd4bf' },
    { k: '02 · BIO', m: 'Fill', s: 'Nourish with 30-year fermentation', c: '#f43f5e' },
    { k: '03 · VISION', m: 'Awaken', s: 'Awaken a brighter tomorrow', c: '#f5c85c' },
  ],
  ja: [
    { k: '01 · EMPTY', m: '空ける', s: '体の負担をやさしく空ける', c: '#2dd4bf' },
    { k: '02 · FILL', m: '満たす', s: '30年の発酵バイオで満たす', c: '#f43f5e' },
    { k: '03 · AWAKEN', m: '目覚める', s: '輝く明日を目覚めさせる', c: '#f5c85c' },
  ],
  'zh-TW': [
    { k: '01 · EMPTY', m: '排空', s: '溫和釋放身體負擔', c: '#2dd4bf' },
    { k: '02 · FILL', m: '滋養', s: '三十年發酵生技充沛活力', c: '#f43f5e' },
    { k: '03 · AWAKEN', m: '喚醒', s: '與 WAKEKOREA 喚醒閃耀明天', c: '#f5c85c' },
  ],
  fr: [
    { k: '01 · EMPTY', m: 'Vider', s: 'Purifier en douceur', c: '#2dd4bf' },
    { k: '02 · FILL', m: 'Remplir', s: 'Nourrir par la fermentation', c: '#f43f5e' },
    { k: '03 · AWAKEN', m: 'Éveiller', s: 'Éveiller un demain lumineux', c: '#f5c85c' },
  ],
  de: [
    { k: '01 · EMPTY', m: 'Leeren', s: 'Sanft reinigen & befreien', c: '#2dd4bf' },
    { k: '02 · FILL', m: 'Füllen', s: 'Kraft aus 30 Jahren Fermentation', c: '#f43f5e' },
    { k: '03 · AWAKEN', m: 'Erwecken', s: 'Ein strahlendes Morgen wecken', c: '#f5c85c' },
  ],
  it: [
    { k: '01 · EMPTY', m: 'Svuotare', s: 'Depurare con dolcezza', c: '#2dd4bf' },
    { k: '02 · FILL', m: 'Nutrire', s: 'Energia da 30 anni di fermentazione', c: '#f43f5e' },
    { k: '03 · AWAKEN', m: 'Risvegliare', s: 'Risvegliare un domani luminoso', c: '#f5c85c' },
  ],
};
// Exact audio timestamps (seconds) when Mani says Empty / Fill / Awaken in vision.mp3
const VK_CUES = {
  ko: [4.2, 6.2, 8.2],
  en: [4.6, 6.6, 8.6],
  ja: [4.4, 6.4, 8.4],
  'zh-TW': [3.9, 5.8, 7.7],
  fr: [4.0, 5.9, 7.8],
  de: [4.3, 6.3, 8.3],
  it: [4.0, 5.9, 7.8],
};
let vkTimers = [], vkRaf = 0, vkShown = -1;

function stopVisionKinetic() {
  vkTimers.forEach(clearTimeout); vkTimers = [];
  if (vkRaf) { cancelAnimationFrame(vkRaf); vkRaf = 0; }
  vkShown = -1;
  const el = $('#visionKinetic');
  if (el) el.hidden = true;
}
function popVisionWord(idx) {
  const list = VK_WORDS[state.lang] || VK_WORDS.ko;
  const item = list[idx];
  const stage = $('#visionKinetic'), w = $('#vkWord'), dot = $('#vkDot'), ring = $('#vkRing');
  if (!item || !stage) return;
  stage.hidden = false;
  stage.style.setProperty('--vk-c', item.c);
  $('#vkKicker').textContent = item.k;
  $('#vkMain').textContent = item.m;
  $('#vkSub').textContent = item.s;
  // Reset animations cleanly for each sequential word
  [w, dot, ring].forEach(el => { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); });
}
function startVisionKinetic(syncAudio = false) {
  stopVisionKinetic();
  if (syncAudio) {
    const cues = VK_CUES[state.lang] || VK_CUES.ko;
    const watch = () => {
      if (state.zone !== 'vision') { stopVisionKinetic(); return; }
      const t = maniAudio.currentTime || 0;
      for (let i = 0; i < cues.length; i++) {
        if (t >= cues[i] && vkShown < i) {
          vkShown = i;
          popVisionWord(i);
          if (i === 2) vkTimers.push(setTimeout(() => { if ($('#visionKinetic')) $('#visionKinetic').hidden = true; }, 2100));
        }
      }
      if (vkShown < 2 && !maniAudio.ended) vkRaf = requestAnimationFrame(watch);
    };
    vkRaf = requestAnimationFrame(watch);
  } else {
    // Quiet mode: play the sequential 3D Remotion animation immediately on Vision Hall entry
    [450, 2500, 4550].forEach((ms, i) => vkTimers.push(setTimeout(() => { if (state.zone === 'vision') popVisionWord(i); }, ms)));
    vkTimers.push(setTimeout(() => { if ($('#visionKinetic')) $('#visionKinetic').hidden = true; }, 6700));
  }
}

// ------------------------------------------------------------------ Opening Brand Film ("비움 · 채움 · 깨움") → Category Entry Hub
const FILM_CAPS = {
  ko: ['01 비움 · 오장 해독으로 몸의 부담을 부드럽게 비웁니다', '02 채움 · 30년 발효 바이오 제품으로 활력을 채웁니다', '03 깨움 · WAKEKOREA와 함께 빛나는 내일을 깨웁니다'],
  en: ['01 Empty · Gently cleanse with our 5-Organ Detox System', '02 Fill · Nourish vitality with 30-year fermented bio products', '03 Awaken · Awaken a brighter tomorrow with WAKEKOREA'],
  ja: ['01 空ける · 五臓デトックスで体の負担をやさしく空ける', '02 満たす · 30年の発酵バイオ製品で活力を満たす', '03 目覚める · WAKEKOREAと輝く明日を目覚めさせる'],
  'zh-TW': ['01 排空 · 透過五臟排毒溫和釋放身體負擔', '02 滋養 · 以三十年發酵生技產品充沛每日活力', '03 喚醒 · 與 WAKEKOREA 一起喚醒閃耀明天'],
  fr: ['01 Vider · Purifier en douceur grâce à la Détox 5 Organes', '02 Remplir · Nourrir la vitalité par 30 ans de fermentation', '03 Éveiller · Éveiller un demain lumineux avec WAKEKOREA'],
  de: ['01 Leeren · Sanfte Reinigung mit dem 5-Organ-Detox-System', '02 Füllen · Neue Kraft durch 30 Jahre Fermentations-Bio', '03 Erwecken · Ein strahlendes Morgen mit WAKEKOREA'],
  it: ['01 Svuotare · Depurazione dolce con il Detox 5 Organi', '02 Nutrire · Energia vitale da 30 anni di fermentazione bio', '03 Risvegliare · Un domani luminoso con WAKEKOREA'],
};
let visionNextHub = false, visionOnLaunch = false;
function openVisionFilm({ nextHub = false, onLaunch = false } = {}) {
  visionNextHub = nextHub;
  visionOnLaunch = onLaunch;
  stopMani();
  const modal = $('#visionModal'), v = $('#visVideo');
  const caps = FILM_CAPS[state.lang] || FILM_CAPS.ko;
  $('#visBadge').textContent = `🎬 WAKEKOREA · ${Z().show.led[0]}`;
  $('#visNext').textContent = onLaunch
    ? (state.lang === 'ko' ? '웨이크코리아 3D 입장하기 →' : 'Enter WAKEKOREA 3D →')
    : nextHub ? (state.lang === 'ko' ? '카테고리 선택으로 이동 →' : 'Choose Category →') : (state.lang === 'ko' ? '닫기' : 'Close');
  $('#visCap').textContent = caps[0];
  v.currentTime = 0;
  v.muted = onLaunch ? true : !state.voiceOn;
  $('#visMute').textContent = v.muted ? '🔇 Muted' : '🔊 Sound';
  v.ontimeupdate = () => {
    const idx = v.currentTime < 4.7 ? 0 : v.currentTime < 9.3 ? 1 : 2;
    $('#visCap').textContent = caps[idx];
  };
  v.onended = () => closeVisionFilm(visionNextHub);
  modal.hidden = false;
  v.play().catch(() => { v.muted = true; $('#visMute').textContent = '🔇 Muted'; v.play().catch(() => {}); });
}
function closeVisionFilm(goHub = false) {
  const v = $('#visVideo'); v.pause();
  $('#visionModal').hidden = true;
  if (visionOnLaunch) { visionOnLaunch = false; return; }
  if (goHub) openCatHub();
}
function openCatHub() {
  const z = Z().zones;
  $('#catTitle').textContent = state.lang === 'ko' ? 'WAKEKOREA 3D · 어디로 들어가 볼까요?' : 'WAKEKOREA 3D · Choose a Zone';
  $('#catSub').textContent = state.lang === 'ko' ? '회사소개·제품·오장 해독·아카데미·고객센터 중 원하는 카테고리를 선택하세요' : 'Select any category to enter directly';
  $('#catReplay').textContent = state.lang === 'ko' ? '🎬 비움·채움·깨움 영상 다시보기' : '🎬 Replay Brand Film';
  $('#catGrid').innerHTML = ZONE_ORDER.filter(id => id !== 'campus').map(id => `
    <button class="cat-card" data-cat="${id}" style="--c:${ZONE_COLOR[id]}">
      <div class="cc-top"><span>${ZONE_ICON[id]}</span><span>${z[id].short} · ${z[id].title}</span></div>
      <div class="cc-sub">${z[id].sub}</div>
    </button>`).join('');
  $('#catHub').hidden = false;
}
$('#visMute').onclick = () => { const v = $('#visVideo'); v.muted = !v.muted; $('#visMute').textContent = v.muted ? '🔇 Muted' : '🔊 Sound'; };
$('#visNext').onclick = () => closeVisionFilm(visionNextHub);
$('#visClose').onclick = () => closeVisionFilm(false);
$('#catClose').onclick = () => { $('#catHub').hidden = true; if (state.voiceOn) playMani('campus'); };
$('#catReplay').onclick = () => { $('#catHub').hidden = true; openVisionFilm({ nextHub: true }); };
$('#catGrid').onclick = e => {
  const c = e.target.closest('[data-cat]')?.dataset.cat;
  if (!c) return;
  $('#catHub').hidden = true;
  goZone(c);
};

// ------------------------------------------------------------------ misc UI
function closeOverlays() { $('#drawer').classList.remove('on'); $('#prodModal').hidden = true; $('#route').hidden = true; }
function say(msg, ms = 2400) { const el = $('#toastMsg'); el.textContent = msg; el.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => el.hidden = true, ms); }
function hint(msg) { say(msg, 3200); }
// walk-to ripple on the ground
const rip = new THREE.Mesh(new THREE.RingGeometry(.22, .36, 40), new THREE.MeshBasicMaterial({ color: '#e8c46f', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
rip.rotation.x = -Math.PI / 2; world.scene.add(rip); let ripT = 0;
world.onWalkTo = p => { rip.position.set(p.x, p.y + .04, p.z); ripT = 1; };
function ripple(dt) { if (ripT <= 0) return; ripT = Math.max(0, ripT - dt * 1.6); rip.scale.setScalar(1 + (1 - ripT) * 2.4); rip.material.opacity = ripT * .9; }

document.addEventListener('click', e => {
  const lb = e.target.closest('[data-lang]'); if (lb) return setLang(lb.dataset.lang);
  const nb = e.target.closest('[data-nav]'); if (nb) { const v = nb.dataset.nav; if (v.startsWith('url:')) window.open(v.slice(4), '_blank', 'noopener'); else goZone(v); return; }
  const tb = e.target.closest('#tabs [data-zone]'); if (tb) return goZone(tb.dataset.zone);
});
$('#btnStartVoice').onclick = () => start(true);
$('#btnStartQuiet').onclick = () => start(false);
$('#btnHome').onclick = () => goZone('campus');
$('#btnMode').onclick = toggleMode;
$('#btnVoice').onclick = () => { state.voiceOn = !state.voiceOn; syncVoice(); if (state.voiceOn) playMani(state.zone); else stopMani(); };
$('#btnStaff').onclick = () => openStaff('docent');
$('#btnCS').onclick = () => openCS(false);
$('#btnDay').onclick = () => { state.evening = !state.evening; if (state.roomObj?.outdoor) world.setEvening(state.evening); world.bloom.enabled = !isMobile && state.evening && !!state.roomObj?.outdoor; $('#btnDay').textContent = state.evening ? '🌙' : '☀️'; };
$('#drClose').onclick = () => $('#drawer').classList.remove('on');
$('#prodModal').onclick = e => { if (e.target.id === 'prodModal') $('#prodModal').hidden = true; };
$('#staffModal').onclick = e => { if (e.target.id === 'staffModal') $('#staffModal').hidden = true; };
addEventListener('keydown', e => { if (e.key === 'Escape') { $('#staffModal').hidden = true; $('#csModal').hidden = true; closeOverlays(); } });
if ('speechSynthesis' in window) speechSynthesis.getVoices();
window.__wake = { goZone, show: (id, from) => fadeShow(id, from), state, setLang, trainCinematic, toggleMode };
