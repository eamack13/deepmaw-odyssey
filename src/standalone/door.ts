// Stands where the rest of the world would be: the way in, the way out, and two ready-made saves.
import type { Game } from '../engine/game';
import type { Realm, RealmId } from '../engine/realm';
import { freshState } from '../state/gamestate';
import { importCode } from '../state/save';
import FULL from './full-save.txt?raw';
import { ALONE } from './where';

export function newGame() { const s = freshState(); Object.assign(s.odyssey, { revealed: ALONE.id !== 'deep', name: 'Diver', lampsLit: ALONE.lamps }); return s; }
export const doorRealm = (id: RealmId, play: RealmId) => (game: Game): Realm & { debug: unknown } => {
  const D = game.deep, go = () => game.travel(play); let t = 0;
  const flags = () => game.state.odyssey.flags as Record<string, unknown>;
  const begin = (s: ReturnType<typeof newGame>) => { if (flags().newCity) (s.odyssey.flags as Record<string, unknown>).newCity = true; (game as unknown as { replaceState(s: unknown): void }).replaceState(s); game.save(true); go(); };
  return {
    id, dim: '2d', world: 'nexus', enter() { t = 0; }, exit: () => ({}), debug: { interactLandmark: go }, update(dt) { t += dt; },
    render() {
      const V = D.V, x = V.w / 2, y = V.h * 0.34; D.ui.menuBackdrop(t, 0.6);
      D.ui.txt(ALONE.name, x, y, 44, '#f2fbff', 'center', D.util.FONT_T, 800); D.ui.txt('one game, all by itself', x, y + 42, 16, 'rgba(210,235,255,0.7)', 'center', D.util.FONT_T, 500);
      if (D.ui.button(x - 150, y + 90, 300, 58, 'Play', { primary: true, size: 22 }) || D.Input.pressed['Enter']) return go();
      if (D.ui.button(x - 150, y + 162, 300, 46, 'A new game', { size: 17 })) return begin(newGame());
      if (D.ui.button(x - 150, y + 220, 300, 46, 'Everything unlocked', { size: 17 })) return begin(importCode(FULL.trim()));
      if (D.ui.button(x - 150, y + 290, 300, 42, `The new city (being built): ${flags().newCity ? 'on' : 'off'}`, { size: 14 })) { flags().newCity = !flags().newCity; game.markDirty(); }
    },
  };
};
