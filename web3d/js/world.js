// Renderer, camera, sky, light, day/evening, camera fly-to, picking, post-processing.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { realBackdropTexture } from './textures.js';

export const isMobile = matchMedia('(max-width: 900px)').matches || /Mobi|Android/i.test(navigator.userAgent);
export const FILM = !!(window.__FILM__ || new URLSearchParams(location.search).has('film'));

export class World {
  constructor(el) {
    this.el = el;
    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: FILM });
    r.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 2));
    r.setSize(innerWidth, innerHeight);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.0;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(r.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 3000);
    this.camera.position.set(160, 120, 210);

    const pm = new THREE.PMREMGenerator(r);
    this.envRoom = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envRoom;
    this.scene.environmentIntensity = 0.55;

    this.controls = new OrbitControls(this.camera, r.domElement);
    this.controls.enableDamping = true; this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.minDistance = 4; this.controls.maxDistance = 420;
    this.controls.target.set(0, 0, 10);
    this.controls.zoomToCursor = true;

    this._sky();
    this._lights();

    // post: bloom only in the evening and in dark interiors
    this.composer = new EffectComposer(r);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.28, 0.5, 0.92);
    this.bloom.enabled = false;
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.updaters = new Set();
    this.clickables = [];
    this.hoverables = [];
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.time = 0;
    this.fly = null;
    this.evening = false;

    addEventListener('resize', () => this.resize());
    this._pointer();
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.camera.fov = w < h ? 58 : 42;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h); this.composer.setSize(w, h);
  }

  _sky() {
    const geo = new THREE.SphereGeometry(1500, 32, 16);
    this.skyUniforms = {
      top: { value: new THREE.Color('#4f8fd8') }, mid: { value: new THREE.Color('#a9d0f0') }, bottom: { value: new THREE.Color('#e8f1f4') },
      sunDir: { value: new THREE.Vector3(0.5, 0.6, 0.4).normalize() }, sunColor: { value: new THREE.Color('#fff6dd') }, time: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: this.skyUniforms,
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform vec3 top,mid,bottom,sunDir,sunColor; uniform float time; varying vec3 vP;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p*=2.03;a*=.5;}return v;}
        void main(){ float y=vP.y; vec3 c = y>0.15 ? mix(mid,top,smoothstep(.15,.75,y)) : mix(bottom,mid,smoothstep(-.05,.15,y));
          float s = max(dot(vP,sunDir),0.); c += sunColor*pow(s,600.)*3. + sunColor*pow(s,8.)*.25;
          if(y>0.02){ vec2 uv = vP.xz/(y+.25)*1.6 + vec2(time*.004,0.); float cl = smoothstep(.5,.85,fbm(uv)); c = mix(c, mix(vec3(1.),sunColor,.25)*(.85+.15*s), cl*.75*smoothstep(.02,.2,y)); }
          gl_FragColor = vec4(c,1.); }`,
    });
    this.sky = new THREE.Mesh(geo, mat);
    this.sky.renderOrder = -1;
    this.scene.add(this.sky);
    // 360° real-photo Yeongdong mountain & cloud horizon ring
    const alphaC = document.createElement('canvas'); alphaC.width = 4; alphaC.height = 256;
    const ag = alphaC.getContext('2d');
    const agr = ag.createLinearGradient(0, 0, 0, 256);
    agr.addColorStop(0, '#000'); agr.addColorStop(0.28, '#aaa'); agr.addColorStop(0.55, '#fff'); agr.addColorStop(1, '#fff');
    ag.fillStyle = agr; ag.fillRect(0, 0, 4, 256);
    const horizonGeo = new THREE.CylinderGeometry(1180, 1180, 440, 64, 1, true);
    const horizonMat = new THREE.MeshBasicMaterial({
      map: realBackdropTexture(),
      alphaMap: new THREE.CanvasTexture(alphaC),
      side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, color: '#ffffff',
    });
    this.horizon = new THREE.Mesh(horizonGeo, horizonMat);
    this.horizon.position.y = 135;
    this.horizon.renderOrder = -1;
    this.scene.add(this.horizon);
    this.scene.fog = new THREE.Fog('#cfe2ee', 260, 1100);
  }

  _lights() {
    this.hemi = new THREE.HemisphereLight('#dff0ff', '#4a5a2a', 1.15);
    this.scene.add(this.hemi);
    const s = this.sun = new THREE.DirectionalLight('#fff3dc', 2.6);
    s.position.set(120, 160, 90);
    s.castShadow = true;
    s.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
    const sc = s.shadow.camera; sc.left = -150; sc.right = 150; sc.top = 150; sc.bottom = -150; sc.near = 10; sc.far = 500;
    s.shadow.bias = -0.0004; s.shadow.normalBias = 0.6;
    this.scene.add(s, s.target);
  }

  // Day ↔ evening (기획서: 정원 테이블 낮/저녁 뷰)
  setEvening(on) {
    this.evening = on;
    const u = this.skyUniforms;
    if (on) {
      u.top.value.set('#1b1f4a'); u.mid.value.set('#c4637a'); u.bottom.value.set('#f6b07a'); u.sunColor.value.set('#ffb070');
      u.sunDir.value.set(0.7, 0.06, 0.3).normalize();
      this.sun.color.set('#ff9c5a'); this.sun.intensity = 1.1; this.sun.position.set(220, 30, 90);
      this.hemi.color.set('#7a86c8'); this.hemi.groundColor.set('#3a2420'); this.hemi.intensity = 0.55;
      this.scene.fog?.color.set('#6f5466'); this.renderer.toneMappingExposure = 1.05;
      if (this.horizon) this.horizon.material.color.set('#8f6374');
    } else {
      u.top.value.set('#4f8fd8'); u.mid.value.set('#a9d0f0'); u.bottom.value.set('#e8f1f4'); u.sunColor.value.set('#fff6dd');
      u.sunDir.value.set(0.5, 0.6, 0.4).normalize();
      this.sun.color.set('#fff3dc'); this.sun.intensity = 2.6; this.sun.position.set(120, 160, 90);
      this.hemi.color.set('#dff0ff'); this.hemi.groundColor.set('#4a5a2a'); this.hemi.intensity = 1.15;
      this.scene.fog?.color.set('#cfe2ee'); this.renderer.toneMappingExposure = 1.0;
      if (this.horizon) this.horizon.material.color.set('#ffffff');
    }
    this.bloom.enabled = on && !isMobile;
    this.onEvening?.(on);
  }

  // Smooth camera move: position + target, ease in-out
  flyTo(pos, target, dur = 2.2, opts = {}) {
    const c = this.camera, t = this.controls.target;
    return new Promise(res => {
      this.fly = {
        p0: c.position.clone(), t0: t.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...target),
        k: 0, dur: FILM ? dur : dur, arc: opts.arc ?? 0.25, res,
      };
    });
  }
  jumpTo(pos, target) { this.fly = null; this.camera.position.set(...pos); this.controls.target.set(...target); this.controls.update(); }

  _pointer() {
    const dom = this.renderer.domElement;
    let down = null;
    dom.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    dom.addEventListener('pointerup', e => {
      if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
      const hit = this.pick(e);
      if (hit) hit.object.userData.onClick?.(hit);
      else this.onEmptyClick?.(e);
    });
    dom.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const hit = this.pick(e, this.hoverables.length ? this.hoverables : this.clickables);
      dom.style.cursor = hit && hit.object.userData.onClick ? 'pointer' : '';
      if (this._hover !== hit?.object) { this._hover?.userData.onHover?.(false); this._hover = hit?.object; this._hover?.userData.onHover?.(true); }
    });
  }
  pick(e, list = this.clickables) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const vis = list.filter(o => isVisible(o));
    const hits = this.raycaster.intersectObjects(vis, true);
    for (const h of hits) { let o = h.object; while (o && !o.userData.onClick) o = o.parent; if (o) return { ...h, object: o }; }
    return null;
  }
  clickable(obj, fn, hover) { obj.userData.onClick = fn; if (hover) obj.userData.onHover = hover; this.clickables.push(obj); return obj; }

  start() {
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      this.step(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  step(dt) {
    this.time += dt;
    this.skyUniforms.time.value = this.time;
    if (this.fly) {
      const f = this.fly; f.k = Math.min(1, f.k + dt / f.dur);
      const e = f.k < .5 ? 4 * f.k ** 3 : 1 - (-2 * f.k + 2) ** 3 / 2;
      this.camera.position.lerpVectors(f.p0, f.p1, e);
      const lift = Math.sin(Math.PI * e) * f.p0.distanceTo(f.p1) * f.arc;
      this.camera.position.y += lift;
      this.controls.target.lerpVectors(f.t0, f.t1, e);
      if (f.k >= 1) { this.fly = null; f.res(); }
    }
    for (const u of this.updaters) u(dt, this.time);
    if (this.controls.enabled) this.controls.update();
    this.sky.position.copy(this.camera.position);
    if (this.bloom.enabled) this.composer.render(); else this.renderer.render(this.scene, this.camera);
  }
}

function isVisible(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }

// --- small geometry helpers shared by hub and interiors ---
export function std(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0, ...o }); }
export function box(w, h, d, mat) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return m; }
export function cyl(rt, rb, h, mat, seg = 24) { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); m.castShadow = m.receiveShadow = true; return m; }
export function at(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }

