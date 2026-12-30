// Weight and sound: every strength, time and size in one place, so the feel of the guns can be tuned here and nowhere else.
/** seconds, metres and radians */
export const WEIGHT = {
  hold: { shot: 0.033, hit: 0.045, kill: 0.06 }, /** how far the camera is thrown back by your own gun, m; and up, rad */ kick: 0.95, lift: 0.011, kickBack: 7,
  /** when each step of the reload is heard, as a part of the whole */ reload: [0.16, 0.42, 0.7, 0.9], /** the empty case hits the floor, s after the shot */ shell: 0.75,
  /** metres a second */ sound: 340, /** no more than this many sounds at once: the faintest give way */ voices: 24, reach: 1600,
};

/** one layer of a sound. `n` noise through a filter, or a tone; near: only heard close to; after: seconds later than the first */
export interface Layer { n?: 'lowpass' | 'bandpass' | 'highpass'; tone?: OscillatorType; dur: number; vol: number; f: number; q?: number; slide?: number; cut?: number; near?: boolean; after?: number; /** this many, scattered over so many seconds */ times?: [number, number] }
const N = (n: 'lowpass' | 'bandpass' | 'highpass', dur: number, vol: number, f: number, q: number, slide = 0, more: Partial<Layer> = {}): Layer => ({ n, dur, vol, f, q, slide, ...more });
const T = (tone: OscillatorType, dur: number, vol: number, f: number, slide = 0, more: Partial<Layer> = {}): Layer => ({ tone, dur, vol, f, slide, ...more });
export const SOUNDS: Record<string, Layer[]> = {
  // a gun: the click, the body, the bass, and the echo that comes back off the hills
  fire: [N('highpass', 0.05, 0.28, 2600, 0.6, 0.5, { near: true }), N('lowpass', 0.42, 0.34, 420, 0.6, 0.3), T('sine', 0.5, 0.34, 54, 0.45), N('lowpass', 1.7, 0.09, 260, 0.5, 0.4, { after: 0.16 }), N('lowpass', 1.5, 0.05, 200, 0.5, 0.5, { after: 0.62 })],
  small: [N('bandpass', 0.09, 0.2, 900, 0.7, 0.6), T('triangle', 0.08, 0.12, 120, 0.6)],
  boom: [N('highpass', 0.07, 0.2, 1800, 0.5, 0.4, { near: true }), N('lowpass', 0.9, 0.32, 230, 0.5, 0.28), T('sine', 0.8, 0.28, 44, 0.4), N('lowpass', 1.8, 0.06, 180, 0.5, 0.5, { after: 0.4 }), N('bandpass', 0.08, 0.05, 2000, 1.5, 0.6, { near: true, after: 0.25, times: [3, 0.5] })],
  // a tank lost: the blast, half a second of nothing, then what went up comes down
  kill: [N('highpass', 0.08, 0.24, 1700, 0.5, 0.4, { near: true }), N('lowpass', 0.55, 0.42, 210, 0.5, 0.3), T('sine', 0.6, 0.34, 40, 0.45), N('bandpass', 0.07, 0.07, 1500, 1.4, 0.7, { after: 0.95, times: [6, 1.1] }), T('triangle', 0.12, 0.03, 620, 0.7, { after: 1.05, times: [3, 0.9] }), N('lowpass', 1.6, 0.06, 170, 0.5, 0.5, { after: 1 })],
  thud: [N('bandpass', 0.06, 0.16, 1300, 0.6, 0.5, { near: true }), N('lowpass', 0.5, 0.26, 260, 0.6, 0.35), T('sine', 0.35, 0.2, 58, 0.5), N('bandpass', 0.05, 0.03, 1300, 1.2, 0.6, { near: true, after: 0.4, times: [4, 0.7] })],
  plunge: [N('lowpass', 0.12, 0.2, 700, 0.6, 0.5), N('bandpass', 1.1, 0.16, 1500, 0.5, 0.3, { after: 0.08 })],
  whip: [N('highpass', 0.035, 0.42, 3200, 0.5, 0.5), T('square', 0.05, 0.05, 900, 0.4), N('bandpass', 0.55, 0.2, 760, 0.7, 0.3, { after: 0.05 })],
  // what a shell does to a plate: skates off with a rising ping; punches through, then works inside; or stops dead
  ping: [T('triangle', 0.4, 0.085, 1700, 1.75), T('sine', 0.26, 0.045, 2600, 1.6), N('highpass', 0.04, 0.12, 3200, 1)],
  pierce: [N('bandpass', 0.05, 0.24, 2100, 1), T('square', 0.24, 0.085, 150, 0.4, { cut: 700 }), T('sine', 0.3, 0.16, 74, 0.5, { after: 0.09 }), N('lowpass', 0.34, 0.2, 380, 0.8, 0.5, { after: 0.09 })],
  clang: [T('square', 0.15, 0.05, 300, 0.9, { cut: 1100 }), T('triangle', 0.3, 0.075, 455, 0.92), N('lowpass', 0.09, 0.16, 800, 0.9)],
  clank: [T('square', 0.16, 0.05, 410, 0.7, { cut: 1400 }), T('triangle', 0.22, 0.06, 633, 0.8), N('bandpass', 0.05, 0.12, 1500, 1.2)],
  chain: [N('bandpass', 0.06, 0.16, 1400, 1), T('triangle', 0.05, 0.05, 980, 0.8, { times: [9, 0.75] }), N('bandpass', 0.04, 0.07, 2600, 2.4, 0, { times: [9, 0.8] })],
  mg: [N('bandpass', 0.05, 0.05, 1700, 1.2), T('square', 0.04, 0.018, 150, 0.6)],
  crack: [N('bandpass', 0.2, 0.08, 900, 0.8), N('bandpass', 0.05, 0.06, 2400, 1.4, 0, { after: 0.05 })],
  steam: [N('highpass', 1.1, 0.14, 3000, 0.4, 0.35)],
  drop: [N('bandpass', 0.06, 0.12, 900, 2), T('sine', 2.6, 0.03, 1250, 0.32, { after: 0.12 })],
  flak: [N('lowpass', 0.35, 0.22, 260, 0.6, 0.4), T('sine', 0.3, 0.2, 62, 0.5)],
  whistle: [T('sine', 1.1, 0.035, 1500, 0.3)],
  flare: [N('highpass', 0.6, 0.06, 2600, 0.5, 0.5)],
  // a sight that catches the light: two thin notes, a warning
  glint: [T('sine', 0.16, 0.05, 2093, 1), T('sine', 0.3, 0.045, 2794, 1, { after: 0.1 })],
  // something has worked loose; and the bell that says you are nearly done for
  rattle: [N('bandpass', 0.035, 0.07, 2300, 2, 0, { times: [5, 0.32] }), T('triangle', 0.05, 0.022, 760, 0.85, { times: [3, 0.3] })],
  alarm: [T('square', 0.13, 0.03, 620, 1, { cut: 1600 }), T('square', 0.13, 0.03, 620, 1, { cut: 1600, after: 0.2 })],
  // inside your own tank: the breech opens, a round is lifted, rammed home, the breech shuts; and "ready"
  case: [T('triangle', 0.16, 0.05, 1240, 0.8), T('triangle', 0.1, 0.03, 1650, 0.8, { after: 0.14 }), T('triangle', 0.08, 0.018, 1490, 0.8, { after: 0.25 })],
  load0: [N('bandpass', 0.09, 0.08, 1100, 1.4), T('square', 0.07, 0.018, 220, 0.7, { after: 0.05 })],
  load1: [N('bandpass', 0.22, 0.045, 520, 1, 1.5)],
  load2: [N('bandpass', 0.2, 0.07, 700, 1, 0.5), T('sine', 0.12, 0.09, 96, 0.6, { after: 0.14 })],
  load3: [N('bandpass', 0.06, 0.09, 1500, 1.4), T('square', 0.08, 0.026, 260, 0.6)],
  ready: [T('square', 0.05, 0.04, 330, 0.8, { cut: 1500 }), T('sine', 0.14, 0.14, 118, 0.6), T('triangle', 0.1, 0.035, 700, 1, { after: 0.06 })],
};
/** heard inside the tank, wherever the eye is: not late, not thinned by the air */
const INSIDE = new Set(['case', 'load0', 'load1', 'load2', 'load3', 'ready', 'whip', 'glint', 'rattle', 'alarm']);

interface AudioLike { AC: AudioContext | null; tone(f: number, dur: number, type?: OscillatorType, vol?: number, slide?: number, delay?: number, filt?: number): void; noise(dur: number, vol: number, f: number, q?: number, type?: BiquadFilterType, delay?: number, sweep?: number): void }
/** what the air leaves of a layer at a distance: high notes go first */
export function carried(f: number, d: number): number { return Math.exp((-d * Math.pow(Math.max(60, f) / 1000, 1.2)) / 420); }
export class Ears {
  private live: { end: number; vol: number }[] = []; dropped = 0;
  constructor(private A: AudioLike) {}
  /** d: metres away; size: how big; shut: you are at the sight, with the hatch closed */
  play(kind: string, d: number, size: number, shut = false) {
    const S = SOUNDS[kind === 'fire' && size < 0.5 ? 'small' : kind]; if (!S) return; const own = INSIDE.has(kind), big = Math.min(1.6, size), far = own ? 1 : Math.max(0, 1 - d / WEIGHT.reach) ** 2 * Math.min(1.4, size); if (far < 0.01) return;
    const late = own ? 0 : d / WEIGHT.sound, q = 0.94 + Math.random() * 0.12, near = Math.max(0, 1 - d / 260), now = this.A.AC?.currentTime ?? 0; this.live = this.live.filter((v) => v.end > now);
    for (const L of S) {
      let vol = L.vol * far * (L.near ? near : 1) * (own ? 1 : carried(L.f, d)); if (own && kind !== 'whip' && kind !== 'glint') vol *= shut ? 1.5 : 0.75; else if (shut) vol *= L.f > 900 ? 0.35 : 0.75; if (vol < 0.0015) continue;
      if (this.live.length >= WEIGHT.voices) { const low = this.live.reduce((a, b) => (b.vol < a.vol ? b : a)); if (low.vol >= vol) { this.dropped++; continue; } this.live.splice(this.live.indexOf(low), 1); }
      const [times, over] = L.times ?? [1, 0]; this.live.push({ end: now + late + (L.after ?? 0) + over + L.dur, vol });
      for (let i = 0; i < times; i++) { const j = L.times ? 0.75 + Math.random() * 0.5 : 1, at = late + (L.after ?? 0) + (L.times ? Math.random() * over : 0), f = (L.f * q * j) / (L.f < 80 && kind === 'fire' ? Math.sqrt(big) : 1); if (L.n) this.A.noise(L.dur, vol, f, L.q ?? 1, L.n, at, L.slide ?? 0); else this.A.tone(f, L.dur, L.tone ?? 'sine', vol, L.slide ?? 0, at, L.cut ?? 0); }
    }
  }
  /** (tests) */ get voices() { return this.live.length; }
}
