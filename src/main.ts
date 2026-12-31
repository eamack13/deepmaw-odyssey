// The Still Grotto (idle game), on its own. The rest of the world is a door (standalone/door.ts).
import { ALONE } from './standalone/where';
import './fonts';
import { Game } from './engine/game';
import type { RealmId } from './engine/realm';
import { installAccess, installKeys } from './engine/access';
import { grottoRealm } from './realms/grotto/grotto';
import { checkAchievements, offlineEarnings, earn, tick, weather } from './systems/grotto';
import { doorRealm, newGame } from './standalone/door';

installKeys();
const game = new Game(document.getElementById('c') as HTMLCanvasElement);
installAccess(game.deep.ctx, () => game.state.settings);
document.title = ALONE.name;
if (!navigator.webdriver && !game.state.odyssey.name && !game.state.deep.stats.runs) (game as unknown as { replaceState(s: unknown): void }).replaceState(newGame());
game.register(grottoRealm);
for (const id of ["deep","reveal","nexus3d","skyward","irontide","armada","smallworld","rush","undertow","refraction"] as RealmId[]) game.register(doorRealm(id, 'grotto'));
game.on('reveal', () => game.travel('reveal'));
game.on('toNexus', () => game.travel('nexus3d'));
// the cave goes on glowing on every screen, and while the page is closed
let t = 0;
game.on('frame', (dt: number) => { const G = game.state.grotto; weather.t += dt; if (!G.arrived) return; tick(G, dt); G.lastTick = Date.now(); if ((t += dt) > 0.5) { t = 0; for (const a of checkAchievements(G)) game.deep.ui.showToast('Achievement: ' + a.name, '#fff1c8'); } });
const G = game.state.grotto, away = Date.now() - (G.lastTick || Date.now()), off = G.arrived && away > 60_000 ? offlineEarnings(G, away) : null;
if (off) { earn(G, off.glow); G.lastTick = Date.now(); game.start('grotto', { slept: { secs: off.secs, glow: off.glow, capped: off.capped, dream: null } }); }
else game.start(navigator.webdriver ? (game.state.odyssey.revealed ? 'nexus3d' : 'deep') : 'nexus3d');

// test hook (harmless in normal play)
(window as unknown as { __odyssey: Game }).__odyssey = game;
