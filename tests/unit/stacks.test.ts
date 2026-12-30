import { describe, expect, it } from 'vitest';
import { freshState } from '../../src/state/gamestate';
import { LORE, LORE_BY_ID } from '../../src/lore/entries';
import { ASKED, PAGES, WORDS, askFor, nthWord } from '../../src/lore/stacks';
import { loosePage, roomOpen } from '../../src/systems/pages';

describe('the Stacks', () => {
  it('has nearly two hundred pages, no two the same', () => { expect(LORE.length).toBeGreaterThan(195); expect(new Set(LORE.map((e) => e.id)).size).toBe(LORE.length); expect(new Set(LORE.map((e) => e.title)).size).toBe(LORE.length); for (const e of LORE) expect(e.text.length, e.id).toBeLessThan(430); });
  it('turns pages up a few minutes apart, and every one of them in the end', () => {
    const s = freshState(1, 7); expect(loosePage(s, 'deep')).toBeNull(); s.odyssey.flags.arrived = true; let last = -999, n = 0;
    for (const w of Object.keys(PAGES) as (keyof typeof PAGES)[]) for (let k = 0; k < 7200 / 5; k++) { s.time.total += 5; s.time.byWorld[w as 'deep'] += 5; if (loosePage(s, w as 'deep')) { expect(s.time.total - last).toBeGreaterThanOrEqual(75); last = s.time.total; n++; } }
    expect(n).toBe(Object.values(PAGES).flat().length);
  });
  it('doesn’t empty the drawer over somebody who’s been playing for a year', () => { const s = freshState(1, 7); s.odyssey.flags.arrived = true; s.time.total = 1e6; s.time.byWorld.nexus = 1e6; let n = 0; for (let k = 0; k < 120; k++) { s.time.total += 5; if (loosePage(s, 'nexus')) n++; } expect(n).toBeLessThan(5); });
  it('has ciphers that come out', () => {
    // one: first letters of the menu
    expect(LORE_BY_ID['SKY-6'].text.split('.')[0].split(' · ').map((w) => w[0]).join('')).toBe('LOOKDOWN');
    // two: everything fourteen places on
    const un = LORE_BY_ID['DRAWER-1'].text.split('next page: ')[1].replace(/[a-z]/gi, (c) => { const b = c < 'a' ? 65 : 97; return String.fromCharCode(((c.charCodeAt(0) - b - 14 + 26) % 26) + b); }); expect(un).toContain('Ask for the heron');
    // three: the page, and the word on it
    const said = [...LORE_BY_ID['DRAWER-2'].text.matchAll(/([A-Z]+-\d+) : (\d+)/g)].map(([, id, n]) => nthWord(LORE_BY_ID[id].text, +n)); expect(said.join(' ')).toBe('somebody was listening');
    for (const w of WORDS) { expect(askFor(w.word.toLowerCase())?.page).toBe(w.page); expect(LORE_BY_ID[w.from]).toBeTruthy(); } expect(askFor('the heron')?.page).toBe('DRAWER-2'); expect(askFor('look down')?.page).toBe('DRAWER-1'); expect(askFor('crab')).toBeUndefined();
  });
  it('opens the room at fourteen minutes past, and only to somebody who’s been told', () => { const s = freshState(1, 7), at = (m: number) => new Date(2026, 1, 1, 9, m); expect(roomOpen(s, at(14))).toBe(false); s.lore.found.push('DRAWER-3'); expect(roomOpen(s, at(14))).toBe(true); expect(roomOpen(s, at(15))).toBe(false); });
  it('keeps the last page for last', () => { const s = freshState(1, 7); s.odyssey.flags.arrived = true; s.lore.found = LORE.map((e) => e.id).filter((i) => i !== 'FACET-∞'); s.odyssey.flags.pageAt = 0; s.time.total = 999; expect(loosePage(s, 'nexus')).toBe('The Last Page'); expect(ASKED.length).toBe(5); });
});
