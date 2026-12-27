// What a round is worth, and what it buys. No timers, no daily bonus, nothing expires (docs/worlds/rush.md, sections 2 and 9).
import type { GameState } from '../../state/gamestate';

export const POINTS = [4, 2, 1, 0];
export const PEARL_CAP = 150, HOUR = 3600;
/** pearls for a round, inside an hour of play time (never the calendar) */
export function payPearls(s: GameState, n: number): number {
  const R = s.rush; if (s.time.total - R.pearlSec >= HOUR || R.pearlSec > s.time.total) { R.pearlSec = s.time.total; R.pearlPaid = 0; }
  const k = Math.max(0, Math.min(n, PEARL_CAP - R.pearlPaid)); R.pearlPaid += k; s.deep.pearls += k; return k;
}
export interface Payout { tickets: number; pearls: number; trick: boolean; place: number }
export function recordRound(s: GameState, game: string, place: number, trick: boolean): Payout {
  const R = s.rush; R.rounds[game] = (R.rounds[game] || 0) + 1; if (place === 1) R.wins[game] = (R.wins[game] || 0) + 1;
  R.form[game] = [...(R.form[game] ?? []), place].slice(-5); const first = trick && !R.tricks[game]; if (first) R.tricks[game] = true;
  const tickets = 1 + (place === 1 ? 1 : 0) + (first ? 1 : 0); R.tickets += tickets;
  return { tickets, pearls: payPearls(s, [12, 10, 8, 6][place - 1] ?? 6), trick: first, place };
}
export const roundsOf = (s: GameState) => Object.values(s.rush.rounds).reduce((a, b) => a + b, 0);

export interface HatDef { id: string; name: string; cost: number; line: string }
export const HATS: HatDef[] = [
  { id: 'paper', name: 'Paper crown', cost: 5, line: 'Somebody has to be king of something.' },
  { id: 'cone', name: 'Party cone', cost: 6, line: 'The elastic is the worst part.' },
  { id: 'bowler', name: 'Bowler', cost: 9, line: 'For serious falling-over.' },
  { id: 'kettle', name: 'Tin kettle', cost: 12, line: 'Gallow says it is regulation.' },
  { id: 'boater', name: 'Straw boater', cost: 14, line: 'Never been on a boat.' },
  { id: 'topper', name: 'Top hat', cost: 18, line: 'One careful owner. One careless one.' },
  { id: 'umbrella', name: 'Umbrella hat', cost: 24, line: 'It lost a duel. It’s fine now.' },
  { id: 'puffer', name: 'The understudy', cost: 30, line: 'He’s asleep. Don’t hum.' },
  { id: 'captain', name: 'Ferry captain', cost: 36, line: 'The ferry was never found.' },
  { id: 'lamp', name: 'Lamp on a cap', cost: 45, line: 'It can’t burn out. Nobody knows why.' },
  { id: 'wheel', name: 'Small big wheel', cost: 60, line: 'It turns when you’re pleased.' },
];
/** things for the street itself */
export interface DecoDef { id: string; name: string; cost: number; line: string }
export const DECOS: DecoDef[] = [
  { id: 'bunting', name: 'More bunting', cost: 6, line: 'There was a gap by the wheel.' },
  { id: 'lanterns', name: 'Paper lanterns', cost: 10, line: 'Orange. Bramble picked them.' },
  { id: 'flowers', name: 'Flower tubs', cost: 14, line: 'Real ones, from the Grotto road.' },
  { id: 'posters', name: 'VOTE posters', cost: 18, line: 'Mortimer would like it noted.' },
  { id: 'statue', name: 'A brass pufferfish', cost: 40, line: 'He sat for it. It took nine goes.' },
];
export function buyHat(s: GameState, id: string): boolean { const R = s.rush, h = HATS.find((q) => q.id === id); if (!h || R.hats[id] || R.tickets < h.cost) return false; R.tickets -= h.cost; R.hats[id] = true; R.hat = id; return true; }
export function wearHat(s: GameState, id: string) { const R = s.rush; if (R.hats[id]) R.hat = R.hat === id ? '' : id; }
export function buyDeco(s: GameState, id: string): boolean { const R = s.rush, h = DECOS.find((q) => q.id === id); if (!h || R.deco[id] || R.tickets < h.cost) return false; R.tickets -= h.cost; R.deco[id] = true; return true; }
