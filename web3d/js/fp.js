// First-person walk controller for the MR-style tour (reference: winekorea-demo.ai.studio)
// drag = look around · click floor = walk there · wheel / WASD / arrows = move · stays inside the room bounds
import * as THREE from 'three';

export class FP {
  constructor(world) {
    this.world = world; this.cam = world.camera;
    this.enabled = false; this.room = null;
    this.yaw = 0; this.pitch = -0.04; this.pos = new THREE.Vector3(); // local to the room origin
    this.target = null; this.keys = new Set(); this.eye = 1.62;
    this.ray = new THREE.Raycaster(); this.v2 = new THREE.Vector2();
    const dom = world.renderer.domElement;
    let drag = null;
    dom.addEventListener('pointerdown', e => { if (!this.enabled) return; drag = { x: e.clientX, y: e.clientY, yaw: this.room?.rail ? this.yawOff : this.yaw, pitch: this.pitch, moved: false }; });
    addEventListener('pointermove', e => {
      if (!this.enabled || !drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      const k = e.pointerType === 'touch' ? 0.006 : 0.0042;
      if (this.room?.rail) this.yawOff = drag.yaw + dx * k; else this.yaw = drag.yaw + dx * k;
      this.pitch = THREE.MathUtils.clamp(drag.pitch + dy * k, -0.9, 0.7);
    });
    addEventListener('pointerup', () => { drag = null; });
    dom.addEventListener('wheel', e => { if (!this.enabled) return; e.preventDefault(); this.step(-e.deltaY * 0.0035); }, { passive: false });
    addEventListener('keydown', e => { if (this.enabled && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) this.keys.add(e.key.toLowerCase()); });
    addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    world.onEmptyClick = e => this.clickFloor(e);
  }
  // put the visitor in a room at a local position, looking along yaw
  enter(room, pos, yaw) {
    this.room = room; this.enabled = true; this.target = null;
    this.pos.set(pos[0], 0, pos[1]); this.yaw = yaw; this.pitch = room.pitch ?? -0.04;
    this.eye = room.eye ?? 1.62;
    if (room.rail) { this.u = room.railStart ?? 0; this.yawOff = 0; }
    this.apply();
  }
  disable() { this.enabled = false; this.target = null; this.keys.clear(); }
  dir() { return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); }
  step(d) {
    if (this.room?.rail) { const dirSign = Math.cos(this.yawOff) >= 0 ? 1 : -1; this.u = THREE.MathUtils.clamp(this.u + dirSign * d / this.room.railLength, 0, 1); this.room.onRail?.(this.u); return; }
    this.target = null; this.pos.addScaledVector(this.dir(), d); this.clamp();
  }
  clickFloor(e) {
    if (!this.enabled || !this.room || this.room.rail) return;
    const r = this.world.renderer.domElement.getBoundingClientRect();
    this.v2.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.ray.setFromCamera(this.v2, this.cam);
    const o = this.room.origin;
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -o.y);
    const hit = new THREE.Vector3();
    if (!this.ray.ray.intersectPlane(plane, hit)) return;
    const local = hit.sub(o);
    if (local.distanceTo(this.pos) > 40) return;
    this.target = new THREE.Vector3(local.x, 0, local.z);
    this.clampV(this.target);
    this.world.onWalkTo?.(hit.add(o));
  }
  clampV(v) {
    const b = this.room.bounds; if (!b) return v;
    v.x = THREE.MathUtils.clamp(v.x, b[0], b[1]); v.z = THREE.MathUtils.clamp(v.z, b[2], b[3]);
    for (const c of this.room.blockers || []) { // round obstacles {x,z,r}
      const dx = v.x - c.x, dz = v.z - c.z, d = Math.hypot(dx, dz);
      if (d < c.r && d > 1e-4) { v.x = c.x + dx / d * c.r; v.z = c.z + dz / d * c.r; }
    }
    return v;
  }
  clamp() { this.clampV(this.pos); }
  update(dt) {
    if (!this.enabled || !this.room) return;
    const k = this.keys; let f = 0, s = 0, turn = 0;
    if (k.has('w') || k.has('arrowup')) f += 1;
    if (k.has('s') || k.has('arrowdown')) f -= 1;
    if (k.has('a')) s -= 1; if (k.has('d')) s += 1;
    if (k.has('arrowleft')) turn += 1; if (k.has('arrowright')) turn -= 1;
    if (this.room.rail) this.yawOff += turn * dt * 1.6; else this.yaw += turn * dt * 1.6;
    if (f || s) {
      if (this.room.rail) this.step(f * dt * 3.2);
      else { const d = this.dir(), side = new THREE.Vector3(-d.z, 0, d.x); this.target = null; this.pos.addScaledVector(d, f * dt * 2.6).addScaledVector(side, s * dt * 2.2); this.clamp(); }
    }
    if (this.target) {
      const d = this.target.clone().sub(this.pos); d.y = 0; const L = d.length();
      if (L < 0.05) this.target = null; else this.pos.addScaledVector(d.normalize(), Math.min(L, dt * 3.0));
      this.clamp();
    }
    if (this.room.rail) { const p = this.room.railPoint(this.u), t = this.room.railTangent(this.u); this.pos.set(p.x, 0, p.z); this.yaw = Math.atan2(-t.x, -t.z) + this.yawOff; }
    this.apply();
  }
  apply() {
    const o = this.room.origin, bob = this.target ? Math.sin(performance.now() * .012) * .015 : 0;
    this.cam.position.set(o.x + this.pos.x, o.y + this.eye + bob, o.z + this.pos.z);
    const look = new THREE.Vector3(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    this.cam.lookAt(this.cam.position.clone().add(look));
    this.world.controls.target.copy(this.cam.position).add(look);
  }
}

