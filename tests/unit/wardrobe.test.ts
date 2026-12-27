import { describe, it, expect } from 'vitest';
import { freshState } from '../../src/state/gamestate';
import { crc32, toB64Url } from '../../src/state/codec';
import { COSMETICS, buy, has, openLetter, readLetter, sealLetter, wear, worn } from '../../src/systems/wardrobe';
import { LADDERS, RUNGS, collect, earned } from '../../src/systems/collections';

const rich = () => { const s = freshState(0, 5); s.odyssey.name = 'Ada'; s.wallet.tideMarks = 10; return s; };
const forge = (o: unknown) => { const b = toB64Url(JSON.stringify(o)); return `DML1.${b}.${crc32(b).toString(16).padStart(8, '0')}`; };

describe('the Wardrobe', () => {
  it('buys once, wears, and takes off', () => {
    const s = rich(); expect(buy(s, 's_harbour')).toBe(true); expect(buy(s, 's_harbour')).toBe(false); expect(s.wallet.tideMarks).toBe(8);
    wear(s, 's_harbour'); expect(worn(s, 'suit')?.id).toBe('s_harbour'); wear(s, 's_harbour'); expect(worn(s, 'suit')).toBeNull();
  });
  it('earned things cannot be bought, and nothing is both or neither', () => {
    const s = rich(); expect(buy(s, 'm_gold')).toBe(false); expect(has(s, 'm_gold')).toBe(false); for (const c of COSMETICS) expect(!!c.cost).toBe(!c.need);
  });
});

describe('Trade Letters', () => {
  it('moves an item, marks and a note from one save to another, once', () => {
    const a = rich(), b = freshState(0, 9); buy(a, 'f_koi'); wear(a, 'f_koi'); const code = sealLetter(a, { item: 'f_koi', marks: 3, note: 'for you' }, 'L1');
    expect(has(a, 'f_koi')).toBe(false); expect(worn(a, 'fish')).toBeNull(); expect(a.wallet.tideMarks).toBe(2);
    const r = openLetter(b, `  ${code.slice(0, 20)}\n${code.slice(20)} `); expect(r.letter.from).toBe('Ada'); expect(r.letter.note).toBe('for you'); expect(has(b, 'f_koi')).toBe(true); expect(b.wallet.tideMarks).toBe(3);
    expect(() => openLetter(b, code)).toThrow(/already/); expect(b.wallet.tideMarks).toBe(3);
  });
  it('the sender can open it again to take it back', () => { const a = rich(); const c = sealLetter(a, { marks: 4 }, 'L2'); expect(a.wallet.tideMarks).toBe(6); openLetter(a, c); expect(a.wallet.tideMarks).toBe(10); });
  it('refuses to send what you do not have, and an empty envelope, without taking anything', () => {
    const a = rich(); for (const o of [{}, { marks: 11 }, { marks: -5 }, { marks: NaN }, { item: 'f_koi' }, { marks: 2, item: 'm_gold' }]) expect(() => sealLetter(a, o, 'x')).toThrow(); expect(a.wallet.tideMarks).toBe(10);
  });
  it('damaged and forged letters do no harm: cosmetics and a few marks at most, never markup', () => {
    const a = rich(), c = sealLetter(a, { marks: 1 }, 'L3'); expect(() => readLetter(c.slice(0, -3))).toThrow(); expect(() => readLetter(c.replace(/.(?=\.[0-9a-f]{8}$)/, (x) => (x === 'A' ? 'B' : 'A')))).toThrow(/seal/); expect(() => readLetter('hello')).toThrow();
    expect(readLetter(forge({ id: 'q', from: '<b>x</b>', marks: 1e9 })).marks).toBe(20); expect(readLetter(forge({ id: 'q', from: '<b>x</b>', marks: 1 })).from).not.toMatch(/[<>]/);
    for (const bad of [null, 5, {}, { id: 'q', item: 'm_gold' }, { id: 'q', item: '__proto__' }, { id: '', marks: 3 }]) expect(() => readLetter(forge(bad))).toThrow();
  });
  it('a copy of something you own arrives as Tide Marks', () => { const a = rich(), b = rich(); buy(a, 'f_koi'); buy(b, 'f_koi'); const m = b.wallet.tideMarks; openLetter(b, sealLetter(a, { item: 'f_koi' }, 'L4')); expect(b.wallet.tideMarks).toBe(m + 3); });
});

describe('the Collections', () => {
  it('has more than a hundred rungs, each ladder rising, every one starting unearned', () => {
    expect(RUNGS).toBeGreaterThan(100); for (const l of LADDERS) { expect([...l.rungs].sort((a, b) => a - b)).toEqual(l.rungs); expect(new Set(l.rungs).size).toBe(l.rungs.length); expect(l.get(freshState(0, 1))).toBeLessThan(l.rungs[0]); }
  });
  it('pays each rung once and keeps it when a Facet starts over', () => {
    const s = freshState(0, 1); s.deep.stats.eaten = 150; expect(collect(s).length).toBe(1); expect(s.collections.eaten).toBe(2); const xp = s.account.xp; expect(xp).toBe(30 + 70);
    expect(collect(s)).toEqual([]); s.deep.stats.eaten = 0; collect(s); expect(earned(s)).toBe(2); s.deep.stats.eaten = 150; collect(s); expect(s.account.xp).toBe(xp);
  });
});
