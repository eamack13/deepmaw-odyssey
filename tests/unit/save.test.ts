import { describe, it, expect } from 'vitest';
import { migrate, loadState, storeState, exportCode, importCode, crc32, SAVE_KEY, LEGACY_KEY, isLegacyDeep, type KV } from '../../src/state/save';
import { freshState, withDefaults, SAVE_VERSION } from '../../src/state/gamestate';

const legacy = { pearls: 321, cleared: 6, form: 4, up: { fins: 5, jaws: 4, scales: 3, burst: 2, lure: 1 }, ab: { ironjaw: true, rudder: true, glow: true, sonar: true, shock: false }, relics: { shallows: [true, false, true] }, stars: {}, best: {}, feats: { end: true }, seenShop: true, hard: true, stats: { eaten: 1, kills: 2, rocks: 3, pearls: 4, deaths: 5, bosses: 6, runs: 7 }, muted: true, ending: true, newShop: ['x'] };

function memKV(init: Record<string, string> = {}): KV & { data: Record<string, string> } {
  const data = { ...init };
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = v; } };
}

describe('save migrations', () => {
  it('recognises a raw deepmaw.v2 save', () => {
    expect(isLegacyDeep(legacy)).toBe(true);
    expect(isLegacyDeep(freshState())).toBe(false);
  });
  it('migrates v0 (deepmaw.v2) to the current version without losing anything', () => {
    const s = migrate(structuredClone(legacy));
    expect(s.v).toBe(SAVE_VERSION);
    expect(s.deep).toMatchObject(legacy);
    expect(s.odyssey.revealed).toBe(false); // the Reveal still has to happen
    expect(s.rel.wren.aff).toBe(0);
  });
  it('fills fields added later from defaults, never deleting data', () => {
    const s = freshState();
    const partial: any = structuredClone(s);
    delete partial.traits;
    delete partial.odyssey.lampsLit;
    partial.custom = { keep: 1 };
    const m: any = migrate(partial);
    expect(m.traits.warmth).toBe(0);
    expect(m.odyssey.lampsLit).toBe(0);
    expect(m.custom.keep).toBe(1);
  });
  it('rejects garbage and saves from the future', () => {
    expect(() => migrate(null)).toThrow();
    expect(() => migrate({ hello: 1 })).toThrow();
    expect(() => migrate({ ...freshState(), v: 999 })).toThrow(/newer build/);
  });
  it('withDefaults repairs wrong types', () => {
    const d = { a: 1, b: { c: 'x' }, l: [1] };
    expect(withDefaults({ a: 'bad', b: null, l: 'no' }, d)).toEqual({ a: 1, b: { c: 'x' }, l: [1] });
  });
});

describe('load / store', () => {
  it('prefers the odyssey save, then the legacy one, then fresh', () => {
    expect(loadState(memKV()).source).toBe('fresh');
    expect(loadState(memKV({ [LEGACY_KEY]: JSON.stringify(legacy) })).source).toBe('legacy');
    const s = freshState(); s.odyssey.name = 'Ada';
    const kv = memKV({ [LEGACY_KEY]: JSON.stringify(legacy) });
    storeState(kv, s);
    const l = loadState(kv);
    expect(l.source).toBe('odyssey');
    expect(l.state.odyssey.name).toBe('Ada');
  });
  it('keeps a corrupt save aside instead of destroying it', () => {
    const kv = memKV({ [SAVE_KEY]: '{not json' });
    const l = loadState(kv, 42);
    expect(l.source).toBe('corrupt');
    expect(kv.data[SAVE_KEY + '.corrupt.42']).toBe('{not json');
  });
});

describe('save codes', () => {
  it('round-trips through export and import (including unicode names)', () => {
    const s = freshState(); s.odyssey.name = 'Ünïcødé 🐟'; s.deep.pearls = 12345; s.rel.wren.aff = 40;
    const code = exportCode(s);
    expect(code.startsWith('DMO1.')).toBe(true);
    const back = importCode(code);
    expect(back.odyssey.name).toBe('Ünïcødé 🐟');
    expect(back.deep.pearls).toBe(12345);
    expect(back.rel.wren.aff).toBe(40);
  });
  it('tolerates whitespace and line breaks from copy-paste', () => {
    const code = exportCode(freshState());
    const mangled = '  ' + code.slice(0, 20) + '\n' + code.slice(20, 50) + ' \n ' + code.slice(50) + '\n';
    expect(() => importCode(mangled)).not.toThrow();
  });
  it('detects damaged codes', () => {
    const code = exportCode(freshState());
    const i = 30, ch = code[i] === 'A' ? 'B' : 'A';
    expect(() => importCode(code.slice(0, i) + ch + code.slice(i + 1))).toThrow(/damaged/);
    expect(() => importCode('hello')).toThrow(/does not look/);
  });
  it('crc32 matches the standard check value', () => {
    expect(crc32('123456789')).toBe(0xcbf43926);
  });
});
