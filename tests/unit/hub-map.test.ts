import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HOUSES, KEYS2, NOTES2, POSTS, STAIRS, TRIPS, veyGround, type P2 } from '../../src/realms/nexus/vey/map';
const DIR = 'src/realms/nexus/vey/', S = 0.4, k = (i: number, j: number) => i * 1000 + j;
const inHouse = (x: number, z: number, y: number) => HOUSES.some((h) => h.id !== 'inn' && x > h.x0 - 0.3 && x < h.x1 + 0.3 && z > h.z0 - 0.3 && z < h.z1 + 0.3 && y < h.y + h.h - 0.3);
/** walk outwards from a place over the bare plan: metres along the way to everywhere */
function from([x0, z0]: P2) {
  const D = new Map<number, number>(), H = new Map<number, number>(), i0 = Math.round(x0 / S), j0 = Math.round(z0 / S), q: number[][] = [[0, i0, j0]]; D.set(k(i0, j0), 0); H.set(k(i0, j0), veyGround(x0, z0)!);
  while (q.length) { let b = 0; for (let n = 1; n < q.length; n++) if (q[n][0] < q[b][0]) b = n; const [d, i, j] = q.splice(b, 1)[0], h = H.get(k(i, j))!; if (d > D.get(k(i, j))!) continue;
    for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [1, 2], [-2, 1], [-1, 2], [2, -1], [1, -2], [-2, -1], [-1, -2]]) { const x = (i + a) * S, z = (j + c) * S, y = veyGround(x, z), m = veyGround((i + a / 2) * S, (j + c / 2) * S); if (y === null || m === null || Math.abs(m - h) > 0.46 || Math.abs(y - m) > 0.46 || inHouse(x, z, y) || Math.hypot(x, z) < 5.9 || Math.hypot(x + 6, z - 17) < 3.3) continue; const e = d + Math.hypot(a, c) * S, id = k(i + a, j + c); if (e < (D.get(id) ?? Infinity) - 1e-9) { D.set(id, e); H.set(id, y); q.push([e, i + a, j + c]); } } }
  return D;
}
describe('the plan of the new city', () => {
  const D = from([2.7, 8.6]), at = (x: number, z: number) => { let b = Infinity; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) b = Math.min(b, D.get(k(Math.round(x / S) + a, Math.round(z / S) + c)) ?? Infinity); return b; };
  it('keeps every trip to Wren as short as the plan says', () => { for (const t of TRIPS) expect(at(...t.from) / 7, t.id).toBeLessThanOrEqual(t.s + 0.6); });
  it('has no lamp post you can’t walk up to', () => { POSTS.forEach(([x, z], i) => expect(at(x, z), 'post ' + (i + 1)).toBeLessThan(150)); });
  it('puts every note and key on something', () => { for (const [id, [x, , z]] of Object.entries(NOTES2)) expect(veyGround(x, z), id).not.toBeNull(); for (const [id, q] of Object.entries(KEYS2)) if (id !== 'k7') expect(veyGround(q.at[0], q.at[2]), id).not.toBeNull(); });
  it('has stairs you can climb without jumping', () => { for (const s of STAIRS) expect((s.hi - s.lo) / s.n, s.id).toBeLessThan(0.2); });
  it('keeps the houses out of each other', () => { for (const a of HOUSES) for (const b of HOUSES) if (a.id < b.id) { const x = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0), z = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0); expect(x > 0.02 && z > 0.02, `${a.id} in ${b.id}`).toBe(false); } });
  it('keeps every errand on one level', () => { for (const [x, z] of [[2.7, 8], [26, 10.6], [14.6, -2.6], [59, 8], [37, -12], [-14, 20], [4, -9]]) expect(Math.abs(veyGround(x, z)!)).toBeLessThan(0.05); });
});
describe('the new city', () => {
  it('takes nothing from the old one', () => { for (const f of readdirSync(DIR, { recursive: true }) as string[]) if (f.endsWith('.ts')) expect(readFileSync(DIR + f, 'utf8'), f).not.toMatch(/from '[^']*\/(districts|bureau|landmarks)'/); });
});
