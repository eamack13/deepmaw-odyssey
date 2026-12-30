// Who's playing the part. Send a certain sergeant home on a certain afternoon and somebody else has to lead the column.
import type { GameState } from '../state/gamestate';
let home = false;
/** read the flag before anything is said */
export function recast(s: GameState) { home = !!s.odyssey.flags.gallowHome; }
export const gallowHome = () => home;
/** the same line, with the right name in it */
export const cast = (t: string) => (home ? t.replace(/GALLOW/g, 'DREDGE').replace(/Gallow/g, 'Dredge') : t);
