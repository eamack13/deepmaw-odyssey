// The Lighthouse's Light. Every world feeds it; lamps are thresholds, not costs, so the
// main path never asks for grinding (owner's pacing rule). See docs/economy.md.
import type { GameState, WorldId } from '../state/gamestate';
import { skyLight } from './skyward';
import { grottoLight } from './grotto';
import { ironLight } from './irontide';

import { armadaLight } from './armada/state';
import { underLight } from './undertow/state';
import { smallLight } from './smallworld/state';
export interface LampDef { n: number; world: WorldId | 'refraction' | 'none'; need: number; chapter: string; opens: string }

/** Fourteen lamps. Twelve are lit through the worlds (two each), the 13th by the Refraction, the 14th never. */
export const LAMPS: LampDef[] = [
  { n: 1, world: 'deep', need: 6, chapter: 'I. The Dying Light', opens: 'The Sky Stair' },
  { n: 2, world: 'skyward', need: 8, chapter: 'II. The First Page', opens: 'The Nest Quarter' },
  { n: 3, world: 'skyward', need: 20, chapter: 'III. Wings or Fins', opens: 'The Iron Gate' },
  { n: 4, world: 'grotto', need: 8, chapter: 'IV. While You Slept', opens: 'The Forge' },
  { n: 5, world: 'irontide', need: 8, chapter: 'V. Iron Tide', opens: 'The Rush' },
  { n: 6, world: 'grotto', need: 14, chapter: 'VI. The Deep Roots', opens: 'The Undertow' },
  { n: 7, world: 'irontide', need: 20, chapter: 'VII. Mercy', opens: 'The Post Office' },
  { n: 8, world: 'deep', need: 30, chapter: 'VIII. Return to the Deep', opens: 'The Armada Pier' },
  { n: 9, world: 'armada', need: 8, chapter: 'IX. The Grey Armada', opens: 'The Observatory' },
  { n: 10, world: 'armada', need: 20, chapter: 'X. Salt and Medals', opens: 'The Small World' },
  { n: 11, world: 'smallworld', need: 8, chapter: 'XI. The Small World', opens: 'The Ledger Room' },
  { n: 12, world: 'smallworld', need: 20, chapter: 'XII. The Ledger', opens: 'The Lantern Stair' },
  { n: 13, world: 'refraction', need: 1, chapter: 'XIII. The Refraction', opens: 'The Refraction' },
  { n: 14, world: 'none', need: Infinity, chapter: '—', opens: '?' },
];

export function totalRelics(s: GameState) { let n = 0; for (const k in s.deep.relics) n += (s.deep.relics[k] || []).filter(Boolean).length; return n; }
export function totalStars(s: GameState) { let n = 0; for (const k in s.deep.stars) { const st = s.deep.stars[k] || {}; n += (st.clear ? 1 : 0) + (st.relics ? 1 : 0) + (st.flawless ? 1 : 0); } return n; }

/** Light contributed by each world. The Deep: one per boss beaten, half per relic, a quarter per star. */
export function worldLight(s: GameState, w: WorldId): number {
  switch (w) {
    case 'deep': return s.deep.cleared + totalRelics(s) * 0.5 + totalStars(s) * 0.25 + underLight(s.under) + ((s.odyssey.flags.deepLightBonus as number) || 0);
    case 'skyward': return skyLight(s.sky);
    case 'grotto': return grottoLight(s.grotto);
    case 'irontide': return ironLight(s.iron);
    case 'armada': return armadaLight(s.armada);
    case 'smallworld': return smallLight(s.small);
    case 'refraction': return s.refraction.turned > 0 ? 1 : 0;
    default: return (s.odyssey.flags[`light_${w}`] as number) || 0;
  }
}

export function nextLamp(s: GameState): LampDef | null { return LAMPS[s.odyssey.lampsLit] ?? null; }
export function canKindle(s: GameState): boolean {
  const L = nextLamp(s);
  if (!L || L.world === 'none' || L.world === 'refraction') return false;
  return worldLight(s, L.world) >= L.need;
}
