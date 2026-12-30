import { describe, it, expect } from 'vitest';
import { DialogueRunner, applyEffects } from '../../src/story/dialogue';
import { CHAPTER1 } from '../../src/story/chapter1';
import { CHAPTER2 } from '../../src/story/chapter2';
import { CHAPTER4 } from '../../src/story/chapter4';
import { CHAPTER5 } from '../../src/story/chapter5';
import { MISC } from '../../src/story/misc';
import { MYSTERY } from '../../src/story/mystery';
import { CLUES, cluesFound, canAskWren } from '../../src/systems/mystery';
import { freshState } from '../../src/state/gamestate';
import { canKindle, worldLight, LAMPS } from '../../src/systems/light';
import { LORE, LORE_BY_ID } from '../../src/lore/entries';
import { CHAPTER6 } from '../../src/story/chapter6';
import { CHAPTER7 } from '../../src/story/chapter7';
import { CHAPTER9 } from '../../src/story/chapter9';
import { CHAPTER10 } from '../../src/story/chapter10';
import { CHAPTER11 } from '../../src/story/chapter11';
import { CHAPTER12 } from '../../src/story/chapter12';

const SC = { ...CHAPTER1, ...MISC, ...CHAPTER2, ...CHAPTER4, ...CHAPTER5, ...CHAPTER6, ...CHAPTER7, ...CHAPTER9, ...CHAPTER10, ...CHAPTER11, ...CHAPTER12, ...MYSTERY };
function play(s: ReturnType<typeof freshState>, id: string, choices: number[] = []) {
  const d = new DialogueRunner(s, SC, id);
  let ci = 0, guard = 0;
  while (!d.done && guard++ < 500) { if (d.choosing) d.choose(choices[ci++] ?? 0); else d.advance(); }
  return d;
}

describe('dialogue', () => {
  it('every scene link points at a real scene', () => {
    for (const sc of Object.values(SC)) {
      if (sc.next) expect(SC[sc.next], `${sc.id} → ${sc.next}`).toBeTruthy();
      for (const c of sc.choices || []) if (c.to) expect(SC[c.to], `${sc.id} → ${c.to}`).toBeTruthy();
    }
  });
  it('choices change affection and traits', () => {
    const s = freshState();
    play(s, 'wren_meet', [1]);
    expect(s.rel.wren.aff).toBeGreaterThanOrEqual(6);
    expect(s.traits.warmth).toBe(2);
    expect(s.rel.wren.met).toBe(true);
    expect(s.odyssey.quests.q_painter).toBe('active');
  });
  it('a level-up is announced', () => {
    const s = freshState();
    const r = applyEffects(s, { aff: { cassius: 12 } });
    expect(r.messages.some((m) => /Acquaintance/.test(m.text))).toBe(true);
  });
  it('Chapter I can be played start to finish with any choices', () => {
    for (const pick of [0, 1, 2]) {
      const s = freshState(); s.odyssey.name = 'Ada'; s.deep.cleared = 6;
      play(s, 'arrive'); play(s, 'cassius_meet', [pick]); play(s, 'wren_meet', [pick]);
      play(s, 'painter_meet', [pick]);
      expect(s.odyssey.quests.q_lamp).toBe('active');
      expect(canKindle(s)).toBe(true);
      const d = play(s, 'wren_lamp');
      expect(d.report.events).toContain('kindle');
      play(s, 'wren_after_lamp', [pick]);
      expect(s.odyssey.flags.chapter1Done).toBe(true);
      play(s, 'brine_meet', [pick]);
      expect(s.wallet.tideMarks).toBe(1);
    }
  });
});

describe('the Lighthouse', () => {
  it('the first lamp is always affordable after the prologue (no grinding)', () => {
    const s = freshState(); s.deep.cleared = 6;
    expect(worldLight(s, 'deep')).toBeGreaterThanOrEqual(LAMPS[0].need);
  });
  it('has fourteen lamps, the last never lit', () => {
    expect(LAMPS.length).toBe(14);
    expect(LAMPS[13].need).toBe(Infinity);
  });
});

describe('lore', () => {
  it('every entry cites at least one other, and citations resolve', () => {
    for (const e of LORE) {
      expect(e.cites.length, e.id).toBeGreaterThan(0);
      for (const c of e.cites) expect(LORE_BY_ID[c], `${e.id} cites ${c}`).toBeTruthy();
    }
  });
  it('every lore id granted by a scene exists', () => {
    for (const sc of Object.values(SC)) for (const id of sc.fx?.lore || []) expect(LORE_BY_ID[id], `${sc.id} grants ${id}`).toBeTruthy();
  });
});

describe('the opening mystery', () => {
  it('gathers clues from what you have seen, and lets you ask Wren at five', () => {
    const s = freshState();
    expect(cluesFound(s).length).toBe(0);
    s.lore.found.push('LOG-0002'); s.odyssey.flags.readNoteD = true; s.odyssey.flags.metWren = true; s.odyssey.flags.metPainter = true;
    expect(canAskWren(s)).toBe(false);
    s.lore.found.push('NICHE-1');
    expect(cluesFound(s).length).toBe(5); expect(canAskWren(s)).toBe(true);
    const d = play(s, 'wren_late', [1]);
    expect(d.done).toBe(true);
    expect(s.odyssey.flags.askedLate).toBe(true); expect(s.lore.found).toContain('LATE-1'); expect(s.odyssey.quests.q_late).toBe('done');
    expect(canAskWren(s)).toBe(false);
  });
  it('every clue names where it is found', () => { for (const c of CLUES) expect(c.where.length).toBeGreaterThan(5); });
});
