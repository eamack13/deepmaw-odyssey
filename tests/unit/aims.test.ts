// The later Facets are different games (docs/worlds/refraction.md, 8.3): the rules of the Long Night and the Quiet One, and the words of all four.
import { describe, expect, it } from 'vitest';
import { COLD, FIRSTS, GUST, HANDS, ROUND, SITS_NEED, burn, gustAt, newSeat } from '../../src/realms/nexus/aims';
import { LONG, decode, echoAt, echoFor, encode, keepEcho } from '../../src/refraction/echo';
import { GOSSIP, slipsFor } from '../../src/refraction/gossip';
import { BENDS } from '../../src/refraction/bends';
import { CASS_LEFT, FACETS, SITS, SIT_ANY } from '../../src/story/facets';
import { FRAMES, FRAME_IDS, VERBS } from '../../src/refraction/frames';
import { planFacets } from '../../src/refraction/generator';
import { newFacet } from '../../src/refraction/newFacet';
import { creditRows, creditsLong, mayEnd } from '../../src/realms/refraction/credits';
import { words } from '../../src/story/chapter13b';
import { freshState } from '../../src/state/gamestate';

describe('the Long Night', () => {
  const run = (o: { moving: boolean; air: boolean; blowing: boolean; hushed: boolean }, t: number) => { let f = HANDS; for (let i = 0; i < t * 60; i++) f = burn(f, 1 / 60, o); return f; };
  it('lasts from any lamp to the next, if you keep still in the wind', () => {
    const far = Math.max(...COLD.map((c) => Math.min(...[...COLD.filter((q) => q !== c), { x: 1.6, z: -11.2 }].map((q) => Math.hypot(q.x - c.x, q.z - c.z))))) * 1.35 / 4.4; // the longest walk there is, with corners in it
    let f = HANDS, went = 0; for (let t = 0; went < far && t < 200; t += 1 / 60) { const g = gustAt(t); if (g !== 'blow') went += 1 / 60; f = burn(f, 1 / 60, { moving: g !== 'blow', air: false, blowing: g === 'blow', hushed: false }); } expect(f).toBeGreaterThan(HANDS * 0.25);
  });
  it('punishes walking through a gust, not standing in it', () => { const s = { air: false, blowing: true, hushed: false }; expect(run({ ...s, moving: true }, GUST.blow)).toBeLessThan(HANDS - 12); expect(run({ ...s, moving: false }, GUST.blow)).toBeGreaterThan(HANDS - 1); expect(run({ ...s, moving: true, hushed: true }, 5)).toBe(HANDS); });
  it('warns before every gust', () => { let warned = 0; for (let t = 0; t < 60; t += 0.05) { const g = gustAt(t); if (g === 'warn') warned += 0.05; if (g === 'blow' && gustAt(t - 0.05) !== 'blow') { expect(warned).toBeGreaterThan(GUST.warn - 0.2); warned = 0; } } });
});
describe('the Quiet One and the Rival', () => {
  it('counts places, not sittings', () => { expect(newSeat([], 0, 0)).toBe(true); expect(newSeat([[0, 0]], 3, 3)).toBe(false); expect(newSeat([[0, 0]], 9, 3)).toBe(true); expect(SITS.length).toBeGreaterThanOrEqual(SITS_NEED); expect(new Set([...SITS.map((q) => q.t), ...SIT_ANY]).size).toBe(SITS.length + SIT_ANY.length); });
  it('has a card for every place Cass goes', () => { expect(CASS_LEFT.length).toBe(ROUND.length); expect(FIRSTS).toBeLessThan(ROUND.length); });
});
describe('the frames that can be played', () => {
  it('have an opening, something for Wren to say, and an end that counts', () => {
    const ready = FRAME_IDS.filter((f) => FRAMES[f].ready); expect(ready).toEqual(['return', 'night', 'rival', 'quiet']);
    for (const f of ready.filter((q) => q !== 'return')) { expect(FACETS['facet_' + f], f).toBeTruthy(); expect(FACETS[f + '_wren'], f).toBeTruthy(); const end = FACETS[f + '_end'], ends = end.choices ? end.choices.map((c) => FACETS[c.to!]) : [end]; for (const e of ends) expect(e.fx?.event).toBe('aimDone'); }
    for (const f of ready) for (const v of FRAMES[f].verbs) expect(VERBS[v]).toBeTruthy();
  });
  it('are three different ones, from the third Facet on', () => { let s = freshState(1, 7); s.odyssey.name = 'Ada'; s = newFacet(s, planFacets(s)[0], 2); const p = planFacets(s); expect(new Set(p.map((q) => q.frame)).size).toBe(3); expect(p.map((q) => q.frame)).not.toContain('return'); });
});
describe('the end that isn’t one', () => {
  it('waits for the third Facet and all four days, and happens once', () => {
    let s = freshState(1, 7); s.odyssey.name = 'Ada'; const all = { festival: 'heron', coral: 'song', fair: 'win', launch: 'ask' }; s.refraction.eras = { ...all }; expect(mayEnd(s)).toBe(false);
    s = newFacet(s, planFacets(s)[0], 2, { note: 'Feed the heron.' }); expect(mayEnd(s)).toBe(false); s = newFacet(s, planFacets(s)[0], 3); expect(mayEnd(s)).toBe(true); expect(words(s)).toEqual(['Feed the heron.']);
    s.refraction.ending = true; expect(mayEnd(s)).toBe(false); s = newFacet(s, planFacets(s)[0], 4); expect(s.refraction.ending).toBe(true); expect(creditRows(s).some((r) => r.t === 'Ada')).toBe(true); expect(creditsLong(creditRows(s), 800)).toBeLessThan(110);
    const t = freshState(1, 7); t.loops = 4; t.refraction.eras = { festival: 'heron', coral: 'song', fair: 'win' }; expect(mayEnd(t)).toBe(false);
  });
});
describe('echoes, gossip and slips', () => {
  it('a minute goes into the save small, and comes out the same', () => { const p = Array.from({ length: LONG }, (_, i) => [Math.sin(i / 20) * 30, i * 0.8 - 40] as [number, number]), d = encode(p, 0.05), q = decode(d, 0.05); expect(d.length).toBeLessThan(4096); expect(q.length).toBe(LONG); q.forEach(([x, y], i) => { expect(Math.abs(x - p[i][0])).toBeLessThan(0.03); expect(Math.abs(y - p[i][1])).toBeLessThan(0.03); }); expect(echoAt(q, 10)!.vy).toBeCloseTo(4, 0); expect(echoAt(q, 61)).toBeNull(); });
  it('only plays back a Facet that’s over, and keeps eight', () => { const s = freshState(1, 7), p = Array.from({ length: 100 }, (_, i) => [i, 0] as [number, number]); keepEcho(s, 'nexus', p, 0.05); expect(echoFor(s, 'nexus', 0.05)).toBeNull(); s.loops = 1; expect(echoFor(s, 'nexus', 0.05)!.n).toBe(1); for (let i = 0; i < 12; i++) { s.loops = i; keepEcho(s, 'skyward', p, 1); } expect(s.refraction.echoes.length).toBe(8); });
  it('every bend is talked about by somebody', () => { for (const b of BENDS) { expect(GOSSIP[b.id], b.id).toBeTruthy(); expect(GOSSIP[b.id][1].length).toBeLessThanOrEqual(140); } });
  it('no slip’s middle comes back for five Facets', () => { for (const c of [1, 99, 12345]) for (let n = 0; n < 5; n++) { const a = slipsFor(c, 5 + n).map((q) => q.mid); expect(new Set(a).size).toBe(4); for (let k = 0; k < n; k++) for (const m of slipsFor(c, 5 + k)) expect(a).not.toContain(m.mid); } });
});
