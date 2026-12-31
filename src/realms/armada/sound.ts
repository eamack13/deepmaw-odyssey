// The Armada's sounds: guns you feel before you hear, water going up, a hull that complains, engines through your feet, wind,
// and bells. Late in proportion to distance, and thinner the further they come.
import type { DeepAPI } from '../deep/types';

export class SeaSound {
  private bed: { out: GainNode; sea: GainNode; wind: GainNode; eng: GainNode; engF: OscillatorNode; engF2: OscillatorNode; planeG: GainNode; planeF: OscillatorNode; src: AudioScheduledSourceNode[] } | null = null; private groanT = 5; private busy = 0;
  constructor(private D: DeepAPI) {}
  private start() {
    const A = this.D.audio, C = A.AC; if (!C || !A.sfxBus || this.bed) return; const n = C.sampleRate * 4, buf = C.createBuffer(1, n, C.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = (b + 0.02 * w) / 1.02; d[i] = b * 3.2; } for (let i = 0; i < 4000; i++) { const k = i / 4000; d[i] = d[i] * k + d[n - 4000 + i] * (1 - k); }
    const out = C.createGain(); out.gain.value = 0; out.connect(A.sfxBus); const src: AudioScheduledSourceNode[] = [], loop = (type: BiquadFilterType, f: number, q: number, at: number) => { const s = C.createBufferSource(); s.buffer = buf; s.loop = true; s.loopEnd = 4 - 4000 / C.sampleRate; const F = C.createBiquadFilter(); F.type = type; F.frequency.value = f; F.Q.value = q; const g = C.createGain(); g.gain.value = 0; s.connect(F).connect(g).connect(out); s.start(0, at); src.push(s); return { g, F }; };
    const sea = loop('lowpass', 620, 0.4, 0), wind = loop('bandpass', 900, 1.6, 1.7), slow = C.createOscillator(), depth = C.createGain(); slow.frequency.value = 0.13; depth.gain.value = 280; slow.connect(depth).connect(wind.F.frequency); slow.start(); src.push(slow);
    const osc = (type: OscillatorType, f: number, cut: number, to: GainNode) => { const o = C.createOscillator(); o.type = type; o.frequency.value = f; const F = C.createBiquadFilter(); F.type = 'lowpass'; F.frequency.value = cut; o.connect(F).connect(to); o.start(); src.push(o); return o; }, eng = C.createGain(); eng.gain.value = 0; eng.connect(out); const engF = osc('triangle', 34, 160, eng), engF2 = osc('sawtooth', 17, 110, eng), planeG = C.createGain(); planeG.gain.value = 0; planeG.connect(out); const planeF = osc('sawtooth', 92, 520, planeG);
    this.bed = { out, sea: sea.g, wind: wind.g, eng, engF, engF2, planeG, planeF, src };
  }
  /** every frame: how fast she goes (0..1), how rough it is, how fast the plane goes (0 if it isn't flying) */
  bedding(dt: number, on: boolean, speed: number, swell: number, plane: number, quiet = 1) {
    this.start(); const B = this.bed, C = this.D.audio.AC; if (!B || !C) return; const to = (p: AudioParam, v: number, k = 0.4) => p.setTargetAtTime(v, C.currentTime, k); to(B.out.gain, on ? quiet : 0, 0.5); to(B.sea.gain, 0.16 + 0.1 * swell + 0.12 * speed); to(B.wind.gain, 0.03 + 0.05 * swell + 0.1 * Math.min(1, plane)); to(B.eng.gain, plane > 0 ? 0.015 : 0.05 + 0.07 * speed); to(B.engF.frequency, 30 + 24 * speed, 1); to(B.engF2.frequency, 15 + 12 * speed, 1); to(B.planeG.gain, plane > 0 ? 0.045 : 0, 0.2); to(B.planeF.frequency, 70 + 50 * plane, 0.3);
    this.busy = Math.max(0, this.busy - dt); if (on && (this.groanT -= dt) <= 0) { this.groanT = 9 + Math.random() * 14; const f = 70 + Math.random() * 50, A = this.D.audio; A.tone(f, 1.6, 'sawtooth', 0.018, 1.25, 0, 300); A.tone(f * 1.51, 1.2, 'triangle', 0.012, 0.8, 0.5, 500); }
  }
  play(what: string, d: number, size = 1) {
    const A = this.D.audio, far = Math.max(0, 1 - d / 1700) ** 1.6, late = d / 480, near = Math.max(0, 1 - d / 420), k = Math.min(1.5, size); if (far < 0.02 || this.busy > 1.4) return; this.busy += 0.05; const N = A.noise, T = A.tone;
    switch (what) {
      case 'guns': T(62 / Math.sqrt(k), 0.75, 'sine', 0.34 * far * k, 0.35, late); N(0.9, 0.24 * far * k, 240, 0.6, 'lowpass', late, 0.4); N(0.09, 0.2 * near * k, 2600, 0.7, 'highpass', late); N(2.6, 0.075 * far * k, 170, 0.5, 'lowpass', late + 0.35, 0.5); break;
      case 'splash': N(0.9, 0.11 * far * k, 1500, 0.5, 'bandpass', late, 0.35); N(1.6, 0.05 * near * k, 3200, 0.6, 'highpass', late + 0.25, 0.6); T(74, 0.3, 'sine', 0.1 * near * k, 0.5, late); break;
      case 'hit': N(0.5, 0.26 * far * k, 520, 0.8, 'lowpass', late, 0.35); T(150, 0.7, 'triangle', 0.13 * far * k, 0.72, late, 900); T(233, 1.1, 'triangle', 0.06 * near * k, 0.96, late + 0.02, 1400); N(0.4, 0.09 * near, 3400, 1.4, 'bandpass', late + 0.08); break;
      case 'boom': T(46, 1.1, 'sine', 0.36 * far * k, 0.5, late); N(1.4, 0.24 * far * k, 200, 0.5, 'lowpass', late, 0.5); N(1.8, 0.09 * near, 2200, 0.5, 'highpass', late + 0.3, 0.5); break;
      case 'sink': T(40, 1.8, 'sine', 0.36 * far * k, 0.45, late); N(2.4, 0.26 * far * k, 170, 0.5, 'lowpass', late, 0.5); T(96, 3.4, 'sawtooth', 0.045 * far, 0.45, late + 0.9, 340); T(141, 2.8, 'sawtooth', 0.025 * far, 0.5, late + 1.5, 420); break;
      case 'torps': N(0.5, 0.12 * near, 700, 0.8, 'lowpass', late, 0.4); N(1.4, 0.06 * near, 1900, 1, 'bandpass', late + 0.2, 1.6); break;
      case 'launch': T(120, 0.7, 'sawtooth', 0.09, 3, 0, 1600); N(0.8, 0.13, 1400, 0.8, 'bandpass', 0, 2.2); break;
      case 'hiss': N(2.4, 0.1, 2600, 0.5, 'highpass', 0, 0.6); break;
      case 'flak': N(0.24, 0.13 * far, 700, 0.8, 'lowpass', late * 0.6, 0.5); T(130, 0.2, 'square', 0.05 * far, 0.4, late * 0.6, 700); break;
    }
  }
  bell(vol = 1, at = 0) { const T = this.D.audio.tone; T(392, 3.2, 'sine', 0.1 * vol, 0, at); T(392 * 2.76, 1.6, 'sine', 0.035 * vol, 0, at); T(392 * 5.4, 0.5, 'sine', 0.018 * vol, 0, at); T(196, 3.6, 'triangle', 0.035 * vol, 0, at); }
  bells(n: number, vol = 1) { for (let i = 0; i < n; i++) this.bell(vol, Math.floor(i / 2) * 1.5 + (i % 2) * 0.42); }
  /** a ship's horn, one breath; each louder one is only louder */
  horn(level = 0) { const T = this.D.audio.tone, v = 0.05 * (1 + level * 0.75); T(87.3, 2.4, 'sawtooth', v, 0.98, 0, 520); T(110.4, 2.4, 'sawtooth', v * 0.8, 0.98, 0.03, 560); T(43.6, 2.6, 'square', v * 0.5, 0.98, 0, 240); if (level > 1) T(174.6, 2.2, 'sawtooth', v * 0.4, 0.98, 0.05, 900); }
  order() { const T = this.D.audio.tone; T(1320, 0.5, 'sine', 0.05, 0); T(1320, 0.5, 'sine', 0.05, 0, 0.13); }
  tick(k: number) { this.D.audio.tone(k > 0.99 ? 880 : 620, 0.05, 'square', 0.018, 0.9, 0, 2400); }
  voice() { this.D.audio.noise(0.07, 0.03, 1700, 2.4, 'bandpass'); this.D.audio.tone(310, 0.06, 'square', 0.012, 1.1, 0.03, 1200); }
  stop() { const B = this.bed; if (!B) return; this.bed = null; const C = this.D.audio.AC!; B.out.gain.setTargetAtTime(0, C.currentTime, 0.2); for (const s of B.src) try { s.stop(C.currentTime + 1.2); } catch { /* already stopped */ } }
}
