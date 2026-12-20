/**
 * 제주 스테이지 효과음. 별도 AudioContext를 만들지 않고 공통 `sound`의 컨텍스트와
 * master gain에 연결하므로 공통 음소거·음량 설정을 그대로 따른다.
 * 음원 파일 없이 Web Audio로 합성한다(가야금풍 뜯는 소리, 허벅 장단).
 */
import { sound } from '../../state/audio';

/** 계면조 느낌의 오음 음계 (E 기준) */
const SCALE = [329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 880.0];

type Voice = { osc: OscillatorNode[]; gain: GainNode };

export class JejuSfx {
  private live = new Set<Voice>();
  private noiseBuf?: AudioBuffer;
  private alive = true;

  private ready(): AudioContext | null {
    if (!this.alive) return null;
    const c = sound.ctx;
    if (!c || !sound.master) return null;
    if (c.state === 'suspended') void c.resume().catch(() => {});
    return c;
  }

  private noise(c: AudioContext) {
    if (!this.noiseBuf) {
      const b = c.createBuffer(1, Math.floor(c.sampleRate * 0.4), c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = b;
    }
    return this.noiseBuf;
  }

  private track(v: Voice, end: number) {
    this.live.add(v);
    v.osc[0].onended = () => {
      v.osc.forEach(o => o.disconnect());
      v.gain.disconnect();
      this.live.delete(v);
    };
    v.osc.forEach(o => { o.start(); o.stop(end); });
  }

  /** 뜯는 현 소리 */
  pluck(freq: number, amp = 0.16, delay = 0, len = 0.9) {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime + delay;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(amp, t + 0.006);
    g.gain.exponentialRampToValueAtTime(amp * 0.35, t + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(freq * 7, t);
    f.frequency.exponentialRampToValueAtTime(freq * 1.6, t + len * 0.6);
    const a = c.createOscillator(), b = c.createOscillator();
    a.type = 'triangle'; b.type = 'sawtooth';
    a.frequency.setValueAtTime(freq * 1.012, t); a.frequency.exponentialRampToValueAtTime(freq, t + 0.06);
    b.frequency.value = freq;
    const bg = c.createGain(); bg.gain.value = 0.18;
    a.connect(f); b.connect(bg); bg.connect(f); f.connect(g); g.connect(sound.master!);
    const v: Voice = { osc: [a, b], gain: g };
    this.live.add(v);
    a.onended = () => { a.disconnect(); b.disconnect(); bg.disconnect(); f.disconnect(); g.disconnect(); this.live.delete(v); };
    a.start(t); b.start(t); a.stop(t + len + 0.05); b.stop(t + len + 0.05);
  }

  /** 순서대로 받았을 때: 절 안의 위치에 따라 음이 올라간다 */
  catchGood(indexInVerse: number, verse: number) {
    const base = Math.min(verse, 3);
    this.pluck(SCALE[Math.min(SCALE.length - 1, base + indexInVerse)], 0.17);
  }

  /** 틀린 낱말: 둔탁하게 막히는 소리 */
  catchWrong() {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(62, t + 0.22);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.26, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(sound.master!);
    this.track({ osc: [o], gain: g }, t + 0.32);
    // 둔한 마찰음
    const n = c.createBufferSource(); n.buffer = this.noise(c);
    const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 420; bp.Q.value = 1.2;
    const ng = c.createGain();
    ng.gain.setValueAtTime(0.12, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    n.connect(bp); bp.connect(ng); ng.connect(sound.master!);
    n.onended = () => { n.disconnect(); bp.disconnect(); ng.disconnect(); };
    n.start(t); n.stop(t + 0.18);
    this.pluck(196, 0.07, 0.02, 0.35);
  }

  /** 허벅 장단 한 타: 북편(낮게) / 채편(높게) */
  drum(low: boolean, accent = 1) {
    const c = this.ready();
    if (!c) return;
    const t = c.currentTime;
    if (low) {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.18);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.22 * accent, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      o.connect(g); g.connect(sound.master!);
      this.track({ osc: [o], gain: g }, t + 0.34);
    } else {
      const n = c.createBufferSource(); n.buffer = this.noise(c);
      const hp = c.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 2400; hp.Q.value = 0.9;
      const g = c.createGain();
      g.gain.setValueAtTime(0.2 * accent, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      n.connect(hp); hp.connect(g); g.connect(sound.master!);
      n.onended = () => { n.disconnect(); hp.disconnect(); g.disconnect(); };
      n.start(t); n.stop(t + 0.09);
    }
  }

  /** 한 절을 모두 이었을 때 */
  verseDone(verse: number) {
    const root = verse >= 6 ? 2 : 0;
    [0, 2, 4].forEach((s, i) => this.pluck(SCALE[root + s], 0.12, i * 0.09, 1.3));
  }

  /** 노래 완성 */
  finale() {
    [0, 1, 2, 3, 4, 5, 6, 7].forEach((s, i) => this.pluck(SCALE[s], 0.12, i * 0.085, 1.6));
    [0, 2, 4].forEach(s => this.pluck(SCALE[s] / 2, 0.08, 0.75, 2.4));
  }

  fail() {
    [4, 2, 1, 0].forEach((s, i) => this.pluck(SCALE[s] * 0.75, 0.1, i * 0.16, 1.1));
  }

  stopAll() {
    this.live.forEach(v => {
      try { v.osc.forEach(o => o.stop()); } catch { /* already stopped */ }
      try { v.gain.disconnect(); } catch { /* noop */ }
    });
    this.live.clear();
  }

  dispose() {
    this.stopAll();
    this.alive = false;
  }
}
