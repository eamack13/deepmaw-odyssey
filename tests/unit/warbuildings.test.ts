// Iron Tide's houses break where they are hit, fall when nothing holds them, and leave their rubble (overhaul §6).
import { beforeAll, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { Row } from '../../src/realms/irontide/war/row';
import { Building, shatter } from '../../src/realms/irontide/war/buildings';
import { mulberry } from '../../src/realms/irontide/war/terrain';

beforeAll(() => { THREE.TextureLoader.prototype.load = () => new THREE.Texture(); });
const area = (p: [number, number][]) => { let a = 0; p.forEach((q, i) => { const r = p[(i + 1) % p.length]; a += q[0] * r[1] - r[0] * q[1]; }); return Math.abs(a / 2); };
const run = (b: Building, s = 8) => { for (let i = 0; i < s * 60; i++) b.step(1 / 60); };
const bounds = (b: Building) => new THREE.Box3().setFromObject(b.group);

describe('the houses', () => {
  it('Voronoi cells tile a gable wall exactly: no gaps, no overlaps', () => {
    const wall: [number, number][] = [[-4, 0], [4, 0], [4, 5], [0, 8], [-4, 5]]; const cells = shatter(wall, 1.25, mulberry(4));
    expect(cells.length).toBeGreaterThan(25); expect(cells.reduce((s, c) => s + area(c), 0)).toBeCloseTo(area(wall), 3);
  });
  it('a shell makes a hole, not a ruin; the pieces land and stop on the ground', () => {
    const b = new Building(9, 7, 7, 0, 11), n = b.hit(new THREE.Vector3(1, 3.5, 3.5), 1.4); expect(n).toBeGreaterThan(2); expect(b.standing).toBeGreaterThan(0.7); expect(b.standing).toBeLessThan(1);
    expect(b.falling).toBe(1); run(b); expect(b.falling).toBe(0); expect(b.restTop()).toBeLessThan(2.2);
  });
  it.each([0, 1, 2, 3])('kind %i: knocking out the foot of a wall brings down what stood on it', (k) => {
    const b = new Building(9, 7, 7.5, k, 5); const small = new Building(9, 7, 7.5, k, 5); const top = small.hit(new THREE.Vector3(0, 7, 3.5), 1.5); let n = 0; for (const x of [-3, -1, 1, 3]) n += b.hit(new THREE.Vector3(x, 0.8, 3.5), 1.8); expect(n).toBeGreaterThan(top);
  });
  it('a collapse leaves a low heap near its own footprint, for good, in a handful of draws', () => {
    for (const k of [0, 1, 2, 3]) { const b = new Building(10, 8, 7, k, 20 + k), h0 = bounds(b).max.y; b.collapse(new THREE.Vector3(0, 2, 4)); run(b); const o = bounds(b); expect(b.down).toBe(true); expect(o.max.y).toBeLessThan(h0 * 0.45); expect(o.max.y).toBeGreaterThan(0.8); expect(Math.max(o.max.x, -o.min.x, o.max.z, -o.min.z)).toBeLessThan(18); expect(b.group.children.length).toBeLessThanOrEqual(7); }
  });
  it('the same seed breaks the same way', () => { const a = new Building(9, 7, 6, 1, 3), b = new Building(9, 7, 6, 1, 3), p = new THREE.Vector3(2, 2, 3.4); expect(a.hit(p, 1.6)).toBe(b.hit(p.clone(), 1.6)); expect(a.standing).toBe(b.standing); });
  it('a row of houses is a handful of draws, and a house keeps its place in it when it is shot down', () => {
    const R = new Row(6), hs = Array.from({ length: 6 }, (_, i) => { const b = new Building(8, 7, 6, i % 3, 40 + i); b.group.position.set(i * 20, 0, 0); b.join(R); return b; });
    expect(R.draws).toBeLessThanOrEqual(8); for (const h of hs) expect(h.group.children.filter((c) => c.name === 'still')).toHaveLength(0);
    const kinds = ['plaster', 'bricks', 'stone', 'worn', 'roof', 'timber', 'glass'], all = () => kinds.reduce((a, k) => a + R.count(k), 0), before = all(); expect(before).toBeGreaterThan(12);
    for (let k = 0; k < 5; k++) for (const h of hs) { h.hit(new THREE.Vector3(3, 2 + k * 0.6, 1), 2.4, 1); for (let i = 0; i < 60 * 6; i++) h.step(1 / 60); } hs[2].collapse(new THREE.Vector3(0, 1, 0)); for (let i = 0; i < 60 * 8; i++) hs[2].step(1 / 60);
    expect(all()).toBeGreaterThan(6); expect(R.count('roof')).toBe(6); R.dispose();
  });
});
