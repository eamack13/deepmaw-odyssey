// What the Undertow remembers.
import type { AreaId, Tool } from './maps';
export interface UnderState { met: boolean; at: { a: AreaId; r: string }; tools: Tool[]; tool: Tool | null; /** extra bubbles of air found */ air: number; keys: Record<string, number>; great: AreaId[]; maps: AreaId[]; weights: AreaId[]; /** doors opened, chests emptied, rooms solved, glass broken, kelp burnt: `a:room:what` */ done: string[]; seen: string[]; notes: string[]; bell: boolean; coat: '' | 'took' | 'left'; pearls: number; bought: number; falls: number; time: number; night: string[]; mapOut: boolean }
export const freshUnder = (): UnderState => ({ met: false, at: { a: 'cistern', r: 'drain' }, tools: [], tool: null, air: 0, keys: {}, great: [], maps: [], weights: [], done: [], seen: [], notes: [], bell: false, coat: '', pearls: 0, bought: 0, falls: 0, time: 0, night: [], mapOut: false });
/** five for each of the four places, four for the bell: with the Deep's own six keepers, exactly Lamp VIII; dark dives a half each */
export const underLight = (u: UnderState) => u.weights.length * 5 + (u.bell ? 4 : 0) + Math.min(9, u.night.length) * 0.5;
export const AIR = 3;
