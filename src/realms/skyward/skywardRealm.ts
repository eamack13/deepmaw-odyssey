// World 2: Skyward — the paper plane, the metamorphosis, and the defense of the nests (spec 2.7).
import type { Game } from '../../engine/game';
import type { Realm, RealmResult } from '../../engine/realm';
import type { GameState, CharId } from '../../state/gamestate';
import { FlightSim, ZONES, UPGRADES, MAX_TIER, upgradeCost, metamorphStage, craftTier, SEA, RAMP_TOP, type FlightStats, type FlightEvent } from './flight';
import { drawPilot, drawCraft, STAGE_NAMES, CRAFT_NAMES } from './flyer';
import { DefenseGame, mapList, type DefenseResult } from './defense/defense';
import { CHAPTER2 } from '../../story/chapter2';
import { DialogueRunner, applyEffects, type Scene } from '../../story/dialogue';
import { drawDialogue } from '../../story/dialogueView';
import { CHARS } from '../../story/characters';
import { drawPerson } from '../nexus/people';
import { gothicPanel, titleCard, FONT_G, FONT_M } from '../nexus/ui';
import { ODYSSEY_MOODS } from '../../engine/music';
import { worldLight, nextLamp } from '../../systems/light';

type Mode = 'hub' | 'zones' | 'upgrades' | 'nests' | 'flight' | 'results' | 'defense' | 'meta';
const SCENES: Record<string, Scene> = { ...CHAPTER2 };
const TAU = Math.PI * 2;
const SKY = { top: '#8fd0ff', mid: '#bfe6ff', low: '#fff1d0', cream: '#fffaf0', butter: '#ffe27a', coral: '#ff8a5c', ink: '#34475c' };
const TOWER_UNLOCKS: [string, number, string][] = [['jelly', 3, 'Jelly Coil'], ['kelp', 6, 'Kelp Snare'], ['beam', 10, 'Lighthouse Beam']];

export function skywardRealm(game: Game): Realm & { debug: unknown } {
  const D = game.deep;
  let s: GameState = game.state;
  let mode: Mode = 'hub';
  let t = 0;
  let dlg: DialogueRunner | null = null; let reported = 0; let afterDlg: (() => void) | null = null;
  let card: { title: string; sub: string; t: number; dur: number } | null = null;
  let sim: FlightSim | null = null; let zoneI = 0; let cam = { x: 0, y: -300, z: 1 };
  let trail: [number, number][] = [];
  let fx: { x: number; y: number; txt: string; col: string; t: number }[] = [];
  let parts: { x: number; y: number; vx: number; vy: number; life: number; col: string }[] = [];
  let results: ReturnType<FlightSim['results']> & { zone: number; dist: number; height: number; records: string[]; notes: string[] } | null = null;
  let defense: DefenseGame | null = null;
  let meta: { from: number; to: number; t: number } | null = null;
  let nestSel = 'nest-1';

  const K = () => s.skyward;
  /** Skyward's buttons: the original style needs a dark backdrop, so non-primary buttons get an ink pill. */
  const sbtn = (x: number, y: number, w: number, h: number, label: string, o: { primary?: boolean; disabled?: boolean; size?: number; key?: string | null } = {}) => {
    if (!o.primary) { D.ui.rr(x, y, w, h, Math.min(14, h / 2)); D.ctx.fillStyle = o.disabled ? 'rgba(52,71,92,0.35)' : '#3d5a78'; D.ctx.fill(); }
    return D.ui.button(x, y, w, h, label, o);
  };
  const stats = (): FlightStats => ({ ramp: K().up.ramp || 0, wings: K().up.wings || 0, body: K().up.body || 0, rockets: K().up.rockets || 0, glider: K().up.glider || 0, boosters: K().up.boosters || 0 });
  const say = (text: string, col = '#34475c') => D.ui.showToast(text, col === '#34475c' ? '#fff4d6' : col);

  function startScene(id: string, then?: () => void) { dlg = new DialogueRunner(s, SCENES, id); reported = 0; afterDlg = then ?? null; }
  function flush() { if (!dlg) return; const m = dlg.report.messages; for (; reported < m.length; reported++) say(m[reported].text, m[reported].col); }
  function endDialogue() {
    flush();
    const ev = dlg!.report.events; dlg = null; game.markDirty(); game.save();
    if (ev.includes('firstPage')) { K().firstPage = true; }
    const f = afterDlg; afterDlg = null; if (f) f();
  }

  // ---------------- unlocks: every world feeds the others ----------------
  function zoneOpen(i: number): { open: boolean; why: string } {
    const k = K();
    if (i === 0) return { open: true, why: '' };
    if (i === 1) return { open: (k.zones.shallows?.best ?? 0) >= 250, why: 'Fly 250 m over the Shallows' };
    if (i === 2) return { open: (k.maps['nest-1']?.stars ?? 0) > 0, why: 'Defend Puffin Point' };
    if (i === 3) return { open: (k.maps['nest-2']?.stars ?? 0) > 0, why: 'Defend the Twin Coves' };
    if (i === 4) return { open: (k.maps['nest-3']?.stars ?? 0) > 0, why: 'Defend Lighthouse Shoal' };
    return { open: k.rival.wins > 0, why: 'Beat Cassius over Midnight Hollow' };
  }
  function nestOpen(id: string): { open: boolean; why: string } {
    const b = K().best.dist;
    if (id === 'nest-1') return { open: K().runs > 0, why: 'Fly once to scout it' };
    if (id === 'nest-2') return { open: b >= 600, why: 'Scout it: fly 600 m' };
    return { open: b >= 1200, why: 'Scout it: fly 1,200 m' };
  }
  function refreshUnlocks(silent = false) {
    const k = K();
    let open = 1; for (let i = 1; i < ZONES.length; i++) if (zoneOpen(i).open) open = i + 1; else break;
    if (open > k.zonesOpen) { if (!silent) say(`New launch site: ${ZONES[open - 1].name}`, '#ffe27a'); k.zonesOpen = open; }
    for (const [id, need, name] of TOWER_UNLOCKS) if (k.parts >= need && !k.towers.includes(id)) { k.towers.push(id); if (!silent) say(`Tower unlocked: ${name}`, '#ffcf6a'); }
  }

  // ---------------- flight ----------------
  function launch(zone: number) {
    zoneI = zone; sim = new FlightSim(zone, stats(), (Date.now() & 0xffff) ^ (K().runs * 977));
    trail = []; fx = []; parts = []; mode = 'flight';
    cam = { x: -200, y: RAMP_TOP - 100, z: 1 };
    D.audio.musicSet(ZONES[zone].night ? ODYSSEY_MOODS.skyNight : ODYSSEY_MOODS.skyFlight);
    D.audio.SFX.dash();
  }
  function onEvent(e: FlightEvent) {
    const add = (txt: string, col: string) => fx.push({ x: e.x, y: e.y - 30, txt, col, t: 1.2 });
    const puff = (col: string, n = 10) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 140; parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7, col }); } };
    switch (e.kind) {
      case 'ring': add('RING +6', SKY.butter); puff('#ffe27a', 14); D.audio.SFX.bigpearl(); break;
      case 'skip': add('SKIP!', '#ffffff'); puff('#e8fbff', 18); D.audio.SFX.splash(); break;
      case 'flock': add('CAUGHT A RIDE!', '#ffffff'); puff('#ffffff', 12); D.audio.SFX.evolve(); break;
      case 'grab': add('GRABBED!', '#ff6a6a'); puff('#2f5a22', 14); D.audio.SFX.hurt(); break;
      case 'pearl': D.audio.SFX.pearl((Math.random() * 6) | 0); break;
      case 'paper': add('+1 paper', '#fbf7ec'); D.audio.SFX.click(); break;
      case 'part': add('TOWER PART!', '#ffcf6a'); puff('#ffcf6a', 20); D.audio.SFX.relic(); break;
      case 'burst': puff('#ffb060', 16); D.audio.SFX.dash(); break;
      case 'strike': add('ZAP', '#d8e0ff'); D.audio.SFX.zap(); break;
      case 'splash': puff('#e8fbff', 30); D.audio.SFX.splash(); D.audio.noise(0.8, 0.3, 700, 0.6, 'lowpass'); break;
      case 'launch': D.audio.tone(660, 0.3, 'triangle', 0.06, 1.5); break;
    }
  }
  function endFlight() {
    const f = sim!, r = f.results(), k = K(), z = ZONES[zoneI];
    const records: string[] = [], notes: string[] = [];
    const zs = (k.zones[z.id] ||= { best: 0, rings: 0 });
    if (f.dist > zs.best) { zs.best = Math.round(f.dist); }
    zs.rings = Math.max(zs.rings, f.ringsHit);
    if (f.dist > k.best.dist) { k.best.dist = Math.round(f.dist); records.push('Farthest flight'); }
    if (f.maxH > k.best.height) { k.best.height = Math.round(f.maxH); records.push('Highest climb'); }
    if (f.topV > k.best.speed) { k.best.speed = Math.round(f.topV); records.push('Fastest'); }
    const before = { n2: nestOpen('nest-2').open, n3: nestOpen('nest-3').open, n1: nestOpen('nest-1').open };
    k.runs++;
    s.deep.pearls += r.total; k.paper += r.paper; k.parts += r.parts;
    if (r.rivalBeaten) k.rival.wins++; else if (z.rival) k.rival.losses++;
    if (!before.n1 && nestOpen('nest-1').open) notes.push('Scouted from the air: Puffin Point. Something is crawling up the beach toward the nests.');
    if (!before.n2 && nestOpen('nest-2').open) notes.push('Scouted: the Twin Coves.');
    if (!before.n3 && nestOpen('nest-3').open) notes.push('Scouted: Lighthouse Shoal.');
    if (s.odyssey.quests.q_fly === 'active') { applyEffects(s, { quests: { q_fly: 'done', q_nest1: 'active' } }); notes.push('Pip says the nests are in trouble. Open "The Nests" to defend them.'); }
    refreshUnlocks();
    results = { ...r, zone: zoneI, dist: f.dist, height: f.maxH, records, notes };
    mode = 'results';
    game.markDirty(); game.save();
    D.audio.musicSet(ODYSSEY_MOODS.skyward);
  }
  function flightInput() {
    const f = sim!, V = D.V, I = D.Input;
    const ps = toScreen(f.x, f.y);
    let pitch: number | null = null, dir = 0;
    if (D.held('up')) dir -= 1;
    if (D.held('down')) dir += 1;
    if (!dir && I.mouseMode) pitch = Math.atan2(I.my - ps[1], 280);
    const boost = D.held('confirm') || D.Input.keys['Space'] || (I.mdown && !I.touch && pitch !== null) || (I.mdown && I.touch);
    const burst = !!D.Input.pressed['KeyB'];
    void V;
    return { pitch, pitchDir: dir, boost: !!boost, burst };
  }
  function toScreen(x: number, y: number): [number, number] {
    const V = D.V; return [(x - cam.x) * cam.z + V.w * 0.36, (y - cam.y) * cam.z + V.h * 0.5];
  }

  // ---------------- the metamorphosis ----------------
  function checkMeta() {
    const st = metamorphStage(K().up);
    if (st > K().stage) { meta = { from: K().stage, to: st, t: 0 }; K().stage = st; mode = 'meta'; D.audio.SFX.evolve(); game.markDirty(); }
  }

  // ---------------- realm ----------------
  const realm: Realm & { debug: unknown } = {
    id: 'skyward', dim: '2d', world: 'skyward',
    enter(state) {
      s = state; t = 0; mode = 'hub'; dlg = null; defense = null; results = null;
      refreshUnlocks(true);
      D.audio.musicSet(ODYSSEY_MOODS.skyward);
      if (!K().firstPage) { card = { title: 'SKYWARD', sub: 'a sky that is very, very happy to see you', t: 0, dur: 4 }; setTimeout(() => { if (!dlg && !K().firstPage) startScene('sky_arrive'); }, 0); }
      else card = null;
    },
    update(dt) {
      t += dt;
      if (card) { card.t += dt; if (card.t > card.dur) card = null; }
      if (dlg) { dlg.tick(dt); flush(); }
      for (const p of parts) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 120 * dt; }
      parts = parts.filter((p) => p.life > 0);
      for (const f of fx) { f.t -= dt; f.y -= 30 * dt; } fx = fx.filter((f) => f.t > 0);
      if (mode === 'meta' && meta) { meta.t += dt; }
      if (mode === 'defense' && defense) { defense.update(dt); return; }
      if (mode === 'flight' && sim && !dlg) {
        const f = sim;
        f.step(dt, flightInput());
        for (const e of f.events) onEvent(e); f.events.length = 0;
        if (f.launched) { trail.push([f.x, f.y]); if (trail.length > 160) trail.shift(); }
        // camera: follow, zoom out as you climb (the sky gets bigger)
        const z = Math.max(0.5, Math.min(1, 1 - (f.height - 50) / 480));
        cam.z = D.util.damp(cam.z, z, 2, dt);
        cam.x = D.util.damp(cam.x, f.x + Math.cos(f.th) * 140, 6, dt);
        cam.y = D.util.damp(cam.y, Math.min(f.y, -0.33 * D.V.h / cam.z), 5, dt);
        if (f.done && !f.events.length) { f.done = true; if ((f as unknown as { endT?: number }).endT === undefined) (f as unknown as { endT: number }).endT = 1.2; }
        const ef = f as unknown as { endT?: number };
        if (ef.endT !== undefined) { ef.endT -= dt; if (ef.endT <= 0) endFlight(); }
      }
    },
    render() {
      const V = D.V, ctx = D.ctx;
      D.setView();
      if (mode === 'defense' && defense) { defense.render(); return; }
      if (mode === 'flight' || (mode === 'results' && sim)) drawFlight();
      else drawHubScene();
      if (mode === 'flight') flightHud();
      if (card) titleCard(D, card.title, card.sub, card.t / card.dur, '#ffffff');
      if (dlg) { if (drawDialogue(D, s, dlg, t) === 'done') endDialogue(); else flush(); return; }
      switch (mode) {
        case 'hub': hubPanel(); break;
        case 'zones': zonesPanel(); break;
        case 'upgrades': upgradesPanel(); break;
        case 'nests': nestsPanel(); break;
        case 'results': resultsPanel(); break;
        case 'meta': metaPanel(); break;
      }
      void ctx; void V;
    },
    exit(): RealmResult { dlg = null; defense = null; return {}; },
    debug: null,
  };

  // ---------------- drawing: the hub (Pip's workshop on the cliff) ----------------
  function skyGradient(night: boolean) {
    const ctx = D.ctx, V = D.V;
    const g = ctx.createLinearGradient(0, 0, 0, V.h);
    if (night) { g.addColorStop(0, '#0b1230'); g.addColorStop(0.7, '#2a3a6a'); g.addColorStop(1, '#4a4a7a'); }
    else { g.addColorStop(0, SKY.top); g.addColorStop(0.6, SKY.mid); g.addColorStop(1, SKY.low); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, V.w, V.h);
  }
  function clouds(off: number, y0: number, n: number, a: number, sc = 1) {
    const ctx = D.ctx, V = D.V;
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    for (let i = 0; i < n; i++) {
      const x = ((i * 331 - off + t * 8 * (1 + i % 3)) % (V.w + 500) + V.w + 500) % (V.w + 500) - 250, y = y0 + (i * 53) % 140;
      ctx.beginPath(); for (let k = 0; k < 4; k++) { const cx = x + k * 34 * sc, cy = y - (k % 2) * 16 * sc, r = (32 + (k % 2) * 10) * sc; ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, TAU); } ctx.fill();
    }
  }
  /** The Lighthouse, tiny on the horizon: visible from every world (grandeur rule). */
  function distantLighthouse(x: number, y: number, sc: number) {
    const ctx = D.ctx;
    ctx.fillStyle = 'rgba(90,100,140,0.55)';
    ctx.beginPath(); ctx.moveTo(x - 6 * sc, y); ctx.lineTo(x - 4 * sc, y - 46 * sc); ctx.lineTo(x + 4 * sc, y - 46 * sc); ctx.lineTo(x + 6 * sc, y); ctx.fill();
    const a = t * 0.5, side = Math.cos(a);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(255,240,200,${0.18 + 0.02 * s.odyssey.lampsLit})`;
    ctx.beginPath(); ctx.moveTo(x, y - 46 * sc); ctx.lineTo(x + side * 320 * sc, y - 60 * sc); ctx.lineTo(x + side * 320 * sc, y - 30 * sc); ctx.fill();
    D.ui.glow(x, y - 46 * sc, 16 * sc, '#fff1c8', 0.8);
    ctx.restore();
  }
  function drawHubScene() {
    const ctx = D.ctx, V = D.V;
    skyGradient(false);
    // sun with bloom
    D.ui.glow(V.w * 0.8, V.h * 0.18, 220, '#fff3c0', 0.7); ctx.fillStyle = '#fffbe6'; ctx.beginPath(); ctx.arc(V.w * 0.8, V.h * 0.18, 44, 0, TAU); ctx.fill();
    // god rays
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { const a = 1.9 + i * 0.22 + Math.sin(t * 0.2 + i) * 0.03; ctx.fillStyle = 'rgba(255,250,220,0.06)'; ctx.beginPath(); ctx.moveTo(V.w * 0.8, V.h * 0.18); ctx.lineTo(V.w * 0.8 + Math.cos(a) * 1400, V.h * 0.18 + Math.sin(a) * 1400); ctx.lineTo(V.w * 0.8 + Math.cos(a + 0.06) * 1400, V.h * 0.18 + Math.sin(a + 0.06) * 1400); ctx.fill(); }
    ctx.restore();
    clouds(0, V.h * 0.12, 6, 0.75, 1.1);
    // the sea far below and the Lighthouse on the horizon
    const hy = V.h * 0.62;
    const sg = ctx.createLinearGradient(0, hy, 0, V.h); sg.addColorStop(0, '#7fd0e0'); sg.addColorStop(1, '#2f97ae'); ctx.fillStyle = sg; ctx.fillRect(0, hy, V.w, V.h - hy);
    distantLighthouse(V.w * 0.18, hy + 2, 1.2);
    clouds(200, V.h * 0.5, 5, 0.55, 0.8);
    // the cliff with the nests, the ramp, Pip's workshop
    ctx.fillStyle = '#e8d8b0'; ctx.beginPath(); ctx.moveTo(V.w * 0.42, V.h); ctx.quadraticCurveTo(V.w * 0.5, V.h * 0.7, V.w * 0.62, V.h * 0.66); ctx.lineTo(V.w, V.h * 0.64); ctx.lineTo(V.w, V.h); ctx.fill();
    ctx.fillStyle = '#9fd07a'; ctx.beginPath(); ctx.moveTo(V.w * 0.5, V.h * 0.71); ctx.quadraticCurveTo(V.w * 0.56, V.h * 0.655, V.w * 0.62, V.h * 0.655); ctx.lineTo(V.w, V.h * 0.635); ctx.lineTo(V.w, V.h * 0.66); ctx.quadraticCurveTo(V.w * 0.6, V.h * 0.69, V.w * 0.5, V.h * 0.73); ctx.fill();
    // the ramp
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(V.w * 0.78, V.h * 0.64); ctx.quadraticCurveTo(V.w * 0.7, V.h * 0.56 - K().up.ramp * 8, V.w * 0.62, V.h * 0.5 - K().up.ramp * 12); ctx.stroke();
    for (let i = 0; i < 5; i++) { const x = V.w * (0.64 + i * 0.03); ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x, V.h * (0.52 + i * 0.025) - K().up.ramp * (10 - i * 2), 4, V.h * 0.13); }
    // nests with eggs
    for (let i = 0; i < 5; i++) { const x = V.w * (0.84 + i * 0.035), y = V.h * 0.64; ctx.fillStyle = '#c8a070'; ctx.beginPath(); ctx.ellipse(x, y, 18, 7, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.ellipse(x, y - 6, 6, 8, Math.sin(t * 3 + i) * 0.1, 0, TAU); ctx.fill(); }
    // Pip and Bramble, and you
    drawPerson(D, CHARS.pip, V.w * 0.72, V.h * 0.655, { face: -1, t, talk: dlg?.line?.s === 'pip' ? 1 : 0 });
    drawPerson(D, CHARS.bramble, V.w * 0.765, V.h * 0.652, { face: -1, t: t + 2, talk: dlg?.line?.s === 'bramble' ? 1 : 0 });
    ctx.save(); ctx.translate(V.w * 0.6, V.h * 0.6 + Math.sin(t * 2) * 4);
    drawCraft(D, 0, 0, { tier: craftTier(stats()), s: 22, t, angle: -0.1, boost: 0, glider: false });
    drawPilot(D, -4, -14, { stage: K().stage, s: 34, t });
    ctx.restore();
    // a wrong-grey smudge at the edge of the sky (something is slightly off)
    const off = 0.05 + 0.03 * Math.sin(t * 0.7);
    ctx.fillStyle = `rgba(120,120,130,${off})`; ctx.beginPath(); ctx.arc(V.w * 0.02, V.h * 0.05, 160, 0, TAU); ctx.fill();
  }

  // ---------------- drawing: flight ----------------
  function drawFlight() {
    const f = sim!, ctx = D.ctx, V = D.V, Z = ZONES[zoneI], st = D.data.STAGES[Z.stage];
    skyGradient(Z.night);
    if (!Z.night) { D.ui.glow(V.w * 0.85, V.h * 0.15, 200, '#fff3c0', 0.6); } else { ctx.fillStyle = '#fff'; for (let i = 0; i < 80; i++) ctx.fillRect((i * 137 - cam.x * 0.02) % V.w, (i * 71) % (V.h * 0.6), 1.5, 1.5); }
    clouds(cam.x * 0.08, V.h * 0.08, 7, Z.night ? 0.12 : 0.7, 1.2);
    const seaY = toScreen(0, SEA)[1];
    distantLighthouse(V.w * 0.9 - ((cam.x * 0.01) % 200), Math.min(V.h, seaY) + 1, 0.9 * cam.z + 0.3);
    clouds(cam.x * 0.25, V.h * 0.35, 6, Z.night ? 0.1 : 0.5, 0.9);
    // the sea: the Deep's stage palette, seen from above; the old boss moves below
    if (seaY < V.h) {
      const g = ctx.createLinearGradient(0, seaY, 0, V.h); g.addColorStop(0, st.pal.top); g.addColorStop(1, st.pal.bot);
      ctx.fillStyle = g; ctx.fillRect(0, seaY, V.w, V.h - seaY);
      const bx = ((-cam.x * 0.4 * cam.z + t * 20) % (V.w + 900) + V.w + 900) % (V.w + 900) - 400;
      ctx.fillStyle = 'rgba(5,10,25,0.28)'; ctx.beginPath(); ctx.ellipse(bx, seaY + 90 * cam.z + 40, 300 * cam.z + 80, 50 * cam.z + 14, 0, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.moveTo(bx - 300 * cam.z - 80, seaY + 90 * cam.z + 40); ctx.lineTo(bx - 420 * cam.z - 110, seaY + 60 * cam.z + 30); ctx.lineTo(bx - 420 * cam.z - 110, seaY + 120 * cam.z + 50); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let x = 0; x <= V.w; x += 20) ctx.lineTo(x, seaY + Math.sin(x * 0.03 + t * 2) * 3);
      ctx.stroke();
    }
    ctx.save(); ctx.translate(V.w * 0.36, V.h * 0.5); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
    // the cliff and ramp
    ctx.fillStyle = '#e8d8b0'; ctx.beginPath(); ctx.moveTo(-900, SEA + 10); ctx.lineTo(-900, RAMP_TOP + 30); ctx.lineTo(40, RAMP_TOP + 30); ctx.lineTo(120, SEA + 10); ctx.fill();
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-400, RAMP_TOP - 60 - K().up.ramp * 20); ctx.quadraticCurveTo(-150, RAMP_TOP, 40, RAMP_TOP); ctx.stroke();
    const vx0 = cam.x - V.w / cam.z, vx1 = cam.x + V.w / cam.z;
    for (const u of f.updrafts) { if (u.x < vx0 || u.x > vx1) continue; { const ug = ctx.createLinearGradient(u.x - u.w / 2, 0, u.x + u.w / 2, 0); ug.addColorStop(0, 'rgba(255,255,255,0)'); ug.addColorStop(0.5, 'rgba(255,255,255,0.16)'); ug.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = ug; ctx.fillRect(u.x - u.w / 2, -1800, u.w, 1800); } ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3; for (let i = 0; i < 8; i++) { const yy = -((t * 260 + i * 220) % 1800); ctx.beginPath(); ctx.arc(u.x + Math.sin(i + t * 3) * u.w * 0.25, yy, 10, 0, TAU); ctx.stroke(); } }
    for (const sm of f.storms) { if (sm.x + sm.w < vx0 || sm.x - sm.w > vx1) continue; ctx.fillStyle = 'rgba(60,60,90,0.35)'; ctx.beginPath(); ctx.ellipse(sm.x, -1300, sm.w * 0.7, 260, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(150,160,200,0.3)'; ctx.lineWidth = 2; for (let i = 0; i < 20; i++) { const rx = sm.x - sm.w / 2 + (i * 61) % sm.w, ry = -1100 + ((t * 600 + i * 97) % 1100); ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 6, ry + 26); ctx.stroke(); } if (sm.flash > 0.5) { ctx.strokeStyle = `rgba(240,240,255,${sm.flash})`; ctx.lineWidth = 4; ctx.beginPath(); let lx = sm.x, ly = -1200; ctx.moveTo(lx, ly); while (ly < SEA) { lx += (Math.random() - 0.5) * 80; ly += 90; ctx.lineTo(lx, ly); } ctx.stroke(); } }
    // rings (at night, only visible in the beam or close to you)
    const beamX = f.x + Math.cos(t * 0.9) * 1200;
    for (const r of f.rings) {
      if (r.x < vx0 || r.x > vx1) continue;
      let a = r.hit ? 0.25 : 1;
      if (Z.night && !r.hit) a = Math.max(Math.abs(r.x - beamX) < 400 ? 0.95 : 0, Math.hypot(r.x - f.x, r.y - f.y) < 500 ? 0.6 : 0.08);
      ctx.globalAlpha = a; ctx.strokeStyle = r.hit ? '#ffffff' : SKY.butter; ctx.lineWidth = 7; ctx.beginPath(); ctx.ellipse(r.x, r.y, 14, r.r, 0, 0, TAU); ctx.stroke();
      if (!r.hit) D.ui.glow(r.x, r.y, 50, '#ffe27a', 0.35 * a);
      ctx.globalAlpha = 1;
    }
    if (Z.night) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,240,200,0.1)'; ctx.beginPath(); ctx.moveTo(beamX - 100, -2600); ctx.lineTo(beamX + 100, -2600); ctx.lineTo(beamX + 380, SEA); ctx.lineTo(beamX - 380, SEA); ctx.fill(); ctx.restore(); }
    for (const fl of f.flocks) { if (fl.x < vx0 || fl.x > vx1) continue; const fy = fl.y + Math.sin(f.t * 2 + fl.ph) * 30; ctx.strokeStyle = fl.used ? 'rgba(255,255,255,0.4)' : '#ffffff'; ctx.lineWidth = 3; for (let i = 0; i < 5; i++) { const gx = fl.x + (i - 2) * 26, gy = fy + Math.abs(i - 2) * 12, w = Math.sin(t * 10 + i) * 6; ctx.beginPath(); ctx.moveTo(gx - 10, gy - w); ctx.quadraticCurveTo(gx - 4, gy - 6, gx, gy); ctx.quadraticCurveTo(gx + 4, gy - 6, gx + 10, gy - w); ctx.stroke(); } }
    for (const gb of f.grabbers) {
      if (gb.x < vx0 || gb.x > vx1) continue;
      if (gb.state === 'tele') { ctx.strokeStyle = `rgba(255,90,90,${0.5 + 0.4 * Math.sin(t * 20)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(gb.x, SEA, 40, 8, 0, 0, TAU); ctx.stroke(); }
      if (gb.h > 0) { ctx.strokeStyle = '#2f5a22'; ctx.lineWidth = 22; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(gb.x, SEA + 20); for (let k = 1; k <= 8; k++) ctx.lineTo(gb.x + Math.sin(t * 6 + k) * 12 * k / 8, SEA - gb.h * k / 8); ctx.stroke(); ctx.fillStyle = '#7a1f2a'; ctx.beginPath(); ctx.arc(gb.x, SEA - gb.h, 16, 0, TAU); ctx.fill(); }
    }
    for (const p of f.pickups) {
      if (p.taken || p.x < vx0 || p.x > vx1) continue;
      if (p.kind === 'pearl') D.ui.drawPearl(p.x, p.y + Math.sin(t * 3 + p.x) * 4, 7);
      else if (p.kind === 'paper') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(t * 2 + p.x) * 0.6); ctx.fillStyle = '#fbf7ec'; ctx.fillRect(-10, -7, 20, 14); ctx.restore(); }
      else { D.ui.glow(p.x, p.y, 40, '#ffcf6a', 0.6); ctx.fillStyle = '#8a6a3a'; ctx.fillRect(p.x - 12, p.y - 12, 24, 24); ctx.strokeStyle = '#ffcf6a'; ctx.lineWidth = 2; ctx.strokeRect(p.x - 12, p.y - 12, 24, 24); }
    }
    if (f.rival) { const r = f.rival; ctx.save(); ctx.translate(r.x, r.y); drawCraft(D, 0, 0, { tier: 0, s: 18, t, angle: 0.05, boost: 0, glider: false }); ctx.restore(); D.ui.txt('Cassius', r.x, r.y - 34, 16, '#9fb4ff', 'center', D.util.FONT_U, 700); }
    // pencil trail
    ctx.strokeStyle = 'rgba(52,71,92,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    // you
    const tier = craftTier(f.st);
    const ps = 1 / Math.sqrt(cam.z); // stay readable when the camera pulls back
    drawCraft(D, f.x, f.y, { tier, s: 20 * ps, t, angle: f.th, boost: f.boosting ? 1 : 0, glider: f.st.glider > 0 && f.sinking > 0.2 });
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.th); drawPilot(D, -2 * ps, -13 * ps, { stage: K().stage, s: 26 * ps, t, scared: f.sinking > 0.6 ? 1 : 0 }); ctx.restore();
    for (const p of parts) { ctx.globalAlpha = Math.max(0, p.life / 0.7); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, TAU); ctx.fill(); }
    ctx.globalAlpha = 1;
    for (const e of fx) D.ui.txt(e.txt, e.x, e.y, 22 / Math.max(0.6, cam.z), e.col, 'center', D.util.FONT_U, 800, Math.min(1, e.t * 2));
    ctx.restore();
  }
  function flightHud() {
    const f = sim!, V = D.V, ctx = D.ctx;
    D.ui.panel(16, 14, 330, 92, 'rgba(255,255,255,0.75)', 'rgba(52,71,92,0.25)', 14);
    D.ui.txt(`${Math.round(f.dist)} m`, 34, 42, 30, SKY.ink, 'left', D.util.FONT_T, 800);
    D.ui.txt(`height ${Math.round(f.height)} m   ·   ${Math.round(f.v / 10 * 3.6)} km/h`, 34, 76, 14, SKY.ink, 'left', D.util.FONT_U, 600);
    D.ui.txt(ZONES[zoneI].name, V.w / 2, 30, 16, SKY.ink, 'center', D.util.FONT_U, 700);
    D.ui.drawPearl(V.w - 172, 36, 9); D.ui.txt(String(f.pearls), V.w - 156, 37, 22, SKY.ink, 'left', D.util.FONT_T, 800);
    if (f.st.rockets > 0) { D.ui.txt('FUEL', V.w - 180, 70, 11, SKY.ink, 'left', FONT_M, 600); D.ui.rr(V.w - 140, 64, 120, 10, 5); ctx.fillStyle = 'rgba(52,71,92,0.2)'; ctx.fill(); D.ui.rr(V.w - 140, 64, 120 * f.fuel / (f.st.rockets * 1.4), 10, 5); ctx.fillStyle = '#ff8a3a'; ctx.fill(); }
    if (f.st.boosters > 0 && sbtn(V.w - 170, V.h - 74, 150, 52, `BURST ×${f.bursts}`, { primary: f.bursts > 0, disabled: f.bursts <= 0, size: 16 })) f.step(0, { pitch: null, pitchDir: 0, boost: false, burst: true });
    if (f.rival) D.ui.txt(f.x > f.rival.x ? 'Ahead of Cassius!' : `Cassius is ${Math.round((f.rival.x - f.x) / 10)} m ahead`, V.w / 2, 54, 14, f.x > f.rival.x ? '#2a8a4a' : '#a83a3a', 'center', D.util.FONT_U, 700);
    if (K().runs < 3 && f.t < 6) D.ui.txt('Move the pointer above or below your plane to pitch  ·  ↑ ↓ also work', V.w / 2, V.h - 30, 15, SKY.ink, 'center', D.util.FONT_U, 600);
    if (!f.launched) D.ui.txt('Down the ramp…', V.w / 2, V.h * 0.3, 28, SKY.ink, 'center', D.util.FONT_T, 800);
  }

  // ---------------- panels ----------------
  function panelBox(w = 900, h = 560) {
    const V = D.V, x = V.w / 2 - Math.min(w, V.w - 40) / 2, y = V.h / 2 - Math.min(h, V.h - 40) / 2;
    D.ui.panel(x, y, Math.min(w, V.w - 40), Math.min(h, V.h - 40), 'rgba(255,252,244,0.94)', 'rgba(52,71,92,0.3)', 22);
    return { x, y, w: Math.min(w, V.w - 40), h: Math.min(h, V.h - 40) };
  }
  function wallet(x: number, y: number) {
    D.ui.drawPearl(x + 8, y, 8); D.ui.txt(D.ui.fmt(s.deep.pearls), x + 22, y + 1, 18, SKY.ink, 'left', D.util.FONT_T, 800);
    D.ui.txt(`▤ ${K().paper} paper   ⚙ ${K().parts} parts`, x + 120, y + 1, 14, SKY.ink, 'left', D.util.FONT_U, 600);
  }
  function hubPanel() {
    const V = D.V, x = 24, y = 24;
    D.ui.panel(x, y, 330, V.h - 48, 'rgba(255,252,244,0.9)', 'rgba(52,71,92,0.25)', 22);
    D.ui.txt('Skyward', x + 24, y + 42, 34, SKY.ink, 'left', D.util.FONT_T, 800);
    D.ui.txt('Pip’s workshop, on the cliff of nests', x + 24, y + 70, 13, 'rgba(52,71,92,0.7)', 'left', D.util.FONT_T, 500);
    wallet(x + 24, y + 102);
    // metamorphosis
    const k = K(), total = Object.values(k.up).reduce((a, b) => a + b, 0), nextAt = (k.stage + 1) * 5;
    D.ui.txt(`You: ${STAGE_NAMES[k.stage]}`, x + 24, y + 140, 15, SKY.ink, 'left', D.util.FONT_U, 700);
    if (k.stage < 5) { D.ui.rr(x + 24, y + 154, 280, 8, 4); D.ctx.fillStyle = 'rgba(52,71,92,0.15)'; D.ctx.fill(); D.ui.rr(x + 24, y + 154, 280 * Math.min(1, (total - k.stage * 5) / 5), 8, 4); D.ctx.fillStyle = SKY.coral; D.ctx.fill(); D.ui.txt(`${nextAt - total} more upgrade${nextAt - total === 1 ? '' : 's'} until you change`, x + 24, y + 176, 12, 'rgba(52,71,92,0.6)'); }
    D.ui.txt(`Craft: ${CRAFT_NAMES[craftTier(stats())]}`, x + 24, y + 200, 13, 'rgba(52,71,92,0.75)');
    let by = y + 226;
    const btn = (label: string, fn: () => void, o: { primary?: boolean; disabled?: boolean } = {}) => { if (sbtn(x + 24, by, 282, 48, label, { size: 16, ...o })) fn(); by += 58; };
    if (!k.firstPage) { btn('Talk to Pip', () => startScene('sky_arrive'), { primary: true }); }
    else {
      btn('Fly', () => { mode = 'zones'; }, { primary: true });
      btn('Workshop (upgrades)', () => { mode = 'upgrades'; });
      btn('The Nests (defense)', () => { mode = 'nests'; }, { disabled: !nestOpen('nest-1').open });
      btn('Talk to Pip', () => startScene('pip_idle'));
      btn('Talk to Bramble', () => startScene('bramble_idle'));
    }
    btn('↓ Back down the Sky Stair', () => leave());
    // Lighthouse status: always show what moves forward next
    const L = nextLamp(s);
    if (L && L.world === 'skyward') { const have = worldLight(s, 'skyward'); D.ui.txt(`Skyward Light ${have.toFixed(1)} / ${L.need} for Lamp ${L.n}`, x + 24, V.h - 54, 13, have >= L.need ? '#2a8a4a' : SKY.ink, 'left', D.util.FONT_U, 700); if (have >= L.need) D.ui.txt('The Lighthouse can take it. Go down and kindle it.', x + 24, V.h - 34, 12, '#2a8a4a'); }
  }
  function leave() { game.travel('nexus2d', undefined, { kind: 'ink', fromCol: '#bfe6ff', toCol: '#2a1a3a', world: 'nexus', label: 'The Nexus', dur: 2.4 }); }
  function closeTo(m: Mode, x: number, y: number) { if (sbtn(x, y, 120, 42, 'Back', { size: 15 }) || D.hit('pause')) mode = m; }
  function zonesPanel() {
    const b = panelBox(980, 600);
    D.ui.txt('Where will you launch from?', b.x + 30, b.y + 44, 28, SKY.ink, 'left', D.util.FONT_T, 800);
    D.ui.txt('You fly over the same six seas you swam through. Something old moves below each one.', b.x + 30, b.y + 74, 14, 'rgba(52,71,92,0.7)', 'left', D.util.FONT_T, 500);
    const cw = (b.w - 80) / 3, ch = 200;
    ZONES.forEach((z, i) => {
      const cx = b.x + 30 + (i % 3) * (cw + 10), cy = b.y + 100 + Math.floor(i / 3) * (ch + 14), o = zoneOpen(i), st = D.data.STAGES[z.stage];
      D.ui.rr(cx, cy, cw, ch, 16);
      const g = D.ui.grad(0, cy, 0, cy + ch, [[0, o.open ? (z.night ? '#2a3a6a' : '#bfe6ff') : '#d8d8e0'], [0.55, o.open ? (z.night ? '#2a3a6a' : '#e8f6ff') : '#d8d8e0'], [0.56, o.open ? st.pal.top : '#c0c0c8'], [1, o.open ? st.pal.bot : '#a8a8b0']]);
      D.ctx.fillStyle = g; D.ctx.fill();
      D.ui.txt(z.name, cx + 16, cy + 26, 16, o.open && z.night ? '#fff' : SKY.ink, 'left', D.util.FONT_U, 700);
      D.ui.wrap(o.open ? z.idea : `Locked — ${o.why}`, cx + 16, cy + 50, cw - 32, 12.5, o.open && z.night ? 'rgba(255,255,255,0.85)' : 'rgba(52,71,92,0.8)');
      const best = K().zones[z.id]?.best ?? 0;
      if (best) D.ui.txt(`best ${best} m`, cx + cw - 16, cy + ch - 18, 12, '#fff', 'right', D.util.FONT_U, 700);
      if (o.open && sbtn(cx + 16, cy + ch - 56, 110, 40, 'Launch', { primary: true, size: 15 })) launch(i);
    });
    closeTo('hub', b.x + b.w - 150, b.y + b.h - 60);
  }
  function upgradesPanel() {
    const b = panelBox(1000, 620);
    D.ui.txt('Pip’s Workshop', b.x + 30, b.y + 44, 28, SKY.ink, 'left', D.util.FONT_T, 800);
    wallet(b.x + b.w - 360, b.y + 44);
    // preview
    D.ctx.save(); D.ctx.translate(b.x + 150, b.y + 190 + Math.sin(t * 2) * 5);
    drawCraft(D, 0, 0, { tier: craftTier(stats()), s: 42, t, angle: -0.08, boost: 0, glider: K().up.glider > 0 });
    drawPilot(D, -6, -26, { stage: K().stage, s: 62, t });
    D.ctx.restore();
    D.ui.txt(CRAFT_NAMES[craftTier(stats())], b.x + 150, b.y + 300, 18, SKY.ink, 'center', D.util.FONT_T, 800);
    D.ui.txt(STAGE_NAMES[K().stage], b.x + 150, b.y + 324, 13, 'rgba(52,71,92,0.7)', 'center');
    D.ui.wrap('Every five upgrades, the fish becomes a little more penguin. The craft grows with Wings and Body.', b.x + 40, b.y + 360, 220, 12.5, 'rgba(52,71,92,0.7)', 1.4, 'left');
    const gx = b.x + 300, gw = b.w - 330, cw = (gw - 20) / 2, ch = 150;
    UPGRADES.forEach((u, i) => {
      const cx = gx + (i % 2) * (cw + 20), cy = b.y + 80 + Math.floor(i / 2) * (ch + 14), tier = K().up[u.k] || 0, max = tier >= MAX_TIER, cost = upgradeCost(u, tier);
      D.ui.panel(cx, cy, cw, ch, 'rgba(255,255,255,0.8)', 'rgba(52,71,92,0.2)', 14);
      D.ui.txt(u.n, cx + 18, cy + 28, 19, SKY.ink, 'left', D.util.FONT_U, 800);
      for (let k = 0; k < MAX_TIER; k++) { D.ui.rr(cx + 110 + k * 22, cy + 22, 18, 8, 4); D.ctx.fillStyle = k < tier ? SKY.coral : 'rgba(52,71,92,0.15)'; D.ctx.fill(); }
      D.ui.wrap(u.desc, cx + 18, cy + 54, cw - 36, 12.5, 'rgba(52,71,92,0.75)');
      D.ui.txt(max ? 'Fully upgraded' : `${u.eff(tier)}  →  ${u.eff(tier + 1)}`, cx + 18, cy + 100, 13, '#2a6a8a', 'left', D.util.FONT_U, 600);
      if (!max) {
        const afford = s.deep.pearls >= cost.pearls && K().paper >= cost.paper;
        if (sbtn(cx + cw - 170, cy + ch - 46, 152, 36, `${cost.pearls} ●${cost.paper ? `  ${cost.paper} ▤` : ''}`, { primary: afford, disabled: !afford, size: 14 })) {
          s.deep.pearls -= cost.pearls; K().paper -= cost.paper; K().up[u.k] = tier + 1; D.audio.SFX.buy(); game.markDirty(); game.save();
          say(`${u.n} ${tier + 1}`, '#ffe27a'); checkMeta();
        }
      }
    });
    closeTo('hub', b.x + b.w - 150, b.y + b.h - 60);
  }
  function nestsPanel() {
    const b = panelBox(900, 560);
    D.ui.txt('The Nests', b.x + 30, b.y + 44, 28, SKY.ink, 'left', D.util.FONT_T, 800);
    D.ui.txt('Creatures from the Deep crawl up the beaches toward the eggs. You are the hero. You are a penguin. Mostly.', b.x + 30, b.y + 74, 14, 'rgba(52,71,92,0.75)', 'left', D.util.FONT_T, 500);
    const list = mapList();
    list.forEach((m, i) => {
      const yy = b.y + 110 + i * 110, o = nestOpen(m.id), rec = K().maps[m.id];
      D.ui.panel(b.x + 30, yy, b.w - 60, 96, nestSel === m.id ? 'rgba(255,226,122,0.35)' : 'rgba(255,255,255,0.8)', 'rgba(52,71,92,0.2)', 14);
      D.ui.txt(o.open ? m.name : `${m.name} (unscouted)`, b.x + 50, yy + 28, 19, o.open ? SKY.ink : 'rgba(52,71,92,0.5)', 'left', D.util.FONT_U, 800);
      D.ui.wrap(o.open ? m.desc : o.why, b.x + 50, yy + 54, b.w - 420, 12.5, 'rgba(52,71,92,0.75)');
      for (let k = 0; k < 3; k++) D.ui.txt('★', b.x + b.w - 330 + k * 22, yy + 30, 20, k < (rec?.stars ?? 0) ? '#ffb020' : 'rgba(52,71,92,0.2)', 'center');
      if (rec?.heroic) D.ui.txt('HEROIC', b.x + b.w - 250, yy + 30, 11, '#a83a3a', 'left', FONT_M, 600);
      if (rec?.iron) D.ui.txt('IRON', b.x + b.w - 250, yy + 46, 11, '#4a5a6a', 'left', FONT_M, 600);
      if (o.open) {
        if (sbtn(b.x + b.w - 190, yy + 12, 140, 34, 'Defend', { primary: true, size: 14 })) startDefense(m.id, 'normal');
        if (sbtn(b.x + b.w - 190, yy + 52, 66, 32, 'Heroic', { size: 11, disabled: !rec?.stars })) startDefense(m.id, 'heroic');
        if (sbtn(b.x + b.w - 116, yy + 52, 66, 32, 'Iron', { size: 11, disabled: !rec?.heroic })) startDefense(m.id, 'iron');
      }
    });
    const names: Record<string, string> = { coral: 'Coral Spire', pearl: 'Pearl Cannon', jelly: 'Jelly Coil', kelp: 'Kelp Snare', beam: 'Lighthouse Beam' };
    D.ui.txt(`Towers: ${K().towers.map((x) => names[x] ?? x).join(', ')}`, b.x + 30, b.y + b.h - 60, 13, SKY.ink, 'left', D.util.FONT_U, 600);
    const next = TOWER_UNLOCKS.find(([id]) => !K().towers.includes(id));
    if (next) D.ui.txt(`Next tower: ${next[2]} at ${next[1]} tower parts (you have ${K().parts}). Parts float high above the far seas.`, b.x + 30, b.y + b.h - 38, 12, 'rgba(52,71,92,0.7)');
    closeTo('hub', b.x + b.w - 150, b.y + b.h - 64);
  }
  function startDefense(id: string, m: 'normal' | 'heroic' | 'iron') {
    nestSel = id;
    defense = new DefenseGame(D, id, m, K().towers.slice(), K().stage, (Date.now() & 0xffffff), (r) => finishDefense(r));
    mode = 'defense';
  }
  function finishDefense(r: DefenseResult) {
    const k = K(), rec = (k.maps[r.mapId] ||= { stars: 0, heroic: false, iron: false });
    defense = null; mode = 'nests';
    D.audio.musicSet(ODYSSEY_MOODS.skyward);
    if (!r.won) { game.markDirty(); return; }
    const firstWin = rec.stars === 0;
    rec.stars = Math.max(rec.stars, r.stars);
    if (r.mode === 'heroic') rec.heroic = true;
    if (r.mode === 'iron') rec.iron = true;
    const pearls = 40 * (1 + ['nest-1', 'nest-2', 'nest-3'].indexOf(r.mapId)) * (r.mode === 'normal' ? 1 : 2);
    s.deep.pearls += pearls; k.parts += firstWin ? 1 : 0;
    say(`Nest saved! +${pearls} pearls${firstWin ? ', +1 tower part' : ''}`, '#ffe27a');
    if (firstWin && r.mapId === 'nest-1') { applyEffects(s, { quests: { q_nest1: 'done', q_lamp2: 'active' }, lore: ['SKY-1'] }).messages.forEach((m) => say(m.text, m.col)); }
    if (firstWin) say(`New launch site may be open — check Fly`, '#bfe6ff');
    refreshUnlocks(); game.markDirty(); game.save();
  }
  function resultsPanel() {
    const r = results!, b = panelBox(620, 600);
    D.ui.txt('Splashdown!', b.x + b.w / 2, b.y + 50, 34, SKY.ink, 'center', D.util.FONT_T, 800);
    D.ui.txt(`${Math.round(r.dist)} m over ${ZONES[r.zone].name.replace('Over ', 'over ')}`, b.x + b.w / 2, b.y + 84, 15, 'rgba(52,71,92,0.75)', 'center');
    let y = b.y + 120;
    for (const row of r.rows) { D.ui.txt(row.k, b.x + 40, y, 15, SKY.ink); D.ui.txt(`+${row.v}`, b.x + b.w - 40, y, 16, SKY.ink, 'right', D.util.FONT_U, 700); y += 28; }
    D.ctx.fillStyle = 'rgba(52,71,92,0.2)'; D.ctx.fillRect(b.x + 40, y - 10, b.w - 80, 1.5);
    D.ui.txt('Pearls', b.x + 40, y + 14, 17, SKY.ink, 'left', D.util.FONT_U, 800); D.ui.txt(`+${D.ui.fmt(r.total)}`, b.x + b.w - 40, y + 14, 22, SKY.ink, 'right', D.util.FONT_T, 800);
    y += 44;
    if (r.paper || r.parts) { D.ui.txt(`+${r.paper} paper${r.parts ? `   +${r.parts} tower part${r.parts > 1 ? 's' : ''}` : ''}`, b.x + 40, y, 14, '#2a6a8a', 'left', D.util.FONT_U, 700); y += 26; }
    if (r.records.length) { D.ui.txt(`New record: ${r.records.join(', ')}!`, b.x + 40, y, 14, '#c84a1a', 'left', D.util.FONT_U, 800); y += 26; }
    for (const n of r.notes) { y = D.ui.wrap(n, b.x + 40, y, b.w - 80, 13.5, '#2a8a4a', 1.4, 'left', 600) + 4; }
    if (ZONES[r.zone].rival && !dlg && !(results as { rivalTalked?: boolean }).rivalTalked) { (results as { rivalTalked?: boolean }).rivalTalked = true; startScene(r.rivalBeaten ? 'rival_win' : 'rival_lose'); }
    const bw = 160, by = b.y + b.h - 66;
    if (sbtn(b.x + 30, by, bw, 46, 'Fly again', { primary: true, size: 15, key: 'confirm' })) launch(r.zone);
    if (sbtn(b.x + 30 + bw + 12, by, bw, 46, 'Workshop', { size: 15 })) { mode = 'upgrades'; sim = null; }
    if (sbtn(b.x + 30 + (bw + 12) * 2, by, bw - 30, 46, 'Done', { size: 15 })) { mode = 'hub'; sim = null; }
  }
  function metaPanel() {
    const m = meta!, V = D.V, ctx = D.ctx;
    ctx.fillStyle = 'rgba(255,250,235,0.92)'; ctx.fillRect(0, 0, V.w, V.h);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + t * 0.3; ctx.fillStyle = 'rgba(255,220,140,0.06)'; ctx.beginPath(); ctx.moveTo(V.w / 2, V.h * 0.45); ctx.lineTo(V.w / 2 + Math.cos(a) * 1200, V.h * 0.45 + Math.sin(a) * 1200); ctx.lineTo(V.w / 2 + Math.cos(a + 0.12) * 1200, V.h * 0.45 + Math.sin(a + 0.12) * 1200); ctx.fill(); }
    ctx.restore();
    const ph = m.t; let stg = m.from;
    if (ph > 1 && ph < 3.2) stg = Math.floor((ph - 1) * (2 + (ph - 1) * 4)) % 2 ? m.to : m.from; else if (ph >= 3.2) stg = m.to;
    drawPilot(D, V.w / 2, V.h * 0.45, { stage: stg, s: 180, t });
    D.ui.txt(ph < 3.2 ? 'Something is changing…' : `You are now: ${STAGE_NAMES[m.to]}`, V.w / 2, V.h * 0.15, ph < 3.2 ? 26 : 38, SKY.ink, 'center', D.util.FONT_T, 800);
    if (ph > 4 && sbtn(V.w / 2 - 100, V.h - 100, 200, 50, 'Continue', { primary: true, key: 'confirm' })) { mode = 'upgrades'; const id = 'meta_' + m.to; meta = null; if (SCENES[id]) startScene(id); }
  }

  realm.debug = {
    get mode() { return mode; }, set mode(m: Mode) { mode = m; }, get sim() { return sim; }, get dlg() { return dlg; }, get defense() { return defense; },
    launch, startScene, startDefense, finishDefense, checkMeta, refreshUnlocks, leave, endFlight,
  };
  void SKY; void gothicPanel; void FONT_G; void (null as unknown as CharId);
  return realm;
}
