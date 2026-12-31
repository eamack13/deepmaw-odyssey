import { describe, expect, it } from 'vitest';
import { Glow } from '../../src/realms/nexus/vey/glow';
describe('lamplight', () => {
  const read = (g: Glow, x: number, z: number) => { const i = Math.floor((x + 66) / 0.34), j = Math.floor((z + 48) / (104 / 306)); return (g.light.image.data as unknown as Uint16Array)[(j * 800 + i) * 4]; };
  it('fades with distance and stops at walls', () => { const g = new Glow(); g.wall(4, 5, -8, 8, 9); g.add(0, 2, 0, 0xff8040, 1, 14); g.bake(0); expect(read(g, 1, 0)).toBeGreaterThan(read(g, -6, 0)); expect(read(g, -6, 0)).toBeGreaterThan(read(g, 8, 0)); expect(read(g, 8, 0)).toBe(0); });
  it('waits for the lamp that wakes it', () => { const g = new Glow(); g.add(0, 2, 0, 0xff8040, 1, 14, 3); g.bake(0); expect(read(g, 1, 0)).toBe(0); expect(g.bake(3)).toBe(true); expect(read(g, 1, 0)).toBeGreaterThan(0); expect(g.bake(4)).toBe(false); });
});
