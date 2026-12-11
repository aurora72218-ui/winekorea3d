// Real-photo textures blended with procedural fallbacks for instant first frame.
import * as THREE from 'three';

const rnd = mulberry(7);
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const rand = rnd;

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, { repeat = [1, 1], srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}
const cache = new Map();
function cached(key, fn) { if (!cache.has(key)) cache.set(key, fn()); return cache.get(key); }

// Load a real photo and draw a normalized crop [sx, sy, sw, sh] onto an existing CanvasTexture.
export function cloneTex(t, rx = 1, ry = 1) {
  const c = t.clone();
  c.repeat.set(rx, ry);
  c.needsUpdate = true;
  (t.userData.clones ||= []).push(c);
  return c;
}
function overlayRealCrop(t, c, g, src, { sx = 0, sy = 0, sw = 1, sh = 1, mirror = false, filter = null } = {}) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    const iw = img.naturalWidth, ih = img.naturalHeight;
    if (!iw || !ih) return;
    const x = sx * iw, y = sy * ih, w = sw * iw, h = sh * ih;
    g.save();
    if (filter) g.filter = filter;
    if (mirror) {
      const hw = c.width / 2, hh = c.height / 2;
      g.drawImage(img, x, y, w, h, 0, 0, hw, hh);
      g.save(); g.translate(c.width, 0); g.scale(-1, 1); g.drawImage(img, x, y, w, h, 0, 0, hw, hh); g.restore();
      g.save(); g.translate(0, c.height); g.scale(1, -1); g.drawImage(img, x, y, w, h, 0, 0, hw, hh); g.restore();
      g.save(); g.translate(c.width, c.height); g.scale(-1, -1); g.drawImage(img, x, y, w, h, 0, 0, hw, hh); g.restore();
    } else {
      g.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
    }
    g.restore();
    t.needsUpdate = true;
    t.userData.clones?.forEach(cl => { cl.needsUpdate = true; });
  };
  img.src = src;
  return t;
}

export function realBackdropTexture() {
  return cached('realBackdrop', () => {
    const [c, g] = canvas(2048, 512);
    const gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#6aa6e0'); gr.addColorStop(0.55, '#cfe4f5'); gr.addColorStop(0.7, '#4f7a38'); gr.addColorStop(1, '#2d5222');
    g.fillStyle = gr; g.fillRect(0, 0, 2048, 512);
    const t = tex(c, { repeat: [2, 1] });
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const iw = img.naturalWidth, ih = img.naturalHeight;
      const sx = iw * 0.36, sy = ih * 0.04, sw = iw * 0.62, sh = ih * 0.44;
      g.drawImage(img, sx, sy, sw, sh, 0, 0, 1024, 512);
      g.save(); g.translate(2048, 0); g.scale(-1, 1);
      g.drawImage(img, sx, sy, sw, sh, 0, 0, 1024, 512);
      g.restore();
      t.needsUpdate = true;
    };
    img.src = 'assets/photos/main_panorama2.jpg';
    return t;
  });
}

export function realFacadeTexture() {
  return cached('realFacade', () => {
    const [c, g] = canvas(1024, 512);
    g.fillStyle = '#3d6e2a'; g.fillRect(0, 0, 1024, 512);
    const t = tex(c, { repeat: [1, 1] });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    // Real Château Mani building front (main_front.jpg: building spans y=0.50..0.75)
    return overlayRealCrop(t, c, g, 'assets/photos/main_front.jpg', { sx: 0.02, sy: 0.48, sw: 0.96, sh: 0.28 });
  });
}

export function ivyTexture() {
  return cached('ivy', () => {
    const [c, g] = canvas(512, 512);
    g.fillStyle = '#25411b'; g.fillRect(0, 0, 512, 512);
    const greens = ['#2f5a22', '#3d6e2a', '#4f8434', '#5f9a3a', '#6fae44', '#2a4d1e', '#86bf55', '#a3cf6a'];
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 3 + rnd() * 7;
      g.fillStyle = greens[(rnd() * greens.length) | 0];
      g.globalAlpha = .55 + rnd() * .45;
      g.beginPath();
      // 3-lobed leaf
      for (let k = 0; k < 3; k++) { const a = rnd() * 6.28; g.ellipse(x + Math.cos(a) * r * .4, y + Math.sin(a) * r * .4, r, r * .7, a, 0, 6.28); }
      g.fill();
    }
    g.globalAlpha = 1;
    return overlayRealCrop(tex(c), c, g, 'assets/photos/main_front.jpg', { sx: 0.65, sy: 0.56, sw: 0.28, sh: 0.14, mirror: true });
  });
}

export function roofTexture() {
  return cached('roof', () => {
    const [c, g] = canvas(256, 256);
    g.fillStyle = '#4a3029'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      for (let x = (y / 16) % 2 ? -12 : 0; x < 256; x += 24) {
        const s = 60 + rnd() * 25;
        g.fillStyle = `rgb(${s + 20},${s - 8},${s - 18})`;
        g.fillRect(x + 1, y + 1, 22, 14);
        g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 1, y + 13, 22, 2);
      }
    }
    return overlayRealCrop(tex(c), c, g, 'assets/photos/main_front.jpg', { sx: 0.54, sy: 0.45, sw: 0.36, sh: 0.06, mirror: true });
  });
}

export function grassTexture() {
  return cached('grass', () => {
    const [c, g] = canvas(512, 512);
    g.fillStyle = '#5f9a3a'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26000; i++) {
      const v = rnd();
      g.fillStyle = v < .33 ? '#6aa845' : v < .66 ? '#548c33' : '#79b54f';
      g.globalAlpha = .5;
      g.fillRect(rnd() * 512, rnd() * 512, 1.5, 3 + rnd() * 3);
    }
    // mowing stripes
    g.globalAlpha = .07; g.fillStyle = '#fff';
    for (let x = 0; x < 512; x += 64) g.fillRect(x, 0, 32, 512);
    g.globalAlpha = 1;
    return overlayRealCrop(tex(c, { repeat: [40, 40] }), c, g, 'assets/photos/main_front.jpg', { sx: 0.05, sy: 0.85, sw: 0.90, sh: 0.13, mirror: true });
  });
}

export function forestTexture() {
  return cached('forest', () => {
    const [c, g] = canvas(512, 512);
    g.fillStyle = '#2d5a26'; g.fillRect(0, 0, 512, 512);
    const cols = ['#24501f', '#3a6e2c', '#4d8636', '#2f6128', '#5c9440', '#1e4119'];
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0]; g.globalAlpha = .8;
      g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 4 + rnd() * 10, 0, 6.28); g.fill();
    }
    g.globalAlpha = 1;
    return overlayRealCrop(tex(c, { repeat: [10, 10] }), c, g, 'assets/photos/main_front.jpg', { sx: 0.72, sy: 0.34, sw: 0.26, sh: 0.10, mirror: true });
  });
}

export function soilTexture() {
  return cached('soil', () => {
    const [c, g] = canvas(256, 256);
    g.fillStyle = '#7a5a3c'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5000; i++) { g.fillStyle = rnd() < .5 ? '#6a4b30' : '#8c6a48'; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
    return tex(c, { repeat: [12, 12] });
  });
}

export function plasterTexture(color = '#efe9df') {
  return cached('plaster' + color, () => {
    const [c, g] = canvas(256, 256);
    g.fillStyle = color; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * .05})`; g.fillRect(rnd() * 256, rnd() * 256, 2, 2); }
    return tex(c);
  });
}

export function woodTexture(base = '#8a5a34', dark = '#5e3a1f', planks = 8) {
  return cached('wood' + base + dark + planks, () => {
    const [c, g] = canvas(512, 512);
    const h = 512 / planks;
    for (let i = 0; i < planks; i++) {
      g.fillStyle = base; g.fillRect(0, i * h, 512, h);
      g.globalAlpha = .18 + rnd() * .2; g.fillStyle = dark; g.fillRect(0, i * h, 512, h); g.globalAlpha = 1;
      for (let k = 0; k < 40; k++) {
        g.strokeStyle = `rgba(40,20,8,${.08 + rnd() * .12})`; g.lineWidth = 1;
        const y = i * h + rnd() * h; g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x * .02 + k) * 2);
        g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, i * h, 512, 2);
    }
    return tex(c);
  });
}

export function brickTexture() {
  return cached('brick', () => {
    const [c, g] = canvas(512, 512);
    g.fillStyle = '#5a4436'; g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < 512; x += 64) {
      const s = rnd() * 30; g.fillStyle = `rgb(${150 + s},${104 + s * .6},${70 + s * .4})`; g.fillRect(x + 2, y + 2, 60, 28);
    }
    return tex(c);
  });
}

export function tileTexture(a = '#3a302c', b = '#2c2421') {
  return cached('tile' + a, () => {
    const [c, g] = canvas(256, 256);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); }
    g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
    return tex(c);
  });
}

export function stoneTexture() {
  return cached('stone', () => {
    const [c, g] = canvas(512, 512);
    g.fillStyle = '#6b5a4a'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 700; i++) {
      const s = 70 + rnd() * 50; g.fillStyle = `rgb(${s + 30},${s + 15},${s})`;
      g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 14 + rnd() * 26, 10 + rnd() * 16, rnd() * 3, 0, 6.28); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.stroke();
    }
    return tex(c);
  });
}

export function barrelTexture() {
  return cached('barrel', () => {
    const [c, g] = canvas(512, 256);
    for (let i = 0; i < 24; i++) {
      const s = rnd() * 30; g.fillStyle = `rgb(${120 + s},${70 + s * .6},${38 + s * .3})`;
      g.fillRect(i * 512 / 24, 0, 512 / 24, 256);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(i * 512 / 24, 0, 1.5, 256);
    }
    // iron hoops
    for (const y of [26, 70, 186, 230]) { g.fillStyle = '#2a2624'; g.fillRect(0, y - 7, 512, 14); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(0, y - 7, 512, 2); }
    // wine stain band
    g.fillStyle = 'rgba(110,10,30,.25)'; g.fillRect(0, 118, 512, 22);
    return overlayRealCrop(tex(c, { repeat: [1, 1] }), c, g, 'assets/photos/tunnel.jpg', { sx: 0.54, sy: 0.14, sw: 0.24, sh: 0.40, mirror: true });
  });
}

export function leafSprite() {
  return cached('leaf', () => {
    const [c, g] = canvas(128, 128);
    g.clearRect(0, 0, 128, 128);
    const cols = ['#5c9a38', '#79b64a', '#4a8530', '#9ccf62'];
    for (let i = 0; i < 26; i++) {
      g.fillStyle = cols[(rnd() * 4) | 0];
      const x = 16 + rnd() * 96, y = 16 + rnd() * 96, r = 10 + rnd() * 12;
      g.beginPath();
      for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; g.ellipse(x + Math.cos(a) * r * .45, y + Math.sin(a) * r * .45, r * .6, r * .35, a, 0, 6.28); }
      g.fill();
    }
    const t = tex(c, { repeat: [1, 1] }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  });
}

// Text on a transparent canvas (Korean works: it is just the browser's font)
export function textTexture(text, { font = '800 120px Pretendard Variable, Malgun Gothic, sans-serif', color = '#fff', stroke = null, strokeW = 8, pad = 20, bg = null, w = null, h = null, align = 'center', shadow = null } = {}) {
  const [c0, g0] = canvas(8, 8); g0.font = font;
  const m = g0.measureText(text);
  const size = parseInt(font.match(/(\d+)px/)[1], 10);
  const W = w || Math.ceil(m.width + pad * 2), H = h || Math.ceil(size * 1.35 + pad * 2);
  const [c, g] = canvas(W, H);
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); }
  g.font = font; g.textAlign = align; g.textBaseline = 'middle';
  const x = align === 'center' ? W / 2 : pad;
  if (shadow) { g.shadowColor = shadow; g.shadowBlur = 18; }
  if (stroke) { g.lineJoin = 'round'; g.strokeStyle = stroke; g.lineWidth = strokeW; g.strokeText(text, x, H / 2); }
  g.fillStyle = color; g.fillText(text, x, H / 2);
  const t = tex(c, { repeat: [1, 1] }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.userData.aspect = W / H;
  return t;
}

export function textPlane(text, height, opts = {}) {
  const t = textTexture(text, opts);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(height * t.userData.aspect, height),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  return m;
}

// A card with a title and lines: used for in-world signs
export function signTexture(title, lines = [], { w = 1024, h = 512, bg = '#2a0a14', fg = '#f7f1e8', accent = '#c9a45c' } = {}) {
  const [c, g] = canvas(w, h);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = accent; g.lineWidth = 10; g.strokeRect(18, 18, w - 36, h - 36);
  g.fillStyle = accent; g.font = '800 34px Pretendard Variable, Malgun Gothic, sans-serif'; g.textAlign = 'center';
  g.fillText('CHÂTEAU MANI · WINE KOREA', w / 2, 82);
  g.fillStyle = fg; g.font = `800 ${Math.min(96, (w - 100) / Math.max(4, title.length) * 1.6)}px Pretendard Variable, Malgun Gothic, sans-serif`;
  g.fillText(title, w / 2, 190);
  g.font = '600 44px Pretendard Variable, Malgun Gothic, sans-serif'; g.fillStyle = '#e8d8c8';
  lines.forEach((l, i) => g.fillText(l, w / 2, 280 + i * 62));
  const t = tex(c, { repeat: [1, 1] }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}

// Wine label: colored field + brand line; drawn so it wraps around the bottle front
export function labelTexture(wine) {
  return cached('label' + wine.id, () => {
    const [c, g] = canvas(512, 256);
    g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, 512, 256);
    // label occupies the front ~45% of the circumference
    const x0 = 140, x1 = 372;
    g.fillStyle = '#f6f1e6'; g.fillRect(x0, 0, x1 - x0, 256);
    g.fillStyle = wine.label; g.fillRect(x0, 0, x1 - x0, 120);
    // art motif
    g.globalAlpha = .9;
    if (wine.id === 'sweet_red') { g.fillStyle = '#c2185b'; heart(g, 256, 60, 34); }
    else if (wine.id === 'yuvino') { g.fillStyle = '#ffb400'; g.beginPath(); g.arc(256, 60, 34, 0, 6.28); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(256, 60); g.lineTo(256 + Math.cos(k * .785) * 34, 60 + Math.sin(k * .785) * 34); g.stroke(); } }
    else if (wine.id === 'dan_premium') { g.fillStyle = '#d4202a'; g.font = '900 86px serif'; g.textAlign = 'center'; g.fillText('丹', 256, 92); }
    else if (wine.id === 'icewine') { g.strokeStyle = '#fff'; g.lineWidth = 4; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(256, 60); g.lineTo(256 + Math.cos(k * 1.047) * 36, 60 + Math.sin(k * 1.047) * 36); g.stroke(); } }
    else if (wine.id === 'rodem_bridge') { const gr = g.createLinearGradient(0, 0, 0, 120); gr.addColorStop(0, '#ff7a8a'); gr.addColorStop(1, '#7a1530'); g.fillStyle = gr; g.fillRect(x0, 0, x1 - x0, 120); g.fillStyle = '#ffd1a8'; g.beginPath(); g.arc(256, 74, 30, Math.PI, 0); g.fill(); }
    else if (wine.id === 'nouveau') { for (let k = 0; k < 40; k++) { g.fillStyle = ['#9b59ff', '#ff5fd1', '#5f8bff'][k % 3]; g.fillRect(x0 + rnd() * 220, rnd() * 116, 10, 4); } }
    else if (wine.id === 'white') { for (let k = 0; k < 14; k++) { g.fillStyle = ['#7ed7c1', '#9ad86b', '#f7e36b', '#6bb8f7'][k % 4]; g.fillRect(x0 + rnd() * 200, rnd() * 100, 30, 18); } }
    else { g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 5; k++) g.fillRect(x0 + 20 + k * 42, 30 + (k % 2) * 30, 26, 50); }
    g.globalAlpha = 1;
    g.fillStyle = '#222'; g.fillRect(232, 140, 48, 14);
    g.fillStyle = '#333'; g.font = 'italic 700 24px Georgia, serif'; g.textAlign = 'center';
    g.fillText('Château Mani', 256, 186);
    g.font = '700 15px Pretendard Variable, sans-serif'; g.fillStyle = '#6a5a5a';
    g.fillText(wine.kind, 256, 214);
    const t = tex(c, { repeat: [1, 1] }); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const iw = img.naturalWidth, ih = img.naturalHeight;
      if (!iw || !ih) return;
      // Crop the real wine label from the center of the bottle product photo
      const sx = wine.id === 'nouveau' ? iw * 0.22 : iw * 0.36;
      const sy = wine.id === 'nouveau' ? ih * 0.28 : ih * 0.34;
      const sw = wine.id === 'nouveau' ? iw * 0.30 : iw * 0.28;
      const sh = wine.id === 'nouveau' ? ih * 0.46 : ih * 0.44;
      g.drawImage(img, sx, sy, sw, sh, x0, 0, x1 - x0, 256);
      t.needsUpdate = true;
    };
    img.src = `assets/photos/wine_${wine.id}.jpg`;
    return t;
  });
}
function heart(g, x, y, s) { g.beginPath(); g.moveTo(x, y + s * .6); g.bezierCurveTo(x - s * 1.2, y - s * .2, x - s * .5, y - s, x, y - s * .35); g.bezierCurveTo(x + s * .5, y - s, x + s * 1.2, y - s * .2, x, y + s * .6); g.fill(); }

// Train livery: purple → magenta → pink with the logo text (영동국악와인열차)
export function trainTexture(isLoco = false, carNo = 1) {
  return cached('train' + isLoco + carNo, () => {
    const [c, g] = canvas(1024, 256);
    const gr = g.createLinearGradient(0, 0, 1024, 0);
    gr.addColorStop(0, '#7b1a7a'); gr.addColorStop(.45, '#b0177a'); gr.addColorStop(.75, '#e0306f'); gr.addColorStop(1, '#f2a0bd');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
    g.fillStyle = 'rgba(255,255,255,.08)';
    for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(600 + i * 70, 128, 200 - i * 20, 260, .3, 0, 6.28); g.fill(); }
    g.fillStyle = '#e8c27a'; g.fillRect(0, 22, 1024, 4); g.fillRect(0, 226, 1024, 4);
    if (!isLoco) {
      g.fillStyle = 'rgba(20,10,20,.85)';
      for (let x = 70; x < 960; x += 120) g.fillRect(x, 70, 92, 70);
      g.fillStyle = 'rgba(255,240,200,.35)';
      for (let x = 70; x < 960; x += 120) g.fillRect(x, 70, 92, 8);
      g.fillStyle = '#fff'; g.font = '700 26px Pretendard Variable, sans-serif'; g.fillText(`${carNo}호차`, 30, 200);
    } else {
      g.strokeStyle = '#f5dca8'; g.lineWidth = 5; g.beginPath(); g.arc(260, 128, 62, 0, 6.28); g.stroke();
      g.fillStyle = '#f5dca8'; g.font = '800 40px Pretendard Variable, Malgun Gothic, sans-serif'; g.fillText('영동국악와인열차', 350, 120);
      g.font = '600 20px Georgia, serif'; g.fillText('YEONGDONG GUGAK & WINE TRAIN', 352, 156);
      g.font = '900 54px serif'; g.fillText('♪', 238, 146);
    }
    return tex(c, { repeat: [1, 1] });
  });
}

export function windowTexture(lit = false) {
  return cached('win' + lit, () => {
    const [c, g] = canvas(128, 192);
    g.fillStyle = '#f2efe8'; g.fillRect(0, 0, 128, 192);
    g.fillStyle = lit ? '#ffcf7a' : '#33404a';
    g.beginPath(); g.moveTo(14, 60); g.arc(64, 60, 50, Math.PI, 0); g.lineTo(114, 178); g.lineTo(14, 178); g.closePath(); g.fill();
    g.strokeStyle = '#f2efe8'; g.lineWidth = 7; g.beginPath(); g.moveTo(64, 10); g.lineTo(64, 178); g.moveTo(14, 96); g.lineTo(114, 96); g.stroke();
    if (!lit) { g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(20, 170); g.lineTo(60, 20); g.lineTo(76, 20); g.lineTo(36, 170); g.fill(); }
    const t = tex(c, { repeat: [1, 1] }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
  });
}

export function photoTexture(name) {
  return cached('photo' + name, () => {
    const t = new THREE.TextureLoader().load(`assets/photos/${name}.jpg`);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  });
}

