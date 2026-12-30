import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { fullSave, unfinished } from '../../tools/save/full';
import { exportCode, importCode } from '../../src/state/save';
import { LAMPS, worldLight } from '../../src/systems/light';
import { collect } from '../../src/systems/collections';
import { freshState } from '../../src/state/gamestate';

describe('the finished save', () => {
  const s = fullSave(1.78e12);
  it('has nothing left to do in it but turn the crystal', () => { expect(unfinished(s)).toEqual([]); for (const l of LAMPS.slice(0, 12)) expect(worldLight(s, l.world as never), l.chapter).toBeGreaterThanOrEqual(l.need); });
  it('comes back from its code just as it went in', () => { expect(importCode(exportCode(s))).toEqual(s); });
  it('is on disk, finished', () => { const p = 'play/saves/100-percent.txt'; expect(existsSync(p)).toBe(true); expect(unfinished(importCode(readFileSync(p, 'utf8')))).toEqual([]); });
  it('the thirteenth lamp of the Collections can be had: twelve lit again, after the crystal has been turned', () => { const a = freshState(0, 1); a.odyssey.lampsLit = 12; collect(a); expect(a.collections.lamps).toBe(5); a.refraction.turned = 1; collect(a); expect(a.collections.lamps).toBe(6); });
});
