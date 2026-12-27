// Who you're up against (docs/worlds/rush.md, section 7). They play with your buttons and your speeds; only their nerves differ.
import type { CharId, GameState } from '../../state/gamestate';
import type { Skill } from './game';

export type Pennant = 'star' | 'diamond' | 'square' | 'circle' | 'triangle';
export interface BotDef { id: string; char?: CharId; name: string; col: string; pennant: Pennant; won: string; lost: string; best: string[] }
export const BOTS: Record<string, BotDef> = {
  cassius: { id: 'cassius', char: 'cassius', name: 'Cass', col: '#9fb4ff', pennant: 'diamond', best: ['duel'], won: 'Twice. That was the second.', lost: 'The sun was in my… it’s night. Fine.' },
  gallow: { id: 'gallow', char: 'gallow', name: 'Gallow', col: '#ff7a4a', pennant: 'square', best: ['tinmaus'], won: 'THAT WAS A PINCH, BUCKET.', lost: 'I WAS PUSHED BY WIND.' },
  pip: { id: 'pip', char: 'pip', name: 'Pip', col: '#6ac8a8', pennant: 'circle', best: ['dash'], won: 'Eleven degrees. I said eleven.', lost: 'The plank was not to specification.' },
  bramble: { id: 'bramble', char: 'bramble', name: 'Bramble', col: '#f4a0c8', pennant: 'triangle', best: ['puffer', 'sitting'], won: 'Did I? Oh, Pip, look, I—', lost: 'It was lovely, though.' },
};
/** you: a gold pennant, always */
export const YOU_COL = '#ffd24a';
export const colOf = (id: string) => BOTS[id]?.col ?? (id === 'painter' ? '#e86aa0' : YOU_COL);
export const pennantOf = (id: string): Pennant => BOTS[id]?.pennant ?? (id === 'you' ? 'star' : 'triangle');

/** how good they'll be, from your last five places in this game: never told, never outside three levels */
export function skillFor(s: GameState, game: string): Skill {
  const f = s.rush.form[game] ?? []; if (!s.rush.rounds[game]) return 'gentle'; if (f.length < 2) return 'even';
  const avg = f.reduce((a, b) => a + b, 0) / f.length; return avg <= 1.7 ? 'sharp' : avg <= 2.9 ? 'even' : 'gentle';
}
/** not everyone has the same evening: the one whose game this is plays a level up (never in your first round of it) */
export function skillOfBot(s: GameState, game: string, bot: string): Skill {
  const k = skillFor(s, game); return s.rush.rounds[game] && k === 'even' && BOTS[bot]?.best.includes(game) ? 'sharp' : k;
}
