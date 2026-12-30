// The engine you sit behind, and the wind: two running sounds whose pitch and loudness follow what the machine does. They fall
// silent by themselves a third of a second after anyone last asked for them (paused, back in camp).
interface AudioLike { AC: AudioContext | null; sfxBus: AudioNode | null }
export class Motor {
  private n: { a: OscillatorNode; b: OscillatorNode; lp: BiquadFilterNode; g: GainNode; w: AudioBufferSourceNode; wf: BiquadFilterNode; wg: GainNode } | null = null;
  constructor(private A: AudioLike) {}
  private build() {
    const C = this.A.AC, bus = this.A.sfxBus; if (!C || !bus) return null; const g = C.createGain(), lp = C.createBiquadFilter(), a = C.createOscillator(), b = C.createOscillator(); g.gain.value = 0; lp.type = 'lowpass'; a.type = 'sawtooth'; b.type = 'square'; a.connect(lp); b.connect(lp); lp.connect(g); g.connect(bus); a.start(); b.start();
    const buf = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const w = C.createBufferSource(), wf = C.createBiquadFilter(), wg = C.createGain(); w.buffer = buf; w.loop = true; wf.type = 'bandpass'; wf.Q.value = 0.6; wg.gain.value = 0; w.connect(wf); wf.connect(wg); wg.connect(bus); w.start();
    return (this.n = { a, b, lp, g, w, wf, wg });
  }
  /** rev: firing strokes a second; loud 0..1; wind 0..1 */
  run(rev: number, loud: number, bright: number, wind: number) {
    const N = this.n ?? this.build(), C = this.A.AC; if (!N || !C) return; const t = C.currentTime, to = (p: AudioParam, v: number, k = 0.08) => { p.cancelScheduledValues(t); p.setTargetAtTime(v, t, k); }, fade = (p: AudioParam, v: number) => { to(p, v); p.setTargetAtTime(0, t + 0.3, 0.1); };
    to(N.a.frequency, rev); to(N.b.frequency, rev * 0.503); to(N.lp.frequency, bright); fade(N.g.gain, loud); to(N.wf.frequency, 380 + wind * 900); fade(N.wg.gain, wind * 0.16);
  }
  dispose() { const N = this.n; this.n = null; if (N) { N.a.stop(); N.b.stop(); N.w.stop(); N.g.disconnect(); N.wg.disconnect(); } }
}
