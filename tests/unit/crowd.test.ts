import { describe, it, expect, vi } from 'vitest';
vi.mock('../../src/realms/nexus/personModel', () => ({ LOOKS: {}, PersonModel: class {} }));
vi.mock('../../src/realms/nexus/kit3d', () => ({}));
import { soul, stepSoul } from '../../src/realms/nexus/crowd';

const go = (s: ReturnType<typeof soul>, secs: number, px: number, pz: number) => { for (let i = 0; i < secs * 60; i++) stepSoul(s, 1 / 60, px, pz); };
describe('the people of Vey', () => {
  it('walk their round, corner to corner, without straying from it', () => {
    const s = soul(0, 0, 0, 0, 3, [[8, 0], [8, 6], [0, 6], [0, 0]]); let far = 0, corners = new Set<number>();
    for (let i = 0; i < 60 * 60; i++) { stepSoul(s, 1 / 60, 99, 99); corners.add(s.at); far = Math.max(far, Math.max(-s.x, s.x - 8, -s.z, s.z - 6)); }
    expect(corners.size).toBe(4); expect(far).toBeLessThan(0.5);
  });
  it('stop for the Diver, and go on when the way is clear', () => {
    const s = soul(0, 0, 0, Math.PI / 2, 5, [[20, 0], [0, 0]]); go(s, 12, 6, 0);
    expect(s.x).toBeLessThan(6 - 0.8); const x = s.x; go(s, 3, 99, 99); expect(s.x).toBeGreaterThan(x + 1.5);
  });
  it('step aside when walked into, and never into a wall', () => {
    const s = soul(0.2, 0, 0, 0, 9); go(s, 1, 0, 0); expect(Math.hypot(s.x, s.z)).toBeGreaterThan(0.8);
    go(s, 6, 9, 9); expect(Math.hypot(s.x - 0.2, s.z)).toBeLessThan(0.1); // and come back to where they stood
    const t = soul(0.2, 0, 0, 0, 9); for (let i = 0; i < 60; i++) stepSoul(t, 1 / 60, 0, 0, (x) => x < 0.4); expect(t.x).toBeLessThan(0.45);
  });
  it('stand still when they have nowhere to go', () => { const s = soul(1, 0, 2, 0, 9); go(s, 5, 9, 9); expect([s.x, s.z, s.walk]).toEqual([1, 2, 0]); });
});
