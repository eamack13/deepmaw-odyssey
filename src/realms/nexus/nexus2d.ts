// The Nexus in 2D: a drowned gothic city around a dying Lighthouse (spec 2.5).
// Click/tap to walk, A/D or arrows to walk, click people/doors or press E to interact, Esc for the menu.
import { SITTING_SCENES } from '../../story/sitting';
import { EVENING_SCENES } from '../../story/evenings';
import type { Game } from '../../engine/game';
import type { Realm, RealmResult } from '../../engine/realm';
import type { CharId, GameState } from '../../state/gamestate';
import { TRAIT_KEYS } from '../../state/gamestate';
import { LANDMARKS, LM, LIGHTHOUSE_X, NEXUS_WIDTH, npcPlacements, isOpen, type Landmark } from './layout';
import { drawSky, drawSkyline, drawLighthouse, drawBeam, drawLandmark, drawWater, drawRain, drawTownsfolk, drawFog, drawLampPosts, drawLightning, ROMAN, type Scene2D } from './draw';
import { drawDiver, drawPerson } from './people';
import { gothicPanel, typeText, titleCard, FONT_G, FONT_M } from './ui';
import { CHARS, relName, relLevel, REL_LEVELS } from '../../story/characters';
import { CHAPTER1 } from '../../story/chapter1';
import { MISC } from '../../story/misc';
import { CHAPTER2 } from '../../story/chapter2';
import { CHAPTER4 } from '../../story/chapter4';
import { CHAPTER6 } from '../../story/chapter6';
import { CHAPTER9 } from '../../story/chapter9';
import { CHAPTER10 } from '../../story/chapter10';
import { CHAPTER11 } from '../../story/chapter11';
import { CHAPTER12 } from '../../story/chapter12';
import { CHAPTER7 } from '../../story/chapter7';
import { CHAPTER8 } from '../../story/chapter8';
import { CHAPTER5 } from '../../story/chapter5';
import { BUREAU } from '../../story/bureau';
import { MYSTERY } from '../../story/mystery';
import { drawPenguin } from './own/skyward-art';
import { MARKET, JAR_LINES } from '../../story/market';
import { DialogueRunner, applyEffects, questName, resolve, type Scene } from '../../story/dialogue';
import { FACETS } from '../../story/facets';
import { LAMPS, worldLight, canKindle, nextLamp } from '../../systems/light';
import { LORE, LORE_BY_ID, relicLoreId } from '../../lore/entries';
import { portraitCanvas, exportPortraitPNG } from '../../portrait/portrait';
import { portraitSpec, describePortrait } from '../../portrait/spec';
import { ODYSSEY_MOODS } from '../../engine/music';
import { Nexus3D } from './scene3d';

type Panel = null | 'lamp' | 'studio' | 'market' | 'archive' | 'menu' | 'people';
interface Target { kind: 'npc' | 'lm'; id: string; x: number }

export const SCENES: Record<string, Scene> = { ...CHAPTER1, ...MISC, ...CHAPTER2, ...CHAPTER4, ...CHAPTER5, ...CHAPTER6, ...CHAPTER7, ...CHAPTER8, ...CHAPTER9, ...CHAPTER10, ...CHAPTER11, ...CHAPTER12, ...FACETS, ...MYSTERY, ...BUREAU, ...EVENING_SCENES, ...SITTING_SCENES };

const QUEST_TARGET: Record<string, string> = { q_wren: 'lighthouse', q_painter: 'studio', q_lamp: 'lighthouse', q_sky: 'skystair', q_brine: 'market', q_lamp2: 'lighthouse', q_lamp3: 'lighthouse', q_fly: 'skystair', q_defend: 'skystair', q_race: 'skystair', q_well: 'well', q_lamp4: 'lighthouse' };

export function nexus2dRealm(game: Game): Realm { return nexusRealm(game, '2d'); }
/** The same city, folded into 3D (M4): returning from the 3D worlds, or after The Fold. */
export function nexus3dRealm(game: Game): Realm { return nexusRealm(game, '3d'); }

/** One Nexus, two renderings. All the story, people, panels and saving are shared; only drawing and picking differ. */
function sharedScene(game: Game): Nexus3D {
  const g = game as unknown as { __nexus3d?: Nexus3D };
  return (g.__nexus3d ??= new Nexus3D(game.deep));
}

function nexusRealm(game: Game, view: '2d' | '3d'): Realm {
  const D = game.deep;
  let s: GameState = game.state;
  const P = { x: 520, tx: null as number | null, face: 1, walk: 0, moving: false };
  let camX = 0, lift = 0, t = 0;
  let dlg: DialogueRunner | null = null;
  let panel: Panel = null;
  let pending: Target | null = null;
  let cine: { kind: 'wake' | 'kindle'; t: number } | null = null;
  let card: { title: string; sub: string; t: number; dur: number } | null = null;
  let litShown = 0;
  let showPortrait = 0;
  let afterDialogue: string[] = [];
  const sky = { next: 6, flash: 0, bolt: null as null | { x: number; seed: number; a: number } };
  let archiveSel: string | null = null;
  let jarCount = 0;

  const gy = () => D.V.h - 190;
  const LIFT = 150;
  const say = (text: string, col = '#fff4d6') => D.ui.showToast(text, col);

  function startScene(id: string) {
    dlg = new DialogueRunner(s, SCENES, id);
    reported = 0;
    P.tx = null; pending = null;
  }
  function closeDialogue() {
    if (!dlg) return;
    flushReport();
    const ev = dlg.report.events.slice();
    dlg = null;
    showPortrait = 0;
    game.markDirty(); game.save();
    for (const e of [...ev, ...afterDialogue]) handleEvent(e);
    afterDialogue = [];
  }
  let reported = 0;
  function flushReport() {
    if (!dlg) return;
    const msgs = dlg.report.messages;
    for (; reported < msgs.length; reported++) say(msgs[reported].text, msgs[reported].col);
    for (const e of dlg.report.events) if (e === 'showPortrait') showPortrait = Math.max(showPortrait, 0.001);
  }
  function handleEvent(e: string) {
    if (e === 'kindle') startKindle();
    if (e === 'openMarket') panel = 'market';
    if (e === '__dive') dive();
    if (e === '__sky') climb();
    if (e === '__fold') fold();
    if (e === '__well') descend();
    if (e === '__iron') toIron();
  }

  // ---------------- story routing: which scene a person or place plays now ----------------
  function sceneForNpc(id: CharId): string {
    const f = s.odyssey.flags, q = s.odyssey.quests;
    switch (id) {
      case 'cassius': return f.metCass ? 'cassius_idle' : 'cassius_meet';
      case 'wren':
        if (!f.metWren) return 'wren_meet';
        if (q.q_lamp === 'active') return canKindle(s) ? 'wren_lamp' : 'wren_lamp_short';
        if (s.odyssey.lampsLit === 1 && canKindle(s)) return 'wren_lamp2';
        if (s.odyssey.lampsLit === 2 && canKindle(s)) return 'wren_lamp3';
        if (s.odyssey.lampsLit === 3 && canKindle(s)) return 'wren_lamp4';
        if (s.odyssey.lampsLit === 4 && canKindle(s)) return 'wren_lamp5';
        if (q.q_painter === 'active') return 'wren_remind';
        return 'wren_idle';
      case 'brine': return f.metBrine ? 'brine_idle' : 'brine_meet';
      case 'painter': return 'painter_idle';
      default: return 'wren_idle';
    }
  }
  function interactLandmark(l: Landmark) {
    const f = s.odyssey.flags, q = s.odyssey.quests;
    switch (l.kind) {
      case 'tidegate':
        if (!f.sawTideGate) { startScene('tidegate_first'); afterDialogue.push('__dive'); return; }
        dive(); return;
      case 'plaque': startScene('plaque'); return;
      case 'note': startScene('note_d'); return;
      case 'market': startScene(f.metBrine ? 'brine_idle' : 'brine_meet'); return;
      case 'archive': panel = 'archive'; return;
      case 'lighthouse':
        if (!f.metWren) { startScene('wren_meet'); return; }
        panel = 'lamp'; return;
      case 'studio':
        if (f.metPainter) { panel = 'studio'; D.audio.musicSet(ODYSSEY_MOODS.studio); return; }
        if (q.q_painter === 'active') { startScene('painter_meet'); return; }
        startScene('studio_locked'); return;
      case 'skystair':
        if (!isOpen(s, l)) { startScene('skystair_dead'); return; }
        if (!f.sawSkyStair) { startScene('skystair_wind'); afterDialogue.push('__sky'); return; }
        climb(); return;
      case 'well':
        if (isOpen(s, l)) { if (!f.sawWell) { startScene('well_first'); afterDialogue.push('__well'); return; } descend(); return; }
        break;
      case 'irongate':
        if (isOpen(s, l)) {
          if (view === '2d') { startScene(f.folded ? 'irongate_fold_again' : 'irongate_fold'); afterDialogue.push('__fold'); return; }
          if (f.ironArrived) { toIron(); return; }
          startScene('irongate_open'); afterDialogue.push('__iron'); return;
        }
        break;
    }
    {
        s.odyssey.flags.__closedText = isOpen(s, l) ? `${l.name}. ${l.sub ?? ''} (This place opens in a later chapter.)` : `${l.name} — dark. ${l.sub ?? ''} It wakes when lamp ${ROMAN[l.needLamp ?? 0]} is lit.`;
        startScene('closed');
    }
  }
  function toIron() {
    s.odyssey.nexusX = P.x;
    game.travel('irontide', undefined, { kind: 'fold', fromCol: '#3a2a4a', toCol: '#5a4a36', world: 'irontide', label: 'Iron Tide' });
  }
  function descend() {
    s.odyssey.nexusX = P.x;
    game.travel('grotto', undefined, { kind: 'ink', fromCol: view === '3d' ? '#3a2a4a' : '#2a1a3a', toCol: '#0a3a3a', world: 'grotto', label: 'The Still Grotto' });
  }
  function fold() {
    s.odyssey.nexusX = P.x;
    if (view === '2d') game.travel('nexus3d', undefined, { kind: 'fold', fromCol: '#2a1a3a', toCol: '#3a2a4a', world: 'nexus', label: 'The Fold' });
    else game.travel('nexus2d', undefined, { kind: 'fold', fromCol: '#3a2a4a', toCol: '#2a1a3a', world: 'nexus' });
  }
  function climb() {
    s.odyssey.nexusX = P.x;
    game.travel('skyward', undefined, { kind: 'rise', fromCol: '#2a1a3a', toCol: '#bfe6ff', world: 'skyward', label: 'Skyward' });
  }
  function dive() {
    s.odyssey.nexusX = P.x;
    game.travel('deep', undefined, { kind: 'ink', fromCol: '#2a1a3a', toCol: '#0a3a4a', world: 'deep', label: 'The Deep' });
  }

  // ---------------- the first lamp ----------------
  let kindled = 1;
  function startKindle() {
    if (canKindle(s)) {
      s.odyssey.lampsLit += 1; kindled = s.odyssey.lampsLit; s.odyssey.chapter = Math.max(s.odyssey.chapter, kindled);
      applyEffects(s, { lore: [kindled === 1 ? 'LOG-0003' : kindled === 2 ? 'HYMN-2:1' : kindled === 3 ? 'HYMN-2:2' : kindled === 4 ? 'HYMN-4:1' : 'HYMN-5:1'] });
      game.markDirty(); game.save(true);
      cine = { kind: 'kindle', t: 0 }; panel = null;
      D.audio.musicSet(null);
    }
  }

  // ---------------- realm ----------------
  const realm: Realm & { debug: unknown } = {
    id: view === '2d' ? 'nexus2d' : 'nexus3d', dim: view, world: 'nexus',
    enter(state, from) {
      s = state; t = 0; dlg = null; panel = null; pending = null; card = null; showPortrait = 0;
      if (view === '3d') { const sc = sharedScene(game); sc.show(true); sc.snapCamera(); focusLH = 0; }
      litShown = s.odyssey.lampsLit;
      document.title = 'Deepmaw: Odyssey';
      // the Deep's relics carry tablets: file them in the Archive
      const before = s.lore.found.length;
      D.data.STAGES.forEach((st: { id: string }, si: number) => (s.deep.relics[st.id] || []).forEach((on: boolean, k: number) => { if (on) { const id = relicLoreId(si, k); if (!s.lore.found.includes(id)) s.lore.found.push(id); } }));
      const gained = s.lore.found.length - before;
      if (from === 'deep') { P.x = LM.tidegate.x + 110; P.face = 1; }
      else if (from === 'skyward') { P.x = LM.skystair.x - 90; P.face = -1; }
      else if (from === 'grotto') { P.x = LM.well.x - 80; P.face = -1; }
      else if (from === 'irontide') { P.x = LM.irongate.x - 90; P.face = -1; }
      else P.x = s.odyssey.nexusX || 520;
      if (view === '3d' && !s.odyssey.flags.folded) { s.odyssey.flags.folded = true; afterArrive = 'the_fold'; }
      P.tx = null;
      camX = clampCam(P.x - D.V.w * 0.45); lift = 0;
      D.audio.musicSet(s.odyssey.lampsLit >= 1 ? ODYSSEY_MOODS.nexusLit : ODYSSEY_MOODS.nexus);
      if (!s.odyssey.flags.arrived) { cine = { kind: 'wake', t: 0 }; P.x = 520; camX = clampCam(LIGHTHOUSE_X - D.V.w / 2); }
      else if (from === null) card = { title: `Welcome back, ${s.odyssey.name || 'Diver'}`, sub: `session ${String(s.odyssey.session).padStart(4, '0')}`, t: 0, dur: 3.2 };
      if (gained > 0 && s.odyssey.flags.arrived) say(`${gained} new tablet${gained > 1 ? 's' : ''} filed in the Archive`, '#c8b8ff');
      if (from === 'deep' && canKindle(s) && s.odyssey.quests.q_lamp === 'active') say('The Lighthouse can take your light. Find Wren.', '#fff1c8');
      if (from === 'skyward' && canKindle(s) && s.odyssey.lampsLit >= 1) say('The Lighthouse can take Skyward’s light. Find Wren.', '#fff1c8');
      if (afterArrive) { const sc0 = afterArrive; afterArrive = null; setTimeout0(() => startScene(sc0)); }
    },
    update(dt) {
      t += dt;
      const V = D.V;
      focusLH = D.util.damp(focusLH, cine?.kind === 'kindle' ? 1 : 0, 2.2, dt);
      // weather
      sky.next -= dt; sky.flash = Math.max(0, sky.flash - dt * 2.5);
      if (sky.bolt) { sky.bolt.a -= dt * 3; if (sky.bolt.a <= 0) sky.bolt = null; }
      if (sky.next <= 0) { sky.next = 6 + Math.random() * 9 + s.odyssey.lampsLit; sky.flash = 1; sky.bolt = { x: Math.random() * V.w, seed: (Math.random() * 1e6) | 0, a: 1 }; D.audio.noise(1.6, 0.12, 180, 0.6, 'lowpass', 0.35 + Math.random() * 0.5); }
      if (card) { card.t += dt; if (card.t > card.dur) card = null; }
      if (showPortrait > 0) showPortrait = Math.min(1, showPortrait + dt * 1.5);
      if (dlg) { dlg.tick(dt); flushReport(); }
      // cinematics
      if (cine) {
        cine.t += dt;
        if (cine.kind === 'wake') {
          const k = cine.t;
          if (k < 3.2) { camX = clampCam(LIGHTHOUSE_X - V.w / 2); lift = LIFT; if (!card && k < 0.1) card = { title: 'THE NEXUS', sub: 'a drowned city at the edge of sea and sky', t: 0, dur: 3.4 }; }
          else { const q = D.util.easeInOut(Math.min(1, (k - 3.2) / 3)); camX = clampCam(D.util.lerp(LIGHTHOUSE_X - V.w / 2, P.x - V.w * 0.45, q)); lift = LIFT * (1 - q); }
          if (k > 6.4) { cine = null; startScene('arrive'); }
        } else {
          const k = cine.t;
          camX = D.util.damp(camX, clampCam(LIGHTHOUSE_X - V.w / 2), 2.5, dt); lift = D.util.damp(lift, LIFT, 2.5, dt);
          if (k > 1.2) litShown = kindled - 1 + Math.min(1, (k - 1.2) / 2.6);
          if (k > 1.2 && k - dt <= 1.2) { D.audio.SFX.rumble(); }
          if (k > 3.8 && k - dt <= 3.8) { D.audio.SFX.victory(); [0, 0.6, 1.2].forEach((d) => D.audio.tone(D.audio.midi(62), 2.2, 'sine', 0.12, 1, d)); card = { title: `LAMP ${ROMAN[kindled]} — RELIT`, sub: ['', 'the Sky Stair stirs', 'the beam reaches the Steps', 'the Iron Gate wakes', 'the Forge remembers fire', 'the Rush strings its bunting', 'the Undertow opens', 'the Post Office sorts its letters'][kindled] ?? '', t: 0, dur: 3.6 }; }
          if (k > 7.6) { cine = null; litShown = kindled; D.audio.musicSet(ODYSSEY_MOODS.nexusLit); startScene(['', 'wren_after_lamp', 'wren_after_lamp2', 'wren_after_lamp3', 'wren_after_lamp4', 'wren_after_lamp5'][kindled] || 'wren_idle'); }
        }
        return;
      }
      if (pendingStart) { const f0 = pendingStart; pendingStart = null; f0(); }
      litShown = D.util.damp(litShown, s.odyssey.lampsLit, 3, dt);
      if (dlg || panel) { P.moving = false; lift = D.util.damp(lift, 0, 4, dt); return; }
      // walking
      let dir = 0;
      if (D.held('left')) dir -= 1;
      if (D.held('right')) dir += 1;
      if (view === '3d' && !dir) { if (D.held('up')) dir = P.face; else if (D.held('down')) dir = -P.face; }
      if (dir) { P.tx = null; pending = null; }
      else if (P.tx !== null) { const d = P.tx - P.x; if (Math.abs(d) < 6) P.tx = null; else dir = Math.sign(d); }
      P.moving = dir !== 0;
      if (dir) { P.face = dir; P.x += dir * 250 * dt; P.walk += dt * 9; }
      P.x = D.util.clamp(P.x, 140, NEXUS_WIDTH - 60);
      // arrive at a target → interact
      if (pending && Math.abs(P.x - pending.x) < 72) { const tg = pending; pending = null; P.tx = null; interact(tg); }
      // Cass intercepts you on the way up from the Steps
      if (s.odyssey.flags.arrived && !s.odyssey.flags.metCass && P.x > 600 && P.x < 760) { P.face = 1; startScene('cassius_meet'); }
      // camera: follow, and look up when near the Lighthouse (scale: you are small, it is not)
      camX = D.util.damp(camX, clampCam(P.x - V.w * 0.45 + P.face * 60), 4, dt);
      const centre = camX + V.w / 2, near = Math.max(0, 1 - Math.abs(centre - LIGHTHOUSE_X) / 1000);
      lift = D.util.damp(lift, LIFT * Math.pow(near, 1.4), 3, dt);
      s.odyssey.nexusX = P.x;
    },
    render() {
      const V = D.V, ctx = D.ctx;
      if (view === '3d') { render3d(); return; }
      D.setView();
      const c: Scene2D = { D, s, t, camX, lift, gy: gy(), lit: litShown, flash: sky.flash, quality: s.settings.quality === 'low' ? 0 : s.settings.quality === 'high' ? 2 : 1 };
      drawSky(c); drawLightning(c, sky.bolt); drawSkyline(c);
      const lights: { x: number; col: string; a: number }[] = [];
      const hot = nearest();
      ctx.save(); ctx.translate(-camX, lift);
      const lh = drawLighthouse(c, LIGHTHOUSE_X);
      lights.push({ x: LIGHTHOUSE_X, col: '#ffb35a', a: 0.6 }, { x: LM.tidegate.x, col: '#7fe3ff', a: 0.8 }, { x: LM.studio.x - 60, col: '#ffc890', a: 0.6 }, { x: LM.market.x, col: '#ffb35a', a: 0.9 });
      for (const l of LANDMARKS) { if (l.x - l.w < camX - 300 || l.x + l.w > camX + V.w + 300 + l.w) continue; drawLandmark(c, l, hot?.kind === 'lm' && hot.id === l.id); }
      drawLampPosts(c, lights);
      drawTownsfolk(c);
      if (s.odyssey.lampsLit >= 2) for (let i = 0; i < 3; i++) drawPenguin(D, 'crowd', LM.skystair.x - 150 + i * 36, gy(), { t, scale: 0.5, face: i === 1 ? -1 : 1, flap: Math.sin(t * 2 + i) * 0.3 });
      for (const n of npcPlacements(s)) {
        if (n.x < camX - 100 || n.x > camX + V.w + 100) continue;
        const talking = dlg?.line?.s === n.id;
        const face = Math.abs(P.x - n.x) < 300 ? Math.sign(P.x - n.x) || n.face : n.face;
        drawPerson(D, CHARS[n.id], n.x, gy(), { face, t, talk: talking ? 1 : 0 });
        if (!s.rel[n.id].met && !dlg) D.ui.glow(n.x, gy() - 120, 16, '#ffe28a', 0.5 + 0.4 * Math.sin(t * 4));
      }
      drawDiver(D, P.x, gy(), { face: P.face, walk: P.walk, moving: P.moving, form: s.deep.form, t, lantern: !!s.odyssey.flags.cos_lantern, morph: s.sky.morphSeen });
      if (s.odyssey.flags.cos_lantern) lights.push({ x: P.x + 10 * P.face, col: '#ffb35a', a: 0.8 });
      // labels over the thing you'd interact with
      if (hot && !dlg && !panel && !cine) {
        const label = hot.kind === 'npc' ? `${CHARS[hot.id].name}` : LM[hot.id].name;
        const y = hot.kind === 'npc' ? gy() - 140 : gy() - Math.min(LM[hot.id].h, 300) - 24;
        ctx.font = `600 15px ${D.util.FONT_U}`; const w = ctx.measureText(label).width + 70;
        D.ui.panel(hot.x - w / 2, y - 16, w, 32, 'rgba(14,10,22,0.85)', 'rgba(201,162,74,0.6)', 16);
        D.ui.txt(label, hot.x - 14, y, 15, '#fff1c8', 'center', D.util.FONT_U, 600);
        D.ui.txt('E', hot.x + w / 2 - 20, y, 12, '#c9a24a', 'center', FONT_M, 600);
      }
      ctx.restore();
      drawWater(c, lights);
      drawBeam(c, lh.lampX, lh.lampY);
      drawFog(c);
      drawRain(c, 0);
      // HUD
      if (!cine) hud();
      if (showPortrait > 0 && dlg) drawPortraitReveal(showPortrait);
      if (card) titleCard(D, card.title, card.sub, card.t / card.dur);
      if (cine) { D.ui.txt('click to skip', V.w - 20, V.h - 18, 12, 'rgba(255,241,200,0.4)', 'right'); if (D.Input.clicks.length && cine.kind === 'wake') { cine.t = 99; card = null; D.Input.clicks.length = 0; } }
      if (dlg) dialogueBox();
      else if (panel) drawPanel();
      else if (!cine) worldInput();
    },
    exit(): RealmResult { s.odyssey.nexusX = P.x; dlg = null; panel = null; cine = null; if (view === '3d') sharedScene(game).show(false); return {}; },
    debug: null,
  };

  // ---------------- the 3D rendering ----------------
  let focusLH = 0;
  let afterArrive: string | null = null;
  let pendingStart: (() => void) | null = null;
  function setTimeout0(f: () => void) { pendingStart = f; }
  function render3d() {
    const V = D.V, ctx = D.ctx, sc = sharedScene(game);
    sc.quality = s.settings.quality;
    const hot = nearest();
    sc.render(s, { px: P.x, face: P.face, walk: P.walk, moving: P.moving, t, lit: litShown, focusLH, hot: hot && !dlg && !panel ? hot.id : null });
    // the 2D canvas becomes a transparent layer for the HUD, labels, dialogue and panels
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, D.cv.width, D.cv.height); ctx.restore();
    D.setView();
    // a soft vignette and a little lightning, so the 3D city sits in the same weather as the 2D one
    const vg = ctx.createRadialGradient(V.w / 2, V.h / 2, V.h * 0.4, V.w / 2, V.h / 2, V.w * 0.75);
    vg.addColorStop(0, 'rgba(10,6,20,0)'); vg.addColorStop(1, 'rgba(10,6,20,0.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, V.w, V.h);
    if (sky.flash > 0) { ctx.fillStyle = `rgba(200,200,255,${sky.flash * 0.25})`; ctx.fillRect(0, 0, V.w, V.h); }
    if (hot && !dlg && !panel && !cine) {
      const label = hot.kind === 'npc' ? `${CHARS[hot.id].name}` : LM[hot.id].name;
      const pr = sc.project(hot.x, hot.kind === 'npc' ? 150 : Math.min(LM[hot.id].h, 300) + 30, hot.kind);
      if (pr.vis) {
        ctx.font = `600 15px ${D.util.FONT_U}`; const w = ctx.measureText(label).width + 70;
        const x = D.util.clamp(pr.x, w / 2 + 10, V.w - w / 2 - 10), y = D.util.clamp(pr.y, 80, V.h - 200);
        D.ui.panel(x - w / 2, y - 16, w, 32, 'rgba(14,10,22,0.85)', 'rgba(201,162,74,0.6)', 16);
        D.ui.txt(label, x - 14, y, 15, '#fff1c8', 'center', D.util.FONT_U, 600);
        D.ui.txt('E', x + w / 2 - 20, y, 12, '#c9a24a', 'center', FONT_M, 600);
      }
    }
    if (!cine) hud();
    if (showPortrait > 0 && dlg) drawPortraitReveal(showPortrait);
    if (card) titleCard(D, card.title, card.sub, card.t / card.dur);
    if (dlg) dialogueBox();
    else if (panel) drawPanel();
    else if (!cine) worldInput3d();
  }
  function worldInput3d() {
    const V = D.V, sc = sharedScene(game);
    if (D.hit('pause')) { panel = 'menu'; return; }
    if (D.Input.pressed['KeyE'] || D.Input.pressed['Enter']) { const n = nearest(); if (n) interact(n); return; }
    // W / S walk the way you're facing / turn back (the camera follows on its own)
    for (const ck of D.Input.clicks.splice(0)) {
      const hit = sc.pick((ck.x * V.sc) / V.dpr, (ck.y * V.sc) / V.dpr);
      if (!hit) continue;
      if (hit.kind === 'ground') { P.tx = hit.x; pending = null; continue; }
      const tg: Target = { kind: hit.kind, id: hit.id!, x: hit.x };
      pending = tg; P.tx = tg.x + (P.x < tg.x ? -64 : 64);
      if (Math.abs(P.x - tg.x) < 70) { pending = null; P.tx = null; interact(tg); }
    }
  }

  // ---------------- interaction targets ----------------
  function targets(): Target[] {
    const out: Target[] = [];
    for (const n of npcPlacements(s)) out.push({ kind: 'npc', id: n.id, x: n.x });
    for (const l of LANDMARKS) if (l.kind !== 'steps') out.push({ kind: 'lm', id: l.id, x: l.kind === 'lighthouse' ? l.x : l.x });
    return out;
  }
  function nearest(): Target | null {
    let best: Target | null = null, bd = 110;
    for (const tg of targets()) { const d = Math.abs(tg.x - P.x); if (d < bd) { bd = d; best = tg; } }
    return best;
  }
  function interact(tg: Target) {
    if (tg.kind === 'npc') { P.face = Math.sign(tg.x - P.x) || P.face; startScene(sceneForNpc(tg.id as CharId)); }
    else interactLandmark(LM[tg.id]);
  }
  function clampCam(x: number) { return D.util.clamp(x, 0, NEXUS_WIDTH - D.V.w + 200); }

  function worldInput() {
    const ctx = D.ctx, V = D.V;
    if (D.hit('pause')) { panel = 'menu'; return; }
    if (D.Input.pressed['KeyE'] || D.Input.pressed['Enter']) { const n = nearest(); if (n) interact(n); return; }
    for (const ck of D.Input.clicks.splice(0)) {
      const wx = ck.x + camX, wy = ck.y - lift;
      let hitT: Target | null = null;
      for (const n of npcPlacements(s)) if (Math.abs(wx - n.x) < 30 && wy > gy() - 130 && wy < gy() + 10) hitT = { kind: 'npc', id: n.id, x: n.x };
      if (!hitT) for (const l of LANDMARKS) {
        if (l.kind === 'steps') continue;
        const hw = l.kind === 'lighthouse' ? 150 : Math.max(40, l.w / 2), top = gy() - Math.min(l.h, l.kind === 'lighthouse' ? 900 : l.h) - 40;
        if (Math.abs(wx - l.x) < hw && wy > top && wy < gy() + 20) { hitT = { kind: 'lm', id: l.id, x: l.x }; break; }
      }
      if (hitT) { pending = hitT; P.tx = hitT.x + (P.x < hitT.x ? -64 : 64); if (Math.abs(P.x - hitT.x) < 70) { pending = null; P.tx = null; interact(hitT); } }
      else { P.tx = D.util.clamp(wx, 140, NEXUS_WIDTH - 60); pending = null; }
    }
    void ctx; void V;
  }

  // ---------------- HUD ----------------
  function hud() {
    const V = D.V, ctx = D.ctx;
    D.ui.txt(s.odyssey.name || 'Diver', 24, 30, 22, '#fff1c8', 'left', FONT_G, 700);
    D.ui.txt(`SESSION ${String(s.odyssey.session).padStart(4, '0')}`, 24, 54, 11, 'rgba(255,241,200,0.5)', 'left', FONT_M, 600);
    D.ui.pearlCount(24, 82, s.deep.pearls, 18);
    if (s.wallet.tideMarks) D.ui.txt(`◉ ${s.wallet.tideMarks} Tide Mark${s.wallet.tideMarks > 1 ? 's' : ''}`, 24, 108, 13, '#9fe0c0', 'left', D.util.FONT_U, 600);
    // the fourteen lamps
    const cx = V.w / 2, n = 14;
    for (let i = 0; i < n; i++) {
      const x = cx - (n - 1) * 11 + i * 22, on = i < s.odyssey.lampsLit;
      if (on) D.ui.glow(x, 26, 14, '#fff1c8', 0.8);
      ctx.fillStyle = on ? '#fff6d8' : i === 13 ? 'rgba(255,120,140,0.35)' : 'rgba(255,241,200,0.18)';
      ctx.beginPath(); ctx.arc(x, 26, on ? 5 : 4, 0, Math.PI * 2); ctx.fill();
    }
    D.ui.txt('THE LIGHTHOUSE', cx, 48, 10, 'rgba(255,241,200,0.45)', 'center', FONT_M, 600);
    // quest tracker with a direction hint
    const active = Object.entries(s.odyssey.quests).filter(([, v]) => v === 'active').map(([k]) => k);
    let y = 92;
    for (const q of active.slice(0, 3)) {
      const tgt = QUEST_TARGET[q] ? LM[QUEST_TARGET[q]] : null;
      const arrow = tgt ? (Math.abs(tgt.x - P.x) < 100 ? '●' : tgt.x > P.x ? '→' : '←') : '';
      D.ui.txt(`${questName(q)}  ${arrow}`, V.w - 24, y, 14, '#ffe28a', 'right', D.util.FONT_U, 600);
      y += 22;
    }
    if (D.ui.button(V.w - 64, 14, 46, 40, '☰', { size: 18 })) panel = 'menu';
  }

  // ---------------- dialogue ----------------
  function dialogueBox() {
    const d = dlg!, V = D.V, ctx = D.ctx;
    const line = d.line, bw = Math.min(980, V.w - 60), bh = 156, bx = V.w / 2 - bw / 2, by = V.h - bh - 12;
    if (d.choosing) {
      const ch = d.choices();
      const cw = Math.min(700, V.w - 80);
      ch.forEach((c, i) => {
        const y = V.h - 30 - (ch.length - i) * 62;
        if (D.ui.button(V.w / 2 - cw / 2, y, cw, 52, `${i + 1}.  ${resolve(c.t, d.ctx)}`, { size: 16 }) || D.Input.pressed['Digit' + (i + 1)]) { D.audio.SFX.click(); d.choose(i); flushReport(); if (d.done) closeDialogue(); }
      });
      return;
    }
    if (!line) { closeDialogue(); return; }
    gothicPanel(D, bx, by, bw, bh, 0.92);
    const sp = line.s;
    let tx = bx + 30, tw = bw - 60;
    if (sp !== 'narr' && sp !== 'sys') {
      // bust
      ctx.save(); ctx.beginPath(); ctx.rect(bx + 12, by + 4, 150, bh - 8); ctx.clip();
      if (sp === 'you') drawDiver(D, bx + 90, by + bh + 120, { face: 1, walk: 0, moving: false, form: s.deep.form, t, scale: 2, morph: s.sky.morphSeen });
      else if (CHARS[sp]) drawPerson(D, CHARS[sp], bx + 88, by + bh + 62, { face: 1, t, scale: 1.75, talk: d.shown < d.text().length ? 1 : 0 });
      ctx.restore();
      tx = bx + 180; tw = bw - 210;
      const nm = sp === 'you' ? (s.odyssey.name || 'You') : CHARS[sp]?.name ?? sp;
      D.ui.txt(nm, tx, by + 28, 20, sp === 'you' ? '#bff8ee' : CHARS[sp]?.color ?? '#fff', 'left', FONT_G, 700);
      if (sp !== 'you' && CHARS[sp]) D.ui.txt(relName(s, sp as CharId), tx + ctx.measureText(nm).width + 14, by + 29, 11, 'rgba(255,241,200,0.45)', 'left', FONT_M, 600);
    }
    const txt = d.text();
    if (sp === 'narr') typeText(D, txt, tx, by + 34, tw, 21, '#e8e0f0', d.shown, FONT_G, 500, 1.4);
    else if (sp === 'sys') typeText(D, txt, tx, by + 34, tw, 15, '#9fe0c0', d.shown, FONT_M, 400, 1.6);
    else typeText(D, txt, tx, by + 60, tw, 18, '#f4eef8', d.shown, D.util.FONT_U, 500, 1.45);
    if (d.shown >= txt.length) D.ui.txt('▸', bx + bw - 26, by + bh - 22, 16, `rgba(255,241,200,${0.5 + 0.4 * Math.sin(t * 5)})`, 'center');
    if (D.Input.clicks.length || D.Input.pressed['Space'] || D.Input.pressed['Enter'] || D.Input.pressed['KeyE']) {
      D.Input.clicks.length = 0;
      d.advance(); flushReport();
      if (d.done) closeDialogue();
    }
  }
  function drawPortraitReveal(k: number) {
    const V = D.V, ctx = D.ctx;
    const h = Math.min(V.h - 260, 420), w = h * (440 / 560), x = V.w / 2 - w / 2, y = 40 + (1 - D.util.easeOut(k)) * 30;
    ctx.globalAlpha = Math.min(1, k * 1.5);
    D.ui.glow(V.w / 2, y + h / 2, h * 0.8, '#ffc890', 0.35);
    ctx.drawImage(portraitCanvas(s), x, y, w, h);
    ctx.globalAlpha = 1;
  }

  // ---------------- panels ----------------
  function closeBtn(x: number, y: number) { if (D.ui.button(x, y, 110, 40, 'Close', { size: 15 }) || D.hit('pause')) { panel = null; D.audio.musicSet(s.odyssey.lampsLit >= 1 ? ODYSSEY_MOODS.nexusLit : ODYSSEY_MOODS.nexus); } }
  function drawPanel() {
    const V = D.V, ctx = D.ctx;
    ctx.fillStyle = 'rgba(4,2,10,0.55)'; ctx.fillRect(0, 0, V.w, V.h);
    const w = Math.min(1000, V.w - 60), h = Math.min(620, V.h - 60), x = V.w / 2 - w / 2, y = V.h / 2 - h / 2;
    gothicPanel(D, x, y, w, h);
    switch (panel) {
      case 'lamp': lampPanel(x, y, w, h); break;
      case 'studio': studioPanel(x, y, w, h); break;
      case 'market': marketPanel(x, y, w, h); break;
      case 'archive': archivePanel(x, y, w, h); break;
      case 'menu': menuPanel(x, y, w, h); break;
      case 'people': peoplePanel(x, y, w, h); break;
    }
  }
  function lampPanel(x: number, y: number, w: number, h: number) {
    const ctx = D.ctx;
    D.ui.txt('The Lamp Room', x + 30, y + 40, 32, '#fff1c8', 'left', FONT_G, 700);
    D.ui.txt('Fourteen lamps. Twelve are lit with what you gather; one with what you lose; one by someone else.', x + 30, y + 72, 14, 'rgba(240,230,220,0.7)', 'left', FONT_G, 500);
    const cx = x + 220, cy = y + h / 2 + 30, R = 150;
    D.ui.glow(cx, cy, R * 1.4, '#fff1c8', 0.08 + s.odyssey.lampsLit * 0.03);
    LAMPS.forEach((L, i) => {
      const a = -Math.PI / 2 + (i / 14) * Math.PI * 2, lx = cx + Math.cos(a) * R, ly = cy + Math.sin(a) * R, on = i < s.odyssey.lampsLit;
      if (on) D.ui.glow(lx, ly, 34, '#fff1c8', 0.9);
      ctx.fillStyle = on ? '#fff6d8' : i === 13 ? 'rgba(255,120,140,0.4)' : 'rgba(255,241,200,0.16)';
      ctx.beginPath(); ctx.arc(lx, ly, on ? 11 : 9, 0, Math.PI * 2); ctx.fill();
      D.ui.txt(ROMAN[i + 1], cx + Math.cos(a) * (R + 30), cy + Math.sin(a) * (R + 30), 13, on ? '#fff1c8' : 'rgba(255,241,200,0.4)', 'center', FONT_G, 700);
    });
    D.ui.txt(`${s.odyssey.lampsLit} / 14`, cx, cy, 30, '#fff1c8', 'center', FONT_G, 700);
    // the next lamp
    const L = nextLamp(s), rx = x + 440, rw = w - 470;
    let yy = y + 130;
    if (L && L.world !== 'none') {
      D.ui.txt(`Lamp ${ROMAN[L.n]}`, rx, yy, 24, '#fff1c8', 'left', FONT_G, 700); yy += 30;
      D.ui.txt(`Chapter ${L.chapter}`, rx, yy, 15, 'rgba(240,230,220,0.75)', 'left', FONT_G, 500); yy += 34;
      const have = L.world === 'refraction' ? 0 : worldLight(s, L.world as never);
      const worldName: Record<string, string> = { deep: 'the Deep', skyward: 'Skyward', irontide: 'Iron Tide', grotto: 'the Grotto', armada: 'the Grey Armada', smallworld: 'the Small World', refraction: 'the Refraction' };
      D.ui.txt(`Needs ${L.need} Light from ${worldName[L.world]}`, rx, yy, 16, '#f4eef8'); yy += 28;
      const k = Math.min(1, have / L.need);
      D.ui.rr(rx, yy - 6, rw, 12, 6); ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.fill();
      D.ui.rr(rx, yy - 6, rw * k, 12, 6); ctx.fillStyle = '#fff1c8'; ctx.fill();
      D.ui.txt(`${Math.floor(have * 10) / 10} / ${L.need}`, rx + rw, yy + 22, 13, 'rgba(255,241,200,0.7)', 'right'); yy += 50;
      if (L.world === 'deep') { yy = D.ui.wrap('Light from the Deep: 1 per boss beaten, ½ per relic, ¼ per star. Dive through the Tide Gate to gather more.', rx, yy, rw, 13.5, 'rgba(240,230,220,0.65)'); yy += 6; }
      D.ui.txt(`When lit, it opens: ${L.opens}`, rx, yy + 10, 14, '#9fe0c0', 'left', D.util.FONT_U, 600); yy += 50;
      if (L.world === 'skyward') { yy = D.ui.wrap('Light from Skyward: 1½ per buoy reached, ½ per far mark, 1 per defense star, ½ per Heroic or Iron badge. Climb the Sky Stair to gather more.', rx, yy, rw, 13.5, 'rgba(240,230,220,0.65)'); yy += 6; }
      const storyOk = L.n !== 1 || s.odyssey.quests.q_lamp === 'active';
      const built = L.world === 'deep' || L.world === 'skyward' || L.world === 'grotto' || L.world === 'irontide';
      const ready = canKindle(s) && storyOk && built;
      if (L.n === 1 && !storyOk) D.ui.wrap('Wren won’t let you near the lamps until the Painter has looked at you.', rx, yy, rw, 14, '#ff9a8a');
      else if (!built) D.ui.wrap('This lamp waits for a world that hasn’t opened yet.', rx, yy, rw, 14, 'rgba(240,230,220,0.6)');
      if (D.ui.button(rx, y + h - 80, 220, 50, ready ? 'Kindle the lamp' : 'Not yet', { primary: ready, disabled: !ready, size: 17 })) { panel = null; if (L.n === 1) startKindle(); else startScene(['', '', 'wren_lamp2', 'wren_lamp3', 'wren_lamp4', 'wren_lamp5', 'wren_lamp4', 'wren_lamp5'][L.n] || 'wren_lamp4'); }
    }
    closeBtn(x + w - 140, y + h - 70);
  }
  function studioPanel(x: number, y: number, w: number, h: number) {
    const ph = h - 60, pw = ph * (440 / 560);
    D.ctx.drawImage(portraitCanvas(s), x + 30, y + 30, pw, ph);
    const rx = x + 60 + pw, rw = w - pw - 90;
    D.ui.txt('Your Portrait', rx, y + 50, 30, '#fff1c8', 'left', FONT_G, 700);
    const spec = portraitSpec(s);
    let yy = D.ui.wrap(`Today you are ${describePortrait(spec)}.`, rx, y + 92, rw, 16, '#f4eef8', 1.45, 'left', 500);
    yy += 12;
    D.ui.txt('What the paint remembers', rx, yy, 13, 'rgba(255,241,200,0.55)', 'left', FONT_M, 600); yy += 24;
    const labels: Record<string, [string, string]> = { warmth: ['cold', 'warm'], guard: ['open', 'guarded'], mirth: ['solemn', 'playful'], sorrow: ['light', 'grieving'], courage: ['careful', 'bold'], wonder: ['jaded', 'curious'] };
    for (const k of TRAIT_KEYS) {
      const v = s.traits[k] / 10;
      D.ui.txt(labels[k][0], rx, yy, 12, 'rgba(240,230,220,0.6)'); D.ui.txt(labels[k][1], rx + rw, yy, 12, 'rgba(240,230,220,0.6)', 'right');
      const bx = rx + 70, bw = rw - 140;
      D.ctx.fillStyle = 'rgba(255,255,255,0.12)'; D.ctx.fillRect(bx, yy - 2, bw, 4);
      D.ctx.fillStyle = '#e8a0c8'; D.ctx.beginPath(); D.ctx.arc(bx + bw / 2 + v * bw / 2, yy, 6, 0, Math.PI * 2); D.ctx.fill();
      yy += 24;
    }
    yy += 6;
    D.ui.txt('Worlds in the paint', rx, yy, 13, 'rgba(255,241,200,0.55)', 'left', FONT_M, 600); yy += 22;
    const wn: Record<string, string> = { deep: 'the Deep', skyward: 'Skyward', irontide: 'Iron Tide', grotto: 'the Grotto', armada: 'the Armada', smallworld: 'the Small World' };
    for (const [k, v] of Object.entries(spec.weights)) { if (v < 0.01) continue; D.ui.txt(`${wn[k]}  ${Math.round(v * 100)}%`, rx, yy, 13, '#f4eef8'); yy += 20; }
    if (D.ui.button(rx, y + h - 80, 200, 46, 'Save as image', { primary: true, size: 15 })) { exportPortraitPNG(s); say('Portrait saved to your Downloads', '#e8a0c8'); }
    closeBtn(x + w - 140, y + h - 74);
  }
  function marketPanel(x: number, y: number, w: number, h: number) {
    D.ui.txt('Mother Brine’s Market', x + 30, y + 42, 30, '#9fe0c0', 'left', FONT_G, 700);
    D.ui.txt('“Everything you’ll need, sprat.”  Mortimer watches your pearls.', x + 30, y + 74, 14, 'rgba(240,230,220,0.7)', 'left', FONT_G, 500);
    D.ui.pearlCount(x + w - 30, y + 44, s.deep.pearls, 24, 'right');
    MARKET.forEach((it, i) => {
      const iy = y + 110 + i * 130, owned = it.once && !!s.odyssey.flags['bought_' + it.id];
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
    closeBtn(x + w - 140, y + h - 70);
  }
  function archivePanel(x: number, y: number, w: number, h: number) {
    const found = LORE.filter((e) => s.lore.found.includes(e.id));
    D.ui.txt('The Archive', x + 30, y + 42, 30, '#c8b8ff', 'left', FONT_G, 700);
    D.ui.txt(`${found.length} of ${LORE.length} fragments in this Facet`, x + 30, y + 72, 13, 'rgba(240,230,220,0.6)', 'left', FONT_M, 600);
    const lw = 300, ly = y + 96, rowH = 26, maxRows = Math.floor((h - 170) / rowH);
    if (!archiveSel && found.length) archiveSel = found[0].id;
    found.slice(0, maxRows).forEach((e, i) => {
      const yy = ly + i * rowH, sel = e.id === archiveSel, unread = !s.lore.read.includes(e.id);
      if (sel) { D.ctx.fillStyle = 'rgba(200,184,255,0.15)'; D.ctx.fillRect(x + 24, yy - 11, lw, 24); }
      D.ui.txt(`${unread ? '• ' : ''}${e.id}`, x + 34, yy, 12, '#c8b8ff', 'left', FONT_M, 600);
      D.ui.txt(e.title, x + 130, yy, 14, sel ? '#fff' : 'rgba(240,230,220,0.8)', 'left', FONT_G, 700);
      if (D.clickIn(x + 24, yy - 12, lw, rowH)) { archiveSel = e.id; D.audio.SFX.click(); }
    });
    if (found.length > maxRows) D.ui.txt(`+${found.length - maxRows} more (scrolling arrives with the full Archive)`, x + 34, ly + maxRows * rowH, 11, 'rgba(240,230,220,0.5)');
    const e = archiveSel ? LORE_BY_ID[archiveSel] : null;
    const rx = x + lw + 60, rw = w - lw - 90;
    if (e) {
      if (!s.lore.read.includes(e.id)) s.lore.read.push(e.id);
      D.ui.txt(e.title, rx, y + 120, 26, '#fff1c8', 'left', FONT_G, 700);
      D.ui.txt(`${e.id}  ·  ${e.src}`, rx, y + 150, 12, 'rgba(200,184,255,0.8)', 'left', FONT_M, 400);
      let yy = typeText(D, e.text.replace(/\{name\}/g, s.odyssey.name || 'Diver'), rx, y + 186, rw, 18, '#ece4f4', Infinity, FONT_G, 500, 1.5) + y + 196;
      D.ui.txt('see also', rx, yy, 12, 'rgba(240,230,220,0.5)', 'left', FONT_M, 600); yy += 22;
      let cx = rx;
      for (const cid of e.cites) {
        const known = s.lore.found.includes(cid), label = known ? cid : '???';
        D.ctx.font = `600 13px ${FONT_M}`; const cw = D.ctx.measureText(label).width + 20;
        if (D.ui.button(cx, yy - 14, cw, 28, label, { size: 12, disabled: !known })) archiveSel = cid;
        cx += cw + 8;
      }
    } else D.ui.wrap('Empty shelves. Relics from the Deep carry tablets; people and places in the Nexus leave fragments too.', rx, y + 130, rw, 16, 'rgba(240,230,220,0.7)');
    closeBtn(x + w - 140, y + h - 70);
  }
  function menuPanel(x: number, y: number, w: number, h: number) {
    D.ui.txt('The Nexus', x + 30, y + 42, 30, '#fff1c8', 'left', FONT_G, 700);
    const bw = 280, bx = x + 30;
    let by = y + 80;
    const row = (label: string, fn: () => void, o: { primary?: boolean; disabled?: boolean } = {}) => { if (D.ui.button(bx, by, bw, 38, label, { size: 14, ...o })) fn(); by += 44; };
    row('Resume', () => { panel = null; }, { primary: true });
    row('Your Portrait', () => { panel = 'studio'; }, { disabled: !s.odyssey.flags.metPainter });
    row('The Archive (lore)', () => { panel = 'archive'; });
    row('People', () => { panel = 'people'; });
    row('Dive into the Deep', () => { panel = null; dive(); });
    if (isOpen(s, LM.skystair)) row('Climb to Skyward', () => { panel = null; climb(); });
    if (isOpen(s, LM.well) && s.odyssey.flags.sawWell) row('Down the Grotto Well', () => { panel = null; descend(); });
    if (s.odyssey.flags.ironArrived) row('Through the Iron Gate', () => { panel = null; toIron(); });
    if (s.odyssey.flags.folded) row(view === '2d' ? 'See the city in 3D' : 'See the city in 2D', () => { panel = null; fold(); });
    row('Save codes (export / import)', () => game.openSaveCodes());
    row(D.SAVE.muted ? 'Sound: off' : 'Sound: on', () => D.audio.setMuted(!D.SAVE.muted));
    row(`Quality: ${s.settings.quality}`, () => { const q = ['low', 'medium', 'high'] as const; s.settings.quality = q[(q.indexOf(s.settings.quality) + 1) % 3]; game.markDirty(); });
    // right: controls and progress
    const rx = x + 360, rw = w - 390;
    let yy = y + 96;
    D.ui.txt('Controls', rx, yy, 13, 'rgba(255,241,200,0.55)', 'left', FONT_M, 600); yy += 24;
    for (const l of ['Click or tap: walk there / talk / open', 'A D or ← →: walk', 'E or Enter: interact with what’s nearest', '1 2 3: choose an answer', 'Esc: this menu   ·   M: mute']) { D.ui.txt(l, rx, yy, 14, '#f4eef8'); yy += 22; }
    yy += 16;
    D.ui.txt('Progress', rx, yy, 13, 'rgba(255,241,200,0.55)', 'left', FONT_M, 600); yy += 24;
    const mins = Math.floor(s.time.total / 60);
    for (const l of [`Lamps lit: ${s.odyssey.lampsLit} of 14`, `Deep: ${s.deep.cleared}/6 bosses, ${worldLight(s, 'deep').toFixed(1)} Light`, ...(s.odyssey.flags.skyArrived ? [`Skyward: ${s.sky.goal.filter(Boolean).length}/6 buoys, ${worldLight(s, 'skyward').toFixed(1)} Light`] : []), `Lore fragments: ${s.lore.found.length}`, `Time in this Facet: ${Math.floor(mins / 60)}h ${mins % 60}m`]) { D.ui.txt(l, rx, yy, 14, '#f4eef8'); yy += 22; }
    closeBtn(x + w - 140, y + h - 70);
  }
  function peoplePanel(x: number, y: number, w: number, h: number) {
    D.ui.txt('People', x + 30, y + 42, 30, '#fff1c8', 'left', FONT_G, 700);
    const met = (Object.keys(CHARS) as CharId[]).filter((id) => s.rel[id]?.met);
    if (!met.length) D.ui.txt('No one yet. Walk up the promenade.', x + 30, y + 90, 16, 'rgba(240,230,220,0.7)');
    met.forEach((id, i) => {
      const c = CHARS[id], r = s.rel[id], yy = y + 90 + i * 104;
      D.ctx.save(); D.ctx.beginPath(); D.ctx.rect(x + 30, yy - 10, 90, 96); D.ctx.clip(); drawPerson(D, c, x + 75, yy + 150, { face: 1, t, scale: 1.55 }); D.ctx.restore();
      D.ui.txt(c.name, x + 140, yy + 16, 20, c.color, 'left', FONT_G, 700);
      D.ui.txt(c.title, x + 140, yy + 40, 13, 'rgba(240,230,220,0.6)', 'left', FONT_G, 500);
      const lv = relLevel(r.aff), next = REL_LEVELS[lv + 1];
      D.ui.txt(relName(s, id), x + 140, yy + 64, 14, '#fff1c8', 'left', D.util.FONT_U, 700);
      const bx = x + 280, bw = w - 330, k = next ? (r.aff - REL_LEVELS[lv].at) / (next.at - REL_LEVELS[lv].at) : 1;
      D.ui.rr(bx, yy + 58, bw, 10, 5); D.ctx.fillStyle = 'rgba(255,255,255,0.1)'; D.ctx.fill();
      D.ui.rr(bx, yy + 58, bw * k, 10, 5); D.ctx.fillStyle = c.color; D.ctx.fill();
      if (next) D.ui.txt(`next: ${next.name}`, bx + bw, yy + 84, 11, 'rgba(240,230,220,0.5)', 'right');
    });
    closeBtn(x + w - 140, y + h - 70);
  }

  realm.debug = {
    get view() { return view; }, fold, get scene3d() { return view === '3d' ? sharedScene(game) : null; },
    get P() { return P; }, get dlg() { return dlg; }, get panel() { return panel; }, set panel(p: Panel) { panel = p; }, get cine() { return cine; },
    startScene, interactLandmark: (id: string) => interactLandmark(LM[id]), talk: (id: CharId) => startScene(sceneForNpc(id)), sceneForNpc,
    walkTo(x: number) { P.tx = x; }, get camX() { return camX; }, get lift() { return lift; },
  };
  return realm;
}
