// Deepmaw: Odyssey — boot.
import './fonts';
import { Game } from './engine/game';
import { deepRealm } from './realms/deep/deepRealm';

const canvas = document.getElementById('c') as HTMLCanvasElement;
const game = new Game(canvas);
game.register(deepRealm);

// Start where the player left off. Before the Reveal the game is (and looks exactly like) Deepmaw.
game.start('deep');

// test hook (harmless in normal play)
(window as unknown as { __odyssey: Game }).__odyssey = game;
