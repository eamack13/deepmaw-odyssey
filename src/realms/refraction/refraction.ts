// World 7: the Refraction (docs/worlds/refraction.md). Up the Lantern Stair to the Fourteenfold Window; out along the beam into days
// that are over; and the crystal, which gives one thing and takes one.
import type { Game } from '../../engine/game';
import type { Realm, RealmResult } from '../../engine/realm';
import type { GameState } from '../../state/gamestate';
import { clear2D, getGL, showGL, sizeGL } from '../../engine/gl';
import { ARRANGEMENTS, LEITMOTIF, ODYSSEY_MOODS, playLeitmotif } from '../../engine/music';
import { remembered } from '../../engine/pace';
import { drawPrism } from '../../engine/prism';
import { setAside } from '../../refraction/backup';
import { FRAMES, HANG, HEIRLOOMS, MISSING, VERBS, owned } from '../../refraction/frames';
import { planFacets } from '../../refraction/generator';
import { MUT } from '../../refraction/mutators';
import { NOTE, cleanNote, newFacet, sheet } from '../../refraction/newFacet';
import type { FacetPlan } from '../../refraction/plan';
import { CHAPTER13 } from '../../story/chapter13';
import { DialogueRunner, type Scene } from '../../story/dialogue';
import { drawDialogue } from '../../story/dialogueView';
import { FONT_M } from '../nexus/ui';
import { GAP, SPEED, creditRows, creditsLong, mayEnd, type Row } from './credits';
import { Coral, Festival, type EraPlace } from './eras';
import { Fair, Launch } from './eras2';
import { Soup } from './soup';
import { Lens, OFFERS } from './lens';
import { PANES } from './panes';
import { Roofs, type EraId } from './roofs';
import { SPAN, Stair, TOP } from './stair';
import { R as RAD } from './stair';
import { WAYS } from './street';

type Mode = 'load' | 'stair' | 'lens' | 'window' | 'beam' | 'era' | 'turn' | 'login' | 'credits';
type Panel = 'sheet' | 'pen' | 'hold' | null;
const GOLD = '#ffd890', PALE = '#f4eee0', IRON = '#15171d', TERM = '#cfe9d8', HOLD = 3, TURN_T = 38;
/** two days to begin with; the other two once he has asked you to come back for him, or in any life after this one */
export const openEras = (s: GameState): EraId[] => (s.odyssey.flags.keeperOffer || s.loops > 0 ? ['festival', 'coral', 'fair', 'launch'] : ['festival', 'coral']);
const MET: Record<EraId, string> = { festival: 'keeperEra1', coral: 'keeperEra2', fair: 'keeperEra3', launch: 'keeperEra4' };
const SUNG = ['deep', 'skyward', 'grotto', 'irontide', 'rush', 'undertow', 'armada', 'smallworld', 'nexus', 'deep', 'skyward', 'grotto', 'nexus'];

export function refractionRealm(game: Game): Realm {
  const D = game.deep; let s: GameState = game.state, mode: Mode = 'load', t = 0, last = 0, lastAt = 0; const pace = remembered();
  let stair: Stair | null = null, lens: Lens | null = null, roofs: Roofs | null = null, era: EraPlace | null = null, dlg: DialogueRunner | null = null, reported = 0, queue: string[] = [], paused = false, panel: Panel = null;
  let load: { what: string; t: number; frames: number; make: () => Promise<unknown>; made: boolean; ready: boolean; then: () => void } | null = null, wipe = 0, onWipe: (() => void) | null = null, prism = false, note: { a: string; b: string; t: number; d: number } | null = null, crane = 0, noonI = -1;
  let pane = 0, plans: FacetPlan[] = [], hung: string[] = [], hookSel = 0, pen = '', held = 0, turnT = 0, sung = -1, plan: FacetPlan | null = null, noT = 0, step = -1, chime = 0, loginT = 0, typed = 0, lines: string[] = [], after = '', skip = false;
  const F = () => s.odyssey.flags, red = () => !!s.settings.reducedMotion, low = () => s.settings.quality === 'low', tone = D.audio.tone, noise = D.audio.noise, clean = () => { D.Input.pressed = {}; D.Input.clicks.length = 0; };
  const fit = () => { const n = performance.now(); pace.tick(lastAt ? n - lastAt : 0); lastAt = n; return sizeGL(s.settings.quality, pace.scale); }, say = (a: string, b = '', d = 3.6) => { note = { a, b, t: 0, d }; }, eras = () => Object.keys(s.refraction.eras).filter((k) => s.refraction.eras[k]).length, mayTurn = () => !!F().mayTurn || s.loops > 0;

  // ---------------------------------------------------------------- going from one part to the next
  function cut(f: () => void, p = false) { if (onWipe) return; onWipe = f; prism = p; wipe = 0; clean(); }
  function drop() { stair?.dispose(); lens?.dispose(); roofs?.dispose(); era?.dispose(); stair = null; lens = null; roofs = null; era = null; }
  function open(what: string, make: () => Promise<unknown>, then: () => void) { drop(); mode = 'load'; load = { what, t: 0, frames: 0, make, made: false, ready: false, then }; }
  const mood = (m: string) => D.audio.musicSet(ODYSSEY_MOODS[m] ?? null);
  function toStair(top = false) { open('The Lantern Stair', () => { stair = new Stair(s, red()); if (top) { stair.m = TOP - 1; stair.face = -1; } return stair.ready(); }, () => { mode = 'stair'; D.audio.musicSet(null); if (!top) greet(); }); }
  /** what Wren has to say, if there is something */
  function greet() { if (!F().stairWren) queue.push('stair_wren'); else if (F().keeperOffer && !F().wrenLetter) queue.push('wren_letter'); else if (F().wrenLetter && !F().tideList) queue.push('tidebound_plea'); }
  function toLens(at?: 'wheel') { open('The Lens Chamber', () => { plans = planFacets(s); lens = new Lens(D, s, mayTurn() ? plans : null, low()); if (at) { lens.start(0, FLOOR_IN, 0); } lens.onStep = () => noise(0.05, 0.03, 900, 1.4, 'bandpass'); return lens.ready(); }, () => { mode = 'lens'; D.audio.musicSet(null); if (!F().lensSeen) { say('The Lens Chamber', ''); queue.push('lens_first'); } }); }
  function toBeam(show = '') { open('Over the roofs', () => { const e = { ...s.refraction.eras }; if (show && e.festival === show) delete e.festival; roofs = new Roofs(openEras(s), e, red()); return roofs.loaded; }, () => { mode = 'beam'; step = -1; mood('nexusLit'); after = show ? 'after_' + show : ''; if (['kelp', 'patience', 'heron'].includes(show)) { roofs!.show(show); noise(5, 0.09, 300, 0.7, 'lowpass', 0, 1.6); playLeitmotif(D, 'nexus', 0.8, 1); } }); }
  function toEra(id: EraId) { open('', () => { soup = null; era = id === 'festival' ? new Festival(D, s, low()) : id === 'coral' ? new Coral(D, s, low()) : id === 'fair' ? new Fair(D, s, low()) : new Launch(D, s, low()); era.calm = red(); era.onStep = () => noise(0.05, 0.035, id === 'coral' ? 380 : 1100, 1, 'bandpass'); return era.loaded; }, () => { mode = 'era'; crane = 0; noonI = -1; era!.shot = era!.crane; era!.cut(); mood(id); say(era!.title, era!.sub, 5); }); }
  function leave() { game.save(true); game.travel('nexus3d', undefined, { kind: 'prism', fromCol: '#15171d', toCol: '#2a1a3a', world: 'nexus', label: 'The Nexus', dur: 2.4, forms: ['diver', 'diver'], rim: GOLD }); }

  // ---------------------------------------------------------------- talk
  function talk(id: string) { const all: Record<string, Scene> = CHAPTER13; dlg = new DialogueRunner(s, all, id); reported = 0; clean(); const who = dlg.scene.who; if (mode === 'era' && era && (who === 'keeper' || era.folk.some((f) => id.endsWith(f.id)))) era.face(who === 'keeper' ? 'keeper' : era.folk.find((f) => id.endsWith(f.id))!.id); }
  function flush() { if (!dlg) return; const m = dlg.report.messages; for (; reported < m.length; reported++) D.ui.showToast(m[reported].text, m[reported].col); }
  function hushed() {
    const id = dlg!.scene.id, ev = [...dlg!.report.events]; flush(); dlg = null; clean(); if (id === 'lens_first') say('', 'The wheel turns the beam', 5); if (id === 'turn_look') { lens?.setPlans(plans); toWindow(OFFERS[0]); } if (id === 'turn_not') lens?.setPlans(plans);
    for (const e of ev) { if (e.startsWith('act:') && era) { const a = e.slice(4); era.did(a); F().__ask = a === 'ask'; [0, 0.16, 0.34, 0.6].forEach((d, i) => tone([392, 494, 587, 784][i], 0.9, 'triangle', 0.05, 1, d)); } if (e === 'credits') { s.refraction.ending = true; rows = creditRows(s); cut(() => open('', () => { roofs = new Roofs([], { ...s.refraction.eras }, red()); return roofs.loaded; }, () => { mode = 'credits'; rollT = 0; step = -1; mood('nexusLit'); }), false); } if (e === 'cook' && era) { soup = new Soup(red() ? 0.6 : 1); era.shot = (era as Fair).potShot; } if (e === 'eraEnd' && era) { const a = era.act; if (a) s.refraction.eras[era.id] = a; cut(() => toBeam(a), true); } } if (era?.cam) era.cam.dist = 6.6; game.markDirty(); game.save();
  }

  // ---------------------------------------------------------------- the stair
  function stairStep(dt: number) {
    const S = stair!, I = D.Input, K = I.keys, P = I.pressed, free = !dlg && !paused && !onWipe; chime -= dt; let f = 0; if (free) { f = (K['KeyW'] || K['ArrowUp'] ? 1 : 0) - (K['KeyS'] || K['ArrowDown'] ? 1 : 0); S.look += ((K['ArrowRight'] || K['KeyD'] ? 1 : 0) - (K['ArrowLeft'] || K['KeyA'] ? 1 : 0)) * dt * 1.4; if (f) S.look *= 1 - Math.min(1, dt * 1.5); S.look = Math.max(-1.3, Math.min(1.3, S.look)); }
    const n = S.step(dt, f, !!K['ShiftLeft']); if (n && chime <= 0) { chime = 0.09; const i = (((Math.round((S.m / SPAN) * 100) / 100) * 9) | 0) % LEITMOTIF.length, sc = [0, 2, 3, 5, 7, 9, 10], d = LEITMOTIF[i].d, up = Math.floor(S.landing.i / 5) * 12; tone(D.audio.midi(62 + sc[d % 7] + 12 * Math.floor(d / 7) + up), 1.5, 'sine', 0.055, 1); tone(D.audio.midi(74 + sc[d % 7] + up), 0.7, 'triangle', 0.012, 1); }
    const an = s.refraction.plan?.anomaly ?? ''; if ((an === 'second' || an === 'extralamp') && !s.refraction.anomalies.includes(an) && s.loops > 0) { S.oddly(an, s); if (S.oddStep(dt)) { s.refraction.anomalies.push(an); game.markDirty(); } }
    if (!free) return; if (queue.length) { talk(queue.shift()!); return; }
    if (S.landing.i === 12 && S.helmet && mayEnd(s) && (P['KeyE'] || P['Enter'])) { clean(); S.look = 0; talk('helmet'); return; }
    if (S.m >= TOP + 1.05 * RAD - 0.02) { cut(() => toLens()); return; }
    if (S.m < 2.6) { if (P['KeyE'] || P['Enter']) { P['KeyE'] = P['Enter'] = false; greet(); if (!queue.length) talk('stair_mug'); } else if (P['KeyF'] && F().lensSeen) cut(() => toLens()); else if (P['KeyQ']) { P['KeyQ'] = false; leave(); } }
  }

  // ---------------------------------------------------------------- the room at the top
  const FLOOR_IN = 3.2;
  function toWindow(i = pane) { mode = 'window'; pane = i; panel = null; lens!.shot = lens!.atWindow; lens!.pick(i); clean(); }
  function lensStep(dt: number) {
    const L = lens!, free = !dlg && !paused && !onWipe && mode === 'lens'; if (free && queue.length) { talk(queue.shift()!); return; } const u = L.walk(dt, free); if (!u) return;
    if (u === 'down') cut(() => toStair(true)); else if (u === 'wheel') cut(() => toBeam()); else if (u === 'window') { if (mayTurn()) L.setPlans(plans); toWindow(); } else if (u === 'crystal') { if (mayTurn()) { L.setPlans(plans); toWindow(OFFERS[0]); } else if (F().tideList) talk('turn'); else talk('gem_wait'); }
  }
  function windowStep(dt: number) {
    const L = lens!, I = D.Input, P = I.pressed; noT = Math.max(0, noT - dt); if (dlg || paused || onWipe) return; L.walk(dt, false);
    if (panel === 'hold') { const on = I.keys['KeyE'] || I.keys['Space'] || I.mdown; const was = held; held = on ? Math.min(HOLD, held + dt) : Math.max(0, held - dt * 2); if (on && Math.floor(held * 4) !== Math.floor(was * 4)) tone(110 * Math.pow(2, held / 3), 0.5, 'sine', 0.05 + held * 0.015, 1.1); if (held >= HOLD) turn(); else if (!on && P['Escape']) { panel = 'pen'; held = 0; clean(); } return; }
    if (panel) return; const mv = (P['ArrowRight'] || P['KeyD'] ? 1 : 0) - (P['ArrowLeft'] || P['KeyA'] ? 1 : 0); if (mv) { pane = (pane + mv + 14) % 14; L.pick(pane); tone(D.audio.midi(62 + [0, 2, 3, 5, 7, 9, 10][pane % 7] + 12 * Math.floor(pane / 7)), 0.8, 'sine', 0.05); clean(); return; }
    const c = I.clicks.splice(0)[0]; if (c) { let b = -1, bd = 80; for (let i = 0; i < 14; i++) { const p = L.mid(i).project(L.eye3), d = Math.hypot((p.x * 0.5 + 0.5) * D.V.w - c.x, (0.5 - p.y * 0.5) * D.V.h - c.y); if (d < bd) { bd = d; b = i; } } if (b >= 0) { if (b === pane) P['KeyE'] = true; else { pane = b; L.pick(b); } } }
    if (P['KeyE'] || P['Enter']) { clean(); if (pane === 13) { noT = 2.4; tone(98, 1.2, 'sine', 0.06, 0.98); } else if (L.offer(pane)) { plan = L.offer(pane); hung = []; hookSel = 0; panel = 'sheet'; } } else if (P['Escape'] || P['KeyQ']) { clean(); mode = 'lens'; L.shot = null; L.pick(-1); }
  }

  // ---------------------------------------------------------------- names, going up over the street
  let rows: Row[] = [], rollT = 0;
  function creditsStep(dt: number) { const I = D.Input, on = I.keys['Space'] || I.keys['KeyE'] || I.keys['Enter'] || I.mdown; rollT += dt * (on ? 7 : 1); roofs!.steer(dt, red() ? 0 : Math.cos(t * 0.09) * 0.07, 0); if (rollT > creditsLong(rows, D.V.h) + 1.5 || I.pressed['Escape']) { rollT = 1e6; clean(); cut(leave); } }
  function drawCredits() { const { V, ctx } = D; ctx.fillStyle = 'rgba(8,6,16,0.42)'; ctx.fillRect(0, 0, V.w, V.h); if (rollT > 1e5) return; let y = V.h + 30 - rollT * SPEED; for (const r of rows) { y += GAP[r.k]; if (y < -40 || y > V.h + 40 || r.k === 'gap') continue; ctx.globalAlpha = Math.max(0, Math.min(1, (V.h - 46 - y) / 70, y / 90)); if (r.k === 'title') shade(r.t, V.w / 2, y, 46, GOLD, 'center', ui().FONT_T, 700); else shade(r.t, V.w / 2, y, r.k === 'head' ? 15 : 23, r.k === 'head' ? GOLD : PALE, 'center', r.k === 'head' ? ui().FONT_U : ui().FONT_T, 600); ctx.globalAlpha = 1; } keys('Hold Space to hurry them    ·    Esc  back to the street'); }
  // ---------------------------------------------------------------- the beam
  function beamStep(dt: number) {
    const R = roofs!, I = D.Input, K = I.keys, P = I.pressed; if (step >= 0) { step += dt / (red() ? 1 : 2.3); if (step >= 1 && !onWipe && R.caught) { const id = R.caught.era; cut(() => toEra(id), true); } return; } if (dlg || paused || onWipe) return;
    if (R.showing) { if (P['Space'] || P['KeyE'] || P['Enter'] || P['Escape']) { clean(); R.skip(); } return; } if (after) { talk(after); after = ''; return; } if (queue.length) { talk(queue.shift()!); return; }
    const side = (K['KeyD'] || K['ArrowRight'] ? 1 : 0) - (K['KeyA'] || K['ArrowLeft'] ? 1 : 0), out = (K['KeyW'] || K['ArrowUp'] ? 1 : 0) - (K['KeyS'] || K['ArrowDown'] ? 1 : 0), e = R.steer(dt, side, out); if (side && (chime -= dt) <= 0) { chime = 0.24; noise(0.05, 0.03, 700, 3, 'bandpass'); } if (e.caught) { tone(523, 1.4, 'sine', 0.05, 1); tone(784, 1.6, 'sine', 0.03, 1, 0.1); } if (e.set) { [0, 0.12, 0.24, 0.4].forEach((d, i) => tone([392, 523, 659, 784][i], 1.6, 'triangle', 0.05, 1, d)); }
    if (R.caught && R.hold >= 2 && (P['KeyE'] || P['Enter'] || I.clicks.length)) { clean(); if (s.refraction.eras[R.caught.era]) talk('era_shut'); else { step = 0; noise(2.2, 0.09, 500, 0.6, 'bandpass', 0, 2); } } else if (P['Escape'] || P['KeyQ']) { clean(); cut(() => toLens('wheel')); }
  }

  // ---------------------------------------------------------------- a day that is over
  const lastOne = () => eras() >= 1 && !F().keeperOffer;
  let soup: Soup | null = null, beat = 0;
  /** salt, stir, taste */
  function cook(dt: number) {
    const E = era as Fair, Q = soup!, I = D.Input, P = I.pressed; E.walk(dt, false); Q.step(dt); E.stir += dt * (Q.go % 5 && Q.go < 4 ? 1 : 0.35); if (Q.over) { soup = null; E.shot = null; E.cut(); clean(); talk(Q.won ? 'act_win' : 'act_lose'); return; }
    if (P['Escape'] && !Q.mine.length) { soup = null; E.shot = null; E.cut(); clean(); talk('fair_later'); return; } if (P['KeyE'] || P['Space'] || P['Enter'] || I.clicks.length) { clean(); const n = Q.press(); if (n !== null) tone([196, 392, 587][n], 0.5, 'triangle', 0.07, 1); }
  }
  /** a drum a long way off, or rain */
  function weather(dt: number) {
    const E = era!; if (E instanceof Fair && E.drumming > 0) { beat -= dt; if (beat <= 0) { beat = 0.56; tone(74, 0.34, 'sine', 0.22 * E.drumming, 0.6); noise(0.09, 0.1 * E.drumming, 240, 0.8, 'lowpass'); } } if (E instanceof Launch && E.raining > 0) { beat -= dt; if (beat <= 0) { beat = 0.9; noise(1.5, 0.05 * E.raining, 1900, 0.4, 'bandpass', 0, 0.8); } }
  }
  function eraStep(dt: number) {
    weather(dt); if (soup && !dlg && !paused) { cook(dt); return; } if (era instanceof Launch) era.talking(dlg?.scene.id ?? null);
    const E = era!, P = D.Input.pressed; const metKeeper = !!F()[MET[E.id]];
    if (crane >= 0) { crane += dt; E.walk(dt, false); if (crane > 5 || (crane > 0.6 && (P['Space'] || P['KeyE'] || P['Enter'] || P['Escape'] || D.Input.clicks.length))) { crane = -1; E.shot = null; E.cut(); clean(); if (!F()['been_' + E.id]) { F()['been_' + E.id] = true; queue.push(E.arrive); } } return; }
    E.ready2 = !!E.act && metKeeper && (!lastOne() || !!F().keeperOffer); if (dlg && dlg.scene.id === E.finale) { if (dlg.i !== noonI) { noonI = dlg.i; E.noon(noonI + 1); if (noonI === 1 && (E.id === 'fair' || E.id === 'launch')) D.audio.musicSet(null); if (E.id === 'festival' && noonI === 0) { [0, 0.4, 0.8, 1.2].forEach((d) => tone(330, 1.8, 'triangle', 0.07, 1, d)); } if (noonI === 2 && (E.id === 'festival' || E.id === 'coral')) { D.audio.musicSet(null); noise(9, 0.1, 420, 0.5, 'lowpass', 0, 1.4); } } }
    const free = !dlg && !paused && !onWipe; if (free && queue.length) { talk(queue.shift()!); return; } const u = E.walk(dt, free, dlg ? dlg.scene.who ?? E.folk.find((f) => dlg!.scene.id.endsWith(f.id))?.id ?? null : null); if (!u) return;
    if (u === 'home') { cut(() => toBeam(), true); return; } if (u === 'noon') { talk(E.finale); return; } if (u === 'keeper' && E.act && metKeeper && lastOne()) { talk('keeper_offer'); return; } talk(E.sceneFor(u, F()));
  }
  const WHO: Record<EraId, [string, string, string]> = { festival: ['There’s a man by the fountain, mending a lamp', 'The man with the lamp has got up', 'It’s nearly noon'], coral: ['There’s a man under a bell of air', 'The man with the drawings has got up', 'It’s nearly the turn of the tide'], fair: ['There’s a man having tea with some crabs', 'The man with the tea has got up', 'It’s nearly four o’clock'], launch: ['There’s a man at the edge of the grass', 'The man at the edge has turned round', 'There’s weather coming'] };
  const errand = () => { const E = era!, W = WHO[E.id]; return !E.act ? 'One day lets you do one thing' : !F()[MET[E.id]] ? W[0] : !E.ready2 ? W[1] : W[2]; };

  // ---------------------------------------------------------------- turning it
  function turn() {
    if (!plan) return; const word = cleanNote(pen); game.save(true); let kept = false; try { kept = setAside(localStorage, s); } catch { /* no storage at all */ }
    if (!kept) { panel = null; held = 0; say('There’s no room to keep who you were', 'Nothing has been turned. Free some storage in this browser first', 6); return; }
    skip = s.refraction.turned > 0; mode = 'turn'; panel = null; turnT = 0; sung = -1; pen = word; D.audio.musicSet(null); lens!.shot = lens!.atWindow; clean();
  }
  function turnStep(dt: number) {
    const L = lens!, I = D.Input; turnT += dt; L.walk(dt, false); if (skip && (I.pressed['Space'] || I.pressed['Escape'] || I.pressed['Enter'] || I.pressed['KeyE'] || I.clicks.length)) { login(); return; }
    const i = Math.floor((turnT - 2) / 1.65); if (i !== sung && i >= 0 && i < 13) { sung = i; L.pick(i); const A = ARRANGEMENTS[SUNG[i]] ?? ARRANGEMENTS.nexus, sc = D.audio.SCALES[A.scale], n0 = LEITMOTIF[i % LEITMOTIF.length], n1 = LEITMOTIF[(i + 1) % LEITMOTIF.length]; [n0, n1].forEach((n, k) => tone(D.audio.midi(A.root + sc[n.d % sc.length] + 12), 1.6, A.wave, 0.06, 1, k * 0.7, A.filt * 1.4)); }
    if (turnT > 24 && turnT - dt <= 24) { noise(10, 0.12, 200, 0.5, 'bandpass', 0, 6); L.shot = { pos: L.atWindow.pos.clone().setZ(3.4).setY(2.5), look: L.gem.position.clone(), fov: 36, k: 0.6 }; L.pick(-1); } if (turnT > TURN_T) login();
  }
  function login() {
    const p = plan!, word = pen, was = s, next = newFacet(s, p, Date.now(), { note: word, hang: hung }); void was; game.replaceState(next); s = game.state; drop(); showGL(false); mode = 'login'; loginT = 0; typed = 0; clean();
    lines = s.refraction.ending ? ['DIVER.'] : ['> CONNECTION LOST', '> . . .', '> CONNECTION RESTORED', '', '> WELCOME BACK, DIVER.', `> SESSION ${String(s.odyssey.session).padStart(4, '0')} RESTORED.`, '> LAST WORDS ON RECORD:', word ? `  “${word}”` : '  [NONE LEFT]', '', '> WAKE UP.']; slip = 0; if (p.anomaly === 'typo' && lines.length > 4 && !s.refraction.anomalies.includes('typo')) { s.refraction.anomalies.push('typo'); lines[4] = '> WLECOME BACK, DIVER.'; slip = 1; } D.audio.SFX.crack();
  }
  /** the login makes a typing mistake, and corrects it (once in a save) */
  let slip = 0;
  function loginStep(dt: number) {
    loginT += dt; if (loginT < 1.4) return; if (slip) { const at = lines.slice(0, 4).join('\n').length + 1, end = at + lines[4].length; if (slip === 1 && typed >= end) { slip = 2; } if (slip >= 2) { slip += dt; if (slip > 2.7) { typed -= dt * 22; if (typed <= at + 3) { typed = at + 3; lines[4] = '> WELCOME BACK, DIVER.'; slip = 0; } } return; } } const total = lines.join('\n').length, was = typed; typed = Math.min(total, typed + dt * 34); if (Math.floor(typed) !== Math.floor(was) && (chime -= dt) <= 0) { chime = 0.045; tone(1400 + Math.random() * 300, 0.03, 'square', 0.02, 0.8); } if (was === 0) mood('login');
    const go = D.Input.pressed['Enter'] || D.Input.pressed['Space'] || D.Input.pressed['KeyE'] || D.Input.clicks.length; if (go && typed < total) { typed = total; clean(); } else if (typed >= total && (go || loginT > 16)) { clean(); game.travel('nexus3d', { facet: true }, { kind: 'fold', fromCol: '#0a3a4a', toCol: '#2a1a3a', world: 'nexus', dur: 3.2, page: 'ocean', forms: ['fish', 'diver'], rim: '#fff1c8' }); }
  }

  // ---------------------------------------------------------------- what is written over it all
  const ui = () => D.util, shade = (x: string, X: number, y: number, z: number, c = PALE, al: CanvasTextAlign = 'center', f = ui().FONT_U, w = 600) => { const { ctx } = D; ctx.save(); ctx.shadowColor = 'rgba(8,8,14,0.95)'; ctx.shadowBlur = 8; D.ui.txt(x, X, y, z, c, al, f, w); ctx.restore(); };
  const keys = (x: string) => shade(x, D.V.w / 2, D.V.h - 22, 13, 'rgba(244,238,224,0.86)');
  function plate(w: number, h: number) { const { ctx, V } = D, x = V.w / 2 - w / 2, y = Math.max(8, V.h / 2 - h / 2); ctx.fillStyle = 'rgba(8,8,14,0.55)'; ctx.fillRect(0, 0, V.w, V.h); ctx.save(); ctx.shadowColor = '#000'; ctx.shadowBlur = 30; ctx.fillStyle = IRON; D.ui.rr(x, y, w, h, 6); ctx.fill(); ctx.restore(); ctx.strokeStyle = '#8a7040'; ctx.lineWidth = 2; D.ui.rr(x + 7, y + 7, w - 14, h - 14, 3); ctx.stroke(); return { x, y }; }
  function btn(x: number, y: number, w: number, label: string, main = false) { const { ctx } = D; ctx.fillStyle = main ? '#a87a30' : '#363b4a'; D.ui.rr(x, y, w, 42, 6); ctx.fill(); return D.ui.button(x, y, w, 42, label, { size: 15, primary: main }); }
  function banner(dt: number) { if (!note) return; note.t += dt; if (note.t > note.d) { note = null; return; } const { ctx, V } = D; ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, note.t * 2, (note.d - note.t) * 2)); if (note.a) shade(note.a, V.w / 2, V.h * 0.24, Math.min(40, V.w / 18), GOLD, 'center', ui().FONT_T, 700); if (note.b) shade(note.b, V.w / 2, V.h * 0.24 + 38, 17); ctx.restore(); }
  function label(p: { x: number; y: number } | null, q: { label: string; verb: string } | null) { if (!p || !q) return; const y = Math.max(70, p.y); shade(q.label, p.x, y - 12, 19, PALE, 'center', ui().FONT_T, 700); shade(`E  ${q.verb}`, p.x, y + 12, 14, GOLD, 'center', ui().FONT_U, 700); }
  function wrapped(x: string, X: number, y: number, w: number, z: number, c: string, lh = 1.36) { const { ctx } = D; ctx.font = `500 ${z}px ${ui().FONT_U}`; let l = '', n = 0; for (const k of x.split(' ')) { if (l && ctx.measureText(l + ' ' + k).width > w) { D.ui.txt(l, X, y + n * z * lh, z, c, 'left', ui().FONT_U, 500); n++; l = k; } else l = l ? l + ' ' + k : k; } D.ui.txt(l, X, y + n * z * lh, z, c, 'left', ui().FONT_U, 500); return y + (n + 1) * z * lh; }
  function drawSheet() {
    const { V, Input: I } = D, P = I.pressed, p = plan!, q = sheet(s, p), w = Math.min(960, V.w - 24), h = Math.min(640, V.h - 16), { x, y } = plate(w, h), T = ui().FONT_T, fr = FRAMES[p.frame], cw = (w - 88) / 3; D.ui.txt(fr.name, x + 32, y + 40, 28, GOLD, 'left', T, 700); D.ui.txt(fr.aim, x + 32, y + 68, 15.5, PALE, 'left', ui().FONT_U, 600);
    ([['You keep', q.keep], ['You half keep', q.half], ['You lose', q.lose]] as [string, string[]][]).forEach(([a, l], i) => { const X = x + 32 + i * (cw + 12); D.ui.txt(a, X, y + 104, 18, GOLD, 'left', T, 700); let Y = y + 130; for (const k of l) Y = wrapped(k, X, Y, cw - 6, 13.5, PALE, 1.3) + 3; });
    let Y = y + 338; const vb = VERBS[q.gives]; D.ui.txt('It gives you', x + 32, Y, 16, GOLD, 'left', T, 700); D.ui.txt(`${vb.name}: ${vb.text}`, x + 162, Y, 15, PALE, 'left', ui().FONT_U, 600); Y += 25; D.ui.txt('It takes', x + 32, Y, 16, GOLD, 'left', T, 700); D.ui.txt(q.takes ? MISSING[q.takes].is : 'something from the streets. It won’t say which', x + 162, Y, 15, PALE, 'left', ui().FONT_U, 600); Y += 25; D.ui.txt('It changes', x + 32, Y, 16, GOLD, 'left', T, 700); for (const m of p.muts) { D.ui.txt(MUT[m].text, x + 162, Y, 14, PALE, 'left', ui().FONT_U, 500); Y += 20; } Y += 12;
    const own = owned(s); D.ui.txt(own.length ? 'Three iron hooks. Whatever hangs there comes with you.' : 'Three iron hooks. You’ve nothing to hang on them, yet.', x + 32, Y, 14.5, GOLD, 'left', ui().FONT_U, 600); Y += 14; if (own.length) { if (P['ArrowRight']) hookSel = (hookSel + 1) % own.length; if (P['ArrowLeft']) hookSel = (hookSel + own.length - 1) % own.length; const bw = Math.min(170, (w - 64) / Math.min(5, own.length) - 6); own.forEach((k, i) => { const X = x + 32 + (i % 5) * (bw + 6), yy = Y + Math.floor(i / 5) * 32, on = hung.includes(k), { ctx } = D; ctx.fillStyle = on ? '#7a5a24' : '#272b36'; D.ui.rr(X, yy, bw, 27, 5); ctx.fill(); if (i === hookSel) { ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke(); } D.ui.txt(HEIRLOOMS[k].name, X + bw / 2, yy + 14, 12.5, PALE, 'center', ui().FONT_U, 600); const hot = I.mx > X && I.mx < X + bw && I.my > yy && I.my < yy + 27; if (hot) hookSel = i; if ((hot && I.clicks.length) || (i === hookSel && P['Space'])) { I.clicks.length = 0; if (on) hung = hung.filter((z) => z !== k); else if (hung.length < HANG) hung.push(k); else say('', 'Three hooks. That’s all of them'); } }); const k = own[Math.min(hookSel, own.length - 1)]; D.ui.txt(HEIRLOOMS[k].does, x + 32, Y + Math.ceil(own.length / 5) * 32 + 12, 13, 'rgba(244,238,224,0.75)', 'left', ui().FONT_U, 500); }
    const by = y + h - 60; if (btn(x + w - 348, by, 150, 'Not this one') || P['Escape']) { panel = null; clean(); } else if (btn(x + w - 184, by, 150, 'Go on', true) || P['Enter']) { panel = 'pen'; clean(); } if (own.length) D.ui.txt('Arrows and Space hang things', x + 32, by + 22, 12.5, 'rgba(244,238,224,0.6)', 'left', ui().FONT_U, 500);
  }
  function drawPen() {
    const { V, ctx } = D, w = Math.min(720, V.w - 30), h = 270, { x, y } = plate(w, h); D.ui.txt('Leave a word for whoever wakes up.', V.w / 2, y + 48, 25, GOLD, 'center', ui().FONT_T, 700); D.ui.txt('Or leave it blank. People have.', V.w / 2, y + 78, 14.5, PALE, 'center', ui().FONT_U, 500); ctx.fillStyle = '#ece0c4'; ctx.fillRect(x + 36, y + 102, w - 72, 56); let z = 23; ctx.font = `italic 500 ${z}px ${ui().FONT_T}`; const m = ctx.measureText(pen).width; if (m > w - 110) z *= (w - 110) / m; D.ui.txt(pen + (Math.floor(t * 2) % 2 ? '|' : ' '), x + 54, y + 131, z, '#28304e', 'left', ui().FONT_T, 500); D.ui.txt(`${pen.length} of ${NOTE}`, x + w - 38, y + 174, 12, 'rgba(244,238,224,0.6)', 'right', ui().FONT_U, 500);
    if (btn(x + w - 348, y + h - 60, 150, 'Back')) { panel = 'sheet'; clean(); } else if (btn(x + w - 184, y + h - 60, 150, 'That’s it', true)) { panel = 'hold'; held = 0; clean(); }
  }
  const onKey = (e: KeyboardEvent) => { if (panel !== 'pen' || mode !== 'window') return; e.preventDefault(); e.stopImmediatePropagation(); if (e.key === 'Backspace') pen = pen.slice(0, -1); else if (e.key === 'Enter') { panel = 'hold'; held = 0; clean(); } else if (e.key === 'Escape') { panel = 'sheet'; clean(); } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && pen.length < NOTE) { pen += e.key; tone(900 + Math.random() * 200, 0.03, 'triangle', 0.02, 0.8); } };
  function drawPause() { const { V } = D, rows: [string, string][] = mode === 'stair' ? [['W  S', 'up and down'], ['A  D', 'look round'], ['Shift', 'hurry']] : mode === 'beam' ? [['A  D', 'turn the beam'], ['W  S', 'further, nearer'], ['E', 'step into the light, once it has set'], ['Q', 'back from the wheel']] : [['W A S D', 'walk'], ['Arrows, or drag', 'look round'], ['E', 'use what’s near'], ['Space', 'jump'], ['Shift', 'hurry']], w = 520, h = 170 + rows.length * 28, { x, y } = plate(w, h); D.ui.txt('Hold still', V.w / 2, y + 44, 28, GOLD, 'center', ui().FONT_T, 700); rows.forEach(([a, b], i) => { D.ui.txt(a, x + 200, y + 88 + i * 28, 14.5, GOLD, 'right', ui().FONT_U, 700); D.ui.txt(b, x + 220, y + 88 + i * 28, 14.5, PALE, 'left', ui().FONT_U, 500); }); if (btn(x + 34, y + h - 62, 140, 'Settings')) { clean(); game.openSettings(); } if (btn(x + 190, y + h - 62, 140, 'To the square')) { clean(); paused = false; leave(); return; } if (btn(x + 346, y + h - 62, 140, 'Carry on', true)) { paused = false; clean(); } }

  function draw(dt: number) {
    const { ctx, V } = D, r = getGL().renderer; if (mode === 'load' && load) { load.frames++; clear2D(ctx); D.setView(); const g = prism && !!load.what === false; ctx.fillStyle = g ? GOLD : '#0b0a14'; ctx.fillRect(0, 0, V.w, V.h); ctx.textBaseline = 'middle'; if (load.what) { ctx.globalAlpha = Math.min(1, load.t * 1.6); D.ui.txt(load.what, V.w / 2, V.h / 2, 28, GOLD, 'center', ui().FONT_T, 700); ctx.globalAlpha = 1; } return; }
    if (mode === 'login') { clear2D(ctx); D.setView(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, V.w, V.h); ctx.fillStyle = 'rgba(207,233,216,0.03)'; for (let y = 0; y < V.h; y += 3) ctx.fillRect(0, y, V.w, 1); ctx.font = `400 19px ${FONT_M}`; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = TERM; ctx.shadowColor = TERM; ctx.shadowBlur = 7; let n = Math.floor(typed); lines.forEach((l, i) => { if (n <= 0) return; ctx.fillText(l.slice(0, n), Math.max(20, V.w / 2 - 380), V.h * 0.24 + i * 30, V.w - 40); n -= l.length + 1; }); ctx.shadowBlur = 0; return; }
    const a = fit(), talking = !!dlg, d = paused ? 0 : dt; showGL(true);
    if (mode === 'stair' && stair) { stair.update(d, t, { aspect: a, talk: talking && dlg!.line?.s === 'wren' }); r.render(stair.scene, stair.cam); } else if (lens) { const k = Math.min(1, turnT / 30); if (mode === 'turn') lens.gem.rotation.y += d * k * 6; lens.tick(d, t, r, { calm: red(), hot: mode === 'turn' ? k : panel === 'hold' ? held / HOLD * 0.4 : 0, spin: mode === 'turn' && !red() ? turnT * turnT * 0.02 : 0 }); lens.look(d, a); r.render(lens.scene, lens.eye3); } else if (roofs) { roofs.update(d, t, a, Math.max(0, Math.min(1, step))); r.render(roofs.scene, roofs.cam); } else if (era) { era.tick(d, t, era.eye3); era.look(d, a); const sm = r.shadowMap.enabled; r.shadowMap.enabled = !low(); r.shadowMap.autoUpdate = true; r.shadowMap.needsUpdate = true; r.render(era.scene, era.eye3); r.shadowMap.enabled = sm; }
    clear2D(ctx); D.setView(); ctx.textBaseline = 'middle'; if (era) { const g = ctx.createRadialGradient(V.w / 2, V.h / 2, V.h * 0.42, V.w / 2, V.h / 2, V.w * 0.72); g.addColorStop(0, 'rgba(120,70,20,0)'); g.addColorStop(1, 'rgba(90,48,14,0.34)'); ctx.fillStyle = g; ctx.fillRect(0, 0, V.w, V.h); }
    if (dlg) { if (drawDialogue(D, s, dlg, t) === 'done') hushed(); else flush(); } else if (paused) drawPause(); else hudOf();
    if (!dlg && !panel && !paused) banner(dt); if (mode === 'turn') { const k = Math.max(0, Math.min(1, (turnT - 31.5) / 1.5)), b = Math.max(0, Math.min(1, (turnT - 34.5) / 1.6)); if (k > 0) { ctx.fillStyle = `rgba(250,246,236,${k})`; ctx.fillRect(0, 0, V.w, V.h); } if (b > 0) { ctx.fillStyle = `rgba(4,10,16,${b})`; ctx.fillRect(0, 0, V.w, V.h); } }
    if (onWipe || wipe > 0) { const k = Math.min(1, wipe); if (prism) drawPrism(ctx, V.w, V.h, k); else { ctx.fillStyle = `rgba(11,10,20,${k})`; ctx.fillRect(0, 0, V.w, V.h); } }
  }
  function hudOf() {
    const { V, ctx } = D; if (mode === 'stair' && stair) {
      const { i, flat } = stair.landing, foot = stair.m < 2.6; if (foot) { shade('E  Wren' + (F().lensSeen ? '      F  straight up' : '') + '      Q  out to the square', V.w / 2, V.h - 50, 15, GOLD, 'center', ui().FONT_U, 700); }
      else if (i === 12 && stair.helmet && mayEnd(s)) { shade('A helmet. It’s your size', V.w / 2, V.h - 98, 25, GOLD, 'center', ui().FONT_T, 700); shade('E  pick it up', V.w / 2, V.h - 68, 15.5, GOLD, 'center', ui().FONT_U, 700); }
      else if (flat && i < 14) { const p = i < stair.lit && i < 12 ? PANES[i] : null; if (p) { shade(p.title, V.w / 2, V.h - 98, 25, GOLD, 'center', ui().FONT_T, 700); shade(p.line, V.w / 2, V.h - 68, 15.5); } else if (i === 12) shade(s.refraction.turned ? 'Clear glass, and somebody’s breath on it.' : 'A frame with no picture in it. It’s your height.', V.w / 2, V.h - 68, 15.5); else if (i === 13) shade('No window here. The wall’s slightly warm.', V.w / 2, V.h - 68, 15.5); } keys('W  climb    ·    S  down    ·    A D  look round    ·    Shift  hurry');
    } else if (mode === 'lens' && lens) { if (lens.near) label(lens.screen(lens.near), lens.near); }
    else if (mode === 'window' && lens) {
      if (panel === 'sheet') { drawSheet(); return; } if (panel === 'pen') { drawPen(); return; } if (panel === 'hold') { shade('Hold E to turn it', V.w / 2, V.h * 0.8, 24, GOLD, 'center', ui().FONT_T, 700); const w = 320; ctx.fillStyle = 'rgba(12,12,18,0.8)'; ctx.fillRect(V.w / 2 - w / 2, V.h * 0.8 + 26, w, 8); ctx.fillStyle = GOLD; ctx.fillRect(V.w / 2 - w / 2, V.h * 0.8 + 26, (w * held) / HOLD, 8); keys('Let go and it stops    ·    Esc  back'); return; }
      ctx.fillStyle = D.ui.grad(0, V.h - 130, 0, V.h, [[0, 'rgba(8,8,14,0)'], [0.4, 'rgba(8,8,14,0.72)'], [1, 'rgba(8,8,14,0.88)']]); ctx.fillRect(0, V.h - 130, V.w, 130); const o = lens.offer(pane); if (pane === 13) { if (noT > 0) shade('No.', V.w / 2, V.h - 70, 26, PALE, 'center', ui().FONT_T, 700); } else if (o) { shade(FRAMES[o.frame].name + '. ' + VERBS[o.verb].name, V.w / 2, V.h - 84, 23, GOLD, 'center', ui().FONT_T, 700); shade(FRAMES[o.frame].how, V.w / 2, V.h - 56, 15.5); } else shade(WAYS[pane].say, V.w / 2, V.h - 68, 16.5); keys(o ? '←  →  look along    ·    E  read what it costs    ·    Q  step back' : '←  →  look along    ·    Q  step back');
    } else if (mode === 'credits') drawCredits(); else if (mode === 'turn') { if (skip) keys('Space  on'); }
    else if (mode === 'beam' && roofs) {
      if (roofs.showing || step >= 0) return; const c = roofs.caught, h = roofs.hint(); if (c) { shade(c.what, V.w / 2, 60, 24, GOLD, 'center', ui().FONT_T, 700); shade(s.refraction.eras[c.era] ? 'You’ve been. That day is as you left it' : roofs.hold >= 2 ? 'E  step into it' : 'Hold it there', V.w / 2, 92, 16, PALE, 'center', ui().FONT_U, 700); } else if (h) shade(h.side ? (h.side < 0 ? '←  something catches the light, that way' : 'something catches the light, that way  →') : roofs.far < h.r.far ? 'It’s further out' : 'It’s nearer in', V.w / 2, 60, 16.5); keys('A D  turn the beam    ·    W S  further, nearer    ·    Q  back from the wheel');
    } else if (mode === 'era' && era && soup && !dlg && !paused) { soup.draw(D); keys('E or a click, when the needle is on the red');
    } else if (mode === 'era' && era) { if (crane >= 0 || dlg) return; if (era.near) label(era.screen(era.near), era.near); if (!note) shade(errand(), V.w / 2, 30, 15.5, '#fff2d0', 'center', ui().FONT_U, 700); }
  }

  const realm: Realm & { debug: unknown } = {
    id: 'refraction', dim: '3d', world: 'refraction',
    enter(state) { s = state; t = last = 0; drop(); dlg = null; queue = []; paused = false; panel = null; onWipe = null; wipe = 0; note = null; pen = ''; plan = null; step = -1; lastAt = 0; document.title = 'Deepmaw: Odyssey — The Refraction'; s.odyssey.chapter = Math.max(s.odyssey.chapter, 13); addEventListener('keydown', onKey, true); toStair(); },
    update(dt) {
      t += dt; if (dlg) { dlg.tick(dt); flush(); const I = D.Input; if (!dlg.choosing && (I.clicks.length || I.pressed['Space'] || I.pressed['Enter'] || I.pressed['KeyE'])) { clean(); dlg.advance(); flush(); if (dlg.done) hushed(); } }
      if (onWipe) { wipe += dt * (prism ? 0.9 : 3.2); if (wipe >= 1.05) { const f = onWipe; onWipe = null; wipe = 1; f(); } } else if (mode !== 'load') wipe = Math.max(0, wipe - dt * (prism ? 1.1 : 2.4));
      if (mode === 'load' && load) { const L = load; L.t += dt; if (L.frames >= 2 && !L.made) { L.made = true; L.make().then(() => { L.ready = true; }, () => { L.ready = true; }); } if (L.made && (L.ready || L.t > 15) && L.t > 0.5) { load = null; clean(); L.then(); } return; }
      if (mode === 'login') { loginStep(dt); return; } if (mode === 'turn') { turnStep(dt); return; } if (!dlg && !panel && mode !== 'window' && mode !== 'credits' && !onWipe && !(mode === 'era' && crane >= 0) && !(mode === 'beam' && (roofs?.showing || step >= 0)) && D.hit('pause')) { paused = !paused; clean(); } if (paused) return;
      if (mode === 'stair') stairStep(dt); else if (mode === 'lens') lensStep(dt); else if (mode === 'window') windowStep(dt); else if (mode === 'beam') beamStep(dt); else if (mode === 'era') eraStep(dt); else if (mode === 'credits' && roofs && !onWipe) creditsStep(dt);
    },
    render() { const dt = Math.min(0.1, Math.max(1 / 240, t - last)); last = t; draw(dt); },
    exit(): RealmResult { removeEventListener('keydown', onKey, true); drop(); dlg = null; load = null; panel = null; showGL(false); return {}; },
    get capturesText() { return panel === 'pen'; }, get panelOpen() { return !!panel; }, get holdToasts() { return mode === 'load' || mode === 'turn' || mode === 'login'; }, debug: null,
  };
  realm.debug = { get soup() { return soup; }, get mode() { return mode; }, get plans() { return plans; }, get stair() { return stair; }, get lens() { return lens; }, get roofs() { return roofs; }, get era() { return era; }, get dlg() { return dlg; }, get panel() { return panel; }, get crane() { return crane; }, get queue() { return queue; }, get wiping() { return !!onWipe || wipe > 0; }, get lines() { return lines; }, get turnT() { return turnT; }, set turnT(x: number) { turnT = x; }, get pane() { return pane; }, get calls() { return getGL().renderer.info.render.calls; }, toStair, toLens, toBeam, toEra, toWindow, talk, cut };
  return realm;
}
