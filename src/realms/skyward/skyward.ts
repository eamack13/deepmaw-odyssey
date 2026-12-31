// World 2: Skyward (spec 2.7). The Nest is a sunlit clifftop diorama: Pip and Bramble's Hangar,
// Fennimore's "fish restaurant", the colony, the ramp, and a grey penguin at the edge that isn't there.
// From the Nest: FLY (launch-and-glide over the old sea), the HANGAR (upgrades; the metamorphosis),
// DEFEND THE NESTS (tower defense), and the stair home to the Nexus.
import { loadSky } from './skyModels';
import { loadNest } from './nestModels';
import { craftPortrait } from './craftPortrait';
import { NestScene3D } from './nest3d';
import { clear2D, showGL } from '../../engine/gl';
import type { Game } from '../../engine/game';
import type { Realm, RealmResult } from '../../engine/realm';
import type { CharId, GameState } from '../../state/gamestate';
import { CHARS, relName } from '../../story/characters';
import { CHAPTER2 } from '../../story/chapter2';
import { DialogueRunner, applyEffects, resolve, questName, type Scene } from '../../story/dialogue';
import { typeText } from './own/nexus-ui';
import { drawPerson } from './own/nexus-people';
import { ODYSSEY_MOODS } from '../../engine/music';
import { LAMPS } from '../../systems/light';
import { totalRelics } from '../../systems/light';
import {
  ZONES, SKY_UPGRADES, CRAFTS, MORPH, FAR_MULT, upCost, craftTier, morphStage, zoneOpen, mapScouted, towerUnlocked, heroicOpen,
  skyLight, recordRun, recordDefense, planeStats, totalUpLevels, MAX_UP_LEVELS, type UpId, type DefMode,
  recommendUpgrade,
} from '../../systems/skyward';
import { ENEMIES, ENEMY_ORDER, parseWave, MAPS, TOWERS, TOWER_ORDER, type EnemyId } from './defenseData';
import { nestPortrait, nestShadow } from './nestPortrait';
import { FlightRun } from './flight';
import { DefenseView, seenKey } from './defenseView';
import { botTurn } from './defenseSim';
import { FACETS } from '../../story/facets';
import { ISLAND_SCENES, mayGoHome } from '../../story/island';
import { IslandFlight } from './island';
import { drawPenguin, drawCraft, drawPilot, cloud, feltPanel, puffButton, type PenguinKind } from './art';

type Mode = 'nest' | 'flight' | 'results' | 'defense' | 'island';
type Panel = null | 'zones' | 'hangar' | 'maps' | 'creatures' | 'menu';
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const BUOY_LORE = ['BUOY-I', 'BUOY-II', 'BUOY-III', 'BUOY-IV', 'BUOY-V', 'BUOY-VI'];

interface Spot { id: string; x: number; y: number; w: number; h: number; label: string }

export function skywardRealm(game: Game): Realm {
  const D = game.deep;
  let s: GameState = game.state;
  let mode: Mode = 'nest';
  let panel: Panel = null;
  let t = 0, arriveT = 99;
  let dlg: DialogueRunner | null = null;
  let reported = 0;
  const queue: string[] = [];
  let flight: FlightRun | null = null;
  let defense: DefenseView | null = null;
  let defArgs: { map: number; mode: DefMode } | null = null;
  let lastZone = 0;
  let results: { run: ReturnType<typeof recordRun>; zone: number; unlocks: string[]; stats: import('../../systems/skyward').RunStats; next: ReturnType<typeof recommendUpgrade> } | null = null;

  const say = (text: string, col = '#3a2a4a') => D.ui.showToast(text, col);
  const sky = () => s.sky;
  /** he can’t get over the stranger and the ladder */
  const owed = () => (s.odyssey.flags.pipOwes ? 0.5 : 1);

  function startScene(id: string) { dlg = new DialogueRunner(s, FACETS[id] ? FACETS : ISLAND_SCENES[id] ? ISLAND_SCENES : CHAPTER2, id); reported = 0; }
  function flush() {
    if (!dlg) return;
    const m = dlg.report.messages;
    for (; reported < m.length; reported++) say(m[reported].text, darker(m[reported].col));
  }
  /** the glider with two seats */ let island: IslandFlight | null = null;
  function closeDialogue() { flush(); const ev = dlg?.report.events ?? []; if (ev.includes('island')) { island = new IslandFlight(D, s); mode = 'island'; D.audio.musicSet(ODYSSEY_MOODS.launch); dlg = null; return; } if (ev.includes('islandHome')) { island?.dispose(); island = null; mode = 'nest'; arriveT = 0; music(); queue.push('island_back'); } if (dlg?.scene.id === 'bramble_morning') s.refraction.told.push('morning'); dlg = null; game.markDirty(); game.save(); }
  const darker = (c: string) => (c === '#fff4d6' || c === '#fff' || c === '#ffffff' ? '#3a2a4a' : c);

  function music() {
    if (mode === 'flight') D.audio.musicSet(ZONES[flight!.zone].idea === 'night' ? ODYSSEY_MOODS.skyNight : ODYSSEY_MOODS.skyFlight);
    else if (mode === 'defense') D.audio.musicSet(ODYSSEY_MOODS.skyDefense);
    else D.audio.musicSet(ODYSSEY_MOODS.skyward);
  }

  // ---------------- story routing ----------------
  /** Scenes that should play when you're back in the Nest (checked after every run and defense). */
  function checkStory() {
    const sk = sky(), f = s.odyssey.flags;
    const m = morphStage(sk);
    while (sk.morphSeen < m) { sk.morphSeen++; queue.push('morph_' + sk.morphSeen); }
    if (sk.runs >= 1 && !f.pipFirstFlight) queue.push('pip_first_flight');
    if (sk.goal[0] && !f.pipNests) queue.push('pip_nests');
    if (sk.td.stars[0] > 0 && !f.brambleSaidName) queue.push('pip_after_defend');
    f.light_skyward = skyLight(sk);
    const L = skyLight(sk), q = s.odyssey.quests;
    if (s.odyssey.lampsLit === 1 && L >= LAMPS[1].need && q.q_lamp2 !== 'active') { q.q_lamp2 = 'active'; say('Skyward’s light is enough for Lamp II. Take it home to Wren.', '#c9a24a'); }
    if (s.odyssey.lampsLit === 2 && L >= LAMPS[2].need && !f.lamp3Told) { f.lamp3Told = true; say('Enough light for Lamp III. Wren is waiting.', '#c9a24a'); }
    if (sk.goal[0]) s.odyssey.quests.q_fly = 'done';
  }
  /** once each time you come up here; and the morning is counted once she's let him in */
  const told = new Set<string>();
  function sceneFor(id: string): string {
    const f = s.odyssey.flags, r = s.refraction, bent = (b: string, k: string) => { if (s.loops < 1 || !r.plan?.bends.includes(b) || told.has(k)) return false; told.add(k); return true; };
    if (id === 'bramble' && bent('bramble-forgets', 'b')) return 'bramble_morning';
    if (id === 'fennimore' && f.metFennimore && !r.told.includes('fennimore_knows') && bent('fennimore-knows', 'f')) { r.told.push('fennimore_knows'); return 'fennimore_knows'; }
    if (id === 'pip' && bent('pip-alone', 'p')) return 'pip_alone';
    if (id === 'pip' && mayGoHome(s)) return 'island_ask';
    if ((id === 'pip' || id === 'bramble') && f.islandDone && !told.has(id + 'home')) { told.add(id + 'home'); return id + '_after_home'; }
    switch (id) {
      case 'pip': return 'pip_idle';
      case 'bramble': return 'bramble_idle';
      case 'fennimore': if (!f.metFennimore) { f.metFennimore = true; return 'fennimore_meet'; } f.fennimoreTalks = ((f.fennimoreTalks as number) || 0) + 1; return 'fennimore_idle';
      case 'grey': return 'grey_one';
      default: return 'pip_idle';
    }
  }

  // ---------------- flights ----------------
  function launch(z: number) {
    lastZone = z;
    if (ZONES[z].idea === 'rival' && !s.odyssey.flags.cassiusSky) { startScene('cassius_sky'); panel = null; pendingLaunch = z; return; }
    flight = new FlightRun(D, s, z);
    mode = 'flight'; panel = null; music();
  }
  let pendingLaunch = -1;
  function endFlight() {
    const o = flight!.outcome!;
    if (o.quit && o.stats.dist < 5) { mode = 'nest'; flight?.dispose(); flight = null; music(); return; }
    const before = { goal: sky().goal.slice(), scouted: MAPS.map((_, i) => mapScouted(sky(), i)), towers: TOWER_ORDER.map((id) => towerUnlocked(sky(), id)), zones: ZONES.map((_, i) => zoneOpen(sky(), i)) };
    const run = recordRun(s, o.stats, o.beatRival);
    const unlocks: string[] = [];
    if (run.goal) { unlocks.push(`Buoy reached over ${ZONES[o.stats.zone].name.replace('Over ', 'the ')}`); applyEffects(s, { lore: [BUOY_LORE[o.stats.zone]] }); }
    if (run.far) unlocks.push('The far mark! (+½ Light)');
    ZONES.forEach((z, i) => { if (!before.zones[i] && zoneOpen(sky(), i)) unlocks.push(`New launch site: ${z.name}`); });
    MAPS.forEach((m, i) => { if (!before.scouted[i] && mapScouted(sky(), i)) unlocks.push(`Scouted from the air: ${m.name}`); });
    TOWER_ORDER.forEach((id, i) => { if (!before.towers[i] && towerUnlocked(sky(), id)) unlocks.push(`Tower parts found: ${TOWERS[id].name}`); });
    if (o.rival && s.odyssey.quests.q_race === 'active') queue.push(o.beatRival ? 'cassius_sky_won' : 'cassius_sky_lost');
    results = { run, zone: o.stats.zone, unlocks, stats: o.stats, next: recommendUpgrade(sky(), s.wallet.mats.paper || 0, totalRelics(s), owed()) };
    mode = 'results'; flight?.dispose(); flight = null;
    game.markDirty(); game.save(true);
  }

  // ---------------- defense ----------------
  function startDefense(map: number, m: DefMode) {
    defArgs = { map, mode: m };
    defense?.dispose(); defense = new DefenseView(D, s, map, m);
    mode = 'defense'; panel = null; music();
  }
  function endDefense() {
    const d = defense!.done!;
    const { map, mode: m } = defArgs!;
    if (map < 0) { if (defense!.g.state === 'won' && !s.odyssey.flags.nestLesson) { s.wallet.mats.paper = (s.wallet.mats.paper || 0) + 20; say('+20 paper', '#5a6a8a'); } if (!d.quit || defense!.lesson > 7) s.odyssey.flags.nestLesson = true; }
    else if (!d.quit || defense!.g.state === 'lost') {
      const r = recordDefense(s, map, m, defense!.g.state === 'won' ? d.stars : 0);
      if (defense!.g.state === 'won') {
        say(`+${r.paper} paper${r.pearls ? `, +${r.pearls} pearls` : ''}`, '#5a6a8a');
        if (r.newStars) say(`+${r.newStars} star${r.newStars > 1 ? 's' : ''} (+${r.newStars} Light)`, '#c9a24a');
        if (r.badge) say(`${m === 'heroic' ? 'Heroic' : 'Iron'} badge: ${MAPS[map].name}`, '#c9a24a');
        ZONES.forEach((z) => { if (z.unlock.td === map && zoneOpen(sky(), z.i)) say(`New launch site: ${z.name}`, '#d8584a'); });
      } else say(`+${r.paper} paper for trying`, '#5a6a8a');
    }
    defense?.dispose(); defense = null;
    game.markDirty(); game.save(true);
    if (d.retry) { startDefense(map, m); return; }
    mode = 'nest'; panel = 'maps'; music(); checkStory();
  }

  // ---------------- the Nest ----------------
  const horizon = () => D.V.h * 0.5;
  function spots(): Spot[] {
    const V = D.V, gy = V.h - 150;
    const out: Spot[] = [
      { id: 'pip', x: V.w * 0.2, y: gy, w: 60, h: 90, label: 'Pip' },
      { id: 'bramble', x: V.w * 0.2 + 70, y: gy + 4, w: 60, h: 90, label: 'Bramble' },
      { id: 'fennimore', x: V.w * 0.56, y: gy - 6, w: 60, h: 90, label: 'Fennimore’s' },
    ];
    if (!s.odyssey.flags.sawGrey || (t % 47) < 9) out.push({ id: 'grey', x: V.w * 0.93, y: gy - 30, w: 44, h: 70, label: '…' });
    return out;
  }
  let nest3: NestScene3D | null = null, nestT = 0; const use3d = true;
  function nestRender() {
    const V = D.V, ctx = D.ctx, hz = horizon();
    const three = use3d; // the 3D Nest (nest3d.ts); the painted one below stays as the fallback
    if (three) {
      nest3 ??= new NestScene3D(s.settings.quality);
      const sp = dlg?.line && !dlg.choosing ? dlg.line.s : null, on = sp === 'you' ? 'hero' : sp && ['pip', 'bramble', 'fennimore'].includes(sp) ? sp : null;
      nest3.render({ Vw: V.w, Vh: V.h, t, dt: Math.min(0.05, Math.max(0, t - nestT)), tier: craftTier(sky()), up: sky().up, morph: morphStage(sky()), goals: sky().goal, keep: (s.odyssey.flags.nestPhoto ? 'p' : '') + (s.odyssey.flags.wayHome ? 'w' : '') + (s.odyssey.flags.islandDone ? 'i' : ''), spots: spots(), speaker: on, talking: !!dlg && dlg.shown < dlg.text().length, hover: !dlg && !panel ? hoverSpot()?.id ?? null : null, quality: s.settings.quality });
      nestT = t; clear2D(ctx);
    } else { showGL(false);
    // sky: cotton-candy blue into cream haze, a huge soft sun, slow god rays (docs/art-direction.md: Skyward)
    ctx.fillStyle = D.ui.grad(0, 0, 0, hz, [[0, '#6fbff5'], [0.45, '#a8dcff'], [0.8, '#d8f0ff'], [1, '#fff2d8']]); ctx.fillRect(0, 0, V.w, hz + 2);
    const sx = V.w * 0.7, sy = hz * 0.35;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * 0.35 + i * 0.29 + Math.sin(t * 0.07 + i) * 0.04, w = 0.05 + (i % 3) * 0.025, L = V.w * 1.1;
      ctx.fillStyle = D.ui.grad(sx, sy, sx + Math.cos(a) * L, sy + Math.sin(a) * L, [[0, `rgba(255,246,210,${0.16 + (i % 2) * 0.06})`], [1, 'rgba(255,246,210,0)']]);
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + Math.cos(a - w) * L, sy + Math.sin(a - w) * L); ctx.lineTo(sx + Math.cos(a + w) * L, sy + Math.sin(a + w) * L); ctx.fill();
    }
    ctx.restore();
    D.ui.glow(sx, sy, 260, '#fff3c0', 0.7); D.ui.glow(sx, sy, 110, '#ffffff', 0.6);
    ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.arc(sx, sy, 46, 0, Math.PI * 2); ctx.fill();
    // cloud cliffs on the horizon: towering, slow, shaded from the sun side (scale: they dwarf everything)
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 0.29 + 0.08) * V.w + t * 2) % (V.w + 240) - 120, base = hz + 4, hgt = 90 + ((i * 53) % 70);
      for (let k = 0; k < 6; k++) { const r = 44 - k * 4 + (i % 2) * 8, yy = base - (k / 5) * hgt, xx = cx + Math.sin(k * 1.7 + i) * 26; cloud(ctx, xx, yy, r, k > 3 ? '#fffaf0' : '#f4f0f8', 'rgba(170,160,210,0.38)'); }
    }
    ctx.fillStyle = D.ui.grad(0, hz - 50, 0, hz + 4, [[0, 'rgba(255,242,216,0)'], [1, 'rgba(255,242,216,0.85)']]); ctx.fillRect(0, hz - 50, V.w, 54);
    for (let i = 0; i < 8; i++) { const x = ((i * 233 + t * (8 + i * 2)) % (V.w + 300)) - 150; cloud(ctx, x, 60 + (i * 47) % (hz * 0.55), 26 + (i % 3) * 12); }
    // home, far away across the sea: the Lighthouse, small and lonely, its beam sweeping (brighter per lamp)
    const lx = V.w * 0.08, ly = hz - 2, lit = s.odyssey.lampsLit;
    ctx.fillStyle = 'rgba(70,74,110,0.75)';
    ctx.beginPath(); ctx.moveTo(lx - 7, ly); ctx.lineTo(lx - 4, ly - 40); ctx.lineTo(lx + 4, ly - 40); ctx.lineTo(lx + 7, ly); ctx.fill();
    ctx.fillRect(lx - 6, ly - 44, 12, 4); ctx.beginPath(); ctx.moveTo(lx - 5, ly - 50); ctx.lineTo(lx, ly - 57); ctx.lineTo(lx + 5, ly - 50); ctx.fill();
    const ba = t * 0.52, bl = 90 + lit * 18, bc = Math.cos(ba);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = D.ui.grad(lx, ly - 47, lx + bc * bl, ly - 47, [[0, `rgba(255,241,200,${0.35 + lit * 0.05})`], [1, 'rgba(255,241,200,0)']]);
    ctx.beginPath(); ctx.moveTo(lx, ly - 47); ctx.lineTo(lx + bc * bl, ly - 47 - 10); ctx.lineTo(lx + bc * bl, ly - 47 + 10); ctx.fill(); ctx.restore();
    D.ui.glow(lx, ly - 47, 16 + lit * 4, '#fff1c8', 0.55 + lit * 0.08);
    // the sea: turquoise to deep, sun glitter in a path toward you
    ctx.fillStyle = D.ui.grad(0, hz, 0, V.h, [[0, '#9be2f2'], [0.35, '#5cc4e4'], [1, '#2a8fc0']]); ctx.fillRect(0, hz, V.w, V.h - hz);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (let r = 0; r < 6; r++) { ctx.beginPath(); const yy = hz + 10 + r * 18; for (let x = 0; x <= V.w; x += 16) { const y2 = yy + Math.sin(x * 0.03 + t * 1.4 + r) * 2; if (x) ctx.lineTo(x, y2); else ctx.moveTo(x, y2); } ctx.globalAlpha = 0.4 - r * 0.05; ctx.stroke(); }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 70; i++) { const d = (i * 0.618) % 1, yy = hz + 4 + d * d * (V.h - hz) * 0.7, spread = 10 + d * 160, xx = sx + Math.sin(i * 12.9898) * spread, tw = 0.5 + 0.5 * Math.sin(t * 6 + i * 2.3); if (tw > 0.45) { ctx.fillStyle = `rgba(255,252,230,${Math.min(0.95, (tw - 0.45) * 2)})`; ctx.fillRect(xx - 5 - d * 8, yy, 10 + d * 16, 2 + d * 2); } }
    // buoys out on the water, one per launch site, lit if reached
    ZONES.forEach((z, i) => { const bx = V.w * (0.3 + i * 0.1), by = hz + 14 + i * 3; ctx.fillStyle = sky().goal[i] ? '#d8584a' : 'rgba(216,88,74,0.35)'; ctx.beginPath(); ctx.moveTo(bx - 4, by); ctx.lineTo(bx + 4, by); ctx.lineTo(bx + 2, by - 10); ctx.lineTo(bx - 2, by - 10); ctx.fill(); });
    // the cliff top: felt grass with stitches
    const gy = V.h - 150;
    ctx.fillStyle = D.ui.grad(0, gy - 90, 0, V.h, [[0, '#b4e69a'], [0.4, '#9ed88a'], [1, '#7cbf72']]);
    ctx.beginPath(); ctx.moveTo(0, gy - 60); ctx.quadraticCurveTo(V.w * 0.3, gy - 90, V.w * 0.62, gy - 50); ctx.quadraticCurveTo(V.w * 0.82, gy - 30, V.w * 0.86, gy - 10); ctx.lineTo(V.w * 0.86, V.h); ctx.lineTo(0, V.h); ctx.fill();
    ctx.fillStyle = D.ui.grad(V.w * 0.86, 0, V.w * 0.9, 0, [[0, '#e8c890'], [1, '#c89a68']]); ctx.beginPath(); ctx.moveTo(V.w * 0.86, gy - 10); ctx.lineTo(V.w * 0.9, V.h); ctx.lineTo(V.w * 0.86, V.h); ctx.fill();
    ctx.strokeStyle = 'rgba(150,110,70,0.35)'; ctx.lineWidth = 2; for (let k = 1; k < 6; k++) { const yy = gy - 10 + k * ((V.h - gy + 10) / 6); ctx.beginPath(); ctx.moveTo(V.w * 0.86, yy); ctx.lineTo(V.w * 0.86 + (yy - gy + 10) / (V.h - gy + 10) * V.w * 0.04, yy + 3); ctx.stroke(); }
    // a rim of sunlight along the cliff's edge
    ctx.strokeStyle = 'rgba(255,250,210,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, gy - 60); ctx.quadraticCurveTo(V.w * 0.3, gy - 90, V.w * 0.62, gy - 50); ctx.quadraticCurveTo(V.w * 0.82, gy - 30, V.w * 0.86, gy - 10); ctx.stroke();
    ctx.setLineDash([6, 7]); ctx.strokeStyle = 'rgba(80,140,70,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, gy - 50); ctx.quadraticCurveTo(V.w * 0.3, gy - 80, V.w * 0.62, gy - 40); ctx.quadraticCurveTo(V.w * 0.8, gy - 22, V.w * 0.85, gy); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 40; i++) { const fx = (i * 97) % (V.w * 0.84), fy = gy - 20 + ((i * 53) % 150); ctx.fillStyle = ['#ffb0c8', '#ffe27a', '#ffffff', '#b8e0ff'][i % 4]; ctx.beginPath(); ctx.arc(fx, fy, 3, 0, Math.PI * 2); ctx.fill(); }
    // the stair down (left edge): a spiral of cloud
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 6; i++) cloud(ctx, 40 + Math.sin(i + t * 0.5) * 8, gy - 120 + i * 30, 18 - i, '#ffffff', 'rgba(200,200,230,0.4)');
    D.ui.txt('the stair home', 46, gy + 76, 12, '#3a5a4a', 'center', D.util.FONT_U, 700, 0.8);
    // Pip's Hangar: a felt tent with a propeller on top
    const hx = V.w * 0.12, hy = gy - 40;
    ctx.fillStyle = '#ffb36a'; ctx.beginPath(); ctx.moveTo(hx - 90, hy + 60); ctx.lineTo(hx, hy - 90); ctx.lineTo(hx + 90, hy + 60); ctx.fill();
    ctx.fillStyle = '#ffffff'; for (let i = -2; i <= 2; i += 2) { ctx.beginPath(); ctx.moveTo(hx + i * 18, hy + 60); ctx.lineTo(hx, hy - 90); ctx.lineTo(hx + (i + 1) * 18, hy + 60); ctx.fill(); }
    ctx.fillStyle = '#5a3a2a'; ctx.beginPath(); ctx.moveTo(hx - 26, hy + 60); ctx.quadraticCurveTo(hx, hy - 10, hx + 26, hy + 60); ctx.fill();
    ctx.save(); ctx.translate(hx, hy - 96); ctx.rotate(t * 3); ctx.fillStyle = '#d8584a'; ctx.fillRect(-30, -4, 60, 8); ctx.restore();
    D.ui.txt('HANGAR', hx, hy + 76, 13, '#5a3a2a', 'center', D.util.FONT_U, 800);
    // the ramp at the cliff's edge, the plane waiting on it
    const rx = V.w * 0.8, ry = gy - 26;
    ctx.strokeStyle = '#a07a40'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(rx - 90, ry - 60); ctx.quadraticCurveTo(rx - 10, ry - 4, rx + 60, ry - 10); ctx.stroke();
    ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 4; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(rx - 70 + k * 36, ry - 40 + k * 8); ctx.lineTo(rx - 70 + k * 36, ry + 30); ctx.stroke(); }
    ctx.save(); ctx.translate(rx - 50, ry - 50); ctx.rotate(0.45); ctx.scale(1.3, 1.3); drawCraft(D, craftTier(sky()), t, { morph: morphStage(sky()) }); ctx.restore();
    // Fennimore's stall
    const fx = V.w * 0.56, fy = gy - 6;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(fx - 70, fy - 120, 140, 14);
    for (let i = 0; i < 7; i++) { ctx.fillStyle = i % 2 ? '#ffffff' : '#7ac8ff'; ctx.beginPath(); ctx.moveTo(fx - 70 + i * 20, fy - 106); ctx.lineTo(fx - 50 + i * 20, fy - 106); ctx.lineTo(fx - 60 + i * 20, fy - 92); ctx.fill(); }
    ctx.fillStyle = '#c89a58'; ctx.fillRect(fx - 64, fy - 40, 128, 40); ctx.strokeStyle = '#a07a40'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx - 64, fy - 106); ctx.lineTo(fx - 64, fy); ctx.moveTo(fx + 64, fy - 106); ctx.lineTo(fx + 64, fy); ctx.stroke();
    D.ui.txt('FENNIMORE’S', fx, fy - 113, 11, '#3a5a8a', 'center', D.util.FONT_U, 800);
    D.ui.txt('fine fish restaurant', fx, fy - 24, 10, '#5a3a2a', 'center', D.util.FONT_U, 700);
    // the colony, waving in unison (a little too long)
    for (let i = 0; i < 4; i++) drawPenguin(D, 'crowd', V.w * 0.36 + i * 34, gy - 50 - (i % 2) * 8, { t: 0, scale: 0.55, flap: -1.1 + Math.sin(t * 5) * 0.5 });
    } // (end of the painted Nest)
    // the people
    const hot = hoverSpot();
    for (const sp of spots()) {
      if (three) { /* drawn by nest3d */ }
      else if (sp.id === 'grey') { ctx.globalAlpha = 0.55 + 0.2 * Math.sin(t); drawPenguin(D, 'grey', sp.x, sp.y, { t, scale: 0.75, face: 1, flap: -1.1 + Math.sin(t * 5) * 0.5 }); ctx.globalAlpha = 1; }
      else drawPenguin(D, sp.id as PenguinKind, sp.x, sp.y, { t, scale: 0.95, face: sp.id === 'bramble' ? -1 : 1, talk: dlg?.line?.s === sp.id ? 1 : 0 });
      if (!dlg && sp.id !== 'grey' && !s.rel[sp.id as CharId]?.met) D.ui.glow(sp.x, sp.y - 90, 14, '#ffcf4a', 0.5 + 0.4 * Math.sin(t * 4));
      if (!dlg && !panel && (hot === sp || sp.id === 'pip' || sp.id === 'bramble')) { ctx.font = `800 13px ${D.util.FONT_U}`; const w = ctx.measureText(sp.label).width + 18; D.ui.rr(sp.x - w / 2, sp.y - sp.h - 44, w, 24, 12); ctx.fillStyle = hot === sp ? '#ffffff' : 'rgba(255,250,240,0.82)'; ctx.fill(); D.ui.txt(sp.label, sp.x, sp.y - sp.h - 32, 13, '#3a2a4a', 'center', D.util.FONT_U, 800); }
    }
    // you
    if (!three) {
    ctx.save(); ctx.translate(V.w * 0.42, V.h - 110);
    const m = morphStage(sky());
    if (m >= 4) drawPenguin(D, 'hero', 0, 0, { t, scale: 1, morph: m });
    else { ctx.translate(0, -30 + Math.sin(t * 2) * 3); drawPilot(D, m, t, 26); D.ui.txt('(you, in a puddle)', 0, 58, 11, '#3a5a4a', 'center', D.util.FONT_U, 600, 0.6); ctx.fillStyle = 'rgba(120,200,240,0.35)'; ctx.beginPath(); ctx.ellipse(0, 36, 40, 9, 0, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
    }
    // arrival: the rain stops mid-air and turns to sunlight
    if (arriveT < 3.5) {
      const k = arriveT / 3.5;
      for (let i = 0; i < 160; i++) {
        const x = (i * 97.3) % V.w, y0 = (i * 61.7) % V.h;
        const fall = Math.max(0, 0.6 - arriveT) * 900, rise = Math.max(0, arriveT - 0.9) * 60 * (1 + (i % 5) * 0.3);
        const y = y0 + fall * 0.2 - rise;
        if (arriveT < 0.9) { ctx.strokeStyle = `rgba(160,180,220,${0.7 * (1 - arriveT)})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2, y + 14 * Math.max(0.05, 0.9 - arriveT)); ctx.stroke(); }
        else { ctx.fillStyle = `rgba(255,226,122,${(1 - k) * 0.9})`; ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill(); }
      }
      if (arriveT < 0.8) { ctx.fillStyle = `rgba(40,30,60,${0.5 * (1 - arriveT / 0.8)})`; ctx.fillRect(0, 0, V.w, V.h); }
    }
    // at the edges, a faint wrong grey (the Ministry of Pleasant Weather is exporting something; docs/core-canon.md)
    const vg = ctx.createRadialGradient(V.w / 2, V.h / 2, Math.min(V.w, V.h) * 0.45, V.w / 2, V.h / 2, Math.max(V.w, V.h) * 0.75);
    vg.addColorStop(0, 'rgba(120,120,127,0)'); vg.addColorStop(1, `rgba(120,120,127,${0.22 + 0.04 * Math.sin(t * 0.3)})`); ctx.fillStyle = vg; ctx.fillRect(0, 0, V.w, V.h);
    nestHud();
  }
  function hoverSpot(): Spot | null { for (const sp of spots()) if (D.hover(sp.x - sp.w / 2, sp.y - sp.h, sp.w, sp.h)) return sp; return null; }
  function nestHud() {
    const V = D.V, ctx = D.ctx, sk = sky();
    feltPanel(D, 14, 14, 300, 118);
    D.ui.txt(s.odyssey.name || 'Diver', 34, 40, 20, '#3a2a4a', 'left', D.util.FONT_U, 800);
    D.ui.txt(`${MORPH[morphStage(sk)].name}  ·  ${CRAFTS[craftTier(sk)]}`, 34, 62, 13, '#5a4a6a', 'left', D.util.FONT_U, 600);
    D.ui.txt(`▤ ${Math.floor(s.wallet.mats.paper || 0)} paper`, 34, 88, 16, '#3a4a6a', 'left', D.util.FONT_U, 800);
    D.ui.drawPearl(176, 88, 8, false); D.ui.txt(`${Math.floor(s.deep.pearls)} pearls`, 190, 88, 16, '#3a2a4a', 'left', D.util.FONT_U, 800);
    const L = skyLight(sk), next = s.odyssey.lampsLit < 3 && s.odyssey.lampsLit >= 1 ? LAMPS[s.odyssey.lampsLit] : null;
    D.ui.txt(next ? `Light ${L.toFixed(1)} / ${next.need} for Lamp ${ROMAN[next.n - 1]}` : `Light from Skyward: ${L.toFixed(1)}`, 34, 112, 12.5, '#c9a24a', 'left', D.util.FONT_U, 800);
    // quests
    const active = Object.entries(s.odyssey.quests).filter(([, v]) => v === 'active').map(([k]) => k);
    let y = 34;
    for (const q of active.slice(0, 3)) { D.ctx.font = `800 14px ${D.util.FONT_U}`; const qw = D.ctx.measureText(questName(q)).width; D.ctx.fillStyle = 'rgba(255,250,240,0.94)'; D.ui.rr(V.w - 42 - qw, y - 14, qw + 28, 28, 14); D.ctx.fill(); D.ui.txt(questName(q), V.w - 28, y + 1, 14, '#b8402e', 'right', D.util.FONT_U, 800); y += 34; }
    if (dlg || panel) return;
    // the four big buttons
    const bw = Math.min(200, (V.w - 100) / 4), bx = V.w / 2 - bw * 2 - 24, by = V.h - 92;
    if (puffButton(D, bx, by, bw, 66, 'FLY', { col: '#ff9a7a', size: 22, sub: 'launch sites' }) || D.Input.pressed['KeyF']) panel = 'zones';
    if (puffButton(D, bx + bw + 16, by, bw, 66, 'Hangar', { col: '#ffcf8a', size: 20, sub: `${totalUpLevels(sk)}/${MAX_UP_LEVELS} upgrades` }) || D.Input.pressed['KeyH']) panel = 'hangar';
    const anyMap = MAPS.some((_, i) => mapScouted(sk, i));
    if (puffButton(D, bx + (bw + 16) * 2, by, bw, 66, 'Defend', { col: anyMap ? '#b8e8a0' : '#e8e0e4', size: 20, sub: anyMap ? 'the nests' : 'scout from the air first' }) || D.Input.pressed['KeyN']) panel = 'maps';
    if (puffButton(D, bx + (bw + 16) * 3, by, bw, 66, 'Nexus', { col: '#d8d0f0', size: 20, sub: 'the stair home' })) goHome();
  }
  function goHome() {
    game.travel('nexus3d', undefined, { kind: 'crumple', fromCol: '#bfe6ff', toCol: '#2a1a3a', world: 'nexus', label: 'The Nexus', dur: 3.0, forms: ['plane', 'diver'], rim: '#bfe6ff' });
  }

  // ---------------- panels ----------------
  function panelFrame(title: string, sub: string) {
    const V = D.V;
    D.ctx.fillStyle = 'rgba(60,40,90,0.3)'; D.ctx.fillRect(0, 0, V.w, V.h);
    const w = Math.min(1040, V.w - 40), h = Math.min(640, V.h - 40), x = V.w / 2 - w / 2, y = V.h / 2 - h / 2;
    feltPanel(D, x, y, w, h);
    D.ui.txt(title, x + 34, y + 44, 30, '#3a2a4a', 'left', D.util.FONT_U, 800);
    D.ui.txt(sub, x + 34, y + 74, 14, '#5a4a6a', 'left', D.util.FONT_U, 600);
    if (puffButton(D, x + w - 140, y + 22, 110, 46, 'Close', { col: '#e8e0f0', size: 15 }) || D.hit('pause')) panel = null;
    return { x, y, w, h };
  }
  function zonesPanel() {
    const { x, y, w, h } = panelFrame('Launch sites', 'Each site flies over a different part of the old sea. Reach the buoy to open the next.');
    const cw = (w - 68 - 32) / 3, ch = (h - 130) / 2;
    ZONES.forEach((z, i) => {
      const cx = x + 34 + (i % 3) * (cw + 16), cy = y + 100 + Math.floor(i / 3) * (ch + 14), open = zoneOpen(sky(), i);
      const hov = open && D.hover(cx, cy, cw, ch);
      D.ui.rr(cx, cy, cw, ch, 18); D.ctx.fillStyle = open ? D.ui.grad(cx, cy, cx, cy + ch, [[0, z.sky[0]], [0.6, z.sky[2]], [0.61, z.sea[0]], [1, z.sea[1]]]) as unknown as string : '#e8e0e4'; D.ctx.fill();
      D.ctx.lineWidth = hov ? 4 : 2; D.ctx.strokeStyle = hov ? '#ff8a5a' : 'rgba(120,100,120,0.4)'; D.ctx.stroke();
      const ink = z.idea === 'night' && open ? '#fff6e0' : '#3a2a4a';
      D.ui.txt(`${ROMAN[i]}. ${z.name.replace('Over ', '')}`, cx + 16, cy + 26, 16, ink, 'left', D.util.FONT_U, 800);
      D.ui.txt(z.sub, cx + 16, cy + 48, 12.5, ink, 'left', D.util.FONT_U, 600, 0.8);
      if (open) {
        D.ui.txt(`best ${Math.floor(sky().best[i])} m`, cx + 16, cy + ch - 46, 14, '#fff6e0', 'left', D.util.FONT_U, 700);
        D.ui.txt(`${sky().goal[i] ? '✓' : '○'} buoy ${z.goal} m   ${sky().far[i] ? '✓' : '○'} far ${z.goal * FAR_MULT} m`, cx + 16, cy + ch - 22, 12, '#fff6e0', 'left', D.util.FONT_U, 700);
        if (D.clickIn(cx, cy, cw, ch)) launch(i);
      } else {
        const u = z.unlock, why = [u.goal !== undefined && !sky().goal[u.goal] ? `reach the buoy over ${ZONES[u.goal].name.replace('Over ', 'the ')}` : '', u.td !== undefined && !(sky().td.stars[u.td] > 0) ? `defend ${MAPS[u.td].name}` : ''].filter(Boolean).join(' and ');
        D.ui.txt('locked', cx + 16, cy + ch - 46, 14, '#8a7a8a', 'left', D.util.FONT_U, 800);
        D.ui.wrap(`To open: ${why}.`, cx + 16, cy + ch - 26, cw - 30, 11.5, '#8a7a8a', 1.3);
      }
    });
    if (D.Input.pressed['Space'] && zoneOpen(sky(), lastZone)) launch(lastZone);
  }
  function hangarPanel() {
    const sk = sky();
    const { x, y, w, h } = panelFrame('Pip’s Hangar', `Paper: ${Math.floor(s.wallet.mats.paper || 0)}.  ${owed() < 1 ? 'Half price. He says you know why.' : 'Every upgrade brings the metamorphosis closer.'}`);
    // the craft and the pilot
    const lw = 280;
    D.ui.rr(x + 30, y + 96, lw, h - 130, 18); D.ctx.fillStyle = 'rgba(191,230,255,0.6)'; D.ctx.fill();
    D.ctx.drawImage(craftPortrait(craftTier(sk), morphStage(sk), t, sk.up), x + 30 + lw / 2 - 135, y + 72, 270, 270); // 3D, turning slowly
    D.ui.txt(CRAFTS[craftTier(sk)], x + 30 + lw / 2, y + 310, 20, '#3a2a4a', 'center', D.util.FONT_U, 800);
    const m = morphStage(sk), nextM = MORPH[m + 1];
    D.ui.txt(`You: ${MORPH[m].name}`, x + 30 + lw / 2, y + 340, 15, '#5a4a6a', 'center', D.util.FONT_U, 700);
    if (nextM) D.ui.txt(`next change at ${nextM.at} upgrades (${totalUpLevels(sk)} now)`, x + 30 + lw / 2, y + 362, 12, '#8a7a8a', 'center', D.util.FONT_U, 600);
    const st = planeStats(sk, totalRelics(s), !!s.small.days.walls);
    let yy = y + 400;
    for (const l of [`launch ${st.v0.toFixed(0)} m/s off a ${st.rampH} m ramp`, `lift ×${(st.liftK / 0.05).toFixed(2)}  ·  drag ×${(st.cd0 / 0.004).toFixed(2)}`, st.thrust ? `rocket ${st.fuel.toFixed(1)} s of thrust` : 'no rocket yet', st.boosts ? `${st.boosts} booster${st.boosts > 1 ? 's' : ''}` : 'no boosters yet', st.relicBonus ? `Deep relics as blueprints: +${Math.round(st.relicBonus * 100)}% lift` : 'Deep relics would add lift (as blueprints)']) { D.ui.txt(l, x + 50, yy, 12.5, '#3a2a4a', 'left', D.util.FONT_U, 600); yy += 22; }
    // upgrades
    const gx = x + 30 + lw + 20, gw = w - lw - 80, cw = (gw - 16) / 2, ch = (h - 130 - 32) / 3;
    SKY_UPGRADES.forEach((u, i) => {
      const cx = gx + (i % 2) * (cw + 16), cy = y + 96 + Math.floor(i / 2) * (ch + 16), lv = sk.up[u.id] || 0, cost = upCost(u.id as UpId, lv, owed()), paper = s.wallet.mats.paper || 0;
      D.ui.rr(cx, cy, cw, ch, 16); D.ctx.fillStyle = 'rgba(255,244,224,0.9)'; D.ctx.fill(); D.ctx.strokeStyle = 'rgba(200,140,90,0.5)'; D.ctx.lineWidth = 2; D.ctx.stroke();
      D.ui.txt(u.name, cx + 16, cy + 24, 17, '#3a2a4a', 'left', D.util.FONT_U, 800);
      for (let k = 0; k < u.max; k++) { D.ctx.fillStyle = k < lv ? '#ff8a5a' : 'rgba(200,180,180,0.5)'; D.ctx.beginPath(); D.ctx.arc(cx + cw - 20 - (u.max - 1 - k) * 14, cy + 24, 5, 0, Math.PI * 2); D.ctx.fill(); }
      D.ui.txt(u.levels[lv], cx + 16, cy + 48, 12.5, '#5a4a6a', 'left', D.util.FONT_U, 600);
      D.ui.wrap(u.desc, cx + 16, cy + 68, cw - 150, 11, '#8a7a8a', 1.3);
      if (isFinite(cost)) {
        if (puffButton(D, cx + cw - 128, cy + ch - 52, 112, 42, `${cost}`, { col: paper >= cost ? '#ffcf8a' : '#e8e0e4', disabled: paper < cost, size: 16, sub: 'paper' })) {
          s.wallet.mats.paper = paper - cost; sk.up[u.id] = lv + 1; D.audio.SFX.buy();
          say(`${u.name}: ${u.levels[lv + 1]}`, '#3a4a6a');
          game.markDirty(); game.save(); checkStory();
        }
      } else D.ui.txt('MAX', cx + cw - 72, cy + ch - 30, 16, '#c9a24a', 'center', D.util.FONT_U, 800);
    });
  }
  function mapsPanel() {
    const sk = sky();
    const { x, y, w, h } = panelFrame('Defend the Nests', 'Things are crawling up out of the sea after the eggs.');
    const cw = (w - 68 - 16) / 2, ch = (h - 130) / 2;
    // the practice beach, and the book of everything that has come up the sand
    const taught = !!s.odyssey.flags.nestLesson, met = ENEMY_ORDER.filter((id) => s.odyssey.flags[seenKey(id)]).length;
    if (!taught) D.ui.glow(x + w - 372, y + 45, 100, '#ffb060', 0.35 + 0.15 * Math.sin(t * 4));
    if (puffButton(D, x + w - 456, y + 20, 168, 50, 'Practice beach', { col: taught ? '#fff1c8' : '#ffb36a', size: 15, sub: taught ? 'again, with Bramble' : 'start here' })) startDefense(-1, 'normal');
    if (puffButton(D, x + w - 278, y + 20, 124, 50, 'Creatures', { col: '#cfe8f0', size: 14, sub: `${met} of ${ENEMY_ORDER.length}` })) { panel = 'creatures'; D.Input.clicks.length = 0; return; }
    let later: (() => void) | null = null;
    MAPS.forEach((m, i) => {
      const cx = x + 34 + (i % 2) * (cw + 16), cy = y + 100 + Math.floor(i / 2) * (ch + 14), open = mapScouted(sk, i);
      D.ui.rr(cx, cy, cw, ch, 18); D.ctx.fillStyle = open ? m.ground : '#e8e0e4'; D.ctx.fill(); D.ctx.strokeStyle = 'rgba(120,100,120,0.4)'; D.ctx.lineWidth = 2; D.ctx.stroke();
      // a little map preview
      if (open) {
        const c = D.ctx, mw = 168, mh = 108; c.save(); c.translate(cx + cw - mw - 16, cy + 16); D.ui.rr(0, 0, mw, mh, 12); c.fillStyle = 'rgba(90,60,40,0.25)'; c.save(); c.translate(0, 3); c.fill(); c.restore(); c.clip(); c.scale(mw / 1000, mw / 1000);
        const sea = c.createLinearGradient(0, 0, 130, 0); sea.addColorStop(0, m.water); sea.addColorStop(1, '#ffffff'); c.fillStyle = m.ground; c.fillRect(0, 0, 1000, 660); c.fillStyle = 'rgba(120,170,80,0.55)'; c.beginPath(); c.ellipse(m.nest[0] + 60, m.nest[1], 260, 330, 0, 0, 7); c.fill(); c.fillStyle = sea; c.fillRect(0, 0, 110, 660);
        c.lineJoin = c.lineCap = 'round'; for (const [lw, col] of [[62, 'rgba(120,80,40,0.35)'], [46, '#c8a070']] as [number, string][]) { c.lineWidth = lw; c.strokeStyle = col; for (const p of m.paths) { c.beginPath(); p.forEach(([px, py], k) => (k ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke(); } }
        c.fillStyle = '#8a8494'; for (const [px, py] of m.spots) { c.beginPath(); c.ellipse(px, py, 24, 16, 0, 0, 7); c.fill(); }
        c.fillStyle = '#7a5228'; c.beginPath(); c.arc(m.nest[0], m.nest[1], 52, 0, 7); c.fill(); c.fillStyle = '#fffaf0'; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(m.nest[0] + Math.cos(k * 1.26) * 20, m.nest[1] + Math.sin(k * 1.26) * 18, 13, 16, 0, 0, 7); c.fill(); }
        D.ctx.restore();
      }
      D.ui.txt(m.name, cx + 18, cy + 28, 18, '#3a2a4a', 'left', D.util.FONT_U, 800);
      D.ui.txt(open ? m.sub : 'not yet scouted', cx + 18, cy + 50, 12.5, '#5a4a6a', 'left', D.util.FONT_U, 600);
      if (!open) { const z = ZONES.find((zz) => zz.scouts === i)!; D.ui.wrap(`Scout it from the air: reach the buoy ${z.name.replace('Over', 'over')}.`, cx + 18, cy + 80, cw - 210, 12, '#8a7a8a', 1.3); return; }
      const stars = sk.td.stars[i] || 0;
      for (let k = 0; k < 3; k++) { D.ctx.fillStyle = k < stars ? '#ffcf4a' : 'rgba(200,190,190,0.6)'; star(cx + 30 + k * 30, cy + 82, 11); }
      D.ui.txt(`${sk.td.heroic[i] ? '◆ Heroic' : ''}  ${sk.td.iron[i] ? '◆ Iron' : ''}`, cx + 120, cy + 82, 12, '#c9a24a', 'left', D.util.FONT_U, 800);
      // who comes here: the ones you have met, and the outlines of those you have not
      const who = ENEMY_ORDER.filter((id) => m.waves.some((q) => parseWave(q).some((g) => g.type === id))), room = (cw - 40) / Math.max(7, who.length), ps = Math.min(56, room + 6, ch - 188); let tip: EnemyId | null = null;
      if (ps > 24) who.forEach((id, k) => { const met = !!s.odyssey.flags[seenKey(id)], q = ps * (ENEMIES[id].boss ? 1.25 : 1), px = cx + 20 + room * (k + 0.5), py = cy + 126 + (ch - 188) / 2, pic = met ? nestPortrait(ENEMIES[id].model) : nestShadow(ENEMIES[id].model); if (pic) { D.ctx.globalAlpha = met ? 1 : 0.55; D.ctx.drawImage(pic, px - q / 2, py - q / 2, q, q); D.ctx.globalAlpha = 1; } if (met && D.hover(px - room / 2, py - q / 2, room, q)) tip = id; });
      if (tip) { const e = ENEMIES[tip as EnemyId]; later = () => { D.ctx.font = `700 13px ${D.util.FONT_U}`; const line = `${e.name}. ${e.tip}`, lw = D.ctx.measureText(line).width + 28, lx = Math.min(x + w - lw - 10, cx + 16); D.ui.rr(lx, cy + 98, lw, 28, 14); D.ctx.fillStyle = '#3a2a4a'; D.ctx.fill(); D.ui.txt(line, lx + 14, cy + 113, 13, '#fff4e0', 'left', D.util.FONT_U, 700); }; }
      const by = cy + ch - 58;
      if (puffButton(D, cx + 16, by, 120, 46, 'Defend', { col: '#b8e8a0', size: 16 })) startDefense(i, 'normal');
      const ho = heroicOpen(sk, i);
      if (puffButton(D, cx + 146, by, 110, 46, 'Heroic', { col: ho ? '#ffb0a0' : '#e8e0e4', disabled: !ho, size: 14, sub: '5 eggs, tougher' })) startDefense(i, 'heroic');
      if (puffButton(D, cx + 266, by, 110, 46, 'Iron', { col: ho ? '#c8c8d8' : '#e8e0e4', disabled: !ho, size: 14, sub: '5 towers, 1 wave' })) startDefense(i, 'iron');
    });
    (later as (() => void) | null)?.();
  }
  /** everyone who has come up the beach so far: who they are and what stops them */
  function creaturesPanel() {
    const { x, y, w, h } = panelFrame('Up from the sea', 'Everyone who has come for the eggs so far, and what stops them.'), n = 4, cw = (w - 68 - (n - 1) * 10) / n, rows = Math.ceil(ENEMY_ORDER.length / n), ch = (h - 122) / rows; let tip: EnemyId | null = null;
    if (puffButton(D, x + w - 258, y + 20, 104, 50, 'Back', { col: '#fff1c8', size: 15 })) { panel = 'maps'; D.Input.clicks.length = 0; return; }
    ENEMY_ORDER.forEach((id, i) => {
      const e = ENEMIES[id], met = !!s.odyssey.flags[seenKey(id)], cx = x + 34 + (i % n) * (cw + 10), cy = y + 96 + Math.floor(i / n) * ch, hh = ch - 10, over = met && D.hover(cx, cy, cw, hh);
      D.ui.rr(cx, cy, cw, hh, 14); D.ctx.fillStyle = met ? (over ? '#ffffff' : e.boss ? '#ffe8dc' : '#f4f8f0') : 'rgba(220,214,222,0.6)'; D.ctx.fill();
      const p = met ? nestPortrait(e.model) : nestShadow(e.model); if (p) D.ctx.drawImage(p, cx + 6, cy + hh / 2 - Math.min(74, hh) / 2, Math.min(74, hh), Math.min(74, hh));
      const tx = cx + Math.min(74, hh) + 12; D.ui.txt(met ? e.name : '…', tx, cy + hh / 2 - 12, 13.5, '#3a2a4a', 'left', D.util.FONT_U, 800);
      if (met) D.ui.wrap(over ? e.tip : e.trait || 'nothing special', tx, cy + hh / 2 + 6, cw - Math.min(74, hh) - 18, 11, over ? '#3a6a4a' : '#8a5a4a', 1.2, 'left', 600);
      if (over) tip = id;
    });
    if (tip) { const e = ENEMIES[tip as EnemyId]; D.ui.txt(e.desc, x + w / 2, y + h - 16, 13, '#5a4a6a', 'center', D.util.FONT_U, 600); }
  }
  function star(x: number, y: number, r: number) { const ctx = D.ctx; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); }

  // ---------------- results after a flight ----------------
  function resultsRender() {
    const V = D.V, r = results!, p = r.run.pay;
    nestRender();
    D.ctx.fillStyle = 'rgba(60,40,90,0.3)'; D.ctx.fillRect(0, 0, V.w, V.h);
    const w = Math.min(640, V.w - 40), h = Math.min(560, V.h - 40), x = V.w / 2 - w / 2, y = V.h / 2 - h / 2;
    feltPanel(D, x, y, w, h);
    D.ui.txt(`${Math.floor(r.stats.dist)} metres!`, V.w / 2, y + 50, 36, '#3a2a4a', 'center', D.util.FONT_U, 800);
    D.ui.txt(r.run.newBest ? 'a new best' : `best ${Math.floor(sky().best[r.zone])} m`, V.w / 2, y + 84, 15, r.run.newBest ? '#ff8a5a' : '#8a7a8a', 'center', D.util.FONT_U, 800);
    const rows: [string, string, number][] = [['distance', `${Math.floor(r.stats.dist)} m`, p.parts.dist], ['height', `${Math.floor(r.stats.maxH)} m`, p.parts.height], ['top speed', `${Math.floor(r.stats.topSpeed)} m/s`, p.parts.speed], ['style', `${Math.floor(r.stats.style)}`, p.parts.style], ['pickups', '', p.parts.pickups]];
    let yy = y + 124;
    for (const [a, b, c] of rows) { D.ui.txt(a, x + 70, yy, 16, '#5a4a6a', 'left', D.util.FONT_U, 700); D.ui.txt(b, x + w / 2, yy, 16, '#3a2a4a', 'center', D.util.FONT_U, 700); D.ui.txt(`+${c}`, x + w - 70, yy, 16, '#3a4a6a', 'right', D.util.FONT_U, 800); yy += 28; }
    D.ctx.fillStyle = 'rgba(200,140,90,0.5)'; D.ctx.fillRect(x + 60, yy - 10, w - 120, 2);
    D.ui.txt(`▤ ${p.paper} paper${p.pearls ? `   ·   ${p.pearls} pearls` : ''}`, V.w / 2, yy + 16, 22, '#3a4a6a', 'center', D.util.FONT_U, 800);
    yy += 50;
    for (const u of r.unlocks.slice(0, 3)) { D.ui.txt(u, V.w / 2, yy, 15, '#d8584a', 'center', D.util.FONT_U, 800); yy += 24; }
    // what to buy next, and what it will do (rule 12)
    if (r.next) {
      const n = r.next, pct = Math.max(1, Math.round(n.gain * 100));
      D.ui.txt(n.afford ? `Pip suggests: ${n.name} → ${n.level}  (▤ ${n.cost})` : `Save for: ${n.name} → ${n.level}  (▤ ${n.cost}, ${n.cost - (s.wallet.mats.paper || 0)} more)`, V.w / 2, yy + 4, 15, '#3a4a6a', 'center', D.util.FONT_U, 800);
      D.ui.txt(`about ${pct}% further on the same flight`, V.w / 2, yy + 26, 13, '#5a4a6a', 'center', D.util.FONT_U, 600);
    }
    const bw = 170, by = y + h - 84;
    if (puffButton(D, V.w / 2 - bw * 1.5 - 16, by, bw, 60, 'Fly again', { col: '#ff9a7a', size: 18, sub: 'Space' }) || D.hit('confirm')) { results = null; launch(lastZone); return; }
    if (puffButton(D, V.w / 2 - bw / 2, by, bw, 60, 'Hangar', { col: '#ffcf8a', size: 18, sub: 'H' }) || D.Input.pressed['KeyH']) { results = null; mode = 'nest'; panel = 'hangar'; music(); checkStory(); return; }
    if (puffButton(D, V.w / 2 + bw / 2 + 16, by, bw, 60, 'The Nest', { col: '#b8e8a0', size: 18, sub: 'Esc' }) || D.hit('pause')) { results = null; mode = 'nest'; music(); checkStory(); return; }
    D.Input.clicks.length = 0;
  }

  // ---------------- dialogue (felt-stitched, sunny) ----------------
  function dialogueBox() {
    const d = dlg!, V = D.V, ctx = D.ctx;
    const line = d.line, bw = Math.min(980, V.w - 60), bh = 160, bx = V.w / 2 - bw / 2, by = V.h - bh - 14;
    if (d.choosing) {
      const ch = d.choices(), cw = Math.min(700, V.w - 80);
      ch.forEach((c, i) => {
        const y = V.h - 30 - (ch.length - i) * 64;
        if (puffButton(D, V.w / 2 - cw / 2, y, cw, 54, `${i + 1}.  ${resolve(c.t, d.ctx)}`, { size: 16, col: '#fff4e0' }) || D.Input.pressed['Digit' + (i + 1)]) { d.choose(i); flush(); if (d.done) closeDialogue(); }
      });
      return;
    }
    if (!line) { closeDialogue(); return; }
    feltPanel(D, bx, by, bw, bh);
    const sp = line.s;
    let tx = bx + 32, tw = bw - 64;
    const inScene = use3d && (sp === 'you' || CHARS[sp]?.look.kind === 'penguin'); // the camera frames them; no small portrait
    if (sp !== 'narr' && sp !== 'sys') {
      if (!inScene) { ctx.save(); ctx.beginPath(); ctx.rect(bx + 14, by + 8, 140, bh - 16); ctx.clip();
      const talk = d.shown < d.text().length ? 1 : 0;
      if (sp === 'you') { ctx.translate(bx + 84, by + 90); drawPilot(D, morphStage(sky()), t, 30); }
      else if (CHARS[sp]?.look.kind === 'penguin') drawPenguin(D, sp as PenguinKind, bx + 84, by + bh + 20, { t, scale: 1.9, talk });
      else if (CHARS[sp]) drawPerson(D, CHARS[sp], bx + 84, by + bh + 62, { face: 1, t, scale: 1.75, talk });
      ctx.restore();
      tx = bx + 176; tw = bw - 206; }
      const nm = sp === 'you' ? (s.odyssey.name || 'You') : CHARS[sp]?.name ?? sp;
      D.ui.txt(nm, tx, by + 30, 19, darker(CHARS[sp]?.color ?? '#3a2a4a') === '#3a2a4a' ? '#3a2a4a' : '#3a2a4a', 'left', D.util.FONT_U, 800);
      if (sp !== 'you' && CHARS[sp]) { ctx.font = `800 19px ${D.util.FONT_U}`; D.ui.txt(relName(s, sp as CharId), tx + ctx.measureText(nm).width + 14, by + 31, 11, '#8a7a8a', 'left', D.util.FONT_U, 700); }
      ctx.fillStyle = CHARS[sp]?.color ?? '#ff8a5a'; ctx.fillRect(tx, by + 44, 40, 3);
    }
    const txt = d.text();
    if (sp === 'narr') typeText(D, txt, tx, by + 36, tw, 18, '#4a3a5a', d.shown, D.util.FONT_U, 500, 1.45);
    else if (sp === 'sys') typeText(D, txt, tx, by + 36, tw, 14.5, '#2a6a8a', d.shown, D.util.FONT_U, 600, 1.5);
    else typeText(D, txt, tx, by + 66, tw, 17, '#3a2a4a', d.shown, D.util.FONT_U, 600, 1.45);
    if (d.shown >= txt.length) D.ui.txt('▸', bx + bw - 28, by + bh - 24, 16, '#ff8a5a', 'center');
    if (D.Input.clicks.length || D.Input.pressed['Space'] || D.Input.pressed['Enter'] || D.Input.pressed['KeyE']) {
      D.Input.clicks.length = 0;
      d.advance(); flush();
      if (d.done) closeDialogue();
    }
  }

  // ---------------- realm ----------------
  const realm: Realm & { debug: unknown } = {
    id: 'skyward', dim: '2d', world: 'skyward',
    enter(state, from) {
      void loadNest('pilot'); void loadSky('fish'); // ready before the first launch
      s = state; told.clear(); t = 0; mode = 'nest'; panel = null; dlg = null; flight?.dispose(); flight = null; defense?.dispose(); defense = null; results = null; queue.length = 0;
      document.title = 'Deepmaw: Odyssey — Skyward';
      arriveT = from === 'nexus2d' || from === 'nexus3d' ? 0 : 99;
      s.odyssey.chapter = Math.max(s.odyssey.chapter, 2);
      music();
      if (!s.odyssey.flags.skyArrived) queue.push('sky_arrive');
      applyEffects(s, { lore: ['SKY-1'] });
      checkStory();
    },
    get holdToasts() { return mode === 'flight' || mode === 'defense' || mode === 'island' || panel !== null; }, // a card and rings are up there: news waits until you are down
    update(dt) {
      t += dt; arriveT += dt;
      if (dlg) { dlg.tick(dt); flush(); }
      if (mode === 'flight' && flight) { flight.update(dt); if (flight.phase === 'done' && flight.outcome) endFlight(); }
      else if (mode === 'island' && island) { if (!dlg) island.update(dt); if (island.done && !dlg) startScene('island_there'); }
      else if (mode === 'defense' && defense) { defense.update(dt); }
      else if (mode === 'nest' && !dlg && arriveT > 2.2) {
        if (queue.length) startScene(queue.shift()!);
        else if (pendingLaunch >= 0) { const z = pendingLaunch; pendingLaunch = -1; launch(z); }
      }
    },
    render() {
      D.setView();
      if (mode === 'flight' && flight) { flight.render(); return; }
      if (mode === 'island' && island) { if (dlg?.line) island.speaker = dlg.line.s; island.render(); if (dlg) dialogueBox(); return; }
      if (mode === 'defense' && defense) { defense.render(); if (defense.done) endDefense(); return; }
      if (mode === 'results' && results) { resultsRender(); return; }
      nestRender();
      if (dlg) { dialogueBox(); return; }
      switch (panel) {
        case 'zones': zonesPanel(); break;
        case 'hangar': hangarPanel(); break;
        case 'maps': mapsPanel(); break;
        case 'creatures': creaturesPanel(); break;
        default: nestInput();
      }
    },
    exit(): RealmResult { dlg = null; panel = null; flight?.dispose(); flight = null; island?.dispose(); island = null; defense?.dispose(); defense = null; nest3?.dispose(); nest3 = null; return { data: { light: skyLight(s.sky) } }; },
    debug: null,
  };
  function nestInput() {
    if (D.hit('pause')) { goHome(); return; }
    for (const c of D.Input.clicks.splice(0)) {
      for (const sp of spots()) if (c.x > sp.x - sp.w / 2 && c.x < sp.x + sp.w / 2 && c.y > sp.y - sp.h && c.y < sp.y) { startScene(sceneFor(sp.id)); return; }
      if (c.x < 100 && c.y > D.V.h - 300) { goHome(); return; }
    }
  }

  realm.debug = {
    get mode() { return mode; }, get panel() { return panel; }, set panel(p: Panel) { panel = p; }, get dlg() { return dlg; }, get flight() { return flight; }, get island() { return island; }, get defense() { return defense; }, get results() { return results; },
    launch, startDefense, startScene, sceneFor, checkStory, get queue() { return queue; },
    bot() { if (defense && !defense.done) botTurn(defense.g); },
    finishResults() { if (mode === 'results') { results = null; mode = 'nest'; checkStory(); } },
  };
  return realm;
}

export const SKY_SCENES: Record<string, Scene> = CHAPTER2;
