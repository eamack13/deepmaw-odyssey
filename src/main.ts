// Deepmaw: Odyssey — boot.
import './fonts';
import { Game } from './engine/game';
import { installAccess, installKeys } from './engine/access';
import { deepRealm } from './realms/deep/deepRealm';
import { revealRealm } from './realms/reveal/revealRealm';
import { nexus2dRealm } from './realms/nexus/nexus2d';
import { nexusPlazaRealm } from './realms/nexus/nexusPlaza';
import { skywardRealm } from './realms/skyward/skyward';
import { grottoRealm, pickDream, type SleptSummary } from './realms/grotto/grotto';
import { irontideRealm } from './realms/irontide/irontide';
import { rushRealm } from './realms/rush/rush';
import { armadaRealm } from './realms/armada/armada';
import { undertowRealm } from './realms/undertow/undertow';
import { smallworldRealm } from './realms/smallworld/smallworld';
import { refractionRealm } from './realms/refraction/refraction';
import { tick as grottoTick, offlineEarnings, earn, checkAchievements, grottoLight } from './systems/grotto';
import { gpu, greyGL } from './engine/gl';
import { on as rule } from './refraction/mutators';
import { weather } from './systems/grotto';
import { LAMPS } from './systems/light';
import { applyEffects } from './story/dialogue';
import { worldLight } from './systems/light';
import { collect } from './systems/collections';
import { watch } from './systems/account';

installKeys(); // before the worlds listen
const canvas = document.getElementById('c') as HTMLCanvasElement;
const game = new Game(canvas);
installAccess(game.deep.ctx, () => game.state.settings);
game.register(deepRealm);
game.register(revealRealm);
game.register(nexus2dRealm);
game.register(nexusPlazaRealm); // the Nexus is always 3D (owner's direction)
game.register(skywardRealm);
game.register(grottoRealm);
game.register(irontideRealm);
game.register(rushRealm);
game.register(armadaRealm);
game.register(undertowRealm);
game.register(smallworldRealm);
game.register(refractionRealm);

// The disguise breaks: the Leviathan's ending cracks into the login.
game.on('reveal', () => game.travel('reveal'));
// After the Reveal, the Deep's map has a way back up.
game.on('toNexus', () => game.travel('nexus3d', undefined, { kind: 'fold', fromCol: '#0a3a4a', toCol: '#2a1a3a', world: 'nexus', label: 'The Nexus', dur: 3.4, forms: ['fish', 'diver'], rim: '#fff1c8' }));
// Every boss beaten after the Reveal feeds the Lighthouse.
game.on('stageClear', () => {
  if (!game.state.odyssey.revealed) return;
  game.deep.ui.showToast(`The Lighthouse stirs — ${worldLight(game.state, 'deep').toFixed(1)} Light from the Deep`, '#fff1c8');
});

// Before the Reveal the game is (and looks exactly like) Deepmaw. After it, you wake in the Nexus.
if (game.state.odyssey.revealed) document.title = 'Deepmaw: Odyssey';
// The Still Grotto keeps working in the background while you play anywhere else (spec 2.9).
let achT = 0, cardSeen = false;
game.on('frame', (dt: number) => {
  if (!cardSeen && !navigator.webdriver && game.current?.dim === '3d') { cardSeen = true; if (gpu().none) game.deep.ui.showToast('This browser isn’t using your graphics card, so 3D will be slow. Look for “graphics acceleration” in its settings.', '#ffb347'); }
  const G = game.state.grotto;
  greyGL(rule(game.state, 'z-onecolour') && game.current?.id !== 'refraction' && game.current?.id !== 'nexus3d');
  weather.t += dt; weather.muts = game.state.refraction.plan?.muts ?? []; if (game.current?.id !== 'grotto') weather.here = weather.open = false;
  if (!G.arrived) return;
  grottoTick(G, dt);
  G.lastTick = Date.now();
  achT += dt;
  if (achT > 0.5) {
    achT = 0;
    for (const a of checkAchievements(G)) game.deep.ui.showToast(`Achievement: ${a.name}`, '#fff1c8');
    const s = game.state, q = s.odyssey.quests;
    if (s.odyssey.lampsLit === 3 && grottoLight(G) >= LAMPS[3].need && !s.odyssey.flags.lamp4Told) { s.odyssey.flags.lamp4Told = true; q.q_lamp4 = 'active'; game.deep.ui.showToast('The Grotto’s light is enough for Lamp IV. Wren is waiting.', '#fff1c8'); }
  }
});

// The Account watches everything you do, in every world. Before the Reveal it stays quiet: the disguise holds.
let accT = 0;
game.on('frame', (dt: number) => {
  accT += dt; if (accT < 1) return; accT = 0;
  const got = collect(game.state), told = [...watch(game.state), ...got]; if (!game.state.odyssey.revealed) return;
  const n = told.find((t) => t.kind === 'level') || told.find((t) => t.kind === 'task') || told[0]; // one at a time: the biggest news
  if (n) game.deep.ui.showToast(n.text, n.kind === 'level' ? '#ffe28a' : '#9fe0c0');
});

// "Leaving the game sends you here": if you've been away, you wake in the Grotto to a "While you slept…" card.
let slept: SleptSummary | null = null;
{
  const s = game.state, G = s.grotto, away = Date.now() - (G.lastTick || Date.now());
  if (s.odyssey.revealed && G.arrived && away > 60_000) {
    const off = offlineEarnings(G, away);
    earn(G, off.glow);
    G.bestOffline = Math.max(G.bestOffline, off.secs);
    const dream = off.secs >= 20 * 60 ? pickDream(s, Math.random()) : null;
    if (dream) { if (!G.dreams.includes(dream)) G.dreams.push(dream); applyEffects(s, { lore: [dream] }); }
    slept = { secs: off.secs, glow: off.glow, capped: off.capped, dream };
    G.lastTick = Date.now();
  }
}

// Returning players resume where the story is: the Grotto if they slept, else the Nexus.
if (slept) game.start('grotto', { slept });
else game.start(game.state.odyssey.revealed ? 'nexus3d' : 'deep');

// test hook (harmless in normal play)
(window as unknown as { __odyssey: Game }).__odyssey = game;
