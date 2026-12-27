// The AI's way across the valley (lanes): every map can be crossed, on ground a tank can drive, and crews spread out.
import { describe, expect, it } from 'vitest';
import { generate, distToPolyline } from '../../src/realms/irontide/war/terrain';
import { Nav, STEP } from '../../src/realms/irontide/war/nav';

const SEEDS = [3, 11, 17, 23, 31, 41, 47, 53, 61, 71];
describe('the way across', () => {
  it.each(SEEDS)('map %i: from one base to the other without a cliff, and past every village', (seed) => {
    const T = generate(seed), N = new Nav(T), a = T.road[1], b = T.road[T.road.length - 2];
    for (const lane of [0, 1, 2, 3]) {
      const p = N.path(a[0], a[1], b[0], b[1], lane); expect(p.length).toBeGreaterThan(20); expect(p[p.length - 1]).toEqual([b[0], b[1]]);
      let last = a; for (const q of p) { expect(N.cost[N.cell(q[0], q[1])]).toBeLessThan(1000); expect(Math.hypot(q[0] - last[0], q[1] - last[1])).toBeLessThan(STEP * 4.5); last = q; }
    }
    for (const v of T.villages) expect(N.path(a[0], a[1], v.x, v.z, 1).every((q) => N.cost[N.cell(q[0], q[1])] < 1000)).toBe(true);
  });
  it('different crews take different ground, and roads are liked', () => {
    const T = generate(3), N = new Nav(T), a = T.road[1], b = T.road[T.road.length - 2], ways = [1, 2, 3, 4, 5].map((l) => N.path(a[0], a[1], b[0], b[1], l));
    let far = 0; for (const p of ways) for (const q of p) far = Math.max(far, Math.min(...ways[0].map((r) => Math.hypot(r[0] - q[0], r[1] - q[1])))); expect(far).toBeGreaterThan(80);
    const plain = N.path(a[0], a[1], b[0], b[1]); expect(plain.filter((q) => distToPolyline(q[0], q[1], T.road).d < 25).length / plain.length).toBeGreaterThan(0.4);
  });
  it('is quick enough to plan in the middle of a battle', () => { const T = generate(11), N = new Nav(T), t = performance.now(); for (let i = 0; i < 10; i++) N.path(T.road[1][0], T.road[1][1], T.road[40][0], T.road[40][1], i); expect((performance.now() - t) / 10).toBeLessThan(40); });
});
