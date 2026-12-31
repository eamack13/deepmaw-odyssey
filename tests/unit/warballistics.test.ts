// Shells land where the guns think they will, and the crosshair and the armour tell the same story.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { LOOSE, PROJ, looseness, penAt, steady, steadyOf, stray, alongPath, fallTo, gunAngles, heightAtRange, intercept, layOn, solveCharge, solveElevation, stepBallistic, toward } from '../../src/realms/irontide/war/ballistics';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z); let seed = 5; const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** fly the real step and say how near it came to a point */
const nearest = (p: THREE.Vector3, v: THREE.Vector3, drag: number, at: THREE.Vector3) => { let m = 1e9; const q = p.clone(); for (let i = 0; i < 6000; i++) { q.copy(p); stepBallistic(p, v, drag); const ab = p.clone().sub(q), f = Math.max(0, Math.min(1, at.clone().sub(q).dot(ab) / ab.lengthSq())), d = q.addScaledVector(ab, f).distanceTo(at); if (d > m + 20) break; m = Math.min(m, d); } return m; };
describe('the guns', () => {
  it('a flat shot lands on its point, near or far, up or down', () => {
    for (const v of [260, 366, 430]) for (const R of [60, 300, 900, 1500]) for (const dy of [-60, 0, 60]) { const e = solveElevation(R, dy, v, 0.01); if (e === null) { expect(v).toBe(260); continue; } expect(Math.abs(heightAtRange(R, e, v, 0.01)!.y - dy)).toBeLessThan(0.02); }
    expect(solveElevation(20000, 0, 420, 0.01)).toBeNull();
  });
  it('the drop is the one in the table: 4, 17 and 39 metres for armour piercing', () => { for (const [d, t, y] of [[400, 0.9, 4], [800, 1.9, 17], [1200, 2.8, 39]]) { const h = heightAtRange(d, 0, 430, 0.01)!; expect(Math.abs(-h.y - y)).toBeLessThan(1.5); expect(Math.abs(h.t - t)).toBeLessThan(0.1); } });
  it('on any slope, with the turret any way round, the barrel’s own direction lands the shell', () => {
    for (let i = 0; i < 300; i++) {
      const hull = new THREE.Quaternion().setFromEuler(new THREE.Euler((R() - 0.5) * 0.7, R() * 6.28, (R() - 0.5) * 0.7, 'YXZ')), a = R() * 6.28, d = 100 + R() * 1400, at = V(Math.sin(a) * d, (R() - 0.5) * 100, Math.cos(a) * d), dir = layOn(V(), at, 430, 0.01)!, g = gunAngles(dir, hull);
      const barrel = V(0, 0, 1).applyQuaternion(hull.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-g.pitch, g.yaw, 0, 'YXZ')))); expect(nearest(V(), barrel.multiplyScalar(430), 0.01, at)).toBeLessThan(0.1);
    }
  });
  // artillery used to fire at full charge and near vertical: its shells flew for most of a minute and ran out before they landed
  it('a howitzer’s shell lands on its point within twenty seconds at any range it uses', () => { for (const a of [0.52, 0.87]) for (const d of [80, 400, 1200, 1600]) for (const dy of [-30, 0, 30]) { const c = solveCharge(d, dy, a, 0.01), h = heightAtRange(d, a, c.v, 0.01)!; expect(Math.abs(h.y - dy)).toBeLessThan(0.6); expect(h.t).toBeLessThan(21); expect(Math.abs(h.t - c.t)).toBeLessThan(0.2); } });
  it('bullets meet a plane that flies across, dives or climbs, whether or not the shooter moves', () => {
    for (const d of [200, 400, 600, 800, 1000]) for (const mine of [V(), V(20, 0, 95)]) for (const tv of [V(110, 0, 0), V(-60, -50, 40)]) {
      const at = V(-50, 40, d), L = intercept(V(), mine, at, tv, PROJ.bullet.speed, PROJ.bullet.drag)!; const p = V(), v = mine.clone().addScaledVector(L.dir, PROJ.bullet.speed), t = at.clone(); let m = 1e9;
      for (let i = 0; i < 600; i++) { const q = p.clone(), u = t.clone(); stepBallistic(p, v, PROJ.bullet.drag); t.addScaledVector(tv, 1 / 120); for (let f = 0; f < 1; f += 0.05) m = Math.min(m, q.clone().lerp(p, f).distanceTo(u.clone().lerp(t, f))); } expect(m).toBeLessThan(0.5);
    }
  });
  it('a bomb falls on its marker, and the gun mark lies on the shell’s own path', () => {
    const p = V(0, 900, 0), v = V(80, -10, 30), m = fallTo(p, v, 0.01, () => 0)!, q = p.clone(), w = v.clone(); while (q.y > 0) stepBallistic(q, w, 0.01); expect(Math.hypot(q.x - m.x, q.z - m.z)).toBeLessThan(1);
    const dir = toward(3, 4, 0.02), at = alongPath(V(0, 50, 0), dir, 430, 0.01, 700); expect(at.distanceTo(V(0, 50, 0))).toBeCloseTo(700, 0); expect(nearest(V(0, 50, 0), dir.clone().multiplyScalar(430), 0.01, at)).toBeLessThan(0.01);
  });
  it('the aiming circle: 0.8 m at 800 m when still, five times that at the most, and it closes in a second or two', () => {
    const S = steadyOf(60000), at800 = (r: number) => Math.tan(r) * 800; expect(at800(looseness(S, 0, 0, 0))).toBeCloseTo(0.8, 1); expect(looseness(S, 1, 1, 1) / S.min).toBeCloseTo(LOOSE, 5); expect(looseness(S, 1, 0, 0)).toBeGreaterThan(S.min * 3);
    let r = S.min * LOOSE, t = 0; while (r > S.min * 1.2 && t < 9) { r = steady(r, S.min, S, 1 / 60); t += 1 / 60; } expect(t).toBeGreaterThan(1.5); expect(t).toBeLessThan(2.6); let q = steadyOf(12000).min * LOOSE, tq = 0; while (q > steadyOf(12000).min * 1.2) { q = steady(q, steadyOf(12000).min, steadyOf(12000), 1 / 60); tq += 1 / 60; } expect(tq).toBeLessThan(t);
  });
  it('no shell ever leaves the circle, and they fall all round it', () => { const d = new THREE.Vector3(0.3, 0.1, 1).normalize(); let worst = 0, n = 0, left = 0; for (let i = 0; i < 4000; i++) { const s = stray(d, 0.004, (i * 0.618034) % 1, (i * 0.414214) % 1), a = s.angleTo(d); worst = Math.max(worst, a); if (a < 0.002) n++; if (s.x * d.z - s.z * d.x > 0) left++; } expect(worst).toBeLessThan(0.00401); expect(worst).toBeGreaterThan(0.0038); expect(n / 4000).toBeGreaterThan(0.3); expect(left / 4000).toBeGreaterThan(0.45); expect(left / 4000).toBeLessThan(0.55); });
  it('solid shot loses about 12% of its bite by a kilometre, and high explosive none', () => { expect(penAt({ pen: 200, cal: 75, kind: 'ap' }, 1000)).toBeCloseTo(176, 0); expect(penAt({ pen: 50, cal: 75, kind: 'he' }, 1000)).toBe(50); });
});
