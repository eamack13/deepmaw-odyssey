import { describe, expect, it } from 'vitest';
import { Ears, SOUNDS, WEIGHT, carried } from '../../src/realms/irontide/war/feel';

type Call = { f: number; vol: number; at: number };
const rig = (time = 0) => { const calls: Call[] = [], AC = { currentTime: time } as AudioContext; return { calls, AC, A: { AC, tone: (f: number, _d: number, _t?: OscillatorType, vol = 0, _s?: number, at = 0) => { calls.push({ f, vol, at }); }, noise: (_d: number, vol: number, f: number, _q?: number, _t?: BiquadFilterType, at = 0) => { calls.push({ f, vol, at }); } } }; };
describe('sound and weight', () => {
  it('everything outside arrives late: distance over 340', () => {
    for (const k of ['fire', 'boom', 'pierce', 'ping', 'clang', 'chain', 'crack', 'flak', 'kill', 'flare', 'steam']) { const r = rig(); new Ears(r.A).play(k, 340, 1.4); expect(r.calls.length, k).toBeGreaterThan(0); expect(Math.min(...r.calls.map((c) => c.at)), k).toBeGreaterThanOrEqual(1); }
  });
  it('a far shot loses its highs', () => {
    expect(carried(3000, 600)).toBeLessThan(0.1); expect(carried(60, 600)).toBeGreaterThan(0.85);
    const near = rig(), far = rig(); new Ears(near.A).play('fire', 10, 1); new Ears(far.A).play('fire', 900, 1);
    expect(Math.max(...far.calls.map((c) => c.f))).toBeLessThan(1000); expect(Math.max(...near.calls.map((c) => c.f))).toBeGreaterThan(2000);
  });
  it('never more than 24 at once, and the loud ones win', () => {
    const r = rig(), E = new Ears(r.A); for (let i = 0; i < 60; i++) E.play('crack', 300, 0.4); expect(E.voices).toBeLessThanOrEqual(WEIGHT.voices); expect(E.dropped).toBeGreaterThan(0);
    const n = r.calls.length; E.play('boom', 5, 1.4); expect(r.calls.length).toBeGreaterThan(n + 2); expect(E.voices).toBeLessThanOrEqual(WEIGHT.voices);
  });
  it('a lost tank: a blast, half a second of quiet, then debris', () => {
    const r = rig(); new Ears(r.A).play('kill', 1, 1); const at = r.calls.map((c) => c.at), first = at.filter((t) => t < 0.5), late = at.filter((t) => t >= 0.5); expect(first.length).toBeGreaterThan(2); expect(late.length).toBeGreaterThan(5);
    const end = Math.max(...SOUNDS.kill.filter((l) => !l.after).map((l) => l.dur)); expect(Math.min(...late)).toBeGreaterThan(end + 0.3);
  });
  it('the reload is four steps in order, and at the sight the inside is louder and the outside duller', () => {
    expect(WEIGHT.reload).toHaveLength(4); expect([...WEIGHT.reload].sort((a, b) => a - b)).toEqual(WEIGHT.reload);
    const loud = (k: string, shut: boolean) => { const r = rig(); new Ears(r.A).play(k, 20, 1, shut); return r.calls.reduce((a, c) => a + c.vol, 0); };
    expect(loud('load2', true)).toBeGreaterThan(loud('load2', false)); expect(loud('fire', true)).toBeLessThan(loud('fire', false));
  });
});
