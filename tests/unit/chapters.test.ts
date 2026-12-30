import { describe, expect, it } from 'vitest';
import { freshState } from '../../src/state/gamestate';
import { CHAPTER6, rootsScene } from '../../src/story/chapter6';
import * as G from '../../src/systems/grotto';
import { LAMPS } from '../../src/systems/light';
import fs from 'node:fs';

describe('no dead ends on the way up', () => {
  const text = fs.readdirSync('src/story').map((f) => fs.readFileSync('src/story/' + f, 'utf8')).join('\n');
  it('every lamp up to the last finished chapter has Wren’s two scenes', () => {
    let last = 1; for (let n = 2; n < 14; n++) if (text.includes(`wren_lamp${n}:`)) last = n;
    for (let n = 2; n <= last; n++) { expect(text, 'lamp ' + n).toContain(`wren_lamp${n}:`); expect(text, 'after ' + n).toContain(`wren_after_lamp${n}:`); }
    expect(last).toBeGreaterThanOrEqual(7);
  });
  it('the Grotto’s light reaches Lamp VI in half an hour of tending, from nothing', () => {
    const g = G.freshGrotto(), need = LAMPS[5].need; let gold = 90, t = 0;
    for (; t < 3600 && G.grottoLight(g) < need; t++) {
      G.tick(g, 1); if (t % 2) { G.click(g); G.click(g); G.click(g); } if (--gold < 0) { gold = G.goldenInterval(g, 0.5); G.catchGolden(g, (t % 7) / 7); }
      for (const u of G.CLICK_UPS) G.buyUp(g, u.id); let b = '', best = 0; for (const h of G.HELPERS) { const c = G.helperCost(h.id, g.helpers[h.id] || 0); if (h.rate / c > best && c < g.glow + G.perSecond(g) * 60) { best = h.rate / c; b = h.id; } } if (b) G.buyHelper(g, b);
      if (G.mossFor(g) >= Math.max(3, g.moss * 0.5)) G.longSleep(g); G.checkAchievements(g);
    }
    expect(t).toBeLessThan(1900);
  });
  it('the roots speak after Lamp V, and dream once you have slept, also if you slept before', () => {
    const s = freshState(); s.odyssey.lampsLit = 4; expect(rootsScene(s)).toBe(null); s.odyssey.lampsLit = 5; expect(rootsScene(s)).toBe('roots_call');
    s.odyssey.flags.rootsCall = true; expect(rootsScene(s)).toBe(null); s.grotto.sleeps = 1; expect(rootsScene(s)).toBe('roots_dream'); s.odyssey.flags.rootsDream = true; expect(rootsScene(s)).toBe(null);
    for (const k of Object.values(CHAPTER6)) for (const c of k.choices ?? []) expect(CHAPTER6[c.to!], k.id + ' → ' + c.to).toBeTruthy();
  });
});
