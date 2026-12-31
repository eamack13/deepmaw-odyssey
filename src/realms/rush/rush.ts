// The Rush (docs/worlds/rush.md): a fairground on the roofs. You walk along it, stop at a booth, and hit your friends
// with small tanks. The rules are in src/systems/rush; the stages in ./arenas; this is the evening that joins them up.
import type { Game } from '../../engine/game';
import type { Realm } from '../../engine/realm';
import type { CharId, GameState } from '../../state/gamestate';
import { clear2D, getGL, showGL } from '../../engine/gl';
import { ODYSSEY_MOODS } from '../../engine/music';
import { mulberry32 } from '../../engine/rng';
import { DialogueRunner } from '../../story/dialogue';
import { drawDialogue } from '../../story/dialogueView';
import { QUIPS, RUSH, rushArrival, rushNews, rushScene } from '../../story/rush';
import { drawBag } from '../../systems/rush/bag';
import { BOTS, colOf, pennantOf, skillOfBot } from '../../systems/rush/bots';
import type { DuelState } from '../../systems/rush/duel';
import { lampOf } from '../../systems/rush/duel';
import { DT, type Ev, IDLE, type MiniGame, nameOf, type PadInput, type PlayerDef, type Round, type Skill } from '../../systems/rush/game';
import { GAME, GAMES } from '../../systems/rush/games';
import type { PufferState } from '../../systems/rush/puffer';
import { swell } from '../../systems/rush/puffer';
import { buyDeco, buyHat, DECOS, HATS, type Payout, recordRound, wearHat } from '../../systems/rush/score';
import { LINEN, N, packArt, phaseOf, raster, type SittingState, ST, YOU } from '../../systems/rush/sitting';
import { type MausState, TM } from '../../systems/rush/tinmaus';
import type { Arena } from './arenas/arena';
import { light } from './arenas/arena';
import { duelArena } from './arenas/duel';
import { mausArena } from './arenas/maus';
import { Podium } from './arenas/podium';
import { pufferArena } from './arenas/puffer';
import { drawArt, sittingArena } from './arenas/sitting';
import { drop, Fair } from './fair';
import { modelsFor, NEST_MATS, setHat, shapePath } from './figures';
import { FOLK, SPOTS, Street } from './street';

type Mode = 'load' | 'street' | 'card' | 'play' | 'podium' | 'shop';
type AnyArena = Arena<Round>;
const RIVALS = ['cassius', 'gallow', 'pip', 'bramble'], TIP: Record<string, string> = { tinmaus: 'Push the others off the table.', duel: 'Wait for the green lamp. Then strike first.', puffer: 'Don’t be holding him when he goes.', sitting: 'Look for six seconds. Paint it from memory.' };
const INK = '#1c1626', CREAM = '#fff0cc', GOLD = '#ffd27a', PAPER = 'rgba(28,20,34,0.93)';

export function rushRealm(game: Game): Realm {
  const D = game.deep; let s: GameState = game.state, mode: Mode = 'load', t = 0, dt0 = 0, fair: Fair | null = null, street: Street | null = null, arena: AnyArena | null = null, pod: Podium | null = null, token = 0;
  let dlg: DialogueRunner | null = null, reported = 0, target: { x: number; z: number; id: string | null } | null = null, near: string | null = null, shopTab: 'hats' | 'street' = 'hats', paused = false;
  let G: MiniGame | null = null, sim: Round | null = null, acc = 0, me = 0, skills: Skill[] = [], R = mulberry32(1), seed = 1, mixing = false, lastGame = '', lastLayout: Record<string, string> = {}, places: number[] = [], pay: Payout | null = null, podT = 0, winner = 0, endT = 0, shout: { text: string; t: number; col: string } | null = null, pressed = { act: false, alt: false }, aff: string[] = [], hung = false, warned = false, brushKeys = false, lastM = [0, 0];
  const say = (x: string, c = CREAM) => D.ui.showToast(x, c), A = D.audio, tone = (n: number, d: number, w: OscillatorType = 'triangle', v = 0.05, sl = 0, de = 0) => A.tone(A.midi(n), d, w, v, sl, de, 0, A.sfxBus), thud = (f: number, v = 0.12, d = 0.16) => A.noise(d, v, f, 1, 'lowpass');
  const still = () => !!s.settings.reducedMotion;

  // ---------------------------------------------------------------- places to be
  function dropArena() { if (arena) { drop(arena.group, new Set(Object.values(NEST_MATS))); arena = null; } if (pod) { drop(pod.group, new Set(Object.values(NEST_MATS))); pod = null; } }
  function buildStreet() { if (!fair) return; const at = street ? [street.x, street.z, street.yaw] : null; if (street) drop(street.group, new Set(Object.values(NEST_MATS))); setHat(s.rush.hat); street = new Street(fair, s.rush.deco); if (at) [street.x, street.z, street.yaw] = at; street.stock(s.rush.hats, s.rush.hat); fair.scene.add(street.group); }
  function toStreet() { mode = 'street'; paused = false; dropArena(); if (fair) fair.out.visible = true; sim = null; G = null; if (street) street.group.visible = true; lightStreet(); fair?.jump(); A.musicSet(ODYSSEY_MOODS.rushStreet); target = null; }
  function lightStreet() { if (!fair || !street) return; const x = Math.max(-11, Math.min(9.5, street.x)); light(fair, x + 3, 12, 9, x, 0.6, -2.6, 560, 0.72); fair.warm.position.set(street.x, 3.4, -1.2); fair.warm.intensity = 22; fair.warm.distance = 15; }
  function startScene(id: string) { dlg = new DialogueRunner(s, RUSH, id); reported = 0; target = null; }
  function flush() { if (!dlg) return; const m = dlg.report.messages; for (; reported < m.length; reported++) say(m[reported].text, m[reported].col); }
  function closeDlg() { flush(); dlg = null; game.markDirty(); game.save(); }
  function leave() { game.travel('nexus3d', undefined, { kind: 'fold', fromCol: '#141a2e', toCol: '#2a1a3a', world: 'nexus', label: 'The Nexus', dur: 2.2, forms: ['diver', 'diver'] }); }

  // ---------------------------------------------------------------- a round
  function open(id: string, layout?: string) {
    if (!fair) return; const M = GAME[id]; G = M; lastGame = id; seed = (Math.random() * 1e9) | 0; R = mulberry32(seed ^ 0x77); const L = M.layouts.filter((q) => q !== lastLayout[id]); let lay = layout ?? (s.rush.rounds[id] ? L[Math.floor(R() * L.length)] : M.layouts[0]);
    if (id === 'sitting' && !layout && (s.rush.rounds.sitting ?? 0) >= 10 && R() < 0.3) lay = 'you'; lastLayout[id] = lay;
    const who = RIVALS.slice().sort(() => R() - 0.5), ids = id === 'sitting' && (s.rush.rounds.sitting ?? 0) >= 2 ? [...who.slice(0, 2), 'painter'] : who.slice(0, 3); me = Math.floor(R() * 4); const pl: PlayerDef[] = ids.map((q) => ({ id: q })); pl.splice(me, 0, { id: 'you', you: true });
    skills = pl.map((p) => skillOfBot(s, id, p.id)); sim = M.create(seed, lay, pl); acc = 0; places = []; pay = null; endT = 0; shout = null; warned = false; aff = []; hung = false; pressed = { act: false, alt: false }; brushKeys = false;
    setHat(s.rush.hat); dropArena(); fair.out.visible = true; if (street) street.group.visible = false; const B: Record<string, (f: Fair, q: never) => unknown> = { tinmaus: mausArena, duel: duelArena, puffer: pufferArena, sitting: sittingArena }; arena = B[id](fair, sim as never) as AnyArena; fair.scene.add(arena.group); fair.jump(); mode = s.rush.rounds[id] ? 'play' : 'card'; paused = false; A.musicSet(ODYSSEY_MOODS.rush); if (mode === 'play') tone(74, 0.12, 'square', 0.03);
  }
  function mix() { const d = drawBag(s.rush.bag, GAMES.map((g) => g.id), lastGame, Math.random); s.rush.bag = d.bag; mixing = true; street?.whirl(); open(d.game); }
  function pad(): PadInput {
    const I = D.Input, k = I.keys, arrow = (a: string, b: string) => (k[a] || k[b] ? 1 : 0), x = arrow('KeyD', 'ArrowRight') - arrow('KeyA', 'ArrowLeft'), y = arrow('KeyS', 'ArrowDown') - arrow('KeyW', 'ArrowUp'), p: PadInput = { x, y, act: pressed.act || !!k.Space || I.mdown, alt: pressed.alt || !!k.KeyE };
    if (G?.id === 'sitting') { const q = canvasBox(), mx = I.mx, my = I.my; if (Math.hypot(mx - lastM[0], my - lastM[1]) > 2 || I.mdown) brushKeys = false; if (x || y || k.Space) brushKeys = true; lastM = [mx, my]; const over = mx > q.x - 24 && mx < q.x + q.w + 24 && my > q.y - 24 && my < q.y + q.w + 24; if (!brushKeys) { p.px = (mx - q.x) / q.w; p.py = (my - q.y) / q.w; p.act = I.mdown && over; } else p.act = !!k.Space; for (let i = 1; i < 6; i++) if (k['Digit' + i]) p.pick = i % 5 || 5; if (pickNow) { p.pick = pickNow; pickNow = 0; } }
    return p;
  }
  let pickNow = 0;
  function stepSim(dt: number) {
    if (!sim || !G || !arena) return; acc = Math.min(acc + dt, 0.25);
    while (acc >= DT && !sim.over) { acc -= DT; arena.pre(sim); const inp = sim.players.map((p, i) => (p.you ? (auto ? G!.bot(sim!, i, auto, R) : pad()) : G!.bot(sim!, i, skills[i], R))); if (!warned && sim.t < 0) inp.forEach((q, i) => { if (sim!.players[i].you) inp[i] = { ...q, act: false }; }); G.step(sim, DT, inp); pressed.act = pressed.alt = false; for (const e of sim.ev) { arena.ev(sim, e); hear(e); } sim.ev.length = 0; }
    if (sim.over && !endT) { endT = 0.001; finish(); }
  }
  let auto: Skill | null = null, countSeen = 9;
  /** what it sounds like, and what you're told */
  function hear(e: Ev) {
    const mine = e.i === me, g = G!.id;
    if (g === 'tinmaus') { const q = sim as MausState; if (e.k === 'dash') { A.noise(0.18, mine ? 0.07 : 0.035, 900, 1, 'bandpass', 0, 1.6); if (mine) tone(50, 0.12, 'sawtooth', 0.025, 40); } else if (e.k === 'hit' || e.k === 'clang') { const v = Math.min(1, (e.v ?? 4) / 16); thud(500 + v * 900, 0.08 + v * 0.12, 0.09); tone(76 + (e.i % 3) * 3, 0.16, 'square', 0.012 + v * 0.03, -60); } else if (e.k === 'fall') { tone(72, 0.75, 'sine', 0.06, -520); thud(180, 0.16, 0.24); if (e.j === me) { call(q.fold > 0 ? `${nameOf(sim!, e.i)} is off! Double!` : `${nameOf(sim!, e.i)} is off!`, GOLD); tone(79, 0.12, 'triangle', 0.06, 0, 0.05); tone(84, 0.22, 'triangle', 0.06, 0, 0.14); } else if (mine) call(e.j !== undefined && e.j >= 0 ? `${cap(nameOf(sim!, e.j))} got you.` : 'Mind the edge.', '#ff9a86'); } else if (e.k === 'creak') { call('The flaps are going!', '#ffb08a'); for (let i = 0; i < 5; i++) A.tone(120 - i * 9, 0.28, 'sawtooth', 0.03, -30, i * 0.5, 500, A.sfxBus); } else if (e.k === 'fold') { thud(240, 0.26, 0.4); call('Double points!', GOLD); } else if (e.k === 'back' && mine) tone(67, 0.12, 'triangle', 0.05, 80); }
    else if (g === 'duel') { const near2 = (sim as DuelState).bouts[e.y ?? 0]?.f.some((f) => f.seat === me), v = near2 ? 1 : 0.3; if (e.k === 'amber' && near2) tone(62, 0.09, 'sine', 0.06); else if (e.k === 'green' && near2) { tone(86, 0.2, 'square', 0.05); tone(91, 0.3, 'triangle', 0.05); } else if (e.k === 'hit') { thud(1300, 0.13 * v, 0.07); if (near2) call(mine ? 'A hit!' : 'Too slow.', mine ? GOLD : '#ff9a86'); } else if (e.k === 'early') { tone(48, 0.2, 'sawtooth', 0.04 * v, -20); if (e.j === me) call('Too soon!', '#ff9a86'); else if (mine) call(`${cap(nameOf(sim!, e.j ?? 0))} jumped too soon.`, GOLD); } else if (e.k === 'block' || e.k === 'clash') { tone(90, 0.1, 'triangle', 0.06 * v); thud(2400, 0.05 * v, 0.05); if (near2 && e.k === 'block') call(mine ? 'Blocked! Now!' : 'You hit the umbrella.', mine ? GOLD : '#ff9a86'); } else if (e.k === 'fall') { thud(420, 0.2 * v, 0.5); A.noise(0.6, 0.12 * v, 1200, 1, 'lowpass', 1.5); if (e.j === me) call(`${cap(nameOf(sim!, e.i))} is in the canal!`, GOLD); else if (mine) call('Into the canal.', '#9fd0ff'); } else if (e.k === 'step' && mine) thud(300, 0.035, 0.05); else if (e.k === 'next') call(e.i === 2 ? 'Last duel. Counts double.' : 'Change partners!', CREAM); }
    else if (g === 'puffer') { if (e.k === 'throw' || e.k === 'quick') { A.noise(0.14, 0.05, 1600, 1, 'bandpass', 0, 0.5); if (e.k === 'quick') { tone(88, 0.12, 'triangle', 0.06); if (mine) call('Quick return! +2 s', GOLD); } } else if (e.k === 'catch') { tone(64 + e.i, 0.08, 'sine', 0.05, 60); if (mine) call('You’ve got him!', '#ffd0a0'); } else if (e.k === 'pop') { thud(700, 0.3, 0.3); tone(88, 0.5, 'sawtooth', 0.04, -900); call(mine ? 'All over you.' : `${cap(nameOf(sim!, e.i))}!`, mine ? '#ff9a86' : GOLD); } else if (e.k === 'nobody' && mine) { tone(46, 0.1, 'square', 0.03); call('Face somebody first.', '#ffb08a'); } }
    else { if (e.k === 'paint') { call('Paint!', GOLD); tone(79, 0.2, 'triangle', 0.06); } else if (e.k === 'judge') { call('Brushes down.', CREAM); tone(60, 0.5, 'triangle', 0.06); } else if (e.k === 'colour' && mine) tone(72, 0.05, 'sine', 0.04); else if (e.k === 'dab' && mine) A.noise(0.07, 0.025, 1800, 1, 'bandpass'); }
  }
  const cap = (q: string) => q.charAt(0).toUpperCase() + q.slice(1), call = (text: string, col: string) => { shout = { text, t: 0, col }; };
  function finish() {
    if (!sim || !G) return; places = G.done(sim) ?? sim.players.map((_, i) => i + 1); const p = places[me], tr = G.tricked(sim, me); winner = places.indexOf(1); pay = recordRound(s, G.id, p, tr);
    for (const q of sim.players) { const c = BOTS[q.id]?.char ?? (q.id === 'painter' ? 'painter' : null); if (!c) continue; const k = `rushAff_${c}_${s.odyssey.lampsLit}`, n = Number(s.odyssey.flags[k] || 0); if (n < 3) { s.odyssey.flags[k] = n + 1; const r = s.rel[c as CharId]; r.aff = Math.min(100, r.aff + 1); aff.push(nameOf(sim, sim.players.indexOf(q))); } }
    if (G.id === 'sitting' && p === 1) { const q = sim as SittingState; s.rush.art[q.sub.id] = packArt(q.sub.id, q.easels[me].cv); const ks = Object.keys(s.rush.art); if (ks.length > 7) delete s.rush.art[ks[0]]; hung = true; }
    game.markDirty(); game.save();
  }
  function toPodium() { if (!sim || !fair) return; const ids = sim.players.map((p) => p.id), pl = places.slice(); dropArena(); fair.out.visible = true; mode = 'podium'; podT = 0; pod = new Podium(fair, ids, pl, ids[winner]); fair.scene.add(pod.group); fair.jump(); for (const [i, n] of (places[me] === 1 ? [67, 71, 74, 79, 83] : places[me] === 4 ? [67, 66, 65, 64] : [67, 71, 74]).entries()) tone(n, 0.3, 'square', 0.045, 0, i * 0.13); A.noise(1.6, 0.05, 1500, 0.6, 'bandpass', 0.2); }
  function again() { if (mixing) mix(); else if (G) open(G.id); }

  // ---------------------------------------------------------------- what's drawn on top
  const panel = (x: number, y: number, w: number, h: number, r = 14, fill = PAPER) => { const c = D.ctx; D.ui.rr(x, y, w, h, r); c.fillStyle = fill; c.fill(); c.strokeStyle = 'rgba(232,200,120,0.7)'; c.lineWidth = 2; c.stroke(); D.ui.rr(x + 5, y + 5, w - 10, h - 10, Math.max(4, r - 4)); c.strokeStyle = 'rgba(232,200,120,0.25)'; c.lineWidth = 1; c.stroke(); };
  const pen = (id: string, x: number, y: number, r: number) => { const c = D.ctx; c.beginPath(); c.arc(x, y, r * 1.45, 0, 7); c.fillStyle = colOf(id); c.fill(); shapePath(c, pennantOf(id), x, y, r * 0.8); c.fillStyle = INK; c.fill(); };
  const big = (q: string, x: number, y: number, z: number, col: string, a = 1) => { const c = D.ctx; c.save(); c.globalAlpha = a; c.font = `800 ${z}px "Fraunces", Georgia, serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = z * 0.16; c.strokeStyle = INK; c.strokeText(q, x, y + z * 0.04); c.fillStyle = col; c.fillText(q, x, y); c.restore(); };
  const keyCap = (q: string, x: number, y: number) => { const c = D.ctx; c.font = `700 14px ${D.util.FONT_U}`; const w = Math.max(30, c.measureText(q).width + 18); D.ui.rr(x, y, w, 28, 7); c.fillStyle = '#f0e2c4'; c.fill(); c.fillStyle = 'rgba(0,0,0,0.25)'; D.ui.rr(x, y + 24, w, 4, 3); c.fill(); D.ui.txt(q, x + w / 2, y + 13, 14, INK, 'center', D.util.FONT_U, 700); return w; };
  const tickets = (x: number, y: number) => { const c = D.ctx, n = s.rush.tickets; panel(x, y, 142, 40, 10); c.save(); c.translate(x + 28, y + 20); c.rotate(-0.25); D.ui.rr(-13, -8, 26, 16, 3); c.fillStyle = '#e8b04a'; c.fill(); c.fillStyle = '#7a3a24'; c.fillRect(-2, -5, 4, 10); c.restore(); D.ui.txt(String(n), x + 52, y + 20, 19, CREAM, 'left', D.util.FONT_U, 700); D.ui.txt(n === 1 ? 'ticket' : 'tickets', x + 130, y + 21, 11, 'rgba(255,240,204,0.65)', 'right', D.util.FONT_U, 600); };
  function streetHud() {
    const V = D.V, st = street!; tickets(20, 18);
    if (dlg) { if (drawDialogue(D, s, dlg, t) === 'done') closeDlg(); return; }
    const sp = SPOTS.find((q) => q.id === near), fk = FOLK.find((q) => 'f_' + q.id === near); let lab = sp?.label ?? '', sub = sp?.hint ?? '', top = sp?.top ?? 2.4, x = sp?.x ?? 0, z = sp ? sp.z - 1.4 : 0; if (fk) { lab = fk.id === 'painter' ? 'The Painter' : fk.id === 'brine' ? 'Mother Brine' : nameOf({ players: [{ id: fk.id }] } as unknown as Round, 0); sub = 'talk'; top = 2.2; x = fk.x; z = fk.z; }
    if (sp || fk) { const p = fair!.project(vec(x, top, z), V.w, V.h); if (p) { const c = D.ctx; c.font = `800 22px "Fraunces", Georgia, serif`; const w = Math.max(190, c.measureText(lab).width + 60), px = Math.max(w / 2 + 14, Math.min(V.w - w / 2 - 14, p.x)), py = Math.max(74, p.y - 66); panel(px - w / 2, py, w, 62, 12); D.ui.txt(lab, px, py + 21, 22, CREAM, 'center', '"Fraunces", Georgia, serif', 800); D.ui.txt(sub, px + 14, py + 44, 13, GOLD, 'center', D.util.FONT_U, 600); c.font = `600 13px ${D.util.FONT_U}`; const kw = c.measureText(sub).width; D.ui.rr(px + 14 - kw / 2 - 29, py + 34, 21, 20, 5); c.fillStyle = '#f0e2c4'; c.fill(); D.ui.txt('E', px + 14 - kw / 2 - 18.5, py + 44.5, 12, INK, 'center', D.util.FONT_U, 800); if (D.clickIn(px - w / 2, py, w, 62)) { D.Input.clicks.length = 0; use(near!); return; } } }
    for (const f of FOLK) if (f.id !== 'brine' && rushNews(s, f.id)) { const p = fair!.project(vec(f.x, 2.35 + Math.sin(t * 4) * 0.06 + (f.id === 'mortimer' ? 0.7 : 0), f.z), V.w, V.h); if (p) big('!', p.x, p.y, 34, GOLD); }
    D.ui.txt('A D  walk    ·    E  go in    ·    Esc  back to the city', V.w / 2, V.h - 22, 13, 'rgba(255,240,204,0.62)', 'center', D.util.FONT_U, 600);
    if (D.ui.button(V.w - 176, 18, 156, 42, 'Quick mix', { size: 15, primary: true })) { mix(); return; }
    // clicks: a person or booth you point at, or a place on the ground
    for (const c of D.Input.clicks.splice(0)) { let best: string | null = null, bd = 1e9; for (const q of [...SPOTS.map((k) => ({ id: k.id, x: k.x, y: 1.5, z: k.z - 2, r: 120 })), ...FOLK.filter((f) => f.id !== 'mortimer').map((f) => ({ id: 'f_' + f.id, x: f.x, y: 0.8, z: f.z, r: 44 }))]) { const p = fair!.project(vec(q.x, q.y, q.z), V.w, V.h); if (!p) continue; const d = Math.hypot(p.x - c.x, (p.y - c.y) * 0.8) / q.r; if (d < 1 && d < bd) { bd = d; best = q.id; } } if (best) { const q = where(best); target = { x: q.x, z: q.z, id: best }; } else { const a = fair!.project(vec(st.x, 0, st.z), V.w, V.h); if (a) target = { x: st.x + (c.x - a.x) / (V.w / 17), z: Math.max(-0.9, Math.min(3.4, st.z + (c.y - a.y) / 70)), id: null }; } }
  }
  const where = (id: string) => { const f = FOLK.find((q) => 'f_' + q.id === id); if (f) return { x: f.x + 0.2, z: f.z + 1.25 }; const q = SPOTS.find((k) => k.id === id)!; return { x: q.x, z: q.z + 1.35 }; };
  const vec = (x: number, y: number, z: number) => { const v = fair!.cam.position.clone(); return v.set(x, y, z); };
  function use(id: string) { target = null; if (id.startsWith('f_')) { startScene(rushScene(s, id.slice(2))); return; } if (id === 'exit') { leave(); return; } if (id === 'mortimer') { startScene(rushScene(s, 'mortimer')); return; } if (id === 'hats') { mode = 'shop'; return; } if (id === 'mix') { mix(); return; } mixing = false; open(id); }

  function card() {
    const V = D.V, g = G!, w = Math.min(560, V.w - 60), h = 330, x = V.w / 2 - w / 2, y = V.h / 2 - h / 2 - 10; panel(x, y, w, h, 20); D.ui.txt(g.name, V.w / 2, y + 42, 22, GOLD, 'center', '"Fraunces", Georgia, serif', 700); big(g.verb, V.w / 2, y + 112, 86, CREAM); D.ui.txt(TIP[g.id], V.w / 2, y + 174, 18, '#f4eef8', 'center', D.util.FONT_U, 500);
    const c = D.ctx; c.font = `600 15px ${D.util.FONT_U}`; const cw = (k: [string, string]) => { c.font = `700 14px ${D.util.FONT_U}`; const a = Math.max(30, c.measureText(k[0]).width + 18); c.font = `600 15px ${D.util.FONT_U}`; return a + 10 + c.measureText(k[1]).width + 26; }, rows: [string, string][][] = [[]]; let u = 0; for (const k of g.keys) { const q = cw(k); if (u + q > w - 40) { rows.push([]); u = 0; } rows[rows.length - 1].push(k); u += q; }
    rows.forEach((r, i) => { let q = V.w / 2 - r.reduce((a, k) => a + cw(k), -26) / 2; for (const k of r) { const a = keyCap(k[0], q, y + 204 + i * 36); D.ui.txt(k[1], q + a + 10, y + 218 + i * 36, 15, '#f4eef8', 'left', D.util.FONT_U, 600); q += cw(k); } });
    if (D.ui.button(V.w / 2 - 100, y + h - 40, 200, 52, 'Play', { primary: true, size: 18 }) || D.Input.pressed.Space || D.Input.pressed.Enter) { D.Input.clicks.length = 0; mode = 'play'; tone(74, 0.12, 'square', 0.03); }
  }
  const canvasBox = () => { const V = D.V, w = Math.min(V.h - 190, V.w * 0.47, 620); return { x: V.w - w - 34, y: Math.max(66, (V.h - w - 96) / 2), w }; };
  const own = document.createElement('canvas'); own.width = own.height = 576; let ownSeen = '';
  function sittingHud(q: SittingState) {
    const c = D.ctx, V = D.V, b = canvasBox(), ph = phaseOf(q), e = q.easels[me], wood = 14;
    c.save(); c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 30; c.shadowOffsetY = 12; D.ui.rr(b.x - wood, b.y - wood, b.w + wood * 2, b.w + wood * 2, 8); c.fillStyle = '#8a5a38'; c.fill(); c.restore(); c.strokeStyle = 'rgba(255,220,160,0.4)'; c.lineWidth = 2; D.ui.rr(b.x - wood + 3, b.y - wood + 3, b.w + wood * 2 - 6, b.w + wood * 2 - 6, 6); c.stroke();
    const show = ph === 'count' || ph === 'show', key = show ? 'sub' + q.seed : 'me' + e.dirty + q.seed; if (key !== ownSeen) { ownSeen = key; const g = own.getContext('2d')!; drawArt(g, show ? raster(q.sub) : e.cv, q.sub.pal, 0, 0, 576); } c.drawImage(own, b.x, b.y, b.w, b.w);
    if (ph === 'count' || (ph === 'show' && q.t < 0.45)) { const k = ph === 'count' ? 0 : q.t / 0.45, h = b.w * (1 - k * k); c.save(); c.beginPath(); c.rect(b.x, b.y, b.w, b.w); c.clip(); c.fillStyle = '#7a2c3a'; c.fillRect(b.x, b.y - b.w * k * k, b.w, b.w); for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,0.16)' : 'rgba(255,200,180,0.07)'; c.fillRect(b.x + (i * b.w) / 12, b.y - b.w * k * k, b.w / 12, h + b.w * k * k); } c.fillStyle = '#d8a858'; c.fillRect(b.x, b.y - b.w * k * k + b.w - 12, b.w, 12); c.restore(); }
    if (ph === 'show') big(`${cap(q.sub.name)}`, b.x + b.w / 2, b.y + b.w + 50, Math.min(30, (b.w * 1.7) / q.sub.name.length + 6), CREAM); if (ph === 'show') { D.ui.rr(b.x, b.y - 8, b.w * (1 - q.t / ST.show), 6, 3); c.fillStyle = GOLD; c.fill(); }
    if (ph === 'paint') {
      const x = b.x + (e.x / N) * b.w, y = b.y + (e.y / N) * b.w, r = (ST.brush / N) * b.w; c.beginPath(); c.arc(x, y, r, 0, 7); c.lineWidth = 4; c.strokeStyle = INK; c.stroke(); c.lineWidth = 2; c.strokeStyle = '#fff'; c.stroke(); if (e.col) { c.globalAlpha = 0.45; c.fillStyle = q.sub.pal[e.col - 1]; c.fill(); c.globalAlpha = 1; }
      const n = 5, sz = Math.min(58, b.w / 6.5), x0 = b.x + b.w / 2 - (n * (sz + 14) - 14) / 2, y0 = b.y + b.w + 30; for (let i = 1; i <= n; i++) { const col = i % 5, px = x0 + (i - 1) * (sz + 14) + sz / 2, py = y0 + sz / 2, sel = e.col === col; c.beginPath(); c.arc(px, py, sz / 2 + (sel ? 5 : 0), 0, 7); c.fillStyle = sel ? GOLD : 'rgba(28,20,34,0.8)'; c.fill(); c.beginPath(); c.arc(px, py, sz / 2 - 3, 0, 7); c.fillStyle = col ? q.sub.pal[col - 1] : LINEN; c.fill(); if (!col) D.ui.txt('rub out', px, py, 10.5, INK, 'center', D.util.FONT_U, 700); c.beginPath(); c.arc(px + sz * 0.36, py + sz * 0.36, 9, 0, 7); c.fillStyle = INK; c.fill(); D.ui.txt(String(i), px + sz * 0.36, py + sz * 0.36 + 0.5, 11, CREAM, 'center', D.util.FONT_U, 700); if (D.clickIn(px - sz / 2, py - sz / 2, sz, sz)) { pickNow = col || 5; tone(72 + i, 0.05, 'sine', 0.04); } }
    }
    if (ph === 'judge' && q.marks.length) { const m = q.marks[me], x = 24, y = 78, w = Math.min(330, b.x - 60); panel(x, y, w, 60 + 58, 12); D.ui.txt('Yours', x + 18, y + 26, 16, GOLD, 'left', '"Fraunces", serif', 700); D.ui.txt(`${Math.round(m.total)}`, x + w - 18, y + 27, 26, CREAM, 'right', '"Fraunces", serif', 800); ([['shape', m.shape], ['colour', m.colour], ['daring', m.daring]] as [string, number][]).forEach(([k, v], i) => { const yy = y + 54 + i * 19; D.ui.txt(k, x + 18, yy, 13, '#e8dcc8', 'left', D.util.FONT_U, 600); D.ui.rr(x + 78, yy - 4, w - 98, 8, 4); c.fillStyle = 'rgba(255,255,255,0.12)'; c.fill(); D.ui.rr(x + 78, yy - 4, (w - 98) * Math.min(1, v), 8, 4); c.fillStyle = ['#e8b04a', '#5a9a8a', '#b87aa8'][i]; c.fill(); }); q.players.forEach((_, i) => { if (i === me) return; const p = fair!.project(arena!.head(i), V.w, V.h); if (p && p.x < b.x - 34) big(String(Math.round(q.marks[i].total)), p.x, p.y - 20, 34, colOf(q.players[i].id)); }); }
  }
  function playHud() {
    const V = D.V, c = D.ctx, q = sim!, g = G!; const lead = g.lead(q), n = q.players.length, order = q.players.map((_, i) => i), sit = g.id === 'sitting';
    if (sit) sittingHud(q as SittingState);
    // everyone, along the top
    if (!sit) { const w = 158, x0 = V.w / 2 - (n * (w + 10) - 10) / 2; order.forEach((i, k) => { const p = q.players[i], x = x0 + k * (w + 10), y = 16; panel(x, y, w, 46, 11, p.you ? 'rgba(74,52,26,0.94)' : PAPER); pen(p.id, x + 25, y + 23, 10); D.ui.txt(p.you ? 'You' : cap(nameOf(q, i)), x + 46, y + (g.id === 'duel' ? 18 : 23), 15, p.you ? GOLD : CREAM, 'left', D.util.FONT_U, 700); if (g.id === 'puffer') { const l = (q as PufferState).men[i].lives; for (let h = 0; h < 2; h++) D.ui.drawHeart(x + w - 38 + h * 20, y + 23, 7.5, h < l ? 1 : 0); } else if (g.id === 'duel') { const b = (q as DuelState).bouts.find((z) => z.f.some((f) => f.seat === i)), kx = b ? b.f.findIndex((f) => f.seat === i) : 0; for (let h = 0; h < 3; h++) { c.beginPath(); c.arc(x + 50 + h * 13, y + 35, 4, 0, 7); c.fillStyle = b && h < b.hits[kx] ? GOLD : 'rgba(255,255,255,0.2)'; c.fill(); } D.ui.txt(String((q as DuelState).wins[i]), x + w - 14, y + 24, 19, CREAM, 'center', '"Fraunces", serif', 800); } else D.ui.txt(String(lead[i]), x + w - 20, y + 24, 21, CREAM, 'center', '"Fraunces", serif', 800); }); }
    const left = sit ? (phaseOf(q as SittingState) === 'paint' ? ST.show + ST.paint - q.t : -1) : g.id === 'tinmaus' ? TM.secs - q.t : -1; if (left >= 0 && q.t >= 0) { const hot = left < 10; big(String(Math.ceil(left)), sit ? 60 : V.w - 62, sit ? 44 : 44, hot ? 40 : 32, hot ? '#ff9a86' : CREAM); }
    if (g.id === 'duel') { const b = (q as DuelState).bouts.find((z) => z.f.some((f) => f.seat === me)); if (b && q.t >= 0) { const l = lampOf(b); if (l === 3) big('NOW!', V.w / 2, V.h * 0.77, 74 + Math.sin(t * 22) * 5, '#7dff9a'); else if (l && !b.over) big('wait…', V.w / 2, V.h * 0.77, 40, 'rgba(255,210,140,0.95)'); } D.ui.txt('Space  strike   ·   E  hold the umbrella up   ·   A D  step', V.w / 2, V.h - 26, 14, 'rgba(255,240,204,0.75)', 'center', D.util.FONT_U, 600); }
    if (g.id === 'puffer') for (const f of (q as PufferState).fish) if (f.state === 'held' && f.who === me) { const k = swell(f); big('PASS HIM!', V.w / 2, V.h - 60, 36 + k * 22 + Math.sin(t * (8 + k * 26)) * 2 * k, k > 0.75 ? '#ff8a76' : GOLD); }
    if (g.id === 'tinmaus') { const k = (q as MausState).tanks[me], w = 170; if (k.out <= 0) { D.ui.rr(V.w / 2 - w / 2, V.h - 34, w, 10, 5); c.fillStyle = 'rgba(20,14,26,0.75)'; c.fill(); D.ui.rr(V.w / 2 - w / 2, V.h - 34, w * (1 - k.cd / TM.dashCd), 10, 5); c.fillStyle = k.cd > 0 ? '#a8885a' : GOLD; c.fill(); D.ui.txt('Space  dash', V.w / 2, V.h - 48, 13, k.cd > 0 ? 'rgba(255,240,204,0.5)' : CREAM, 'center', D.util.FONT_U, 700); } }
    if (q.t < 0) { const k = Math.ceil(-q.t); if (k !== countSeen) { countSeen = k; tone(67, 0.1, 'square', 0.04); } const f = 1 - (-q.t - Math.floor(-q.t)); big(sit ? 'Ready…' : String(k), sit ? V.w * 0.22 : V.w / 2, V.h * 0.42, (sit ? 60 : 130) * (1.15 - f * 0.15), CREAM, 1 - f * 0.5); if (!sit) D.ui.txt(g.verb, V.w / 2, V.h * 0.42 + 92, 24, GOLD, 'center', '"Fraunces", serif', 800); if (s.rush.rounds[g.id] === undefined || s.rush.rounds[g.id] < 3) { const p = fair!.project(arena!.head(me), V.w, V.h); if (p && !sit) big('you', p.x, p.y - 40 - Math.abs(Math.sin(t * 5)) * 8, 28, GOLD); } } else if (countSeen) { countSeen = 0; tone(79, 0.25, 'square', 0.05); }
    if (shout) { const k = shout.t; if (k < 1.5) big(shout.text, sit ? V.w * 0.24 : V.w / 2, V.h * (g.id === 'duel' ? 0.87 : 0.235) - Math.min(1, k * 6) * 8, sit ? 34 : 38, shout.col, Math.min(1, (1.5 - k) * 3)); }
    if (sim!.over) big('Finished!', V.w / 2, V.h * 0.42, 84, CREAM, Math.min(1, endT * 4));
    if (paused) { c.fillStyle = 'rgba(10,6,16,0.6)'; c.fillRect(0, 0, V.w, V.h); const w = 340, h = 250, x = V.w / 2 - w / 2, y = V.h / 2 - h / 2; panel(x, y, w, h, 18); big('Paused', V.w / 2, y + 48, 36, CREAM); if (D.ui.button(x + 40, y + 88, w - 80, 48, 'Carry on', { primary: true, size: 16 }) || D.hit('pause') || D.Input.pressed.Space) { paused = false; D.Input.clicks.length = 0; } if (D.ui.button(x + 40, y + 146, w - 80, 48, 'Leave the booth', { size: 16 })) { toStreet(); } D.ui.txt('Leaving costs nothing.', V.w / 2, y + 220, 13, 'rgba(255,240,204,0.6)', 'center', D.util.FONT_U, 500); }
    else if (D.hit('pause') && !sim!.over) paused = true;
  }
  function podiumHud() {
    const V = D.V, q = sim!, w = Math.min(400, V.w * 0.36), x = V.w - w - 30, y = 70, p = places[me], ord = q.players.map((_, i) => i).sort((a, b) => places[a] - places[b]); big(p === 1 ? 'You won!' : p === 2 ? 'Second!' : p === 3 ? 'Third.' : 'Last. Bravely.', V.w * 0.33, 62, 56, p === 1 ? GOLD : CREAM, Math.min(1, podT * 4));
    panel(x, y, w, 396, 18); ord.forEach((i, k) => { const yy = y + 40 + k * 42, id = q.players[i].id; if (i === me) { D.ui.rr(x + 14, yy - 18, w - 28, 36, 9); D.ctx.fillStyle = 'rgba(255,210,122,0.14)'; D.ctx.fill(); } D.ui.txt(['1st', '2nd', '3rd', '4th'][k], x + 28, yy, 16, k ? 'rgba(255,240,204,0.7)' : GOLD, 'left', '"Fraunces", serif', 800); pen(id, x + 88, yy, 9); D.ui.txt(i === me ? 'You' : cap(nameOf(q, i)), x + 110, yy, 17, i === me ? GOLD : CREAM, 'left', D.util.FONT_U, 700); const sc = G!.id === 'sitting' ? String(Math.round((q as SittingState).marks[i].total)) : G!.id === 'duel' ? `${(q as DuelState).wins[i]}` : G!.id === 'tinmaus' ? String(G!.lead(q)[i]) : ''; D.ui.txt(sc, x + w - 30, yy, 17, CREAM, 'right', D.util.FONT_U, 700); });
    let yy = y + 214; const c = D.ctx; c.strokeStyle = 'rgba(232,200,120,0.3)'; c.beginPath(); c.moveTo(x + 24, yy - 14); c.lineTo(x + w - 24, yy - 14); c.stroke(); if (p > 1) { D.ui.txt(G!.cause(q, me), x + 28, yy + 6, 15, '#ffcdb0', 'left', D.util.FONT_U, 600); yy += 26; } if (hung) { D.ui.txt('The Painter has hung yours.', x + 28, yy + 6, 15, '#f0b0d8', 'left', D.util.FONT_U, 600); yy += 26; }
    if (pay) { D.ui.txt(`+${pay.tickets} ticket${pay.tickets > 1 ? 's' : ''}${pay.pearls ? `    +${pay.pearls} pearls` : ''}`, x + 28, yy + 6, 15, GOLD, 'left', D.util.FONT_U, 700); yy += 24; D.ui.txt(pay.trick ? `Trick! ${G!.trick}` : s.rush.tricks[G!.id] ? 'Trick: done.' : `Trick: ${G!.trick}`, x + 28, yy + 6, 13, pay.trick ? '#a8f0c0' : 'rgba(255,240,204,0.55)', 'left', D.util.FONT_U, 600); yy += 22; } if (aff.length) D.ui.txt(`${aff.map(cap).join(', ')} ♥`, x + 28, yy + 6, 13, '#ffb0c0', 'left', D.util.FONT_U, 600);
    const by = y + 396 - 58; if (D.ui.button(x + 20, by, w * 0.52 - 24, 46, mixing ? 'Next' : 'Again', { primary: true, size: 16 }) || (podT > 0.5 && (D.Input.pressed.Space || D.Input.pressed.Enter))) { D.Input.clicks.length = 0; again(); return; } if (D.ui.button(x + w * 0.52 + 4, by, w * 0.48 - 24, 46, 'The street', { size: 15 }) || D.hit('pause')) { toStreet(); return; }
    // somebody has something to say about it
    const lw = ord[0] !== me ? ord[0] : ord[3], id = q.players[lw].id, line = QUIPS[id]?.[G!.id]?.[lw === ord[0] ? 0 : 1] ?? (lw === ord[0] ? 'Well, well.' : 'Next time.'); if (podT > 0.6) { const bw = Math.min(V.w * 0.56, 560), bx = 40, y2 = V.h - 92; panel(bx, y2, bw, 62, 14); pen(id, bx + 34, y2 + 31, 11); D.ui.txt(cap(nameOf(q, lw)), bx + 62, y2 + 20, 14, colOf(id), 'left', '"Fraunces", serif', 700); D.ui.txt(line, bx + 62, y2 + 42, 16, CREAM, 'left', D.util.FONT_U, 500); }
  }
  function shop() {
    const V = D.V, c = D.ctx, w = Math.min(760, V.w - 60), h = Math.min(560, V.h - 80), x = V.w - w - 26, y = V.h / 2 - h / 2; panel(x, y, w, h, 20); big(shopTab === 'hats' ? 'Hats' : 'For the street', x + 34 + (shopTab === 'hats' ? 34 : 92), y + 40, 34, CREAM); tickets(x + w - 166, y + 18); if (D.ui.button(x + w - 328, y + 18, 150, 40, shopTab === 'hats' ? 'For the street' : 'Hats', { size: 14 })) shopTab = shopTab === 'hats' ? 'street' : 'hats';
    const L = shopTab === 'hats' ? HATS : DECOS, cols = 2, cw = (w - 60) / cols, ch = Math.min(70, (h - 150) / Math.ceil(L.length / cols) - 5); L.forEach((it, i) => { const cx = x + 24 + (i % cols) * (cw + 12), cy = y + 76 + Math.floor(i / cols) * (ch + 5), have = shopTab === 'hats' ? s.rush.hats[it.id] : s.rush.deco[it.id], on = shopTab === 'hats' && s.rush.hat === it.id, can = s.rush.tickets >= it.cost, hov = D.hover(cx, cy, cw, ch); D.ui.rr(cx, cy, cw, ch, 10); c.fillStyle = on ? 'rgba(232,176,74,0.28)' : hov ? 'rgba(255,240,204,0.14)' : 'rgba(255,240,204,0.06)'; c.fill(); if (on) { c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke(); } D.ui.txt(it.name, cx + 14, cy + ch * 0.32, 16, have || can ? CREAM : 'rgba(255,240,204,0.5)', 'left', D.util.FONT_U, 700); D.ui.txt(it.line, cx + 14, cy + ch * 0.7, 11.5, 'rgba(255,240,204,0.6)', 'left', D.util.FONT_U, 500); D.ui.txt(on ? 'wearing' : have ? (shopTab === 'hats' ? 'put on' : 'up') : `${it.cost}`, cx + cw - 14, cy + ch * 0.32, 15, have ? '#a8f0c0' : can ? GOLD : 'rgba(255,210,122,0.4)', 'right', D.util.FONT_U, 700);
      if (D.clickIn(cx, cy, cw, ch)) { D.Input.clicks.length = 0; if (shopTab === 'hats') { if (have) wearHat(s, it.id); else if (!buyHat(s, it.id)) { say(`${it.cost - s.rush.tickets} more tickets`, '#ffb08a'); return; } street?.stock(s.rush.hats, s.rush.hat); } else if (!have) { if (!buyDeco(s, it.id)) { say(`${it.cost - s.rush.tickets} more tickets`, '#ffb08a'); return; } buildStreet(); } else return; tone(76, 0.1, 'triangle', 0.06); tone(83, 0.18, 'triangle', 0.06, 0, 0.08); game.markDirty(); game.save(); } });
    if (D.ui.button(x + w / 2 - 80, y + h - 54, 160, 42, 'Close', { size: 15 }) || D.hit('pause')) mode = 'street'; D.Input.clicks.length = 0;
  }

  const realm: Realm & { debug: unknown } = {
    id: 'rush', dim: '3d', world: 'nexus',
    enter(state) {
      s = state; mode = 'load'; t = 0; dlg = null; paused = false; mixing = false; document.title = 'Deepmaw: Odyssey — the Rush'; A.musicSet(ODYSSEY_MOODS.rushStreet); const my = ++token;
      void modelsFor(['you', 'cassius', 'gallow', 'mortimer', 'painter', 'brine', 'pip', 'bramble'], ['puffer', 'r_duck', ...['you', ...RIVALS].map((q) => 'r_tank_' + q), 'r_tank_you', ...HATS.map((q) => 'r_hat_' + q.id)]).then(() => { if (my !== token) return; if (!fair) fair = new Fair(); buildStreet(); if (street) { street.x = -14.4; street.z = 0.9; street.yaw = 1.2; } toStreet(); const a = rushArrival(s); if (a) startScene(a); }).catch((e) => { console.error(e); leave(); });
    },
    update(dt) {
      t += dt; dt0 = dt; if (dlg) { dlg.tick(dt); flush(); } if (shout) shout.t += dt; const I = D.Input; if (I.pressed.Space || I.clicks.length) pressed.act = true; if (I.pressed.KeyE) pressed.alt = true;
      if (mode === 'street' && street && !dlg) {
        const k = I.keys, ax = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), az = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0); let vx = ax, vz = az; if (ax || az) target = null; else if (target) { const dx = target.x - street.x, dz = target.z - street.z, d = Math.hypot(dx, dz); if (d < 0.12) { const id = target.id; target = null; if (id) use(id); vx = vz = 0; } else { vx = dx / d; vz = dz / d; } }
        const L = Math.hypot(vx, vz), sp = 4.6; if (street && L > 0) { const mv = Math.min(sp * dt, target ? Math.hypot(target.x - street.x, target.z - street.z) : 9); street.x = Math.max(-17.4, Math.min(16.2, street.x + (vx / L) * mv)); street.z = Math.max(-0.95, Math.min(3.4, street.z + (vz / L) * mv)); const w = Math.atan2(vx, vz); street.yaw += Math.atan2(Math.sin(w - street.yaw), Math.cos(w - street.yaw)) * Math.min(1, dt * 11); } if (street) street.you.speed = L > 0 ? sp : 0;
        near = null; let bd = 1e9; for (const f of FOLK) if (f.id !== 'mortimer' && f.id !== 'brine') { const d = Math.hypot(f.x - street.x, f.z - street.z); if (d < 1.55 && d < bd) { bd = d; near = 'f_' + f.id; } } for (const q of SPOTS) { const d = Math.hypot(q.x - street.x, (q.z - street.z) * 0.6); if (d < q.r && d < bd) { bd = d; near = q.id; } }
      } else if (street) street.you.speed = 0;
      if (mode === 'play' && !paused) { stepSim(dt); if (endT) { endT += dt; if (endT > 1.15) toPodium(); } } if (mode === 'podium') podT += dt;
    },
    render() {
      D.setView(); const V = D.V, c = D.ctx; if (mode === 'load' || !fair || !street) { showGL(false); c.fillStyle = '#141a2e'; c.fillRect(0, 0, V.w, V.h); big('The Rush', V.w / 2, V.h / 2 - 10, 64, CREAM); D.ui.txt('stringing the lamps…', V.w / 2, V.h / 2 + 44, 16, GOLD, 'center', D.util.FONT_U, 600); return; }
      clear2D(c); const o = { t, dt: Math.min(0.1, dt0), quality: s.settings.quality, still: still() }; dt0 = 0;
      if (mode === 'street' || mode === 'shop') { lightStreet(); const talk = !!dlg && dlg.shown < dlg.text().length, sp = dlg?.line?.s ?? null; street.update(t, o.dt, { speaker: dlg ? (sp === 'narr' || sp === 'sys' ? 'none' : sp) : null, talking: talk }); const x = street.x, sx = Math.max(-11.6, Math.min(10.2, x)); fair.aim(mode === 'shop' ? { pos: vec(x + 1.9, 1.9, street.z + 4.6), look: vec(x + 1.5, 1.25, street.z), fov: 40 } : dlg ? { pos: vec(sx + 0.3, 2.5, 8.6), look: vec(sx, 1.35, -2.4), fov: 40 } : { pos: vec(sx, 3.5, 11.6), look: vec(sx, 2.75, -3), fov: 40 }, o); if (mode === 'shop') street.yaw += Math.atan2(Math.sin(0.25 - street.yaw), Math.cos(0.25 - street.yaw)) * Math.min(1, o.dt * 6); }
      else if (mode === 'podium' && pod) { pod.update(t, o.dt, podT > 0.6 && podT < 3); fair.aim(pod.shot, o); }
      else if (arena && sim) { arena.update(sim, sim.over ? 1 : acc / DT, t, paused ? 0 : o.dt); fair.aim(arena.shot(sim), o); }
      fair.render(o); // the 2D layer
      if (mode === 'street') { streetHud(); if (mode === 'street' && !dlg) { if (D.Input.pressed.KeyE || D.Input.pressed.Enter || D.Input.pressed.Space) { if (near) use(near); } else if (D.hit('pause')) leave(); } } else if (mode === 'shop') shop(); else if (mode === 'card') { card(); if (D.hit('pause')) toStreet(); } else if (mode === 'play') playHud(); else if (mode === 'podium') podiumHud();
    },
    exit() { token++; dropArena(); if (street) { drop(street.group, new Set(Object.values(NEST_MATS))); street = null; } showGL(false); dlg = null; mode = 'load'; return {}; },
    debug: null,
  };
  realm.debug = { get mode() { return mode; }, get sim() { return sim; }, get game() { return G; }, get me() { return me; }, get street() { return street; }, get fair() { return fair; }, get dlg() { return dlg; }, get near() { return near; }, get places() { return places; }, open, use, mix, startScene, toStreet, set auto(v: Skill | null) { auto = v; }, get auto() { return auto; }, play() { mode = 'play'; }, get info() { return getGL().renderer.info.render; }, canvasBox, set shopTab(v: 'hats' | 'street') { shopTab = v; } };
  void IDLE; void YOU; return realm;
}
