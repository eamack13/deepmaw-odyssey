// Skyward (paper plane and nest defense), on its own. The rest of the world is a door (standalone/door.ts).
import { ALONE } from './standalone/where';
import './fonts';
import { Game } from './engine/game';
import type { RealmId } from './engine/realm';
import { installAccess, installKeys } from './engine/access';
import { skywardRealm } from './realms/skyward/skyward';
import { doorRealm, newGame } from './standalone/door';

installKeys();
const game = new Game(document.getElementById('c') as HTMLCanvasElement);
installAccess(game.deep.ctx, () => game.state.settings);
document.title = ALONE.name;
if (!navigator.webdriver && !game.state.odyssey.name && !game.state.deep.stats.runs) (game as unknown as { replaceState(s: unknown): void }).replaceState(newGame());
game.register(skywardRealm);
for (const id of ["deep","reveal","nexus3d","irontide","grotto","armada","smallworld","rush","undertow","refraction"] as RealmId[]) game.register(doorRealm(id, 'skyward'));
game.on('reveal', () => game.travel('reveal'));
game.on('toNexus', () => game.travel('nexus3d'));
game.start(navigator.webdriver ? (game.state.odyssey.revealed ? 'nexus3d' : 'deep') : 'nexus3d');

// test hook (harmless in normal play)
(window as unknown as { __odyssey: Game }).__odyssey = game;
