// Iron Tide's plane under the player's keys: weighty, self-levelling, still able to loop and roll (polish notes, 2026-12-27).
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Aircraft, PilotAssist } from '../../src/realms/irontide/war/plane';

const K0 = { pitch: 0, roll: 0, yaw: 0, free: false };
const bank = (a: Aircraft) => Math.atan2(-a.right().y, a.up().y);
const heading = (a: Aircraft) => { const f = a.forward(); return Math.atan2(f.x, f.z); };
function fly(a: Aircraft, p: PilotAssist, secs: number, k: Partial<typeof K0> = {}, each?: () => void, throttle = 0.85) {
  for (let i = 0; i < Math.round(secs * 60); i++) { a.step(1 / 60, p.step(1 / 60, { ...K0, ...k }, a, throttle), 0); each?.(); }
}
const start = () => ({ a: new Aircraft(new THREE.Vector3(0, 600, 0), 0, 95, 0), p: new PilotAssist() });

describe('the plane under the keys', () => {
  it('flies level and straight with no keys held', () => {
    const { a, p } = start(); fly(a, p, 12);
    expect(Math.abs(bank(a))).toBeLessThan(0.03); expect(Math.abs(heading(a))).toBeLessThan(0.05); expect(Math.abs(a.pos.y - 600)).toBeLessThan(60);
  });
  it('a tap is gentle: a tenth of a second rolls it under half as far as holding the raw stick', () => {
    const { a, p } = start(); fly(a, p, 0.1, { roll: 1 }); fly(a, p, 0.1);
    const raw = start().a; for (let i = 0; i < 18; i++) raw.step(1 / 60, { g: 1, roll: 1, yaw: 0, throttle: 0.85 }, 0);
    expect(bank(a)).toBeGreaterThan(0.01); expect(bank(a)).toBeLessThan(bank(raw) * 0.5);
  });
  it('holding right banks (never past ~70°), turns right and keeps its height; letting go levels it', () => {
    const { a, p } = start(); let most = 0; fly(a, p, 5, { roll: 1 }, () => { most = Math.max(most, Math.abs(bank(a))); });
    expect(bank(a)).toBeGreaterThan(0.8); expect(most).toBeLessThan(1.25);
    expect(a.right().dot(new THREE.Vector3(-1, 0, 0))).toBeLessThan(0.9); // no longer facing the way it began
    const turned = Math.abs(heading(a)); expect(turned).toBeGreaterThan(0.8); expect(Math.abs(a.pos.y - 600)).toBeLessThan(110);
    fly(a, p, 3); expect(Math.abs(bank(a))).toBeLessThan(0.1);
  });
  it('Shift rolls all the way round; pulling up flies a loop', () => {
    const r = start(); let inverted = false; fly(r.a, r.p, 5, { roll: 1, free: true }, () => { inverted ||= r.a.up().y < -0.8; }); expect(inverted).toBe(true);
    const l = start(); let over = false; fly(l.a, l.p, 9, { pitch: 1 }, () => { over ||= l.a.up().y < -0.8; }, 1); expect(over).toBe(true);
  });
  it('a climb held too long does not end in a stall once the key is let go', () => {
    for (const hold of [0.8, 1.2, 1.5, 1.9]) { const { a, p } = start(); let stalled = 0; fly(a, p, hold, { pitch: 1 }); fly(a, p, 8, {}, () => { if (a.stall) stalled++; }); expect(stalled, `held ${hold} s`).toBe(0); expect(a.up().y).toBeGreaterThan(0.7); expect(a.pos.y).toBeGreaterThan(600); }
  });
  it('tops out near 400 km/h in level flight, and still climbs', () => {
    const { a, p } = start(); fly(a, p, 40, {}, undefined, 1); expect(a.speed * 3.6).toBeGreaterThan(340); expect(a.speed * 3.6).toBeLessThan(440);
    const y = a.pos.y; fly(a, p, 2.0, { pitch: 1 }, undefined, 1); fly(a, p, 5, {}, undefined, 1); expect(a.pos.y).toBeGreaterThan(y + 150);
  });
});
