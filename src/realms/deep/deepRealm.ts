// World 1: The Deep — the original Deepmaw, intact, running as a realm.
import type { Game } from '../../engine/game';
import type { Realm, RealmResult } from '../../engine/realm';
import type { GameState } from '../../state/gamestate';

export function deepRealm(game: Game): Realm {
  const D = game.deep;
  return {
    id: 'deep',
    dim: '2d',
    world: 'deep',
    ownsInputFrame: true, // the original fixed-step loop decides when an input frame is consumed
    enter(state: GameState, _from, data) {
      const G = D.G;
      D.SAVE = state.deep;
      D.audio.musicSet(D.audio.MOODS.menu);
      if (data && typeof data.stage === 'number') { D.startStage(data.stage as number); return; }
      if (state.odyssey.revealed) { G.state = 'map'; G.mapSel = Math.min(state.deep.cleared, D.data.STAGES.length - 1); }
      else G.state = 'title';
      G.fade = 1;
    },
    update(dt) { D.frame(dt); },
    render() { /* the original engine renders inside frame() */ },
    exit(): RealmResult {
      const G = D.G;
      if (G.state === 'play') G.state = 'map';
      return { data: { cleared: D.SAVE.cleared } };
    },
  };
}
