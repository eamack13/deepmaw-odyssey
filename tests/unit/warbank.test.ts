import { describe, it, expect } from 'vitest';
import { generate, heightAt, distToPolyline, SIZE, HALF } from '../../src/realms/irontide/war/terrain';
import { bankPlan } from '../../src/realms/irontide/war/bank';
import { ROAD, sideMap } from '../../src/realms/irontide/war/ground';
describe('the river bank and the road', () => {
  const T = generate(3);
  it('stones and reeds lie along the water, none on the road, none in midstream', () => {
    const P = bankPlan(T); expect(P.filter((p) => p[3]).length).toBeGreaterThan(200); expect(P.filter((p) => !p[3]).length).toBeGreaterThan(400);
    for (const [x, z, , kind] of P) { const up = heightAt(T, x, z) - T.waterY; expect(up).toBeGreaterThan(-3); expect(up).toBeLessThan(kind ? 0.7 : 6); expect(distToPolyline(x, z, T.road).d).toBeGreaterThan(8.9); }
  });
  it('the road knows its left from its right, all the way along: 14 steps a metre on either side', () => {
    const M = sideMap(T), at = (x: number, z: number) => M[Math.floor((z + HALF) / SIZE * ROAD) * ROAD + Math.floor((x + HALF) / SIZE * ROAD)];
    let n = 0; for (let i = 3; i < T.road.length - 4; i++) { const [a, b] = [T.road[i], T.road[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      const l = at(mx + dz / L * 5, mz - dx / L * 5), r = at(mx - dz / L * 5, mz + dx / L * 5); if (Math.max(Math.abs(mx), Math.abs(mz)) > HALF - 20) continue; n++; expect(l).toBeGreaterThan(160); expect(r).toBeLessThan(96); }
    expect(n).toBeGreaterThan(5);
  });
});
