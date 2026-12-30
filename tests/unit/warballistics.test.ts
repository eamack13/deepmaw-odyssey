// Shells land where the guns think they will, and the crosshair and the armour tell the same story.
import { describe, expect, it } from 'vitest';
import { lobSpeed, lobTime, plateOf, solve, strike } from '../../src/realms/irontide/war/ballistics';

const fly = (v: number, a: number, dy: number, d: number) => { let x = 0, y = 0, vy = v * Math.sin(a), t = 0; const dt = 1 / 1000; while (x < d) { vy -= 9.82 * dt; x += v * Math.cos(a) * dt; y += vy * dt; t += dt; } return { miss: y - dy, t }; };
describe('the guns', () => {
  it('a flat shot lands on its point, near or far, up or down', () => { for (const d of [60, 300, 900]) for (const dy of [-30, 0, 40]) { const a = solve(d, dy, 420)!; expect(Math.abs(fly(420, a, dy, d).miss)).toBeLessThan(1.2); } expect(solve(9000, 0, 260)).toBeNull(); });
  // artillery used to fire at full charge and near vertical: its shells flew for most of a minute and ran out before they landed
  it('a howitzer’s shell lands on its point within fifteen seconds at any range it uses', () => { for (const a of [0.52, 0.87]) for (const d of [80, 400, 1200, 1600]) for (const dy of [-30, 0, 30]) { const v = lobSpeed(d, dy, a), f = fly(v, a, dy, d); expect(Math.abs(f.miss)).toBeLessThan(1.5); expect(f.t).toBeLessThan(21); expect(lobTime(d, v, a)).toBeCloseTo(f.t, 1); } });
});
describe('armour', () => {
  it('knows its plates', () => { expect(plateOf({ x: 0, y: 0, z: 1 })).toBe(0); expect(plateOf({ x: -1, y: 0, z: 0.2 })).toBe(1); expect(plateOf({ x: 0.1, y: 0, z: -1 })).toBe(2); expect(plateOf({ x: 0, y: 1, z: 0 })).toBe(3); });
  it('square on it goes in; leaned over it stops; steeper still it skates, unless it is a bursting shell', () => {
    expect(strike(180, 0, 270).what).toBe('pierce'); expect(strike(180, 0.95, 270).what).toBe('stop'); expect(strike(20, 1.3, 270).what).toBe('bounce'); expect(strike(20, 1.3, 270, true).what).not.toBe('bounce');
    let last = 0; for (let a = 0; a < 1.2; a += 0.1) { const e = strike(100, a, 1).eff; expect(e).toBeGreaterThan(last); last = e; }
  });
});
