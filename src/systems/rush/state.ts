// The Rush: what the save remembers (docs/worlds/rush.md, section 11).
export interface RushState {
  rounds: Record<string, number>; wins: Record<string, number>; tricks: Record<string, boolean>;
  /** the last five places per game: the bots' skill follows them */
  form: Record<string, number[]>;
  tickets: number; hats: Record<string, boolean>; hat: string; deco: Record<string, boolean>; bag: string[]; art: Record<string, string>; pearlSec: number; pearlPaid: number;
}
export function freshRush(): RushState { return { rounds: {}, wins: {}, tricks: {}, form: {}, tickets: 0, hats: {}, hat: '', deco: {}, bag: [], art: {}, pearlSec: 0, pearlPaid: 0 }; }
