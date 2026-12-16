// Stylised people for the WakeKorea campus: walkers on garden paths, guests at tea tables, footbath and lecture seats.
// Real human proportions, jointed limbs (hip/knee/shoulder/elbow), soft walk cycle and small idle motions.
import * as THREE from 'three';

const SKIN = ['#f1c9a5', '#e7b48f', '#d9a27c', '#f4d2b4', '#c98f6a'];
const HAIR = ['#1c1410', '#2b1d14', '#4a3020', '#6b4a2e', '#111111', '#8a6a4a'];
const TOPS = ['#f4f1ea', '#c41230', '#2f4a6e', '#7a8f5a', '#3d6b8f', '#5b3a70', '#8c2f39', '#24343f', '#f2a7b8', '#ffffff', '#1f5f4a'];
const BOTTOMS = ['#2a2a30', '#3b4a63', '#6b5a48', '#e9e2d4', '#1d1d1f', '#5c1a2b'];
const geoCache = {};
const G = (k, f) => geoCache[k] || (geoCache[k] = f());
const matCache = {};
const M = (c, o = {}) => { const k = c + JSON.stringify(o); return matCache[k] || (matCache[k] = new THREE.MeshStandardMaterial({ color: c, roughness: .75, ...o })); };
let seed = 7;
const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(r() * a.length)];

function limb(len, rad, mat) {
  const m = new THREE.Mesh(G(`cap${len}${rad}`, () => new THREE.CapsuleGeometry(rad, len - rad * 2, 4, 10)), mat);
  m.position.y = -len / 2; m.castShadow = true; return m;
}

// returns { group, joints, setPose(name,t), update(dt,t) }
export function makePerson(opt = {}) {
  const female = opt.female ?? r() < .5;
  const skin = M(opt.skin || pick(SKIN));
  const top = M(opt.top || pick(TOPS), { roughness: .85 });
  const bottom = M(opt.bottom || pick(BOTTOMS), { roughness: .85 });
  const hairM = M(opt.hair || pick(HAIR), { roughness: .6 });
  const shoe = M('#1b1715', { roughness: .5 });
  const s = opt.scale ?? (female ? .95 : 1.02) * (.96 + r() * .08);
  const g = new THREE.Group(); const body = new THREE.Group(); body.scale.setScalar(s); g.add(body);
  const hipY = .9;
  // pelvis + torso + head
  const pelvis = new THREE.Mesh(G('pelvis', () => new THREE.CapsuleGeometry(.13, .08, 4, 10)), bottom); pelvis.rotation.z = Math.PI / 2; pelvis.position.y = hipY + .02; pelvis.scale.set(1, 1.15, .8); body.add(pelvis);
  const torso = new THREE.Mesh(G(`torso${female}`, () => new THREE.CapsuleGeometry(female ? .14 : .16, .3, 4, 12)), top);
  torso.position.y = hipY + .3; torso.scale.set(1.1, 1, .72); torso.castShadow = true; body.add(torso);
  if (female && r() < .55) { // skirt / dress hem
    const sk = new THREE.Mesh(G('skirt', () => new THREE.CylinderGeometry(.16, .26, .42, 16, 1, true)), bottom); sk.position.y = hipY - .14; sk.material.side = THREE.DoubleSide; body.add(sk);
  }
  const neck = new THREE.Mesh(G('neck', () => new THREE.CylinderGeometry(.045, .05, .08, 10)), skin); neck.position.y = hipY + .56; body.add(neck);
  const head = new THREE.Group(); head.position.y = hipY + .7; body.add(head);
  const skull = new THREE.Mesh(G('head', () => new THREE.SphereGeometry(.105, 20, 16)), skin); skull.scale.set(.92, 1.06, 1); skull.castShadow = true; head.add(skull);
  const hair = new THREE.Mesh(G('hair', () => new THREE.SphereGeometry(.112, 20, 14, 0, Math.PI * 2, 0, Math.PI * .58)), hairM); hair.position.set(0, .015, -.01); hair.rotation.x = -.25; head.add(hair);
  if (female) { const back = new THREE.Mesh(G('hairBack', () => new THREE.CapsuleGeometry(.085, .16, 4, 10)), hairM); back.position.set(0, -.08, -.06); back.scale.set(1.1, 1, .6); head.add(back); }
  // eyes (tiny) so faces read at a distance
  for (const x of [-.035, .035]) { const e = new THREE.Mesh(G('eye', () => new THREE.SphereGeometry(.011, 8, 6)), M('#1a1210')); e.position.set(x, .01, .095); head.add(e); }
  // limbs
  const J = {};
  const mkLeg = side => {
    const hip = new THREE.Group(); hip.position.set(side * .085, hipY, 0); body.add(hip);
    hip.add(limb(.46, .068, bottom));
    const knee = new THREE.Group(); knee.position.y = -.44; hip.add(knee);
    knee.add(limb(.44, .055, bottom));
    const foot = new THREE.Mesh(G('foot', () => new THREE.BoxGeometry(.09, .06, .22)), shoe); foot.position.set(0, -.43, .05); knee.add(foot);
    return { hip, knee };
  };
  const mkArm = side => {
    const sh = new THREE.Group(); sh.position.set(side * (female ? .175 : .2), hipY + .47, 0); body.add(sh);
    sh.add(limb(.29, .048, top));
    const el = new THREE.Group(); el.position.y = -.28; sh.add(el);
    el.add(limb(.27, .04, skin));
    const hand = new THREE.Mesh(G('hand', () => new THREE.SphereGeometry(.042, 10, 8)), skin); hand.position.y = -.28; el.add(hand);
    return { sh, el, hand };
  };
  const L = mkLeg(-1), R = mkLeg(1), LA = mkArm(-1), RA = mkArm(1);
  Object.assign(J, { hipL: L.hip, kneeL: L.knee, hipR: R.hip, kneeR: R.knee, shL: LA.sh, elL: LA.el, shR: RA.sh, elR: RA.el, handR: RA.hand, head, body, torso });
  LA.sh.rotation.z = .08; RA.sh.rotation.z = -.08;

  const p = { pose: opt.pose || 'stand', phase: r() * 6.28, speed: 1, sipT: r() * 8 };
  const api = {
    group: g, joints: J, female, state: p,
    setPose(name) { p.pose = name; return api; },
    // seated height offset so the hips rest on a seat of height h
    sitAt(h = .45) { p.pose = 'sit'; body.position.y = (h - hipY) * s; return api; },
    holdCup(cupMat) {
      const cup = new THREE.Mesh(G('cup', () => new THREE.CylinderGeometry(.035, .028, .07, 12)), cupMat || M('#ffffff', { roughness: .3 }));
      cup.position.set(0, -.03, .03); RA.hand.add(cup); api.cup = cup; return api;
    },
    update(dt, t) {
      const ph = p.phase;
      if (p.pose === 'walk') {
        p.phase += dt * 5.4 * p.speed;
        const sw = Math.sin(p.phase), sw2 = Math.sin(p.phase + Math.PI);
        J.hipL.rotation.x = sw * .42; J.hipR.rotation.x = sw2 * .42;
        J.kneeL.rotation.x = Math.max(0, -Math.cos(p.phase)) * .7; J.kneeR.rotation.x = Math.max(0, Math.cos(p.phase)) * .7;
        J.shL.rotation.x = sw2 * .32; J.shR.rotation.x = sw * .32; J.elL.rotation.x = -.25; J.elR.rotation.x = -.25;
        body.position.y = Math.abs(Math.cos(p.phase)) * .025 * s; J.torso.rotation.y = sw * .05; J.head.rotation.y = -sw * .04;
      } else if (p.pose === 'sit' || p.pose === 'bath') {
        J.hipL.rotation.x = J.hipR.rotation.x = -1.5; J.kneeL.rotation.x = J.kneeR.rotation.x = p.pose === 'bath' ? 1.35 : 1.5;
        J.shL.rotation.x = -.35; J.elL.rotation.x = -.9;
        // slow sip: lift cup to the mouth every ~8s
        p.sipT += dt; const k = p.sipT % 8.5; const lift = k < 1.4 ? Math.sin(k / 1.4 * Math.PI) : 0;
        J.shR.rotation.x = -.45 - lift * .9; J.elR.rotation.x = -1.1 - lift * .9;
        J.head.rotation.x = Math.sin(t * .6 + ph) * .05 + (api.cup ? -lift * .12 : 0); J.head.rotation.y = Math.sin(t * .35 + ph) * .25;
        J.torso.rotation.x = .04;
      } else if (p.pose === 'listen') { // seated audience, hands on desk
        J.hipL.rotation.x = J.hipR.rotation.x = -1.5; J.kneeL.rotation.x = J.kneeR.rotation.x = 1.5;
        J.shL.rotation.x = J.shR.rotation.x = -.6; J.elL.rotation.x = J.elR.rotation.x = -.8;
        J.head.rotation.x = Math.sin(t * .8 + ph) * .04 - .05; J.head.rotation.y = Math.sin(t * .3 + ph) * .1;
      } else if (p.pose === 'present') { // speaker: talking hand gestures
        J.shR.rotation.x = -.7 + Math.sin(t * 1.6 + ph) * .35; J.elR.rotation.x = -.9 + Math.sin(t * 2.1) * .2; J.shR.rotation.z = -.25;
        J.shL.rotation.x = -.3 + Math.sin(t * 1.2 + 1) * .15; J.elL.rotation.x = -.6;
        J.head.rotation.y = Math.sin(t * .5 + ph) * .35; body.rotation.y = Math.sin(t * .25) * .12;
      } else { // stand / browse: weight shift + look around
        J.hipL.rotation.x = J.hipR.rotation.x = 0; J.kneeL.rotation.x = J.kneeR.rotation.x = 0;
        J.shL.rotation.x = Math.sin(t * .5 + ph) * .04; J.shR.rotation.x = p.pose === 'browse' ? -.55 + Math.sin(t * .7 + ph) * .1 : Math.sin(t * .5 + ph + 1) * .04;
        J.elR.rotation.x = p.pose === 'browse' ? -.9 : -.1; J.elL.rotation.x = -.1;
        J.head.rotation.y = Math.sin(t * .4 + ph) * .4; J.head.rotation.x = p.pose === 'browse' ? -.12 : 0;
        body.position.x = Math.sin(t * .6 + ph) * .01;
      }
    },
  };
  api.update(0, 0);
  return api;
}

// a person strolling around a closed path (CatmullRom), facing the walking direction
export function makeWalker(points, opt = {}) {
  const person = makePerson({ ...opt, pose: 'walk' });
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal');
  const L = curve.getLength(); let u = opt.u ?? r();
  const v = opt.speed ?? (.7 + r() * .35); person.state.speed = v / 1.0;
  const tmp = new THREE.Vector3();
  const api = {
    group: person.group, person,
    update(dt, t) {
      dt = Math.max(0, dt || 0); // first rAF frame can report a negative delta
      u = ((u + dt * v / L) % 1 + 1) % 1;
      const p = curve.getPointAt(u), tg = curve.getTangentAt(u, tmp);
      person.group.position.set(p.x, opt.y || 0, p.z);
      person.group.rotation.y = Math.atan2(tg.x, tg.z);
      person.update(dt, t);
    },
  };
  api.update(0, 0);
  return api;
}

// seat several guests around a table centre (x,z) at radius rad, facing inward, holding tea
export function seatAround(group, cx, cz, n, rad, seatH = .45, opt = {}) {
  const list = [];
  const cupM = M('#fffaf2', { roughness: .25 });
  for (let i = 0; i < n; i++) {
    const a = (opt.start ?? 0) + i / (opt.slots ?? n) * Math.PI * 2;
    const p = makePerson(opt.person || {}).sitAt(seatH);
    if (opt.tea !== false) p.holdCup(cupM);
    p.group.position.set(cx + Math.cos(a) * rad, opt.y || 0, cz + Math.sin(a) * rad);
    p.group.rotation.y = Math.atan2(cx - p.group.position.x, cz - p.group.position.z);
    group.add(p.group); list.push(p);
  }
  return list;
}

// small rising steam puff for teacups / baths
export function steam(group, x, y, z, n = 3, color = '#ffffff') {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const tex = new THREE.CanvasTexture(c);
  const puffs = [];
  for (let i = 0; i < n; i++) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity: .3, depthWrite: false }));
    s.scale.setScalar(.18); s.userData.ph = i / n; group.add(s); puffs.push(s);
  }
  return (dt, t) => puffs.forEach(s => { const k = (t * .35 + s.userData.ph) % 1; s.position.set(x + Math.sin(t + k * 6) * .02, y + k * .35, z); s.material.opacity = .35 * (1 - k); s.scale.setScalar(.12 + k * .2); });
}

