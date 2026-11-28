// Deepmaw: Odyssey — boot.
import './fonts';
import { Game } from './engine/game';
import { deepRealm } from './realms/deep/deepRealm';
import { revealRealm } from './realms/reveal/revealRealm';
import { nexus2dRealm, nexus3dRealm } from './realms/nexus/nexus2d';
import { skywardRealm } from './realms/skyward/skyward';
import { worldLight } from './systems/light';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const game = new Game(canvas);
game.register(deepRealm);
game.register(revealRealm);
game.register(nexus2dRealm);
game.register(nexus3dRealm);
game.register(skywardRealm);

// The disguise breaks: the Leviathan's ending cracks into the login.
game.on('reveal', () => game.travel('reveal'));
// After the Reveal, the Deep's map has a way back up.
game.on('toNexus', () => game.travel('nexus2d', undefined, { kind: 'rise', fromCol: '#0a3a4a', toCol: '#2a1a3a', world: 'nexus', label: 'The Nexus' }));
// Every boss beaten after the Reveal feeds the Lighthouse.
game.on('stageClear', () => {
  if (!game.state.odyssey.revealed) return;
  game.deep.ui.showToast(`The Lighthouse stirs — ${worldLight(game.state, 'deep').toFixed(1)} Light from the Deep`, '#fff1c8');
});

// Before the Reveal the game is (and looks exactly like) Deepmaw. After it, you wake in the Nexus.
if (game.state.odyssey.revealed) document.title = 'Deepmaw: Odyssey';
// Returning players resume where the story is: the Nexus (Skyward runs are short; you always come home first).
game.start(game.state.odyssey.revealed ? (game.state.odyssey.lastRealm === 'nexus3d' && game.state.odyssey.flags.folded ? 'nexus3d' : 'nexus2d') : 'deep');

// test hook (harmless in normal play)
(window as unknown as { __odyssey: Game }).__odyssey = game;
