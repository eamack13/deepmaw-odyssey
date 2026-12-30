// Tanks stay on their tracks (found in a screenshot: one standing on its nose by a wood; six went over in twelve minutes of battle).
import { describe, expect, it } from 'vitest';
import * as CANNON from 'cannon-es';
import { generate, heightAt, normalAt } from '../../src/realms/irontide/war/terrain';
import { Physics, TankBody } from '../../src/realms/irontide/war/physics';

const T = generate(3), spec = { name: 't', len: 6, wid: 3, hgt: 1.8, mass: 9000, wheels: 4, accel: 5, vmax: 14, turn: 1 };
let X = 0, Z = 0; for (let x = -300; x < 300; x += 20) for (let z = -300; z < 300; z += 20) if (normalAt(T, x, z)[1] > normalAt(T, X, Z)[1]) { X = x; Z = z; }
const tank = () => { const P = new Physics(T), b = new TankBody(P, spec, X, heightAt(T, X, Z) + 2.2, Z, 0); return { P, b }; };

describe('a tank that is knocked over', () => {
  for (const [name, x, z] of [['on its nose', 1.4, 0], ['on its side', 0, 1.5], ['on its back', 0, 3.1]] as [string, number, number][]) it(name + ': rolls back onto its tracks smoothly, without a snap', () => {
    const { P, b } = tank(); b.chassis.position.y += 1.5; b.chassis.quaternion.setFromEuler(x, 0, z); // clear of the ground, not dug into it
    let last = b.up(), jump = 0;
    for (let i = 0; i < 60 * 6; i++) { b.drive(0, 0, 1 / 60); P.world.step(1 / 60); const u = b.up(); jump = Math.max(jump, Math.acos(Math.min(1, u.dot(last)))); last = u; }
    expect(b.up().y).toBeGreaterThan(0.85); expect(jump).toBeLessThan(0.12);
  });
  it('a hard shove at speed does not put it on its roof', () => {
    const { P, b } = tank(); let low = 1;
    for (let i = 0; i < 60 * 8; i++) { b.drive(1, 0, 1 / 60); if (i % 120 === 60) b.chassis.applyImpulse(new CANNON.Vec3(0, spec.mass * 3, 0), new CANNON.Vec3(1.4, 0, 2.5)); P.world.step(1 / 60); low = Math.min(low, b.up().y); }
    expect(low).toBeGreaterThan(0.3); expect(b.up().y).toBeGreaterThan(0.7);
  });
});
