// A finished save: every world done, every lamp lit, everything bought, found and earned. Built from the game's own tables, so it
// grows with them, and checked by tests/unit/fullsave.test.ts. `node tools/save/make.cjs` writes it to play/saves/.
// Left open on purpose, because they are the player's to decide: the last two evenings with Wren and with Cass (whom you love, if
// anybody), and turning the crystal at the top of the Lantern Stair, which begins another life.
import { freshState, WORLD_IDS, type CharId, type GameState } from '../../src/state/gamestate';
import { SKY_UPGRADES, ZONES, morphStage } from '../../src/systems/skyward';
import { ACHIEVEMENTS, CLICK_UPS, HELPERS, checkAchievements } from '../../src/systems/grotto';
import { CREW, FRONT, TREE } from '../../src/systems/irontide';
import { COSMETICS, buy as buyCosmetic } from '../../src/systems/wardrobe';
import { SKILL_IDS, levelOf, skillOf, watch } from '../../src/systems/account';
import { collect, earned, LADDERS, RUNGS } from '../../src/systems/collections';
import { DECOS, HATS } from '../../src/systems/rush/score';
import { GAMES } from '../../src/systems/rush/games';
import { MISSIONS } from '../../src/systems/armada/missions';
import { FITTINGS } from '../../src/systems/armada/ships';
import { NAMES } from '../../src/systems/armada/state';
import { BUILDINGS, ERRANDS, STORY } from '../../src/systems/smallworld/state';
import { LETTERS, REPLIES } from '../../src/story/letters';
import { MARKET } from '../../src/story/market';
import { DREAMS } from '../../src/story/chapter4';
import { EVENINGS } from '../../src/story/evenings';
import { SCENES } from '../../src/realms/nexus/nexus2d';
import { RUSH } from '../../src/story/rush';
import { CHAPTER13 } from '../../src/story/chapter13';
import { CHAPTER13B } from '../../src/story/chapter13b';
import { DARK_SCENES } from '../../src/story/darkHour';
import { KEYS, NOTES } from '../../src/realms/nexus/plaza';
import { LORE } from '../../src/lore/entries';
import { ENEMY_ORDER } from '../../src/realms/skyward/defenseData';
import { seenKey } from '../../src/realms/skyward/defenseView';
import type { Effects, Scene } from '../../src/story/dialogue';
import { Under, still } from '../../src/systems/undertow/sim';
import { everything } from '../../src/systems/undertow/bot';

const STAGES = ['shallows', 'reef', 'kelp', 'twilight', 'midnight', 'ancient'];
/** scenes that belong to another life, or to an answer that wasn't given */
const NOT = /^(facet_|sup_|supper|table_|recognise|night_|quiet_|rival_|did_|ev_w[56]|ev_c[45]|w[56]_|c[45]_|cass_ilse|mercy_sunk|kettle_alone|flower_turns|after_|island_|see_home|wren_lamp_short)/;
/** where a scene's answers pull different ways, the kind one */
const SAY: Record<string, string | number | boolean> = { gallowFate: 'spared', paintStyle: 'true', painterTerms: 'asked', wingsOrFins: 'either', seedTaken: true, ilse_told: 'answer', keeperSaid: 'letter', answeredHome: 'yes', unlockFuture: true, folded: true, keeperLetter: true };
const NEVER = new Set(['cassIlse', 'ilse_silent', 'seedLeft', 'keeperHat', 'flirtWren', 'lovesWren', 'lovesCass', 'mortimerWave', 'islandDone', 'wayHome']);
/** what was done on each of the days that are over */
const DAYS = { festival: 'kelp', coral: 'eggs', fair: 'win', launch: 'ask' } as const;

/** one visit to the Undertow, played to the end by the game's own bot */
function undertow(s: GameState) {
  const u = s.under, w = new Under(u), run = everything(w);
  for (let i = 0; i < 60 * 3600; i++) {
    w.hp = w.max; const p = run.next(); if (p.done) break; w.update(1 / 60, p.value ?? still());
    for (const e of w.ev.splice(0)) { if (e.k === 'stairs' && e.thing?.k === 'stairs') { w.go(e.thing.to, e.thing.room); w.held = false; } else if (e.k === 'home') w.held = false; else if (e.k === 'bell') { u.bell = true; w.held = false; } else if (e.k === 'coat') { u.coat = 'took'; w.held = false; } }
  }
  u.met = u.mapOut = true; u.falls = 0; u.pearls = 999; u.night = STAGES.flatMap((q) => [q, q + ':clean']); u.at = { a: 'cistern', r: 'drain' }; u.tool = 'lamp';
}

export function fullSave(now: number, name = 'Diver'): GameState {
  const s = freshState(now, 140014), F = s.odyssey.flags, Q = s.odyssey.quests, D = s.deep;

  // the Deep, day and night
  Object.assign(D, { cleared: 6, form: 4, ending: true, seenShop: true, hard: false, newShop: [] });
  for (const k in D.up) D.up[k as keyof typeof D.up] = 5; for (const k in D.ab) D.ab[k as keyof typeof D.ab] = true;
  STAGES.forEach((id, i) => { D.relics[id] = [true, true, true]; D.stars[id] = { clear: true, relics: true, flawless: true, seenBoss: true } as never; D.best[id] = 150 + i * 35; });
  (D as unknown as { night: object }).night = Object.fromEntries(STAGES.map((id, i) => [id, { clear: true, clean: true, best: 190 + i * 35 }]));
  D.feats._flawless = D.feats._dark = true; for (const f of ['firstbite', 'glutton', 'hunter', 'apex', 'mason', 'relic6', 'relic18', 'flawless', 'rich', 'evo2', 'dark', 'end']) D.feats[f] = true;
  D.stats = { eaten: 30000, kills: 5000, rocks: 400, pearls: 100000, deaths: 200, bosses: 100, runs: 300 };

  // Skyward
  const Y = s.sky; for (const u of SKY_UPGRADES) Y.up[u.id] = u.max; Y.best = ZONES.map((z) => Math.max(6000, z.goal * 3)); Y.goal = ZONES.map(() => true); Y.far = ZONES.map(() => true);
  Y.td = { stars: Y.td.stars.map(() => 3), heroic: Y.td.heroic.map(() => true), iron: Y.td.iron.map(() => true) }; Object.assign(Y, { runs: 600, defenses: 100, totalDist: 1e6, rivalBeaten: true }); Y.morphSeen = morphStage(Y);

  // the Grotto
  const G = s.grotto; Object.assign(G, { glow: 1e12, life: 1e12, ever: 1e13, clicks: 50000, sold: 1e9, moss: 1000, sleeps: 14, goldens: 200, arrived: true, dreams: [...DREAMS], bestOffline: 12 * 3600, ups: CLICK_UPS.map((u) => u.id) });
  for (const h of HELPERS) G.helpers[h.id] = 60; checkAchievements(G);

  // Iron Tide
  const I = s.iron; for (const k of ['won', 'ace', 'heroic'] as const) I[k] = Array.from({ length: FRONT }, () => true); I.best = I.best.map((_, i) => 14 + i) /* tanks knocked out */; Object.assign(I, { battles: 100, gallow: 'spared', arrived: true, stripes: 20 });
  for (const n of TREE) if (n.kind === 'tank') I.tanks[n.id] = true; else I.up[n.id] = n.max; for (const c of CREW) I.crew[c.id] = 3;

  // the Rush, the Armada, the Small World, the Undertow
  const R = s.rush; for (const g of GAMES) { R.rounds[g.id] = 40; R.wins[g.id] = 25; R.tricks[g.id] = true; R.form[g.id] = [1, 2, 1, 3, 1]; } R.tickets = 500; for (const h of HATS) R.hats[h.id] = true; for (const d of DECOS) R.deco[d.id] = true;
  const A = s.armada; MISSIONS.forEach((m, i) => { A.won[m.id] = A.mark[m.id] = true; A.wins[m.id] = 3; A.best[m.id] = 240 + i * 30; F['arm_' + m.id] = true; }); for (const f of FITTINGS) A.up[f.id] = 3; Object.assign(A, { names: NAMES.map((n) => n.id), landings: 40, mercies: 20, sunk: 80, patrols: 30, wrecks: ['first_bell'] });
  const W = s.small; for (const d of STORY) W.days[d] = true; for (const b of BUILDINGS) W.built[b.id] = true; for (const l of ERRANDS) W.lands[l] = true; W.letters = LETTERS.map((_, i) => String(i)); W.letters.forEach((l, i) => { W.replies[l] = REPLIES[i % REPLIES.length]; }); Object.assign(W, { watered: 60, bells: 40, bestLap: 84, seed: 'taken', starsOut: 12 });
  undertow(s);

  // the story: every scene of this life has been heard, and what each leaves behind is here
  const did = (fx?: Effects) => { if (!fx) return; for (const [k, v] of Object.entries(fx.flags ?? {})) if (!NEVER.has(k)) F[k] = SAY[k] ?? v; for (const k of Object.keys(fx.quests ?? {})) Q[k] = 'done'; for (const l of fx.lore ?? []) if (!s.lore.found.includes(l)) s.lore.found.push(l); };
  for (const set of [SCENES, RUSH, CHAPTER13, CHAPTER13B, DARK_SCENES] as Record<string, Scene>[]) for (const sc of Object.values(set)) {
    if (NOT.test(sc.id)) continue; did(sc.fx); for (const c of sc.choices ?? []) did(c.fx); if (sc.who) { const r = s.rel[sc.who]; r.met = true; if (!r.seen.includes(sc.id)) r.seen.push(sc.id); }
  }
  Q.q_turn = 'active'; // the one thing left on the list
  s.refraction.eras = { ...DAYS }; for (const a of Object.values(DAYS)) for (const set of [CHAPTER13, CHAPTER13B]) did(set['after_' + a]?.fx);
  for (const a of ['armada_arrive', 'armada_first_kill', 'armada_milk', 'cass_aboard', 'lanterns_after', 'armada_paper', 'paper_after', 'gallow_letter', 'hour_after', 'cass_ilse_rail', 'cass_ilse_cards', 'letting_after', 'kettle']) F['arm_' + a] = true;
  for (const k of KEYS) F['key_' + k.id] = true; for (const n of NOTES) F['read_' + n.id] = true; for (const m of MARKET) if (m.once) F['bought_' + m.id] = true;
  for (const e of EVENINGS) if (!NOT.test(e.id)) F['eve_did_' + e.id] = F['eve_past_' + e.id] = true;
  for (const e of ENEMY_ORDER) F[seenKey(e)] = true;
  Object.assign(F, { arrived: true, helmetDown: true, underDone: true, undHold: true, undCoat: 'took', undSailor: true, undHermit: true, undClerk: true, metFennimore: true, fennimoreTalks: 12, ironMercy: 'spared', flyTutorial: true, nestLesson: true, lamp3Told: true, lamp4Told: true, ironVictories: 10, sawHome: true, smallSea: true, smallTold10: true, smallTold11: true, thornDone: true, riddle: 14, jarsOpened: 14, unlockFuture: true });
  Object.assign(s.odyssey, { revealed: true, revealedAt: now, name, lampsLit: 12, chapter: 13, lastRealm: 'nexus' });
  for (const c of Object.keys(s.rel) as CharId[]) { s.rel[c].met = c !== 'echo'; s.rel[c].aff = c === 'echo' ? 0 : 100; }
  s.traits = { warmth: 7, guard: -4, mirth: 5, sorrow: 2, courage: 5, wonder: 7 }; s.portrait.history = ['#ffcf8a', '#e8a0c8', '#9fe0c0', '#ffe27a', '#3d5266', '#2fa39a', '#f1e6d0', '#c8b8ff'];
  for (const l of LORE) if (!s.lore.found.includes(l.id)) s.lore.found.push(l.id); s.lore.read = [...s.lore.found]; s.ledger = [name];
  for (const w of WORLD_IDS) s.time.byWorld[w] = 45000; s.time.byWorld.refraction = 3600; s.time.total = WORLD_IDS.reduce((a, w) => a + s.time.byWorld[w], 0) + 60000;

  // the purse, the wardrobe, the account
  s.wallet.tideMarks = 9999; for (const c of COSMETICS) if (!c.need) buyCosmetic(s, c.id); s.wallet.tideMarks = 500; s.wallet.mats = { paper: 99999, scrap: 99999, salvage: 99999, stardust: 99999 };
  s.account.finished = 300; for (let i = 0; i < 4; i++) { watch(s, new Date(now)); collect(s); }
  for (const k of SKILL_IDS) s.account.skills[k] = Math.max(s.account.skills[k] || 0, 1e6); while (levelOf(s.account.xp).n < 100) s.account.xp += 2000; watch(s, new Date(now)); collect(s);
  s.collections.lamps = 6; // the thirteenth is the crystal's own: it comes with turning it
  s.account.title = s.account.titles[s.account.titles.length - 1] ?? ''; D.pearls = 99999;
  return s;
}

/** everything that still isn't finished, by name: empty when the save is what it says it is */
export function unfinished(s: GameState): string[] {
  const o: string[] = [], want = (ok: boolean, what: string) => { if (!ok) o.push(what); };
  for (const l of LADDERS) want((s.collections[l.id] || 0) === l.rungs.length, `collection ${l.id} ${s.collections[l.id]}/${l.rungs.length}`);
  want(earned(s) === RUNGS, `rungs ${earned(s)}/${RUNGS}`);
  for (const a of ACHIEVEMENTS) want(s.grotto.ach.includes(a.id), 'grotto ' + a.id); for (const l of LORE) want(s.lore.found.includes(l.id), 'lore ' + l.id);
  for (const [k, v] of Object.entries(s.odyssey.quests)) want(v === 'done' || k === 'q_turn', 'errand ' + k); for (const k of SKILL_IDS) want(skillOf(s, k).n === 50, 'skill ' + k);
  want(levelOf(s.account.xp).n >= 100, 'level ' + levelOf(s.account.xp).n);
  return o;
}
