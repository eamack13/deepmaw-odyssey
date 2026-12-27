// The Refraction: what the save remembers (docs/worlds/refraction.md, section 12).
import type { CharId, WorldId } from '../state/gamestate';
import type { Atmos, FacetPlan } from './plan';
/** how it stood between you and Wren when a Facet ended: it chooses the line she wakes you with */
export type Stood = 'loved' | 'friends' | 'cold' | 'cruel' | 'unknown';
export interface FacetFact {
  n: number; frame: string; loved: CharId | null; hurt: CharId | null; lastLamp: number; world: WorldId; eras: Record<string, string>; note: string; missing: string;
  verb: string; muts: string[]; atmos: Atmos | null; stood: Stood; aim: boolean;
}
export interface RefractionState {
  /** era id -> act chosen, this Facet */
  eras: Record<string, string>;
  plan: FacetPlan | null; past: FacetFact[]; // the last 40
  heirlooms: string[]; hung: string[]; verbs: string[]; mutSeen: string[]; frames: string[]; reached: string[];
  echoes: { w: WorldId; n: number; d: string }[]; notes: string[]; anomalies: string[]; ending: boolean; turned: number;
  /** recognition lines already said (never again until all are used), and the last Facet in which she has said one */
  greeted: string[]; recognised: number;
  /** this Facet only: whom you have asked to the table, scenes told, seconds spent in each world when it began */
  told: string[]; base: Partial<Record<WorldId, number>>; aim: boolean;
  /** archive entry -> the Facet it was found in (absent: the first) */
  loreAt: Record<string, number>;
}
export function freshRefraction(): RefractionState {
  return { eras: {}, plan: null, past: [], heirlooms: [], hung: [], verbs: [], mutSeen: [], frames: [], reached: [], echoes: [], notes: [], anomalies: [], ending: false, turned: 0, greeted: [], recognised: 0, told: [], base: {}, aim: false, loreAt: {} };
}
