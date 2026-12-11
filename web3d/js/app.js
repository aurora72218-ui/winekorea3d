// 와인코리아 3D MR 가상체험관 — walk through real doors; each building (category) has its own entrance.
import * as THREE from 'three';
import { World, FILM, isMobile } from './world.js';
import { buildHub } from './hub.js';
import { BUILD } from './rooms.js';
import { FP } from './fp.js';
import { Toast } from './toast.js';
import { Guide } from './audio.js';
import { BUILDINGS, ROOMS } from './tour.js';
import { COMPANY, PROGRAMS, WINES, HALLS } from './data.js';

const $ = s => document.querySelector(s);
const won = n => n.toLocaleString('ko-KR') + '원';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(() => r()));

const world = new World($('#scene'));
const toast = new Toast();
const fp = new FP(world);
const state = { mode: 'intro', room: null, roomObj: null, busy: false, evening: false, visited: new Set(), auto: false };
const built = {};
const guide = new Guide({
  onCaption: line => { const el = $('#caption'); if (!line) { el.hidden = true; return; } $('#captionText').innerHTML = line.replace(/([\d,]+원|\d+℃|\d+미터|\d+m|\d+킬로)/g, '<em>$1</em>'); el.hidden = false; },
  onState: key => { document.querySelectorAll('[data-wine-audio]').forEach(b => { const on = key === 'wine-story'; b.classList.toggle('active', on); b.textContent = on ? '⏹ 와인 설명 멈춤' : '🎙️ 와인 설명 듣기'; }); },
});
const bOf = id => BUILDINGS.find(b => b.id === ROOMS[id].b);

$('#facts').innerHTML = COMPANY.facts.map(f => `<li><b>${f.k}</b><span>${f.v}</span></li>`).join('');
const prog = (p, label) => { $('#progBar').style.width = p + '%'; if (label) $('#progLabel').textContent = label; };

// ---------------------------------------------------------------- boot
let hub;
const ctx = { world, go: (to, from) => go(to, from), info: (t, x) => showInfo(t, x), showWine: w => showWine(w), openToast: () => openToast(), get toastTexture() { return toast.texture; }, onRail: (u, total) => railUi(u, total) };
(async function boot() {
  prog(10, '영동 와이너리 부지를 그리는 중…'); await frame();
  hub = buildHub(world); hub.root.visible = false;
  world.updaters.add((dt, t) => { if (hub.root.visible) hub.update(dt, t); });
  world.updaters.add(dt => toast.update(dt));
  world.updaters.add((dt, t) => { fp.update(dt); state.roomObj?.update?.(dt, t); autoWalk(dt); updatePins(); });
  world.onEvening = on => hub.setEvening(on);
  prog(35, '정원과 본관 문을 여는 중…'); await frame();
  await toast.ready;
  ensure('garden');
  prog(70, '실사 사진을 입히는 중…'); await frame();
  buildPins(); buildTabs(); wireTopbar(); wireDrawer();
  world.start();
  prog(100, '준비됐어요');
  if (FILM) return runFilm();
  $('#startRow').hidden = false;
})();
$('#btnStartVoice').onclick = () => enter(true);
$('#btnStartQuiet').onclick = () => enter(false);

function ensure(id) {
  if (!built[id]) { built[id] = BUILD[id](ctx); built[id].group.visible = false; }
  return built[id];
}

async function enter(voice) {
  setVoice(voice);
  if (voice && 'speechSynthesis' in window) speechSynthesis.getVoices();
  $('#loader').classList.add('out'); setTimeout(() => $('#loader').remove(), 1000);
  $('#topbar').classList.add('on'); $('#tabs').classList.add('on');
  initMascot();
  await show('garden');
  if (!localStorage.getItem('wk-toast-seen2')) { setTimeout(() => openToast(), 1600); localStorage.setItem('wk-toast-seen2', '1'); }
}

// ---------------------------------------------------------------- moving between rooms through doors
async function go(to, from = state.room) {
  if (state.busy || !ROOMS[to]) return;
  state.busy = true;
  const cur = state.roomObj;
  const door = cur?.doors.find(d => d.to === to);
  if (door && state.mode === 'walk') {
    // walk to the door, open it, then step through
    door.opening = true;
    if (cur.rail) { /* rail rooms: doors sit at the ends */ }
    else { fp.target = new THREE.Vector3(door.x + door.into[0] * .9 + 0, 0, door.z + Math.cos(door.g.rotation.y) * .9); fp.target.x = door.g.position.x + Math.sin(door.g.rotation.y) * .9; fp.target.z = door.g.position.z + Math.cos(door.g.rotation.y) * .9; fp.clampV(fp.target); }
    const look = Math.atan2(-(door.g.position.x - fp.pos.x), -(door.g.position.z - fp.pos.z));
    const y0 = fp.yaw; let dy = look - y0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    for (let i = 1; i <= 24; i++) { fp.yaw = y0 + dy * (i / 24) * (2 - i / 24); await frame(); }
    await sleep(380);
  }
  $('#fade').classList.add('on'); await sleep(420);
  if (door) door.opening = false;
  await show(to, from, true);
  state.busy = false;
}

async function show(id, from = null, fromFade = false) {
  const prev = state.roomObj;
  if (prev) prev.group.visible = false;
  hub.root.visible = false;
  closeInfo(); $('#wineCard').hidden = true; $('#route').hidden = true; hint(null);
  state.auto = false;
  const r = ensure(id);
  r.group.visible = true;
  state.room = id; state.roomObj = r; state.mode = 'walk';
  world.controls.enabled = false;
  lighting(r);
  // arrive through the door that leads back to where we came from
  const back = from && r.doors.find(d => d.to === from);
  if (r.rail) {
    fp.enter(r, [0, 0], 0);
    const u = back?.railU ?? 0; fp.u = u; fp.yawOff = u >= 1 ? Math.PI : 0; r.onRail?.(u);
  } else if (back) {
    const ry = back.g.rotation.y, ix = Math.sin(ry), iz = Math.cos(ry);
    fp.enter(r, [back.g.position.x + ix * 1.9, back.g.position.z + iz * 1.9], Math.atan2(-ix, -iz));
    fp.clamp();
  } else fp.enter(r, [r.spawn[0], r.spawn[1]], r.spawn[2]);
  state.visited.add(id);
  renderRoomUi(id);
  updateMascot(id);
  setTabs();
  if (fromFade || $('#fade').classList.contains('on')) { await sleep(80); $('#fade').classList.remove('on'); }
  guide.stop();
  if (guide.on) {
    playManiVoice(id);
  }
}
function playRoomVoice(id) {
  // room scripts reuse the guide (MP3 if listed in media.json as "room-<id>", else browser voice)
  const lines = ROOMS[id].voice || [];
  guide.playLines ? guide.playLines(`room-${id}`, lines) : null;
}
function lighting(r) {
  const outdoor = !!r.outdoor;
  world.sun.visible = outdoor; world.hemi.visible = outdoor; world.sky.visible = outdoor;
  world._fog = world._fog || world.scene.fog;
  world.scene.fog = outdoor ? null : null;
  world.scene.background = outdoor ? null : new THREE.Color('#0b0507');
  world.scene.environmentIntensity = outdoor ? .55 : .35;
  world.bloom.enabled = !isMobile && (outdoor ? state.evening : !!r.zone?.bloom);
  if (outdoor) world.setEvening(state.evening);
}

// cellar: walk slider + auto walk
function railUi(u, total) { const r = $('#walkU'), m = $('#walkM'); if (r) { r.value = u * 1000; m.textContent = Math.round(u * total) + 'm'; } }
function autoWalk(dt) {
  if (!state.auto || !state.roomObj?.rail) return;
  fp.u = Math.min(1, fp.u + dt / 80); state.roomObj.onRail(fp.u);
  if (fp.u >= 1) { state.auto = false; const b = $('#walkBtn'); if (b) b.textContent = '↺ 처음부터'; say('토굴 끝 · 출구 문을 누르면 정원으로 나가요', 2600); }
}

// ---------------------------------------------------------------- aerial overview (기획서: 전체 조감도 허브)
const pinEls = {};
const PIN_POS = () => ({ G: new THREE.Vector3(-28, 16, 6), A: hub.pins[1], B: new THREE.Vector3(56, 14, -27), C: hub.pins[2], D: hub.pins[3], E: hub.pins[4], F: hub.pins[5] });
function buildPins() {
  const box = $('#pins');
  BUILDINGS.forEach(b => {
    const el = document.createElement('button');
    el.className = 'pin hidden'; el.style.setProperty('--c', b.color);
    el.innerHTML = `<span class="tag">${b.icon} ${b.name}<small>${b.rooms.length}개 공간</small></span><span class="dot">${b.no === '00' ? '⌂' : +b.no}</span><span class="stem"></span>`;
    el.onclick = () => go(b.rooms[0], null);
    box.appendChild(el); pinEls[b.id] = el;
  });
}
const _v = new THREE.Vector3();
function updatePins() {
  if (!hub) return;
  const show = state.mode === 'aerial', P = show ? PIN_POS() : null;
  for (const id in pinEls) {
    const el = pinEls[id];
    if (!show) { el.classList.add('hidden'); continue; }
    _v.copy(P[id]).project(world.camera);
    el.classList.toggle('hidden', _v.z > 1);
    el.style.transform = `translate(${(_v.x * .5 + .5) * innerWidth}px, ${(-_v.y * .5 + .5) * innerHeight}px) translate(-50%,-100%)`;
  }
}
async function aerial() {
  if (state.busy || state.mode === 'aerial') return;
  state.busy = true; guide.stop();
  $('#fade').classList.add('on'); await sleep(420);
  if (state.roomObj) state.roomObj.group.visible = false;
  fp.disable(); state.mode = 'aerial'; state.room = null; state.roomObj = null;
  hub.root.visible = true;
  world.sun.visible = world.hemi.visible = world.sky.visible = true; world.scene.background = null; world.scene.fog = world._fog || world.scene.fog;
  world.scene.environmentIntensity = .55; world.setEvening(state.evening);
  world.controls.enabled = true; world.controls.maxPolarAngle = Math.PI * .47; world.controls.minDistance = 20; world.controls.maxDistance = 420;
  world.jumpTo([150, 120, 230], [-6, 0, 22]);
  closeInfo(); $('#zonebar').hidden = true; $('#roomCap').hidden = true; $('#panel').classList.remove('on'); setTabs();
  $('#fade').classList.remove('on');
  const v = hub.views.hub; await world.flyTo(v.pos, v.target, 2.2, { arc: .05 });
  hint('건물 핀을 누르면 그 동의 문 안으로 바로 들어가요');
  state.busy = false;
}

// ---------------------------------------------------------------- bottom bar: buildings (categories)
function buildTabs() {
  $('#tabs').innerHTML = BUILDINGS.map(b => `<button data-b="${b.id}" style="--c:${b.color}"><i>${b.no === '00' ? '⌂' : +b.no}</i><span>${b.short}</span></button>`).join('');
  $('#tabs').onclick = e => { const t = e.target.closest('button'); if (!t) return; const b = BUILDINGS.find(x => x.id === t.dataset.b); if (state.room && bOf(state.room).id === b.id) return; go(b.rooms[0], null); };
}
function setTabs() { const cur = state.room ? bOf(state.room).id : null; document.querySelectorAll('#tabs button').forEach(t => t.classList.toggle('active', t.dataset.b === cur)); }

// ---------------------------------------------------------------- room UI: breadcrumb, room chips of the SAME building, tools, caption
function renderRoomUi(id) {
  const m = ROOMS[id], b = bOf(id);
  const idx = b.rooms.indexOf(id) + 1;
  const el = $('#zonebar'); el.hidden = false;
  let h = `<div class="zb-title"><span class="crumb" style="--c:${b.color}">${b.no} · ${b.name}</span> › ${m.title} <small>${idx}/${b.rooms.length}</small></div>`;
  if (b.rooms.length > 1) h += `<div class="zb-row">${b.rooms.map((r, i) => `<button class="btn pill ${r === id ? 'active' : ''}" data-room="${r}">${i + 1}. ${ROOMS[r].title.split('·')[0].trim()}</button>`).join('')}</div>`;
  const tools = [];
  if (id === 'gallery') tools.push(`<button class="btn gold" data-wine-audio="1">🎙️ 마니 와인 설명 듣기</button>`, `<button class="btn pill" data-act="toast">🥂 신년 축배 영상 크게</button>`);
  if (id === 'cellar') tools.push(`<div class="slider"><button class="btn gold" id="walkBtn" style="padding:.5em .9em">▶ 걷기</button><input id="walkU" type="range" min="0" max="1000" value="0"><span id="walkM">0m</span></div>`);
  if (id === 'vineyard') tools.push(...Object.entries(state.roomObj.vine.SEASONS).map(([k, s]) => `<button class="btn pill ${k === 'harvest' ? 'active' : ''}" data-season="${k}">${s.label}</button>`));
  if (id === 'hall') {
    const st = state.roomObj.zone.state;
    tools.push(...HALLS.map(x => `<button class="btn pill ${st.hall === x.id ? 'active' : ''}" data-hall="${x.id}">${x.name.replace(' 강의장', '')}</button>`));
    tools.push(...[['lecture', '강의식'], ['theater', '극장식'], ['group', '그룹식']].map(([k, n]) => `<button class="btn pill ${st.layout === k ? 'active' : ''}" data-layout="${k}">${n}</button>`));
    tools.push(`<div class="slider">인원 <input id="hallN" type="number" min="1" max="132" value="${st.people}"> 명 <span id="hallFit"></span></div>`, `<button class="btn pill" data-act="bird">🔭 위에서 보기</button>`);
  }
  if (id === 'platform') tools.push(`<button class="btn pill" data-act="route">🗺 노선도 · 일정</button>`);
  tools.push(`<button class="btn pill" data-act="panel">ⓘ 안내 · 가격</button>`);
  h += `<div class="zb-row">${tools.join('')}</div>`;
  el.innerHTML = h;
  el.onclick = e => {
    const rb = e.target.closest('[data-room]'); if (rb && rb.dataset.room !== state.room) return go(rb.dataset.room, state.room);
    if (e.target.closest('[data-wine-audio]')) return playManiVoice(state.room || 'gallery', { toggle: true });
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'toast') return openToast();
    if (a === 'panel') return renderPanel(state.room);
    if (a === 'route') return renderRoute();
    if (a === 'bird') { const r = state.roomObj, top = r.eye > 3; r.eye = top ? 1.62 : 8.5; fp.eye = r.eye; fp.pitch = top ? -.04 : -.85; e.target.textContent = top ? '🔭 위에서 보기' : '🚶 눈높이로'; return; }
    const s = e.target.closest('[data-season]'); if (s) { state.roomObj.vine.setSeason(s.dataset.season); el.querySelectorAll('[data-season]').forEach(x => x.classList.toggle('active', x === s)); if (s.dataset.season === 'harvest') say('8월 포도따기 · 1인 6,000원 · 2kg 박스 증정', 3000); return; }
    const hb = e.target.closest('[data-hall]'); if (hb) { state.roomObj.zone.set({ hall: hb.dataset.hall }); el.querySelectorAll('[data-hall]').forEach(x => x.classList.toggle('active', x === hb)); fp.clamp(); return; }
    const lb = e.target.closest('[data-layout]'); if (lb) { state.roomObj.zone.set({ layout: lb.dataset.layout }); el.querySelectorAll('[data-layout]').forEach(x => x.classList.toggle('active', x === lb)); }
  };
  if (id === 'cellar') {
    const r = $('#walkU'), b2 = $('#walkBtn');
    r.oninput = () => { state.auto = false; b2.textContent = '▶ 걷기'; fp.u = r.value / 1000; state.roomObj.onRail(fp.u); };
    b2.onclick = () => { if (fp.u >= 1) fp.u = 0; state.auto = !state.auto; b2.textContent = state.auto ? '❚❚ 멈춤' : '▶ 걷기'; };
    railUi(fp.u, state.roomObj.railLength);
  }
  if (id === 'hall') {
    const z = state.roomObj.zone;
    const fit = s => { const f = $('#hallFit'); if (!f) return; const cap = HALLS.find(x => x.id === s.hall).cap; f.textContent = s.fit < s.people ? `· ${s.fit}석까지 → 더 큰 강의장` : `· ${s.fit}석 배치 (가안 최대 ${cap}명)`; };
    const prev = z.onLayout; z.onLayout = s => { prev?.(s); fit(s); }; fit(z.state);
    $('#hallN').oninput = e => { const n = Math.max(1, Math.min(132, +e.target.value || 1)); const fh = [...HALLS].reverse().find(x => x.cap >= n) || HALLS[0]; z.set({ people: n, hall: fh.id }); el.querySelectorAll('[data-hall]').forEach(x => x.classList.toggle('active', x.dataset.hall === fh.id)); fp.clamp(); };
  }
  // caption bar at the bottom (reference style)
  const cap = $('#roomCap'); cap.hidden = false;
  cap.innerHTML = `<b style="color:${b.color === '#6b8f3a' ? '#cfe3a8' : '#f0c8a0'}">${m.title}</b><span>${m.cap}</span><small>드래그: 둘러보기 · 바닥 클릭/휠/WASD: 이동 · 빛나는 문: 다음 공간</small>`;
  $('#panel').classList.remove('on');
  if (!state.visited.has('hint-move')) { state.visited.add('hint-move'); hint('바닥을 누르면 걸어가고, 빛나는 문을 누르면 다음 공간으로 들어가요'); setTimeout(() => hint(null), 5000); }
}

// right panel: details, prices, photo, booking
function renderPanel(id) {
  const m = ROOMS[id], b = bOf(id);
  const progs = PROGRAMS.filter(p => (b.id === 'A' && ['tour', 'tasting', 'ceo'].includes(p.id)) || (b.id === 'B' && ['footbath', 'vinchaud', 'soap', 'febreze'].includes(p.id)) || (b.id === 'E' && ['grape', 'wedding'].includes(p.id)) || (b.id === 'D' && p.id === 'ceo'));
  let h = `<div class="p-kicker" style="--c:${b.color}"><i>${b.no === '00' ? '⌂' : +b.no}</i>${b.name}</div><h2>${m.title}</h2><p class="sub">${m.tag}</p><p>${m.cap}</p>`;
  if (m.photo) h += `<img class="photo" src="assets/photos/${m.photo}.jpg" alt="${m.title}" onerror="this.remove()"><div class="photo-cap">실제 사진</div>`;
  if (id === 'gallery') h += `<div class="p-section">샤토마니 와인 ${WINES.length}종</div><p class="fine" style="margin-top:0">진열대의 병을 눌러 보세요. 선물세트 샤토1~4호 ${won(55000)}~${won(60000)}.</p><button class="btn pill" data-wine-audio="1">🎙️ 마니 와인 설명 듣기</button>`;
  if (progs.length) h += `<div class="p-section">체험 · 가격</div><div class="prog-list">${progs.map(p => `<div class="prog"><b>${p.name}</b><span class="pr">${p.price ? won(p.price) : '무료'}</span><p>${p.rule}</p></div>`).join('')}</div>`;
  const bookMap = { A: 'tour', B: 'footbath', C: 'stay', D: 'hall', E: 'grape', F: 'train', G: 'tour' };
  h += `<div class="p-actions"><button class="btn gold" data-book="${bookMap[b.id]}">예약하기</button><a class="btn pill" href="tel:${COMPANY.tel.replace(/-/g, '')}">☎ ${COMPANY.tel}</a></div>`;
  $('#panelBody').innerHTML = h; $('#panel').classList.add('on');
  $('#panelBody').onclick = e => { if (e.target.closest('[data-wine-audio]')) return playManiVoice(state.room || 'gallery', { toggle: true }); const bk = e.target.closest('[data-book]'); if (bk) openDrawer(bk.dataset.book); };
}

function renderRoute() {
  const el = $('#route');
  const stops = ['서울', '영등포', '수원', '평택', '대전', '영동'];
  const pts = stops.map((s, i) => [40 + i * 92, 70 - Math.sin(i / 5 * Math.PI) * 26 + i * 6]);
  const wine = [pts[5][0] + 40, pts[5][1] + 40];
  const path = 'M' + pts.map(p => p.join(',')).join(' L') + ` L${wine.join(',')}`;
  el.innerHTML = `<button class="panel-close" aria-label="닫기">×</button><h3>국악와인열차 노선도</h3><p class="sub">서울역 08:30 → 영동역 10:40 → 연계버스로 와인코리아 · 오후 난계국악체험촌 · 옥계폭포 · 17:40 귀경</p>
    <svg viewBox="0 0 560 140"><path d="${path}" fill="none" stroke="#e0306f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    ${pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === 0 || i === 5 ? 8 : 5}" fill="${i === 0 || i === 5 ? '#e6cf98' : '#fff'}"/><text x="${p[0]}" y="${p[1] + 24}" fill="#f2e6e6" font-size="13" font-weight="700" text-anchor="middle">${stops[i]}</text>`).join('')}
    <circle cx="${wine[0]}" cy="${wine[1]}" r="9" fill="#8c1d3f" stroke="#fff" stroke-width="3"/><text x="${wine[0] - 12}" y="${wine[1] + 5}" fill="#e6cf98" font-size="13" font-weight="800" text-anchor="end">와인코리아 🍷</text></svg>
    <div class="p-actions"><button class="btn gold" data-book="train">열차 패키지 예약</button></div>`;
  el.hidden = false;
  el.onclick = e => { if (e.target.closest('.panel-close')) el.hidden = true; if (e.target.closest('[data-book]')) openDrawer('train'); };
}

// ---------------------------------------------------------------- topbar
function wireTopbar() {
  $('#btnHub').onclick = aerial; $('#btnLogo').onclick = () => go('garden');
  $('#btnVoice').onclick = () => { setVoice(!guide.on); if (guide.on && state.room) playManiVoice(state.room); };
  $('#btnCaption').onclick = () => { guide.captionOn = !guide.captionOn; $('#btnCaption').setAttribute('aria-pressed', guide.captionOn); $('#btnCaption b').textContent = guide.captionOn ? 'ON' : 'OFF'; if (!guide.captionOn) $('#caption').hidden = true; };
  $('#btnToast').onclick = openToast;
  $('#btnBook').onclick = () => openDrawer();
  $('#btnDayNight').onclick = () => { state.evening = !state.evening; if (state.roomObj?.outdoor || state.mode === 'aerial') world.setEvening(state.evening); world.bloom.enabled = !isMobile && state.evening && (state.roomObj?.outdoor || state.mode === 'aerial'); $('#btnDayNight').textContent = state.evening ? '🌙' : '☀️'; say(state.evening ? '저녁 뷰' : '낮 뷰'); };
  $('#panelClose').onclick = () => $('#panel').classList.remove('on');
  $('#modalClose').onclick = closeToast; $('#modal').onclick = e => { if (e.target.id === 'modal') closeToast(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#modal').hidden) closeToast(); else if ($('#drawer').classList.contains('on')) closeDrawer(); else $('#panel').classList.remove('on'); } });
}
function setVoice(on) { guide.on = on; $('#btnVoice').setAttribute('aria-pressed', on); $('#btnVoice b').textContent = on ? 'ON' : 'OFF'; if (!on) { guide.stop(); stopManiVoice(); } }
function say(msg, ms = 2200) { const el = $('#toastMsg'); el.textContent = msg; el.hidden = false; clearTimeout(say.t); say.t = setTimeout(() => el.hidden = true, ms); }
function hint(msg) { const el = $('#hint'); if (!msg) { el.hidden = true; return; } el.textContent = msg; el.hidden = false; }

// info card + wine card
function showInfo(title, text) {
  const el = $('#wineCard');
  el.innerHTML = `<div style="grid-column:1/-1"><button class="panel-close" aria-label="닫기">×</button><div class="k">안내</div><h3>${title}</h3><p>${text}</p></div>`;
  el.hidden = false; el.querySelector('.panel-close').onclick = () => el.hidden = true;
}
function closeInfo() { $('#wineCard').hidden = true; }
function showWine(w) {
  const el = $('#wineCard');
  const buy = w.code ? `<a class="btn gold" href="https://winekorea.kr/buy/buy_010100-view.html?code=${w.code}" target="_blank" rel="noopener">${w.offline ? '상품 안내' : '구매 페이지'}</a>` : `<a class="btn gold" href="https://winekorea.kr/buy/buy_010100.html" target="_blank" rel="noopener">제품 목록</a>`;
  el.innerHTML = `<img src="assets/photos/wine_${w.id}.jpg" alt="${w.name}"><div><button class="panel-close" aria-label="닫기">×</button>
    <div class="k">${w.kind}</div><h3>${w.name}</h3><div class="fine" style="margin:0;color:#7a666b">${w.spec}</div>
    <p>${w.note}</p>${w.price ? `<div class="price">${won(w.price)}</div>` : ''}${w.offline ? '<div class="off">온라인 구매 불가 · 본사 현장 구매</div>' : ''}
    <div class="p-actions" style="margin-top:8px">${buy}<button class="btn ghost" data-wine-audio="1">🎙️ 마니 와인 설명 듣기</button><button class="btn ghost" data-tour="1">시음 예약</button></div></div>`;
  el.hidden = false;
  el.querySelector('.panel-close').onclick = () => el.hidden = true;
  el.querySelector('[data-wine-audio]').onclick = () => playManiVoice(state.room || 'gallery', { toggle: true });
  el.querySelector('[data-tour]').onclick = () => openDrawer('tasting');
}

// toast video modal
let stopToast = null;
function openToast() { $('#modal').hidden = false; guide.stop(); stopManiVoice(); stopToast = toast.mount($('#modalMedia'), $('#modalNote')); }
function closeToast() { $('#modal').hidden = true; stopToast?.(); stopToast = null; }

// ---------------------------------------------------------------- booking drawer
const PRODUCTS = [
  ...PROGRAMS.map(p => ({ ...p })),
  { id: 'cafe', name: '상담카페 미팅 예약', price: 0, rule: '효소·미네랄 상담과 미팅 · 테이블 좌석', min: 1 },
  { id: 'stay', name: '숙박 · 패키지', price: 0, rule: '1박 기준 · 인원 선택 · 족욕·투어 1박 2일 패키지 가능 (요금은 상담 후 안내)', min: 1 },
  { id: 'hall', name: '강의장 대관 (대·중·소)', price: 0, rule: '좌석 배치 강의식·극장식·그룹식 · CEO 패키지 연계 가능', min: 1 },
  { id: 'train', name: '국악와인열차 연계 패키지', price: 0, rule: '여행사 상품 · 열차 출발일 연계 · 1호차 개별룸 / 이벤트칸 / 카페칸', min: 1 },
];
function wireDrawer() {
  const sel = $('#fProduct');
  sel.innerHTML = PRODUCTS.map(p => `<option value="${p.id}">${p.name}${p.price ? ' · ' + won(p.price) : p.id === 'wedding' ? ' · 대관 무료' : ' · 상담'}</option>`).join('');
  const d = new Date(); d.setDate(d.getDate() + 1); $('#fDate').min = d.toISOString().slice(0, 10); $('#fDate').value = d.toISOString().slice(0, 10);
  $('#fHall').innerHTML = HALLS.map((h, i) => `<button type="button" data-v="${h.id}" class="${i === 0 ? 'on' : ''}">${h.name.replace(' 강의장', '')} (~${h.cap})</button>`).join('');
  $('#fLayout').innerHTML = ['강의식', '극장식', '그룹식'].map((n, i) => `<button type="button" data-v="${n}" class="${i === 0 ? 'on' : ''}">${n}</button>`).join('');
  for (const id of ['#fHall', '#fLayout']) $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; $(id).querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); };
  ['#fProduct', '#fPeople', '#fKids', '#fDate', '#fNights'].forEach(s => $(s).addEventListener('input', refreshDrawer));
  $('#drawerClose').onclick = closeDrawer; $('#drawerShade').onclick = closeDrawer;
  $('#bookForm').onsubmit = e => { e.preventDefault(); submitBooking(); };
}
function openDrawer(product) {
  if (product && PRODUCTS.some(p => p.id === product)) $('#fProduct').value = product;
  $('#bookForm').hidden = false; $('#bookDone').hidden = true; refreshDrawer();
  $('#drawer').classList.add('on'); $('#drawerShade').hidden = false; $('#drawer').setAttribute('aria-hidden', 'false');
}
function closeDrawer() { $('#drawer').classList.remove('on'); $('#drawerShade').hidden = true; $('#drawer').setAttribute('aria-hidden', 'true'); }
function refreshDrawer() {
  const p = PRODUCTS.find(x => x.id === $('#fProduct').value);
  $('#fRule').textContent = p.rule;
  $('#fKidsRow').hidden = p.id !== 'footbath'; $('#fHallRow').hidden = p.id !== 'hall'; $('#fStayRow').hidden = p.id !== 'stay';
  const n = +$('#fPeople').value || 0, kids = p.id === 'footbath' ? (+$('#fKids').value || 0) : 0;
  let est;
  if (p.price) { const payN = Math.max(0, n - kids); est = `<span>${won(p.price)} × ${payN}${p.unit === '1개' ? '개' : '명'}${kids ? ` (+7세 이하 ${kids}명 무료)` : ''}</span><b>${won(p.price * payN)}</b>`; }
  else if (p.id === 'wedding') est = `<span>와이너리 예식 대관</span><b>무료</b>`;
  else est = `<span>요금</span><b style="font-size:15px">상담 후 안내</b>`;
  $('#fEstimate').innerHTML = est;
  let warn = '';
  if (p.min > 1 && n < p.min) warn = `${p.name}은(는) ${p.min}인 이상 예약할 수 있어요.`;
  const dt = new Date($('#fDate').value);
  if (p.id === 'grape' && $('#fDate').value && dt.getMonth() !== 7) warn = '포도따기는 매년 8월에 진행돼요. 8월 날짜를 골라 주세요.';
  if ($('#fDate').value && [0, 1].includes(dt.getDay())) warn = warn || '운영 시간은 화–토 09:00–18:00예요. 일·월요일은 전화로 확인해 주세요.';
  $('#fErr').textContent = warn; return warn;
}
function submitBooking() {
  const p = PRODUCTS.find(x => x.id === $('#fProduct').value);
  const f = Object.fromEntries(new FormData($('#bookForm')));
  const warn = refreshDrawer();
  if (!f.name?.trim() || !/^[0-9\-+ ]{9,}$/.test(f.phone || '')) { $('#fErr').textContent = '이름과 연락처를 확인해 주세요.'; return; }
  if (warn && /이상|8월/.test(warn)) return;
  const extra = p.id === 'hall' ? `\n강의장: ${$('#fHall .on').textContent} · 배치 ${$('#fLayout .on').textContent}` : p.id === 'stay' ? `\n${f.nights}박 · ${f.pkg || '숙박만'}` : p.id === 'footbath' && +f.kids ? `\n7세 이하 ${f.kids}명 (무료)` : '';
  const est = $('#fEstimate b').textContent;
  const text = `[와인코리아 예약 요청]\n상품: ${p.name}\n날짜: ${f.date}\n인원: ${f.people}명${extra}\n예상 금액: ${est}\n이름: ${f.name}\n연락처: ${f.phone}${f.memo ? `\n요청: ${f.memo}` : ''}`;
  const done = $('#bookDone');
  done.innerHTML = `<h3 style="margin:8px 0 6px">예약 요청서가 준비됐어요</h3><p class="fine" style="margin-top:0">와인코리아 예약은 전화 접수로 확정됩니다.</p>
    <div class="summary">${text.replace(/</g, '&lt;')}</div>
    <div class="done-actions"><a class="btn gold big" href="tel:${COMPANY.tel.replace(/-/g, '')}">☎ ${COMPANY.tel} 전화로 확정하기</a><a class="btn ghost" href="tel:${COMPANY.tel2.replace(/-/g, '')}">☎ ${COMPANY.tel2}</a>
    <a class="btn ghost" href="mailto:${COMPANY.email}?subject=${encodeURIComponent('[와인코리아 예약 요청] ' + p.name)}&body=${encodeURIComponent(text)}">✉ 메일로 보내기</a>
    <button class="btn ghost" id="copySum">요청서 복사</button><button class="btn ghost" id="backForm">← 다시 고치기</button></div>`;
  $('#bookForm').hidden = true; done.hidden = false;
  $('#copySum').onclick = () => navigator.clipboard?.writeText(text).then(() => say('복사했어요'));
  $('#backForm').onclick = () => { done.hidden = true; $('#bookForm').hidden = false; };
}

// ---------------------------------------------------------------- film mode: a walk-through tour, frame-exact (connect-ai-three film)
async function runFilm() {
  document.body.classList.add('film'); $('#loader').remove();
  const total = +(new URLSearchParams(location.search).get('seconds') || 20);
  const shots = [ // room, from [x,z,yaw], to [x,z,yaw], share of the film
    ['garden', [0, 9, .25], [0, 3, -.15], .2],
    ['gallery', [7.5, 6.2, .5], [4.5, 2, .05], .16],
    ['cellar', 'rail', [.02, .2], .16],
    ['footbath', [-2.4, 14, 0], [-2.3, 6.5, .1], .16],
    ['restaurant', [-7, 5, -1.57], [-4, 4.6, -1.2], .12],
    ['vineyard', [0, 6, .2], [0, 1.5, -.2], .1],
    ['platform', [12, 3.2, 1.2], [6, 3.2, 1.45], .1],
  ];
  for (const s of shots) ensure(s[0]);
  let f0 = null, ft = 0;
  if (window.__film?.onFrame) window.__film.onFrame(now => { if (f0 === null) f0 = now; ft = (now - f0) / 1000; });
  else world.updaters.add(dt => { ft += dt; });
  if (innerWidth < innerHeight) { world.camera.fov = 66; world.camera.updateProjectionMatrix(); }
  window.EXAMPLE = { ready: true, camera: world.camera, renderer: world.renderer };
  let cur = null;
  world.updaters.add(() => {
    let k = Math.min(.9999, ft / total), acc = 0, s = shots[0], e = 0;
    for (const sh of shots) { if (k < acc + sh[3]) { s = sh; e = (k - acc) / sh[3]; break; } acc += sh[3]; }
    const ee = e < .5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2;
    if (cur !== s[0]) { if (state.roomObj) state.roomObj.group.visible = false; const r = built[s[0]]; r.group.visible = true; state.room = s[0]; state.roomObj = r; state.mode = 'walk'; world.controls.enabled = false; lighting(r); fp.enter(r, [0, 0], 0); cur = s[0]; }
    const r = state.roomObj;
    if (s[1] === 'rail') { fp.u = s[2][0] + (s[2][1] - s[2][0]) * ee; r.onRail(fp.u); fp.yawOff = 0; }
    else { fp.pos.set(s[1][0] + (s[2][0] - s[1][0]) * ee, 0, s[1][1] + (s[2][1] - s[1][1]) * ee); fp.yaw = s[1][2] + (s[2][2] - s[1][2]) * ee; fp.target = null; }
  });
}

window.__WK__ = { world, state, go, aerial, fp, built };

// ---------------------------------------------------------------- Wine Fairy Docent "마니"
const MANI_AUDIO_MAP = {
  garden: 'garden', gallery: 'gallery', tasting: 'tasting', cellar: 'tunnel',
  footbath: 'footbath', restaurant: 'restaurant', cafe: 'restaurant', workshop: 'soap',
  room: 'stay', sauna: 'stay', hall: 'academy', vineyard: 'vineyard', wedding: 'wedding',
  platform: 'train', car1: 'train', eventcar: 'train',
};
const MANI_TIPS = {
  garden: ['안녕! 나는 영동 샤토마니의 포도 요정 마니야! 🍇 반짝이는 문을 톡 누르면 각 동으로 바로 들어갈 수 있어!', '오른쪽 위 [전체 조감도]를 누르면 와이너리 전체를 한눈에 내려다볼 수 있대!'],
  gallery: ['여기는 샤토마니 와인 갤러리야! 🥂 위에 [신년 축배] 버튼이나 큰 화면에서 2027년 건배 영상 꼭 봐봐!', '진열대의 와인 병을 누르면 샤토마니 와인 8종 설명을 바로 볼 수 있어!'],
  tasting: ['여긴 와인 시음 판매장! 영동 캠벨얼리로 만든 샤토마니 레드, 화이트, 로제 와인을 다 만나볼 수 있어!'],
  cellar: ['우와, 200m나 되는 천연 와인 토굴이야! 🍷 일 년 내내 13℃로 시원해서 와인이 맛있게 잠자는 비밀 공간이래!', '오크통 사이를 천천히 걸으며 숙성의 향기를 상상해 봐!'],
  footbath: ['따뜻한 와인 족욕장이야! ♨️ 포도향 솔솔 나는 물에 발을 퐁당 담그면 피로가 사르르 녹아!'],
  restaurant: ['맛있는 냄새! 🍽️ 와인 레스토랑에서는 샤토마니 와인이랑 딱 어울리는 멋진 요리를 먹을 수 있어!'],
  cafe: ['아늑한 해독·미팅 상담카페야! 효소랑 미네랄 상담도 받고 편하게 쉬어가자!'],
  workshop: ['여기는 와인 비누·뱅쇼 체험 공방! 포도 폴리페놀이 듬뿍 들어간 나만의 예쁜 비누를 직접 만들어 볼 수 있대!'],
  room: ['포도밭이 쫙 펼쳐진 아늑한 와인 스테이야! 🏡 여기서 하룻밤 푹 쉬면 정말 행복할 거야!'],
  sauna: ['따뜻한 편백 힐링 사우나야! 와인 투어 뒤에 피로를 싹 풀어보자!'],
  hall: ['여긴 와인 아카데미와 강의장이야! 워크숍이랑 재미있는 와인 수업이 열리는 곳이지!'],
  vineyard: ['햇살 쨍쨍한 영동 포도밭이야! 🍇 가을에는 주렁주렁 열린 포도를 직접 따는 체험도 한대!'],
  wedding: ['와아, 너무 예쁘다! 💐 포도밭을 배경으로 열리는 로맨틱한 야외 웨딩 가든이야!'],
  platform: ['칙칙폭폭! 🚂 영동 국악와인열차 승강장이야! 신나는 국악이랑 와인이 함께하는 특별한 기차 여행 떠나자!'],
  car1: ['1호차 가족·연인 개별룸이야! 창밖 풍경 보면서 오붓하게 영동으로 달려가자!'],
  eventcar: ['4호차 이벤트칸 와인바야! 신나는 국악 공연이랑 영동 와인을 함께 즐길 수 있어!'],
};
let maniTipIdx = 0;
let maniPlaying = false;
const maniAudio = new Audio();
maniAudio.preload = 'none';
function syncManiBtns(on) {
  maniPlaying = on;
  document.querySelectorAll('[data-wine-audio]').forEach(b => {
    b.classList.toggle('active', on);
    b.textContent = on ? '⏹ 마니 설명 멈춤' : '🎙️ 마니 와인 설명 듣기';
  });
}
function stopManiVoice() {
  maniAudio.pause();
  maniAudio.currentTime = 0;
  syncManiBtns(false);
}
function playManiVoice(roomId, { toggle = false } = {}) {
  const wasPlaying = maniPlaying && !maniAudio.paused;
  if (toggle && wasPlaying) { stopManiVoice(); setManiPose('idle'); return; }
  const key = MANI_AUDIO_MAP[roomId] || 'garden';
  guide.stop();
  stopManiVoice();
  setManiPose('talk');
  syncManiBtns(true);
  maniAudio.src = `assets/audio/mani/mani_${key}.mp3?v=2`;
  maniAudio.onended = () => { syncManiBtns(false); setManiPose(roomId === 'gallery' ? 'cheer' : 'idle'); };
  maniAudio.onerror = () => { syncManiBtns(false); playRoomVoice(roomId || 'garden'); };
  maniAudio.play().catch(() => { syncManiBtns(false); });
}
function setManiPose(pose) {
  const img = $('#mascotImg');
  if (img) img.src = `assets/mascot/mani_${pose}.png`;
}
function initMascot() {
  const box = $('#mascot');
  if (!box) return;
  box.hidden = false;
  $('#mascotClose').onclick = () => { stopManiVoice(); $('#mascotBubble').hidden = true; setManiPose('idle'); };
  $('#mascotBtn').onclick = () => {
    const bub = $('#mascotBubble');
    bub.hidden = !bub.hidden;
    if (!bub.hidden) playManiVoice(state.room || 'garden');
    else { stopManiVoice(); setManiPose('idle'); }
  };
  $('#mascotNext').onclick = () => {
    const tips = MANI_TIPS[state.room] || MANI_TIPS.garden;
    maniTipIdx = (maniTipIdx + 1) % tips.length;
    $('#mascotText').textContent = tips[maniTipIdx];
    setManiPose(maniTipIdx % 2 === 0 ? 'talk' : 'cheer');
  };
  $('#mascotSpeak').onclick = () => {
    setVoice(true);
    playManiVoice(state.room || 'garden');
  };
}
function updateMascot(id) {
  const box = $('#mascot');
  if (!box || box.hidden) return;
  stopManiVoice();
  const tips = MANI_TIPS[id] || [`지금 계신 곳은 ${ROOMS[id]?.name || '샤토마니'}예요! 천천히 둘러보며 궁금한 점을 눌러보세요 🍇`];
  maniTipIdx = 0;
  $('#mascotText').textContent = tips[0];
  $('#mascotBubble').hidden = false;
  setManiPose(id === 'gallery' ? 'cheer' : id === 'garden' ? 'wave' : 'talk');
}
