import { describe, expect, it } from 'vitest';
import { grow, KEYS, matrix, moveKey, pressFor, relabel } from '../../src/engine/access';
import { freshState } from '../../src/state/gamestate';
import { migrate } from '../../src/state/save';

describe('easier to see and to hold', () => {
  it('moves a key by changing two places, and never leaves one out', () => {
    let k: Record<string, string> = moveKey({}, 'KeyE', 'KeyF'); expect(k).toEqual({ KeyF: 'KeyE', KeyE: 'KeyF' }); k = moveKey(k, 'KeyE', 'KeyP'); expect(pressFor(k, 'KeyE')).toBe('KeyP');
    const all = KEYS.map((q) => q[0]), press = ['KeyE', 'KeyQ', 'Space', 'Digit1', 'KeyL', 'KeyW', 'ShiftLeft', 'KeyZ']; for (let n = 0; n < 400; n++) { k = moveKey(k, all[(n * 7) % all.length], press[(n * 5 + (n >> 3)) % press.length]); const at = all.map((c) => pressFor(k, c)); expect(at).not.toContain(''); expect(new Set(at).size).toBe(all.length); }
    expect(moveKey({}, 'KeyE', 'Escape')).toEqual({}); expect(moveKey(moveKey({}, 'KeyE', 'KeyF'), 'KeyE', 'KeyE')).toEqual({});
  });
  it('writes the player’s own keys in the prompts, and leaves ordinary words alone', () => {
    const k = moveKey({}, 'KeyE', 'KeyT'); expect(relabel('E  talk to Wren', k)).toBe('T  talk to Wren'); expect(relabel('A D  walk    ·    E  go in', k)).toBe('A D  walk    ·    T  go in'); expect(relabel('E', k)).toBe('T'); expect(relabel('Space: jump  ·  E or Enter: interact', k)).toBe('Space: jump  ·  T or Enter: interact'); expect(relabel('WASD: walk', moveKey({}, 'KeyW', 'KeyI'))).toBe('IASD: walk'); expect(relabel('A letter to E. Harrow', k)).toBe('A letter to E. Harrow'); expect(relabel('W  S', moveKey({}, 'KeyW', 'KeyI'))).toBe('I  S');
  });
  it('makes small print larger and leaves headlines', () => { expect(grow(11, 0)).toBe(11); expect(grow(11, 1)).toBeCloseTo(13.6); expect(grow(12, 2)).toBeCloseTo(17.2); expect(grow(34, 2)).toBe(34); let last = 0; for (let p = 8; p < 40; p += 0.5) { expect(grow(p, 2)).toBeGreaterThanOrEqual(last); last = grow(p, 2); } });
  it('keeps greys grey, and pulls apart a red and a green that look the same', () => {
    for (const c of ['redgreen', 'blueyellow'] as const) { const m = matrix(c); for (let r = 0; r < 3; r++) expect(m[r * 3] + m[r * 3 + 1] + m[r * 3 + 2]).toBeCloseTo(1, 2); }
    const ap = (m: number[], v: number[]) => [0, 1, 2].map((r) => Math.min(1, Math.max(0, m[r * 3] * v[0] + m[r * 3 + 1] * v[1] + m[r * 3 + 2] * v[2]))), sim = [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881], d = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i])), red = [0.62, 0.1, 0.06], green = [0.14, 0.33, 0.06], m = matrix('redgreen'); expect(d(ap(sim, ap(m, red)), ap(sim, ap(m, green)))).toBeGreaterThan(d(ap(sim, red), ap(sim, green)) * 1.5);
  });
  it('is kept in the save, and an older save gets the ordinary settings', () => { const s = freshState(1, 7); s.settings.keys = { KeyF: 'KeyE', KeyE: 'KeyF' }; s.settings.colours = 'redgreen'; const back = migrate(JSON.parse(JSON.stringify(s))); expect(back.settings.keys).toEqual(s.settings.keys); expect(back.settings.colours).toBe('redgreen'); const old = JSON.parse(JSON.stringify(s)); delete old.settings.keys; delete old.settings.textSize; const o = migrate(old); expect(o.settings.keys).toEqual({}); expect(o.settings.textSize).toBe(0); });
});
