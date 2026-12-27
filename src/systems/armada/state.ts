// The Grey Armada: what the save remembers (docs/worlds/armada.md, section 11). Keyed by mission id, never by index.
export interface ArmadaState {
  won: Record<string, boolean>; mark: Record<string, boolean>; best: Record<string, number>;
  names: string[]; up: Record<string, number>; landings: number; mercies: number; sunk: number; patrols: number; wrecks: string[];
}
export function freshArmada(): ArmadaState { return { won: {}, mark: {}, best: {}, names: [], up: {}, landings: 0, mercies: 0, sunk: 0, patrols: 0, wrecks: [] }; }
/** Light from the Armada, for Lamps IX (8) and X (20) */
export function armadaLight(_a: ArmadaState): number { return 0; }
