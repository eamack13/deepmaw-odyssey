// World 5: the Grey Armada (docs/worlds/armada.md). A small tired warship, a captain who counts the drowned, guns whose shells
// land seconds later, a paper plane, and a line of ships that sails the same hour every night until somebody lets it stop.
import { on } from '../../refraction/mutators';
import type { Game } from '../../engine/game';
import type { Realm, RealmResult } from '../../engine/realm';
import type { GameState } from '../../state/gamestate';
import { clear2D, showGL, sizeGL } from '../../engine/gl';
import { ODYSSEY_MOODS } from '../../engine/music';
import { remembered } from '../../engine/pace';
import { DialogueRunner, type Scene } from '../../story/dialogue';
import { drawDialogue } from '../../story/dialogueView';
import { CHAPTER9, cassDeck, harrowIdle } from '../../story/chapter9';
import { CHAPTER10, railScene } from '../../story/chapter10';
import { Battle, idle, type MissionDef } from '../../systems/armada/sim';
import { MISSIONS, MISSION_BY_ID, patrol } from '../../systems/armada/missions';
import { Bot } from '../../systems/armada/bot';
import { armadaLight } from '../../systems/armada/state';
import { lent, recordSea, type Haul } from '../../systems/armada/record';
import { LAMPS } from '../../systems/light';
import { Panels, missionOpen, type PanelId } from './chart';
import { Helm, markWater } from './helm';
import { Hud } from './hud';
import { OnDeck } from './ondeck';
import { SeaSound } from './sound';
import { SeaView } from './view';

type Mode = 'board' | 'deck' | 'orders' | 'battle' | 'farewell' | 'results';
const PAPER = '#e6dcc0', INK = '#2a2c30', RED = '#7a1f2a', PALE = '#f4f2ea', STEP = 1 / 60;
const LAMP_MAN = ['The lantern man shows you a green lamp. It means “hello”, or possibly “land”.', 'The lantern man shows you two lamps, one over the other. He’s very pleased with it. You’ve no idea.', 'The lantern man lifts a lamp to your helmet and looks in, and the fish looks out. He nods. Good approach.', 'The lantern man is trimming four wicks at once. He’s humming the goat song, and he stops when he sees you’ve noticed.'];

export function armadaRealm(game: Game): Realm {
  const D = game.deep; let s: GameState = game.state, mode: Mode = 'board', t = 0, last = 0;
  let deck: OnDeck | null = null, battle: Battle | null = null, view: SeaView | null = null, helm: Helm | null = null, hud: Hud | null = null, bot: Bot | null = null; const pilot = new Bot(), panels = new Panels(D), ear = new SeaSound(D);
  let panel: PanelId | null = null, dlg: DialogueRunner | null = null, reported = 0, queue: string[] = [], load: { t: number; frames: number; built: boolean; ready: boolean; def: MissionDef | null } = { t: 0, frames: 0, built: false, ready: false, def: null };
  let acc = 0, paused = false, haul: Haul | null = null, overT = 0, resT = 0, card = 0, sel = 0, tickT = 0, quit = false, shaken = 0; let bye: { t: number; n: number; of: number; counting: boolean; held: number; told: boolean; out: number } | null = null; const taught = new Set<string>(); const pace = remembered(); let lastAt = 0; pace.on = !navigator.webdriver;
  /** the picture gets a little smaller by itself when the machine can't keep sixty */
  const fit = () => { const n = performance.now(); pace.tick(lastAt ? n - lastAt : 0); lastAt = n; return sizeGL(s.settings.quality, pace.scale); };
  const say = (x: string, c = '#d8e4ee') => D.ui.showToast(x, c), won = (id: string) => !!s.armada.won[id], f = () => s.odyssey.flags;

  function startScene(id: string, extra?: Scene) { dlg = new DialogueRunner(s, { ...CHAPTER9, ...CHAPTER10, ...(extra ? { [id]: extra } : {}) }, id); reported = 0; if (deck && dlg.scene.who && mode === 'deck') deck.face(dlg.scene.who); }
  function flush() { if (!dlg) return; const m = dlg.report.messages; for (; reported < m.length; reported++) say(m[reported].text, m[reported].col); }
  function closeScene() {
    const id = dlg!.scene.id; flush(); dlg = null; D.Input.pressed = {}; D.Input.clicks.length = 0; if (id === 'letting_go' && bye) { bye.told = true; finish(); } if (id === 'paper_after' && s.odyssey.quests.q_lamp9 !== 'done' && armadaLight(s.armada) >= LAMPS[8].need) say('Lamp IX can be kindled. Take the boat home, and find Wren.', '#fff1c8'); if (id === 'letting_after' && armadaLight(s.armada) >= LAMPS[9].need) say('Lamp X can be kindled. Take the boat home, and find Wren.', '#fff1c8');
    game.markDirty(); game.save();
  }
  /** what the story wants said on deck, in order; each only once */
  function calls() {
    const add = (id: string, when: boolean) => { if (when && !f()['arm_' + id]) queue.push(id); };
    add('armada_arrive', !f().armadaArrived); add('armada_first_kill', won('first_watch')); add('armada_milk', won('milk_run')); add('cass_aboard', won('milk_run')); add('lanterns_after', won('lanterns')); add('armada_paper', won('lanterns')); add('paper_after', won('paper_over_steel')); add('gallow_letter', won('quiet_below')); add('hour_after', won('harrows_hour')); add(railScene(s), won('the_line') && !f().cassIlse); add('letting_after', won('mourning_flagship')); /* the time after that */ if (!f().kettleDone && f().arm_letting_after && !queue.includes('letting_after')) add(s.iron.gallow === 'sunk' ? 'kettle_alone' : 'kettle', !f().gallowHome);
  }

  // ---------------------------------------------------------------- coming and going
  function drop() { deck?.dispose(); deck = null; view?.dispose(); view = null; battle = null; helm = null; hud = null; }
  /** a card first, the picture behind it: nothing opens on a black or stuttering frame */
  function toDeck() { drop(); mode = 'board'; load = { t: 0, frames: 0, built: false, ready: false, def: null }; panel = null; showGL(false); }
  function castOff(i: number) { sel = i; drop(); mode = 'orders'; const def = i < MISSIONS.length ? MISSIONS[i] : patrol(1 + s.armada.patrols * 7 + new Date().getUTCDate()); load = { t: 0, frames: 0, built: false, ready: false, def }; panel = null; showGL(false); ear.bells(2, 0.7); }
  function build() {
    const def = load.def, red = s.settings.reducedMotion, go = () => { load.ready = true; };
    if (!def) { deck = new OnDeck(D, s, { reduced: red, onStep: () => D.audio.noise(0.05, 0.02, 240, 1, 'lowpass') }); if (f().armadaArrived) { deck.body.place(0.6, -13.5, deck.body.y); deck.body.heading = 0; deck.cam.yaw = Math.PI; } sizeGL(s.settings.quality); Promise.all([deck.ready(), deck.v.warm()]).then(go, go); return; }
    battle = new Battle(def, s.armada.level, s.armada.up, navigator.webdriver ? 1 : 1 + Math.floor(Math.random() * 9999), lent(s)); if (on(s, 'z-gentle')) battle.floor = Math.max(battle.floor, 0.05); view = new SeaView(battle, s.settings.quality, { reduced: red }); view.shot = 'orbit'; view.parked = !!def.plane || !!f().armadaPaper; helm = new Helm(D, battle, view); helm.calm = red; helm.flyMouse = s.iron.opts.mouse; hud = new Hud(D, battle, view, helm); view.onSound = (w, x, z, k) => { const e = battle?.deck.plane?.pos ?? battle!.me; ear.play(w, Math.hypot(x - e.x, z - e.z), k); }; bot = null; acc = 0; overT = 0; paused = false; quit = false; haul = null; bye = null; sizeGL(s.settings.quality); view.warm().then(go, go);
  }
  function loading(dt: number) {
    load.t += dt; if (load.frames >= 2 && !load.built) { load.built = true; build(); return; } if (!load.built || !(load.ready || load.t > 9) || load.t < 0.7) return; D.Input.pressed = {}; D.Input.clicks.length = 0; card = 1; showGL(true);
    if (load.def) { mode = 'battle'; D.audio.musicSet(ODYSSEY_MOODS.armada); } else { mode = 'deck'; D.audio.musicSet(ODYSSEY_MOODS.armada); if (!won('first_watch')) panels.sel = 0; else panels.reset(s); queue = []; calls(); }
  }
  function drawCard() {
    const { ctx, V } = D, m = load.def; load.frames++; clear2D(ctx); D.setView(); ctx.fillStyle = D.ui.grad(0, 0, 0, V.h, [[0, '#3a444c'], [0.55, '#5a646e'], [0.56, '#2c353d'], [1, '#151a20']]); ctx.fillRect(0, 0, V.w, V.h); ctx.textBaseline = 'middle'; const y = V.h * 0.42;
    D.ui.txt(m ? m.name : 'The Second Bell', V.w / 2, y, 46, PALE, 'center', D.util.FONT_T, 700); D.ui.txt(m ? m.kind : 'Grey Armada', V.w / 2, y + 40, 16, '#c8ccd0', 'center', D.util.FONT_U, 600); if (m) D.ui.wrap(m.blurb, V.w / 2, y + 84, Math.min(560, V.w - 60), 17, '#e6ebee', 1.5, 'center', 500);
    const a = (load.t * 0.9) % 1; ctx.strokeStyle = `rgba(244,242,234,${0.5 * (1 - a)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(V.w / 2, V.h * 0.72, 20 + a * 90, 5 + a * 20, 0, 0, 7); ctx.stroke();
  }
  function goHome() { game.save(); game.travel('nexus3d', undefined, { kind: 'rise', fromCol: '#2c333b', toCol: '#2a1a3a', world: 'nexus', label: 'The Nexus', dur: 3, forms: ['diver', 'diver'], rim: '#fff1c8' }); }

  // ---------------------------------------------------------------- on deck
  function use(id: string) {
    D.audio.SFX.click(); if (id === 'ilse') { deck!.face('ilse'); startScene('ilse_idle', harrowIdle(won, (k) => f()[k], s.rel.ilse.aff)); return; } if (id === 'cassius') { deck!.face('cassius'); startScene('cass_deck', cassDeck(won)); return; } if (id === 'lamps') { deck!.face('lamps'); startScene('lamp_man', { id: 'lamp_man', lines: [{ s: 'narr', t: LAMP_MAN[Math.floor(Math.random() * LAMP_MAN.length)] }] }); return; } if (id === 'home') { goHome(); return; } panel = id as PanelId; if (id === 'chart') panels.reset(s);
  }
  function deckFrame(dt: number) {
    const d = deck!; if (!dlg && !panel && queue.length && card < 0.35) { const id = queue.shift()!; f()['arm_' + id] = true; startScene(id); } if (!dlg && !panel && D.hit('pause')) { paused = !paused; D.Input.pressed = {}; } const free = !dlg && !panel && !paused, u = d.update(dt, dlg?.scene.who === 'ilse' && dlg.line?.s === 'ilse' ? 'ilse' : dlg?.line?.s === 'cassius' ? 'cassius' : null, free); if (u) use(u); ear.bedding(dt, true, 0.45, 0.5, 0, dlg ? 0.6 : 1);
  }
  function deckHud(dt: number) {
    const d = deck!, { ctx, V } = D; d.render(dt, fit()); clear2D(ctx); D.setView(); ctx.textBaseline = 'middle';
    if (dlg) { if (drawDialogue(D, s, dlg, t) === 'done') closeScene(); else flush(); return; }
    if (panel) { const r = panel === 'chart' ? panels.chart(s) : panel === 'stores' ? panels.stores(s) : panels.names(s); if (r === 'close') { panel = null; D.Input.pressed = {}; game.save(); } else if (r === 'bought') { D.audio.tone(90, 0.3, 'triangle', 0.1, 0.8); D.audio.noise(0.12, 0.08, 2400, 1.4, 'bandpass'); game.markDirty(); game.save(); } else if (typeof r === 'number') castOff(r); D.Input.clicks.length = 0; return; }
    if (paused) { pausePanel(); return; }
    const shade = (x: string, X: number, y: number, z: number, c: string, w = 600) => { ctx.save(); ctx.shadowColor = 'rgba(8,12,16,0.85)'; ctx.shadowBlur = 6; D.ui.txt(x, X, y, z, c, 'center', D.util.FONT_U, w); ctx.restore(); };
    for (const q of d.spots) { const p = d.screen(q); if (!p) continue; const on = d.near === q, dd = Math.hypot(q.x - d.body.x, q.z - d.body.z); if (on) { ctx.font = `800 19px ${D.util.FONT_T}`; shade(q.label, p.x, p.y - 12, 19, PALE, 800); shade(`E  ${q.verb}`, p.x, p.y + 12, 14, '#c8a45c', 700); } else if (dd < 12) { ctx.fillStyle = `rgba(244,242,234,${0.55 * (1 - dd / 14)})`; ctx.beginPath(); ctx.arc(p.x, p.y + 8, 3.4, 0, 7); ctx.fill(); } }
    if (d.said) { ctx.globalAlpha = Math.min(1, d.said.t * 3, (5 - d.said.t) * 2); shade(`“${d.said.text}”`, V.w / 2, V.h - 74, 17, '#e6ebee'); ctx.globalAlpha = 1; } if (!won('first_watch') && f().armadaArrived) shade('The chart table is by the wall, under the lamp', V.w / 2, 40, 17, PALE, 700); shade('W A S D  walk    ·    arrows  look    ·    E  use    ·    Esc  pause', V.w / 2, V.h - 24, 12.5, 'rgba(230,235,238,0.7)');
  }

  // ---------------------------------------------------------------- at sea
  function teach(id: string, text: string) { if (taught.has(id)) return; taught.add(id); hud!.teach(text); }
  function hear() {
    const b = battle!; for (const e of b.ev) switch (e.k) {
      case 'call': hud!.call(e.text, e.who); ear.voice(); break; case 'scene': startScene(e.id); break; case 'cant': hud!.no(e.why); D.audio.tone(150, 0.08, 'square', 0.03, 0.8); break; case 'tell': hud!.tell(e.ship); break; case 'bell': ear.bells(b.over ? 4 : 2); break; case 'horn': ear.horn(s.armada.up.horn ?? 0); break; case 'launch': teach('fly', 'Arrows bank and climb, W S throttle. B drops a bomb, Space fires the guns'); break; case 'landed': hud!.call(b.deck.perfect ? 'She’s aboard! First try!' : 'She’s aboard!'); ear.bell(); break; case 'folded': hud!.call('The plane’s folded itself. It’s in the post.'); break; case 'around': hud!.call('Go round. The deck will still be here. It’ll be somewhere else, but it’ll be here.'); break; case 'mended': D.audio.tone(520, 0.1, 'triangle', 0.05, 1.3); break; case 'fire': teach('fire', 'E sends three hands to put the fire out'); D.audio.tone(330, 0.5, 'square', 0.03, 0.9, 0, 900); break; case 'leak': teach('fire', 'E sends three hands to stop the leak'); D.audio.tone(290, 0.5, 'square', 0.03, 0.9, 0, 900); break; case 'smoke': hud!.call('Making smoke!'); break; case 'goal': if (e.text) D.audio.tone(660, 0.12, 'sine', 0.04, 1.2); break;
      case 'hit': { const q = b.ship(e.ship); if (q === b.me) { hud!.hurt(e.x, e.z); shaken = 1; } else if (q?.side === 1) hud!.hit(e.close); break; } case 'torps': { const q = b.ship(e.ship); if (q?.side === 1) teach('torps', 'Turn your bow toward the tracks and let them pass on both sides'); break; } case 'strike': ear.bell(0.5); break; case 'won': overT = 0.001; break; case 'lost': overT = 0.001; ear.bells(1, 0.6); break; default: break;
    }
    view!.events(b.ev); b.ev.length = 0;
  }
  function battleFrame(dt: number) {
    const b = battle!, v = view!; if (!dlg && D.hit('pause')) { paused = !paused; D.Input.pressed = {}; D.audio.SFX.click(); } if (paused) { ear.bedding(dt, true, 0, 0.3, 0, 0.3); return; } const talking = !!dlg; let c = talking ? idle() : bot ? bot.step(b, dt) : helm!.read(dt); if (talking) { const q = pilot.step(b, dt); c.rud = q.rud; c.order = q.order; b.fired = false; }
    acc = Math.min(acc + dt, 0.1); let n = 0; while (acc >= STEP) { acc -= STEP; v.before(); if (talking) b.stepT = Math.min(b.stepT, 0.1); b.update(STEP, c); if (n++ === 0) c = { ...c, order: undefined, fire: false, mend: false, smoke: false, horn: false, plane: false, signal: false, fly: c.fly ? { ...c.fly, bomb: false } : undefined }; hear(); if (dlg && !talking) break; }
    if (!b.def.id.startsWith('f') || b.step !== 'hulk') { /* nothing more to teach yet */ } else teach('salvo', 'Rest the pointer on the hulk. When the circle fills, click'); if (b.deck.landing) teach('land', 'Hold behind her. The lantern man’s lamp shows where you are; bring it to the middle');
    const Z = b.zone, tk = Math.floor(Z.fill * 5); if (!b.deck.flying && Z.bears && Z.target && Z.ready >= 1 && tk > tickT) ear.tick(Z.fill); tickT = Z.fill > 0.99 ? 5 : tk; if (hud!.spelledNew) D.audio.tone(988, 0.35, 'sine', 0.06, 1);
    markWater(b, v); const a = b.deck.plane; ear.bedding(dt, true, Math.abs(b.me.v) / b.me.def.v, b.def.swell ?? 1, a ? a.speed / 80 : 0, talking ? 0.55 : 1); shaken = Math.max(0, shaken - dt);
    if (overT > 0 && !talking) { overT += dt; if (overT > (b.over === 'won' ? 4 : 4.6)) { if (b.over === 'won' && b.def.id === 'mourning_flagship' && !f().lettingGo) farewell(); else finish(); } }
  }
  function finish() {
    const b = battle!; if (quit) b.over = 'lost'; haul = recordSea(s, b); resT = 0; mode = 'results'; bye = null; const A = armadaLight(s.armada); if (haul.first && b.def.id === 'paper_over_steel' && A >= LAMPS[8].need) s.odyssey.quests.q_lamp9 = 'active'; game.markDirty(); game.save(true);
  }
  function battleHud(dt: number, over?: () => void) {
    const v = view!; v.update(paused ? 0 : dt, acc / STEP, fit()); v.render(paused ? 0 : dt); clear2D(D.ctx); D.setView(); D.ctx.textBaseline = 'middle'; over?.(); if (dlg) { if (drawDialogue(D, s, dlg, t) === 'done') closeScene(); else flush(); return; } if (paused) { pausePanel(); return; } if (mode === 'battle') { hud!.draw(dt); if (battle!.over) ending(); }
  }
  function ending() { const b = battle!, a = Math.min(1, overT / 1.2), V = D.V; D.ctx.save(); D.ctx.globalAlpha = a; D.ctx.shadowColor = 'rgba(8,12,16,0.9)'; D.ctx.shadowBlur = 16; D.ui.txt(b.over === 'won' ? b.def.name : 'Going down', V.w / 2, V.h * 0.36, 52, PALE, 'center', D.util.FONT_T, 700); D.ui.txt(b.over === 'won' ? 'Brought home' : 'The boats are out. Everyone is in them', V.w / 2, V.h * 0.36 + 44, 18, '#d8e4ee', 'center', D.util.FONT_U, 600); D.ctx.restore(); }

  // ---------------------------------------------------------------- the letting go
  function farewell() {
    const b = battle!, me = b.me; mode = 'farewell'; D.audio.musicSet(ODYSSEY_MOODS.grotto ?? ODYSSEY_MOODS.armada); for (const q of b.ships) if (q.side === 1 && q.alive) { q.alive = false; q.sinkT = 99; q.depth = 9; } b.step = 'gone'; b.torps.length = b.shells.length = 0; const side = me.h - Math.PI / 2; for (let i = 0; i < 6; i++) b.add('ghost', 2, me.x + Math.sin(side) * (150 + (i % 2) * 12) + Math.sin(me.h) * (150 - i * 78), me.z + Math.cos(side) * (150 + (i % 2) * 12) + Math.cos(me.h) * (150 - i * 78), me.h, { order: 0, v: 0, blind: i, name: i === 2 ? 'the First Bell' : '' });
    lamps.clear(); bye = { t: 0, n: 0, of: 41, counting: !!f().countedWithIlse, held: 0, told: false, out: 0 }; view!.yaw = -Math.PI / 2; view!.pitch = 0.1; view!.dist = 60; b.fogNow = 0; for (const p of b.props) if (p.kind !== 'light') p.t = -1;
  }
  function farewellFrame(dt: number) {
    const b = battle!, v = view!, q = bye!, I = D.Input; q.t += dt; const c = idle(); c.order = b.me.order > 0 ? -1 : undefined; acc = Math.min(acc + dt, 0.1); let n = 0; while (acc >= STEP) { acc -= STEP; v.before(); b.over = 'won'; b.update(STEP, n++ ? idle() : c); b.ev.length = 0; } markWater(b, v); ear.bedding(dt, true, 0.05, 0.35, 0, 0.8);
    const G = b.ships.filter((k) => k.type === 'ghost'), first = G[2]; if (q.t > 3 && q.n < q.of && !dlg) {
      if (q.counting) { const press = I.pressed['Space'] || I.pressed['Enter'] || I.clicks.length > 0; I.clicks.length = 0; I.pressed['Space'] = I.pressed['Enter'] = false; q.held = I.keys['Space'] ? q.held + dt : 0; if (press || q.held > 0.6) { q.n += q.held > 0.6 ? 7 : 1; if (q.held > 0.6) q.held = 0; q.n = Math.min(q.of, q.n); ear.bell(0.35); } if (D.hit('pause')) q.n = q.of; } else { const was = Math.floor(q.n); q.n = Math.min(q.of, q.n + dt * 3.4); if (Math.floor(q.n) > was && was % 4 === 0) ear.bell(0.28); } }
    // each ship's lamp goes when its share of the names has been said; then it goes down, the First Bell last
    const order = [0, 5, 1, 4, 3, 2]; order.forEach((g, i) => { const k = G[g]; if (!k) return; const due = ((i + 1) / 6) * q.of; if (q.n >= due - 0.01) { k.seen = false; if (k.depth < 3.2) k.depth += dt * (g === 2 ? 0.12 : 0.26); } }); void first; if (q.n >= q.of && !dlg && !q.told && (q.out += dt) > 2.4) startScene('letting_go');
  }
  const lamps = new Map<number, number>();
  function farewellHud() {
    if (!bye) return; const q = bye, { V, ctx } = D;
    // a lantern on each of them, warm, until its turn
    battle!.ships.filter((k) => k.type === 'ghost').forEach((k) => { const g = lamps.get(k.id) ?? 1, to = k.seen ? 1 : 0, a = g + (to - g) * 0.03; lamps.set(k.id, a); if (a < 0.02) return; for (const [al, y, z] of [[6, 13, 1], [-20, 7.5, 0.6]]) { const p = view!.screen(k.x + Math.sin(k.h) * al, y - k.depth * 5, k.z + Math.cos(k.h) * al); if (!p.on) continue; const x = p.x * V.w, yy = p.y * V.h, r = 26 * z * (1 + 0.06 * Math.sin(t * 5 + k.id)), gr = ctx.createRadialGradient(x, yy, 0, x, yy, r); ctx.save(); ctx.globalCompositeOperation = 'lighter'; gr.addColorStop(0, `rgba(255,236,190,${a})`); gr.addColorStop(0.14, `rgba(255,206,130,${0.7 * a})`); gr.addColorStop(1, 'rgba(255,170,80,0)'); ctx.fillStyle = gr; ctx.fillRect(x - r, yy - r, r * 2, r * 2); ctx.restore(); } });
    if (dlg) return; const sh = (x: string, y: number, z: number, c: string, w = 600, fn = D.util.FONT_U) => { ctx.save(); ctx.shadowColor = 'rgba(8,12,16,0.9)'; ctx.shadowBlur = 10; D.ui.txt(x, V.w / 2, y, z, c, 'center', fn, w); ctx.restore(); };
    if (q.t < 3) { ctx.globalAlpha = Math.min(1, q.t); sh(q.counting ? '“Would you count with me?”' : '“They have seen the lamp.”', V.h * 0.8, 21, '#e6ebee'); ctx.globalAlpha = 1; } else if (q.n > 0 && q.n < q.of) sh(String(Math.floor(q.n)), V.h * 0.27, 58, PALE, 700, D.util.FONT_T); if (q.counting && q.t > 3 && q.n < q.of) sh(q.n < 1 ? 'Space, once for each of them' : q.n < 5 ? 'at your own speed' : '', V.h - 60, 15, '#c8ccd0');
  }

  // ---------------------------------------------------------------- papers
  function sheet(w: number, h: number) { const { V, ctx } = D, x = V.w / 2 - w / 2, y = Math.max(8, V.h / 2 - h / 2); ctx.fillStyle = 'rgba(12,16,20,0.5)'; ctx.fillRect(0, 0, V.w, V.h); ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 26; ctx.fillStyle = PAPER; ctx.fillRect(x, y, w, h); ctx.restore(); ctx.strokeStyle = 'rgba(42,44,48,0.35)'; ctx.lineWidth = 1; ctx.strokeRect(x + 10, y + 10, w - 20, h - 20); return { x, y }; }
  function blue(x: number, y: number, w: number, h: number, label: string, size = 15) { D.ctx.fillStyle = '#3d5266'; D.ui.rr(x, y, w, h, 14); D.ctx.fill(); return D.ui.button(x, y, w, h, label, { size }); }
  const SHIP: [string, string][] = [['W  S', 'speed: astern, stop, half, full'], ['A  D', 'rudder'], ['Pointer or Tab', 'aim; Tab keeps the guns on a ship'], ['Click or Space', 'fire what bears'], ['1  2  3', 'hold to guns, torpedoes, charges'], ['Arrows', 'look round'], ['E', 'send hands to a fire or leak'], ['V', 'smoke'], ['Q', 'the plane'], ['T', 'signal your ships'], ['H', 'the horn']], AIR: [string, string][] = [['Arrows', 'bank, climb and dive'], ['W  S', 'throttle'], ['A  D', 'rudder'], ['Space', 'guns'], ['B', 'bomb'], ['Q', 'let it fly itself home']];
  function pausePanel() {
    const sea = mode === 'battle', list = sea ? (battle!.deck.flying ? AIR : SHIP) : ([['W A S D', 'walk'], ['Arrows or drag', 'look'], ['E', 'use what’s near']] as [string, string][]), w = Math.min(600, D.V.w - 40), h = 190 + list.length * 25, { x, y } = sheet(w, h); D.ui.txt('Hove to', D.V.w / 2, y + 46, 30, INK, 'center', D.util.FONT_T, 800); list.forEach(([k, q], i) => { const yy = y + 88 + i * 25; D.ui.txt(k, x + w * 0.4 - 16, yy, 14, RED, 'right', D.util.FONT_U, 800); D.ui.txt(q, x + w * 0.4, yy, 14, INK, 'left', D.util.FONT_U, 600); });
    const by = y + h - 82, n = sea ? 3 : 2, bw = (w - 60 - (n - 1) * 12) / n; if (sea && blue(x + 30, by, bw, 50, 'Turn back')) { paused = false; quit = true; finish(); return; } if (sea && blue(x + 42 + bw, by, bw, 50, `Fly by ${helm!.flyMouse ? 'pointer' : 'keys'}`)) { helm!.flyMouse = s.iron.opts.mouse = !helm!.flyMouse; game.markDirty(); } if (!sea && blue(x + 30, by, bw, 50, 'Go ashore')) { paused = false; goHome(); return; } if (D.ui.button(x + w - 30 - bw, by, bw, 50, 'Carry on', { primary: true, size: 16 }) || D.hit('confirm')) { paused = false; D.Input.pressed = {}; } D.Input.clicks.length = 0;
  }
  function results() {
    const r = haul!, b = battle!, { V, ctx } = D, w = Math.min(560, V.w - 40), rows: [string, string][] = [['Time', `${Math.floor(r.time / 60)}:${String(r.time % 60).padStart(2, '0')}`], ['Shells that found something', r.shots ? `${r.hits} of ${r.shots}` : 'none fired'], ['Ships sunk', String(r.sunk)], ['Hull left', `${Math.round(r.hull * 100)}%`], ['Salvage', `+${r.salvage}`]]; if (r.landings) rows.splice(2, 0, ['Landings', String(r.landings)]); const h = 214 + rows.length * 28 + (r.name ? 64 : 0) + (b.def.mark ? 30 : 0), { x, y } = sheet(w, h); ctx.globalAlpha = Math.min(1, resT * 3);
    D.ui.txt(r.won ? b.def.name : quit ? 'Turned back' : 'Entered as weather', V.w / 2, y + 48, 32, INK, 'center', D.util.FONT_T, 800); D.ui.txt(r.won ? (r.first ? 'Two Light for the Lighthouse' : b.def.kind) : quit ? 'The Captain has written “practice”' : 'All hands picked up. She was towed home, and she’ll float again by supper', V.w / 2, y + 80, 14.5, 'rgba(42,44,48,0.78)', 'center', D.util.FONT_U, 600); let yy = y + 116; rows.forEach(([k, q], i) => { ctx.globalAlpha = Math.max(0, Math.min(1, (resT - 0.15 - i * 0.12) * 5)); D.ui.txt(k, x + 44, yy, 15, INK, 'left', D.util.FONT_U, 600); D.ui.txt(q, x + w - 44, yy, 15.5, INK, 'right', D.util.FONT_U, 800); yy += 28; });
    if (b.def.mark) { ctx.globalAlpha = Math.max(0, Math.min(1, (resT - 0.8) * 4)); D.ui.txt(`${r.mark ? '★' : '☆'}  ${b.def.mark}`, x + 44, yy, 15, r.mark ? '#8a5e14' : 'rgba(42,44,48,0.6)', 'left', D.util.FONT_U, 700); yy += 30; } if (r.name) { ctx.globalAlpha = Math.max(0, Math.min(1, (resT - 1) * 3)); ctx.fillStyle = '#b8954e'; D.ui.rr(x + 44, yy - 6, w - 88, 46, 4); ctx.fill(); D.ui.txt(r.name.toUpperCase(), V.w / 2, yy + 17, 18, '#2e200c', 'center', D.util.FONT_T, 800); } ctx.globalAlpha = 1;
    const by = y + h - 72, again = !r.won, bw = 210; if (again) { if (blue(V.w / 2 - bw - 6, by, bw, 50, 'Back on deck', 16) || D.hit('pause')) { toDeck(); return; } if (D.ui.button(V.w / 2 + 6, by, bw, 50, 'Again', { primary: true, size: 16 }) || (resT > 0.6 && D.hit('confirm'))) castOff(sel); } else if (D.ui.button(V.w / 2 - bw / 2, by, bw, 50, 'Back on deck', { primary: true, size: 16 }) || (resT > 0.6 && (D.hit('confirm') || D.hit('pause')))) toDeck();
  }

  const realm: Realm & { debug: unknown } = {
    id: 'armada', dim: '3d', world: 'armada',
    enter(state) { s = state; t = 0; last = 0; dlg = null; queue = []; paused = false; haul = null; taught.clear(); document.title = 'Deepmaw: Odyssey — The Grey Armada'; s.odyssey.chapter = Math.max(s.odyssey.chapter, 9); if (f().brineName && !s.armada.names.includes('brine')) s.armada.names.push('brine'); D.audio.musicSet(ODYSSEY_MOODS.armada); toDeck(); },
    update(dt) { t += dt; card = Math.max(0, card - dt * 1.4); if (dlg) { dlg.tick(dt); flush(); } if (mode === 'board' || mode === 'orders') loading(dt); else if (mode === 'deck' && deck) deckFrame(dt); else if (mode === 'battle' && battle) battleFrame(dt); else if (mode === 'farewell' && battle) farewellFrame(dt); else if (mode === 'results') { resT += dt; ear.bedding(dt, true, 0.1, 0.4, 0, 0.4); } },
    render() {
      const dt = Math.min(0.1, Math.max(1 / 240, t - last)); last = t; if (mode === 'board' || mode === 'orders') { drawCard(); return; } if (mode === 'deck' && deck) deckHud(dt); else if (view) { battleHud(dt, mode === 'farewell' ? farewellHud : undefined); if (mode === 'results') results(); }
      if (card > 0) { const { ctx, V } = D; ctx.fillStyle = `rgba(52,62,70,${card * card})`; ctx.fillRect(0, 0, V.w, V.h); }
    },
    exit(): RealmResult { ear.stop(); drop(); dlg = null; showGL(false); return { data: { light: armadaLight(s.armada) } }; },
    get holdToasts() { return mode === 'battle' || mode === 'orders' || mode === 'board' || mode === 'farewell'; }, get panelOpen() { return !!panel || mode === 'results'; }, debug: null,
  };
  realm.debug = {
    get mode() { return mode; }, get deck() { return deck; }, get battle() { return battle; }, get view() { return view; }, get helm() { return helm; }, get dlg() { return dlg; }, get panel() { return panel; }, get queue() { return queue; }, get haul() { return haul; }, get paused() { return paused; }, get bye() { return bye; }, use, castOff, panels, missionOpen, MISSION_BY_ID, hud: () => hud,
    set bot(on: boolean) { bot = on ? new Bot() : null; },
    /** run the battle with a plain captain, without drawing (for tests) */
    fastForward(sec: number) { const b = battle!, B = (bot ??= new Bot()); for (let k = 0; k < sec * 30 && !b.over && !dlg; k++) { view!.before(); b.update(1 / 30, B.step(b, 1 / 30)); for (const e of b.ev) if (e.k === 'scene') startScene(e.id); if (b.over) overT = 0.001; b.ev.length = 0; } bot = null; },
  };
  return realm;
}
