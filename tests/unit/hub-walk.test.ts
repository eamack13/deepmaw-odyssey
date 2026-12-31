import { describe, expect, it } from 'vitest';
import { CityWorld, RUN, WALK, Walker } from '../../src/realms/nexus/own/walk';
import { clearAt, FollowCam, reach } from '../../src/realms/nexus/own/follow';
import { inTheWay, twoShot } from '../../src/realms/nexus/own/twoshot';
const flat = () => new CityWorld(() => 0), go = (b: Walker, s: number, x: number, z: number, v = WALK, dt = 1 / 60) => { for (let t = 0; t < s - 1e-6; t += dt) b.step(dt, x, z, false, v); };
describe('walking', () => {
  it('takes about a fifth of a second to get going and a quarter to stop', () => {
    const b = new Walker(flat()); b.place(0, 0); go(b, 0.1, 0, 1); expect(b.pace).toBeGreaterThan(1.5); expect(b.pace).toBeLessThan(3); go(b, 0.12, 0, 1); expect(b.pace).toBeCloseTo(WALK, 2);
    go(b, 0.12, 0, 0); expect(b.pace).toBeGreaterThan(1.5); go(b, 0.16, 0, 0); expect(b.pace).toBe(0); expect(b.moving).toBe(false); go(b, 0.3, 0, 1, RUN); expect(b.pace).toBeCloseTo(RUN, 2);
  });
  it('slides round a corner instead of catching on it', () => { for (const off of [0.05, 0.2, 0.35]) { const w = flat(); w.box(0, 5, 2, 2, 0, 3); const b = new Walker(w); b.place(1 + off, 0); go(b, 3, 0, 1); expect(b.z, 'offset ' + off).toBeGreaterThan(9); } });
  it('slides along slanted and round things', () => { const w = flat(); w.poly([[-3, 4], [3, 7], [3, 7.4], [-3, 4.4]], 0, 3); const b = new Walker(w); b.place(0, 0); go(b, 4, 0, 1); expect(b.z).toBeGreaterThan(8); const q = flat(); q.disc(0.1, 4, 1, 0, 3); const c = new Walker(q); c.place(0, 0); go(c, 3, 0, 1); expect(c.z).toBeGreaterThan(6); });
  it('stops at a flat wall and never drifts along it', () => { const w = flat(); w.box(0, 5, 20, 0.3, 0, 3); const b = new Walker(w); b.place(0, 0); go(b, 3, 0, 1, RUN); expect(b.x).toBeCloseTo(0, 3); expect(b.z).toBeLessThan(4.5); });
  it('never goes through a thin wall, even running on a slow computer', () => { const w = flat(); w.box(0, 5, 20, 0.12, 0, 3); const b = new Walker(w); b.place(0, 0); go(b, 3, 0, 1, RUN, 0.1); expect(b.z).toBeLessThan(5); });
  it('goes along the edge of the ground, never over it', () => { const w = new CityWorld((x, z) => (z < 5 + x * 0.4 && x < 40 ? 0 : null)); const b = new Walker(w); b.place(0, 0); go(b, 4, 0.2, 1); expect(b.y).toBe(0); expect(b.x).toBeGreaterThan(1); });
  it('walks down stairs with both boots on them', () => { const w = new CityWorld((_, z) => -0.16 * Math.max(0, Math.min(8, Math.floor(z / 0.4)))); const b = new Walker(w); b.place(0, -1); let air = 0, last = 0, jump = 0; for (let i = 0; i < 90; i++) { last = b.shown; b.step(1 / 60, 0, 1, false, RUN); if (!b.grounded) air++; jump = Math.max(jump, Math.abs(b.shown - last)); } expect(air).toBe(0); expect(b.y).toBeCloseTo(-1.28); expect(jump).toBeLessThan(0.09); });
});
describe('the camera', () => {
  it('is never inside a wall, wherever he stands and wherever it points', () => { const w = flat(); for (let i = 0; i < 40; i++) w.turned((i * 7) % 30 - 15, (i * 13) % 34 - 17, 1 + (i % 4), 1 + (i % 3), i * 0.7, 0, 1 + (i % 5)); const cam = new FollowCam(), b = new Walker(w); let n = 0; for (let i = 0; i < 2000; i++) { const x = ((i * 0.618) % 1) * 30 - 15, z = ((i * 0.377) % 1) * 34 - 17; if (w.blocked(x, z, 0, 0.1) || !(b.place(x, z, 0), b.canStand(x, z))) continue; cam.yaw = i; const p = cam.stand(w, 1 / 60, x, 0, z); if (Math.hypot(p[0] - x, p[1] - 1.5, p[2] - z) > 0.6) { n++; expect(clearAt(w, ...p, 0.1)).toBe(true); } } expect(n).toBeGreaterThan(600); });
  it('comes in at once and goes back slowly', () => { const w = flat(), cam = new FollowCam(); cam.yaw = 0; cam.stand(w, 1 / 60, 0, 0, 0); w.box(0, 3, 4, 0.4, 0, 4); const near = cam.stand(w, 1 / 60, 0, 0, 0)[2]; expect(near).toBeLessThan(2.8); const back = cam.stand(flat(), 1 / 60, 0, 0, 0)[2]; expect(back).toBeLessThan(near + 0.3); });
  it('leaves you alone for two seconds after you touch it', () => { const cam = new FollowCam(); cam.yaw = 1; cam.touch(); cam.tick(1.9); cam.trail(0.1, 0, 5); expect(cam.yaw).toBe(1); cam.tick(0.2); cam.trail(0.1, 0, 5); expect(cam.yaw).not.toBe(1); });
});
describe('two people talking', () => {
  it('is filmed from somewhere both can be seen, even against a wall', () => { const w = flat(); w.box(2.2, 0, 0.4, 20, 0, 5); const s = twoShot(w, [1, 0, 0], [1, 0, 2]); expect(s.cam[0]).toBeLessThan(1); expect(reach(w, s.cam, [1, 1.5, 2], 0.05)).toBe(1); });
  it('knows who is in the way', () => { expect(inTheWay(0, 1, [1, 1, -1], [0, 0, 0], [0, 0, 2])).toBe(true); expect(inTheWay(5, 1, [1, 1, -1], [0, 0, 0], [0, 0, 2])).toBe(false); });
});
