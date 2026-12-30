// What a Facet is remembered by.
import type { GameState } from '../state/gamestate';
import { portraitSpec } from '../portrait/spec';
import type { Stood } from './state';
/** affection that counts as "we're on good terms" at the start of a Facet */
export const MIN_AFF = 25;
/** how it stands between you and Wren */
export function stood(s: GameState): Stood {
  const w = s.rel.wren, T = s.traits;
  if (w.romance || w.aff >= 55) return 'loved';
  if (T.warmth <= -5 || w.aff < 0) return 'cruel';
  if (portraitSpec(s).weights.deep < 0.12 && Math.max(...Object.values(T).map(Math.abs)) >= 8) return 'unknown';
  return w.aff >= 15 ? 'friends' : 'cold';
}
