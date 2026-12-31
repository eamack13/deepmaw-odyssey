// What a battle at sea leaves behind in the save.
import type { GameState } from '../../state/gamestate';
import type { Battle } from './sim';
import { NAMES, salvageFor } from './state';

export interface Haul { won: boolean; first: boolean; mark: boolean; markNew: boolean; salvage: number; sunk: number; name: string | null; landings: number; time: number; hits: number; shots: number; hull: number }
/** names that come home with a mission, in the story */
export const NAME_FOR: Record<string, string> = { lanterns: 'crane', harrows_hour: 'tibb', mourning_flagship: 'sorley' };
export function recordSea(s: GameState, b: Battle): Haul {
  const A = s.armada, id = b.def.id, won = b.over === 'won', open = id === 'patrol', first = won && !A.won[id] && !open, mark = won && !open && b.def.marked(b), markNew = mark && !A.mark[id]; let name: string | null = null;
  A.sunk += b.sunk; A.mercies += b.mercies; A.landings += b.deck.landings; if (won) { A.wins[id] = (A.wins[id] ?? 0) + 1; if (open) A.patrols++; else A.won[id] = true; if (mark) A.mark[id] = true; if (!A.best[id] || b.t < A.best[id]) A.best[id] = Math.round(b.t); }
  const give = (n?: string) => { if (n && !A.names.includes(n)) { A.names.push(n); name = NAMES.find((q) => q.id === n)!.name; } }; if (won) { give(NAME_FOR[id]); if (open) give('bottle'); }
  const salvage = won ? salvageFor(open ? 6 : b.def.n, A.wins[id] ?? 1, b.sunk) : b.sunk * 4; s.wallet.mats.salvage = (s.wallet.mats.salvage ?? 0) + salvage;
  return { won, first, mark, markNew, salvage, sunk: b.sunk, name, landings: b.deck.landings, time: Math.round(b.t), hits: b.hits, shots: b.shots, hull: Math.max(0, b.me.hull / b.me.max) };
}
/** what the other worlds lend the ship: Gallow's crabs, the hangar's ink, the Grotto's patience */
export function lent(s: GameState) {
  const ink = Math.min(15, Object.values(s.sky.up).reduce((n, v) => n + (v || 0), 0)), sleeps = Math.min(1, (s.grotto.sleeps ?? 0) / 3);
  return { hands: s.iron.gallow === 'spared' ? 2 : 0, ink, mend: 0.1 * sleeps };
}
