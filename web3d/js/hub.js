// The hub: whole Yeongdong site as one aerial scene (기획서 04 OVERVIEW)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { std, box, cyl, at, isMobile } from './world.js';
import * as T from './textures.js';

const rnd = T.rand;
function n2(x, z) { // cheap value noise
  const s = Math.sin(x * 0.013 + z * 0.007) * 0.5 + Math.sin(x * 0.031 - z * 0.023) * 0.3 + Math.sin(x * 0.071 + z * 0.057) * 0.2;
  return s;
}
export function heightAt(x, z) {
  const dx = x, dz = (z - 10) * (z < 10 ? 0.75 : 1.0); // hills come closer behind the château
  const d = Math.hypot(dx, dz);
  const k = THREE.MathUtils.smoothstep(d, 135, 330);
  return k * (38 + 70 * (0.5 + 0.5 * n2(x, z)) + 40 * Math.max(0, -z / 400));
}

export function buildHub(world) {
  const S = world.scene;
  const root = new THREE.Group(); root.name = 'hub'; S.add(root);
  const api = { root, tables: [], lamps: [], litWindows: [], updaters: [] };

  // ---------- terrain ----------
  {
    const size = 1800, seg = isMobile ? 120 : 180;
    const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2);
    const p = g.attributes.position, col = [];
    const cGrass = new THREE.Color('#8fbf5e'), cForest = new THREE.Color('#2f5a26'), cDeep = new THREE.Color('#244a20'), tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), h = heightAt(x, z); p.setY(i, h - 0.05);
      const k = THREE.MathUtils.smoothstep(h, 0.5, 12);
      tmp.copy(cGrass).lerp(cForest, k).lerp(cDeep, THREE.MathUtils.smoothstep(h, 40, 120) * .7);
      tmp.offsetHSL(0, 0, (rnd() - .5) * 0.04);
      col.push(tmp.r, tmp.g, tmp.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, map: T.forestTexture(), roughness: 1 }));
    m.material.map.repeat.set(60, 60);
    m.receiveShadow = true; root.add(m);

    // mowed lawn of the site, soft edge into the meadow
    const fadeC = document.createElement('canvas'); fadeC.width = fadeC.height = 256; const fg = fadeC.getContext('2d');
    const rg = fg.createRadialGradient(128, 128, 60, 128, 128, 128); rg.addColorStop(0, '#fff'); rg.addColorStop(.72, '#fff'); rg.addColorStop(1, '#000');
    fg.fillStyle = rg; fg.fillRect(0, 0, 256, 256);
    const lawn = new THREE.Mesh(new THREE.CircleGeometry(150, 64), new THREE.MeshStandardMaterial({ map: T.grassTexture(), roughness: 1, color: '#d8e6c4', alphaMap: new THREE.CanvasTexture(fadeC), transparent: true, depthWrite: false }));
    lawn.material.map.repeat.set(30, 30);
    lawn.rotation.x = -Math.PI / 2; lawn.position.y = 0.02; lawn.scale.set(1, 0.82, 1); lawn.position.z = 12; lawn.receiveShadow = true; root.add(lawn);

    // forest on the hills (instanced crowns)
    const crown = new THREE.IcosahedronGeometry(1, 1);
    const N = isMobile ? 2600 : 5200;
    const inst = new THREE.InstancedMesh(crown, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, flatShading: true }), N);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Color();
    let k = 0;
    for (let i = 0; i < N * 4 && k < N; i++) {
      const a = rnd() * Math.PI * 2, d = 150 + Math.pow(rnd(), .8) * 480;
      const x = Math.cos(a) * d, z = 10 + Math.sin(a) * d * (Math.sin(a) < 0 ? .8 : 1);
      const h = heightAt(x, z); if (h < 1.5) continue;
      const r = 2.6 + rnd() * 3.2;
      v.set(x, h + r * .5, z); s.set(r, r * (1.2 + rnd() * .6), r); q.setFromEuler(new THREE.Euler(0, rnd() * 6, 0));
      M.compose(v, q, s); inst.setMatrixAt(k, M);
      c.setHSL(0.24 + rnd() * .08, .38 + rnd() * .2, .1 + rnd() * .1); inst.setColorAt(k, c); k++;
    }
    inst.count = k; inst.castShadow = false; inst.receiveShadow = true; root.add(inst);
  }

  // ---------- plaza & paths ----------
  const asphalt = std('#b9b4aa', { roughness: .95 });
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(120, 10), asphalt); plaza.rotation.x = -Math.PI / 2; plaza.position.set(0, 0.05, -12); plaza.receiveShadow = true; root.add(plaza);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(8, 120), asphalt); road.rotation.x = -Math.PI / 2; road.position.set(-8, 0.04, 48); road.receiveShadow = true; root.add(road);

  // ---------- building 1: the château (본관·체험동) ----------
  const main = new THREE.Group(); main.position.set(0, 0, -25); root.add(main);
  const ivy = T.ivyTexture();
  const ivyMat = (rx, ry) => { const t = T.cloneTex(ivy, rx, ry); return new THREE.MeshStandardMaterial({ map: t, roughness: .95, bumpMap: t, bumpScale: 2 }); };
  const white = std('#efebe3', { map: T.plasterTexture() });
  const trim = std('#d9d4ca');
  const dark = std('#2a2a30', { roughness: .5, metalness: .3 });
  const roofMat = new THREE.MeshStandardMaterial({ map: T.roofTexture(), roughness: .85 }); roofMat.map.repeat.set(10, 3);

  // west wing: castle part with crenellations
  const west = box(38, 7.5, 16, ivyMat(6, 1.2)); at(west, -23, 3.75, 0); main.add(west);
  const parapet = box(38.4, 1.4, 16.4, trim); at(parapet, -23, 8.1, 0); main.add(parapet);
  for (let x = -41.5; x <= -4.5; x += 2.2) { const b = box(1.1, .9, .5, trim); at(b, x, 9.2, 8); main.add(b); }
  // east wing with pitched roof and dormers
  const east = box(50, 7, 16, ivyMat(8, 1.1)); at(east, 21, 3.5, 0); main.add(east);
  // real-photo front facade cladding (z=8.01, behind lit windows at z=8.04)
  const facadeM = new THREE.MeshStandardMaterial({ map: T.realFacadeTexture(), roughness: .92 });
  const facadePlane = new THREE.Mesh(new THREE.PlaneGeometry(88, 7.2), facadeM);
  facadePlane.position.set(2, 3.6, 8.01); facadePlane.receiveShadow = true; main.add(facadePlane);
  const roofShape = new THREE.Shape(); roofShape.moveTo(-9, 0); roofShape.lineTo(0, 5); roofShape.lineTo(9, 0); roofShape.lineTo(-9, 0);
  const roofG = new THREE.ExtrudeGeometry(roofShape, { depth: 51, bevelEnabled: false }); roofG.rotateY(Math.PI / 2); roofG.translate(-25.5, 0, 0);
  const roof = new THREE.Mesh(roofG, roofMat); roof.castShadow = roof.receiveShadow = true; at(roof, 21, 7, 0); main.add(roof);
  for (const dx of [6, 22, 38]) {
    const d = new THREE.Group(); at(d, dx, 8.6, 5.4);
    d.add(at(box(3.2, 2.4, 2.6, white), 0, 0, 0));
    const gs = new THREE.Shape(); gs.moveTo(-1.9, 0); gs.lineTo(0, 1.6); gs.lineTo(1.9, 0);
    const gg = new THREE.ExtrudeGeometry(gs, { depth: 2.9, bevelEnabled: false }); gg.translate(0, 0, -1.45);
    const gm = new THREE.Mesh(gg, roofMat); gm.position.y = 1.2; gm.castShadow = true; d.add(gm);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.5), new THREE.MeshStandardMaterial({ map: T.windowTexture(false), emissive: '#ffb04a', emissiveIntensity: 0, emissiveMap: T.windowTexture(true) }));
    w.position.set(0, -0.1, 1.31); d.add(w); api.litWindows.push(w.material);
    main.add(d);
  }
  // arched windows on the facade
  const winMat = new THREE.MeshStandardMaterial({ map: T.windowTexture(false), emissive: '#ffb04a', emissiveIntensity: 0, emissiveMap: T.windowTexture(true), roughness: .4 });
  api.litWindows.push(winMat);
  const winG = new THREE.PlaneGeometry(1.7, 2.4);
  for (let x = -38; x <= 44; x += 6.5) {
    if (x > -2 && x < 12) continue;
    for (const y of [2.2, 5.6]) { if (x < -6 && y < 3) continue; const w = new THREE.Mesh(winG, winMat); w.position.set(x, y, 8.04); main.add(w); }
  }
  // portico (ivy-covered entrance) with glass door
  const port = box(13, 5.4, 5, ivyMat(2.5, 1)); at(port, 5, 2.7, 10.4); main.add(port);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(4, 3.2), new THREE.MeshStandardMaterial({ color: '#1a2228', roughness: .1, metalness: .6, emissive: '#ffb050', emissiveIntensity: 0 }));
  door.position.set(5, 1.6, 12.92); main.add(door); api.litWindows.push(door.material);
  for (const x of [-0.6, 10.6]) { const p = cyl(.7, .8, 5.4, dark, 12); at(p, x, 2.7, 12.6); main.add(p); }
  // dome tower with the ChâteauMani band
  const tower = new THREE.Group(); at(tower, -14, 9, -1); main.add(tower);
  const bandTex = T.textTexture('ChâteauMani  ·  ChâteauMani  ·  ', { font: '700 92px Georgia, serif', color: '#3a3030', bg: '#f1ede4', w: 2048, h: 160 });
  bandTex.wrapS = THREE.RepeatWrapping;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 6, 40, 1, true), [new THREE.MeshStandardMaterial({ map: bandTex, roughness: .8, side: THREE.DoubleSide })]);
  drum.castShadow = true; drum.position.y = 3; tower.add(drum);
  tower.add(at(cyl(4.3, 4.3, .5, trim, 40), 0, 6.2, 0));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(4.3, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), std('#3a3c44', { roughness: .45, metalness: .4 }));
  dome.position.y = 6.4; dome.castShadow = true; tower.add(dome);
  tower.add(at(cyl(.5, .9, 1.4, std('#6a4a2a'), 16), 0, 11, 0));
  tower.add(at(new THREE.Mesh(new THREE.SphereGeometry(.7, 16, 12), std('#6a4a2a')), 0, 12, 0));
  tower.add(at(cyl(0, .12, 1.8, dark, 8), 0, 13.3, 0));
  // 와인코리아 roof letters (white plates on a frame, like the real sign)
  const sign = T.textPlane('와 인 코 리 아', 3.6, { font: '900 200px Pretendard Variable, Malgun Gothic, sans-serif', color: '#fbfbf7', stroke: '#2b2b2b', strokeW: 14 });
  sign.position.set(-14, 10.9, 7.6); main.add(sign);
  const signBack = sign.clone(); signBack.material = sign.material.clone(); signBack.material.color = new THREE.Color('#888'); signBack.position.z -= .25; main.add(signBack);
  api.signs = { main: sign, mainBack: signBack }; // exposed so other sites (e.g. WakeKorea 3D) can relabel the campus
  // turrets
  const turret = (x, z, r, h, ch) => { const t = new THREE.Group(); at(t, x, 0, z); t.add(at(cyl(r, r, h, white, 20), 0, h / 2, 0)); t.add(at(cyl(0, r * 1.25, ch, dark, 20), 0, h + ch / 2, 0)); main.add(t); return t; };
  turret(-1.8, 12.4, .9, 7.4, 3.2); turret(11.8, 12.4, .9, 7.4, 3.2); turret(-4.6, 7.4, 1.2, 10, 5.6);
  // west tower with the giant bottle on top
  const wt = new THREE.Group(); at(wt, -44, 0, -2); main.add(wt);
  wt.add(at(cyl(4, 4, 9, white, 32), 0, 4.5, 0));
  wt.add(at(new THREE.Mesh(new THREE.SphereGeometry(4.1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), std('#34363d', { roughness: .4, metalness: .4 })), 0, 9, 0));
  const bottleShape = [[0, 0], [1.6, 0], [1.7, .3], [1.7, 3.2], [1.1, 4.4], [.55, 5], [.5, 7], [.62, 7.2], [.6, 7.6], [0, 7.6]].map(p => new THREE.Vector2(p[0], p[1]));
  const bigBottle = new THREE.Mesh(new THREE.LatheGeometry(bottleShape, 32), std('#5a3a22', { roughness: .5 }));
  bigBottle.position.y = 12; bigBottle.castShadow = true; wt.add(bigBottle);
  // barrels & planters at the entrance
  const barrelG = barrelGeometry(.9, 1.4);
  const barrelM = new THREE.MeshStandardMaterial({ map: T.barrelTexture(), roughness: .7 });
  for (const x of [-4, 14]) { const b = new THREE.Mesh(barrelG, barrelM); b.rotation.z = Math.PI / 2; b.position.set(x, .9, 14); b.castShadow = true; main.add(b); }
  for (let x = -40; x <= 44; x += 9) { const p = planter(); p.position.set(x, 0, 15.5); main.add(p); }

  // ---------- footbath greenhouse (attached, east) ----------
  const gh = greenhouse(26, 10, 6); at(gh, 56, 0, -27); root.add(gh);

  // ---------- ivy frame sculpture on the lawn ----------
  const frame = new THREE.Group(); at(frame, -28, 0, 6, 0.08); root.add(frame);
  const fm = ivyMat(2, 1.4);
  frame.add(at(box(16, 2, 2, fm), 0, 11, 0), at(box(2, 12, 2, fm), -7, 6, 0), at(box(2, 12, 2, fm), 7, 6, 0), at(box(16, 1.5, 2, fm), 0, .75, 0));
  frame.add(at(box(17, .3, 3, std('#1f1f22')), 0, .15, 0));
  const pour = new THREE.Mesh(new THREE.TorusGeometry(4, .35, 10, 40, Math.PI * .8), std('#e8e2d2', { roughness: .4 }));
  pour.position.set(0, 4.5, 0); pour.rotation.z = .4; frame.add(pour);

  // ---------- building 2: stay & healing (스테이·힐링동) ----------
  const stay = new THREE.Group(); at(stay, -66, 0, 26, Math.PI / 2 * 0.9); root.add(stay);
  for (const [dz, i] of [[-10, 0], [12, 1]]) {
    const h = guestHouse(); h.position.set(0, 0, dz); stay.add(h);
    h.traverse(o => { if (o.material?.userData?.lit) api.litWindows.push(o.material); });
  }
  const sauna = box(8, 4, 8, std('#8a6a48', { map: T.woodTexture('#9a7048', '#5e3a1f', 10) })); at(sauna, 12, 2, 0); stay.add(sauna);
  const chim = cyl(.5, .5, 3, dark, 10); at(chim, 14, 5, 2); stay.add(chim);
  api.saunaSmokeAt = new THREE.Vector3();

  // ---------- building 3: academy (아카데미동) ----------
  const acad = new THREE.Group(); at(acad, 62, 0, 18, -Math.PI / 2 * 0.85); root.add(acad);
  {
    const brick = new THREE.MeshStandardMaterial({ map: T.brickTexture(), roughness: .9 }); brick.map.repeat.set(6, 2);
    acad.add(at(box(30, 9, 16, brick), 0, 4.5, 0));
    acad.add(at(box(31, .8, 17, trim), 0, 9.3, 0));
    const glass = new THREE.MeshStandardMaterial({ color: '#90b4c8', roughness: .08, metalness: .7, emissive: '#ffcb7a', emissiveIntensity: 0 });
    api.litWindows.push(glass);
    for (let x = -12; x <= 12; x += 4) { acad.add(at(new THREE.Mesh(new THREE.PlaneGeometry(3, 2.8), glass), x, 2.4, 8.02)); acad.add(at(new THREE.Mesh(new THREE.PlaneGeometry(3, 2.8), glass), x, 6.4, 8.02)); }
    const s = T.textPlane('WINE ACADEMY · 아카데미동', 1.2, { font: '800 90px Pretendard Variable, Malgun Gothic, sans-serif', color: '#f3e3c0' });
    s.position.set(0, 8.4, 8.1); acad.add(s); api.signs.academy = s;
    acad.add(at(box(8, 3.2, 3, std('#2a2a30')), 0, 1.6, 9.2));
  }

  // ---------- trees on the site ----------
  const treeSpots = [];
  for (let x = -50; x <= 50; x += 10) treeSpots.push([x + (rnd() - .5) * 3, 19 + rnd() * 2]);
  for (let i = 0; i < 40; i++) { const a = rnd() * 6.28, d = 95 + rnd() * 35; treeSpots.push([Math.cos(a) * d, 10 + Math.sin(a) * d * .8]); }
  const trees = trees2(treeSpots); root.add(trees);

  // ---------- garden tables (concept 4) ----------
  const garden = new THREE.Group(); at(garden, -26, 0, 42); root.add(garden);
  api.garden = garden;
  const umbrellaColors = ['#c8343c', '#f2efe6', '#c8343c', '#f2efe6', '#c8343c', '#f2efe6'];
  for (let i = 0; i < 6; i++) {
    const t = gardenTable(umbrellaColors[i]);
    t.position.set((i % 3) * 8 - 8, 0, Math.floor(i / 3) * 9 - 4.5);
    garden.add(t); api.tables.push(t);
  }
  // hedge + arch + white chairs for the wedding layout (hidden until asked)
  const wedding = new THREE.Group(); at(wedding, -26, 0, 68); wedding.visible = false; root.add(wedding); api.wedding = wedding;
  {
    const hedge = box(14, 6, 1.6, std('#2f5a24', { map: T.forestTexture() })); at(hedge, 0, 3, -6); wedding.add(hedge);
    const arch = new THREE.Mesh(new THREE.TorusGeometry(2.4, .18, 8, 30, Math.PI), std('#ffffff'));
    arch.position.set(0, 1.4, -4.6); wedding.add(arch);
    const flowers = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.28, 0), std('#ffffff'), 60);
    const M = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < 60; i++) { const a = i / 59 * Math.PI; M.makeTranslation(Math.cos(a) * 2.4, 1.4 + Math.sin(a) * 2.4, -4.6 + (rnd() - .5) * .3); flowers.setMatrixAt(i, M); flowers.setColorAt(i, c.set(i % 3 ? '#f7c6d4' : '#ffffff')); }
    wedding.add(flowers);
    const chairG = mergeGeometries([new THREE.BoxGeometry(.5, .06, .5).translate(0, .45, 0), new THREE.BoxGeometry(.5, .6, .06).translate(0, .78, -.22), new THREE.BoxGeometry(.05, .45, .05).translate(.2, .22, .2), new THREE.BoxGeometry(.05, .45, .05).translate(-.2, .22, .2), new THREE.BoxGeometry(.05, .45, .05).translate(.2, .22, -.2), new THREE.BoxGeometry(.05, .45, .05).translate(-.2, .22, -.2)]);
    const chairs = new THREE.InstancedMesh(chairG, std('#f6f6f2'), 80); let k = 0;
    for (let r = 0; r < 8; r++) for (let c2 = 0; c2 < 10; c2++) { const x = (c2 - 4.5) * .8 + (c2 >= 5 ? 1.2 : -1.2); M.makeTranslation(x, 0, r * 1.1); chairs.setMatrixAt(k++, M); }
    chairs.castShadow = true; wedding.add(chairs);
    for (const x of [-3, 3]) { const b = new THREE.Mesh(barrelG, barrelM); b.position.set(x, .7, -5); wedding.add(b); }
  }

  // ---------- vineyard (concept 4) ----------
  const vine = buildVineyard(); at(vine.group, 28, 0, 56); root.add(vine.group); api.vine = vine;

  // ---------- grapevine restaurant pavilion (concept 4) ----------
  {
    const rest = new THREE.Group(); at(rest, -44, 0, 52, 0.25); root.add(rest);
    const frameM = std('#e9e9e9', { metalness: .35, roughness: .4 });
    const glass = new THREE.MeshPhysicalMaterial({ color: '#eef7ff', roughness: .1, transmission: .5, transparent: true, opacity: .35, side: THREE.DoubleSide });
    rest.add(at(box(12, .12, 9, std('#8d7f72')), 0, .06, 0));
    for (const x of [-5.8, 0, 5.8]) for (const z of [-4.3, 4.3]) rest.add(at(box(.16, 3.6, .16, frameM), x, 1.8, z));
    rest.add(at(box(12, .25, 9, glass), 0, 3.65, 0));
    rest.add(at(box(11.4, .2, 8.4, ivyMat(3, 2)), 0, 3.45, 0));
    const rPhoto = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 3.3), new THREE.MeshBasicMaterial({ map: T.photoTexture('restaurant'), toneMapped: false, side: THREE.DoubleSide }));
    rPhoto.position.set(0, 1.75, -4.2); rest.add(rPhoto);
    const rSign = T.textPlane('포도 덩굴 레스토랑', .95, { font: '800 80px Pretendard Variable, Malgun Gothic, sans-serif', color: '#fff', stroke: '#2a0a14', strokeW: 10 });
    rSign.position.set(0, 4.3, 4.5); rest.add(rSign); api.signs.rest = rSign;
  }

  // ---------- rail line + 국악와인열차 (concept 5) ----------
  const rail = buildRail(root); api.rail = rail;

  // ---------- lamp posts (evening) ----------
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff3d0', emissive: '#ffbf66', emissiveIntensity: 0 });
  api.bulbMat = bulbMat;
  for (let x = -54; x <= 54; x += 12) {
    const l = new THREE.Group(); at(l, x, 0, -6);
    l.add(at(cyl(.08, .1, 4, dark, 8), 0, 2, 0));
    l.add(at(new THREE.Mesh(new THREE.SphereGeometry(.32, 12, 8), bulbMat), 0, 4.1, 0));
    root.add(l);
  }
  for (const t of api.tables) { const b = new THREE.Mesh(new THREE.SphereGeometry(.18, 10, 8), bulbMat); b.position.set(0, 2.1, 0); t.add(b); }
  const eveLights = [];
  for (const p of [[0, 6, -8], [-36, 4, 34], [5, 4, -12], [-62, 4, 26], [60, 4, 22]]) {
    const L = new THREE.PointLight('#ffb35a', 0, 40, 1.6); L.position.set(...p); root.add(L); eveLights.push(L);
  }
  api.setEvening = (on) => {
    api.litWindows.forEach(m => m.emissiveIntensity = on ? 1.15 : 0);
    bulbMat.emissiveIntensity = on ? 2.2 : 0;
    eveLights.forEach(L => L.intensity = on ? 95 : 0);
  };

  // ---------- pins (5 concepts) + camera views ----------
  api.pins = {
    1: new THREE.Vector3(-10, 25, -25),
    2: new THREE.Vector3(-66, 15, 26),
    3: new THREE.Vector3(62, 15, 18),
    4: new THREE.Vector3(4, 8, 50),
    5: rail.stationPos.clone().add(new THREE.Vector3(0, 9, 0)),
  };
  api.views = {
    hub: { pos: [88, 72, 162], target: [-6, 0, 22] },
    1: { pos: [28, 22, 40], target: [0, 6, -20] },
    2: { pos: [-28, 18, 52], target: [-66, 4, 26] },
    3: { pos: [10, 18, 56], target: [62, 5, 18] },
    4: { pos: [0, 28, 108], target: [2, 1, 50] },
    5: { pos: [rail.stationPos.x + 18, 18, rail.stationPos.z - 42], target: [rail.stationPos.x, 3, rail.stationPos.z] },
  };
  api.update = (dt, t) => { rail.update(dt, t); vine.update?.(dt, t); };
  return api;
}

// ---------------- pieces ----------------
export function barrelGeometry(r = .9, h = 1.4) {
  const pts = [];
  for (let i = 0; i <= 12; i++) { const y = i / 12; pts.push(new THREE.Vector2(r * (0.82 + 0.18 * Math.sin(Math.PI * y)), (y - .5) * h)); }
  const g = new THREE.LatheGeometry(pts, 28);
  const cap = new THREE.CircleGeometry(r * .82, 28); cap.rotateX(-Math.PI / 2);
  const top = cap.clone().translate(0, h / 2, 0), bot = cap.clone().rotateX(Math.PI).translate(0, -h / 2, 0);
  // lathe UV: u around, v along; caps reuse
  return mergeGeometries([g, top, bot]);
}

function planter() {
  const g = new THREE.Group();
  g.add(at(cyl(.7, .55, .8, std('#5a5048')), 0, .4, 0));
  const f = new THREE.Mesh(new THREE.IcosahedronGeometry(.8, 1), std('#4f8a34', { flatShading: true })); f.position.y = 1.2; f.scale.y = .7; f.castShadow = true; g.add(f);
  const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(.35, 0), std('#e2334a')); fl.position.set(.3, 1.6, .3); g.add(fl);
  return g;
}

function greenhouse(w, d, h) {
  const g = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: '#dff2ff', roughness: .1, metalness: 0, transmission: .6, transparent: true, opacity: .45, side: THREE.DoubleSide });
  const frameM = std('#e9e9e9', { metalness: .4, roughness: .4 });
  g.add(at(box(w, h, d, glass), 0, h / 2, 0));
  const rs = new THREE.Shape(); rs.moveTo(-d / 2, 0); rs.lineTo(0, 3); rs.lineTo(d / 2, 0);
  const rg = new THREE.ExtrudeGeometry(rs, { depth: w, bevelEnabled: false }); rg.rotateY(Math.PI / 2); rg.translate(-w / 2, h, 0);
  g.add(new THREE.Mesh(rg, glass));
  for (let x = -w / 2; x <= w / 2; x += 2.6) { g.add(at(box(.12, h, .12, frameM), x, h / 2, d / 2)); g.add(at(box(.12, h, .12, frameM), x, h / 2, -d / 2)); }
  // vine canopy visible through the glass
  const leaves = new THREE.Mesh(new THREE.BoxGeometry(w - 1, .6, d - 1), std('#5d9a3a', { map: T.forestTexture() })); leaves.position.y = h - .6; g.add(leaves);
  const s = T.textPlane('와인 족욕체험장', 1.1, { font: '800 90px Pretendard Variable, Malgun Gothic, sans-serif', color: '#ffffff', stroke: '#2a0a14', strokeW: 10 });
  s.position.set(0, h + 1.2, d / 2 + .3); g.add(s);
  return g;
}

export function guestHouse() {
  const g = new THREE.Group();
  const wall = std('#f1e6d2', { map: T.plasterTexture('#efe2cc') });
  const wood = std('#6b4a30', { map: T.woodTexture('#7a5232', '#4a2e18', 12) });
  const roofMat = new THREE.MeshStandardMaterial({ map: T.roofTexture(), roughness: .85 }); roofMat.map = roofMat.map.clone(); roofMat.map.needsUpdate = true; roofMat.map.repeat.set(5, 2);
  g.add(at(box(18, 7, 10, wall), 0, 3.5, 0));
  const rs = new THREE.Shape(); rs.moveTo(-6, 0); rs.lineTo(0, 4); rs.lineTo(6, 0);
  const rg = new THREE.ExtrudeGeometry(rs, { depth: 19.5, bevelEnabled: false }); rg.rotateY(Math.PI / 2); rg.translate(-9.75, 7, 0);
  const r = new THREE.Mesh(rg, roofMat); r.castShadow = true; g.add(r);
  const winM = new THREE.MeshStandardMaterial({ map: T.windowTexture(false), emissive: '#ffb04a', emissiveIntensity: 0, emissiveMap: T.windowTexture(true) }); winM.userData.lit = true;
  for (let x = -6; x <= 6; x += 4) for (const y of [2, 5.2]) g.add(at(new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2), winM), x, y, 5.02));
  g.add(at(box(16, .25, 1.6, wood), 0, 3.9, 5.8));
  for (let x = -8; x <= 8; x += 1) g.add(at(box(.08, 1, .08, wood), x, 4.5, 6.55));
  g.add(at(box(16, .1, .1, wood), 0, 5, 6.55));
  return g;
}

function trees2(spots) {
  const g = new THREE.Group();
  const trunkG = new THREE.CylinderGeometry(.15, .25, 3, 6).translate(0, 1.5, 0);
  const crownG = new THREE.IcosahedronGeometry(1.8, 1);
  const tr = new THREE.InstancedMesh(trunkG, std('#5a4030'), spots.length);
  const cr = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({ color: '#fff', roughness: .9, flatShading: true }), spots.length);
  const M = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  spots.forEach(([x, z], i) => {
    const k = .8 + rnd() * .6;
    M.compose(new THREE.Vector3(x, 0, z), q, s.set(k, k, k)); tr.setMatrixAt(i, M);
    M.compose(new THREE.Vector3(x, 3.6 * k, z), q, s.set(k, k * 1.15, k)); cr.setMatrixAt(i, M);
    cr.setColorAt(i, c.setHSL(.25 + rnd() * .05, .5, .32 + rnd() * .12));
  });
  tr.castShadow = cr.castShadow = true; g.add(tr, cr);
  return g;
}

export function gardenTable(umbrella) {
  const t = new THREE.Group();
  const wood = std('#8a5e3a', { map: T.woodTexture('#9a6a40', '#5e3a1f', 6) });
  t.add(at(cyl(1.2, 1.2, .1, wood, 24), 0, .78, 0));
  t.add(at(cyl(.08, .12, .78, std('#333'), 8), 0, .39, 0));
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + .4; const ch = at(box(.5, .5, .5, wood), Math.cos(a) * 1.7, .25, Math.sin(a) * 1.7); t.add(ch); }
  t.add(at(cyl(.04, .04, 2.6, std('#ddd'), 6), 0, 1.3, 0));
  const u = new THREE.Mesh(new THREE.ConeGeometry(2, .7, 8, 1, true), std(umbrella, { side: THREE.DoubleSide }));
  u.position.y = 2.75; u.castShadow = true; t.add(u);
  // the "다과" set appears on click
  const snack = new THREE.Group(); snack.visible = false; snack.name = 'snack'; t.add(snack);
  const glassM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: .05, transmission: .9, transparent: true, opacity: .6 });
  const wineM = std('#6a0a1e', { roughness: .2 });
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + .4;
    const gl = new THREE.Group(); at(gl, Math.cos(a) * .7, .83, Math.sin(a) * .7);
    gl.add(at(cyl(.06, .06, .02, glassM, 12), 0, 0, 0), at(cyl(.012, .012, .14, glassM, 6), 0, .08, 0), at(cyl(.08, .045, .14, glassM, 14), 0, .22, 0), at(cyl(.07, .045, .06, wineM, 14), 0, .19, 0));
    snack.add(gl);
  }
  const bottle = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.09, 0], [.09, .22], [.035, .3], [.03, .4], [0, .4]].map(p => new THREE.Vector2(...p)), 16), std('#2a0710', { roughness: .2 }));
  bottle.position.set(0, .83, 0); snack.add(bottle);
  const plate = at(cyl(.32, .3, .03, std('#ffffff'), 24), .35, .84, -.25); snack.add(plate);
  const cheese = new THREE.InstancedMesh(new THREE.BoxGeometry(.08, .06, .08), std('#f2c94c'), 6);
  const grapes = new THREE.InstancedMesh(new THREE.SphereGeometry(.035, 8, 6), std('#3a1550', { roughness: .3 }), 14);
  const M = new THREE.Matrix4();
  for (let i = 0; i < 6; i++) { M.makeTranslation(.35 + Math.cos(i) * .15, .89, -.25 + Math.sin(i) * .15); cheese.setMatrixAt(i, M); }
  for (let i = 0; i < 14; i++) { M.makeTranslation(.42 + (rnd() - .5) * .12, .88 + (i % 3) * .03, -.3 + (rnd() - .5) * .12); grapes.setMatrixAt(i, M); }
  snack.add(cheese, grapes);
  return t;
}

export function buildVineyard() {
  const group = new THREE.Group();
  const rows = 12, len = 56, gap = 3.2;
  const soil = new THREE.Mesh(new THREE.PlaneGeometry(len + 6, rows * gap + 4), new THREE.MeshStandardMaterial({ map: T.soilTexture(), roughness: 1 }));
  soil.rotation.x = -Math.PI / 2; soil.position.y = .03; soil.receiveShadow = true; group.add(soil);
  const postG = new THREE.CylinderGeometry(.06, .06, 1.9, 6).translate(0, .95, 0);
  const postsPer = 9;
  const posts = new THREE.InstancedMesh(postG, std('#7a5a3a'), rows * postsPer);
  const clumpG = new THREE.IcosahedronGeometry(1, 1);
  const per = 26;
  const leaves = new THREE.InstancedMesh(clumpG, new THREE.MeshStandardMaterial({ color: '#fff', roughness: .9, flatShading: true }), rows * per);
  const grapeG = new THREE.ConeGeometry(.22, .5, 8).rotateX(Math.PI);
  const grapes = new THREE.InstancedMesh(grapeG, std('#3a1450', { roughness: .35 }), rows * per * 2);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), v = new THREE.Vector3();
  let k = 0, g = 0, pk = 0;
  const base = [];
  for (let r = 0; r < rows; r++) {
    const z = (r - (rows - 1) / 2) * gap;
    for (let i = 0; i < postsPer; i++) { M.makeTranslation(-len / 2 + i * len / (postsPer - 1), 0, z); posts.setMatrixAt(pk++, M); }
    for (let i = 0; i < per; i++) {
      const x = -len / 2 + 1 + i * (len - 2) / (per - 1);
      base.push({ x, z, sx: .9 + rnd() * .3, sy: .55 + rnd() * .2 });
      for (let j = 0; j < 2; j++) { M.compose(v.set(x + (j - .5) * .9, .95, z + (j - .5) * .5), q, s.set(1, 1, 1)); grapes.setMatrixAt(g++, M); }
      k++;
    }
  }
  posts.castShadow = true; leaves.castShadow = true;
  group.add(posts, leaves, grapes);
  const wireG = new THREE.BoxGeometry(len, .02, .02);
  for (let r = 0; r < rows; r++) { const w = new THREE.Mesh(wireG, std('#999')); w.position.set(0, 1.7, (r - (rows - 1) / 2) * gap); group.add(w); }
  const sign = T.textPlane('샤토마니 포도밭', 1.6, { font: '800 100px Pretendard Variable, Malgun Gothic, sans-serif', color: '#fff', stroke: '#2a0a14', strokeW: 12 });
  sign.position.set(-len / 2 - 2, 2.4, rows * gap / 2 + 1); sign.rotation.y = .5; group.add(sign);

  const SEASONS = {
    spring: { leaf: '#9ccf62', scale: .45, grapes: false, grapeColor: '#6a9a3a', label: '봄 · 새순' },
    summer: { leaf: '#4f8f34', scale: 1, grapes: true, grapeColor: '#7aa848', label: '여름 · 초록 포도' },
    harvest: { leaf: '#3f7a2c', scale: 1.05, grapes: true, grapeColor: '#3a1450', label: '8월 · 포도따기' },
    autumn: { leaf: '#c98a2e', scale: .9, grapes: false, grapeColor: '#3a1450', label: '가을 · 단풍' },
    winter: { leaf: '#8a7a6a', scale: .0, grapes: false, grapeColor: '#3a1450', label: '겨울 · 휴면' },
  };
  const c = new THREE.Color();
  let target = SEASONS.harvest, cur = { scale: 1.05 };
  function apply(sc) {
    base.forEach((b, i) => {
      M.compose(v.set(b.x, 1.35, b.z), q, s.set(b.sx * Math.max(sc, .001), b.sy * Math.max(sc, .001), .55 * Math.max(sc, .001))); leaves.setMatrixAt(i, M);
      leaves.setColorAt(i, c.set(target.leaf).offsetHSL((rnd() - .5) * .03, 0, (rnd() - .5) * .06));
    });
    leaves.instanceMatrix.needsUpdate = true; if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
  }
  apply(1.05);
  grapes.material.color.set(target.grapeColor);
  return {
    group, SEASONS,
    setSeason(key) { target = SEASONS[key]; grapes.visible = target.grapes; grapes.material.color.set(target.grapeColor); },
    update(dt) { const d = target.scale - cur.scale; if (Math.abs(d) > .002) { cur.scale += d * Math.min(1, dt * 3); apply(cur.scale); } },
  };
}

function buildRail(root) {
  const pts = [[-700, 0, 190], [-360, 0, 150], [-160, 0, 118], [-40, 0, 108], [80, 0, 112], [220, 0, 130], [420, 0, 175], [720, 0, 230]];
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], heightAt(p[0], p[2]) + .3, p[2])), false, 'centripetal');
  const L = curve.getLength();
  // gravel bed + rails as ribbons
  const bed = ribbon(curve, 4.2, .1, 400, std('#8d8478', { roughness: 1 })); root.add(bed);
  const railM = std('#6a6a6a', { metalness: .8, roughness: .3 });
  for (const off of [-.75, .75]) root.add(ribbon(curve, .16, .32, 400, railM, off));
  const sleepers = new THREE.InstancedMesh(new THREE.BoxGeometry(2.6, .14, .3), std('#5a4636'), 900);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 900; i++) {
    const u = i / 899, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(t.x, 0, t.z).normalize());
    M.compose(p.clone().setY(p.y + .18), q, new THREE.Vector3(1, 1, 1)); sleepers.setMatrixAt(i, M);
  }
  sleepers.receiveShadow = true; root.add(sleepers);
  // station
  const uStation = 0.47;
  const sp = curve.getPointAt(uStation), st = curve.getTangentAt(uStation);
  const station = new THREE.Group(); station.position.copy(sp); station.rotation.y = Math.atan2(st.x, st.z) - Math.PI / 2; root.add(station);
  const plat = box(60, 1, 5, std('#c9c3b8')); at(plat, 0, .5, -4.6); station.add(plat);
  for (let x = -24; x <= 24; x += 8) station.add(at(cyl(.12, .12, 4, std('#5c1a2b'), 8), x, 3, -5.6));
  station.add(at(box(54, .3, 4, std('#5c1a2b')), 0, 5, -4.8));
  const sign = T.textPlane('국악와인열차 · 와인코리아', 1.5, { font: '800 100px Pretendard Variable, Malgun Gothic, sans-serif', color: '#ffe8b0', bg: '#5c1a2b', pad: 30 });
  sign.material.side = THREE.FrontSide;
  sign.position.set(0, 6.1, -4.75); station.add(sign);
  const signB = sign.clone(); signB.rotation.y = Math.PI; signB.position.z = -4.85; station.add(signB);

  // train: locomotive + 6 cars, follows the curve
  const train = new THREE.Group(); root.add(train);
  const cars = [];
  const carLen = 20, gapLen = 1.2;
  const roofM = std('#2a2a2e', { roughness: .5 });
  for (let i = 0; i < 7; i++) {
    const isLoco = i === 0;
    const car = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(carLen, 3.6, 3.1, 4, .5), [
      std('#9a1a6e'), std('#9a1a6e'), roofM, std('#222'),
      new THREE.MeshStandardMaterial({ map: T.trainTexture(isLoco, i), roughness: .35, metalness: .2 }),
      new THREE.MeshStandardMaterial({ map: T.trainTexture(isLoco, i), roughness: .35, metalness: .2 }),
    ]);
    // RoundedBox groups: +x,-x,+y,-y,+z,-z — rotate so length runs along local z
    body.rotation.y = Math.PI / 2;
    body.position.y = 2.6; body.castShadow = true; car.add(body);
    const under = box(carLen - 2, .9, 2.6, std('#1d1d20')); under.position.y = .75; car.add(under);
    for (const z of [-carLen / 2 + 3, carLen / 2 - 3]) for (const x of [-1, 1]) { const w = cyl(.5, .5, .25, std('#111'), 14); w.rotation.z = Math.PI / 2; w.position.set(x * 1.1, .55, z); car.add(w); }
    if (isLoco) { const nose = box(2.9, 2.2, 1.2, std('#8a1a6a')); nose.position.set(0, 1.9, carLen / 2 + .4); car.add(nose); const lamp = new THREE.Mesh(new THREE.SphereGeometry(.25, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff2c0', emissiveIntensity: 2 })); lamp.position.set(0, 2.4, carLen / 2 + 1.05); car.add(lamp); }
    train.add(car); cars.push(car);
  }
  const trainLen = 7 * (carLen + gapLen);
  const state = { s: uStation * L, target: uStation * L, speed: 0, running: false, onArrive: null };
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  function place() {
    cars.forEach((car, i) => {
      const s = state.s - i * (carLen + gapLen) - carLen / 2;
      const u = THREE.MathUtils.clamp(s / L, 0, 1);
      const sf = THREE.MathUtils.clamp((s + carLen * .4) / L, 0, 1), sb = THREE.MathUtils.clamp((s - carLen * .4) / L, 0, 1);
      curve.getPointAt(sf, tmp); curve.getPointAt(sb, tmp2);
      car.position.copy(curve.getPointAt(u)); car.position.y += .3;
      car.rotation.y = Math.atan2(tmp.x - tmp2.x, tmp.z - tmp2.z);
    });
  }
  // park so that the locomotive sits at the station end
  state.s = uStation * L + trainLen / 2; state.target = state.s; place();
  const api = {
    curve, train, cars, stationPos: sp.clone(), L, uStation, signs: [sign, signB],
    leadPos: () => cars[0].getWorldPosition(new THREE.Vector3()),
    leadDir: () => new THREE.Vector3(0, 0, 1).applyQuaternion(cars[0].quaternion),
    // run from far west to the station (기획서: 노선도 → 출발 애니 → 도착)
    arrive(dur = 14) {
      return new Promise(res => {
        state.from = 0.06 * L + trainLen; state.to = uStation * L + trainLen / 2; state.k = 0; state.dur = dur; state.running = true; state.res = res;
      });
    },
    update(dt) {
      if (!state.running) return;
      state.k = Math.min(1, state.k + dt / state.dur);
      const e = 1 - Math.pow(1 - state.k, 2.2); // decelerate into the station
      state.s = THREE.MathUtils.lerp(state.from, state.to, e); place();
      if (state.k >= 1) { state.running = false; state.res?.(); }
    },
  };
  return api;
}

function ribbon(curve, width, y, seg, mat, offset = 0) {
  const pos = [], idx = [];
  const up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const u = i / seg, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    side.crossVectors(t, up).normalize();
    const a = p.clone().addScaledVector(side, offset - width / 2), b = p.clone().addScaledVector(side, offset + width / 2);
    pos.push(a.x, p.y + y, a.z, b.x, p.y + y, b.z);
    if (i < seg) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m;
}

