// What the Refraction's last two days promise: every act has a scene that follows, and somebody outside who reads the flag.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHAPTER13 } from '../../src/story/chapter13';
import { cast, recast } from '../../src/story/cast';
import { Soup, rivalTotal } from '../../src/realms/refraction/soup';
import { upCost } from '../../src/systems/skyward';
import { freshState } from '../../src/state/gamestate';

const files = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? files(p) : /\.(ts|js)$/.test(f) ? [p] : []; });
const outside = files('src').filter((f) => !/story\/chapter13/.test(f.replace(/\\/g, '/'))).map((f) => readFileSync(f, 'utf8')).join('\n');

describe('the days that are over', () => {
  it('leaves nothing promised and not kept', () => {
    for (const [id, sc] of Object.entries(CHAPTER13)) if (id.startsWith('after_')) for (const flag of Object.keys(sc.fx?.flags ?? {})) {
      const via = { kelpForest: "=== 'kelp'", patienceHull: "=== 'patience'" }[flag] ?? flag; expect(outside, `${id} sets ${flag}`).toContain(via);
    }
  });
  it('has somewhere for every choice to go', () => {
    for (const sc of Object.values(CHAPTER13)) { if (sc.next) expect(CHAPTER13[sc.next], sc.next).toBeTruthy(); for (const c of sc.choices ?? []) if (c.to) expect(CHAPTER13[c.to], c.to).toBeTruthy(); }
  });
  it('keeps the soup winnable, and losable', () => {
    const good = new Soup(1); while (!good.over) { good.step(1 / 120); if (Math.abs(good.needle - good.mark) < 0.02) good.press(); } expect(good.total).toBe(10); expect(good.won).toBe(true);
    const bad = new Soup(1); while (!bad.over) { bad.step(1 / 60); if (Math.abs(bad.needle - bad.mark) > 0.3) bad.press(); } expect(bad.total).toBe(0); expect(bad.won).toBe(false); expect(rivalTotal).toBeLessThan(10);
  });
  it('gives the column to somebody else when Gallow goes home', () => {
    const s = freshState(); recast(s); expect(cast('Sergeant Gallow')).toBe('Sergeant Gallow'); s.odyssey.flags.gallowHome = true; recast(s); expect(cast('Sergeant Gallow’s crab')).toBe('Sergeant Dredge’s crab'); s.odyssey.flags.gallowHome = false; recast(s);
  });
  it('does you a very good price', () => { expect(upCost('wings' as never, 0, 0.5)).toBeLessThan(upCost('wings' as never, 0)); });
});
