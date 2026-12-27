// The save as it was before the crystal turned. It has a place of its own, outside the rotating backups, so ten minutes of play
// can't push it out; it is read back before anything else happens, and it can be swapped in again, whole, from the Wick Hall.
import { SAVE_KEY, migrate, storeState, type KV } from '../state/save';
import type { GameState } from '../state/gamestate';

export const FACET_KEY = SAVE_KEY + '.facet';
/** Put `s` aside. False: there was no room, or it didn't read back the same. Then nothing may be turned. */
export function setAside(kv: KV, s: GameState, now = Date.now()): boolean {
  const data = now + '|' + JSON.stringify(s);
  try { kv.setItem(FACET_KEY, data); return kv.getItem(FACET_KEY) === data; } catch { return false; }
}
export function aside(kv: KV): { at: number; state: GameState } | null {
  try { const m = /^(\d+)\|([^]*)$/.exec(kv.getItem(FACET_KEY) || ''); return m ? { at: +m[1], state: migrate(JSON.parse(m[2])) } : null; } catch { return null; }
}
/** Go back to the Facet before; the one you leave takes its place, so going back can itself be undone. Null: nothing was changed. */
export function swapBack(kv: KV, s: GameState, now = Date.now()): GameState | null {
  const was = aside(kv); if (!was || !setAside(kv, s, now)) return null;
  return storeState(kv, was.state, now) ? was.state : null;
}
