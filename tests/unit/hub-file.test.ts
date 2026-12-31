import { describe, expect, it } from 'vitest';
import { freshState } from '../../src/state/gamestate';
import { entries, fileScene } from '../../src/realms/nexus/vey/file';
describe('the Bureau’s file on you', () => {
  it('knows nothing about somebody who has done nothing', () => { const s = freshState(); expect(entries(s).length).toBe(2); expect(fileScene(s).lines.length).toBe(4); });
  it('says only what’s true, and turns the page next time', () => { const s = freshState(); s.odyssey.lampsLit = 5; s.deep.cleared = 1; s.odyssey.flags.dogPats = 3; s.armada.names = ['a', 'b']; s.iron.gallow = 'spared'; const e = entries(s); expect(e.some((t) => t.includes('one keeper '))).toBe(true); expect(e.some((t) => t.includes('three times'))).toBe(true); expect(e.some((t) => t.includes('two names'))).toBe(true); for (const t of e) { expect(t).not.toMatch(/undefined|NaN|\bone \w+s\b/); expect(t.length).toBeLessThan(170); } const a = fileScene(s).lines[1].t, b = fileScene(s).lines[1].t; expect(a).not.toBe(b); });
});
