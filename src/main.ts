// The Nexus (the hub city), on its own. The rest of the world is a door (standalone/door.ts).
import { ALONE } from './standalone/where';
import './fonts';
import { Game } from './engine/game';
import type { RealmId } from './engine/realm';
import { installAccess, installKeys } from './engine/access';
import { nexusPlazaRealm } from './realms/nexus/nexusPlaza';
import { revealRealm } from './realms/reveal/revealRealm';
import { doorRealm, newGame } from './standalone/door';

installKeys();
const game = new Game(document.getElementById('c') as HTMLCanvasElement);
installAccess(game.deep.ctx, () => game.state.settings);
document.title = ALONE.name;
if (!navigator.webdriver && !game.state.odyssey.name && !game.state.deep.stats.runs) (game as unknown as { replaceState(s: unknown): void }).replaceState(newGame());
game.register(nexusPlazaRealm);
game.register(revealRealm);
for (const id of ["deep","skyward","irontide","grotto","armada","smallworld","rush","undertow","refraction"] as RealmId[]) game.register(doorRealm(id, 'nexus3d'));
game.on('reveal', () => game.travel('reveal'));
game.on('toNexus', () => game.travel('nexus3d'));
game.start(navigator.webdriver ? (game.state.odyssey.revealed ? 'nexus3d' : 'deep') : 'deep');

// test hook (harmless in normal play)
(window as unknown as { __odyssey: Game }).__odyssey = game;
