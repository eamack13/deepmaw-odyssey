// Shells land where the guns think they will, and the crosshair and the armour tell the same story.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { PROJ, alongPath, fallTo, gunAngles, heightAtRange, intercept, layOn, plateOf, solveCharge, solveElevation, stepBallistic, strike, toward } from '../../src/realms/irontide/war/ballistics';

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
});
describe('armour', () => {
  it('knows its plates', () => { expect(plateOf({ x: 0, y: 0, z: 1 })).toBe(0); expect(plateOf({ x: -1, y: 0, z: 0.2 })).toBe(1); expect(plateOf({ x: 0.1, y: 0, z: -1 })).toBe(2); expect(plateOf({ x: 0, y: 1, z: 0 })).toBe(3); });
  it('square on it goes in; leaned over it stops; steeper still it skates, unless it is a bursting shell', () => {
    expect(strike(180, 0, 270).what).toBe('pierce'); expect(strike(180, 0.95, 270).what).toBe('stop'); expect(strike(20, 1.3, 270).what).toBe('bounce'); expect(strike(20, 1.3, 270, true).what).not.toBe('bounce');
    let last = 0; for (let a = 0; a < 1.2; a += 0.1) { const e = strike(100, a, 1).eff; expect(e).toBeGreaterThan(last); last = e; }
  });
});
