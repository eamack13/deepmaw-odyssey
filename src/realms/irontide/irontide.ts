// World 3: Iron Tide (spec 2.8). Through the Iron Gate the world hardens into 3D mud and rust. A campaign of ten
// battles (campaign.ts: the front, the garage, the crew), and the battles themselves: the Maus, lanes and capture points,
// armour angles, the paper plane crossing into 3D. HUD, dialogue and panels are drawn on the 2D layer on top.
import { recast } from '../../story/cast';
import { on } from '../../refraction/mutators';
import type { Game } from '../../engine/game';
import type { Realm, RealmResult } from '../../engine/realm';
import type { GameState } from '../../state/gamestate';
import { CHAPTER7 } from '../../story/chapter7';
import { drawDialogue } from '../../story/dialogueView';
import { CHAPTER5 } from '../../story/chapter5';
import { DialogueRunner } from '../../story/dialogue';
import { ODYSSEY_MOODS } from '../../engine/music';
import { LAMPS } from '../../systems/light';
import { shakeOf } from '../../engine/settings';
import { showGL, clear2D } from '../../engine/gl';
import { MERCY, battleOpen, ironLight, recordBattle, tidyIron, type Pay } from '../../systems/irontide';
import { Battle3D } from './war/battle';
import { MISSIONS } from './war/missions';
import { RANGE, RANGE_I } from './war/range';
import { Campaign } from './campaign';
import { BattleView3D } from './war/view';

type Mode = 'orders' | 'camp' | 'battle' | 'results';
const INK = '#2a2018', PAPER = '#dccfae', SCENES = { ...CHAPTER5, ...CHAPTER7 };

export function irontideRealm(game: Game): Realm {
  const D = game.deep;
  let s: GameState = game.state;
  let mode: Mode = 'camp', t = 0;
  let battle: Battle3D | null = null, view: BattleView3D | null = null, bi = 0, paused = false, lastDraw = 0;
  let dlg: DialogueRunner | null = null, reported = 0;
  const queue: string[] = [];
  let result: (Pay & { won: boolean; quit: boolean; kills: number }) | null = null, heroic = false, resT = 0, quit = false;
  let bot = false;

  const say = (text: string, col = '#ffd8a0') => D.ui.showToast(text, col);
  function startScene(id: string) { dlg = new DialogueRunner(s, SCENES, id); reported = 0; }
  function flush() { if (!dlg) return; const m = dlg.report.messages; for (; reported < m.length; reported++) say(m[reported].text, m[reported].col); }

  function startBattle(i: number, hero = false, dice = 0) {
    bi = i; heroic = hero; quit = false; camp.close(); view?.dispose(); battle?.dispose();
    battle = new Battle3D(i === RANGE_I ? RANGE : MISSIONS[i], { up: s.iron.up, tank: s.iron.tank, crew: s.iron.crew, heroic: hero, assist: s.iron.opts.assist, fate: String(s.odyssey.flags.gallowFate ?? ''), dice, kept: { canteen: !!s.odyssey.flags.canteenStands, medal: !!s.odyssey.flags.soupMedal } }, s.settings.quality, s.settings.reducedMotion);
    view = new BattleView3D(D, battle, s.iron.opts, s.settings.quality); view.calm = battle.still = s.settings.reducedMotion; view.shakeAmt = shakeOf(game); paused = false; if (on(s, 'z-gentle')) { battle.gentle = true; battle.player.floor = 1; }
    mode = 'battle'; showGL(true);
    D.audio.musicSet(ODYSSEY_MOODS.ironBattle);
  }
  // marching orders: a card is on the screen before the field is built, and stays until the graphics card has every shader it
  // needs, so the battle never opens on a black or stuttering picture
  let march: { i: number; hero: boolean; t: number; frames: number; ready: boolean; built: boolean } | null = null;
  function marchOff(i: number, hero = false) { march = { i, hero, t: 0, frames: 0, ready: false, built: false }; mode = 'orders'; camp.close(); }
  function orders(dt: number) {
    const m = march!; m.t += dt; if (m.frames >= 2 && !m.built) { m.built = true; startBattle(m.i, m.hero, navigator.webdriver ? 0 : 1 + Math.floor(Math.random() * 9999)); mode = 'orders'; showGL(false); const go = () => { m.ready = true; }; view!.warm().then(go, go); return; }
    if (m.built && (m.ready || m.t > 8) && m.t > 0.6) { march = null; mode = 'battle'; showGL(true); D.Input.pressed = {}; }
  }
  function ordersCard() {
    const m = march!, V = D.V, ctx = D.ctx, M = m.i === RANGE_I ? RANGE : MISSIONS[m.i], w = Math.min(620, V.w - 40), h = 250, x = V.w / 2 - w / 2, y = V.h / 2 - h / 2; m.frames++; clear2D(ctx); D.setView(); ctx.fillStyle = '#1a1510'; ctx.fillRect(0, 0, V.w, V.h); ctx.textBaseline = 'middle';
    ctx.fillStyle = PAPER; D.ui.rr(x, y, w, h, 4); ctx.fill(); ctx.strokeStyle = 'rgba(90,60,30,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);
    D.ui.txt(M.name, V.w / 2, y + 62, 36, INK, 'center', D.util.FONT_T, 800); D.ui.txt(M.sub, V.w / 2, y + 100, 15, '#8a3a1a', 'center', D.util.FONT_U, 700);
    D.ui.wrap(M.tip, V.w / 2, y + 140, w - 90, 15, INK, 1.4, 'center', 600); D.ui.txt('The crew is climbing in…', V.w / 2, y + h - 34, 13, 'rgba(42,32,24,0.6)', 'center', D.util.FONT_U, 600);
  }
  function endBattle() {
    const b = battle!; if (bi === RANGE_I) { mode = 'camp'; showGL(false); D.audio.musicSet(ODYSSEY_MOODS.iron); camp.open(); return; } // the range keeps no score
    const r = recordBattle(s, bi, b, heroic);
    result = { ...r, won: b.state === 'won', quit, kills: b.kills }; resT = t;
    if (bi === 0 && b.gallowDown && !s.odyssey.flags.gallowFate) queue.push('gallow_down');
    if (b.state === 'won' && bi === 0) s.odyssey.quests.q_iron = 'done';
    if (bi === MERCY && b.state === 'won' && r.first) { const sunk = b.mercy === 'sunk'; s.iron.gallow = sunk ? 'sunk' : 'spared'; s.odyssey.flags.ironMercy = s.iron.gallow; queue.push(sunk ? 'mercy_sunk' : 'mercy_spared'); }
    if (b.state === 'won') calls();
    if (s.odyssey.lampsLit === 4 && ironLight(s.iron) >= LAMPS[4].need && s.odyssey.quests.q_lamp5 !== 'done') { s.odyssey.quests.q_lamp5 = 'active'; }
    mode = 'results'; showGL(false);
    D.audio.musicSet(ODYSSEY_MOODS.iron);
    game.markDirty(); game.save(true);
  }
  /** what the story asks for on the way back to the map */
  function calls() {
    const f = s.odyssey.flags, ask = (id: string) => { if (!queue.includes(id)) queue.push(id); };
    if (battleOpen(s.iron, MERCY) && !s.iron.won[MERCY] && !s.odyssey.quests.q_mercy) ask('mercy_call');
    if (s.iron.gallow === 'spared' && s.rel.gallow.aff >= 35 && !f.gallowGift) ask('gallow_gift');
  }
  /** a scene is over: save it, and let it change things */
  function closeScene() {
    const gift = dlg!.scene.id === 'gallow_gift'; flush(); dlg = null;
    if (gift) { s.iron.tanks.gallow = true; say('The Sergeant’s Crab is in your Garage', '#ffe2a8'); }
    calls(); game.markDirty(); game.save();
  }
  function goHome() { camp.close(); game.travel('nexus3d', undefined, { kind: 'unbolt', fromCol: '#5a4a36', toCol: '#3a2a4a', world: 'nexus', label: 'The Nexus', dur: 3.2, forms: ['tank', 'diver'], rim: '#fff1c8' }); }

  const camp = new Campaign(game, () => s, marchOff, goHome);

  // ---------------- the battle (war/battle.ts, war/view.ts) ----------------
  function battleFrame(dt: number) {
    const b = battle!, v = view!;
    if (D.hit('pause')) { paused = !paused; D.Input.pressed = {}; D.audio.SFX.click(); }
    if (paused) return;
    const input = bot ? b.botInput() : v.input(dt);
    const t0 = performance.now(); b.advance(Math.min(dt, 1 / 15), input); v.meter.phys = performance.now() - t0;
    if (b.state !== 'play') endBattle();
  }
  function battleHud(dt: number) {
    const v = view!;
    const t0 = performance.now(); v.render(paused ? 0 : dt); v.meter.draw = performance.now() - t0; if (paused) { pausePanel(); return; } v.hud();
  }

  const KEYS: [string, string][] = [['W S, A D', 'drive and turn'], ['Move, drag or arrows', 'aim'], ['Click or Space', 'fire'], ['Shift', 'scope (scroll or Z to zoom)'], ['1, 2', 'armour piercing, high explosive'], ['E', 'your tank’s trick'], ['3 to 6', 'the crew’s tricks'], ['M, F, R', 'mine, flares, repair'], ['Q', 'the paper plane'], ['Tab, N', 'buttons, hide the map'], ['F3, F4', 'game speed, enemy thoughts']];
  const AIR: [string, string][] = [['Arrows', 'bank, climb and dive'], ['W S', 'throttle'], ['A D', 'rudder'], ['Shift', 'roll freely, pull harder'], ['Space', 'guns'], ['B', 'bomb (hold for a string)'], ['R, F', 'missile, flares'], ['C (hold)', 'look at the nearest enemy'], ['L', 'land, to mend and rearm'], ['V', 'follow the pointer'], ['Q', 'back to the tank']];
  /** Esc stops the war: the controls, the two ways to aim, and the way out */
  function pausePanel() {
    const V = D.V, ctx = D.ctx, o = s.iron.opts, w = Math.min(620, V.w - 40), h = 526, x = V.w / 2 - w / 2, y = Math.max(10, V.h / 2 - h / 2);
    clear2D(ctx); D.setView(); ctx.fillStyle = 'rgba(10,7,4,0.62)'; ctx.fillRect(0, 0, V.w, V.h); ctx.textBaseline = 'middle';
    ctx.fillStyle = PAPER; D.ui.rr(x, y, w, h, 4); ctx.fill(); ctx.strokeStyle = 'rgba(90,60,30,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);
    D.ui.txt('At ease', V.w / 2, y + 48, 32, INK, 'center', D.util.FONT_T, 800);
    const list = battle!.plane ? AIR : KEYS; list.forEach(([k, does], i) => { const yy = y + 96 + i * 25; D.ui.txt(k, x + w / 2 - 24, yy, 14, '#8a3a1a', 'right', D.util.FONT_U, 800); D.ui.txt(does, x + w / 2, yy, 14, INK, 'left', D.util.FONT_U, 600); });
    const dark = (bx: number, by: number, bw: number, bh: number) => { ctx.fillStyle = '#4a3a28'; D.ui.rr(bx, by, bw, bh, 14); ctx.fill(); }, bw = (w - 76) / 2, by = y + h - 160;
    const b3 = (w - 84) / 3; dark(x + 30, by, b3, 44); if (D.ui.button(x + 30, by, b3, 44, `Aim help: ${o.assist ? 'on' : 'off'}`, { size: 13 })) { o.assist = !o.assist; game.markDirty(); }
    dark(x + 42 + b3, by, b3, 44); if (D.ui.button(x + 42 + b3, by, b3, 44, `Hit camera: ${o.xray !== false ? 'on' : 'off'}`, { size: 13 })) { o.xray = o.xray === false; game.markDirty(); }
    dark(x + 54 + b3 * 2, by, b3, 44); if (D.ui.button(x + 54 + b3 * 2, by, b3, 44, `Fly by ${o.mouse ? 'pointer' : 'keys'}`, { size: 13 })) { o.mouse = !o.mouse; game.markDirty(); }
    dark(x + 30, by + 62, bw, 52); if (D.ui.button(x + 30, by + 62, bw, 52, 'Withdraw', { size: 16 })) { paused = false; quit = true; battle!.state = 'lost'; endBattle(); return; }
    if (D.ui.button(x + 46 + bw, by + 62, bw, 52, 'Carry on', { primary: true, size: 16 }) || D.hit('confirm')) { paused = false; D.Input.pressed = {}; }
    D.Input.clicks.length = 0;
  }

  function resultsCard() {
    const V = D.V, ctx = D.ctx, r = result!, k = Math.min(1, (t - resT) / 0.35), w = Math.min(600, V.w - 40), h = 356, x = V.w / 2 - w / 2, y = V.h / 2 - h / 2 + (1 - k) * 30;
    camp.draw(t, true); D.setView(); ctx.fillStyle = `rgba(10,7,4,${0.68 * k})`; ctx.fillRect(0, 0, V.w, V.h); ctx.globalAlpha = k;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.7)'; ctx.shadowBlur = 40; ctx.fillStyle = PAPER; D.ui.rr(x, y, w, h, 4); ctx.fill(); ctx.restore(); ctx.strokeStyle = 'rgba(90,60,30,0.4)'; ctx.lineWidth = 1; ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);
    D.ui.txt(r.won ? 'VICTORY' : r.quit ? 'WITHDRAWN' : 'DEFEAT', V.w / 2, y + 58, 40, r.won ? '#4a6030' : '#a2412a', 'center', D.util.FONT_T, 800);
    D.ui.txt(`${MISSIONS[bi].name}${heroic ? ', heroic' : ''}  ·  ${r.kills} knocked out`, V.w / 2, y + 96, 14.5, INK, 'center', D.util.FONT_U, 700);
    const rows: [string, string][] = [['Scrap', `+${r.scrap}`]]; if (r.pearls) rows.push(['Pearls', `+${r.pearls}`]); if (r.stripes) rows.push(['Stripes for the crew', `+${r.stripes}`]); if (r.light) rows.push(['Light for the Lighthouse', `+${r.light}`]);
    rows.forEach(([a, b], i) => { const yy = y + 136 + i * 28; D.ui.txt(a, x + 90, yy, 15, 'rgba(42,32,24,0.8)', 'left', D.util.FONT_U, 600); const tw = ctx.measureText(a).width; ctx.strokeStyle = 'rgba(42,32,24,0.25)'; ctx.lineWidth = 1; ctx.setLineDash([2, 5]); ctx.beginPath(); ctx.moveTo(x + 100 + tw, yy + 5); ctx.lineTo(x + w - 150, yy + 5); ctx.stroke(); ctx.setLineDash([]); D.ui.txt(b, x + w - 90, yy, 17, INK, 'right', D.util.FONT_U, 800); });
    const note = r.ace ? 'Not one tank lost.' : r.heroic ? 'One life was enough.' : !r.won ? 'The scrap is yours either way. The road stays open.' : ''; if (note) D.ui.txt(note, V.w / 2, y + h - 98, 14, '#8a5a1a', 'center', D.util.FONT_U, 700);
    ctx.globalAlpha = 1; const again = !r.won; // after a loss, "again" is one key away
    if (D.ui.button(V.w / 2 - (again ? 214 : 104), y + h - 76, 208, 50, 'Back to the map', { primary: !again, size: 16 }) || (!again && D.hit('confirm')) || D.hit('pause')) { result = null; mode = 'camp'; camp.open(); }
    else if (again && (D.ui.button(V.w / 2 + 6, y + h - 76, 208, 50, 'Again', { primary: true, size: 16 }) || D.hit('confirm'))) { result = null; marchOff(bi, heroic); }
  }

  const realm: Realm & { debug: unknown } = {
    id: 'irontide', dim: '3d', world: 'irontide',
    enter(state) {
      s = state; recast(s); t = 0; mode = 'camp'; march = null; dlg = null; result = null; bot = false;
      document.title = 'Deepmaw: Odyssey — Iron Tide';
      D.audio.musicSet(ODYSSEY_MOODS.iron);
      s.iron.arrived = true; tidyIron(s.iron); queue.length = 0; camp.open(); calls();
      if (!s.odyssey.flags.ironArrived) queue.unshift('iron_arrive');
      s.odyssey.chapter = Math.max(s.odyssey.chapter, 5);
    },
    update(dt) {
      t += dt;
      if (dlg) { dlg.tick(dt); flush(); }
      if (mode === 'orders') orders(dt); else if (mode === 'battle' && battle) battleFrame(dt);
      if (!dlg && mode === 'camp' && queue.length && t > 0.8) startScene(queue.shift()!);
    },
    render() {
      if (mode === 'battle' && battle && view) { const dtR = Math.min(0.25, Math.max(1 / 240, t - lastDraw)); lastDraw = t; battleHud(dtR); return; }
      if (mode === 'orders') { ordersCard(); return; }
      if (mode === 'results' && result) resultsCard(); else camp.draw(t, !!dlg);
      if (dlg) { D.setView(); if (drawDialogue(D, s, dlg, t) === 'done') closeScene(); else flush(); }
    },
    exit(): RealmResult { camp.close(); view?.dispose(); battle?.dispose(); battle = null; view = null; dlg = null; return { data: { light: ironLight(s.iron) } }; },
    get holdToasts() { return mode === 'battle' || mode === 'orders'; },
    debug: null,
  };
  realm.debug = {
    get mode() { return mode; }, get paused() { return paused; }, get battle() { return battle; }, get dlg() { return dlg; }, get result() { return result; }, get view() { return view; },
    startBattle, goHome, camp, set bot(v: boolean) { bot = v; }, get queue() { return queue; },
    /** run the battle with the bot pilot, without drawing (for tests) */
    fastForward(sec: number) { const b = battle; if (!b) return; for (let k = 0; k < sec * 30 && b.state === 'play'; k++) b.step(1 / 30, b.botInput()); if (b.state !== 'play') endBattle(); },
  };
  return realm;
}
