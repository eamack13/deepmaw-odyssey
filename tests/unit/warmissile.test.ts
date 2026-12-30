// Section 8: missiles you can beat three ways, guns that overheat, bombs that need time to arm and hurt out to 30 m.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Aircraft, PilotAssist, steerMissile, type Missile } from '../../src/realms/irontide/war/plane';
import { bombBlast } from '../../src/realms/irontide/war/armour';
import { PROJ, fallTo, stepBallistic } from '../../src/realms/irontide/war/ballistics';

/** fire one at a plane from `from` degrees off its tail, d metres away; the pilot breaks across it when `at` seconds are left, or drops flares then */
function shoot(from: number, d: number, o: { breakAt?: number; flareAt?: number; seed?: number } = {}) {
  const a = new Aircraft(new THREE.Vector3(0, 1200, 0), 0, 95, 0), P = new PilotAssist(), r = (from * Math.PI) / 180, pos = a.pos.clone().add(new THREE.Vector3(Math.sin(r) * d, 0, -Math.cos(r) * d)); let s = (o.seed ?? 1) * 7919; const R = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const m: Missile = { pos, vel: a.pos.clone().sub(pos).normalize().multiplyScalar(155), team: 1, target: a, life: 9, decoy: false, dmg: 1 }, fl: { pos: THREE.Vector3; vel: THREE.Vector3; team: 0 | 1 }[] = []; let near = 1e9, gone = 0, dropped = false, broke = false;
  for (let i = 0; i < 9 * 60; i++) {
    const to = a.pos.clone().sub(m.pos), eta = to.length() / Math.max(30, m.vel.dot(to) / to.length()); if (o.breakAt && eta < o.breakAt) broke = true; if (o.flareAt && eta < o.flareAt && !dropped) { dropped = true; for (let k = 0; k < 6; k++) fl.push({ pos: a.pos.clone(), vel: new THREE.Vector3(Math.cos(k) * 14 + a.vel.x * 0.6, 7, Math.sin(k) * 14 + a.vel.z * 0.6), team: 0 }); }
    const side = a.right().dot(to) < 0 ? 1 : -1; a.step(1 / 60, P.step(1 / 60, { pitch: broke ? 1 : 0, roll: broke ? side : 0, yaw: 0, free: broke }, a, 1), 0); for (const f of fl) { f.vel.y -= 0.1; f.pos.addScaledVector(f.vel, 1 / 60); } if (dropped && (gone += 1 / 60) > 3.2) fl.length = 0; steerMissile(m, 1 / 60, fl, R); near = Math.min(near, m.pos.distanceTo(a.pos)); if (near < 3) break;
  }
  return { near, decoy: m.decoy, lost: !!m.lost };
}
describe('missiles', () => {
  it('one that is ignored hits, from any side', () => { for (const f of [0, 40, 90, 140, 180]) for (const d of [700, 1200]) expect([f, d, shoot(f, d).near < 8]).toEqual([f, d, true]); });
  it('a hard turn across its path in the last two seconds beats it; begun far too early, with it behind you, it does not', () => { const t = (at: number, A: number[]) => A.flatMap((f) => [800, 1200].map((d) => shoot(f, d, { breakAt: at }).near >= 8)).filter(Boolean).length; const good = t(1.7, [20, 40, 60, 90, 120]), early = t(6, [20, 40, 60]); expect(good).toBeGreaterThanOrEqual(8); expect(early).toBeLessThanOrEqual(2); });
  it('flares beat it when it is close and you are not in line with it', () => { const n = (f: number, at: number) => [...Array(10)].filter((_, i) => shoot(f, at > 5 ? 1800 : 1100, { flareAt: at, seed: i + 1 }).near >= 8).length; const side = n(70, 2.5), tail = n(0, 2.5), soon = n(70, 14); expect(side).toBeGreaterThanOrEqual(8); expect(tail).toBeLessThan(side); expect(soon).toBeLessThan(side - 3); });
  it('from too far astern it runs out of breath', () => { expect(shoot(0, 2300).near).toBeGreaterThan(8); });
});
describe('guns and bombs', () => {
  it('the guns get too hot after five seconds and are cool three seconds later', () => { const a = new Aircraft(new THREE.Vector3(0, 900, 0), 0, 95, 0); a.heat = 1; a.hot = true; let t = 0; while (a.hot && t < 9) { a.step(1 / 60, { g: 1, roll: 0, yaw: 0, throttle: 0.8 }, 0); t += 1 / 60; } expect(t).toBeGreaterThan(2); expect(t).toBeLessThan(3.1); });
  it('a bomb is deadly to 16 m, hurts to 30, and does nothing past that', () => { expect(bombBlast(900, 15, 20)).toBeGreaterThan(800); expect(bombBlast(900, 22, 20)).toBeGreaterThan(100); expect(bombBlast(900, 30, 20)).toBe(0); });
  it('300 bombs from any height, speed and dive land within a metre of their marker, on hills and against walls', () => {
    let worst = 0, s = 5; const R = () => ((s = (s * 48271) % 2147483647) / 2147483647), hill = (x: number, z: number) => 20 + 14 * Math.sin(x / 90) * Math.cos(z / 70), wall = (p: THREE.Vector3, q: THREE.Vector3) => { if ((p.z - 600) * (q.z - 600) > 0 || p.z === q.z) return null; const at = p.clone().lerp(q, (600 - p.z) / (q.z - p.z)); return at.y < 60 ? at : null; };
    for (let i = 0; i < 300; i++) { const p = new THREE.Vector3(R() * 200 - 100, 60 + R() * 900, -200), v = new THREE.Vector3(R() * 40 - 20, 30 - R() * 120, 45 + R() * 100), m = fallTo(p, v, PROJ.bomb.drag, hill, wall)!; const q = p.clone(), w = v.clone(); let hit: THREE.Vector3 | null = null; while (!hit) { const was = q.clone(); stepBallistic(q, w, PROJ.bomb.drag, 1 / 120); hit = wall(was, q) ?? (q.y <= hill(q.x, q.z) ? was.clone().lerp(q, (was.y - hill(was.x, was.z)) / (was.y - hill(was.x, was.z) + hill(q.x, q.z) - q.y)) : null); } worst = Math.max(worst, hit.distanceTo(m)); }
    expect(worst).toBeLessThan(1);
  });
});
