// 소영 님 음성 가이드 (기획서 08 트랙 A) + 와인 설명 실제 녹음본
// Real recordings: assets/audio/<key>.mp3 listed in assets/media.json. Missing files fall back to browser Korean voice.
import { VOICE, VOICE_TIMED } from './data.js';

export class Guide {
  constructor({ onCaption, onState }) {
    this.on = false; this.autoPlay = true; this.captionOn = true; this.onCaption = onCaption; this.onState = onState;
    this.audio = new Audio(); this.audio.preload = 'none';
    this.token = 0; this.current = null; this.playing = false;
  }
  async has(key) {
    if (!this.manifest) { try { this.manifest = await (await fetch('assets/media.json')).json(); } catch { this.manifest = { audio: [] }; } }
    return (this.manifest.audio || []).includes(key);
  }
  stop() {
    this.token++;
    this.audio.pause();
    this.audio.ontimeupdate = null;
    this.audio.onended = null;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    this.playing = false; this.current = null;
    this.onCaption(null);
    this.onState?.(null);
  }
  async play(key, { force = false } = {}) { // key: 'intro' | 1..5 | 'wine-story'
    const wasSame = this.playing && this.current === key;
    this.stop();
    if (force && wasSame) return; // toggle off when clicking the same clip button
    if (!this.on && !force) return;
    if (!force && !this.autoPlay && key !== 'intro') return;
    const my = ++this.token;
    const file = typeof key === 'number' ? `concept${key}` : key;
    const timed = VOICE_TIMED[file];
    const lines = VOICE[key] || (this._extra?.key === key ? this._extra.lines : null) || (timed ? timed.map(x => x[1]) : []);
    this.playing = true; this.current = key; this.onState?.(key);

    if (await this.has(file)) {
      if (my !== this.token) return;
      this.audio.src = `assets/audio/${file}.mp3`;
      this.audio.currentTime = 0;
      if (timed) {
        let lastIdx = -1;
        this.audio.ontimeupdate = () => {
          if (my !== this.token) return;
          const t = this.audio.currentTime;
          let idx = 0;
          for (let i = 0; i < timed.length; i++) if (t >= timed[i][0]) idx = i;
          if (idx !== lastIdx) { lastIdx = idx; this.caption(timed[idx][1]); }
        };
        this.audio.onended = () => { if (my === this.token) this.stop(); };
        this.caption(timed[0][1]);
        this.audio.play().catch(() => {});
        return;
      }
      this.audio.onended = () => { if (my === this.token) this.stop(); };
      this.audio.play().catch(() => {});
      const dur = await new Promise(r => { if (this.audio.duration) r(this.audio.duration); else this.audio.onloadedmetadata = () => r(this.audio.duration || lines.length * 3); });
      for (let i = 0; i < lines.length; i++) {
        if (my !== this.token) return;
        this.caption(lines[i]);
        await sleep((dur / lines.length) * 1000);
      }
      if (my === this.token) this.stop();
      return;
    }
    // speech fallback, one sentence at a time so captions stay in sync
    for (const line of lines) {
      if (my !== this.token) return;
      this.caption(line);
      await this.say(line);
      await sleep(250);
    }
    if (my === this.token) this.stop();
  }
  playLines(key, lines) { this._extra = { key, lines }; return this.play(key); }
  caption(line) { if (this.captionOn) this.onCaption(line); }
  say(text) {
    return new Promise(res => {
      if (!('speechSynthesis' in window)) return setTimeout(res, 2600);
      const u = new SpeechSynthesisUtterance(text.replace(/·/g, ','));
      u.lang = 'ko-KR'; u.rate = 0.95; u.pitch = 1.05;
      const v = speechSynthesis.getVoices().filter(v => v.lang.startsWith('ko'));
      const pref = v.find(v => /SunHi|Yuna|Female|여|Heami/i.test(v.name)) || v[0];
      if (pref) u.voice = pref;
      let done = false; const fin = () => { if (!done) { done = true; res(); } };
      u.onend = fin; u.onerror = fin;
      setTimeout(fin, 1200 + text.length * 260);
      speechSynthesis.speak(u);
    });
  }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
