// The tank sight tells the truth at every angle (overhaul §6, "Scope").
import { describe, expect, it } from 'vitest';
import { bearing, dropMarks, magnification, sightFov } from '../../src/realms/irontide/war/scope';

const g = 9.82, H = 800;
describe('the gunner’s sight', () => {
  it('a shell fired down the middle passes through the mark for its range, aiming down, level and up', () => {
    for (const pitch of [-0.4, -0.2, 0, 0.15, 0.35, 0.6]) for (const v of [260, 420, 700]) for (const zoom of [0, 1, 2]) {
      const fov = sightFov(zoom), px = H / 2 / Math.tan(fov * Math.PI / 360);
      for (const m of dropMarks(pitch, v, g, fov, H, H * 0.45)) {
        // fly it: how far below the line of sight is it, seen from the gun, when it is m.r metres out?
        let x = 0, y = 0, vy = v * Math.sin(pitch); const vx = v * Math.cos(pitch), dt = 1 / 2000; while (Math.hypot(x, y) < m.r) { vy -= g * dt; x += vx * dt; y += vy * dt; }
        const seen = Math.tan(pitch - Math.atan2(y, x)) * px; expect(Math.abs(seen - m.y)).toBeLessThan(3);
      }
    }
  });
  it('marks go down the glass in order, never on top of each other, and stay put from frame to frame', () => {
    for (let p = -0.6; p < 0.9; p += 0.05) { const a = dropMarks(p, 420, g, sightFov(0), H, 360), b = dropMarks(p + 1e-5, 420, g, sightFov(0), H, 360); a.forEach((m, i) => { expect(Number.isFinite(m.y)).toBe(true); if (i) { expect(m.r).toBeGreaterThan(a[i - 1].r); expect(m.y - a[i - 1].y).toBeGreaterThanOrEqual(9); } if (b[i] && b[i].r === m.r) expect(Math.abs(b[i].y - m.y)).toBeLessThan(0.1); }); }
  });
  it('the hit marker points to the side the blow came from, whichever way you face', () => {
    const me = { x: 40, z: -7 };
    for (let yaw = 0; yaw < 6.3; yaw += 0.4) {
      const look = { x: Math.sin(yaw), z: Math.cos(yaw) }, right = { x: -Math.cos(yaw), z: Math.sin(yaw) }, at = (f: number, r: number) => ({ x: me.x + look.x * f + right.x * r, z: me.z + look.z * f + right.z * r });
      expect(bearing(look, me, at(90, 0))).toBeCloseTo(0); expect(bearing(look, me, at(0, 50))).toBeCloseTo(Math.PI / 2); expect(bearing(look, me, at(0, -50))).toBeCloseTo(-Math.PI / 2); expect(Math.abs(bearing(look, me, at(-20, 0)))).toBeCloseTo(Math.PI);
    }
  });
  it('the zoom label only ever goes up with the zoom', () => { let last = 0; for (let z = 0; z <= 2.001; z += 0.34) { const m = magnification(z); expect(m).toBeGreaterThan(last); last = m; } expect(magnification(0)).toBeGreaterThanOrEqual(4); });
});
