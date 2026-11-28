import { describe, it, expect } from 'vitest';
import { freshState } from '../../src/state/gamestate';
import { migrate } from '../../src/state/save';
import {
  freshGrotto, click, tick, buyHelper, helperCost, perSecond, perClick, buyUp, offlineEarnings, OFFLINE_CAP_H, longSleep, mossFor, formOf, FORMS,
  basinPearls, sellQuote, sell, catchGolden, checkAchievements, grottoLight, fmtBig, HELPERS, earn,
} from '../../src/systems/grotto';
import { worldLight, LAMPS } from '../../src/systems/light';
import { DREAMS, RIDDLES } from '../../src/story/chapter4';
import { LORE_BY_ID } from '../../src/lore/entries';

describe('the Still Grotto economy', () => {
  it('clicks make glow; upgrades double them', () => {
    const g = freshGrotto();
    expect(click(g)).toBe(1);
    g.glow = 100; expect(buyUp(g, 'polish')).toBe(true);
    expect(perClick(g)).toBe(2);
    expect(g.glow).toBe(0);
  });
  it('helpers cost more each time and produce glow per second', () => {
    const g = freshGrotto();
    expect(helperCost('worm', 1)).toBeGreaterThan(helperCost('worm', 0));
    g.glow = 1000;
    for (let i = 0; i < 5; i++) buyHelper(g, 'worm');
    expect(g.helpers.worm).toBe(5);
    expect(perSecond(g)).toBeCloseTo(1, 5);
    const before = g.life; tick(g, 10); expect(g.life - before).toBeCloseTo(10, 5);
  });
  it('cannot buy what it cannot afford', () => {
    const g = freshGrotto();
    expect(buyHelper(g, 'breath')).toBe(false);
    expect(buyUp(g, 'echo')).toBe(false); // locked, and unaffordable
  });
  it('offline earnings: half speed, capped at 12 hours', () => {
    const g = freshGrotto(); g.helpers.shrimp = 10; // 11/s
    const one = offlineEarnings(g, 3600 * 1000);
    expect(one.glow).toBeCloseTo(11 * 3600 * 0.5, 3); expect(one.capped).toBe(false);
    const long = offlineEarnings(g, 48 * 3600 * 1000);
    expect(long.secs).toBe(OFFLINE_CAP_H * 3600); expect(long.capped).toBe(true);
    g.ups.push('dreaming');
    expect(offlineEarnings(g, 3600 * 1000).glow).toBeCloseTo(11 * 3600 * 0.75, 3);
    expect(offlineEarnings(g, -5).glow).toBe(0);
  });
  it('golden frenzy multiplies by seven, but not while you sleep', () => {
    const g = freshGrotto(); g.helpers.worm = 10;
    const base = perSecond(g);
    catchGolden(g, 0.1);
    expect(perSecond(g)).toBeCloseTo(base * 7, 5);
    expect(offlineEarnings(g, 1000).glow).toBeCloseTo(base * 0.5, 5);
    tick(g, 31); expect(g.frenzy).toBe(0);
    const lump = catchGolden(g, 0.9); expect(lump.kind).toBe('lump'); expect(lump.amt).toBeGreaterThan(0);
  });
  it('the Basin pays pearls with diminishing returns, so idle numbers never break the other worlds', () => {
    expect(basinPearls(0)).toBe(0);
    const a = basinPearls(1e4), b = basinPearls(1e8), c = basinPearls(1e16);
    expect(a).toBeGreaterThan(0); expect(b).toBeGreaterThan(a); expect(c).toBeGreaterThan(b);
    expect(c).toBeLessThan(2000); // even absurd amounts stay sane
    const s = freshState(0, 1), g = s.grotto; g.glow = 1e6;
    const q = sellQuote(g, 5e5); const got = sell(g, s, 5e5);
    expect(got).toBe(q); expect(s.deep.pearls).toBe(q); expect(g.glow).toBe(5e5);
    expect(sellQuote(g, 5e5)).toBeLessThanOrEqual(q); // the second half is worth no more than the first
  });
  it('the Long Sleep trades this age for moss, keeps the evolution', () => {
    const g = freshGrotto(); earn(g, 4e6); g.helpers.worm = 50;
    expect(mossFor(g)).toBe(2);
    const f = formOf(g);
    expect(longSleep(g)).toBe(2);
    expect(g.glow).toBe(0); expect(g.helpers.worm).toBeUndefined(); expect(g.moss).toBe(2); expect(formOf(g)).toBe(f);
    g.helpers.worm = 10; expect(perSecond(g)).toBeGreaterThan(10 * 0.2);
    expect(longSleep(g)).toBe(0); // nothing to give yet
  });
  it('the evolution climbs through six forms by glow ever earned', () => {
    const g = freshGrotto();
    for (let i = 0; i < FORMS.length; i++) { g.ever = FORMS[i].at; expect(formOf(g)).toBe(i); }
  });
  it('achievements unlock once and feed the Light', () => {
    const g = freshGrotto(); click(g);
    expect(checkAchievements(g).map((a) => a.id)).toContain('first');
    expect(checkAchievements(g)).toHaveLength(0);
    expect(grottoLight(g)).toBe(0.5);
  });
  it('Lamp IV is reachable by tending: the third form and a few achievements', () => {
    const s = freshState(0, 1); s.odyssey.lampsLit = 3;
    expect(LAMPS[3].world).toBe('grotto');
    s.grotto.ever = 1e7; s.grotto.ach = ['first', 'c100', 'h1', 'k'];
    expect(worldLight(s, 'grotto')).toBe(8);
  });
  it('a simulated first hour reaches the Moss-Back form', () => {
    const g = freshGrotto();
    for (let sec = 0; sec < 3600; sec++) {
      for (let c = 0; c < 3; c++) click(g); // a relaxed three clicks a second
      tick(g, 1);
      for (const h of [...HELPERS].reverse()) while (g.glow >= helperCost(h.id, g.helpers[h.id] || 0)) buyHelper(g, h.id);
      for (const u of ['polish', 'nacre', 'patience']) buyUp(g, u);
    }
    expect(formOf(g)).toBeGreaterThanOrEqual(2);
  });
  it('numbers are formatted for people', () => {
    expect(fmtBig(12)).toBe('12'); expect(fmtBig(1234)).toBe('1.23K'); expect(fmtBig(5.6e9)).toBe('5.60B');
  });
  it('dreams and riddles exist; dreams are lore', () => {
    expect(RIDDLES.length).toBeGreaterThan(5);
    for (const d of DREAMS) expect(LORE_BY_ID[d]).toBeTruthy();
  });
  it('a v2 save migrates to v3 with a fresh Grotto', () => {
    const v2 = JSON.parse(JSON.stringify(freshState(0, 3))); v2.v = 2; delete v2.grotto;
    const m = migrate(v2); expect(m.v).toBeGreaterThanOrEqual(3); expect(m.grotto.helpers).toEqual({}); expect(m.rel.gardener).toBeTruthy();
  });
});
