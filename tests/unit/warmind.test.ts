// The enemy's head, piece by piece: what a crew can see and how fast, what it remembers, where it aims, and how it drives.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { generate, heightAt } from '../../src/realms/irontide/war/terrain';
import { Nav } from '../../src/realms/irontide/war/ai/nav';
import { drive, newDrive, type Other } from '../../src/realms/irontide/war/ai/driver';
import { clear, noticeTime, through, whereNow } from '../../src/realms/irontide/war/ai/senses';
import { errorAt, newGun, track, weakSpot } from '../../src/realms/irontide/war/ai/gunner';

describe('senses', () => {
  it('a moving tank at 200 m takes about 0.4 s to notice, a still one in bushes at 700 m about 3 s, and firing gives it away', () => { expect(noticeTime(200, 8, 0, false)).toBeCloseTo(0.4, 1); expect(noticeTime(700, 0, 1, false)).toBeGreaterThan(2.6); expect(noticeTime(700, 0, 1, false)).toBeLessThan(3.6); expect(noticeTime(700, 0, 1, true)).toBe(0); });
  it('a wall blocks sight, and not from above it or beside it', () => { const w = { x: 0, z: 0, w: 8, d: 6, h: 5, rot: 0.4, y: 0 }, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z); expect(through(v(-20, 2, 0), v(20, 2, 0), w)).toBe(true); expect(through(v(-20, 7, 0), v(20, 7, 0), w)).toBe(false); expect(through(v(-20, 2, 12), v(20, 2, 12), w)).toBe(false); expect(through(v(-20, 2, 0), v(20, 2, 0), { ...w, ruined: true })).toBe(false); });
  it('a hill blocks sight', () => { const T = generate(11); let hi = 0, lo = 0; for (let i = 0; i < 400; i++) { const x = ((i * 97) % 1600) - 800, z = ((i * 61) % 1600) - 800, a = new THREE.Vector3(x, heightAt(T, x, z) + 2, z), b = new THREE.Vector3(x + 300, heightAt(T, x + 300, z) + 2, z); let top = -99; for (let k = 1; k < 60; k++) top = Math.max(top, heightAt(T, x + 5 * k, z) - (a.y + ((b.y - a.y) * k) / 60)); if (top > 2) { hi++; expect(clear(T, [], a, b)).toBe(false); } else if (top < -1) lo++; } expect(hi).toBeGreaterThan(20); expect(lo).toBeGreaterThan(5); });
  it('a tank lost from sight is looked for where it was heading, but not for ever', () => { const c = { pos: new THREE.Vector3(0, 0, 0), vel: new THREE.Vector3(10, 0, 0), t: 5 }; expect(whereNow(c, 7).x).toBeCloseTo(20); expect(whereNow(c, 60).x).toBeCloseTo(30); });
});
describe('the gunner', () => {
  const hull = { len: 8, wid: 3.6, hgt: 2.4 };
  it('aims at the plate its shell goes through, and at the tracks when nothing gives', () => { const front = weakSpot(hull, [240, 60, 40, 20], 115, new THREE.Vector3(0.3, 0, 1)); expect(front.pierce).toBe(false); const side = weakSpot(hull, [240, 60, 40, 20], 115, new THREE.Vector3(1, 0, 0.2)); expect(side.pierce).toBe(true); expect(side.at.x).toBeGreaterThan(1); const none = weakSpot(hull, [240, 180, 160, 60], 95, new THREE.Vector3(1, 0, 0.3)); expect(none.pierce).toBe(false); expect(none.tracks).toBe(true); });
  it('its error drifts and never jumps, shrinks as shells land, and comes back when the target swerves', () => {
    const g = newGun(); let last: number | null = null; track(g, 1, { x: 0, z: 0 }, 0.016, 3.6, 1, () => 0.3); for (let i = 0; i < 600; i++) { track(g, 1, { x: 0, z: 0 }, 1 / 60, 3.6, 1, () => 0.3); const e = errorAt(g, 400).across; if (last !== null) expect(Math.abs(e - last)).toBeLessThan(0.05); last = e; }
    const before = g.err; g.land = 0.1; for (let i = 0; i < 12; i++) track(g, 1, { x: 0, z: 0 }, 1 / 60, 3.6, 1, () => 0.3); expect(g.err).toBeLessThan(before); const low = g.err; track(g, 1, { x: 9, z: 0 }, 1 / 60, 3.6, 1, () => 0.3); expect(g.err).toBeGreaterThan(low);
  });
});
describe('the driver', () => {
  const T = generate(11), nav = new Nav(T), start = T.road[8], end = T.road[30];
  /** a tank that does what the levers say, on a flat map with the same roads and walls */
  const run = (sec: number, others: Other[] = [], wall = false) => { const D = newDrive(), me = { id: 5, x: start[0], y: 1e3, z: start[1], fx: 0, fz: -1, speed: 0, mass: 1, lane: 1, team: 0 as const }; let h = Math.PI, t = 0, still = 0, lost = false, shut = 0; for (; t < sec; t += 1 / 30) { const r = drive(D, me, { x: end[0], z: end[1] }, nav, others, t, 1 / 30, null, () => null); lost ||= r.lost; const v = wall && t > 1 && t < 9 ? 0 : r.throttle * 13; me.speed += (v - me.speed) * 0.1; if (wall && t > 1 && t < 9) me.speed = 0; h += -r.steer * 0.9 * (me.speed < -0.5 ? -1 : 1) / 30; me.fx = Math.sin(h); me.fz = Math.cos(h); me.x += (me.fx * me.speed) / 30; me.z += (me.fz * me.speed) / 30; if (nav.shut(me.x, me.z)) shut++; if (Math.abs(me.speed) < 0.5) still += 1 / 30; if (Math.hypot(me.x - end[0], me.z - end[1]) < 10) break; } return { t, still, lost, shut, D, me }; };
  it('gets there without driving through anything shut', () => { const r = run(300); expect(r.t).toBeLessThan(290); expect(r.shut / 30).toBeLessThan(3); });
  it('held fast, it tries different ways out and then asks for somewhere else to go', () => { const r = run(12, [], true); expect(r.lost).toBe(true); });
});
describe('losses are gone round', () => {
  it('a road under fire costs more than the way beside it', () => { const T = generate(3), N = new Nav(T), a = T.road[6], b = T.road[24], mid = T.road[15], near = (p: [number, number][]) => Math.min(...p.flatMap((q, i) => { const o = i ? p[i - 1] : [a[0], a[1]]; return [0, 0.25, 0.5, 0.75, 1].map((k) => Math.hypot(o[0] + (q[0] - o[0]) * k - mid[0], o[1] + (q[1] - o[1]) * k - mid[1])); })); const calm = near(N.path(a[0], a[1], b[0], b[1], 0, 0)); for (let i = 0; i < 4; i++) N.underFire(0, mid[0], mid[1]); expect(near(N.path(a[0], a[1], b[0], b[1], 0, 0))).toBeGreaterThan(calm + 8); });
});
