import { describe, it, expect } from 'vitest';
import { freshState, withDefaults } from '../../src/state/gamestate';
import { migrate } from '../../src/state/save';
import { DAY_XP, METRICS, SKILLS, SKILL_IDS, perk, skillNeed, dayKey, levelNeed, levelOf, skillOf, target, taskText, watch, weekKey } from '../../src/systems/account';

const day = (d: number, h = 9) => new Date(2026, 11, d, h);
const state = () => { const s = freshState(0, 7); s.odyssey.revealed = true; return s; };

describe('the Account (spec 2.16)', () => {
  it('turns what you do into experience once, in the right skill', () => {
    const s = state(); watch(s, day(1)); const xp = s.account.xp;
    s.sky.runs = 2; s.sky.totalDist = 1000; watch(s, day(1));
    expect(s.account.xp).toBeCloseTo(xp + 2 * METRICS.runs.xp + 1000 * METRICS.dist.xp); expect(s.account.skills.flight).toBeGreaterThan(0); expect(s.account.skills.gunnery || 0).toBe(0);
    const again = s.account.xp; watch(s, day(1)); expect(s.account.xp).toBe(again);
  });
  it('a world that starts over (a new Facet) takes nothing away and counts again from nothing', () => {
    const s = state(); s.deep.cleared = 6; watch(s, day(1)); const xp = s.account.xp;
    s.deep.cleared = 0; watch(s, day(1)); expect(s.account.xp).toBe(xp);
    s.deep.cleared = 1; watch(s, day(1)); expect(s.account.xp).toBeCloseTo(xp + METRICS.cleared.xp);
  });
  it('pays every level exactly once, even when several arrive together', () => {
    const s = state(); watch(s, day(1)); s.account.xp = levelNeed(1) + levelNeed(2) + levelNeed(3) + levelNeed(4) + 1; const p = s.deep.pearls;
    const told = watch(s, day(1)); expect(levelOf(s.account.xp).n).toBe(5); expect(told.filter((t) => t.kind === 'level').length).toBe(1);
    expect(s.deep.pearls - p).toBe([2, 3, 4, 5].reduce((a, n) => a + 20 + 5 * n, 0)); expect(s.wallet.tideMarks).toBe(1); expect(s.account.titles).toEqual(['Late Arrival']);
    watch(s, day(1)); expect(s.wallet.tideMarks).toBe(1);
  });
  it('level 100 takes tens of hours, not thousands, and the climb starts over after it', () => {
    let t = 0; for (let n = 1; n < 100; n++) t += levelNeed(n); expect(t).toBeGreaterThan(60000); expect(t).toBeLessThan(150000);
    expect(levelOf(t + levelNeed(100)).shown).toBe(1); expect(levelOf(t + levelNeed(100)).tide).toBe(1);
  });
  it('deals the same three challenges all day, new ones tomorrow, only from worlds you have reached', () => {
    const s = state(); watch(s, day(1, 0)); const ids = [...s.account.day.ids]; expect(new Set(ids).size).toBe(3);
    watch(s, day(1, 23)); expect(s.account.day.ids).toEqual(ids); for (const id of [...ids, ...s.account.week.ids]) expect(METRICS[id].open?.(s) ?? true).toBe(true);
    watch(s, day(2)); expect(s.account.day.key).toBe(dayKey(day(2))); expect(s.account.day.done).toEqual([]);
  });
  it('a finished challenge pays once; an old save’s past does not finish today’s', () => {
    const old = state(); old.deep.stats.eaten = 9999; watch(old, day(1)); expect(old.account.day.done).toEqual([]);
    const s = state(); watch(s, day(1)); const id = 'eaten'; s.account.day.ids = [id]; s.account.week.ids = []; s.deep.stats.eaten = target(id, false); const xp = s.account.xp;
    expect(watch(s, day(1)).some((t) => t.kind === 'task')).toBe(true); expect(s.account.xp).toBeCloseTo(xp + DAY_XP + target(id, false) * METRICS.eaten.xp);
    s.deep.stats.eaten += 500; expect(watch(s, day(1)).some((t) => t.kind === 'task')).toBe(false);
  });
  it('weeks start on Monday, across a year’s end too', () => {
    expect(weekKey(new Date(2027, 0, 1))).toBe('w2026-12-28'); expect(weekKey(new Date(2026, 11, 27))).toBe('w2026-12-21'); expect(weekKey(new Date(2026, 11, 28))).toBe('w2026-12-28');
  });
  it('writes challenges in plain words', () => { expect(taskText('lore', false)).toBe('Find 1 lore fragment'); expect(taskText('lore', true)).toBe('Find 6 lore fragments'); expect(taskText('dist', true)).toContain('18,000'); });
  it('older saves get an account and the new settings', () => {
    const s = state() as any; delete s.account; s.settings = { quality: 'high', reducedMotion: true }; const m = migrate(JSON.parse(JSON.stringify(s)));
    expect(m.settings).toEqual({ quality: 'high', reducedMotion: true, music: 1, sound: 1, shake: 1, flash: 1, textSize: 0, colours: 'full', keys: {} }); expect(() => watch(m, day(1))).not.toThrow(); expect(skillOf(m, 'heart').n).toBeGreaterThanOrEqual(0);
  });

  it('a skill gives one percent more for each of its levels, and nothing at level 0', () => {
    const s = freshState(); expect(perk(s, 'flight', 200)).toBe(200);
    s.account.skills.flight = skillNeed(0) + skillNeed(1); expect(skillOf(s, 'flight').n).toBe(2); expect(perk(s, 'flight', 200)).toBeCloseTo(204);
    for (const k of SKILL_IDS) expect(SKILLS[k].gives.length).toBeGreaterThan(5);
  });
  it('an old save without the new worlds loads with every part of them in place', () => {
    const old = JSON.parse(JSON.stringify(freshState())); for (const k of ['rush', 'armada', 'small', 'refraction', 'ledger']) delete old[k];
    const s = withDefaults(old, freshState()); expect(s.rush.tickets).toBe(0); expect(s.armada.names).toEqual([]); expect(s.small.seed).toBe('none'); expect(s.refraction.turned).toBe(0); expect(s.ledger).toEqual([]);
  });
});
