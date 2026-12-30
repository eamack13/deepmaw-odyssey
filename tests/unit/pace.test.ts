import { describe, expect, it } from 'vitest';
import { Pace } from '../../src/engine/pace';

const run = (p: Pace, sec: number, ms: (s: number) => number) => { let n = 0; for (let t = 0; t < sec * 1000;) { const d = ms(p.scale); t += d; if (p.tick(d)) n++; } return n; };
describe('the size of the picture follows the machine', () => {
  it('stays whole on a machine that keeps up', () => { const p = new Pace(); expect(run(p, 60, () => 16.7)).toBe(0); expect(p.scale).toBe(1); });
  it('steps down until it is smooth, and no further than half', () => { const p = new Pace(); run(p, 10, (s) => 16.7 + Math.max(0, s - 0.82) * 60); expect(p.scale).toBeGreaterThan(0.75); expect(p.scale).toBeLessThan(0.95); const q = new Pace(); run(q, 60, () => 40); expect(q.scale).toBe(0.5); });
  it('comes back once a hard moment is over', () => { const p = new Pace(); run(p, 8, () => 30); expect(p.scale).toBeLessThan(0.8); run(p, 90, () => 16.7); expect(p.scale).toBe(1); });
  it('does not flicker between two sizes', () => { const p = new Pace(); const n = run(p, 300, (s) => (s > 0.85 ? 24 : 16.7)); expect(n).toBeLessThan(14); });
  it('a machine far behind draws less within a few seconds, and gets it all back when it can', () => { const p = new Pace(); run(p, 6, () => 60); expect(p.scale).toBe(0.5); expect(p.ease).toBeGreaterThan(0); run(p, 60, () => 300); expect([p.scale, p.ease]).toEqual([0.5, 2]); run(p, 260, () => 16.7); expect([p.scale, p.ease]).toEqual([1, 0]); });
  it('pays no heed to a hidden tab', () => { const p = new Pace(); expect(run(p, 20, () => 900)).toBe(0); });
});
