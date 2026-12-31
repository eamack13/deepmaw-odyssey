import { WAIT_SCENES } from '../../story/waiting';
import { DARK_SCENES, LIGHT_OUT, SEA_AWAY, mayDark } from '../../story/darkHour';
import { ROOM_STAGE } from './waitingRoom';
import { ArchiveRoom } from './archiveRoom';
import { Sitting } from './sitting';
import { maySit } from '../../story/sitting';
import { DARK, EveningStage, STAGES } from './eveningStage';
import { dueEvening, notTonight, spent, type Who } from '../../story/evenings';
import { clear2D, getGL, showGL, sizeGL } from '../../engine/gl';
import { reachedNow } from '../../refraction/newFacet';
import { on } from '../../refraction/mutators';
// The Nexus, always in 3D (owner's direction, 2026-11-28): the Lighthouse Plaza of Vey.
// Third-person (docs/design.md §12): WASD walks relative to the camera; arrow keys spin and tilt the camera;
// click-and-drag also turns it (optional); Space jumps; click the ground to walk there; click or E to interact.
import * as THREE from 'three';
import type { Game } from '../../engine/game';
import type { Realm, RealmResult } from '../../engine/realm';
import { flashOf, shakeOf } from '../../engine/settings';
import { Hints } from '../../engine/hints';
import type { CharId, GameState } from '../../state/gamestate';
import { TRAIT_KEYS } from '../../state/gamestate';
import { HERE, setCity, CITY } from './places';
import { free as unwedge } from './look/free';
import { VeyPlaza } from './vey/city';
import { CARD, FRAME, skin, type Rect } from './vey/skin';
import { hud as topLine, head, lampRoom, menu, plate, type LampView, type Row } from './vey/screens';
import { Home } from './vey/home';
import type { RideShot } from './vey/rides';
import { been, beenKey, chart, type Door } from './vey/chart';
import { Plaza, GROUND_Y, NOTES, KEYS, type Spot } from './plaza';
import { auditFloors, walkable } from './floorAudit';
import { RUN, WALK, Walker, inside, type Solid } from './own/walk';
import { FollowCam, LEVEL } from './own/follow';
import type { Scene } from '../../story/dialogue';
import { CLUES, MYSTERY_QUESTION, THEORY_AT, cluesFound, canAskWren } from '../../systems/mystery';
import { SCENES } from './nexus2d';
import { DialogueRunner, applyEffects, questName } from '../../story/dialogue';
import { portraitOf } from './personPortrait';
import { drawDialogue } from '../../story/dialogueView';
import { MARKET, JAR_LINES } from '../../story/market';
import { clearOf, placeSign, type Rect as SignBox } from './signs';
import { CHARS, relName } from '../../story/characters';
import { levelOf } from '../../systems/account';
import { Aims } from './aims';
import { Oddities, drawPaper, inkButton } from './tidings';
import { GOSSIP } from '../../refraction/gossip';
import { canKindle, doorsLit, nextLamp, pooled, worldLight, LAMPS } from '../../systems/light';
import { asked, guests, pickKnow, toAsk } from '../../story/facets';
import { TABLE } from './after';
import { LORE, LORE_BY_ID, relicLoreId } from '../../lore/entries';
import { LedgerRoom } from './ledger';
import { dustOf, kind, stepOf } from './look/dust';
import { DUST_SCENES, dustScene } from './look/dusted';
import { paintSpec, portraitCanvas, exportPortraitPNG } from '../../portrait/portrait';
import { portraitSpec, describePortrait } from '../../portrait/spec';
import { ODYSSEY_MOODS } from '../../engine/music';
import { accountPanel } from './accountPanel';
import { collectionsPanel, openPostOffice, wardrobePanel } from './wardrobePanel';
import { gothicPanel, titleCard, typeText, FONT_G, FONT_M } from './ui';
import { ROMAN } from './draw';

/** true: worlds after Skyward are locked doors, whatever the lamps say. Off since the worlds behind them were finished (decision 184) */
export const FIRST_RELEASE = false;
type Panel = null | 'lamp' | 'studio' | 'archive' | 'menu' | 'mystery' | 'account' | 'wardrobe' | 'collections' | 'market' | 'fold' | 'paper' | 'map';
const QUEST_SPOT: Record<string, string> = { q_wren: 'wren', q_painter: 'studio', q_lamp: 'wren', q_sky: 'skystair', q_fly: 'skystair', q_defend: 'skystair', q_race: 'skystair', q_lamp2: 'wren', q_lamp3: 'wren', q_well: 'well', q_lamp4: 'wren', q_mercy: 'irongate', q_lamp6: 'wren', q_roots: 'well', q_terms: 'studio', q_lamp7: 'wren', q_iron: 'irongate', q_lamp5: 'wren', q_drain: 'drain', q_under: 'drain', q_lamp8: 'wren' };
const AFTER_LAMP = ['', 'wren_after_lamp', 'wren_after_lamp2', 'wren_after_lamp3', 'wren_after_lamp4', 'wren_after_lamp5'];
const BRASS = '#c9a24a', PARCH = '#f1e6d0', CANDLE = '#ffb35a';

export function nexusPlazaRealm(game: Game): Realm & { debug: unknown } {
  const D = skin(game.deep), late = () => CITY === 'new';
  let s: GameState = game.state;
  let plaza: Plaza | null = null;
  let body: Walker | null = null;
  const B = () => body ??= new Walker(P3().world);
  const cam = new FollowCam();
  let aimAt: THREE.Vector3 | null = null, blockedT = 0;
  const runs = () => !!s.odyssey.flags.alwaysRun;
  /** talking: he steps up (or back) to a comfortable distance, and turns to them */
  function closeUp(dt: number) { const who = dlg?.scene.who, sp = who && !eve.on && !P3().supper ? P3().spots.find((q) => q.id === who && q.kind === 'npc') : null; if (!sp) { B().halt(); return; } const o = who === 'brine' ? P3().brine.group.position : sp.pos, dx = o.x - P.x, dz = o.z - P.z, d = Math.hypot(dx, dz) || 1, off = who === 'brine' ? 0 : d < 1.45 ? d - 1.6 : d > 2.3 && d < 6 ? d - 2.1 : 0; B().step(dt, off > 0 ? dx / d : off < 0 ? -dx / d : 0, off > 0 ? dz / d : off < 0 ? -dz / d : 0, false, 2.2); if (off <= 0) { let h = Math.atan2(dx, dz) - P.heading; while (h > Math.PI) h -= Math.PI * 2; while (h < -Math.PI) h += Math.PI * 2; P.heading += h * (1 - Math.exp(-dt * 9)); } }
  // P is the test/debug view of the Diver: setting x or z teleports (onto the highest floor there)
  const P = {
    get x() { return B().x; }, set x(v: number) { B().place(v, B().z); },
    get z() { return B().z; }, set z(v: number) { B().place(B().x, v); },
    get y() { return B().y; },
    get heading() { return B().heading; }, set heading(v: number) { B().heading = v; },
    get walk() { return B().walk; }, get moving() { return B().moving; }, set moving(v: boolean) { B().moving = v; },
    get grounded() { return B().grounded; },
    get target() { return aimAt; }, set target(v: THREE.Vector3 | null) { aimAt = v; blockedT = 0; this.far = !!v && Math.hypot(v.x - B().x, v.z - B().z) > 9; }, pending: null as string | null,
    /** a click a good way off is run to */ far: false,
  };
  let recoveries = 0;
  let lastDrag = false, pendingClicks: { x: number; y: number }[] = [];
  const onDown = (e: PointerEvent) => { if (e.button === 0) { cam.down(e.clientX, e.clientY); lastDrag = false; } };
  const onMove = (e: PointerEvent) => cam.move(e.clientX, e.clientY);
  const onUp = () => { if (cam.up()) lastDrag = true; };
  /** scroll zooms; a trackpad pinch arrives as ctrl+wheel, which must not zoom the page */
  const onWheel = (e: WheelEvent) => { if (e.ctrlKey) e.preventDefault(); cam.zoom(e.deltaY * (e.ctrlKey ? 0.05 : 0.01)); };
  /** Tab opens the map, and shuts it */
  let tab = false; const onKey = (e: KeyboardEvent) => { if (e.code !== 'Tab' || !late() || document.getElementById('overlay')?.childElementCount) return; e.preventDefault(); if (!e.repeat) tab = true; };
  const keyCount = () => KEYS.filter((k) => s.odyssey.flags['key_' + k.id]).length;
  const readNotes = () => new Set(NOTES.filter((n) => s.odyssey.flags['read_' + n.id]).map((n) => n.id));
  let stepDist = 0;
  // district soundscapes (docs/research/hub-design.md rule 5): a sound landmark per district, fading in within ~25 m
  const AMB = { market: 0, harbour: 2, bell: 5, archive: 0, chimes: 1 };
  function ambience(dt: number) {
    const near = (x: number, z: number, r = 25) => Math.max(0, 1 - Math.hypot(P.x - x, P.z - z) / r);
    const A = D.audio, H = HERE.sounds, mk = near(...H.market), hb = Math.max(near(...H.harbour), near(...H.harbour2)), ar = near(...H.archive), sr = near(...H.row);
    if (mk > 0 && (AMB.market -= dt) <= 0) { AMB.market = 0.18 + Math.random() * 0.4; A.noise(0.1 + Math.random() * 0.12, 0.014 * mk, 700 + Math.random() * 900, 1.4, 'bandpass'); if (Math.random() < 0.08) A.tone(A.midi(86 + Math.floor(Math.random() * 5)), 0.08, 'triangle', 0.02 * mk, 0, 0); }
    if (hb > 0 && (AMB.harbour -= dt) <= 0) { AMB.harbour = 2 + Math.random() * 3; A.tone(A.midi(40 + Math.floor(Math.random() * 4)), 0.6, 'triangle', 0.025 * hb, -14, 0); A.noise(0.5, 0.012 * hb, 300, 0.7, 'lowpass'); }
    if (hb > 0 && (AMB.bell -= dt) <= 0) { AMB.bell = 6 + Math.random() * 4; A.tone(A.midi(69), 1.8, 'sine', 0.035 * hb, 0, 0); A.tone(A.midi(76), 1.2, 'sine', 0.012 * hb, 0, 0.02); }
    if (ar > 0 && (AMB.archive -= dt) <= 0) { AMB.archive = 1; A.noise(0.025, 0.03 * ar, Math.random() < 0.5 ? 3200 : 2400, 2, 'bandpass'); }
    if (sr > 0 && (AMB.chimes -= dt) <= 0) { AMB.chimes = 2.5 + Math.random() * 3; [0, 0.13, 0.31].forEach((d, i) => A.tone(A.midi([84, 88, 91, 93][(i + Math.floor(Math.random() * 4)) % 4]), 0.9, 'sine', 0.014 * sr, 0, d)); }
  }
  // barks: a short line as you pass someone you have met (docs/research/hub-design.md: people notice you); one at a time,
  // never the same line twice in a row, and each person waits a while before speaking again
  const BARKS: Record<'wren' | 'cassius' | 'painter' | 'brine', (lit: number) => string[]> = {
    wren: (lit) => [...(s.odyssey.flags.lovesWren ? ['There you are.', 'I’ve kept you the bad cup.', 'You’ve got soot on you. Hold still. There. No, there wasn’t any.'] : s.odyssey.flags.friendWren ? ['There’s a warm bit by the door. It’s yours.', 'Did you eat? That wasn’t a question. Eat.'] : []), ...(s.odyssey.flags.painterDone ? ['I’ve seen it. It’s very good. Where’ve you gone?', 'You haven’t got a thing on your face. I don’t like it. Go and put your thumb in it.'] : []), 'Oil, wick, lens. In that order.', 'You\'re dripping on my plaza.', 'The ledger doesn\'t balance itself. I checked.', ...(lit ? ['The beam reaches the Steps again. Huh.', lit > 1 ? 'Another lamp. Don\'t make it weird.' : 'One lamp. Don\'t make it weird.'] : ['Fourteen lamps. One wick. No pressure.'])],
    cassius: () => [...(s.odyssey.flags.lovesCass ? ['You haven’t washed it. Good.', 'I saw you first. Just now. I’m counting it.', 'Diver. Nothing. I just like how it sounds when you’re there.'] : s.odyssey.flags.friendCass ? ['Left side, Diver. I’m on the left.', 'Next to. See? I’m getting good at it.'] : []), 'Down there twice. The second time I was bored.', 'Nice helmet. Mine\'s shinier. Not that it matters.', 'Still here, Diver? Me too. Coincidence.', 'I\'d race you to the Gate, but you\'d sulk.'],
    painter: () => [...(s.odyssey.flags.painterDone ? ['Don’t change. (Sorry. Habit. You can’t.)', 'They’ve sent a card about you. It says “Exquisite.” It doesn’t say anything else.'] : s.odyssey.flags.painterFriend ? ['You’re different today. (Oh, good.)', 'I’ve started one of a cloud. It won’t sit still. It’s wonderful.', 'I’ve a window now, at the Gallery. They’re furious.'] : []), 'Ah, the subject walks past (in better light, darling).', 'Hold that slouch. No, the other one.', 'The sitting is never really over, darling.', 'You\'ve changed since last time (the jaw, mostly).'],
    brine: () => ['Pearls, duckling, pearls! They’re no good in a clam.', 'Mortimer says no. Mortimer always says no.', 'I’ve just the thing for you. Not today. But I’ve got it.', 'Mind the wet step, sprat. You’ll slip on it otherwise.'],
  };
  let bark: { id: string; text: string; t: number; at?: THREE.Vector3; long?: number } | null = null, barkGap = 6;
  const barkCd: Record<string, number> = { wren: 0, cassius: 0, painter: 0, brine: 0 }, barkLast: Record<string, string> = {};
  function barks(dt: number) {
    barkGap -= dt; for (const k in barkCd) barkCd[k] -= dt;
    if (bark && (bark.t += dt) > (bark.long ?? 4.2)) bark = null; if (late()) { home.step(dt); return; }
    if (bark || barkGap > 0 || !free()) return;
    for (const id of ['wren', 'cassius', 'painter', 'brine'] as const) {
      const sp = P3().spots.find((x) => x.id === id); if (!sp || !s.rel[id]?.met || barkCd[id] > 0) continue;
      if (id === 'painter' && !s.odyssey.flags.metPainter) continue; if (id === 'wren' && stepOf(s.odyssey.flags) > 1 && Math.random() < 0.8) { barkCd.wren = 45; continue; }
      const d = Math.hypot(sp.pos.x - P.x, sp.pos.z - P.z); if (d < 2.6 || d > 6.5) continue;
      const said = s.loops > 0 && s.refraction.recognised === s.loops ? (s.refraction.plan?.bends ?? []).map((b) => GOSSIP[b]).filter((q) => q?.[0] === id).map((q) => q[1]) : []; // what's different this time comes first, and often
      const pool = (said.length && (!barkLast[id] || Math.random() < 0.5) ? said : BARKS[id](s.odyssey.lampsLit)).filter((l) => l !== barkLast[id]); if (!pool.length) continue; const text = pool[Math.floor(Math.random() * pool.length)];
      bark = { id, text, t: 0 }; barkLast[id] = text; barkCd[id] = 45; barkGap = 9;
      D.audio.tone(D.audio.midi(id === 'cassius' ? 57 : id === 'wren' ? 62 : 66), 0.12, 'triangle', 0.025, 0, 0); return;
    }
  }
  let saidBox: SignBox | null = null;
  function drawBark() {
    saidBox = null;
    if (!bark || dlg || panel) return;
    const sp = bark.at ? { pos: bark.at } : P3().spots.find((x) => x.id === bark!.id); if (!sp) return; const up = /^(dog|piano|yourbed|spyglass)$/.test(bark.id) ? 1.9 : bark.at || bark.id.startsWith('r_') ? 2.35 : 2.85;
    const p = P3().project(new THREE.Vector3(sp.pos.x, sp.pos.y + up, sp.pos.z)); if (!p.vis) return; if (late()) { drawSaid(p.x, p.y, bark.text, Math.min(1, bark.t * 5, ((bark.long ?? 4.2) - bark.t) * 2)); return; }
    const ctx = D.ctx, a = Math.min(1, bark.t * 4, (4.2 - bark.t) * 2), full = bark.text, shown = full.slice(0, Math.ceil(bark.t * 60));
    ctx.font = `italic 500 17px ${FONT_G}`; const w = ctx.measureText(full).width + 28, tip = p.x, q = placeSign(p.x, p.y, w, 16, 22, D.V, D.ui.toastBox()); p.x = q.x; p.y = q.y;
    ctx.globalAlpha = a * 0.78; D.ui.rr(p.x - w / 2, p.y - 16, w, 30, 10); ctx.fillStyle = 'rgba(10,6,18,0.85)'; ctx.fill();
    { const k = Math.max(p.x - w / 2 + 18, Math.min(p.x + w / 2 - 18, tip)); ctx.beginPath(); ctx.moveTo(k - 7, p.y + 14); ctx.lineTo(k, p.y + 22); ctx.lineTo(k + 7, p.y + 14); ctx.fill(); }
    ctx.globalAlpha = a; ctx.font = `italic 500 17px ${FONT_G}`; ctx.fillStyle = CHARS[bark.id as CharId]?.color ?? PARCH; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(shown, p.x - w / 2 + 14, p.y); ctx.globalAlpha = 1;
  }
  /** something said out loud, near whoever said it: a solid plate, two lines at most, all of it at once */
  function drawSaid(x: number, y: number, text: string, a: number) {
    const c = D.ctx, V = D.V; c.font = `500 18px ${FONT_G}`; const max = Math.min(430, V.w * 0.42), L: string[] = ['']; for (const w of text.replace(/\*/g, '').split(' ')) { const q = L[L.length - 1], n = q ? q + ' ' + w : w; if (c.measureText(n).width > max && q) L.push(w); else L[L.length - 1] = n; }
    const w = Math.max(...L.map((q) => c.measureText(q).width)) + 36, h = L.length * 25 + 16; x = Math.max(w / 2 + 12, Math.min(V.w - w / 2 - 12, x)); y = Math.max(h + 112, Math.min(V.h - 90, y)); c.save(); c.globalAlpha = Math.max(0, a); saidBox = { x: x - w / 2, y: y - h, w, h }; gothicPanel(D, x - w / 2, y - h, w, h, 0.94); L.forEach((q, i) => D.ui.txt(q, x - w / 2 + 18, y - h + 21 + i * 25, 18, PARCH, 'left', FONT_G, 500, Math.max(0, a))); c.restore();
  }
  let pageSide = 0; const odd = new Oddities({ D, save: () => s, plaza: () => P3(), at: () => P, bark: (id, text) => { bark = { id, text, t: 0 }; barkGap = 9; }, toll: (n) => { for (let i = 0; i < n; i++) { D.audio.tone(D.audio.midi(45), 2.4, 'sine', 0.1, 0, i * 1.5); D.audio.tone(D.audio.midi(57) + 3, 1.6, 'triangle', 0.04, 0, i * 1.5); } P3().ringBell(); }, dirty: () => game.markDirty(), low: () => s.settings.quality === 'low' });
  const aims = new Aims({ D, save: () => s, body: B, plaza: () => P3(), scene: startScene, say: (a, c) => say(a, c ?? '#ffd890'), turn: (d) => { if (!cam.free) return; cam.yaw += d; cam.pitch += (0.16 - cam.pitch) * Math.min(1, d * 14); }, carried: () => { P.target = null; P.pending = null; P3().snapCamera(); }, dirty: () => game.markDirty() });
  /** the wheel, the Paternoster, the Flume: one step, true while it's got you */
  let carried: RideShot | null = null;
  function ridden(dt: number): boolean {
    const r = (P3() as unknown as Partial<VeyPlaza>).rides; carried = null; if (!r) return false; const I = D.Input.pressed, b = B(), go = !!(I['KeyE'] || I['Space']); const was = r.on, q = r.step(dt, go); if (was && go) { I['KeyE'] = I['Space'] = false; }
    if (r.off) { const o = r.off; r.off = null; b.place(o.x, o.z, o.y + 0.5); b.heading = o.face; P.target = null; if (was === 'flume') { P3().puff(o.x, o.y, o.z, 14); D.audio.noise(0.5, 0.12, 700, 0.6, 'lowpass'); cam.yaw = o.face - Math.PI; } if (o.id === 'up' && o.y < GROUND_Y + 1) { cam.yaw = o.face - Math.PI; cam.snap(); P3().snapCamera(); D.audio.tone(D.audio.midi(72), 1.2, 'sine', 0.06, 0, 0); home.quiet(); } return false; }
    if (!q) return false; carried = q; b.halt(); b.x = q.x; b.y = q.y; b.z = q.z; b.heading = q.face; (b as unknown as { shown: number }).shown = q.y; if (was === 'flume') { cam.trail(dt, q.face, 3.2); if (Math.random() < dt * 9) D.audio.noise(0.2, 0.05, 900, 0.7, 'bandpass'); } return true;
  }
  const home = new Home({ ride: (id) => { const r = (P3() as unknown as Partial<VeyPlaza>).rides; if (!r || r.on) return; P.target = null; r.start(id, [P.x, P.y, P.z]); if (id === 'wheel') cam.yaw = Math.PI / 2; D.audio.noise(0.12, 0.05, 300, 0.8, 'lowpass'); }, lit: () => s.odyssey.lampsLit, D, save: () => s, at: () => P, free: () => free() && !eve.on, busy: () => !!bark, spot: (id) => P3().spots.find((q) => q.id === id)?.pos ?? null, get scenes() { return EXTRA; }, scene: (id) => startScene(id), wardrobe: () => { back = null; panel = 'wardrobe'; }, dirty: () => game.markDirty(), root: () => P3().scene,
    float: (id, text, at) => { bark = { id, text, t: 0, at: at?.clone(), long: Math.max(3.6, 1.6 + text.length * 0.055) }; return true; }, sit: (at, face, up) => { const b = B(); P.target = null; b.x = at[0]; b.z = at[1]; b.heading = face; risen = up; aims.sat = 0.01; cam.yaw = -Math.PI / 2 + 0.35; cam.pitch = LEVEL; },
    mains: () => (['wren', 'cassius', 'painter', 'brine'] as const).filter((id) => s.rel[id]?.met && (id !== 'painter' || !!s.odyssey.flags.metPainter) && (id !== 'wren' || stepOf(s.odyssey.flags) < 2)).map((id) => ({ id, lines: [...(s.loops > 0 && s.refraction.recognised === s.loops ? (s.refraction.plan?.bends ?? []).map((b) => GOSSIP[b]).filter((q) => q?.[0] === id).map((q) => q[1]) : []), ...BARKS[id](s.odyssey.lampsLit)] })) });
  /** where he gets up to, from a seat you can't stand in */ let risen: [number, number] | null = null;
  let drawnAt = 0; // when the city was last drawn: its motion follows real time, whatever the screen's refresh rate
  let t = 0, dlg: DialogueRunner | null = null, reported = 0, panel: Panel = null, afterDlg: string[] = [];
  let cine: { kind: 'wake' | 'kindle'; t: number } | null = null, card: { title: string; sub: string; t: number; dur: number } | null = null;
  let jarCount = 0, litShown = 0, kindled = 1, showPortrait = 0; const archive = new ArchiveRoom(() => panel === 'archive');
  const sky = { next: 7, flash: 0 };
  const P3 = () => plaza ??= CITY === 'new' ? new VeyPlaza(D) : new Plaza(D);
  /** the football makes the right noises; and somebody by the tree always sees it go in */
  function kickabout() { const b = (P3() as unknown as Partial<VeyPlaza>).ball; if (!b || b.on.length) return; const A = D.audio; b.on = (what, k) => { if (what === 'kick') { A.tone(A.midi(38), 0.12, 'sine', 0.05 + k * 0.1, -60, 0); A.noise(0.05, 0.03 + k * 0.05, 700, 0.8, 'lowpass'); } else if (what === 'bounce') A.tone(A.midi(43), 0.08, 'sine', 0.02 + k * 0.05, -40, 0); else if (what === 'splash') A.noise(0.6, 0.12, 700, 0.6, 'bandpass'); else if (what === 'goal') { [0, 0.1, 0.2].forEach((d, i) => A.tone(A.midi(74 + i * 5), 0.3, 'triangle', 0.06, 0, d)); A.noise(1.1, 0.05, 900, 0.5, 'bandpass', 0, 0.15); } }; }
  portraitOf('wren'); // have the portraits ready before the first conversation
  const say = (text: string, col = '#fff4d6') => D.ui.showToast(text, col);
  // contextual hints instead of a permanent controls bar (docs/research/onboarding-ui.md); the full list is in the menu
  const free = () => !dlg && !panel && !cine && s.odyssey.flags.arrived === true;
  const HK = () => D.Input.keys as Record<string, boolean>;
  const hints = new Hints([
    { id: 'walk', text: 'W A S D to walk', delay: 4, when: free, doing: () => P.moving },
    { id: 'run', text: 'Hold Shift to run', delay: 12, when: free, doing: () => B().pace > 5 },
    { id: 'look', text: '← → turn the view · ↑ ↓ look up', delay: 25, when: free, doing: () => !!(HK()['ArrowLeft'] || HK()['ArrowRight'] || HK()['ArrowUp'] || HK()['ArrowDown'] || cam.dragging) },
    { id: 'jump', text: 'Space to jump', delay: 45, when: free, doing: () => !!HK()['Space'] },
    { id: 'menu', text: 'Esc opens the menu', delay: 120, when: free, doing: () => panel === 'menu' },
  ], s.odyssey.flags as Record<string, unknown>);

  const EXTRA: Record<string, Scene> = {
    fountain: { id: 'fountain', lines: [
      { s: 'narr', t: 'The Golden Fountain: a gilded long-necked dinosaur rearing out of the basin, water arcing from its mouth toward the Lighthouse.' },
      { s: 'narr', t: 'The plaque reads: TO THE FIRST MAYOR OF VEY, A LARGE AND GENTLE ANIMAL. Below, smaller: RE-ELECTED FOURTEEN TIMES. Below that, scratched: STILL WAITING.' },
      { s: 'narr', t: 'The basin is full of coins from cities you have never heard of, and one Tide Mark that looks exactly like yours.' },
    ], fx: { lore: ['FOUNTAIN-1'], flags: { sawFountain: true } } },
    tidewatch: { id: 'tidewatch', lines: [
      { s: 'narr', t: 'The Tidewatch: a narrow tower at the end of Studio Row, built to watch the water come in. Its door has no handle on this side.' },
      { s: 'narr', t: 'A brass gauge beside the door is marked in fourteen bands. The needle sits just under the last one, and does not move while you watch it.' },
    ] },
    bell: { id: 'bell', lines: [
      { s: 'narr', t: 'A bronze bell hangs in the arch over Lantern Lane. There is no rope, and no way anyone could reach it.' },
      { s: 'narr', t: 'It moves a little when you look at it, the way a held breath moves. People in Vey say it rings before the world changes.' },
    ] },
  };
  const eve = new EveningStage(); /** the last sitting (sitting.ts) */ let sitting: Sitting | null = null;
  /** an evening with somebody: dark, there; dark, back */
  function goEvening(who: Who) { const e = dueEvening(s, who); if (!e) return; eve.cut(() => { eve.on = { def: STAGES[e.stage], who, stage: e.stage, t: 0 }; P3().evening({ who, def: STAGES[e.stage] }); P3().snapCamera(); D.audio.musicSet(ODYSSEY_MOODS[STAGES[e.stage].music]); spent(s, e.id); startScene(e.id); }); }
  /** the Dark Hour: down on the Steps with Wren; then forty feet further down */
  function goDark(at: 'steps' | 'door', scene: string) { eve.cut(() => { const pz = P3(); if (pz.eve) pz.evening(null); eve.on = { def: DARK[at], who: 'wren', stage: 'steps', t: 0 }; pz.darkStart(); pz.evening({ who: 'wren', def: DARK[at] }); pz.snapCamera(); D.audio.musicSet(ODYSSEY_MOODS[DARK[at].music]); startScene(scene); }); }
  /** the room at fourteen minutes past */
  function startWait() { eve.cut(() => { const pz = P3(); eve.on = { def: ROOM_STAGE, who: 'wren', stage: 'steps', t: 0 }; pz.waitStart(); pz.evening({ who: 'wren', def: ROOM_STAGE }); pz.snapCamera(); D.audio.musicSet(ODYSSEY_MOODS.studio); startScene(s.lore.found.includes('ROOM-1') ? 'wait_again' : 'wait_room'); }); }
  function endEvening() { eve.cut(() => { eve.on = null; P3().evening(null); P3().darkEnd(); P3().waitEnd(); P3().snapCamera(); D.audio.musicSet(ODYSSEY_MOODS.nexusLit); game.markDirty(); game.save(); }); }
  function startScene(id: string) { const all = { ...SCENES, ...EXTRA, ...DARK_SCENES, ...WAIT_SCENES, ...DUST_SCENES }; if (!all[id]) return; dlg = new DialogueRunner(s, all, id); reported = 0; P.target = null; P.pending = null; }
  /** a hidden note: its lore fragment, read aloud as a short scene and filed in the Archive */
  function readNote(id: string) {
    const n = NOTES.find((q) => q.id === id), e = n && LORE_BY_ID[n.lore]; if (!n || !e) return;
    const first = !s.odyssey.flags['read_' + id];
    EXTRA[id] = { id, lines: [{ s: 'narr', t: e.title + '.' }, { s: 'narr', t: e.text }, ...(first ? [{ s: 'sys' as const, t: `Filed in the Archive: ${e.id}` }] : [])], fx: { flags: { ['read_' + id]: true }, lore: [n.lore] } };
    startScene(id);
  }
  function collectKey(id: string) {
    if (s.odyssey.flags['key_' + id]) return;
    s.odyssey.flags['key_' + id] = true; P3().hidePickup(id);
    const n = keyCount();
    [0, 0.08, 0.16].forEach((d, i) => D.audio.tone(D.audio.midi(76 + i * 4), 0.35, 'triangle', 0.09, 0, d));
    if (n >= KEYS.length) { applyEffects(s, { lore: ['KEY-ALL'], tideMarks: 7 }); say('All seven Returned Keys. Something in the Lighthouse counts them. (+7 Tide Marks, a lore fragment)', '#fff1c8'); }
    else say(`A Returned Key (${n} / ${KEYS.length})`, '#ffe28a');
    game.markDirty(); game.save();
  }
  function flush() { if (!dlg) return; const m = dlg.report.messages; for (; reported < m.length; reported++) say(m[reported].text, m[reported].col); if (dlg.report.events.includes('showPortrait')) showPortrait = Math.max(showPortrait, 0.001); }
  // ---------------- the Ledger Room: a small scene of its own, shown instead of the plaza
  let room: LedgerRoom | null = null, roomT = 0, leaving = 0, sign = -1, scratch = 0;
  function enterRoom(kind: 'shut' | 'open' | 'alone') { room = new LedgerRoom(s, kind, P3().scene.environment); roomT = 0; leaving = 0; sign = -1; roomKind = kind; D.audio.musicSet(null); D.audio.noise(0.3, 0.12, 320, 0.8, 'lowpass'); D.audio.tone(180, 0.2, 'triangle', 0.05, 0.6, 0.1); }
  let roomKind: 'shut' | 'open' | 'alone' = 'shut';
  function roomStep(dt: number) {
    const R = room!; const before = roomT; if (R.ready) roomT += dt; if (before < 0.9 && roomT >= 0.9) startScene(roomKind === 'shut' ? 'ledger_door' : roomKind === 'open' ? 'wren_ledger' : 'ledger_read'); if (dlg || roomT < 1) return;
    if (sign >= 0 && sign < 1) { const on = D.Input.keys['Space'] || D.Input.keys['Enter'] || D.Input.keys['KeyE'] || D.Input.mdown; if (on) { sign = Math.min(1, sign + dt * 0.36); if ((scratch -= dt) <= 0) { scratch = 0.07 + Math.random() * 0.09; D.audio.noise(0.06, 0.035, 3200 + Math.random() * 1400, 1.4, 'bandpass'); } } if (sign >= 1) { s.ledger.push(s.odyssey.name || 'Diver'); roomT = 1; game.markDirty(); game.save(true); } return; }
    if (sign >= 1) { if (roomT > 2.6) { sign = -1; startScene('ledger_signed'); } return; }
    leaving += dt * 1.8; if (leaving >= 1) { R.dispose(); room = null; leaving = 0; D.audio.noise(0.25, 0.1, 300, 0.8, 'lowpass'); D.audio.musicSet(ODYSSEY_MOODS.nexusLit); B().place(HERE.cupboard.x, HERE.cupboard.z); P.heading = HERE.ledger.ry; cam.yaw = HERE.ledger.ry - Math.PI; P3().snapCamera(); D.Input.pressed = {}; D.Input.clicks.length = 0; }
  }
  /** what each step of it does, the moment you take it (look/dust.ts) */
  function dusty(n: number) { s.odyssey.flags.dustNew = n; say(['', 'Something red-gold has gone into your helmet. It doesn’t come out.', 'Somewhere across the square, a painting has looked up.', 'It’s getting dark behind you. Only behind you.', 'The fish has changed.', 'The helmet’s empty. It’s been empty for a while.'][n], '#ff9a6a'); }
  /** the strangers, the boats and J, in the new city */ const life = () => (P3() as unknown as Partial<VeyPlaza>).life ?? null;
  function drawRoom() {
    const R = room!, ctx = D.ctx, V = D.V; showGL(true); const g = getGL().renderer; R.cam.aspect = sizeGL(s.settings.quality); R.cam.updateProjectionMatrix(); if (sign >= 0) R.write(sign); const since = Math.max(0, Math.min(0.1, t - drawnAt)); drawnAt = t; R.update(since, t, { talking: !!dlg && dlg.line?.s === 'wren', close: sign >= 0 || roomKind === 'alone' ? 1 : 0, calm: !!s.settings.reducedMotion }); if (R.ready) { g.shadowMap.needsUpdate = true; g.render(R.scene, R.cam); } clear2D(ctx); D.setView(); const dark = Math.max(1 - roomT * 1.4, leaving); if (dark > 0) { ctx.fillStyle = `rgba(6,5,10,${Math.min(1, dark)})`; ctx.fillRect(0, 0, V.w, V.h); }
    if (dlg) { if (drawDialogue(D, s, dlg, t) === 'done') endDialogue(); else flush(); } else if (sign >= 0 && sign < 1) D.ui.txt('Hold Space to sign your name', V.w / 2, V.h - 40, 17, '#f4e8c8', 'center', FONT_G, 600);
  }
  let kindAt = -99; function endDialogue() {
    if (t - kindAt > 40 && !/^(dust_|bureau)/.test(dlg!.scene.id)) { kindAt = t; kind(s.odyssey.flags, 1); } // sitting still and listening to somebody counts
    P3().ledgerOpen = s.odyssey.lampsLit >= 11; P3().stairOpen = lantern(); flush(); const ev = [...dlg!.report.events, ...afterDlg]; if (ev.includes('openMarket')) { back = null; panel = 'market'; } if (/^(wren|facet)_after/.test(dlg!.scene.id) && !s.loops) { const w = nextLamp(s)?.world, d = DOORS.find((q) => q.w === w); if (d && doors().find((q) => q.spot === d.spot)?.open) onward = { spot: d.spot, name: d.name.replace(/^The /, 'the '), t: 0 }; }
    dlg = null; afterDlg = []; showPortrait = 0; game.markDirty(); game.save();
    for (const e of ev) { if (e.startsWith('evening:')) goEvening(e.slice(8) as Who); if (e === 'eveningOver') endEvening(); if (e === 'eveningNo') notTonight(s); if (e === 'darkGo') goDark('steps', 'dark_steps'); if (e === 'darkDown') goDark('door', 'dark_door'); if (e === 'darkBack') goDark('steps', 'dark_back'); if (e === 'darkAgain') goDark('steps', 'dark_again'); if (e === 'darkEnd') endEvening(); if (e === 'sitting') { sitting = new Sitting(D, s); D.Input.clicks.length = 0; } if (e === 'finished') s.odyssey.flags.painterDone = JSON.stringify(portraitSpec(s)); if (e === 'unfinished') delete s.odyssey.flags.painterDone; if (e === 'recognised') { const r = s.refraction; r.greeted.push(pickKnow(s).key); r.recognised = s.loops; const F = s.refraction.plan?.frame; startScene(F === 'rival' || F === 'night' || F === 'quiet' ? 'facet_' + F : 'facet_table'); aims.enter(); } if (e === 'aimDone') { s.refraction.aim = true; aims.over(); D.audio.SFX.victory(); say('The lamps will take light from that', '#fff1c8'); game.save(true); } if (e === 'stallDay') s.odyssey.flags.stallDay = s.odyssey.session; if (e.startsWith('ask:')) { const g = e.slice(4); if (!asked(s, g)) s.refraction.told.push(g); if (!toAsk(s).length) { s.odyssey.quests.q_supper_sit = 'active'; say('That’s all of them. Go and sit down', '#ffcf8a'); } } if (e === 'supped') { s.refraction.aim = true; s.odyssey.quests.q_supper_sit = 'done'; P3().seat(false, []); P3().table?.clear(); P3().snapCamera(); D.audio.musicSet(ODYSSEY_MOODS.nexusLit); game.save(true); } if (e === 'kindle') startKindle(); if (e === '__dive') dive(); if (e === '__sky') climb(); if (e === 'sign') { sign = 0; D.Input.pressed = {}; D.Input.keys['Space'] = false; } if (e === '__small') toSmall(); if (e === '__well') descend(); if (e === '__iron') toIron(); if (e === '__drain') toUnder(); if (e === '__appeals') { const q = P3().spots.find((q) => q.id === 'b_noentry')!.pos; B().place(q.x + 0.8, q.z - 0.1); P.heading = Math.PI / 2; cam.yaw = -Math.PI / 2; } }
  }

  // ---------------- story routing (same rules as the 2D Nexus had) ----------------
  function sceneForNpc(id: CharId): string {
    const f = s.odyssey.flags, q = s.odyssey.quests, L = s.odyssey.lampsLit;
    if ((id === 'cassius' || id === 'painter' || id === 'brine') && tableOut() && !s.refraction.aim && f.metCass && !asked(s, id) && guests(s).includes(id)) return 'sup_' + id;
    if (id === 'cassius') return !f.metCass ? 'cassius_meet' : (!aims.frame || s.refraction.aim) && dueEvening(s, 'cassius') ? 'ask_cassius' : 'cassius_idle';
    if (id === 'mara') return 'mara_idle';
    if (id === 'painter') return (late() && !f.painterDone && dustScene(f, 'painter')) || 'painter_idle';
    if (id === 'brine') return f.metBrine && f.lettingGo && !f.brineName && !s.armada.names.includes('brine') ? 'brine_name' : f.metBrine ? 'brine_idle' : 'brine_meet';
    if (!f.metWren) return 'wren_meet';
    if (s.loops > 0) return s.refraction.recognised !== s.loops ? 'recognise' : canKindle(s) ? 'facet_lamp' : aims.frame && aims.frame !== 'return' ? aims.frame + '_wren' : tableOut() && !s.refraction.aim ? 'sup_wren' : mayDark(s) ? 'ask_dark' : dueEvening(s, 'wren') ? 'ask_wren' : (late() && dustScene(f, 'wren')) || 'facet_idle';
    if (q.q_lamp === 'active') return canKindle(s) ? 'wren_lamp' : 'wren_lamp_short';
    if (f.underDone && !f.mapReturned) return 'wren_map';
    for (let n = 1; n < 13; n++) if (L === n && canKindle(s) && (n !== 11 || f.ledgerSigned) && SCENES['wren_lamp' + (n + 1)]) return 'wren_lamp' + (n + 1);
    if (q.q_painter === 'active') return 'wren_remind';
    if (L >= 6 && f.undertowKey && !f.drainTold && !f.drainOpen) return 'wren_drain';
    if (canAskWren(s)) return 'wren_late';
    if (mayDark(s)) return 'ask_dark';
    if (dueEvening(s, 'wren')) return 'ask_wren';
    return (late() && dustScene(f, 'wren')) || 'wren_idle';
  }
  function interact(id: string) {
    if (late() && home.use(id)) return;
    const f = s.odyssey.flags, q = s.odyssey.quests;
    if (id === 'wren' || id === 'cassius' || id === 'painter' || id === 'brine' || id === 'mara') { faceTo(id); startScene(sceneForNpc(id as CharId)); return; }
    if (id.startsWith('note:')) { readNote(id); return; }
    const card = ({ skystair: 'pip', irongate: 'gallow', well: 'gardener' } as Record<string, string>)[id]; if (card && tableOut() && !s.refraction.aim && toAsk(s).includes(card as never)) { startScene('sup_' + card); return; }
    switch (id) {
      case 'lantern': toLantern(); return;
      case 'stall': startScene(!f.stallMet ? 'stall_first' : f.stallDay === s.odyssey.session ? 'stall_again' : 'stall_pick'); return;
      case 'heron': startScene(f.heronSat ? 'did_heron2' : 'did_heron'); return;
      case 'fold': panel = 'fold'; return;
      case 'paper': panel = 'paper'; pageSide = 0; D.audio.noise(0.18, 0.05, 2400, 0.8, 'highpass'); return;
      case 'table': if (s.refraction.aim) { say('Somebody’s left you the last of the jam', '#f4e0b0'); return; } if (toAsk(s).length) startScene('table_empty'); else startSupper(); return;
      case 'note': startScene('note_d'); return;
      case 'fountain': startScene('fountain'); return;
      case 'tidewatch': startScene('tidewatch'); return;
      case 'archive': back = null; panel = 'archive'; return;
      case 'b_ticket': startScene(f.bureauTicket ? 'bureau_ticket2' : 'bureau_ticket'); return;
      case 'b_queue': startScene('bureau_queue'); return;
      case 'b_shut': startScene('bureau_shut'); return;
      case 'b_appeals': startScene('bureau_appeals'); return;
      case 'b_noentry': startScene('bureau_noentry'); return;
      case 'b_window': startScene(f.bureauServed ? 'bureau_after' : f.bureauTicket ? 'bureau_window' : 'bureau_wait'); return;
      case 'bell': P3().ringBell(); D.audio.tone(D.audio.midi(45), 1.2, 'sine', 0.05, 0, 0); startScene('bell'); return;
      case 'tidegate': if (!f.sawTideGate) { startScene('tidegate_first'); afterDlg.push('__dive'); } else dive(); return;
      case 'lighthouse': if (!f.metWren) { startScene('wren_meet'); return; } back = null; panel = 'lamp'; return;
      case 'studio':
        if (f.metPainter && f.rootsDream && !f.painterAsked) { startScene('painter_terms'); return; }
        if (maySit(s)) { D.audio.musicSet(ODYSSEY_MOODS.studio); startScene('sit_call'); return; }
        if (f.metPainter) { back = null; panel = 'studio'; D.audio.musicSet(ODYSSEY_MOODS.studio); return; }
        if (q.q_painter === 'active') { startScene('painter_meet'); return; }
        startScene('studio_locked'); return;
      case 'skystair':
        if (doorsLit(s) < 1) { startScene('skystair_dead'); return; }
        if (!f.sawSkyStair && SCENES.skystair_wind) { startScene('skystair_wind'); afterDlg.push('__sky'); return; }
        climb(); return;
      case 'well':
        if (futureLocked()) return locked('The Grotto Well', 'Far down, something glows and breathes slowly, in time with you.');
        if (doorsLit(s) < 3) return closed('The Grotto Well', 'Far down, something glows and breathes slowly.', 3);
        if (!f.sawWell) { startScene('well_first'); afterDlg.push('__well'); return; }
        descend(); return;
      case 'irongate':
        if (futureLocked()) return locked('The Iron Gate', 'Through the bars: smoke, mud, and something enormous made of rust, waiting.');
        if (doorsLit(s) < 3) return closed('The Iron Gate', 'Through the bars: smoke, mud, and something enormous made of rust.', 3);
        if (f.ironArrived) { toIron(); return; }
        startScene('irongate_open'); afterDlg.push('__iron'); return;
      case 'rush':
        if (doorsLit(s) < 5) return closed('The Rush', 'An arch, a stair, and a big wheel that isn’t turning. The sign says CLOSED FOR FUN.', 5);
        toRush(); return;
      case 'drain':
        if (doorsLit(s) < 6 || (!f.undertowKey && !s.loops)) return closed('The Drain', 'An iron lid where the gutters meet. It has a keyhole, which is more than most drains.', 6);
        if (!f.drainOpen) { startScene('drain_first'); afterDlg.push('__drain'); return; }
        toUnder(); return;
      case 'observatory':
        if (doorsLit(s) < 10) return closed('The Observatory', 'A brick drum with a green dome, shut. The sign says NOTHING TO SEE. Somebody has underlined NOTHING.', 10);
        toSmall(); return;
      case 'ledger': enterRoom(!f.ledgerSeen ? 'shut' : f.ledgerSigned ? 'alone' : 'open'); return;
      case 'pier':
        if (doorsLit(s) < 8) return closed('The Armada Pier', 'Two iron posts, a chain, and a signal lamp with nothing to say. The sign says AWAITING ORDERS.', 8);
        toArmada(); return;
    }
  }
  /** First release (docs/core-canon.md §5): Iron Tide and the Grotto are visible, locked doors, not destinations yet. */
  function futureLocked() { return FIRST_RELEASE && !s.odyssey.flags.unlockFuture; }
  function locked(name: string, sub: string) { s.odyssey.flags.__closedText = `${name}. ${sub} It is locked from the other side. Not yet.`; startScene('closed'); }
  function closed(name: string, sub: string, lamp: number) { s.odyssey.flags.__closedText = `${name} \u2014 dark. ${sub} It wakes when Lamp ${ROMAN[lamp]} is lit.`; startScene('closed'); }
  function toIron() { toll(); game.travel('irontide', undefined, { kind: 'rivet', fromCol: '#3a2a4a', toCol: '#5a4a36', world: 'irontide', label: 'Iron Tide', dur: 3.2, forms: ['diver', 'tank'], rim: '#ff8a4a' }); }
  function toUnder() { toll(); game.travel('undertow', undefined, { kind: 'pixel', fromCol: '#2a1a3a', toCol: '#0c1828', world: 'undertow', label: 'The Undertow', dur: 2.8, forms: ['diver', 'diver'], rim: '#a8d4c4' }); }
  function toArmada() { toll(); game.travel('armada', undefined, { kind: 'shutter', fromCol: '#2a1a3a', toCol: '#3a444c', world: 'armada', label: 'The Grey Armada', dur: 3, forms: ['diver', 'diver'], rim: '#dfe8ee' }); }
  function toLantern() { toll(); game.travel('refraction', undefined, { kind: 'prism', fromCol: '#2a1a3a', toCol: '#15171d', world: 'nexus', label: 'The Lantern Stair', dur: 2.6, forms: ['diver', 'diver'], rim: '#ffd890' }); }
  function startSupper() { const p = P3(); void p.table!.bring(s).then(() => { p.seat(true, ['wren', ...guests(s)]); p.snapCamera(); D.audio.musicSet(ODYSSEY_MOODS.festival); startScene('supper'); }); }
  function toSmall() { toll(); game.travel('smallworld', undefined, { kind: 'bloom', fromCol: '#2a1a3a', toCol: '#141a44', world: 'smallworld', label: 'The Small World', dur: 3, forms: ['diver', 'diver'], rim: '#ffd0c8' }); }
  function toRush() { toll(); game.travel('rush', undefined, { kind: 'fold', fromCol: '#2a1a3a', toCol: '#5a2a3a', world: 'nexus', label: 'The Rush', dur: 2.6, forms: ['diver', 'diver'], rim: '#ffd27a' }); }
  function descend() { toll(); game.travel('grotto', undefined, { kind: 'melt', fromCol: '#3a2a4a', toCol: '#0a3a3a', world: 'grotto', label: 'The Still Grotto', dur: 3.2, forms: ['diver', 'shell'], rim: '#7fffe0' }); }
  function faceTo(id: string) { const sp = P3().spots.find((x) => x.id === id); if (sp) P.heading = Math.atan2(sp.pos.x - P.x, sp.pos.z - P.z); }
  /** the Bell Without a Rope tolls before every Seam crossing */
  function toll() { P3().ringBell(); [0, 1.1, 2.2].forEach((d) => { D.audio.tone(D.audio.midi(45), 2.6, 'sine', 0.13, 0, d); D.audio.tone(D.audio.midi(57) + 3, 1.8, 'triangle', 0.05, 0, d); }); }
  function dive() { toll(); game.travel('deep', undefined, { kind: 'drown', fromCol: '#2a1a3a', toCol: '#0a3a4a', world: 'deep', label: 'The Deep', dur: 3.2, forms: ['diver', 'fish'], rim: '#7fd8ff' }); }
  function climb() {
    if (s.odyssey.quests.q_sky === 'active') applyEffects(s, { quests: { q_sky: 'done' } });
    toll(); game.travel('skyward', undefined, { kind: 'tear', fromCol: '#2a1a3a', toCol: '#bfe6ff', world: 'skyward', label: 'Skyward', dur: 3.0, forms: ['diver', 'plane'], rim: '#ffe27a' });
  }
  let kindleFrom = 0;
  function startKindle() {
    const storyOk = s.loops > 0 || (s.odyssey.lampsLit === 11 ? !!s.odyssey.flags.ledgerSigned : s.odyssey.lampsLit > 0 || s.odyssey.quests.q_lamp === 'active');
    if (!canKindle(s) || !storyOk) return;
    kindleFrom = s.odyssey.lampsLit; if (s.loops > 0) s.odyssey.lampsLit = pooled(s).to; else s.odyssey.lampsLit += 1; kindled = s.odyssey.lampsLit; s.odyssey.chapter = Math.max(s.odyssey.chapter, kindled);
    applyEffects(s, { lore: [['', 'LOG-0003', 'HYMN-2:1', 'HYMN-2:2', 'HYMN-4:1', 'HYMN-5:1'][kindled]].filter((x) => x && LORE_BY_ID[x]) });
    game.markDirty(); game.save(true);
    cine = { kind: 'kindle', t: 0 }; panel = null; D.audio.musicSet(null);
  }

  // ---------------- realm ----------------
  const realm: Realm & { debug: unknown } = {
    get panelOpen() { return !!panel; },
    id: 'nexus3d', dim: '3d', world: 'nexus',
    enter(state, from) {
      s = state; t = 0; dlg = null; panel = null; back = null; risen = null; tab = false; onward = null; said = ''; card = null; showPortrait = 0; afterDlg = [];
      setCity('new'); // the city on the canals, for everybody and every save
      const pz = P3(); pz.quality = s.settings.quality; if (late()) (pz as unknown as VeyPlaza).deep = { D, dirty: () => game.markDirty(), step: (n) => dusty(n), font: FONT_G }; pz.build(s); pz.refreshDiver(s); pz.show(true); pz.snapCamera();
      for (const k of KEYS) if (s.odyssey.flags['key_' + k.id]) pz.hidePickup(k.id);
      pz.futureOpen = !futureLocked(); pz.calm = !!s.settings.reducedMotion; pz.drainOpen = !!s.odyssey.flags.drainOpen; pz.ledgerOpen = s.odyssey.lampsLit >= 11; pz.stairOpen = lantern(); pz.save = s; pz.setTable(tableOut());
      D.cv.addEventListener('pointerdown', onDown); addEventListener('pointermove', onMove); addEventListener('pointerup', onUp); addEventListener('keydown', onKey); D.cv.addEventListener('wheel', onWheel, { passive: false });
      pendingClicks = []; lastDrag = false; D.Input.pressed = {}; D.Input.clicks.length = 0; // whatever was pressed to get here is spent
      litShown = s.odyssey.lampsLit; document.title = 'Deepmaw: Odyssey';
      D.data.STAGES.forEach((st: { id: string }, si: number) => (s.deep.relics[st.id] || []).forEach((on: boolean, k: number) => { if (on) { const id = relicLoreId(si, k); if (LORE_BY_ID[id] && !s.lore.found.includes(id)) s.lore.found.push(id); } }));
      const fresh = from === 'refraction' && s.loops > 0 && s.refraction.recognised !== s.loops, at = HERE.arrive[fresh ? 'fresh' : from ?? 'home'] ?? HERE.arrive.home;
      B().place(at[0], at[1]); P.heading = at[2]; cam.yaw = at[3]; if (from === 'refraction' && s.loops) { const w = fresh ? HERE.wrenFresh : HERE.wren; P3().wren.group.position.set(w.x, GROUND_Y, w.z); }
      carried = null; { const r = (pz as unknown as Partial<VeyPlaza>).rides; if (r) r.on = null; } life()?.dry(); if (late()) (pz as unknown as VeyPlaza).body = B(); aims.enter(); odd.enter(); home.enter(from); bark = null; cam.pitch = LEVEL; cam.dist = 5.8; cam.snap();
      P.target = null; P.pending = null;
      D.audio.musicSet(s.odyssey.lampsLit >= 1 ? ODYSSEY_MOODS.nexusLit : ODYSSEY_MOODS.nexus);
      if (!s.odyssey.flags.arrived) { cine = { kind: 'wake', t: 0 }; B().place(HERE.wake.x, HERE.wake.z); P.heading = Math.PI; cam.yaw = 0; }
      else if (from === null) card = { title: s.refraction.ending ? 'Diver.' : `Welcome back, ${s.odyssey.name || 'Diver'}`, sub: `session ${String(s.odyssey.session).padStart(4, '0')}`, t: 0, dur: 3.2 };
      if (s.odyssey.lampsLit >= 1 && canKindle(s) && !s.loops && (s.odyssey.lampsLit !== 11 || s.odyssey.flags.ledgerSigned)) say(`Lamp ${ROMAN[s.odyssey.lampsLit + 1]} can be kindled. Find Wren at the Lighthouse.`, '#fff1c8');
    },
    update(dt) {
      const LV = room || sitting ? null : life(); if (LV) { if (LV.hold > 0) { LV.hold -= dt; D.Input.pressed['KeyJ'] = false; return; } if (!cine && !eve.busy) LV.live(dt, B()); }
      t += dt;
      sky.next -= dt; sky.flash = Math.max(0, sky.flash - dt * 3);
      if (sky.next <= 0) { sky.next = 8 + Math.random() * 12; sky.flash = 1; D.audio.noise(1.8, 0.12, 160, 0.6, 'lowpass', 0.4 + Math.random() * 0.6); }
      if (card) { card.t += dt; if (card.t > card.dur) card = null; }
      if (showPortrait > 0) showPortrait = Math.min(1, showPortrait + dt * 1.5);
      if (sitting) { if (!dlg) sitting.update(dt); const e = sitting.finished; if (e) { sitting = null; D.audio.musicSet(ODYSSEY_MOODS.studio); startScene(e === 'thumb' ? 'sit_thumb' : 'sit_finished'); if (e === 'thumb') showPortrait = 0; } return; }
      eve.step(dt); if (eve.busy && !dlg) { D.Input.clicks.length = 0; D.Input.pressed = {}; return; }
      if (dlg) {
        dlg.tick(dt); flush();
        // Feedback #3: a click or Space shows the whole line at once (handled here, every update, not only on drawn frames)
        const I = D.Input;
        if (!dlg.choosing && (I.clicks.length || I.pressed['Space'] || I.pressed['Enter'] || I.pressed['KeyE'])) { I.clicks.length = 0; I.pressed['Space'] = I.pressed['Enter'] = I.pressed['KeyE'] = false; dlg.advance(); flush(); if (dlg.done) endDialogue(); }
      }
      if (room) { roomStep(dt); return; }
      if (cine) {
        cine.t += dt; const k = cine.t;
        if (cine.kind === 'wake') {
          if (k < 0.1 && !card) card = { title: 'THE NEXUS', sub: 'Vey — a drowned city at the edge of sea and sky', t: 0, dur: 4.4 };
          if (k > 8.2) { cine = null; startScene('arrive'); }
        } else {
          { const I = D.Input, P0 = I.pressed; if (k > 0.8 && k < 7.8 && (I.clicks.length || P0['Space'] || P0['Enter'] || P0['Escape'] || P0['KeyE'])) { I.clicks.length = 0; D.Input.pressed = {}; cine.t = 7.81; card = null; } }
          if (k > 1.4) litShown = kindleFrom + (kindled - kindleFrom) * Math.min(1, (k - 1.4) / 2.6);
          if (k > 1.4 && k - dt <= 1.4) D.audio.SFX.rumble();
          if (k > 4 && k - dt <= 4) { D.audio.SFX.victory(); [0, 0.6, 1.2].forEach((d) => D.audio.tone(D.audio.midi(62), 2.2, 'sine', 0.12, 1, d)); card = { title: kindled - kindleFrom > 1 ? `LAMPS ${ROMAN[kindleFrom + 1]} TO ${ROMAN[kindled]} — RELIT` : `LAMP ${ROMAN[kindled]} — RELIT`, sub: LAMPS[kindled - 1]?.opens && !s.loops ? `${LAMPS[kindled - 1].opens} stirs` : '', t: 0, dur: 3.6 }; }
          if (k > 7.8) { cine = null; litShown = kindled; kind(s.odyssey.flags, 5); D.audio.musicSet(ODYSSEY_MOODS.nexusLit); startScene(s.loops ? 'facet_after' : SCENES['wren_after_lamp' + kindled] ? 'wren_after_lamp' + kindled : AFTER_LAMP[kindled] || 'wren_idle'); }
        }
        return;
      }
      litShown = D.util.damp(litShown, s.odyssey.lampsLit, 3, dt);
      hints.update(dt);
      P3().studioDoor?.setOpen(!!s.odyssey.flags.metPainter, dt);
      ambience(dt);
      barks(dt);
      (cam.room = P3().roomAt(P.x, P.y, P.z), cam.tick(dt));
      if (dlg || panel) D.Input.pressed['KeyJ'] = false; if (dlg) { closeUp(dt); return; } if (panel) { if (!LV?.carry(dt, B(), 0, 0, false)) B().halt(); return; }
      if (ridden(dt)) { cam.keys(dt, D.Input.keys as Record<string, boolean>); D.Input.wheel = 0; return; }
      // walking: WASD moves relative to the camera; arrows turn the camera; Space jumps; clicks set a target
      const K = D.Input.keys as Record<string, boolean>;
      const steering = cam.keys(dt, K);
      D.Input.wheel = 0;
      if (aims.sitStep(dt, !!(K['KeyW'] || K['KeyA'] || K['KeyS'] || K['KeyD'] || D.Input.pressed['Space'] || D.Input.pressed['KeyR'] || P.target))) { D.Input.pressed['KeyR'] = false; B().halt(); return; }
      if (LV && !aims.sitting) { const J = D.Input.pressed; if (J['KeyJ']) { J['KeyJ'] = false; LV.swing(B()); } const f0 = (K['KeyW'] ? 1 : 0) - (K['KeyS'] ? 1 : 0), r0 = (K['KeyD'] ? 1 : 0) - (K['KeyA'] ? 1 : 0), [ux, uz] = f0 || r0 ? cam.moveDir(f0, r0) : [0, 0], on = LV.aboard >= 0; if (LV.carry(dt, B(), ux, uz, on && !!(J['Space'] || J['KeyE']))) { J['KeyE'] = J['Space'] = false; P.target = null; P.pending = null; if (!steering) cam.trail(dt, B().heading, 0.5); return; } }
      if (risen && !aims.sitting) { const y = P.y; B().place(risen[0], risen[1], y + 0.6); risen = null; }
      const f = (K['KeyW'] ? 1 : 0) - (K['KeyS'] ? 1 : 0), r = (K['KeyD'] ? 1 : 0) - (K['KeyA'] ? 1 : 0);
      let mx = 0, mz = 0;
      if (f || r) { [mx, mz] = cam.moveDir(f, r); P.target = null; P.pending = null; }
      else if (P.target) {
        const dx = P.target.x - P.x, dz = P.target.z - P.z, d = Math.hypot(dx, dz);
        if (d < 0.25) P.target = null; else { mx = dx / d; mz = dz / d; }
        if (d > 1 && !steering) cam.trail(dt, B().heading, 1.1); // the camera drifts round behind him, unless you have a hand on it
      }
      if (f > 0 && !steering) cam.trail(dt, B().heading, 0.75);
      // running: Shift, or "always run" (then Shift walks), or a place a good way off
      const fast = P.target && !(f || r) ? P.far || runs() : runs() !== !!(K['ShiftLeft'] || K['ShiftRight']);
      const x0 = P.x, z0 = P.z;
      const fly = LV?.way, ev = B().step(dt, fly ? fly[0] : mx, fly ? fly[1] : mz, !!D.Input.pressed['Space'], fast || fly ? RUN : WALK); if (!LV?.swim && !(LV && LV.aboard >= 0)) unwedge(B()); if (LV) { const e = !!D.Input.pressed['KeyE'] && LV.nearest(B()) >= 0 && !nearest(); if (e) D.Input.pressed['KeyE'] = false; LV.wet(B(), e); }
      (P3() as unknown as Partial<VeyPlaza>).play?.(dt, P.x, P.y, P.z);
      if (P.target && (mx || mz) && Math.hypot(P.x - x0, P.z - z0) < dt * 0.2 && (blockedT += dt) > 0.25) { P.target = null; blockedT = 0; } else if (P.target) blockedT = Math.max(0, blockedT - dt * 2); // walked into a wall
      // footsteps: heavy lead boots; a hollow knock on planks, a gritty scuff on stone (docs/research/game-feel.md rule 2)
      if (B().grounded && P.moving) { stepDist += Math.hypot(P.x - x0, P.z - z0); if (stepDist > 0.8) { stepDist = 0; const plank = P3().plankAt(P.x, P.y, P.z); D.audio.noise(0.07, plank ? 0.05 : 0.035, plank ? 380 : 900, 0.8, 'bandpass'); D.audio.tone(D.audio.midi(plank ? 40 : 33), 0.09, 'sine', plank ? 0.06 : 0.045, -30, 0); } }
      if (ev.jumped) { D.audio.tone(D.audio.midi(62), 0.16, 'triangle', 0.06, 180, 0); D.audio.noise(0.12, 0.05, 900, 0.8, 'bandpass'); }
      if (ev.recovered) { recoveries++; D.audio.noise(0.5, 0.12, 500, 0.6, 'bandpass'); P3().puff(P.x, P.y, P.z, 8); say(ev.recovered === 'fell' ? 'The tide sets you back on the stones.' : 'You squeeze free.', '#bfe6ff'); P.target = null; }
      if (ev.landed > 0) { P3().puff(P.x, P.y, P.z, 5 + Math.round(ev.landed * 6)); D.audio.noise(0.14, 0.05 + ev.landed * 0.08, 260, 0.7, 'lowpass'); }
      // Returned Keys: walk (or jump) into one to take it
      for (const k of P3().pickups) if (k.obj.visible && Math.hypot(k.pos.x - P.x, k.pos.z - P.z) < 0.85 && Math.abs(k.pos.y - P.y) < 1.4) collectKey(k.id);
      if (P.pending) { const sp = P3().spots.find((x) => x.id === P.pending); if (sp && Math.hypot(sp.pos.x - P.x, sp.pos.z - P.z) < sp.r + 0.4) { const id = P.pending; P.pending = null; P.target = null; interact(id); } }
      if (late()) { const k = beenKey(P.x, P.z); if (k && !s.odyssey.flags[k]) { s.odyssey.flags[k] = true; game.markDirty(); } }
      aims.step(dt); if (dlg) return; odd.step(dt, !!panel || aims.sitting);
      // the opening mystery takes shape once two clues are in hand
      if (t > 2.5 && !s.odyssey.quests.q_late && s.odyssey.flags.arrived && cluesFound(s).length >= 2) { s.odyssey.quests.q_late = 'active'; say('A question is forming. (Menu → The Mystery)', '#ffe28a'); game.markDirty(); }
      // Cass is waiting at the top of the Salt Steps
      if (s.odyssey.flags.arrived && !s.odyssey.flags.metCass && Math.hypot(P.x - HERE.cass.x, P.z - HERE.cass.z) < 3.4) startScene('cassius_meet');
    },
    render() {
      if (room) { drawRoom(); return; }
      if (sitting) { drawnAt = t; showGL(false); D.setView(); sitting.draw(FONT_G); return; }
      D.begin(); if (dlg || cine) tab = false; const ctx = D.ctx, V = D.V, pz = P3(); kickabout();
      pz.quality = s.settings.quality;
      const f = s.odyssey.flags;
      // the camera: the arrival cranes down from high over the lagoon; the kindling looks up at the lamp room
      let camHigh = 0, look: THREE.Vector3 | null = null;
      if (cine?.kind === 'wake') { const k = Math.min(1, cine.t / 7.2); camHigh = 1 - D.util.easeInOut(k); }
      let camMode: 'talk' | 'kindle' | 'lamp' | 'wardrobe' | 'supper' | undefined;
      if (panel === 'lamp') camMode = 'lamp'; else if (panel === 'wardrobe') camMode = 'wardrobe';
      if (cine?.kind === 'kindle') { look = new THREE.Vector3(HERE.light.x, HERE.light.y - 3.2, HERE.light.z); camMode = 'kindle'; }
      if (dlg) { const who = dlg.scene.id.startsWith('bess') ? 'r_bess' : dlg.scene.who ?? (dlg.line && dlg.line.s); const sp = who && pz.spots.find((x) => x.id === who); if (sp) { { const o = who === 'brine' ? pz.brine.group.position : sp.pos; look = sp.kind === 'npc' ? new THREE.Vector3(o.x, who === 'mara' ? sp.pos.y : pz.floorOf(o.x, o.z), o.z) : null; if (look) camMode = 'talk'; } } if (pz.supper) { look = null; camMode = 'supper'; } if (eve.on) { look = null; camMode = undefined; } }
      const step2 = eve.dance(dlg ? Math.max(0, Math.min(0.1, t - drawnAt)) : 0, dlg?.scene.id === 'w3_dance'), E = eve.on ? { ...eve.on.def, ...step2 } : undefined; if (eve.on && pz.eve) { pz.eve.def = E!; pz.evePlace(); } if (eve.on && pz.eve) Object.assign(pz.eve, eve.shot(!!s.settings.reducedMotion));
      const npcs: { wren: boolean; cassius: boolean; painter: boolean } = { wren: true, cassius: aims.cassHere, painter: !!f.metPainter }; if (eve.on) for (const k of ['wren', 'cassius', 'painter'] as const) npcs[k] = k === eve.on.who;
      // waking: the Diver lies on the Salt Steps, then stands
      const since = Math.max(0, Math.min(0.1, t - drawnAt)); drawnAt = t;
      aims.render(since, t); { const v = pz as unknown as Partial<VeyPlaza>; if (late() && 'ready2' in v) { const r = lampReady() && !cine; if (r && !v.ready2 && !dlg && s.odyssey.flags.arrived) [0, 0.004].forEach((d) => D.audio.tone(D.audio.midi(74) + d * 900, 3.4, 'sine', 0.09, 0, d)); v.ready2 = r; } } pz.nightK = aims.night ? 0.5 : 1; const seat = life(); pz.sitting = !!seat?.sitting || aims.sitting || !!carried?.sit || !!E?.sit;
      const sid = dlg?.scene.id ?? ''; if (eve.on?.def === ROOM_STAGE && dlg) { pz.somebody = sid !== 'wait_after'; pz.waiting?.number(sid === 'wait_after' ? 15 : 13); } pz.dark.out = eve.on ? LIGHT_OUT.has(sid) || (pz.dark.out && !dlg) : false; pz.dark.away = eve.on ? SEA_AWAY.has(sid) || (pz.dark.away && !dlg) : false;
      pz.render({ pace: E ? undefined : B().pace, camMode, talkWho: pz.dark.sea > 0 && dlg?.line ? dlg.line.s : dlg ? (dlg.scene.who ?? (dlg.line && dlg.line.s)) ?? undefined : undefined, t, dt: since, lit: litShown, grey: on(s, 'z-onecolour'), doors: doorsLit(s), px: E ? E.me[0] : P.x, py: E ? E.me[1] : B().shown, pz: E ? E.me[2] : P.z, heading: E ? E.me[3] : P.heading, walk: P.walk, moving: P.moving && !E, air: !P.grounded && !E, look, camHigh, ...(((own) => ({ cam: own?.cam ?? cam.stand(pz.world, since, P.x, B().shown, P.z), camLook: own?.look ?? cam.lookAt(P.x, B().shown, P.z) }))(E || cine || camMode ? null : seat?.stand(cam, since, B(), !!s.settings.reducedMotion))), flash: sky.flash * flashOf(game), noteRead: !!f.readNoteD, readNotes: readNotes(), npcs });
      if (cine?.kind === 'wake') { const k = Math.max(0, Math.min(1, (cine.t - 6.2) / 1.4)); pz.diver.group.rotation.x = -(1 - D.util.easeOut(k)) * 1.45; pz.diver.group.position.y = P.y + (1 - k) * 0.25; } else pz.diver.group.rotation.x = 0;
      // the 2D canvas is a transparent layer for labels, HUD, dialogue and panels
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, D.cv.width, D.cv.height); ctx.restore();
      D.setView();
      if (sky.flash > 0.4) { ctx.fillStyle = `rgba(220,220,255,${(sky.flash - 0.4) * 0.15 * flashOf(game)})`; ctx.fillRect(0, 0, V.w, V.h); }
      if (eve.k > 0) { ctx.fillStyle = `rgba(6,5,10,${Math.min(1, eve.k)})`; ctx.fillRect(0, 0, V.w, V.h); if (!dlg) return; }
      const hot = !dlg && !panel && !cine && !aims.sitting && !carried ? nearest() : null;
      if (hot) label(hot);
      if (!cine && !eve.on) drawBark(); if (seat && !cine && !eve.on && !panel) { seat.glass(); if (!dlg) { const w = seat.words(pz.camera); if (w && !hot) plate(D, w, D.V.h - 64, 1); } }
      if (!cine && !aims.sitting && !eve.on && !panel && !(late() && dlg)) hud(since); aims.draw(!!dlg || !!panel || !!cine, FONT_G);
      if (showPortrait > 0 && dlg) { const h = Math.min(V.h - 250, 420), w = h * (440 / 560); ctx.globalAlpha = Math.min(1, showPortrait * 1.5); D.ui.glow(V.w / 2, 40 + h / 2, h * 0.8, '#ffc890', 0.3); ctx.drawImage(portraitCanvas(s), V.w / 2 - w / 2, 40, w, h); ctx.globalAlpha = 1; }
      if (card) titleCard(D, card.title, card.sub, card.t / card.dur);
      if (cine) { D.ui.txt(cine.kind === 'kindle' ? 'Space: skip' : 'Click: skip', V.w - 24, V.h - 24, 14, 'rgba(241,230,208,0.74)', 'right'); if (cine.kind === 'wake' && D.Input.clicks.length) { cine.t = 8.3; card = null; D.Input.clicks.length = 0; } return; }
      if (dlg) { if (drawDialogue(D, s, dlg, t) === 'done') endDialogue(); else flush(); return; }
      if (panel) { drawPanel(); return; }
      worldInput();
    },
    exit(): RealmResult {
      room?.dispose(); room = null;
      dlg = null; panel = null; cine = null; sitting = null; archive.dispose(); P3().darkEnd(); P3().waitEnd(); if (eve.on) { eve.on = null; P3().evening(null); } aims.exit(); odd.exit(); P3().show(false);
      D.cv.removeEventListener('pointerdown', onDown); removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp); removeEventListener('keydown', onKey); D.cv.removeEventListener('wheel', onWheel);
      return {};
    },
    debug: null,
  };

  // ---------------- interaction ----------------
  function visibleSpots(): Spot[] {
    const f = s.odyssey.flags;
    return P3().spots.filter((sp) => (sp.id === 'painter' ? !!f.metPainter : sp.id === 'ledger' ? ledgerDoor() : sp.id === 'lantern' ? lantern() : sp.id === 'table' ? tableOut() : sp.id === 'fold' ? s.loops > 0 : sp.id === 'paper' ? s.loops > 0 && s.refraction.recognised === s.loops && !!s.refraction.plan : sp.id === 'stall' ? !!f.gallowHome : sp.id === 'heron' ? !!f.oldHeron : sp.id === 'note' ? true : true));
  }
  /** it was never not there; you hadn't the light to see it by */
  const lantern = () => s.odyssey.lampsLit >= 12 || s.loops > 0, tableOut = () => s.loops > 0 && s.refraction.plan?.frame === 'return' && s.refraction.recognised === s.loops;
  const ledgerDoor = () => { const f = s.odyssey.flags; return s.odyssey.lampsLit >= 11 && (!f.ledgerSeen || !!f.unsentOpen || !!f.ledgerSigned); };
  function nearest(): Spot | null { let best: Spot | null = null, bd = 1e9; for (const sp of visibleSpots()) { if (Math.abs(sp.pos.y - P.y) > 2.2) continue; const d = Math.hypot(sp.pos.x - P.x, sp.pos.z - P.z) - sp.r; if (d < 1.3 && d < bd) { bd = d; best = sp; } } return best; }
  function worldInput() {
    if (D.hit('pause')) { back = null; panel = 'menu'; return; } if (tab) { tab = false; back = null; panel = 'map'; D.audio.noise(0.18, 0.04, 2400, 0.8, 'highpass'); return; }
    if (D.Input.pressed['KeyE'] || D.Input.pressed['Enter']) { const n = nearest(); if (n) interact(n.id); return; }
    // clicks wait for the button to come up: a drag turns the camera instead of walking
    pendingClicks.push(...D.Input.clicks.splice(0));
    if (D.Input.mdown) return;
    const clicks = lastDrag ? [] : pendingClicks; pendingClicks = []; lastDrag = false;
    for (const ck of clicks) {
      const cx = ck.x * D.V.sc / D.V.dpr, cy = ck.y * D.V.sc / D.V.dpr;
      const h = P3().pick(cx, cy);
      if (!h) continue;
      if ((h.kind === 'npc' || h.kind === 'lm') && h.id) {
        const id = h.kind === 'lm' && h.id === 'lighthouse' && !s.odyssey.flags.metWren ? 'wren' : h.id;
        const sp = P3().spots.find((x) => x.id === id); if (!sp) continue;
        if (Math.hypot(sp.pos.x - P.x, sp.pos.z - P.z) < sp.r + 0.4) interact(id);
        else { P.pending = id; const dx = P.x - sp.pos.x, dz = P.z - sp.pos.z, d = Math.hypot(dx, dz) || 1; P.target = new THREE.Vector3(sp.pos.x + (dx / d) * sp.r * 0.8, 0, sp.pos.z + (dz / d) * sp.r * 0.8); }
      } else if (h.point) { P.target = new THREE.Vector3(h.point.x, 0, h.point.z); P.pending = null; }

    }
  }

  // ---------------- 2D overlay: labels, HUD, panels (the gothic UI kit) ----------------
  function plaque(x: number, y: number, text: string, sub?: string) {
    if (late()) { const c = D.ctx; c.font = `700 18px ${FONT_G}`; const w = c.measureText(text).width + 76; ({ x, y } = placeSign(x, y, w, 20, 20, D.V, D.ui.toastBox())); if (saidT < 7.2 || y < 78) y = Math.max(y, 128); y = clearOf(x, y, w, 20, saidBox, D.V.h - 90); gothicPanel(D, x - w / 2, y - 20, w, 40, 0.94); D.ui.txt(text, x - w / 2 + 18, y + 1, 18, PARCH, 'left', FONT_G, 700); D.ui.rr(x + w / 2 - 40, y - 12, 26, 24, 4); c.fillStyle = '#cfa552'; c.fill(); D.ui.txt('E', x + w / 2 - 27, y + 1, 14, '#17130d', 'center', undefined, 600); return; }
    const ctx = D.ctx; ctx.font = `600 16px ${FONT_G}`; const w = Math.max(ctx.measureText(text).width + 56, 120); ({ x, y } = placeSign(x, y, w, 18, sub ? 32 : 18, D.V, D.ui.toastBox()));
    gothicPanel(D, x - w / 2, y - 18, w, sub ? 50 : 36, 0.88);
    D.ui.txt(text, x - 8, y, 16, PARCH, 'center', FONT_G, 700);
    D.ui.txt('E', x + w / 2 - 16, y, 12, BRASS, 'center', FONT_M, 600);
    if (sub) D.ui.txt(sub, x, y + 20, 11, 'rgba(241,230,208,0.6)', 'center', FONT_M, 400);
  }
  function label(sp: Spot) {
    const p = P3().project(new THREE.Vector3(sp.pos.x, sp.pos.y + (sp.kind === 'npc' ? 2.4 : sp.id.startsWith('note') ? 1.4 : 3.2), sp.pos.z));
    if (!p.vis) return;
    plaque(p.x, p.y, sp.id === 'note' ? 'A note under a stone' : sp.id === 'wren' && s.odyssey.flags.metWren && lampReady() && !eve.on && late() ? (s.loops ? 'Light the lamps, with Wren' : 'Light the lamp, with Wren') : sp.id === 'wren' && sceneForNpc('wren') === 'ask_wren' ? 'Wren has twenty minutes' : sp.id === 'wren' && sceneForNpc('wren') === 'ask_dark' ? 'Wren has something to ask' : sp.id === 'cassius' && sceneForNpc('cassius') === 'ask_cassius' ? 'Cass happens to be free' : sp.label);
  }
  /** when the errand changes, one line says so; then it goes away */
  let said = '', saidT = 9, onward: { spot: string; name: string; t: number } | null = null;
  function newHud(dt: number) {
    if (carried?.dark) { const c = D.ctx; c.save(); c.globalAlpha = carried.dark; c.fillStyle = '#05060a'; c.fillRect(0, 0, D.V.w, D.V.h); c.restore(); if (carried.dark > 0.5) return; }
    if (carried?.prompt) plate(D, carried.prompt, D.V.h - 64, 1);
    if (topLine(D, s.odyssey.lampsLit, 'Esc')) { back = null; panel = 'menu'; } const e = errand().text; if (e !== said) { said = e; saidT = 0; } if (dt < 0.2) saidT += dt;
    const a = Math.min(1, saidT * 3, (7 - saidT) * 1.5); if (a > 0) plate(D, e, 60, a);
    if (onward) { onward.t += dt; const k = Math.min(1, onward.t * 3, (14 - onward.t) * 1.2); if (k <= 0) onward = null; else { D.ctx.save(); D.ctx.globalAlpha = k; const w = 340; if (D.ui.button(D.V.w / 2 - w / 2, D.V.h - 72, w, 48, `G  ·  Go straight to ${onward.name}`, { primary: true, size: 18 }) || D.Input.pressed['KeyG']) { const id = onward.spot; onward = null; D.ctx.restore(); goDoor(id); return; } D.ctx.restore(); } }
    else { const h = hints.current(); if (h && !dlg && !carried) plate(D, h.text, D.V.h - 64, h.alpha, '#f1e6d0'); }
  }
  function hud(dt: number) {
    const ctx = D.ctx, V = D.V; if (late()) { newHud(dt); return; }
    // name plate
    gothicPanel(D, 16, 14, 220, 64, 0.82);
    D.ui.txt(s.odyssey.name || 'Diver', 34, 38, 22, PARCH, 'left', FONT_G, 700);
    D.ui.txt(`SESSION ${String(s.odyssey.session).padStart(4, '0')}`, 34, 62, 11, 'rgba(201,162,74,0.85)', 'left', FONT_M, 600);
    // the fourteen lamps: the progress HUD is the Lighthouse itself
    const cx = V.w / 2, cy = 30;
    gothicPanel(D, cx - 190, 10, 380, 50, 0.7);
    for (let i = 0; i < 14; i++) {
      const x = cx - 160 + i * (320 / 13), on = i < s.odyssey.lampsLit;
      if (on) D.ui.glow(x, cy, 16, '#fff1c8', 0.85);
      ctx.fillStyle = on ? '#fff6d8' : i === 13 ? 'rgba(255,90,110,0.45)' : 'rgba(241,230,208,0.16)';
      ctx.beginPath(); ctx.moveTo(x, cy - 7); ctx.lineTo(x + 4, cy); ctx.lineTo(x, cy + 7); ctx.lineTo(x - 4, cy); ctx.fill();
    }
    D.ui.txt('THE LIGHTHOUSE OF VEY', cx, 50, 9.5, 'rgba(201,162,74,0.8)', 'center', FONT_M, 600);
    // quests, with which way to go
    let y = 92;
    for (const q of Object.entries(s.odyssey.quests).filter(([, v]) => v === 'active').map(([k]) => k).slice(0, 3)) {
      const spotId = q === 'q_late' ? (canAskWren(s) ? 'wren' : '') : QUEST_SPOT[q];
      const goal = q === 'q_rival' || q === 'q_night' ? aims.goal() : null, sp = goal ? (goal.to ? { pos: goal.to } : null) : spotId ? P3().spots.find((x) => x.id === spotId) : null;
      let arrow = '';
      if (sp) { const p = P3().project(sp.pos); arrow = !p.vis ? '↓' : p.x < V.w * 0.3 ? '←' : p.x > V.w * 0.7 ? '→' : '↑'; }
      D.ui.txt(`${goal?.text ?? questName(q)}  ${arrow}`, V.w - 24, y, 15, '#ffe28a', 'right', FONT_G, 700); y += 24;
    }
    if (D.ui.button(V.w - 64, 14, 46, 40, '☰', { size: 18 })) panel = 'menu';
    // Returned Keys found, under the name plate
    const kc = keyCount(); if (kc) D.ui.txt(`Returned Keys  ${kc} / ${KEYS.length}`, 34, 96, 12, 'rgba(255,226,138,0.85)', 'left', FONT_M, 600);
    { const h = hints.current(); if (h && !dlg && !panel) { const c = D.ctx, w = 30 + h.text.length * 8.6; c.save(); c.globalAlpha = h.alpha; c.fillStyle = 'rgba(14,10,22,0.72)'; c.beginPath(); c.roundRect(V.w / 2 - w / 2, V.h - 52, w, 34, 17); c.fill(); c.strokeStyle = 'rgba(255,226,138,0.35)'; c.stroke(); D.ui.txt(h.text, V.w / 2, V.h - 35, 16, '#f4ead8', 'center', FONT_G, 600); c.restore(); } }
  }
  /** where the open panel is, and the one it was opened from */
  let fr: Rect = { x: 0, y: 0, w: 0, h: 0 }, back: Panel = null;
  function go(p: Panel) { back = panel === 'menu' || panel === 'map' ? panel : null; panel = p; }
  function shut() { const was = panel; panel = back; back = null; if (was === 'studio' || was === 'market') D.audio.musicSet(s.odyssey.lampsLit >= 1 ? ODYSSEY_MOODS.nexusLit : ODYSSEY_MOODS.nexus); }
  /** the way out is always in the same corner, and Esc is always the same thing as pressing it */
  function closeBtn() { if (D.ui.button(fr.x + fr.w - 128, fr.y + 24, 104, 40, back ? 'Back' : 'Close', { size: 16 }) || D.hit('pause')) shut(); }
  function drawPanel() {
    const ctx = D.ctx, V = D.V; if (tab) { tab = false; if (panel === 'map') { panel = null; back = null; return; } go('map'); }
    if (panel === 'lamp' || panel === 'wardrobe') { // the thing itself is on the left; the card stays out of its way
      const g = ctx.createLinearGradient(V.w * 0.45, 0, V.w, 0); g.addColorStop(0, 'rgba(6,5,8,0)'); g.addColorStop(1, 'rgba(6,5,8,0.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, V.w, V.h);
      fr = CARD(V); const { x, y, w, h } = fr; gothicPanel(D, x, y, w, h, 0.95);
      if (panel === 'wardrobe') { if (wardrobePanel(D, s, x, y, w, h)) { P3().refreshDiver(s); game.markDirty(); } closeBtn(); return; }
      D.nav.on = true; const v = lampView(); if (head(D, fr, 'The Lamp Room', !!back) || D.hit('pause')) { shut(); return; } lampRoom(D, fr, v); return;
    }
    ctx.fillStyle = 'rgba(6,5,8,0.62)'; ctx.fillRect(0, 0, V.w, V.h);
    if (panel === 'paper') { const q = drawPaper(D, s, pageSide, FONT_G); if (inkButton(D, q.x + 28, q.y + q.h - 56, 170, pageSide ? 'The front page' : 'Turn it over', FONT_G) || D.Input.pressed['ArrowRight'] || D.Input.pressed['ArrowLeft']) { pageSide = 1 - pageSide; D.audio.noise(0.18, 0.05, 2400, 0.8, 'highpass'); } if (inkButton(D, q.x + q.w - 138, q.y + q.h - 56, 110, 'Close', FONT_G) || D.hit('pause')) shut(); return; }
    if (panel === 'fold') { foldPanel(); return; }
    fr = FRAME(V); const { x, y, w, h } = fr; gothicPanel(D, x, y, w, h);
    if (panel === 'archive') { archive.draw(D, s, x, y, w, h, closeBtn, () => { panel = null; startWait(); }); return; }
    if (panel === 'mystery') { mysteryPanel(x, y, w, h); return; } if (panel === 'collections') { collectionsPanel(D, s, x, y, w, h); closeBtn(); return; }
    if (panel === 'account') { accountPanel(D, s, x, y, w, h); closeBtn(); return; } if (panel === 'studio') { studioPanel(x, y, w, h); return; } if (panel === 'market') { marketPanel(x, y, w, h); return; }
    D.nav.on = true; if (panel === 'map') mapPanel(); else menuPanel();
  }
  // ---------------- the errand, the map, the menu
  const DOORS: { spot: string; name: string; w: string; lamp: number }[] = [{ spot: 'tidegate', name: 'The Deep', w: 'deep', lamp: 0 }, { spot: 'skystair', name: 'Skyward', w: 'skyward', lamp: 1 }, { spot: 'irongate', name: 'Iron Tide', w: 'irontide', lamp: 3 }, { spot: 'well', name: 'The Still Grotto', w: 'grotto', lamp: 3 }, { spot: 'rush', name: 'The Rush', w: '', lamp: 5 }, { spot: 'drain', name: 'The Undertow', w: '', lamp: 6 }, { spot: 'pier', name: 'The Grey Armada', w: 'armada', lamp: 8 }, { spot: 'observatory', name: 'The Small World', w: 'smallworld', lamp: 10 }, { spot: 'lantern', name: 'The Refraction', w: '', lamp: 12 }];
  /** which doors are open, by the same rules the doors themselves use */
  function doors(): Door[] {
    const L = doorsLit(s), f = s.odyssey.flags; return DOORS.map((d) => { const sp = P3().spots.find((q) => q.id === d.spot), key = d.spot === 'drain' && L >= 6 && !f.undertowKey && !s.loops, open = d.spot === 'lantern' ? lantern() : d.spot === 'irongate' ? (L >= 3 || !!s.iron.arrived) && !futureLocked() : d.spot === 'well' ? L >= 3 && !futureLocked() : L >= d.lamp && !key; const n = d.w ? Math.floor(worldLight(s, d.w as never) * 10) / 10 : 0; return { spot: d.spot, name: d.name, x: sp?.pos.x ?? 0, z: sp?.pos.z ?? 0, open, wait: key ? 'needs a key' : `Lamp ${ROMAN[d.lamp] || 'I'}`, mark: n ? `${n} Light` : '' }; });
  }
  const WORLD: Record<string, string> = { deep: 'the Deep', skyward: 'Skyward', irontide: 'Iron Tide', grotto: 'the Grotto', armada: 'the Grey Armada', smallworld: 'the Small World' };
  const lampReady = () => canKindle(s) && (s.loops > 0 || (s.odyssey.lampsLit === 11 ? !!s.odyssey.flags.ledgerSigned : s.odyssey.lampsLit > 0 || s.odyssey.quests.q_lamp === 'active'));
  const spotAt = (id?: string) => { const sp = id ? P3().spots.find((q) => q.id === id) : null; return sp ? [sp.pos.x, sp.pos.z] as [number, number] : null; };
  /** the one thing to do next, in a line; and where */
  function errand(): { text: string; sub: string; to: [number, number] | null } {
    const f = s.odyssey.flags, Q = Object.entries(s.odyssey.quests).filter(([, v]) => v === 'active').map(([k]) => k), rest = (k: string) => Q.filter((q) => q !== k).slice(0, 2).map(questName).map((q) => (/[.?!]$/.test(q) ? q : q + '.')).join(' ');
    if (!f.metWren) return { text: 'Find Wren at the Lighthouse door', sub: '', to: spotAt('wren') };
    if (lampReady()) return { text: s.loops ? 'The lamps are ready. Find Wren' : `Lamp ${ROMAN[s.odyssey.lampsLit + 1]} is ready. Find Wren`, sub: rest(''), to: spotAt('wren') };
    const goal = aims.goal(), q = Q.find((k) => (k === 'q_rival' || k === 'q_night') && goal) ?? Q.find((k) => QUEST_SPOT[k] && !/^q_lamp/.test(k)) ?? Q.find((k) => QUEST_SPOT[k]), lightFirst = q && /^q_lamp/.test(q);
    if (q && goal && (q === 'q_rival' || q === 'q_night')) return { text: goal.text, sub: rest(q), to: goal.to ? [goal.to.x, goal.to.z] : null };
    if (q && !lightFirst) return { text: questName(q), sub: rest(q), to: spotAt(QUEST_SPOT[q]) };
    const L = nextLamp(s); if (s.odyssey.lampsLit >= 12) return { text: 'The Lantern Stair is open, round the side of the Lighthouse', sub: rest(''), to: spotAt('lantern') };
    if (s.loops > 0) { const p = pooled(s); return { text: `Bring back ${left(p.need, p.have)} more Light, from anywhere`, sub: rest(''), to: null }; }
    if (L && s.odyssey.lampsLit === 11 && canKindle(s)) return { text: 'There’s a small door in the Lighthouse wall. Go there first', sub: rest(''), to: spotAt('ledger') };
    if (L && WORLD[L.world]) return { text: `Bring back ${left(L.need, worldLight(s, L.world as never))} more Light from ${WORLD[L.world]}`, sub: rest(q ?? ''), to: spotAt(DOORS.find((d) => d.w === L.world)?.spot) };
    return { text: q ? questName(q) : 'Nothing, for once', sub: '', to: spotAt(q ? QUEST_SPOT[q] : undefined) };
  }
  const left = (need: number, have: number) => Math.max(0.5, Math.ceil((need - have) * 4) / 4);
  function lampView(): LampView {
    const L = nextLamp(s), n = s.odyssey.lampsLit, ready = lampReady(), base = { lit: n, ready, go: ready ? startKindle : () => go('map'), button: ready ? (s.loops ? 'Light the lamps' : 'Light the lamp') : 'Open the map' };
    if (n >= 12) return { ...base, next: 'Go up the Lantern Stair.', why: 'It’s open, round the side of the Lighthouse. The thirteenth lamp isn’t lit with anything you can carry. Wren won’t say what the fourteenth is lit with.' };
    if (s.loops > 0) { const p = pooled(s); return { ...base, next: ready ? 'There’s enough. Put your hand on the glass.' : 'Play anything you like, anywhere you like.', why: 'The lamps remember being lit. Light from anywhere will do, and they come back in handfuls.', have: p.have, need: p.need }; }
    if (!L || !WORLD[L.world]) return { ...base, next: errand().text + '.', why: '' };
    const have = worldLight(s, L.world as never), e = errand(), story = canKindle(s) && !ready;
    return { ...base, next: ready ? `Lamp ${ROMAN[L.n]} will take it. Light it.` : story ? (L.n === 1 ? 'See the Painter first.' : 'Go to the small door in the Lighthouse wall.') : `Bring back ${left(L.need, have)} more Light from ${WORLD[L.world]}.`, why: story ? (L.n === 1 ? 'Wren won’t let you near the lamps until somebody’s had a proper look at you.' : 'Wren has something in there to show you before the twelfth.') : ready ? (L.opens ? `When it’s lit, ${L.opens.replace(/^The /, 'the ')} will wake.` : '') : e.text.startsWith('Bring') ? (L.opens ? `Then Lamp ${ROMAN[L.n]} can be lit, and ${L.opens.replace(/^The /, 'the ')} will wake.` : `Then Lamp ${ROMAN[L.n]} can be lit.`) : `And there’s this: ${e.text.charAt(0).toLowerCase()}${e.text.slice(1)}.`, have, need: L.need };
  }
  /** put him down somewhere he's been, looking at it */
  function goPlace(at: [number, number, number]) { panel = null; back = null; D.audio.noise(0.3, 0.05, 500, 0.7, 'lowpass'); eve.cut(() => { B().place(at[0], at[1]); P.heading = at[2]; P.target = null; P.pending = null; cam.yaw = at[2] - Math.PI; cam.pitch = LEVEL; cam.snap(); P3().snapCamera(); }); }
  function mapPanel() {
    const w = spotAt('wren'), e = errand(); if (head(D, fr, 'Vey', !!back) || D.hit('pause')) { shut(); return; } D.fit(e.text, fr.x + 120, fr.y + 48, fr.w - 280, 16, '#ffe28a');
    const c = chart(D, fr, { me: [P.x, P.z, P.heading], wren: w, goal: e.to, flags: s.odyssey.flags, doors: doors(), t }); if (c?.place) goPlace(c.place.at); else if (c?.door) goDoor(c.door.spot);
  }
  function goDoor(id: string) { panel = null; back = null; D.Input.pressed = {}; D.Input.clicks.length = 0; if (id === 'irongate' && doorsLit(s) < 3) toIron(); else interact(id); }
  /** everywhere you've ever been, from the second Facet on: no key and no lamp is asked for twice */
  function foldPanel() {
    const V = D.V, go: [string, string, string, () => void][] = [['deep', 'The Deep', 'where you started, every time', dive], ['skyward', 'Skyward', 'up the stair, all at once', climb], ['grotto', 'The Still Grotto', 'down the well', descend], ['irontide', 'Iron Tide', 'through the gate', toIron], ['rush', 'The Rush', 'closed for fun; open for you', toRush], ['armada', 'The Grey Armada', 'the end of the pier', toArmada], ['smallworld', 'The Small World', 'through the telescope', toSmall]];
    const seen = reachedNow(s), list = go.filter(([id]) => seen.includes(id)), rowH = Math.min(56, (V.h - 230) / Math.max(1, list.length)), w = Math.min(620, V.w - 40), h = 176 + list.length * rowH, x = V.w / 2 - w / 2, y = Math.max(8, V.h / 2 - h / 2); fr = { x, y, w, h }; gothicPanel(D, x, y, w, h);
    D.ui.txt('You have been', x + 30, y + 42, 28, PARCH, 'left', FONT_G, 700); D.ui.txt('Put a hand on a name, and you’re there. You know the way.', x + 30, y + 72, 14, 'rgba(241,230,208,0.75)');
    list.forEach(([, name, sub, f], i) => { const Y = y + 94 + i * rowH; if (D.ui.button(x + 28, Y, w - 56, rowH - 8, `${i + 1}   ${name}`, { size: 16 }) || D.Input.pressed['Digit' + (i + 1)]) { panel = null; D.Input.pressed = {}; f(); } void sub; });
    closeBtn();
  }
  function studioPanel(x: number, y: number, w: number, h: number) {
    const ph = h - 60, pw = ph * (440 / 560);
    D.ui.glow(x + 30 + pw / 2, y + 30 + ph / 2, ph * 0.7, '#ffc890', 0.2);
    { const q = portraitSpec(s), c = D.ctx; if ((q.dust ?? 0) > 1 && !s.odyssey.flags.painterDone) { const mx = (D.Input.mx - (x + 30 + pw / 2)) / pw, my = (D.Input.my - (y + 30 + ph * 0.42)) / pw, l = Math.max(1, Math.hypot(mx, my)); c.save(); c.translate(x + 30, y + 30); paintSpec(c, pw, ph, q, s.settings.reducedMotion ? 0 : t, [mx / l, my / l]); c.restore(); } else c.drawImage(portraitCanvas(s), x + 30, y + 30, pw, ph); }
    const rx = x + 60 + pw, rw = w - pw - 90, spec = portraitSpec(s);
    D.ui.txt('Your Portrait', rx, y + 50, 30, PARCH, 'left', FONT_G, 700);
    let yy = D.ui.wrap(s.odyssey.flags.painterDone ? 'You’re finished. Whatever you do now, it won’t show.' : `Today you are ${describePortrait(spec)}.${['', ' There’s a speck of red on the collar.', ' The eyes are looking at you. They weren’t.', ' It’s darker behind you than it was. The brass has gone.', ' That isn’t your fish.', ' Somebody else is wearing the suit.'][stepOf(s.odyssey.flags)]}${dustOf(s.odyssey.flags) ? ` Dust: ${dustOf(s.odyssey.flags)}.` : ''}`, rx, y + 92, rw, 16, '#f4eef8', 1.45, 'left', 500) + 12;
    D.ui.txt('What the paint remembers', rx, yy, 12, 'rgba(201,162,74,0.85)', 'left', FONT_M, 600); yy += 24;
    const lab: Record<string, [string, string]> = { warmth: ['cold', 'warm'], guard: ['open', 'guarded'], mirth: ['solemn', 'playful'], sorrow: ['light', 'grieving'], courage: ['careful', 'bold'], wonder: ['jaded', 'curious'] };
    for (const k of TRAIT_KEYS) { const v = s.traits[k] / 10; D.ui.txt(lab[k][0], rx, yy, 12, 'rgba(241,230,208,0.6)'); D.ui.txt(lab[k][1], rx + rw, yy, 12, 'rgba(241,230,208,0.6)', 'right'); const bx = rx + 70, bw = rw - 140; D.ctx.fillStyle = 'rgba(255,255,255,0.12)'; D.ctx.fillRect(bx, yy - 1, bw, 3); D.ctx.fillStyle = '#e8a0c8'; D.ctx.beginPath(); D.ctx.arc(bx + bw / 2 + v * bw / 2, yy, 6, 0, Math.PI * 2); D.ctx.fill(); yy += 24; }
    if (s.odyssey.flags.painterDone && D.ui.button(rx, y + h - 134, 260, 44, 'Put your thumb in it', { size: 15 })) { panel = null; startScene('sit_late'); return; }
    if (D.ui.button(rx, y + h - 80, 200, 46, 'Save as image', { primary: true, size: 15 })) { exportPortraitPNG(s); say('Portrait saved to your Downloads', '#e8a0c8'); }
    closeBtn();
  }
  function marketPanel(x: number, y: number, w: number, h: number) {
    D.ui.txt('Mother Brine’s Market', x + 30, y + 42, 30, '#9fe0c0', 'left', FONT_G, 700);
    D.ui.txt('“Everything you’ll need, sprat.”  Mortimer watches your pearls.', x + 30, y + 74, 14, 'rgba(240,230,220,0.7)', 'left', FONT_G, 500);
    D.ui.pearlCount(x + w - 152, y + 45, s.deep.pearls, 22, 'right');
    MARKET.forEach((it, i) => {
      const iy = y + 110 + i * 124, owned = it.once && !!s.odyssey.flags['bought_' + it.id];
      D.ui.panel(x + 30, iy, w - 60, 116, 'rgba(30,24,40,0.8)', 'rgba(159,224,192,0.3)', 12);
      D.ui.txt(it.name, x + 54, iy + 28, 19, '#f4eef8', 'left', FONT_G, 700);
      D.ui.wrap(it.desc, x + 54, iy + 56, w - 330, 14, 'rgba(240,230,220,0.75)');
      if (owned) D.ui.txt('OWNED', x + w - 70, iy + 58, 15, '#9fe0c0', 'right', D.util.FONT_U, 800);
      else {
        const afford = s.deep.pearls >= it.cost;
        if (D.ui.button(x + w - 220, iy + 36, 160, 44, `${it.cost} pearls`, { primary: afford, disabled: !afford, size: 15 })) {
          s.deep.pearls -= it.cost;
          if (it.once) s.odyssey.flags['bought_' + it.id] = true;
          const rep = applyEffects(s, it.fx);
          rep.messages.forEach((m) => say(m.text, m.col));
          if (it.id === 'jar') { say(JAR_LINES[jarCount++ % JAR_LINES.length], '#e8e0f0'); }
          say(`Mother Brine: “${it.brine}”`, '#9fe0c0');
          D.audio.SFX.buy(); game.markDirty(); game.save();
        }
      }
    });
    closeBtn();
  }
  function mysteryPanel(x: number, y: number, w: number, h: number) {
    const found = cluesFound(s), ctx = D.ctx;
    D.ui.txt('The Mystery', x + 30, y + 42, 30, PARCH, 'left', FONT_G, 700);
    D.ui.txt(MYSTERY_QUESTION, x + 30, y + 76, 18, '#ffe28a', 'left', FONT_G, 700);
    const status = s.odyssey.flags.askedLate ? 'You asked Wren. The question is deeper now, not answered.' : found.length >= THEORY_AT ? 'Enough clues: ask Wren about it.' : `${found.length} of ${CLUES.length} clues. With ${THEORY_AT}, you could ask someone.`;
    D.ui.txt(status, x + 30, y + 102, 13, 'rgba(241,230,208,0.7)', 'left', FONT_G, 500);
    const cols = w > 900 ? 3 : 2, gap = 16, cw = (w - 60 - gap * (cols - 1)) / cols, rows = Math.ceil(CLUES.length / cols), ch = Math.min(116, (h - 124 - 82) / rows - 8);
    CLUES.forEach((c, i) => {
      const cx = x + 30 + (i % cols) * (cw + gap), cy = y + 124 + Math.floor(i / cols) * (ch + 8), have = c.has(s);
      ctx.fillStyle = have ? 'rgba(255,241,200,0.06)' : 'rgba(255,255,255,0.02)'; ctx.fillRect(cx, cy, cw, ch);
      ctx.strokeStyle = have ? 'rgba(201,162,74,0.55)' : 'rgba(201,162,74,0.15)'; ctx.strokeRect(cx + 0.5, cy + 0.5, cw - 1, ch - 1);
      if (!have) { D.ui.txt('— a clue not yet found —', cx + cw / 2, cy + ch / 2, 13, 'rgba(241,230,208,0.5)', 'center', FONT_G, 500); return; }
      D.ui.txt(c.title, cx + 12, cy + 18, 15, PARCH, 'left', FONT_G, 700);
      if (ch > 96) D.ui.txt(c.where, cx + 12, cy + ch - 13, 10, 'rgba(201,162,74,0.8)', 'left', FONT_M, 500);
      D.ui.wrap(c.text, cx + 12, cy + 40, cw - 24, 12.5, 'rgba(236,228,244,0.85)', 1.35, 'left', 500);
    });
    closeBtn();
  }
  function menuPanel() {
    if (head(D, fr, late() ? 'Vey' : 'The Nexus', false) || D.hit('pause')) { panel = null; return; }
    const f = s.odyssey.flags, e = errand(), n = cluesFound(s).length;
    const L: Row[] = [{ label: 'Resume', go: () => { panel = null; } }, { label: late() ? 'The map' : 'Everywhere', note: late() ? 'Tab' : '', go: () => go(late() ? 'map' : 'fold') }, { label: 'The Lamp Room', note: `${s.odyssey.lampsLit} of 14`, off: !f.metWren, go: () => go('lamp') }, { label: 'The Wardrobe', go: () => { go('wardrobe'); const c = cam.position(P.x, P.y, P.z); P.heading = P3().clearHeading(P.x, P.y, P.z, Math.atan2(c[0] - P.x, c[2] - P.z)); } }, { label: 'Your portrait', off: !f.metPainter, go: () => go('studio') }, { label: 'The Archive', go: () => go('archive') }, { label: 'The Mystery', note: `${n} of ${CLUES.length}`, off: !f.arrived, go: () => go('mystery') }];
    const M: Row[] = [{ label: 'Account', note: `level ${levelOf(s.account.xp).shown}`, go: () => go('account') }, { label: 'Collections', go: () => go('collections') }, ...(s.odyssey.lampsLit >= 7 ? [{ label: 'The Post Office', go: () => openPostOffice(game) }] : []), { label: 'Settings', go: () => game.openSettings() }, { label: 'Save codes', go: () => game.openSaveCodes() }, { label: 'Always run', note: runs() ? 'on' : 'off', go: () => { f.alwaysRun = !runs(); game.markDirty(); } }, ...(late() ? [{ label: 'When you punch', note: f.rainbowDust ? 'rainbow dust' : 'blood', go: () => { f.rainbowDust = !f.rainbowDust; game.markDirty(); } }] : [])];
    const people = (Object.keys(CHARS) as CharId[]).filter((id) => s.rel[id]?.met).map((id) => ({ name: CHARS[id].name, how: relName(s, id), col: CHARS[id].color }));
    menu(D, fr, { left: L, mid: M, errand: e.text, sub: [e.sub, `Returned Keys: ${keyCount()} of ${KEYS.length}. Notes: ${readNotes().size} of ${NOTES.length}.`].filter(Boolean).join(' '), people, help: ['W A S D or click: walk.  Shift: run.  Space: jump.  E: talk or open.  R: sit down.', 'Arrows or drag: look round.  + and − or scroll: closer, further.  Tab: the map.  M: quiet.' + (late() ? '  J: punch.' : '')] });
  }

  realm.debug = { get here() { return HERE; },
    aims, odd, eve, startWait, get archiveBox() { return archive.box; }, get archiveAsking() { return archive.asking; }, get sitting() { return sitting; }, get pz() { return P3(); }, get sign() { return sign; }, set sign(v: number) { sign = v; dlg = null; }, get room() { return room; }, enterRoom, get life() { return life(); },
    /** is the floor you see the floor you stand on, everywhere? (floorAudit.ts) */
    audit() { const z = P3(), o = z.diver?.group ? [z.diver.group] : [], d = (z.diverModel as { group?: THREE.Object3D } | undefined)?.group; return auditFloors(z.renderer, z.scene, z.world, walkable(z.world, HERE.wake.x, HERE.wake.z), [...o, ...(d ? [d] : []), ...z.people.map((q) => q.model.group), ...z.people.map((q) => q.fig().group), ...z.scene.children.filter((q) => q.name === 'life' || q.name === 'folk')]); },
    /** out of a corner that fits him exactly */ free: unwedge, /** everywhere he can walk to from the Steps */ walkable() { return walkable(P3().world, HERE.wake.x, HERE.wake.z); },
    /** is the camera ever inside something? it stands at `n` of those places, pointing anywhere */
    cameraBad(n: number) { const w = P3().world, all = walkable(w, HERE.wake.x, HERE.wake.z), bad: string[] = []; let r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const [x, y, z] = all[Math.floor(R() * all.length)]; cam.yaw = R() * 6.283; cam.pitch = LEVEL; cam.dist = 5.8; cam.room = P3().roomAt(x, y, z); cam.snap(); const c = cam.stand(w, 0, x, y, z); if ((w.near(c[0], c[2]) as Solid[]).some((b) => b.tag !== 'barrier' && c[1] > b.y0 && c[1] < b.y1 && inside(b, c[0], c[2]))) bad.push([x, y, z, ...c].map((v) => v.toFixed(1)).join(' ')); } return bad; },
    get P() { return P; }, get dlg() { return dlg; }, get panel() { return panel; }, set panel(p: Panel) { panel = p; back = null; }, errand, doors, goPlace, get cine() { return cine; },
    get plaza() { return plaza; }, get body() { return B(); }, get cam() { return cam; }, startScene, interact, sceneForNpc, startKindle, collectKey, keyCount, get recoveries() { return recoveries; },
    walkTo(x: number, z: number) { P.target = new THREE.Vector3(x, 0, z); },
    /** compatibility with older tests: interact with a landmark wherever you are */
    interactLandmark(id: string) { const sp = P3().spots.find((q) => q.id === id); if (sp) B().place(sp.pos.x, sp.pos.z + sp.r * 0.6); interact(id); },
    talk(id: string) { interact(id); },
  };
  void CANDLE;
  return realm;
}
