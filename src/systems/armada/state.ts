// The Grey Armada: what the save remembers (docs/worlds/armada.md, section 11). Keyed by mission id, never by index.
export interface ArmadaState {
  won: Record<string, boolean>; mark: Record<string, boolean>; best: Record<string, number>;
  names: string[]; up: Record<string, number>; landings: number; mercies: number; sunk: number; patrols: number; wrecks: string[]; /** how good the enemy's gunners are */ level: 'calm' | 'easy' | 'normal' | 'hard'; wins: Record<string, number>;
}
export function freshArmada(): ArmadaState { return { won: {}, mark: {}, best: {}, names: [], up: {}, landings: 0, mercies: 0, sunk: 0, patrols: 0, wrecks: [], level: 'normal', wins: {} }; }
const LIT = ['first_watch', 'milk_run', 'lanterns', 'paper_over_steel', 'quiet_below', 'harrows_hour', 'the_line', 'mourning_flagship'];
/** Light from the Armada, for Lamps IX (8) and X (20): 2 a mission, a half for its mark, 1 a name brought home, 1 each for the first landing and the First Bell's wreck. 28 at most. */
export function armadaLight(a: ArmadaState): number {
  return LIT.reduce((n, id) => n + (a.won[id] ? 2 : 0) + (a.mark[id] ? 0.5 : 0), 0) + Math.min(6, a.names.length) + (a.landings > 0 ? 1 : 0) + (a.wrecks.includes('first_bell') ? 1 : 0);
}

/** the First Bell's people: forty-one went down; six nameplates came up. Three come with the story, three have to be found. */
export const NAMES: { id: string; name: string; post: string; say: string; from: string }[] = [
  { id: 'crane', name: 'Oduya Crane', post: 'signalman', say: 'He answered the lamp. One word. His spelling was otherwise poor.', from: 'lanterns' },
  { id: 'tibb', name: 'Tibb Marrow', post: 'stoker', say: 'She kept a hen aboard. I had forbidden the hen. I ate the eggs.', from: 'harrows_hour' },
  { id: 'sorley', name: 'Sorley Finch', post: 'first officer', say: 'He asked me to marry him in the form of a weather report. I corrected the pressure.', from: 'mourning_flagship' },
  { id: 'bottle', name: 'Pell Anders', post: 'cook', say: 'Forty-one dinners were on the stove. He would have wanted that noted.', from: 'a bottle in Open Water' },
  { id: 'brine', name: 'Lise Quill', post: 'gunner', say: 'She never hit anything on purpose. She told me so, and I put it down as an accident.', from: 'Mother Brine, for one pearl and an apology' },
  { id: 'deep', name: 'the ship’s boy', post: 'no rank', say: 'Nobody had written his name down. I have looked for nine years. Now it is on a plate.', from: 'the wreck in the Deep' },
];
/** salvage for a win: more for the later ones, less for the same one over and over */
export const salvageFor = (n: number, wins: number, sunk: number) => Math.round((30 + 10 * Math.min(8, n) + 4 * sunk) * (wins > 3 ? 0.5 : 1));
