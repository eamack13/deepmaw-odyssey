import { describe, expect, it } from 'vitest';
import { freshState } from '../../src/state/gamestate';
import { EVENINGS, EVENING_SCENES, dueEvening, mayLove, notTonight, spent } from '../../src/story/evenings';
import { DialogueRunner } from '../../src/story/dialogue';

const known = () => { const s = freshState(1, 7); s.odyssey.lampsLit = 12; for (const k of ['wren', 'cassius'] as const) { s.rel[k].met = true; s.rel[k].aff = 100; } s.odyssey.flags.ledgerSigned = true; s.odyssey.flags.cassTrophiesKnown = true; return s; };
describe('evenings', () => {
  it('strangers have none, and nobody has two in a row', () => {
    const s = freshState(1, 7); expect(dueEvening(s, 'wren')).toBeNull();
    const k = known(); expect(dueEvening(k, 'wren')!.id).toBe('ev_w1'); spent(k, 'ev_w1'); expect(dueEvening(k, 'wren')).toBeNull(); expect(dueEvening(k, 'cassius')).toBeNull();
    k.time.total += 800; expect(dueEvening(k, 'wren')!.id).toBe('ev_w2'); notTonight(k); expect(dueEvening(k, 'wren')).toBeNull(); k.time.total += 400; expect(dueEvening(k, 'wren')!.id).toBe('ev_w2');
  });
  it('every one can be played, by every answer, and always ends', () => {
    for (const e of EVENINGS) for (let pick = 0; pick < 3; pick++) {
      const s = known(), d = new DialogueRunner(s, EVENING_SCENES, e.id); let n = 0;
      while (!d.done && n++ < 200) { d.tick(30); if (d.choosing) d.choose(Math.min(pick, d.choices().length - 1)); else d.advance(); }
      expect(d.done, e.id).toBe(true); expect(d.report.events, `${e.id} ${pick}`).toContain('eveningOver');
    }
  });
  it('love is asked of one person, and Cass can’t wait for ever', () => {
    const s = known(); expect(mayLove(s, 'wren')).toBe(true); s.rel.cassius.romance = true; expect(mayLove(s, 'wren')).toBe(false);
    const t = known(); t.odyssey.flags.cassIlse = true; expect(mayLove(t, 'cassius')).toBe(false); expect(mayLove(t, 'wren')).toBe(true);
  });
});

import { ISLAND, startPair, stepPair } from '../../src/realms/skyward/island';
import { ISLAND_SCENES, ISLAND_TALK, mayGoHome } from '../../src/story/island';
describe('the way home', () => {
  const fly = (stick: (p: ReturnType<typeof startPair>) => number) => { const p = startPair(); let n = 0; while (p.x < ISLAND && n++ < 20000) { stepPair(p, stick(p), 1 / 60); expect(p.hy).toBeGreaterThan(3); expect(p.y).toBeGreaterThanOrEqual(5); } return { p, sec: n / 60 }; };
  it('gets there however you fly, in about a minute; near them they never touch the water', () => {
    for (const k of [() => 0, () => 1, () => -1]) { const { sec } = fly(k); expect(sec).toBeGreaterThan(50); expect(sec).toBeLessThan(75); }
    const good = fly((p) => Math.max(-1, Math.min(1, (36 - p.y) / 10))); expect(good.p.bounces).toBe(0); expect(good.p.held).toBeGreaterThan(50); expect(fly(() => 1).p.bounces).toBeGreaterThan(1);
  });
  it('is asked once you’ve been round, and only until you’ve been', () => {
    const s = freshState(1, 7); expect(mayGoHome(s)).toBe(false); s.loops = 1; s.sky.goal = [true, true, true, false, false, false]; expect(mayGoHome(s)).toBe(false); s.odyssey.flags.wayHome = true; expect(mayGoHome(s)).toBe(true); s.odyssey.flags.islandDone = true; expect(mayGoHome(s)).toBe(false);
    expect(ISLAND_TALK.filter((l) => l.x >= 0).every((l, i, a) => !i || l.x >= a[i - 1].x)).toBe(true); expect(ISLAND_SCENES.island_now.fx!.event).toBe('island');
  });
});
