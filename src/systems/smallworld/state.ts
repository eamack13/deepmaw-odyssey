// The Small World: what the save remembers (docs/worlds/smallworld.md, section 11). Nothing here gets worse with time away.
export interface SmallState {
  days: Record<string, boolean>; built: Record<string, boolean>; lands: Record<string, boolean>;
  letters: string[]; replies: Record<string, string>; watered: number; bells: number; bestLap: number; seed: 'none' | 'taken' | 'left'; starsOut: number;
}
export function freshSmall(): SmallState { return { days: {}, built: {}, lands: {}, letters: [], replies: {}, watered: 0, bells: 0, bestLap: 0, seed: 'none', starsOut: 0 }; }
/** Light from the Small World, for Lamps XI (8) and XII (20) */
export function smallLight(_s: SmallState): number { return 0; }
