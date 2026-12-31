import { describe, expect, it } from 'vitest';
import { CityWorld } from '../../src/realms/nexus/own/walk';
import { GROUND } from '../../src/realms/nexus/places';
import { SQUARE, inPoly } from '../../src/realms/nexus/vey/map';
import { Ball } from '../../src/realms/nexus/vey/ball';
import { GOAL, SCENES2, STANDING } from '../../src/realms/nexus/vey/square';

const things = Object.values(SCENES2) as readonly (readonly [number, number, number])[];
const off = (x: number, z: number, a: number[], b: number[]) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
describe('Lamp Square', () => {
  it('keeps every way to Wren clear', () => { // Steps, Iron Gate, Sky Stair, the Market, the inn, the Lantern Stair
    for (const from of [[0, 27], [10.4, 22.8], [13, -10], [13.4, 8.75], [-13.4, 18.2], [-7.8, 1.3]]) for (const [x, z, r] of things) expect(off(x, z, from, [3, 9.2]), `${from} past ${x},${z}`).toBeGreaterThan(r + 0.35);
  });
  it('has nowhere with more than twelve metres of bare paving', () => {
    const near = [...things.map(([x, z, r]) => [x, z, r]), [0, 0, 5.5], [-6, 17, 3], [3.8, 13.4, 0.3], [6.9, 25.4, 0.3], [8.4, -8.4, 0.3], [-8.4, -6.4, 0.3], [-9.4, 0.4, 0.3], [10.6, -4, 3], [GOAL.x, GOAL.z, 1.7], [5.4, 22.6, 0.8]], edge = (x: number, z: number) => { let m = 99; SQUARE.forEach((p, i) => { m = Math.min(m, off(x, z, p, SQUARE[(i + 1) % SQUARE.length])); }); return m; };
    for (let x = -15; x < 23; x += 0.5) for (let z = -13; z < 31; z += 0.5) if (inPoly(x, z, SQUARE)) expect(Math.min(edge(x, z), ...near.map(([a, b, r]) => Math.hypot(x - a, z - b) - r)), `${x},${z}`).toBeLessThan(6);
  });
  it('stands nobody inside anything', () => { for (const [x, z] of STANDING) { expect(inPoly(x, z, SQUARE)).toBe(true); for (const [a, b, r] of things) if (r !== 2.2) expect(Math.hypot(x - a, z - b), `${x},${z}`).toBeGreaterThan(r - 0.15); } });
  it('has a football that can be scored with, stops by itself, and is fished out of the sea', () => {
    const W = new CityWorld((x, z) => (x < 9 && x > -5 && z > -12 && z < -4 ? GROUND : null)); const b = new Ball(W), said: string[] = []; b.on = (w) => said.push(w); b.place(GOAL.x + GOAL.nx * 3, GOAL.z + GOAL.nz * 3);
    let x = b.x + GOAL.nx * 2, z = b.z + GOAL.nz * 2; for (let i = 0; i < 26; i++) { x -= GOAL.nx * 7 / 60; z -= GOAL.nz * 7 / 60; b.update(1 / 60, x, GROUND, z); } for (let i = 0; i < 1500; i++) b.update(1 / 60, x, GROUND, z);
    expect(said).toContain('kick'); expect(b.goals).toBe(1); expect(said).toContain('splash'); expect(b.still).toBe(true); expect(b.y).toBeCloseTo(GROUND + 0.17, 1);
  });
});
