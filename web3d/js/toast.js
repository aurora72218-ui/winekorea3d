// 대표이사님 신년 축배 (기획서 08 트랙 B)
// If assets/video/ceo-toast.mp4 exists it is used everywhere (popup + gallery screen).
// Until the real footage is shot, a code-drawn 3-cut placeholder plays: pour → greeting card → cheers + logo/contact.
import * as THREE from 'three';
import { COMPANY } from './data.js';

const W = 1280, H = 720, DUR = 30;
export class Toast {
  constructor() {
    this.canvas = document.createElement('canvas'); this.canvas.width = W; this.canvas.height = H;
    this.g = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas); this.texture.colorSpace = THREE.SRGBColorSpace;
    this.t = 0; this.video = null; this.hasVideo = false;
    this.ready = this._probe();
  }
  async _probe() {
    try {
      // assets/media.json: "video": "assets/video/gallery-toast.mp4" (or true for the old ceo-toast.mp4)
      const man = await (await fetch('assets/media.json')).json();
      const src = typeof man.video === 'string' ? man.video : man.video ? 'assets/video/ceo-toast.mp4' : null;
      if (src) {
        const v = document.createElement('video');
        v.src = src; v.loop = true; v.muted = true; v.playsInline = true; v.crossOrigin = 'anonymous';
        v.poster = man.poster || src.replace(/\.mp4$/, '-poster.jpg');
        this.video = v; this.hasVideo = true;
        this.texture = new THREE.VideoTexture(v); this.texture.colorSpace = THREE.SRGBColorSpace;
        v.play().catch(() => { });
      }
    } catch { /* no file: placeholder */ }
  }
  update(dt) {
    if (this.hasVideo) return;
    this.t = (this.t + dt) % DUR;
    this.draw(this.g, this.t);
    this.texture.needsUpdate = true;
  }
  draw(g, t) {
    g.save();
    const bg = g.createRadialGradient(W / 2, H * .45, 50, W / 2, H / 2, W * .7);
    bg.addColorStop(0, '#3a0d1c'); bg.addColorStop(1, '#0c0306'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // bokeh
    for (let i = 0; i < 28; i++) { const x = (i * 197 + t * 12) % W, y = (i * 131) % H, r = 10 + (i % 5) * 8; g.fillStyle = `rgba(255,200,120,${.04 + (i % 3) * .02})`; g.beginPath(); g.arc(x, y, r, 0, 6.28); g.fill(); }
    if (t < 6) this.cutPour(g, t / 6);
    else if (t < 24) this.cutGreeting(g, (t - 6) / 18);
    else this.cutCheers(g, (t - 24) / 6);
    // cut fades
    const edge = Math.min(Math.abs(t - 0), Math.abs(t - 6), Math.abs(t - 24), Math.abs(t - DUR));
    if (edge < .5) { g.fillStyle = `rgba(0,0,0,${1 - edge / .5})`; g.fillRect(0, 0, W, H); }
    g.fillStyle = 'rgba(255,255,255,.55)'; g.font = '600 20px Pretendard Variable, sans-serif'; g.textAlign = 'left';
    g.fillText('촬영본 교체 예정 · 연출 미리보기', 28, H - 26);
    g.restore();
  }
  glass(g, x, y, s, fill, tilt = 0) {
    g.save(); g.translate(x, y); g.rotate(tilt); g.scale(s, s);
    g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(-60, -170); g.bezierCurveTo(-70, -60, -40, -10, 0, -5); g.bezierCurveTo(40, -10, 70, -60, 60, -170); g.stroke();
    if (fill > 0) {
      g.save(); g.beginPath(); g.moveTo(-60, -170); g.bezierCurveTo(-70, -60, -40, -10, 0, -5); g.bezierCurveTo(40, -10, 70, -60, 60, -170); g.closePath(); g.clip();
      const top = -5 - 150 * fill; const gr = g.createLinearGradient(0, top, 0, 0); gr.addColorStop(0, '#9a1a36'); gr.addColorStop(1, '#4a0614'); g.fillStyle = gr; g.fillRect(-80, top, 160, 200);
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-80, top, 160, 4); g.restore();
    }
    g.beginPath(); g.moveTo(0, -5); g.lineTo(0, 90); g.moveTo(-45, 92); g.quadraticCurveTo(0, 82, 45, 92); g.stroke();
    g.restore();
  }
  cutPour(g, k) {
    const fill = Math.max(0, Math.min(1, (k - .15) / .8)) * .55;
    this.glass(g, W / 2, H * .72, 1.6, fill);
    g.save(); g.translate(W / 2 + 120, H * .2); g.rotate(2.2 - Math.min(k * 2, 1) * .3);
    g.fillStyle = '#1c070c'; g.fillRect(-35, -40, 70, 260); g.fillRect(-14, -120, 28, 90); g.fillStyle = '#c8202e'; g.fillRect(-36, 40, 72, 90);
    g.restore();
    if (k > .15 && k < .92) { g.strokeStyle = '#7a0f26'; g.lineWidth = 9; g.beginPath(); g.moveTo(W / 2 + 70, H * .24); g.quadraticCurveTo(W / 2 + 10, H * .35, W / 2, H * .62 - fill * 150); g.stroke(); }
    this.caption(g, 'Cut 1 · 와인을 잔에 따르는 클로즈업');
  }
  cutGreeting(g, k) {
    g.textAlign = 'center';
    g.fillStyle = '#e6cf98'; g.font = '700 30px Georgia, serif'; g.fillText('CHÂTEAU MANI · WINE KOREA', W / 2, 150);
    const a = Math.min(1, k * 4);
    g.globalAlpha = a; g.fillStyle = '#fff'; g.font = '800 64px Pretendard Variable, sans-serif';
    g.fillText('2026년, 함께해 주셔서 감사합니다', W / 2, 300);
    g.globalAlpha = Math.max(0, Math.min(1, (k - .35) * 4)); g.fillText('2027년 새해 복 많이 받으세요', W / 2, 400);
    g.globalAlpha = 1; g.fillStyle = '#d8c0c4'; g.font = '600 30px Pretendard Variable, sans-serif';
    g.fillText(`와인코리아 대표이사 ${COMPANY.ceo}`, W / 2, 500);
    g.font = '500 22px Pretendard Variable, sans-serif'; g.fillStyle = 'rgba(255,255,255,.6)';
    g.fillText('(대표이사님 실제 영상·목소리로 교체됩니다)', W / 2, 550);
    this.caption(g, 'Cut 2 · 2026 마무리 & 2027 새해 인사');
  }
  cutCheers(g, k) {
    const m = Math.min(1, k * 2.2), d = 230 - m * 150;
    this.glass(g, W / 2 - d, H * .66, 1.2, .5, .25 * m);
    this.glass(g, W / 2 + d, H * .66, 1.2, .5, -.25 * m);
    if (m >= 1) { const sp = (k - .45) * 6; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; g.fillStyle = `rgba(255,220,150,${Math.max(0, 1 - sp)})`; g.beginPath(); g.arc(W / 2 + Math.cos(a) * sp * 90, H * .42 + Math.sin(a) * sp * 90, 5, 0, 6.28); g.fill(); } }
    if (k > .55) {
      g.globalAlpha = Math.min(1, (k - .55) * 4); g.textAlign = 'center';
      g.fillStyle = '#fff'; g.font = '700 54px Georgia, serif'; g.fillText('Château Mani', W / 2, 150);
      g.font = '700 26px Pretendard Variable, sans-serif'; g.fillStyle = '#e6cf98';
      g.fillText(`☎ ${COMPANY.tel} · ${COMPANY.tel2} · ${COMPANY.address}`, W / 2, 200);
      g.globalAlpha = 1;
    }
    this.caption(g, 'Cut 3 · 건배 → 로고·연락처');
  }
  caption(g, s) { g.textAlign = 'right'; g.fillStyle = 'rgba(230,207,152,.8)'; g.font = '700 20px Pretendard Variable, sans-serif'; g.fillText(s, W - 28, H - 26); }

  // popup player
  mount(el, noteEl) {
    el.innerHTML = '';
    if (this.hasVideo) {
      const v = document.createElement('video'); v.src = this.video.src; v.controls = true; v.autoplay = true; v.playsInline = true; v.poster = this.video.poster;
      el.appendChild(v); noteEl.textContent = '';
      return () => v.pause();
    }
    const c = document.createElement('canvas'); c.width = W; c.height = H; el.appendChild(c);
    const g = c.getContext('2d'); let t = 0, last = performance.now(), run = true;
    const loop = (now) => { if (!run) return; t = (t + (now - last) / 1000) % DUR; last = now; this.draw(g, t); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    noteEl.textContent = '실제 영상(ceo-toast.mp4, 30MB 이내)을 assets/video/ 에 넣으면 이 자리와 와인갤러리 스크린에 자동으로 재생됩니다.';
    return () => { run = false; };
  }
}

