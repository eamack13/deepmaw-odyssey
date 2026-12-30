// The Refraction's rules where they meet the worlds (docs/worlds/refraction.md §11), and what the table and the lamps are like from
// the second Facet on.
import { afterEach, describe, expect, it } from 'vitest';
import { freshState } from '../../src/state/gamestate';
import { freshGrotto, moodOf, offlineEarnings, perSecond, tideOf, weather } from '../../src/systems/grotto';
import { DialogueRunner, type Scene } from '../../src/story/dialogue';
import { LIVE, MUT } from '../../src/refraction/mutators';
import { FACETS, KNOWS, GUESTS, asked, guests, toAsk } from '../../src/story/facets';
import { canKindle, doorsLit, GROUP, POOL, pooled } from '../../src/systems/light';
import { Under } from '../../src/systems/undertow/sim';
import { freshUnder } from '../../src/systems/undertow/state';

const plan = (muts: string[]) => ({ n: 2, seed: 1, frame: 'return', verb: 'recall', missing: '', muts, atmos: {}, chunks: {}, bends: [], anomaly: null }) as never;
afterEach(() => { Object.assign(weather, { muts: [], t: 0, here: false, open: false }); });

describe('the Grotto under other rules', () => {
  const g = () => ({ ...freshGrotto(), arrived: true, helpers: { worm: 10, shrimp: 10, moss: 10 } as Record<string, number> });
  it('nothing in force: nothing changes', () => { expect(perSecond(g())).toBeCloseTo(10 * 0.2 + 10 * 1.1 + 10 * 8); expect(tideOf()).toBe(1); });
  it('snow: moss sleeps, shrimp skate', () => { weather.muts = ['g-snow']; expect(moodOf(g(), 'moss')).toBe(0); expect(perSecond(g())).toBeCloseTo(2 + 66); });
  it('guests: the worms like the moss beside them', () => { weather.muts = ['g-guests']; expect(moodOf(g(), 'worm')).toBe(1.6); expect(moodOf({ ...g(), helpers: { shrimp: 1, temple: 1 } }, 'shrimp')).toBe(0.7); });
  it('tides: only an open Basin catches the flood, and being away costs nothing', () => {
    weather.muts = ['g-tidal']; weather.t = 15; expect(tideOf()).toBe(1); weather.here = true; expect(tideOf()).toBe(1); weather.open = true; expect(tideOf()).toBeCloseTo(3); weather.t = 40; expect(tideOf()).toBeCloseTo(0.1);
    weather.here = false; expect(offlineEarnings(g(), 3600_000).glow).toBeCloseTo((2 + 11 + 80) * 1800, 0);
  });
});
describe('everybody rhymes', () => {
  const scenes: Record<string, Scene> = { a: { id: 'a', who: 'wren', lines: [{ s: 'wren', t: 'One.' }, { s: 'wren', t: 'Two.' }] }, b: { id: 'b', lines: [{ s: 'narr', t: 'Rain.' }] } };
  it('only the last thing said, only people, and the same words all the while', () => {
    const s = freshState(0); s.refraction.plan = plan(['x-rhyme']); const d = new DialogueRunner(s, scenes, 'a'); expect(d.text()).toBe('One.'); d.advance(); d.advance(); const t = d.text(); expect(t.startsWith('Two. … ')).toBe(true); s.time.total += 500; expect(d.text()).toBe(t); expect(new DialogueRunner(s, scenes, 'b').text()).toBe('Rain.');
    s.refraction.plan = plan([]); expect(new DialogueRunner(s, { ...scenes, a: { ...scenes.a, lines: [scenes.a.lines[1]] } }, 'a').text()).toBe('Two.');
  });
});
it('gentle: the Undertow can’t take your last air', () => { const a = new Under(freshUnder()); a.harm(99, 0, 0); expect(a.dead).toBe(true); const b = new Under(freshUnder()); b.gentle = true; b.harm(99, 0, 0); expect(b.dead).toBe(false); expect(b.hp).toBe(1); });
it('every rule that can be dealt exists', () => { expect(LIVE.length).toBe(14); for (const id of LIVE) expect(MUT[id], id).toBeTruthy(); });

describe('from the second Facet on', () => {
  it('forty ways to be half remembered, none too long for the box', () => { const all = Object.values(KNOWS).flat(); expect(all.length).toBe(40); for (const l of all) expect(JSON.stringify(l).length).toBeLessThan(400); });
  it('nobody is asked twice, and the table waits for whoever said yes', () => { const s = freshState(0); const all = toAsk(s); expect(all.length).toBeGreaterThan(0); expect(all.length).toBeLessThanOrEqual(Object.keys(GUESTS).length); expect(guests(s).length).toBe(0); s.odyssey.flags['asked_' + all[0]] = true; expect(asked(s).length + toAsk(s).length).toBeGreaterThan(0); });
  it('scenes name each other correctly', () => { for (const sc of Object.values(FACETS)) { if (sc.next) expect(FACETS[sc.next], sc.next).toBeTruthy(); for (const c of sc.choices ?? []) if (c.to) expect(FACETS[c.to], c.to).toBeTruthy(); } });
  it('lamps come back in handfuls: five sums for twelve lamps', () => { expect(GROUP[GROUP.length - 1]).toBe(12); expect(POOL.length).toBe(GROUP.length); expect([...POOL].sort((a, b) => a - b)).toEqual(POOL); const s = freshState(0); s.loops = 1; expect(canKindle(s)).toBeFalsy(); expect(pooled(s)).toBeTruthy(); });
  it('no door shuts again once the crystal has turned', () => { const s = freshState(0); s.odyssey.lampsLit = 0; expect(doorsLit(s)).toBe(0); s.loops = 1; expect(doorsLit(s)).toBeGreaterThanOrEqual(7); });
});
