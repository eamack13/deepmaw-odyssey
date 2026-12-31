// Loose pages (src/lore/stacks.ts): play in a world for a few minutes and one of its pages turns up. In order, and never two at once.
import type { GameState, WorldId } from '../state/gamestate';
import { LORE, LORE_BY_ID } from '../lore/entries';
import { ASKED, PAGES } from '../lore/stacks';

export const FIRST = 150, EVERY = 200, APART = 150;
/** gives the page that's due, if one is, and says what it's called */
export function loosePage(s: GameState, w: WorldId): string | null {
  const f = s.odyssey.flags; if (!f.arrived) return null; const now = s.time.total; if (typeof f.pageAt !== 'number' || f.pageAt > now) { f.pageAt = now - APART / 2; return null; }
  if (now - f.pageAt < APART) return null; const shelf = PAGES[w] ?? [], i = shelf.findIndex((id) => !s.lore.found.includes(id));
  if (i >= 0 && (s.time.byWorld[w] ?? 0) >= FIRST + i * EVERY) { f.pageAt = now; s.lore.found.push(shelf[i]); return LORE_BY_ID[shelf[i]].title; }
  // the last one of all, behind the others
  if (!s.lore.found.includes('FACET-∞') && ASKED.every(([id]) => id === 'FACET-∞' || s.lore.found.includes(id)) && s.lore.found.length >= LORE.length * 0.75) { f.pageAt = now; s.lore.found.push('FACET-∞'); return LORE_BY_ID['FACET-∞'].title; }
  return null;
}
/** the room that's only there at fourteen minutes past, by the clock on the player's own wall */
export const roomOpen = (s: GameState, at = new Date()) => at.getMinutes() === 14 && s.lore.found.includes('DRAWER-3');
