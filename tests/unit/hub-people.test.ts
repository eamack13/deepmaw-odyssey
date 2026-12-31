import { describe, expect, it } from 'vitest';
import { DUCKS, KNOWN, WHO, someone } from '../../src/realms/nexus/look/cast';
import { COURSE } from '../../src/realms/nexus/look/life';
import { bySize } from '../../src/realms/nexus/look/crumbs';
import { dustOf, kind, sin, stepOf, weight } from '../../src/realms/nexus/look/dust';
import { veyGround } from '../../src/realms/nexus/vey/map';

describe('the people of Vey', () => {
  it('are a handful of particular strangers, not a crowd', () => { expect(WHO.length).toBeGreaterThanOrEqual(14); expect(WHO.length).toBeLessThanOrEqual(18); expect(new Set(WHO.map((w) => w.id)).size).toBe(WHO.length); for (const w of WHO) { expect(w.says.length).toBeGreaterThan(1); expect(w.scared.length).toBeGreaterThan(3); expect(w.last.length).toBeGreaterThan(3); expect(w.back.length).toBeGreaterThan(3); } });
  it('walk only where there is ground', () => { for (const w of WHO) for (const [x, z] of w.round) expect(veyGround(x, z), `${w.id} at ${x},${z}`).not.toBeNull(); });
  it('are nobody you know: everyone with a name has an answer to J instead', () => { for (const id of ['wren', 'cassius', 'painter', 'brine', 'mara', 'r_bess', 'r_nib', 'r_tuppence', 'r_oat', 'r_fathom', 'stall']) expect(DUCKS[id]?.length, id).toBeGreaterThan(0); for (const id of ['r_bess', 'r_nib', 'r_tuppence', 'r_oat', 'r_fathom']) expect(KNOWN[id], id).toBeTruthy(); });
  it('are the same people every evening', () => { expect(JSON.stringify(someone(41)[0])).toBe(JSON.stringify(someone(41)[0])); });
  it('have boats whose way is all water', () => { for (const [x, z] of COURSE) { const h = veyGround(x, z, false); expect(h === null || h < -0.65, `${x},${z}`).toBe(true); } });
});
describe('dust', () => {
  it('starts at nothing in any save', () => { expect(dustOf({})).toBe(0); expect(stepOf({})).toBe(0); expect(dustOf({ dust: 'x' })).toBe(0); });
  it('says so at 1, 5, 15, 40 and 100, once each', () => { const f: Record<string, unknown> = {}, at: number[] = []; for (let i = 1; i <= 120; i++) if (sin(f)) at.push(i); expect(at).toEqual([1, 5, 15, 40, 100]); });
  it('kindness brings the picture back, but never the last speck, and never the count', () => { const f: Record<string, unknown> = { dust: 40 }; expect(stepOf(f)).toBe(4); for (let i = 0; i < 90; i++) kind(f, 1); expect(weight(f)).toBe(1); expect(stepOf(f)).toBe(1); expect(dustOf(f)).toBe(40); expect(kind(f, 1)).toBe(false); });
});
describe('what is drawn', () => {
  it('puts big things first and loses nothing', () => { // two triangles: one the size of a button, one the size of a wall
    const p = [0, 0, 0, 0.05, 0, 0, 0, 0.05, 0, 9, 0, 0, 14, 0, 0, 9, 5, 0], r = bySize(p, [0, 1, 2, 3, 4, 5]); expect([...r.index]).toEqual([3, 4, 5, 0, 1, 2]); expect(r.upto[0]).toBe(6); expect(r.upto[r.upto.length - 1]).toBe(3); });
});
