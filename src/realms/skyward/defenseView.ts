// The Nest Defense on screen: the beach is drawn by defense3d.ts; this file draws everything over it and reads the
// clicks. Everything is a click: stones to build, towers to upgrade, sand to move the hero. Keys 1/2/3 for the hero's
// powers, Space to start or call the next wave, P to pause, F for speed, Esc to close a menu or give up.
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { Defense, FLOP_CD, FLOP_R, RALLY_CD, STRIKE_CD, dpsAgainst, hitsWhat, type Enemy, type Mode, type Tower, type Prio } from './defenseSim';
import { TOWERS, TOWER_ORDER, ENEMIES, distToPath, type EnemyDef, type EnemyId, type TowerId, type TowerLevel } from './defenseData';
import { towerUnlocked, morphStage } from '../../systems/skyward';
import { DefenseScene3D } from './defense3d';
import { LESSON_STEPS, lessonStart } from './lesson';
import { nestPortrait } from './nestPortrait';
import { clear2D } from '../../engine/gl';
import { feltPanel, puffButton } from './art';

const TAU = Math.PI * 2, INK = '#3a2a4a', SOFT = '#5a4a6a', RED = '#d8584a';
const spotR = 32;
export const seenKey = (id: EnemyId) => 'nestSeen_' + id;
type Opt = { label: string; sub: string; col: string; disabled: boolean; act: () => void; pic: string | null; glyph?: string; id?: TowerId; next?: TowerLevel };

export class DefenseView {
  g: Defense;
  speed = 1;
  /** pause, and keep building (docs/research/tower-defense.md rule 4) */
  paused = false;
  /** the enemy whose stats are shown (rule 2) */
  selEnemy: number | null = null;
  private opts: { morph: number; towers: TowerId[]; seed: number };
  sel: { kind: 'spot' | 'tower'; i: number } | null = null;
  targeting = false;
  t = 0;
  done: { stars: number; quit: boolean; retry?: boolean } | null = null;
  private k = 1; private ox = 0; private oy = 0;
  readonly morph: number;
  s3: DefenseScene3D | null = null; private lastT = 0;
  /** the practice beach (lesson.ts): which step, and what the player has done in it */
  lesson = -1; private did = { opened: null as number | null, moved: false, sold: false, flopped: false };
  private banner: { text: string; sub: string; col: string; t: number } | null = null;
  private card: { def: EnemyDef; t: number } | null = null; private cards: EnemyDef[] = [];
  private shake = 0; private armed = -1; private lastShot = 0;
  private resultT = 0; private early = 0;

  /** where a path's wave flag stands: at its start, but never under the corner buttons */
  private flagAt(p: [number, number][]): [number, number] { return [Math.max(36, p[0][0] + 70), Math.max((130 - this.oy) / this.k, Math.min((this.D.V.h - 150 - this.oy) / this.k, p[0][1]))]; }
  dispose() { this.s3?.dispose(); this.s3 = null; }

  constructor(private D: DeepAPI, private s: GameState, map: number, mode: Mode) {
    this.morph = morphStage(s.sky);
    const towers = map < 0 ? (['coral', 'cannon'] as TowerId[]) : TOWER_ORDER.filter((id) => towerUnlocked(s.sky, id));
    this.opts = { morph: this.morph, towers, seed: s.portrait.seed + s.sky.defenses };
    this.g = new Defense(map, mode, this.opts);
    if (map < 0) { this.lesson = 0; lessonStart(this.g); }
  }

  // layout ↔ screen
  private L(x: number, y: number) { return { x: this.ox + x * this.k, y: this.oy + y * this.k }; }
  private fit() { const V = this.D.V; this.k = Math.min(V.w / 1000, (V.h - 20) / 640); this.ox = (V.w - 1000 * this.k) / 2; this.oy = (V.h - 640 * this.k) / 2 + 10; }
  private get calm() { return this.s.settings.reducedMotion; }

  update(dt: number) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt * 2.4);
    if (this.banner && (this.banner.t += dt) > 2.4) this.banner = null;
    if (this.card && (this.card.t += dt) > 7.5) this.card = null;
    if (!this.card && this.cards.length) { this.card = { def: this.cards.shift()!, t: 0 }; }
    if (this.done) return;
    const g = this.g;
    this.teach();
    if (this.paused && g.state === 'play') return;
    let left = dt * this.speed;
    while (left > 1e-6) { const h = Math.min(1 / 60, left); g.step(h); left -= h; }
    this.hear();
    if ((g.state === 'won' || g.state === 'lost') && !this.resultT) { this.resultT = 0.001; this.D.audio.SFX[g.state === 'won' ? 'victory' : 'death']?.(); if (g.state === 'won') this.s3?.celebrate(); }
    if (this.resultT) this.resultT += dt;
  }
  /** what just happened on the beach, as sounds, banners and cards */
  private hear() {
    const g = this.g, F = this.D.audio.SFX, say = (text: string, sub = '', col = INK) => { this.banner = { text, sub, col, t: 0 }; };
    for (const e of g.events.splice(0)) switch (e.k) {
      case 'wave': if (this.lesson < 0) say(e.n === g.waves.length && g.waves.length > 1 ? 'The last wave' : g.waves.length > 1 ? `Wave ${e.n}` : 'Here they come', this.early ? `called early: +${this.early} shells` : '', INK); this.early = 0; break;
      case 'clear': if (g.wave < g.waves.length) { say('Beach clear!', `+${e.n} shells`, '#3a7a4a'); F.bigpearl(); this.s3?.celebrate(); } break;
      case 'boss': say(ENEMIES[e.id!].name, 'is on the beach', RED); F.roar(); this.shake = this.calm ? 0 : 0.8; this.meet(e.id!); break;
      case 'seen': this.meet(e.id!); break;
      case 'wind': F.telegraph(); F.rumble(); break;
      case 'power': F.roar(); this.shake = this.calm ? 0 : 0.7; break;
      case 'interrupt': F.bossHit(); F.bigpearl(); say('Interrupted!', '', '#3a7a4a'); break;
      case 'crack': case 'split': F.crack(); break;
      case 'rally': F.buy(); break;
      case 'kill': F.pearl(Math.min(7, g.kills % 8)); break;
      case 'bosskill': F.kill(); F.relic(); this.shake = this.calm ? 0 : 1; say(`${ENEMIES[e.id!].name} is beaten`, '', '#3a7a4a'); break;
      case 'leak': F.hurt(); this.shake = this.calm ? 0 : 0.4; break;
      case 'shot': if (this.t - this.lastShot > 0.07) { this.lastShot = this.t; if (e.tower === 'coral') F.bite(); else if (e.tower === 'cannon') { if (e.big) F.chomp(); else F.splash(); } else if (e.tower === 'jelly') F.zap(); } break;
    }
  }
  /** a creature nobody has met before gets a card (kept in the save, so only once) */
  private meet(id: EnemyId) { const f = this.s.odyssey.flags, k = seenKey(id); if (this.lesson >= 0 || f[k]) return; f[k] = true; this.cards.push(ENEMIES[id]); }
  private teach() {
    if (this.lesson < 0) return;
    const g = this.g, st = LESSON_STEPS[this.lesson];
    if (this.sel?.kind === 'spot') this.did.opened = this.sel.i; else if (this.sel?.kind === 'tower') this.did.opened = null;
    if (st.done(g, this.did)) { this.lesson++; this.did = { opened: null, moved: false, sold: false, flopped: false }; LESSON_STEPS[this.lesson].begin?.(g); this.D.audio.SFX.pearl(this.lesson); }
  }

  render() {
    const D = this.D, ctx = D.ctx, V = D.V, g = this.g, t = this.t, m = g.map;
    this.fit(); const k = this.k;
    if (this.shake > 0) { this.ox += Math.sin(t * 61) * this.shake * 7; this.oy += Math.cos(t * 53) * this.shake * 6; }
    const s3 = (this.s3 ??= new DefenseScene3D(g, this.morph)), free = (i: number) => !g.towerAt(i), step = this.lesson >= 0 ? LESSON_STEPS[this.lesson] : null;
    const hot = this.sel?.kind === 'spot' ? this.sel.i : m.spots.findIndex(([x, y], i) => free(i) && this.hoverL(x, y, 30));
    s3.render({ k, ox: this.ox, oy: this.oy, Vw: V.w, Vh: V.h, t, dt: this.paused ? 0 : Math.min(0.05, Math.max(0, t - this.lastT)) * this.speed, hot: hot < 0 && step ? step.at(g)?.spot ?? -1 : hot, quality: this.s.settings.quality, morph: this.morph,
      plane: (() => { const f = g.fx.find((q) => q.kind === 'plane' && q.t >= 0); if (!f) return null; const q = f.t / f.dur; return { x: -100 + q * 1200, y: f.y - 20 + q * 20 }; })() }); this.lastT = t;
    clear2D(ctx);
    ctx.save(); ctx.translate(this.ox, this.oy); ctx.scale(k, k);
    if (g.state !== 'won' && g.state !== 'lost') m.spots.forEach(([x, y], i) => { if (free(i)) { ctx.lineCap = 'round'; for (const [w, c] of [[8, 'rgba(58,42,74,0.5)'], [4, '#fff8ea']] as [number, string][]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x - 7, y - 4); ctx.lineTo(x + 7, y - 4); ctx.moveTo(x, y - 11); ctx.lineTo(x, y + 3); ctx.stroke(); } } });
    this.ground(); this.marks(); this.effects(); this.flags();
    ctx.restore();
    const over = g.state === 'won' || g.state === 'lost';
    if (!over) this.menus(); else this.menuButtons = [];
    // once it's over, the HUD's buttons sit under the results card and must not take its clicks
    const held = over ? D.Input.clicks.splice(0) : this.menuHeld();
    this.hud(); this.cardsAndBanners(); if (step) this.lessonBar();
    if (held) D.Input.clicks.push(...held);
    if (over) this.results(); else this.input();
  }
  /** a click on the open menu is the menu's, even where it lies over a button of the board */
  private menuHeld() { const c = this.D.Input.clicks, on = c.filter((q) => this.menuButtons.some((b) => Math.hypot(q.x - b.x, q.y - b.y) < b.r)); if (on.length) c.splice(0, c.length, ...c.filter((q) => !on.includes(q))); return on; }
  private hoverL(x: number, y: number, r: number) { const D = this.D; const mx = (D.Input.mx - this.ox) / this.k, my = (D.Input.my - this.oy) / this.k; return !D.Input.touch && Math.hypot(mx - x, (my - y) * 1.6) < r; }

  /** what lies on the sand: beams of light, kelp's reach, range rings, the strike's mark */
  private ground() {
    const D = this.D, ctx = D.ctx, g = this.g, m = g.map, t = this.t, H: Partial<Record<string, number>> = { beam0: 62, beam1: 72, beamA: 58, beamB: 96 };
    for (const tw of g.towers) {
      const L = g.level(tw), [x, y] = m.spots[tw.spot]; if ((tw.sleep ?? 0) > 0) continue;
      if (tw.type === 'kelp') { const r = L.slowR ?? 85; ctx.strokeStyle = 'rgba(70,150,90,0.35)'; ctx.fillStyle = 'rgba(70,150,90,0.10)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); }
      if (tw.type === 'beam' && g.state === 'play') for (let b = 0; b < (L.beams ?? 1); b++) {
        // from the lamp down to the sand: a cone that ends where the light lands
        const a = tw.ang + (b * TAU) / (L.beams ?? 1), h = (H['beam' + (tw.branch >= 0 ? 'AB'[tw.branch] : tw.lvl)] ?? 60) * 0.62, ex = x + Math.cos(a) * L.range, ey = y + Math.sin(a) * L.range, px = -Math.sin(a), py = Math.cos(a), col = tw.branch === 0 ? '190,225,255' : '255,240,170';
        const bg = ctx.createLinearGradient(x, y - h, ex, ey); bg.addColorStop(0, `rgba(${col},0.85)`); bg.addColorStop(0.35, `rgba(${col},0.38)`); bg.addColorStop(1, `rgba(${col},0)`);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(x + px * 3, y - h + py * 3); ctx.lineTo(ex + px * 24, ey + py * 24); ctx.lineTo(ex - px * 24, ey - py * 24); ctx.lineTo(x - px * 3, y - h - py * 3); ctx.fill(); ctx.restore();
      }
    }
    if (this.targeting) { const mx = (D.Input.mx - this.ox) / this.k, my = (D.Input.my - this.oy) / this.k; ctx.fillStyle = 'rgba(216,88,74,0.14)'; ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.setLineDash([9, 7]); ctx.lineDashOffset = -t * 30; ctx.beginPath(); ctx.ellipse(mx, my, 114, 66, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(mx - 10, my); ctx.lineTo(mx + 10, my); ctx.moveTo(mx, my - 10); ctx.lineTo(mx, my + 10); ctx.stroke(); }
    const h = g.hero, boss = g.enemies.find((e) => e.wind > 0);
    if (boss && h.dead <= 0) { // the flop's reach, shown only when it matters
      const inr = Math.hypot(boss.x - h.x, boss.y - h.y) < FLOP_R + boss.def.r * 0.6; ctx.strokeStyle = inr ? 'rgba(90,200,120,0.9)' : 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); ctx.beginPath(); ctx.arc(h.x, h.y, FLOP_R, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      const u = 1 - boss.wind / 2.4; ctx.strokeStyle = 'rgba(216,88,74,0.9)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(boss.x, boss.y, 210 * u + 20, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(216,88,74,0.10)'; ctx.fill();
    }
  }
  /** health bars and states over everyone's heads */
  private marks() {
    const D = this.D, ctx = D.ctx, g = this.g, t = this.t, bar = (x: number, y: number, w: number, k: number, col: string, h = 4) => { ctx.fillStyle = 'rgba(40,24,50,0.55)'; D.ui.rr(x - w / 2 - 1, y - 1, w + 2, h + 2, 3); ctx.fill(); if (k > 0) { ctx.fillStyle = col; D.ui.rr(x - w / 2, y, w * Math.min(1, k), h, 2); ctx.fill(); } };
    for (const tw of g.towers) if ((tw.sleep ?? 0) > 0) { const [x, y] = g.map.spots[tw.spot]; for (let i = 0; i < 3; i++) { const u = (t * 0.6 + i / 3) % 1; D.ui.txt('z', x + 14 + u * 16, y - 44 - u * 26, 13 + u * 8, '#e8ecff', 'center', D.util.FONT_U, 800, 1 - u); } bar(x, y + 24, 40, tw.sleep! / 5, '#b0b8f0'); }
    for (const e of g.enemies) {
      if (e.dead) continue; const r = e.def.r, top = e.y - r * 1.9 - (e.def.float ? 22 : 0) - (e.elite ? 14 : 0) - (e.def.boss ? 26 : 0);
      if (e.buried) { D.ui.txt('≈', e.x, e.y - 8, 16, 'rgba(120,90,50,0.8)', 'center', D.util.FONT_U, 800); continue; }
      if (e.stun > 0) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; ctx.fillStyle = '#ffe27a'; ctx.strokeStyle = '#b8862a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * r, top + 4 + Math.sin(a) * 4, 3, 0, TAU); ctx.fill(); ctx.stroke(); }
      if (e.burnT > 0) D.ui.glow(e.x, e.y - r * 0.5, r * 1.3, '#ff8a4a', 0.5);
      if (e.haste > 0) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; for (let i = -1; i <= 1; i++) { const bx = e.x - Math.cos(e.ang) * (r + 6), by = e.y - Math.sin(e.ang) * (r + 6) + i * 6; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - Math.cos(e.ang) * 12, by - Math.sin(e.ang) * 12); ctx.stroke(); } }
      const w = Math.max(24, r * 2.1);
      if (e.shield > 0) { const n = e.def.shield! * (e.elite ? 2 : 1), row = Math.min(n, 9); for (let i = 0; i < e.shield; i++) { ctx.fillStyle = '#9ad8e8'; ctx.strokeStyle = '#2f6a80'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.x - ((row - 1) * 5) / 2 + (i % row) * 5, top - Math.floor(i / row) * 6, 2.4, 0, TAU); ctx.fill(); ctx.stroke(); } }
      else if (e.shell > 0) bar(e.x, top, w, e.shell / (e.def.shell! * (e.maxHp / e.def.hp)), '#e0b070');
      else if (e.hp < e.maxHp && !e.def.boss) bar(e.x, top, w, e.hp / e.maxHp, e.elite ? '#ffcf4a' : '#ff8a5a');
      if (e.wind > 0) { const p = 1 + Math.sin(t * 18) * 0.12; D.ui.txt('!', e.x, top - 18, 34 * p, RED, 'center', D.util.FONT_U, 900); }
    }
    const h = g.hero, home = g.map.nest;
    if (h.dead > 0) D.ui.txt(`you, back in ${Math.ceil(h.dead)}`, home[0] - 90, home[1] - 60, 14, INK, 'center', D.util.FONT_U, 800);
    else { bar(h.x, h.y - 44, 38, h.hp / h.maxHp, h.hp > h.maxHp * 0.4 ? '#7ad08a' : '#ff6a6a', 5); if (Math.hypot(h.tx - h.x, h.ty - h.y) > 6) { ctx.strokeStyle = 'rgba(58,42,74,0.45)'; ctx.setLineDash([4, 5]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.tx, h.ty); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.ellipse(h.tx, h.ty, 9, 5, 0, 0, TAU); ctx.stroke(); } }
    for (const q of g.guards) if (q.hp < q.maxHp) bar(q.x, q.y - 34, 24, q.hp / q.maxHp, '#7ad08a', 3);
    // the one you clicked
    const se = this.selEnemy !== null ? g.enemies.find((e) => e.id === this.selEnemy && !e.dead) : undefined;
    if (se) { ctx.strokeStyle = RED; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(se.x, se.y - 4, se.def.r + 12, 0, TAU); ctx.stroke(); }
  }
  private effects() {
    const D = this.D, ctx = D.ctx;
    for (const f of this.g.fx) {
      const q = f.t / f.dur;
      if (f.t < 0) { if (f.kind === 'bomb') { ctx.strokeStyle = 'rgba(216,88,74,0.7)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(f.x, f.y, f.r ?? 60, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } continue; }
      switch (f.kind) {
        case 'zap': { const jag = (w: number, col: string) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.beginPath(); f.pts!.forEach((p, i) => { const y = p.y - (i ? 10 : 14); if (!i) { ctx.moveTo(p.x, y); return; } const a = f.pts![i - 1], ay = a.y - (i > 1 ? 10 : 14); for (let j = 1; j <= 4; j++) { const u = j / 4, o = j < 4 ? Math.sin(i * 9.1 + j * 5.3 + Math.floor(f.t * 30) * 2.7) * 9 : 0; ctx.lineTo(a.x + (p.x - a.x) * u + o, ay + (y - ay) * u + o * 0.7); } }); ctx.stroke(); };
          jag(8, `rgba(170,140,255,${0.4 * (1 - q)})`); jag(3, `rgba(245,240,255,${1 - q})`); for (const p of f.pts!.slice(1)) D.ui.glow(p.x, p.y - 10, 22, '#c8b0ff', 0.7 * (1 - q)); break; }
        case 'boom': case 'bomb': ctx.fillStyle = `rgba(255,255,255,${0.2 * (1 - q)})`; ctx.beginPath(); ctx.arc(f.x, f.y, (f.r ?? 40) * (0.4 + q * 0.6), 0, TAU); ctx.fill(); ctx.strokeStyle = f.kind === 'bomb' ? `rgba(255,170,90,${1 - q})` : `rgba(255,244,236,${1 - q})`; ctx.lineWidth = 4 * (1 - q) + 1; ctx.stroke(); break;
        case 'flop': ctx.strokeStyle = `rgba(150,220,255,${1 - q})`; ctx.lineWidth = 9 * (1 - q) + 1; ctx.beginPath(); ctx.arc(f.x, f.y, (f.r ?? 80) * Math.min(1, q * 1.4), 0, TAU); ctx.stroke(); break;
        case 'power': ctx.strokeStyle = `rgba(90,80,130,${0.8 * (1 - q)})`; ctx.lineWidth = 14 * (1 - q) + 1; ctx.beginPath(); ctx.arc(f.x, f.y, (f.r ?? 200) * q, 0, TAU); ctx.stroke(); break;
        case 'serve': { const p = f.pts![0], u = Math.min(1, q * 1.2), x = f.x + (p.x - f.x) * u, y = f.y + (p.y - f.y) * u - Math.sin(u * Math.PI) * 60; ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(f.t * 16) * 0.4); ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#8a7a6a'; ctx.lineWidth = 1.5; ctx.fillRect(-10, -13, 20, 26); ctx.strokeRect(-10, -13, 20, 26); ctx.fillStyle = '#b0a8b0'; for (let i = 0; i < 4; i++) ctx.fillRect(-6, -8 + i * 5, i === 3 ? 7 : 12, 1.6); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(5, 8, 3, 0, TAU); ctx.fill(); ctx.restore(); break; }
        case 'heal': ctx.lineWidth = 2; for (const p of f.pts!) { ctx.strokeStyle = `rgba(110,220,130,${0.8 * (1 - q)})`; ctx.beginPath(); ctx.moveTo(f.x, f.y - 14); ctx.quadraticCurveTo((f.x + p.x) / 2, Math.min(f.y, p.y) - 40, p.x, p.y - 10); ctx.stroke(); D.ui.txt('+', p.x, p.y - 18 - q * 14, 16, '#3a9a4a', 'center', D.util.FONT_U, 900, 1 - q); } break;
        case 'root': { const r = f.r ?? 12, up = Math.min(1, f.t * 6) * Math.min(1, (f.dur - f.t) * 6); ctx.strokeStyle = '#2f6e3a'; ctx.lineWidth = 3.5; ctx.lineCap = 'round'; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r * 0.6 + 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.cos(a) * 6, y - 14 * up, f.x + Math.cos(a) * r * 0.4, y - 20 * up); ctx.stroke(); } break; }
        case 'clink': { ctx.strokeStyle = `rgba(255,255,255,${1 - q})`; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * (5 + q * 6), f.y + Math.sin(a) * (5 + q * 6)); ctx.lineTo(f.x + Math.cos(a) * (9 + q * 10), f.y + Math.sin(a) * (9 + q * 10)); ctx.stroke(); } break; }
        case 'text': ctx.lineWidth = 4; ctx.strokeStyle = `rgba(58,42,74,${0.65 * (1 - q)})`; ctx.font = `800 15px ${D.util.FONT_U}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeText(f.text!, f.x, f.y - q * 30); D.ui.txt(f.text!, f.x, f.y - q * 30, 15, f.col ?? INK, 'center', D.util.FONT_U, 800, 1 - q); break;
        default: break;
      }
    }
  }
  /** the wave flag at each path's start: GO, or the next wave */
  private flags() {
    const D = this.D, ctx = D.ctx, g = this.g; if (!this.canSend) return;
    for (const p of this.waysIn()) {
      const [x, y] = this.flagAt(p), pulse = 1 + 0.08 * Math.sin(this.t * 6);
      ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 26 * pulse, 0, TAU); ctx.fill(); ctx.strokeStyle = RED; ctx.lineWidth = 4; ctx.stroke();
      D.ui.txt(g.state === 'ready' ? 'GO' : '»', x, y, g.state === 'ready' ? 16 : 22, RED, 'center', D.util.FONT_U, 900);
      if (g.state !== 'ready') { ctx.strokeStyle = '#ff8a5a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 31, -Math.PI / 2, -Math.PI / 2 + TAU * (g.nextIn / Defense.NEXT_WINDOW)); ctx.stroke(); }
    }
  }
  /** the paths the next wave will use */
  private waysIn() { const g = this.g, w = g.waves[Math.min(g.wave, g.waves.length - 1)], on = new Set(w.map((q) => Math.min(q.path, g.map.paths.length - 1))); return g.map.paths.filter((_, i) => on.has(i)); }
  private get canSend() { const g = this.g; return !(this.lesson >= 0 && LESSON_STEPS[this.lesson].hold) && (g.state === 'ready' || (g.canCallNext && !(this.lesson >= 0 && g.enemies.length > 0))); }
  private send() { const g = this.g; if (g.state === 'ready') g.startWaves(); else { const b = g.callEarly(); if (b) this.early = b; } this.D.audio.SFX.warn?.(); }

  // ---------------------------------------------------------------- menus (drawn in screen space)
  menuButtons: { x: number; y: number; r: number; act: () => void; disabled: boolean }[] = [];
  private pic(name: string | null, x: number, y: number, s: number, dim = false) { const p = name ? nestPortrait(name) : null; if (!p) return; const c = this.D.ctx; c.save(); c.globalAlpha *= dim ? 0.35 : 1; c.drawImage(p, x - s / 2, y - s / 2, s, s); c.restore(); }
  private shell(x: number, y: number, s = 1) { const c = this.D.ctx; c.fillStyle = '#ffb36a'; c.strokeStyle = '#c87a3a'; c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(x, y + 6 * s); for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; c.lineTo(x + Math.cos(a) * 9 * s, y + 2 * s + Math.sin(a) * 9 * s); } c.closePath(); c.fill(); c.stroke(); for (let i = 1; i < 4; i++) { const a = Math.PI + (i / 4) * Math.PI; c.beginPath(); c.moveTo(x, y + 6 * s); c.lineTo(x + Math.cos(a) * 8 * s, y + 2 * s + Math.sin(a) * 8 * s); c.stroke(); } }
  private menus() {
    const D = this.D, ctx = D.ctx, g = this.g; this.menuButtons = [];
    if (!this.sel) { this.armed = -1; return; }
    const spot = this.sel.kind === 'spot' ? this.sel.i : g.towers[this.sel.i]?.spot;
    if (spot === undefined) { this.sel = null; return; }
    const c = this.L(g.map.spots[spot][0], g.map.spots[spot][1]), R = 84, V = D.V, opts: Opt[] = [], tw = this.sel.kind === 'tower' ? g.towers[this.sel.i] : null, buy = () => D.audio.SFX.buy();
    if (!tw) for (const id of TOWER_ORDER) { const def = TOWERS[id], open = g.allowed.includes(id), cost = def.levels[0].cost; opts.push({ label: open ? def.name : 'Not yet', sub: open ? `${cost}` : '?', col: def.col, disabled: !open || !g.canBuild(id), pic: open ? id + '0' : null, id: open ? id : undefined, act: () => { if (g.build(spot, id)) { buy(); this.sel = null; } } }); }
    else {
      const def = TOWERS[tw.type];
      if (tw.branch < 0 && tw.lvl === 0) { const n = def.levels[1]; opts.push({ label: n.name, sub: `${n.cost}`, col: def.col, disabled: g.shells < n.cost, pic: tw.type + '1', next: n, act: () => { if (g.upgrade(tw)) buy(); } }); }
      else if (tw.branch < 0) for (const b of [0, 1] as const) { const n = def.branches[b]; opts.push({ label: n.name, sub: `${n.cost}`, col: def.col, disabled: g.shells < n.cost, pic: tw.type + 'AB'[b], next: n, act: () => { if (g.upgrade(tw, b)) buy(); } }); }
      opts.push({ label: 'Sell', sub: `+${g.refund(tw)}`, col: '#a08a78', disabled: false, pic: null, glyph: 'sell', act: () => { g.sell(tw); this.did.sold = true; this.sel = null; D.audio.SFX.clank?.(); } });
      if (tw.type !== 'kelp' && !(tw.type === 'beam' && tw.branch !== 0)) { const P: Prio[] = tw.type === 'beam' ? ['first', 'strong'] : ['first', 'strong', 'close'], cur = tw.prio ?? 'first'; opts.push({ label: { first: 'Aims at the one in front', strong: 'Aims at the strongest', close: 'Aims at the closest' }[cur], sub: cur, col: '#8ab0e8', disabled: false, pic: null, glyph: 'aim', act: () => { tw.prio = P[(P.indexOf(cur) + 1) % P.length]; D.audio.SFX.click(); } }); }
    }
    const reach = (id: TowerId, L: TowerLevel) => (id === 'kelp' ? L.slowR ?? L.range : L.range) * this.k, ring = (r: number, col: string, dash = false) => { ctx.strokeStyle = 'rgba(58,42,74,0.35)'; ctx.lineWidth = 4.5; ctx.setLineDash(dash ? [9, 7] : []); ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, TAU); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke(); ctx.setLineDash([]); };
    if (tw) { ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.beginPath(); ctx.arc(c.x, c.y, reach(tw.type, g.level(tw)), 0, TAU); ctx.fill(); ring(reach(tw.type, g.level(tw)), '#fffaf0'); }
    // the ring keeps inside the window: it opens as a fan away from the nearest edge
    const n = opts.length, up = c.y - R - 60 > (this.lesson >= 0 ? 180 : 96), a0 = up ? -Math.PI / 2 : Math.PI / 2, gap = Math.min(0.92, 4.2 / Math.max(1, n)); let hovered = -1;
    const place = opts.map((_, i) => { const a = a0 + (i - (n - 1) / 2) * gap * (up ? 1 : -1); return { x: c.x + Math.cos(a) * R, y: c.y + Math.sin(a) * R }; });
    const sx = Math.max(0, 40 - Math.min(...place.map((p) => p.x))) - Math.max(0, Math.max(...place.map((p) => p.x)) - (V.w - 40));
    opts.forEach((o, i) => {
      const bx = place[i].x + sx, by = place[i].y, hov = D.Input.touch ? this.armed === i : Math.hypot(D.Input.mx - bx, D.Input.my - by) < 32, r = hov && !o.disabled ? 35 : 32;
      ctx.fillStyle = 'rgba(60,40,80,0.28)'; ctx.beginPath(); ctx.arc(bx, by + 4, r, 0, TAU); ctx.fill();
      ctx.fillStyle = o.disabled ? '#e4dce2' : hov ? '#ffffff' : '#fff4e0'; ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = o.disabled ? '#c8c0c4' : o.col; ctx.stroke();
      if (o.pic) this.pic(o.pic, bx, by - 5, r * 1.75, o.disabled); else if (o.glyph === 'aim') { ctx.strokeStyle = '#5a7ab0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(bx, by - 6, 10, 0, TAU); ctx.moveTo(bx - 14, by - 6); ctx.lineTo(bx + 14, by - 6); ctx.moveTo(bx, by - 20); ctx.lineTo(bx, by + 8); ctx.stroke(); } else if (o.glyph === 'sell') this.shell(bx, by - 8, 1.5); else D.ui.txt('?', bx, by - 6, 22, '#a098a0', 'center', D.util.FONT_U, 800);
      const lab = o.sub, w = Math.max(34, lab.length * 8 + 14); ctx.fillStyle = o.disabled ? '#c8c0c8' : INK; D.ui.rr(bx - w / 2, by + r - 13, w, 19, 9); ctx.fill(); D.ui.txt(lab, bx, by + r - 3, 12.5, o.disabled ? '#7a7280' : '#fff4e0', 'center', D.util.FONT_U, 800);
      if (hov) hovered = i;
      const act = () => { if (D.Input.touch && this.armed !== i && (o.id || o.next)) { this.armed = i; return; } this.armed = -1; o.act(); };
      this.menuButtons.push({ x: bx, y: by, r: 33, act, disabled: o.disabled && !(D.Input.touch && this.armed !== i) });
    });
    // before you buy: the reach on the map, damage against what is coming, and what it can hit (rule 1)
    const h = opts[hovered], id = tw?.type ?? h?.id, show = h?.next ?? (h?.id ? TOWERS[h.id].levels[0] : tw ? g.level(tw) : null);
    if (h && !h.id && !h.next) { const w = h.label.length * 8 + 28, y = place[hovered].y - 56; ctx.fillStyle = INK; D.ui.rr(place[hovered].x + sx - w / 2, y - 13, w, 26, 13); ctx.fill(); D.ui.txt(h.label, place[hovered].x + sx, y, 13.5, '#fff4e0', 'center', D.util.FONT_U, 700); }
    if (!id || !show) return;
    if (h?.id || h?.next) { ctx.fillStyle = 'rgba(255,240,200,0.12)'; ctx.beginPath(); ctx.arc(c.x, c.y, reach(id, show), 0, TAU); ctx.fill(); ring(reach(id, show), TOWERS[id].col, true); }
    this.towerCard(id, show, tw && h?.next ? g.level(tw) : null, c, tw);
  }
  /** a tower on a card: what it does, its numbers, what it is worth against the next wave, and where it can go */
  private towerCard(id: TowerId, L: TowerLevel, from: TowerLevel | null, c: { x: number; y: number }, tw: Tower | null) {
    const D = this.D, ctx = D.ctx, g = this.g, V = D.V, next = g.waves[Math.min(g.wave, g.waves.length - 1)] ?? [], kinds = [...new Set(next.map((q) => q.type))].slice(0, 5);
    const w = 316, path = !tw, h = 152 + (kinds.length ? 74 : 0) + (path ? 74 : 0), x = c.x < V.w / 2 ? Math.min(V.w - w - 12, c.x + 132) : Math.max(12, c.x - 132 - w), y = D.util.clamp(c.y - h / 2, 94, V.h - h - 104);
    feltPanel(D, x, y, w, h);
    D.ui.txt(L.name, x + 20, y + 28, 17, INK, 'left', D.util.FONT_U, 800); this.shell(x + w - 62, y + 25); D.ui.txt(`${L.cost}`, x + w - 48, y + 28, 15, INK, 'left', D.util.FONT_U, 800);
    D.ui.wrap(L.desc, x + 20, y + 52, w - 40, 12.5, SOFT, 1.32);
    const per = (q: TowerLevel) => (id === 'kelp' ? `${Math.round((q.slow ?? 0) * 100)}%` : id === 'beam' ? `${q.dmg}/s` : `${q.dmg}`), every = (q: TowerLevel) => (q.rate ? `${q.rate} s` : 'always');
    const cell = (i: number, name: string, a: string | null, b: string) => { const cx = x + 20 + i * ((w - 40) / 3); D.ui.txt(name, cx, y + 102, 10.5, '#8a7a8a', 'left', D.util.FONT_U, 700); D.ui.txt(a && a !== b ? `${a} › ${b}` : b, cx, y + 118, 14, a && a !== b ? '#3a7a4a' : INK, 'left', D.util.FONT_U, 800); };
    cell(0, id === 'kelp' ? 'SLOWS' : 'DAMAGE', from && per(from), per(L)); cell(1, 'EVERY', from && every(from), every(L)); cell(2, 'REACH', from && `${from.slowR ?? from.range}`, `${id === 'kelp' ? L.slowR : L.range}`);
    D.ui.txt(id === 'kelp' ? 'Walkers only: floaters drift over' : `Hits ${hitsWhat(id)}`, x + 20, y + 138, 11, '#5a6a8a', 'left', D.util.FONT_U, 700);
    let yy = y + 152;
    if (kinds.length) {
      D.ui.txt((id === 'kelp' ? 'What it does' : 'Damage a second') + (g.wave < g.waves.length ? ' to the next wave' : ' to this wave'), x + 20, yy + 8, 10.5, '#8a7a8a', 'left', D.util.FONT_U, 700);
      kinds.forEach((k, i) => { const v = dpsAgainst(id, L, ENEMIES[k]), cx = x + 42 + i * 54; this.pic(ENEMIES[k].model, cx, yy + 32, 36); D.ui.txt(v > 0 ? v.toFixed(0) : id === 'kelp' && !ENEMIES[k].float ? 'slow' : '0', cx, yy + 56, 13, v > 0 || (id === 'kelp' && !ENEMIES[k].float) ? '#3a7a4a' : RED, 'center', D.util.FONT_U, 800); });
      yy += 74;
    }
    if (path) { ctx.strokeStyle = 'rgba(200,140,90,0.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 20, yy); ctx.lineTo(x + w - 20, yy); ctx.stroke(); D.ui.txt('Grows into', x + 20, yy + 38, 11, '#8a7a8a', 'left', D.util.FONT_U, 700);
      const b = TOWERS[id].branches; [[id + '1', 'II'], [id + 'A', b[0].name], [id + 'B', b[1].name]].forEach(([p, n], i) => { const cx = x + 118 + i * 70; this.pic(p, cx, yy + 28, 44); D.ui.txt(n, cx, yy + 60, 10, INK, 'center', D.util.FONT_U, 700); if (i < 2) D.ui.txt(i ? 'or' : '›', cx + 35, yy + 30, i ? 10 : 15, '#a08a98', 'center', D.util.FONT_U, 700); }); }
  }

  // ---------------------------------------------------------------- HUD and input
  private hud() {
    const D = this.D, ctx = D.ctx, V = D.V, g = this.g;
    feltPanel(D, 12, 12, 336, 70);
    ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.ellipse(40, 46, 10, 13, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#c8a888'; ctx.lineWidth = 1.5; ctx.stroke();
    D.ui.txt(`${g.eggs}`, 57, 47, 22, g.eggs <= g.eggsMax * 0.3 ? RED : INK, 'left', D.util.FONT_U, 800);
    this.shell(114, 45, 1.2); D.ui.txt(`${g.shells}`, 132, 47, 22, INK, 'left', D.util.FONT_U, 800);
    D.ui.txt(g.waves.length > 1 ? `Wave ${Math.min(g.wave, g.waves.length)} of ${g.waves.length}` : 'One long wave', 206, 38, 14, INK, 'left', D.util.FONT_U, 800);
    if (g.waves.length > 1) for (let i = 0; i < g.waves.length; i++) { const px = 206 + i * Math.min(12, 124 / g.waves.length); ctx.fillStyle = i < g.wave - (g.enemies.length ? 1 : 0) ? '#7ab87a' : i < g.wave ? '#ff9a5a' : 'rgba(120,100,120,0.25)'; ctx.beginPath(); ctx.arc(px + 4, 57, i === g.waves.length - 1 ? 5 : 3.6, 0, TAU); ctx.fill(); }
    if (g.mode !== 'normal') D.ui.txt(g.mode === 'heroic' ? 'Heroic' : `Iron · towers ${g.towers.length}/${g.maxTowers}`, 24, 98, 13, INK, 'left', D.util.FONT_U, 800);
    const sp = [0.5, 1, 2], spLabel = this.speed === 0.5 ? '½×' : this.speed === 1 ? '1×' : '2×';
    if (puffButton(D, V.w - 236, 18, 104, 50, `▶ ${spLabel}`, { size: 16, col: '#bfe6ff', sub: 'F' }) || D.Input.pressed['KeyF']) this.speed = sp[(sp.indexOf(this.speed) + 1) % 3];
    if (puffButton(D, V.w - 350, 18, 104, 50, this.paused ? 'Resume' : 'Pause', { size: 15, col: this.paused ? '#ffcf8a' : '#e8f0ff', sub: 'P' }) || D.Input.pressed['KeyP']) this.paused = !this.paused;
    if (puffButton(D, V.w - 122, 18, 104, 50, this.lesson >= 0 ? 'Leave' : 'Give up', { size: 15, col: '#e8d8e0' })) this.done = { stars: 0, quit: true };
    if (this.paused && g.state === 'play') this.pill('Paused. You can still build, upgrade and sell.', V.w / 2, 104);
    this.boss(); this.powers(); this.nextWave(); this.enemyCard();
  }
  private pill(s: string, x: number, y: number, col = INK, size = 15) { const c = this.D.ctx; c.font = `700 ${size}px ${this.D.util.FONT_U}`; const w = c.measureText(s).width + 32; c.fillStyle = 'rgba(255,250,240,0.95)'; this.D.ui.rr(x - w / 2, y - 16, w, 32, 16); c.fill(); this.D.ui.txt(s, x, y + 1, size, col, 'center', this.D.util.FONT_U, 700); }
  private boss() {
    const D = this.D, ctx = D.ctx, V = D.V, bs = this.g.enemies.filter((e) => e.def.boss && !e.dead); if (!bs.length) return;
    const e = bs[0], w = Math.min(380, V.w - 740), x = V.w / 2 - w / 2 + 4, y = 22; if (w < 140) return;
    feltPanel(D, x, y, w, 46, 'rgba(255,250,240,0.96)', RED); this.pic(e.def.model, x + 26, y + 22, 44);
    D.ui.txt(e.def.name, x + 52, y + 16, 13.5, INK, 'left', D.util.FONT_U, 800); ctx.fillStyle = 'rgba(58,42,74,0.2)'; D.ui.rr(x + 52, y + 27, w - 70, 9, 4); ctx.fill(); ctx.fillStyle = RED; D.ui.rr(x + 52, y + 27, Math.max(4, (w - 70) * (e.hp / e.maxHp)), 9, 4); ctx.fill();
    if (e.wind > 0) this.pill({ summons: 'He is reaching for a paper. Belly Flop him!', gale: 'It breathes in. Belly Flop it!', spit: 'It opens wide. Belly Flop it!', dark: 'The lamp dims. Belly Flop it!' }[e.def.power!], V.w / 2, y + 68, RED);
  }
  /** the hero's three powers: a round button each, filling up again like a tide */
  private powers() {
    const D = this.D, ctx = D.ctx, V = D.V, g = this.g, h = g.hero, step = this.lesson >= 0 ? LESSON_STEPS[this.lesson].at(g)?.button : null;
    const one = (i: number, name: string, cd: number, max: number, act: () => void, draw: () => void, on = false) => {
      const x = 52 + i * 92, y = V.h - 62, ready = cd <= 0 && (h.dead <= 0 || i === 1), hov = D.hover(x - 34, y - 34, 68, 68);
      ctx.fillStyle = 'rgba(60,40,80,0.28)'; ctx.beginPath(); ctx.arc(x, y + 4, 34, 0, TAU); ctx.fill();
      ctx.fillStyle = on ? '#ffe0a0' : ready ? (hov ? '#ffffff' : '#fff4e0') : '#d8d0d8'; ctx.beginPath(); ctx.arc(x, y, 34, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(x, y - 2); ctx.globalAlpha = ready ? 1 : 0.4; draw(); ctx.restore();
      if (cd > 0) { ctx.fillStyle = 'rgba(58,42,74,0.35)'; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, 34, -Math.PI / 2, -Math.PI / 2 + TAU * (cd / max)); ctx.fill(); D.ui.txt(`${Math.ceil(cd)}`, x, y, 22, '#ffffff', 'center', D.util.FONT_U, 900); }
      ctx.lineWidth = 3.5; ctx.strokeStyle = ready ? '#ff9a5a' : '#b8b0b8'; ctx.beginPath(); ctx.arc(x, y, 34, 0, TAU); ctx.stroke();
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + 25, y - 25, 10, 0, TAU); ctx.fill(); D.ui.txt(`${i + 1}`, x + 25, y - 24, 12, '#fff4e0', 'center', D.util.FONT_U, 800);
      ctx.font = `700 11.5px ${D.util.FONT_U}`; const w = ctx.measureText(name).width + 14; ctx.fillStyle = 'rgba(255,250,240,0.92)'; D.ui.rr(x - w / 2, y + 32, w, 18, 9); ctx.fill(); D.ui.txt(name, x, y + 41.5, 11.5, INK, 'center', D.util.FONT_U, 700);
      if ((D.clickIn(x - 34, y - 34, 68, 68) || D.Input.pressed['Digit' + (i + 1)]) && g.state !== 'won' && g.state !== 'lost') { if (ready) act(); else D.audio.SFX.nope?.(); }
    };
    one(0, 'Belly Flop', h.flopCd, FLOP_CD, () => { if (g.flop()) { D.audio.SFX.crack(); this.did.flopped = true; this.shake = this.calm ? 0 : 0.5; } }, () => { ctx.strokeStyle = '#5ab0e0'; ctx.lineWidth = 3; for (const r of [22, 15]) { ctx.beginPath(); ctx.ellipse(0, 12, r, r * 0.42, 0, 0, TAU); ctx.stroke(); } this.pic('hero', 0, -4, 46); }, step === 'flop');
    one(1, 'Paper Strike', h.strikeCd, STRIKE_CD, () => { this.targeting = !this.targeting; this.sel = null; }, () => { ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#8a9ab0'; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(22, -14); ctx.lineTo(-20, 0); ctx.lineTo(-6, 5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#d0dcec'; ctx.beginPath(); ctx.moveTo(22, -14); ctx.lineTo(-6, 5); ctx.lineTo(-2, 17); ctx.closePath(); ctx.fill(); ctx.stroke(); }, this.targeting);
    if (this.lesson < 0) one(2, 'Call the Colony', h.rallyCd, RALLY_CD, () => { if (g.rally()) this.sel = null; }, () => { this.pic('folk', -11, -1, 34); this.pic('folk2', 11, -1, 34); this.pic('folk', 0, 4, 38); });
    if (this.targeting) this.pill('Click where the plane should bomb. Esc to cancel.', V.w / 2, V.h - 34, RED);
    else if (g.state === 'ready' && this.lesson < 0) this.pill('Build on the stones, then press GO.', V.w / 2, V.h - 34);
  }
  /** the next wave before you send it: who, how many, and what they shrug off (rule 3) */
  private nextWave() {
    const D = this.D, V = D.V, g = this.g; if (!this.canSend || g.wave >= g.waves.length) return;
    const groups = new Map<string, number>(); for (const q of g.waves[g.wave]) { const k = q.type + (q.elite ? '!' : ''); groups.set(k, (groups.get(k) ?? 0) + q.n); }
    const rows = [...groups.entries()].slice(0, 7), pw = 26 + rows.length * 56, px = V.w - 214 - pw, py = V.h - 98; let tip: string | null = null;
    if (px > 320) {
      feltPanel(D, px, py, pw, 82);
      rows.forEach(([k, n], i) => { const el = k.endsWith('!'), e = ENEMIES[k.replace('!', '') as EnemyId], cx = px + 41 + i * 56, known = !!this.s.odyssey.flags[seenKey(e.id)] || this.lesson >= 0;
        this.pic(e.model, cx, py + 30, el || e.boss ? 52 : 44); if (el) this.pic('crown', cx, py + 9, 18); D.ui.txt(`×${n}`, cx, py + 56, 13, INK, 'center', D.util.FONT_U, 800); D.ui.txt(!known ? 'NEW' : el ? 'elite' : e.boss ? 'boss' : e.tag ?? e.trait, cx, py + 70, 9.5, !known ? '#c86a1a' : RED, 'center', D.util.FONT_U, 800);
        if (D.hover(cx - 27, py + 4, 54, 74)) tip = `${el ? 'Elite ' : ''}${e.name}${e.trait && !e.boss ? ': ' + e.trait : ''}. ${e.tip}`; });
      if (tip) this.pill(tip, Math.min(V.w - 260, px + pw / 2), py - 24, INK, 13);
    }
    const bonus = Math.round(g.nextIn * 2), wait = g.state === 'play' && bonus === 0; if (wait) D.ui.glow(V.w - 106, V.h - 56, 110, '#ff9a7a', 0.3 + 0.2 * Math.sin(this.t * 5));
    if (puffButton(D, V.w - 196, V.h - 90, 180, 66, g.state === 'ready' ? 'GO!' : 'Next wave', { size: 18, col: '#ff9a7a', sub: g.state === 'ready' ? 'Space' : bonus > 0 ? `now: +${bonus} shells · Space` : 'when you are ready · Space' }) || D.Input.pressed['Space']) this.send();
  }
  /** the enemy you clicked (rule 2) */
  private enemyCard() {
    const D = this.D, V = D.V, g = this.g, se: Enemy | undefined = this.selEnemy !== null ? g.enemies.find((e) => e.id === this.selEnemy && !e.dead) : undefined;
    if (!se) { this.selEnemy = null; return; }
    if (this.card) this.card = null; // you asked about this one
    const e = se.def, w = 292, h = 138, x = V.w - w - 14, y = 84; feltPanel(D, x, y, w, h); this.pic(e.model, x + 42, y + 44, 62);
    D.ui.txt(`${se.elite ? 'Elite ' : ''}${e.name}`, x + 82, y + 26, 15, INK, 'left', D.util.FONT_U, 800); D.ui.txt(`health ${Math.ceil(se.hp)} of ${se.maxHp}`, x + 82, y + 46, 12, INK, 'left', D.util.FONT_U, 700);
    D.ui.txt([e.armor ? `armour ${Math.round(e.armor * 100)}%` : '', e.mr ? `stings −${Math.round(e.mr * 100)}%` : '', e.trait && !e.boss ? e.trait : ''].filter(Boolean).slice(0, 2).join(' · ') || 'nothing special', x + 82, y + 64, 11.5, RED, 'left', D.util.FONT_U, 700);
    D.ui.wrap(`${e.desc} ${e.tip}`, x + 18, y + 90, w - 36, 11.5, SOFT, 1.3);
  }
  /** the new creature's card, and the big words when something important happens */
  private cardsAndBanners() {
    const D = this.D, ctx = D.ctx, V = D.V, b = this.banner;
    if (b) { const a = Math.min(1, b.t * 5) * Math.min(1, (2.4 - b.t) * 3), pop = this.calm ? 1 : 1 + Math.max(0, 0.25 - b.t) * 1.6, y = V.h * 0.27; ctx.save(); ctx.globalAlpha = a; ctx.translate(V.w / 2, y); ctx.scale(pop, pop); const w = Math.max(280, b.text.length * 23), gr = ctx.createLinearGradient(-w, 0, w, 0); gr.addColorStop(0, 'rgba(255,250,240,0)'); gr.addColorStop(0.3, 'rgba(255,250,240,0.92)'); gr.addColorStop(0.7, 'rgba(255,250,240,0.92)'); gr.addColorStop(1, 'rgba(255,250,240,0)'); ctx.fillStyle = gr; ctx.fillRect(-w, -30, w * 2, b.sub ? 78 : 60); D.ui.txt(b.text, 0, 1, 36, b.col, 'center', D.util.FONT_U, 900); if (b.sub) D.ui.txt(b.sub, 0, 31, 16, SOFT, 'center', D.util.FONT_U, 700); ctx.restore(); }
    const c = this.card; if (!c || this.g.state === 'won' || this.g.state === 'lost') return;
    const e = c.def, w = 306, h = 142, slide = this.calm ? 0 : (1 - Math.min(1, c.t * 3)) ** 2 * 340, x = V.w - w - 14 + slide, y = 84; feltPanel(D, x, y, w, h, 'rgba(255,250,240,0.97)', e.boss ? RED : '#8ac0a8');
    this.pic(e.model, x + 52, y + 62, 88); D.ui.txt(e.boss ? 'BOSS' : 'NEW ON THE BEACH', x + 104, y + 24, 10.5, e.boss ? RED : '#3a7a5a', 'left', D.util.FONT_U, 800); D.ui.txt(e.name, x + 104, y + 43, 17, INK, 'left', D.util.FONT_U, 800);
    const y2 = D.ui.wrap(e.desc, x + 104, y + 64, w - 122, 11.5, SOFT, 1.3); void y2; D.ui.wrap(e.tip, x + 20, y + 118, w - 40, 12, '#3a6a4a', 1.25, 'left', 700);
    if (D.clickIn(x, y, w, h)) this.card = null;
  }
  /** the practice beach: one line at the top, and an arrow to the thing it is about */
  private lessonBar() {
    const D = this.D, ctx = D.ctx, V = D.V, g = this.g, st = LESSON_STEPS[this.lesson]; if (!st.say || g.state === 'won' || g.state === 'lost') return;
    const w = Math.min(520, V.w - 40), x = V.w / 2 - w / 2, y = 92, h = st.sub ? 76 : 56; feltPanel(D, x, y, w, h); this.pic('folk2', x + 38, y + h / 2, 56);
    D.ui.txt(st.say, x + 76, y + (st.sub ? 30 : 29), 19, INK, 'left', D.util.FONT_U, 800); if (st.sub) D.ui.txt(st.sub, x + 76, y + 54, 13, SOFT, 'left', D.util.FONT_U, 600);
    const at = st.at(g); if (!at || (this.sel && at.spot !== undefined)) return;
    const q = at.spot !== undefined ? this.L(g.map.spots[at.spot][0], g.map.spots[at.spot][1] - (g.towerAt(at.spot) ? 62 : 20)) : at.pos ? this.L(...at.pos) : at.button === 'go' ? { x: V.w - 106, y: V.h - 100 } : { x: 52, y: V.h - 108 };
    const bob = this.calm ? 0 : Math.abs(Math.sin(this.t * 4)) * 12; ctx.fillStyle = '#ff8a4a'; ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(q.x, q.y - 4 - bob); ctx.lineTo(q.x - 17, q.y - 26 - bob); ctx.lineTo(q.x - 7, q.y - 26 - bob); ctx.lineTo(q.x - 7, q.y - 50 - bob); ctx.lineTo(q.x + 7, q.y - 50 - bob); ctx.lineTo(q.x + 7, q.y - 26 - bob); ctx.lineTo(q.x + 17, q.y - 26 - bob); ctx.closePath(); ctx.stroke(); ctx.fill();
  }

  private input() {
    const D = this.D, g = this.g;
    if (D.hit('pause')) { if (this.targeting) this.targeting = false; else if (this.sel) this.sel = null; else this.done = { stars: 0, quit: true }; }
    for (const c of D.Input.clicks.splice(0)) {
      // radial menu first
      const mb = this.menuButtons.find((b) => Math.hypot(c.x - b.x, c.y - b.y) < b.r);
      if (mb) { if (!mb.disabled) mb.act(); else D.audio.SFX.nope?.(); continue; }
      const lx = (c.x - this.ox) / this.k, ly = (c.y - this.oy) / this.k;
      if (this.targeting) { if (g.strike(lx, ly)) D.audio.SFX.dash(); this.targeting = false; continue; }
      if (this.canSend && this.waysIn().some((p) => { const [fx, fy] = this.flagAt(p); return Math.hypot(lx - fx, ly - fy) < 30; })) { this.send(); continue; }
      const spot = g.map.spots.findIndex(([x, y], i) => Math.hypot(lx - x, (ly - y + (g.towerAt(i) ? 18 : 0)) * (g.towerAt(i) ? 0.85 : 1.3)) < spotR);
      const hitE = spot >= 0 ? undefined : g.enemies.filter((e) => !e.dead && Math.hypot(lx - e.x, ly - (e.y - (e.def.float ? 18 : 6))) < e.def.r + 10).sort((a, b) => Math.hypot(lx - a.x, ly - a.y) - Math.hypot(lx - b.x, ly - b.y))[0];
      if (hitE) { this.selEnemy = this.selEnemy === hitE.id ? null : hitE.id; this.sel = null; D.audio.SFX.click(); continue; }
      if (spot >= 0) {
        const ti = g.towers.findIndex((t) => t.spot === spot);
        this.sel = ti >= 0 ? { kind: 'tower', i: ti } : { kind: 'spot', i: spot }; this.armed = -1;
        D.audio.SFX.click(); continue;
      }
      if (this.sel) { this.sel = null; continue; }
      if (lx >= 0 && lx <= 1000 && ly >= 0 && ly <= 640) { g.moveHero(lx, ly); this.did.moved = true; }
    }
  }

  private results() {
    const D = this.D, V = D.V, g = this.g, won = g.state === 'won', les = this.lesson >= 0;
    if (this.resultT < 1.4) return;
    D.ctx.fillStyle = 'rgba(60,40,80,0.35)'; D.ctx.fillRect(0, 0, V.w, V.h);
    const w = 540, h = 306, x = V.w / 2 - w / 2, y = V.h / 2 - h / 2; feltPanel(D, x, y, w, h);
    D.ui.txt(won ? (les ? 'You have it.' : 'The nests are safe!') : 'The eggs are taken…', V.w / 2, y + 48, 30, INK, 'center', D.util.FONT_U, 800);
    const st = g.stars;
    if (les) { this.pic('folk2', V.w / 2 - 44, y + 118, 92); this.pic('hero', V.w / 2 + 44, y + 118, 92); D.ui.wrap(won ? '“Oh, that was good,” says Bramble. “Have you done it before?”' : '“They were only practising too,” says Bramble. “Again?”', V.w / 2, y + 186, w - 80, 15, SOFT, 1.3, 'center'); }
    else {
      for (let i = 0; i < 3; i++) { const on = i < st, u = Math.max(0, Math.min(1, (this.resultT - 1.5 - i * 0.28) * 4)); if (on && u > 0 && this.stars < i + 1) { this.stars = i + 1; D.audio.SFX.pearl(i * 2 + 1); } this.star(V.w / 2 - 74 + i * 74, y + 118, on ? 22 + 8 * u + (this.calm ? 0 : Math.sin(u * Math.PI) * 10) : 22, on && u > 0); }
      D.ui.txt(won ? `${g.eggs} of ${g.eggsMax} eggs saved · ${g.kills} driven off` : 'They will come again tomorrow night. So will you.', V.w / 2, y + 172, 15, SOFT, 'center', D.util.FONT_U, 600);
      const worst = (Object.entries(g.leaksBy) as [EnemyId, number][]).sort((a, b) => b[1] - a[1])[0]; // what got through, and what stops it (rule 11)
      if (worst && !won) { const e = ENEMIES[worst[0]]; this.pic(e.model, x + 60, y + 200, 48); D.ui.txt(`Most got through: ${e.name} (${worst[1]}).`, x + 92, y + 192, 13.5, RED, 'left', D.util.FONT_U, 800); D.ui.txt(e.tip, x + 92, y + 211, 13, INK, 'left', D.util.FONT_U, 600); }
    }
    const back = Math.max(0, g.wave - 3), by = y + h - 74;
    if (!won && !les && g.snaps.length > 1 && puffButton(D, V.w / 2 - 256, by, 170, 56, `From wave ${back + 1}`, { col: '#bfe6ff', size: 15, sub: 'your towers as they were' })) {
      this.g = Defense.retryFrom(g, back, this.opts); this.s3?.setGame(this.g); this.resultT = 0; this.stars = 0; this.sel = null; this.selEnemy = null; D.Input.clicks.length = 0; return;
    }
    const two = won || les || g.snaps.length <= 1;
    if (puffButton(D, two ? V.w / 2 - 170 : V.w / 2 - 78, by, 160, 56, 'Again', { col: '#bfe6ff', sub: 'from the start' })) this.done = { stars: st, quit: false, retry: true };
    if (puffButton(D, two ? V.w / 2 + 10 : V.w / 2 + 90, by, 160, 56, 'Continue', { col: '#ffcf8a' }) || D.hit('confirm')) this.done = { stars: st, quit: false };
    D.Input.clicks.length = 0;
  }
  private stars = 0;
  private star(x: number, y: number, r: number, on: boolean) {
    const ctx = this.D.ctx;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fillStyle = on ? '#ffcf4a' : '#e8e0e4'; ctx.fill(); ctx.strokeStyle = on ? '#c9a24a' : '#c8c0c4'; ctx.lineWidth = 3; ctx.stroke();
  }
}

export { ENEMIES };
