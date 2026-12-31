// The tank sight tells the truth at every angle (overhaul §6, "Scope").
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { alongPath, layOn, toward } from '../../src/realms/irontide/war/ballistics';
import { PLAIN_FOV, ZOOMS, bearing, dropMarks, sightFov, sightPoint } from '../../src/realms/irontide/war/scope';

const H = 800, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
describe('the gunner’s sight', () => {
  // what the sight shows is what the shell does, on any lean of the hull, with the sight set for any range
  it('put a mark on something that far away and the shell goes through it', () => {
    for (const pitch of [-0.3, -0.1, 0, 0.15, 0.35]) for (const v of [366, 430]) for (const sight of [200, 800]) for (const mag of ZOOMS) {
      const look = toward(3, 4, pitch), eye = V(5, 60, 5), muzzle = eye.clone().addScaledVector(look, 6).add(V(0, -0.9, 0)), fov = sightFov(mag), px = H / 2 / Math.tan(fov * Math.PI / 360);
      const right = V(0, 1, 0).cross(look).normalize(), up = look.clone().cross(right).normalize(), dir = layOn(muzzle, sightPoint(eye, look, sight), v, 0.01)!, marks = dropMarks(eye, look, muzzle, v, 0.01, sight, fov, H, H * 0.45);
      if (mag === 3 && sight === 200) expect(marks.length).toBeGreaterThan(2);
      for (const m of marks) { // the point that mark is on, m.r metres off, against where the shell is by then
        const a = Math.atan(m.y / px), on = eye.clone().addScaledVector(look, Math.cos(a) * m.r).addScaledVector(up, -Math.sin(a) * m.r), p = alongPath(muzzle, dir, v, 0.01, m.r, eye); expect(p.distanceTo(on)).toBeLessThan(0.6);
      }
      expect(alongPath(muzzle, dir, v, 0.01, sight, eye).distanceTo(sightPoint(eye, look, sight))).toBeLessThan(0.1); // and the middle hits at the range the sight is set for
    }
  });
  it('marks go down the glass in order, never on top of each other, and stay put from frame to frame', () => {
    for (let p = -0.6; p < 0.6; p += 0.05) { const at = (q: number) => dropMarks(V(), toward(0, 1, q), V(0, -0.9, 5), 430, 0.01, 200, sightFov(5), H, 360), a = at(p), b = at(p + 1e-5); a.forEach((m, i) => { expect(Number.isFinite(m.y)).toBe(true); if (i) { expect(m.r).toBeGreaterThan(a[i - 1].r); expect(m.y - a[i - 1].y).toBeGreaterThanOrEqual(14); } if (b[i]?.r === m.r) expect(Math.abs(b[i].y - m.y)).toBeLessThan(0.5); }); }
  });
  it('the hit marker points to the side the blow came from, whichever way you face', () => {
    const me = { x: 40, z: -7 };
    for (let yaw = 0; yaw < 6.3; yaw += 0.4) {
      const look = { x: Math.sin(yaw), z: Math.cos(yaw) }, right = { x: -Math.cos(yaw), z: Math.sin(yaw) }, at = (f: number, r: number) => ({ x: me.x + look.x * f + right.x * r, z: me.z + look.z * f + right.z * r });
      expect(bearing(look, me, at(90, 0))).toBeCloseTo(0); expect(bearing(look, me, at(0, 50))).toBeCloseTo(Math.PI / 2); expect(bearing(look, me, at(0, -50))).toBeCloseTo(-Math.PI / 2); expect(Math.abs(bearing(look, me, at(-20, 0)))).toBeCloseTo(Math.PI);
    }
  });
  it('the glass has four steps, three to ten times', () => { expect(ZOOMS).toEqual([3, 5, 7, 10]); for (const m of ZOOMS) expect(Math.tan(PLAIN_FOV * Math.PI / 360) / Math.tan(sightFov(m) * Math.PI / 360)).toBeCloseTo(m, 5); });
});
