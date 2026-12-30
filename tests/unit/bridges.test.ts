// Every bridge can be driven onto: the road meets the deck without a lip, at both ends, and the bank does not poke through.
import { describe, expect, it } from 'vitest';
import { generate, heightAt } from '../../src/realms/irontide/war/terrain';
describe('bridges', () => {
  it.each([3, 11, 17, 23, 31, 41, 47, 53, 61, 71])('map %i: no lip at the ends', (seed) => {
    const T = generate(seed); for (const b of T.bridges) for (const s of [-1, 1]) { const g = (a: number, o: number) => heightAt(T, b.x + Math.sin(b.rot) * a * s + Math.cos(b.rot) * o, b.z + Math.cos(b.rot) * a * s - Math.sin(b.rot) * o) - (b.y + 0.4);
      const e = b.len / 2 + 10; for (const o of [-2.5, 0, 2.5]) { expect(g(e, o)).toBeGreaterThan(-0.3); expect(g(e, o)).toBeLessThan(0.35); for (let a = e + 2; a < e + 45; a += 4) expect(Math.abs(g(a + 4, o) - g(a, o)) / 4).toBeLessThan(0.55); for (let a = 0; a < e; a += 5) expect(g(a, o)).toBeLessThan(0.3); } }
  });
});
