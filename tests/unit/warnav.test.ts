// The AI's way across the valley (lanes): every map can be crossed, on ground a tank can drive, and crews spread out.
import { describe, expect, it } from 'vitest';
import { generate, distToPolyline, heightAt } from '../../src/realms/irontide/war/terrain';
import { Nav, STEP } from '../../src/realms/irontide/war/ai/nav';

const SEEDS = [3, 11, 17, 23, 31, 41, 47, 53, 61, 71];
describe('the way across', () => {
  it.each(SEEDS)('map %i: from one base to the other without a cliff, and past every village', (seed) => {
    const T = generate(seed), N = new Nav(T), a = T.road[1], b = T.road[T.road.length - 2];
    for (const lane of [0, 1, 2, 3]) {
      const p = N.path(a[0], a[1], b[0], b[1], lane); expect(p.length).toBeGreaterThan(12); expect(p[p.length - 1]).toEqual([b[0], b[1]]);
      let last = p[0]; for (const q of p) { expect(N.shut(q[0], q[1])).toBe(false); expect(Math.hypot(q[0] - last[0], q[1] - last[1])).toBeLessThan(STEP * 24);  last = q; }
    }
    for (const v of T.villages) expect(N.path(a[0], a[1], v.x, v.z, 1).every((q) => !N.shut(q[0], q[1]))).toBe(true);
  });
  it('different crews take different ground, and roads are liked', () => {
    const T = generate(3), N = new Nav(T), a = T.road[1], b = T.road[T.road.length - 2], ways = [1, 2, 3, 4, 5].map((l) => N.path(a[0], a[1], b[0], b[1], l));
    let far = 0; for (const p of ways) for (const q of p) far = Math.max(far, Math.min(...ways[0].map((r) => Math.hypot(r[0] - q[0], r[1] - q[1])))); expect(far).toBeGreaterThan(80);
    const plain = N.path(a[0], a[1], b[0], b[1]); expect(plain.filter((q) => distToPolyline(q[0], q[1], T.road).d < 25).length / plain.length).toBeGreaterThan(0.4);
  });
  it('is quick enough to plan in the middle of a battle', () => { const T = generate(11), N = new Nav(T), t = performance.now(); for (let i = 0; i < 10; i++) N.path(T.road[1][0], T.road[1][1], T.road[40][0], T.road[40][1], i); expect((performance.now() - t) / 10).toBeLessThan(40); });
});
describe('the fields and the railway', () => {
  it.each(SEEDS)('map %i: fields lie clear of the road, the river and each other', (seed) => {
    const T = generate(seed); expect(T.plots.length).toBeGreaterThanOrEqual(7);
    for (const p of T.plots) { expect(distToPolyline(p.x, p.z, T.road).d).toBeGreaterThan(20); expect(distToPolyline(p.x, p.z, T.river).d).toBeGreaterThan(45); for (const q of T.plots) if (q !== p) expect(Math.hypot(q.x - p.x, q.z - p.z)).toBeGreaterThan(40); }
  });
  it('the railway runs the length of the valley, gently, on dry level ground', () => {
    const T = generate(53, true); expect(T.rail.length).toBeGreaterThan(40);
    for (let i = 1; i < T.rail.length - 1; i++) { const [a, b, c] = [T.rail[i - 1], T.rail[i], T.rail[i + 1]], y = heightAt(T, b[0], b[1]); let t = Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1]); t -= Math.round(t / 6.2832) * 6.2832; expect(Math.abs(t)).toBeLessThan(0.3); expect(y).toBeGreaterThan(T.waterY + 1); if (Math.abs(b[1]) < 800) expect(Math.abs(heightAt(T, c[0], c[1]) - y)).toBeLessThan(5); }
  });
  it('in the water close beside a bridge the way out is away from it, not up its wall', () => { const T = generate(11), N = new Nav(T), b = T.bridges[0], at = (a: number, o: number): [number, number] => [b.x + Math.sin(b.rot) * a + Math.cos(b.rot) * o, b.z + Math.cos(b.rot) * a - Math.sin(b.rot) * o]; for (const o of [-13, 13, 5]) { const [x, z] = at(24, o), w = N.under(x, b.y - 5, z)!; expect(w).not.toBeNull(); const off = (w.x - b.x) * Math.cos(b.rot) - (w.z - b.z) * Math.sin(b.rot); expect(Math.sign(off)).toBe(Math.sign(o)); expect(Math.abs(off)).toBeGreaterThan(20); } const [x, z] = at(0, 30); expect(N.under(x, b.y - 5, z)).toBeNull(); });
});
