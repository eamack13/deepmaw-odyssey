// The first release's opening mystery (docs/core-canon.md §3): "Why does everyone act as if you are late?"
// Clues are things you have already seen or found; the board only gathers them. Nothing here answers the question:
// the canon keeps it open, and Wren's conversation deepens it instead.
import type { GameState } from '../state/gamestate';

export const MYSTERY_QUESTION = 'Why does everyone act as if you are late?';

export interface Clue { id: string; title: string; text: string; where: string; has: (s: GameState) => boolean }
const lore = (id: string) => (s: GameState) => s.lore.found.includes(id);
const flag = (k: string) => (s: GameState) => !!s.odyssey.flags[k];

export const CLUES: Clue[] = [
  { id: 'login', title: '“Welcome back”', where: 'the login, after the Leviathan', has: lore('LOG-0002'),
    text: 'The screen said WELCOME BACK, DIVER. SESSION 0001 RESTORED. Restored from what?' },
  { id: 'noteD', title: 'A note signed D.', where: 'under a stone on the Salt Steps', has: flag('readNoteD'),
    text: '“You made it. Good.” In your handwriting. You have never seen it before.' },
  { id: 'wren', title: 'Wren’s slip', where: 'meeting Wren at the Lighthouse', has: flag('metWren'),
    text: '“You look like someone.” She caught herself, the way people do when they say a name too early.' },
  { id: 'painter', title: '“Late, but then you always are”', where: 'the Painter’s Studio', has: flag('metPainter'),
    text: 'The Painter began your portrait before you arrived. “I always do.”' },
  { id: 'logbook', title: 'The Keeper’s loose page', where: 'lighting the first lamp', has: lore('LOG-0003'),
    text: '“Wren says it’s the first time. It isn’t. I have written this sentence before.”' },
  { id: 'niche', title: 'LATE / AGAIN', where: 'the hidden niche off Lantern Lane', has: lore('NICHE-1'),
    text: 'Scratched into candle wax: a circle of fourteen, and the words LATE and AGAIN.' },
  { id: 'roof', title: 'Chalk on the roof', where: 'the roof garden above Lantern Court', has: lore('ROOF-1'),
    text: '“They all act like you’re late because you are. You always are. It isn’t your fault; it’s the stairs.”' },
  { id: 'sketch', title: 'A sketch dated tomorrow', where: 'the Studio’s porch roof', has: lore('SKETCH-1'),
    text: 'The Painter drew you standing in the plaza, looking up. The date is tomorrow’s.' },
  { id: 'wick', title: 'Two cups, one unused', where: 'the Wick Hall window', has: lore('WICK-1'),
    text: 'A table set for two. A calendar with every day crossed out, then the crossings-out crossed out.' },
  { id: 'shrine', title: 'The third lamp', where: 'the shrine in Lantern Court', has: lore('LANE-1'),
    text: '“If you come back by the lane, the third lamp is the one that never goes out.” It is out.' },
  { id: 'form14', title: 'A form, already filled in', where: 'the Bureau of Arrivals, north of Studio Row', has: lore('FORM-14'),
    text: 'NOTICE OF LATE ARRIVAL, in your handwriting, the ink still wet. “You never have written it,” said the clerk.' },
];

/** clues needed before you can put the question to Wren */
export const THEORY_AT = 5;

export function cluesFound(s: GameState): Clue[] { return CLUES.filter((c) => c.has(s)); }
export function canAskWren(s: GameState): boolean { return cluesFound(s).length >= THEORY_AT && !s.odyssey.flags.askedLate; }
