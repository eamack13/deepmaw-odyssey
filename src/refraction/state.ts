// The Refraction: what the save remembers (docs/worlds/refraction.md, section 12).
import type { CharId, WorldId } from '../state/gamestate';
import type { FacetPlan } from './plan';
export interface FacetFact { n: number; frame: string; loved: CharId | null; hurt: CharId | null; lastLamp: number; world: WorldId; eras: Record<string, string>; note: string; missing: string }
export interface RefractionState {
  /** era id -> act chosen, this Facet */
  eras: Record<string, string>;
  plan: FacetPlan | null; past: FacetFact[]; // the last 40
  heirlooms: string[]; hung: string[]; verbs: string[]; mutSeen: string[]; frames: string[]; reached: string[];
  echoes: { w: WorldId; n: number; d: string }[]; notes: string[]; anomalies: string[]; ending: boolean; turned: number;
}
export function freshRefraction(): RefractionState { return { eras: {}, plan: null, past: [], heirlooms: [], hung: [], verbs: [], mutSeen: [], frames: [], reached: [], echoes: [], notes: [], anomalies: [], ending: false, turned: 0 }; }
