// The Nest Defense on screen: drawing and click/tap input for the simulation in defenseSim.ts.
// Everything is a click: stones to build, towers to upgrade, sand to move the hero. Keys 1/2 for the
// hero's abilities, Space to start or call the next wave, F for double speed, Esc to give up.
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { Defense, FLOP_CD, STRIKE_CD, dpsAgainst, hitsWhat, type Mode, type Tower, type Prio } from './defenseSim';
import { TOWERS, TOWER_ORDER, ENEMIES, pointAt, type TowerId } from './defenseData';
import { towerUnlocked, morphStage } from '../../systems/skyward';
import { DefenseScene3D } from './defense3d';
import { clear2D, showGL } from '../../engine/gl';
import { drawPenguin, feltPanel, puffButton, drawCraft } from './art';

const TAU = Math.PI * 2;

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
  private decor: { x: number; y: number; r: number; kind: number }[] = [];
  private groundCv: HTMLCanvasElement | null = null;
  private chicks: { x: number; y: number; ph: number }[] = [];
  readonly morph: number;
  /** the beach in 3D (defense3d.ts); the 2D painting stays as the fallback */
  use3d = true; s3: DefenseScene3D | null = null; private lastT = 0;
  /** where a path's wave flag stands: at its start, but never under the corner buttons */
  private flagAt(p: [number, number][]): [number, number] { return [Math.max(36, p[0][0] + 70), Math.max((130 - this.oy) / this.k, Math.min((this.D.V.h - 140 - this.oy) / this.k, p[0][1]))]; }
  dispose() { this.s3?.dispose(); this.s3 = null; }

  constructor(private D: DeepAPI, private s: GameState, map: number, mode: Mode) {
    this.morph = morphStage(s.sky);
    const towers = TOWER_ORDER.filter((id) => towerUnlocked(s.sky, id));
    this.opts = { morph: this.morph, towers, seed: s.portrait.seed + s.sky.defenses };
    this.g = new Defense(map, mode, this.opts);
    let seed = 7 + map * 101;
    const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 46; i++) this.decor.push({ x: R() * 1000, y: R() * 640, r: 4 + R() * 10, kind: Math.floor(R() * 4) });
    for (let i = 0; i < 7; i++) this.chicks.push({ x: this.g.map.nest[0] + (R() - 0.5) * 70, y: this.g.map.nest[1] + 30 + R() * 30, ph: R() * TAU });
  }

  // layout ↔ screen
  private L(x: number, y: number) { return { x: this.ox + x * this.k, y: this.oy + y * this.k }; }
  private fit() { const V = this.D.V; this.k = Math.min(V.w / 1000, (V.h - 20) / 640); this.ox = (V.w - 1000 * this.k) / 2; this.oy = (V.h - 640 * this.k) / 2 + 10; }

  update(dt: number) {
    this.t += dt;
    if (this.done) return;
    const g = this.g;
    if (this.paused && g.state === 'play') return;
    let left = dt * this.speed;
    while (left > 1e-6) { const h = Math.min(1 / 60, left); g.step(h); left -= h; }
    if ((g.state === 'won' || g.state === 'lost') && !this.resultT) { this.resultT = 0.001; this.D.audio.SFX[g.state === 'won' ? 'victory' : 'death']?.(); }
    if (this.resultT) this.resultT += dt;
  }
  private resultT = 0;

  render() {
    const D = this.D, ctx = D.ctx, V = D.V, g = this.g, t = this.t;
    this.fit();
    const k = this.k;
    // backdrop beyond the map
    const gl = this.use3d;
    if (gl) {
      this.s3 ??= new DefenseScene3D(g, this.morph);
      const free = (i: number) => !g.towerAt(i), hot = this.sel?.kind === 'spot' ? this.sel.i : g.map.spots.findIndex(([x, y], i) => free(i) && this.hoverL(x, y, 30));
      this.s3.render({ k, ox: this.ox, oy: this.oy, Vw: V.w, Vh: V.h, t, dt: this.paused ? 0 : Math.min(0.05, Math.max(0, t - this.lastT)) * this.speed, hot, quality: this.s.settings.quality, morph: this.morph, plane: (() => { const f = g.fx.find((q) => q.kind === 'plane' && q.t >= 0); if (!f) return null; const q = f.t / f.dur; return { x: -100 + q * 1200, y: f.y - 20 + q * 20 }; })() }); this.lastT = t;
      clear2D(ctx);
    } else { showGL(false); ctx.fillStyle = D.ui.grad(0, 0, 0, V.h, [[0, '#bfe6ff'], [1, '#fff2d8']]); ctx.fillRect(0, 0, V.w, V.h); }
    ctx.save(); ctx.translate(this.ox, this.oy); ctx.scale(k, k);
    // the map: sea on the left, sand, grass up by the nest
    const m = g.map;
    ctx.save();
    if (!gl) { // the painted board
    D.ui.rr(0, 0, 1000, 640, 26); ctx.clip();
    ctx.drawImage(this.paintGround(), 0, 0, 1000, 640);
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); for (let y = 0; y <= 640; y += 20) { const x = 90 + i * 14 + Math.sin(y * 0.03 + t * 1.5 + i) * 6; if (y) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.globalAlpha = 0.25; ctx.stroke(); }
    ctx.globalAlpha = 1;
    // foam rolling in along the shoreline
    for (let i = 0; i < 3; i++) { const ph = (t * 0.35 + i / 3) % 1; ctx.strokeStyle = `rgba(255,255,255,${0.55 * Math.sin(ph * Math.PI)})`; ctx.lineWidth = 3; ctx.beginPath(); for (let y = 0; y <= 640; y += 16) { const x = 150 + ph * 50 + Math.sin(y * 0.05 + i * 2) * 8; if (y) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); }
    // paths: a wide trampled band with stitched edges
    for (const p of m.paths) {
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(160,120,80,0.35)'; ctx.lineWidth = 58; this.poly(p); ctx.stroke();
      ctx.strokeStyle = '#e8cfa0'; ctx.lineWidth = 50; this.poly(p); ctx.stroke();
      ctx.setLineDash([6, 8]); ctx.strokeStyle = 'rgba(160,110,70,0.55)'; ctx.lineWidth = 2; this.poly(p); ctx.stroke(); ctx.setLineDash([]);
      // little footprints walking toward the nest
      for (let d = (t * 30) % 60; d < 1400; d += 60) { const q = pointAt(p, d); ctx.fillStyle = 'rgba(150,110,70,0.25)'; ctx.beginPath(); ctx.ellipse(q.x, q.y, 3, 2, q.ang, 0, TAU); ctx.fill(); }
    }
    // the nest and the eggs
    const [nx, ny] = m.nest;
    ctx.fillStyle = '#a07a40'; ctx.beginPath(); ctx.ellipse(nx, ny, 46, 22, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c89a58'; ctx.beginPath(); ctx.ellipse(nx, ny - 3, 38, 15, 0, 0, TAU); ctx.fill();
    const eggs = Math.ceil((g.eggs / g.eggsMax) * 10);
    for (let i = 0; i < eggs; i++) { const ex = nx - 26 + (i % 5) * 13, ey = ny - 6 + Math.floor(i / 5) * 9; ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.ellipse(ex, ey, 6, 8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(160,200,255,0.5)'; ctx.beginPath(); ctx.arc(ex + 1, ey - 1, 1.5, 0, TAU); ctx.fill(); }
    for (const c of this.chicks) drawPenguin(D, 'crowd', c.x, c.y, { t, scale: 0.42, face: c.x > nx ? -1 : 1, flap: Math.sin(t * 6 + c.ph) * 0.6 });
    } // (end of the painted board)
    // stones (build spots)
    m.spots.forEach(([x, y], i) => {
      if (g.towerAt(i)) return;
      const sel = this.sel?.kind === 'spot' && this.sel.i === i, hov = this.hoverL(x, y, 30);
      if (!gl) {
      ctx.fillStyle = 'rgba(80,60,40,0.25)'; ctx.beginPath(); ctx.ellipse(x, y + 6, 30, 13, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = sel ? '#fff1c8' : hov ? '#e8e0d0' : '#d8ccb8'; ctx.beginPath(); ctx.ellipse(x, y, 28, 14, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(120,100,80,0.6)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.ellipse(x, y, 22, 10, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      }
      if (g.state !== 'won' && g.state !== 'lost') D.ui.txt('+', x, y - 1, 18, 'rgba(120,100,80,0.8)', 'center', D.util.FONT_U, 800);
    });
    // towers
    const ts = g.towers.slice().sort((a, b) => g.map.spots[a.spot][1] - g.map.spots[b.spot][1]);
    if (!gl) for (const tw of ts) this.drawTower(tw);
    // kelp fields and the beams on the ground layer
    for (const tw of g.towers) {
      const L = g.level(tw), [x, y] = m.spots[tw.spot];
      if (tw.type === 'beam') {
        for (let b = 0; b < (L.beams ?? 1); b++) {
          const a = tw.ang + (b * TAU) / (L.beams ?? 1);
          ctx.save(); ctx.translate(x, y - 38); ctx.rotate(a);
          const bg = ctx.createLinearGradient(0, 0, L.range, 0); bg.addColorStop(0, 'rgba(255,246,190,0.75)'); bg.addColorStop(1, 'rgba(255,246,190,0)');
          ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(L.range, -20); ctx.lineTo(L.range, 20); ctx.lineTo(0, 4); ctx.fill(); ctx.restore();
        }
      }
    }
    // enemies
    for (const e of g.enemies.slice().sort((a, b) => a.y - b.y)) this.drawEnemy(e, gl);
    // the hero
    const h = g.hero;
    if (h.dead > 0) { ctx.globalAlpha = 0.35; if (!gl) drawPenguin(D, 'hero', m.nest[0] - 90, m.nest[1] - 30, { t, scale: 0.7, morph: this.morph }); ctx.globalAlpha = 1; D.ui.txt(`back in ${Math.ceil(h.dead)}`, m.nest[0] - 90, m.nest[1] - 90, 14, '#3a2a4a', 'center', D.util.FONT_U, 700); }
    else {
      if (!gl) {
      ctx.fillStyle = 'rgba(60,40,30,0.25)'; ctx.beginPath(); ctx.ellipse(h.x, h.y + 2, 18, 6, 0, 0, TAU); ctx.fill();
      if (this.morph < 3) { ctx.save(); ctx.translate(h.x, h.y - 18); ctx.scale(h.face, 1); D.ui.drawHero(13, { form: D.SAVE.form, phase: t * 8, speed01: 0.5, bite: 0, up: D.SAVE.up, ab: D.SAVE.ab, flash: h.hurt > 0 ? 0.6 : 0 }); ctx.restore(); }
      else drawPenguin(D, 'hero', h.x, h.y, { t, scale: 0.72, face: h.face, walk: Math.abs(h.tx - h.x) + Math.abs(h.ty - h.y) > 4 ? h.walk : 0, morph: this.morph, hurt: h.hurt * 3 });
      }
      const hk = h.hp / h.maxHp; ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(h.x - 18, h.y - 46, 36, 5); ctx.fillStyle = hk > 0.4 ? '#7ad08a' : '#ff6a6a'; ctx.fillRect(h.x - 18, h.y - 46, 36 * hk, 5);
      if (Math.hypot(h.tx - h.x, h.ty - h.y) > 6) { ctx.strokeStyle = 'rgba(58,42,74,0.4)'; ctx.setLineDash([4, 5]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.tx, h.ty); ctx.stroke(); ctx.setLineDash([]); }
    }
    // shots
    for (const sh of g.shots) {
      if (sh.kind === 'dart') { ctx.strokeStyle = '#ff6a8a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sh.x, sh.y); const a = Math.atan2(sh.ty - sh.sy, sh.tx - sh.sx); ctx.lineTo(sh.x - Math.cos(a) * 10, sh.y - Math.sin(a) * 10); ctx.stroke(); }
      else { const k2 = sh.t / sh.dur, arc = Math.sin(k2 * Math.PI) * 70; D.ui.drawPearl(sh.x, sh.y - arc, sh.splash > 60 ? 9 : 6, sh.splash > 60); }
    }
    // effects
    for (const f of g.fx) {
      const q = f.t / f.dur;
      if (f.t < 0) { if (f.kind === 'bomb') { ctx.strokeStyle = 'rgba(216,88,74,0.6)'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(f.x, f.y, f.r ?? 60, 0, TAU); ctx.stroke(); ctx.setLineDash([]); } continue; }
      switch (f.kind) {
        case 'zap': ctx.strokeStyle = `rgba(200,180,255,${1 - q})`; ctx.lineWidth = 3; ctx.beginPath(); f.pts!.forEach((p, i) => { const jx = i ? (Math.random() - 0.5) * 8 : 0; if (i) ctx.lineTo(p.x + jx, p.y + jx); else ctx.moveTo(p.x, p.y - 22); }); ctx.stroke(); break;
        case 'boom': case 'bomb': ctx.fillStyle = `rgba(255,255,255,${(gl ? 0.16 : 0.7) * (1 - q)})`; ctx.beginPath(); ctx.arc(f.x, f.y, (f.r ?? 40) * (0.4 + q * 0.6), 0, TAU); ctx.fill(); ctx.strokeStyle = `rgba(255,200,150,${1 - q})`; ctx.lineWidth = 3; ctx.stroke(); break;
        case 'flop': ctx.strokeStyle = `rgba(120,200,255,${1 - q})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(f.x, f.y, (f.r ?? 80) * q, (f.r ?? 80) * q * 0.5, 0, 0, TAU); ctx.stroke(); break;
        case 'root': ctx.strokeStyle = 'rgba(60,140,70,0.8)'; ctx.lineWidth = 3; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(f.x - 12 + i * 8, f.y + 8); ctx.quadraticCurveTo(f.x - 16 + i * 10, f.y - 10, f.x - 8 + i * 6, f.y - 16 * Math.min(1, q * 4)); ctx.stroke(); } break;
        case 'text': D.ui.txt(f.text!, f.x, f.y - q * 30, 15, f.col ?? '#3a2a4a', 'center', D.util.FONT_U, 800, 1 - q); break;
        case 'plane': { if (gl) break; const px = -100 + q * 1200, py = f.y - 140 + q * 60; ctx.save(); ctx.translate(px, py); ctx.scale(1.4, 1.4); drawCraft(D, 0, t, { morph: this.morph }); ctx.restore(); break; }
        case 'puff': break;
      }
    }
    // range ring for the selected tower
    if (this.sel?.kind === 'tower') { const tw = g.towers[this.sel.i]; if (tw) { const [x, y] = m.spots[tw.spot], L = g.level(tw); ctx.strokeStyle = 'rgba(58,42,74,0.5)'; ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(x, y, tw.type === 'kelp' ? (L.slowR ?? L.range) : L.range, 0, TAU); ctx.fill(); ctx.stroke(); ctx.setLineDash([]); } }
    if (this.targeting) { const mx = (D.Input.mx - this.ox) / k, my = (D.Input.my - this.oy) / k; ctx.strokeStyle = '#d8584a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(mx, my, 64, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(mx - 10, my); ctx.lineTo(mx + 10, my); ctx.moveTo(mx, my - 10); ctx.lineTo(mx, my + 10); ctx.stroke(); }
    // the wave flag at each path's start
    if ((g.state === 'ready' || (g.nextIn >= 0 && g.wave < g.waves.length))) {
      for (const p of m.paths) {
        const [x, y] = this.flagAt(p);
        const pulse = 1 + 0.08 * Math.sin(t * 6);
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 26 * pulse, 0, TAU); ctx.fill(); ctx.strokeStyle = '#d8584a'; ctx.lineWidth = 4; ctx.stroke();
        D.ui.txt(g.state === 'ready' ? 'GO' : '»', x, y, g.state === 'ready' ? 16 : 22, '#d8584a', 'center', D.util.FONT_U, 900);
        if (g.state !== 'ready') { ctx.strokeStyle = '#ff8a5a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 31, -Math.PI / 2, -Math.PI / 2 + TAU * (g.nextIn / Defense.NEXT_WINDOW)); ctx.stroke(); }
      }
    }
    ctx.restore(); // map clip
    ctx.restore(); // layout transform
    // menus over the map
    const over = g.state === 'won' || g.state === 'lost';
    this.menus();
    // once it's over, the HUD's buttons sit under the results card and must not take its clicks
    const held = over ? D.Input.clicks.splice(0) : null;
    this.hud();
    if (held) D.Input.clicks.push(...held);
    if (over) this.results();
    else this.input();
  }

  private poly(p: [number, number][]) { const ctx = this.D.ctx; ctx.beginPath(); p.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); }
  private hoverL(x: number, y: number, r: number) { const D = this.D; const mx = (D.Input.mx - this.ox) / this.k, my = (D.Input.my - this.oy) / this.k; return !D.Input.touch && Math.hypot(mx - x, (my - y) * 1.6) < r; }

  private drawTower(tw: Tower) {
    const D = this.D, ctx = D.ctx, g = this.g, [x, y] = g.map.spots[tw.spot], t = this.t, L = g.level(tw);
    const tier = tw.branch >= 0 ? 2 : tw.lvl;
    ctx.fillStyle = 'rgba(60,40,30,0.3)'; ctx.beginPath(); ctx.ellipse(x, y + 6, 30, 12, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c8b8a0'; ctx.beginPath(); ctx.ellipse(x, y, 27, 12, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(x, y);
    const sz = 1 + tier * 0.12;
    ctx.scale(sz, sz);
    switch (tw.type) {
      case 'coral': {
        const col = tw.branch === 0 ? '#ff6a4a' : tw.branch === 1 ? '#ffb0c8' : '#ff8aa8';
        ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineWidth = 7;
        const br = (x0: number, y0: number, a: number, len: number, d: number) => { if (d <= 0) return; const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len; ctx.lineWidth = 2 + d * 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); br(x1, y1, a - 0.5, len * 0.72, d - 1); br(x1, y1, a + 0.45, len * 0.7, d - 1); };
        br(0, -2, -Math.PI / 2, 18, 3 + (tier > 0 ? 1 : 0));
        if (tw.branch === 0) D.ui.glow(0, -30, 20, '#ff8a4a', 0.4 + 0.2 * Math.sin(t * 8));
        break;
      }
      case 'cannon': {
        ctx.fillStyle = '#f4ece4'; ctx.beginPath(); ctx.ellipse(0, -8, 22, 14, 0, Math.PI, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(160,140,130,0.6)'; ctx.lineWidth = 1.2; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(i * 9, -20); ctx.stroke(); }
        ctx.save(); ctx.translate(0, -12); ctx.rotate(Math.max(-Math.PI, Math.min(0, tw.aim)) * 0.4 - 0.5);
        ctx.fillStyle = tw.branch === 0 ? '#2a2a3a' : '#9a8aa8'; ctx.beginPath(); ctx.roundRect(-5, -6, tw.branch === 1 ? 30 : 24, 12, 5); ctx.fill(); ctx.restore();
        D.ui.drawPearl(0, -10, tw.branch === 0 ? 7 : 5, tw.branch === 0);
        break;
      }
      case 'jelly': {
        ctx.strokeStyle = '#8a7aa8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -30); ctx.stroke();
        const bob = Math.sin(t * 3 + x) * 3;
        ctx.fillStyle = tw.branch === 1 ? 'rgba(150,230,255,0.85)' : 'rgba(180,160,255,0.85)'; ctx.beginPath(); ctx.arc(0, -36 + bob, 15, Math.PI, TAU); ctx.quadraticCurveTo(0, -30 + bob, -15, -36 + bob); ctx.fill();
        ctx.strokeStyle = 'rgba(200,180,255,0.8)'; ctx.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 5, -33 + bob); ctx.quadraticCurveTo(i * 6 + Math.sin(t * 4 + i) * 4, -20, i * 5, -10); ctx.stroke(); }
        D.ui.glow(0, -38 + bob, 18, '#c8b8ff', 0.4);
        break;
      }
      case 'kelp': {
        const r = L.slowR ?? 85;
        ctx.restore(); ctx.save(); ctx.translate(x, y);
        ctx.fillStyle = 'rgba(80,160,90,0.12)'; ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.55, 0, 0, TAU); ctx.fill();
        ctx.scale(sz, sz);
        ctx.strokeStyle = tw.branch === 0 ? '#2f6e3a' : '#4f9a4a'; ctx.lineCap = 'round'; ctx.lineWidth = 4;
        for (let i = 0; i < 5 + tier; i++) { const bx = -14 + i * 7; ctx.beginPath(); ctx.moveTo(bx, 0); ctx.quadraticCurveTo(bx + Math.sin(t * 2 + i) * 8, -20, bx + Math.sin(t * 2.4 + i) * 5, -34 - (i % 2) * 8); ctx.stroke(); }
        break;
      }
      case 'beam': {
        ctx.fillStyle = '#f4ece4'; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-7, -34); ctx.lineTo(7, -34); ctx.lineTo(10, 0); ctx.fill();
        ctx.fillStyle = '#d8584a'; ctx.fillRect(-9, -12, 18, 5); ctx.fillRect(-8, -26, 16, 5);
        ctx.fillStyle = '#3a2a4a'; ctx.fillRect(-8, -42, 16, 8);
        D.ui.glow(0, -38, 22, '#fff1a8', 0.9);
        ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.arc(0, -38, 4, 0, TAU); ctx.fill();
        break;
      }
    }
    ctx.restore();
    if (tier > 0) for (let i = 0; i < tier; i++) { ctx.fillStyle = '#ffcf4a'; ctx.beginPath(); ctx.arc(x - 6 * (tier - 1) / 2 + i * 6, y + 10, 2.5, 0, TAU); ctx.fill(); }
  }

  /** The beach, painted once per map: dune shading, wind ripples, wet sand, shells, pebbles, driftwood, grass by the nest. */
  private paintGround(): HTMLCanvasElement {
    if (this.groundCv) return this.groundCv;
    const m = this.g.map, S = 2, cv = document.createElement('canvas'); cv.width = 1000 * S; cv.height = 640 * S;
    const x = cv.getContext('2d')!; x.scale(S, S);
    let seed = 1234 + m.i * 77; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    x.fillStyle = m.ground; x.fillRect(0, 0, 1000, 640);
    // big soft dunes: light on the sun side (top-right), shade on the other
    for (let i = 0; i < 14; i++) {
      const cx = 200 + R() * 820, cy = R() * 640, r = 90 + R() * 160, light = R() < 0.5;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, light ? 'rgba(255,250,235,0.35)' : 'rgba(170,130,80,0.14)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    // wind ripples
    x.lineWidth = 1.4;
    for (let i = 0; i < 70; i++) {
      const sx = 200 + R() * 800, sy = R() * 640, L = 30 + R() * 70;
      x.strokeStyle = `rgba(150,110,60,${0.08 + R() * 0.1})`; x.beginPath();
      for (let k = 0; k <= 10; k++) { const px = sx + (k / 10) * L, py = sy + Math.sin(k * 0.8 + i) * 3; if (k) x.lineTo(px, py); else x.moveTo(px, py); }
      x.stroke();
    }
    // grain
    for (let i = 0; i < 2600; i++) { x.fillStyle = R() < 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(120,90,50,0.12)'; x.fillRect(R() * 1000, R() * 640, 1.2, 1.2); }
    // the sea and the wet band of sand it leaves behind
    const sea = x.createLinearGradient(0, 0, 230, 0); sea.addColorStop(0, m.water); sea.addColorStop(0.55, m.water); sea.addColorStop(0.75, 'rgba(120,150,150,0.35)'); sea.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = sea; x.fillRect(0, 0, 240, 640);
    const deep = x.createLinearGradient(0, 0, 120, 0); deep.addColorStop(0, 'rgba(20,80,120,0.35)'); deep.addColorStop(1, 'rgba(20,80,120,0)'); x.fillStyle = deep; x.fillRect(0, 0, 120, 640);
    // grass by the nest, with tufts and flowers
    const [nx, ny] = m.nest;
    const gg = x.createRadialGradient(nx + 30, ny, 40, nx + 30, ny, 170); gg.addColorStop(0, '#a8d890'); gg.addColorStop(0.8, '#b8e0a0'); gg.addColorStop(1, 'rgba(184,224,160,0)');
    x.fillStyle = gg; x.beginPath(); x.arc(nx + 30, ny, 170, 0, TAU); x.fill();
    for (let i = 0; i < 120; i++) {
      const a = R() * TAU, d = 40 + R() * 150, tx = nx + 30 + Math.cos(a) * d, ty = ny + Math.sin(a) * d * 0.9;
      x.strokeStyle = `rgba(80,140,70,${0.35 + R() * 0.3})`; x.lineWidth = 1.5;
      for (let b = -1; b <= 1; b++) { x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(tx + b * 3, ty - 6, tx + b * 5, ty - 10 - R() * 4); x.stroke(); }
      if (R() < 0.2) { x.fillStyle = ['#ffb0c8', '#ffe27a', '#ffffff'][i % 3]; x.beginPath(); x.arc(tx, ty - 11, 2.2, 0, TAU); x.fill(); }
    }
    // shells, pebbles and driftwood
    for (let i = 0; i < 40; i++) {
      const px = 180 + R() * 780, py = R() * 640, kind = R();
      if (kind < 0.4) { x.fillStyle = 'rgba(90,70,60,0.18)'; x.beginPath(); x.ellipse(px + 1.5, py + 2, 5, 3, 0, 0, TAU); x.fill(); x.fillStyle = ['#c8c0b8', '#a8a0a8', '#d8d0c0'][i % 3]; x.beginPath(); x.ellipse(px, py, 5, 3.5, R(), 0, TAU); x.fill(); }
      else if (kind < 0.8) { x.save(); x.translate(px, py); x.rotate(R() * TAU); x.fillStyle = ['#ffd0c0', '#fff0e0', '#ffc0d0'][i % 3]; x.beginPath(); x.moveTo(0, 0); for (let k = 0; k <= 6; k++) { const aa = -0.9 + k * 0.3; x.lineTo(Math.cos(aa) * 7, Math.sin(aa) * 7); } x.fill(); x.strokeStyle = 'rgba(180,120,110,0.5)'; x.lineWidth = 0.8; for (let k = 0; k <= 6; k++) { const aa = -0.9 + k * 0.3; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(aa) * 6.5, Math.sin(aa) * 6.5); x.stroke(); } x.restore(); }
      else { x.save(); x.translate(px, py); x.rotate(R() * TAU); x.fillStyle = 'rgba(80,60,40,0.18)'; x.fillRect(-18, 3, 38, 5); x.fillStyle = '#b89a78'; x.fillRect(-20, -2, 40, 6); x.fillStyle = '#9a7a58'; x.fillRect(-20, 2, 40, 2); x.restore(); }
    }
    // a warm light from the top right, a cool edge bottom left
    const sun = x.createLinearGradient(1000, 0, 300, 640); sun.addColorStop(0, 'rgba(255,240,200,0.22)'); sun.addColorStop(1, 'rgba(120,140,200,0.12)');
    x.fillStyle = sun; x.fillRect(0, 0, 1000, 640);
    this.groundCv = cv; return cv;
  }

  private drawEnemy(e: import('./defenseSim').Enemy, gl: boolean) {
    const D = this.D, ctx = D.ctx, t = this.t, r = e.def.r;
    if (!gl) {
    ctx.fillStyle = 'rgba(60,40,30,0.25)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + r * 0.6, r * 1.1, r * 0.4, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(e.x, e.y - (e.def.float ? 12 + Math.sin(t * 3 + e.id) * 3 : 0));
    const face = Math.cos(e.ang) < 0 ? -1 : 1;
    const flash = e.hitT > 0 ? 0.7 : 0;
    const A = { r, t: t + e.id, flash, tele: 0, state: 'walk', vx: 1, inflate: e.puff > 0 ? 1 : 0, seed: e.id, variant: 0, jet: 0 };
    switch (e.def.id) {
      case 'crab': ctx.scale(face, 1); D.ui.ART.crab(A); break;
      case 'urchin': D.ui.ART.urchin(A); break;
      case 'jelly': D.ui.ART.jelly(A); break;
      case 'puffer': ctx.scale(face, 1); D.ui.ART.puffer(A); break;
      case 'gulper': ctx.scale(face, 1); D.ui.ART.gulper({ ...A, r: r * 0.9 }); break;
      case 'eel': {
        ctx.rotate(e.ang); ctx.strokeStyle = '#5a7a3a'; ctx.lineWidth = r * 0.9; ctx.lineCap = 'round'; ctx.beginPath();
        for (let i = 0; i <= 8; i++) { const px = -i * r * 0.55, py = Math.sin(t * 12 - i * 0.8) * r * 0.35; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke();
        ctx.fillStyle = '#e8f0a0'; ctx.beginPath(); ctx.arc(r * 0.15, -r * 0.15, 2, 0, TAU); ctx.fill();
        if (flash) { ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.stroke(); }
        break;
      }
      case 'grey': ctx.translate(0, r); drawPenguin(D, 'grey', 0, 0, { t: t + e.id, scale: 0.45, face, walk: t * 10 + e.id, hurt: flash }); break;
    }
    ctx.restore();
    }
    if (e.root > 0) { ctx.strokeStyle = '#3f8a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.x, e.y + 2, r, r * 0.4, 0, 0, TAU); ctx.stroke(); }
    if (e.stun > 0) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * r, e.y - r * 1.6 + Math.sin(a) * 4, 2.5, 0, TAU); ctx.fill(); }
    if (e.burnT > 0) D.ui.glow(e.x, e.y - r * 0.5, r * 1.3, '#ff8a4a', 0.5);
    if (e.hp < e.maxHp) { const w = Math.max(24, r * 2.2), k = Math.max(0, e.hp / e.maxHp); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(e.x - w / 2, e.y - r * 2 - 14, w, 4); ctx.fillStyle = e.def.boss ? '#d8584a' : '#ff8a5a'; ctx.fillRect(e.x - w / 2, e.y - r * 2 - 14, w * k, 4); }
  }

  // ---------------------------------------------------------------- menus (drawn in screen space)
  private menuButtons: { x: number; y: number; r: number; act: () => void; disabled: boolean }[] = [];
  private menus() {
    const D = this.D, ctx = D.ctx, g = this.g;
    this.menuButtons = [];
    if (!this.sel) return;
    const spot = this.sel.kind === 'spot' ? this.sel.i : g.towers[this.sel.i]?.spot;
    if (spot === undefined) { this.sel = null; return; }
    const c = this.L(g.map.spots[spot][0], g.map.spots[spot][1]);
    const R = 72;
    const opts: { label: string; sub: string; col: string; disabled: boolean; act: () => void; icon: TowerId | 'sell' | 'up' | 'prio' }[] = [];
    if (this.sel.kind === 'spot') {
      for (const id of TOWER_ORDER) {
        const def = TOWERS[id], unlocked = g.allowed.includes(id), cost = def.levels[0].cost;
        opts.push({ label: unlocked ? def.name : '???', sub: unlocked ? `${cost}` : 'locked', col: def.col, disabled: !unlocked || !g.canBuild(id), icon: id, act: () => { if (g.build(spot, id)) { D.audio.SFX.buy(); this.sel = null; } } });
      }
    } else {
      const tw = g.towers[this.sel.i], def = TOWERS[tw.type];
      if (tw.branch < 0 && tw.lvl === 0) { const c2 = def.levels[1].cost; opts.push({ label: def.levels[1].name, sub: `${c2}`, col: def.col, disabled: g.shells < c2, icon: 'up', act: () => { if (g.upgrade(tw)) D.audio.SFX.buy(); } }); }
      else if (tw.branch < 0) for (const b of [0, 1] as const) { const L = def.branches[b]; opts.push({ label: L.name, sub: `${L.cost}`, col: def.col, disabled: g.shells < L.cost, icon: 'up', act: () => { if (g.upgrade(tw, b)) D.audio.SFX.buy(); } }); }
      opts.push({ label: 'Sell', sub: `+${Math.floor(tw.spent * 0.6)}`, col: '#d8d0c8', disabled: false, icon: 'sell', act: () => { g.sell(tw); this.sel = null; D.audio.SFX.clank?.(); } });
      // description card
      const L = g.level(tw);
      const cw = 300, cx = D.util.clamp(c.x - cw / 2, 10, D.V.w - cw - 10), cy = c.y + R + 40 > D.V.h - 130 ? c.y - R - 150 : c.y + R + 34;
      feltPanel(D, cx, cy, cw, 96);
      D.ui.txt(L.name, cx + 20, cy + 26, 16, '#3a2a4a', 'left', D.util.FONT_U, 800);
      D.ui.wrap(L.desc, cx + 20, cy + 50, cw - 40, 12.5, '#5a4a6a', 1.35);
    }
    if (this.sel.kind === 'tower') { // the target-priority toggle
      const tw = g.towers[this.sel.i], P: Prio[] = ['first', 'strong', 'close'], cur = tw.prio ?? 'first', label = { first: 'Target: first', strong: 'Target: strongest', close: 'Target: closest' }[cur];
      if (tw.type !== 'beam' && tw.type !== 'kelp') opts.push({ label, sub: cur, col: '#8ab0e8', disabled: false, icon: 'prio', act: () => { tw.prio = P[(P.indexOf(cur) + 1) % 3]; D.audio.SFX.click(); } });
      const L = g.level(tw); ctx.strokeStyle = 'rgba(58,42,74,0.55)'; ctx.setLineDash([8, 6]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(c.x, c.y, L.range * this.k, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    }
    let hovered = -1;
    const n = opts.length, a0 = n === 1 ? -Math.PI / 2 : -Math.PI / 2 - (n - 1) * 0.38;
    opts.forEach((o, i) => {
      const a = n <= 2 ? -Math.PI / 2 + (i - (n - 1) / 2) * 1.1 : a0 + i * 0.76;
      const bx = c.x + Math.cos(a) * R, by = c.y + Math.sin(a) * R, hov = Math.hypot(D.Input.mx - bx, D.Input.my - by) < 30;
      ctx.fillStyle = 'rgba(60,40,80,0.25)'; ctx.beginPath(); ctx.arc(bx, by + 3, 29, 0, TAU); ctx.fill();
      ctx.fillStyle = o.disabled ? '#e8e0e4' : hov ? '#fffaf0' : '#fff4e0'; ctx.beginPath(); ctx.arc(bx, by, 29, 0, TAU); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = o.disabled ? '#c8c0c4' : o.col; ctx.stroke();
      this.icon(o.icon, bx, by - 5, o.disabled);
      D.ui.txt(o.sub, bx, by + 16, 12, o.disabled ? '#a098a0' : '#3a2a4a', 'center', D.util.FONT_U, 800);
      if (hov) { D.ui.txt(o.label, bx, by - 42, 14, '#3a2a4a', 'center', D.util.FONT_U, 800); hovered = i; }
      this.menuButtons.push({ x: bx, y: by, r: 30, act: o.act, disabled: o.disabled });
    });
    // before you buy: the range on the map, damage per second against what's coming, and what it can hit (rule 1)
    if (this.sel.kind === 'spot' && hovered >= 0 && opts[hovered].icon !== 'sell') {
      const id = opts[hovered].icon as TowerId; if (!g.allowed.includes(id)) return;
      const L = TOWERS[id].levels[0];
      ctx.fillStyle = 'rgba(255,240,200,0.18)'; ctx.strokeStyle = TOWERS[id].col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(c.x, c.y, (id === 'kelp' ? (L.slowR ?? L.range) : L.range) * this.k, 0, TAU); ctx.fill(); ctx.stroke();
      const next = g.waves[Math.min(g.wave, g.waves.length - 1)] ?? [], kinds = [...new Set(next.map((q) => q.type))];
      const cw = 320, chh = 104 + kinds.length * 18, cx = D.util.clamp(c.x - cw / 2, 10, D.V.w - cw - 10), cy = c.y + R + 40 + chh > D.V.h - 100 ? c.y - R - 60 - chh : c.y + R + 40;
      feltPanel(D, cx, cy, cw, chh);
      D.ui.txt(`${TOWERS[id].name}  ·  ${L.cost} shells`, cx + 18, cy + 24, 15, '#3a2a4a', 'left', D.util.FONT_U, 800);
      D.ui.wrap(L.desc, cx + 18, cy + 46, cw - 36, 12, '#5a4a6a', 1.3);
      D.ui.txt(`hits: ${hitsWhat(id)}`, cx + 18, cy + 76, 11.5, '#5a6a8a', 'left', D.util.FONT_U, 700);
      D.ui.txt(g.wave < g.waves.length ? 'against the next wave:' : 'against this wave:', cx + 18, cy + 94, 11.5, '#8a7a8a', 'left', D.util.FONT_U, 700);
      kinds.forEach((k2, j) => { const v = dpsAgainst(id, L, ENEMIES[k2]); D.ui.txt(`${ENEMIES[k2].name}`, cx + 28, cy + 112 + j * 18, 12.5, '#3a2a4a', 'left', D.util.FONT_U, 700); D.ui.txt(v > 0 ? `${v.toFixed(0)} damage/s` : id === 'kelp' && !ENEMIES[k2].float ? 'slows it' : 'can\'t hurt it', cx + cw - 20, cy + 112 + j * 18, 12.5, v > 0 ? '#3a6a4a' : '#b05a4a', 'right', D.util.FONT_U, 800); });
    }
  }
  private icon(id: TowerId | 'sell' | 'up' | 'prio', x: number, y: number, dim: boolean) {
    const ctx = this.D.ctx;
    ctx.save(); ctx.translate(x, y); ctx.globalAlpha = dim ? 0.4 : 1;
    const col = id === 'sell' ? '#a08060' : id === 'up' ? '#ff8a5a' : id === 'prio' ? '#5a7ab0' : TOWERS[id].col;
    ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineCap = 'round';
    switch (id) {
      case 'coral': ctx.beginPath(); ctx.moveTo(0, 8); ctx.lineTo(0, -8); ctx.moveTo(0, -2); ctx.lineTo(-6, -9); ctx.moveTo(0, 0); ctx.lineTo(6, -7); ctx.stroke(); break;
      case 'cannon': this.D.ui.drawPearl(0, 0, 7, false); break;
      case 'jelly': ctx.beginPath(); ctx.arc(0, -1, 8, Math.PI, TAU); ctx.fill(); ctx.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 4, 0); ctx.lineTo(i * 4, 8); ctx.stroke(); } break;
      case 'kelp': for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 5, 8); ctx.quadraticCurveTo(i * 5 + 4, 0, i * 5, -9); ctx.stroke(); } break;
      case 'beam': ctx.fillStyle = '#e8c84a'; ctx.beginPath(); ctx.moveTo(-5, 8); ctx.lineTo(-3, -8); ctx.lineTo(3, -8); ctx.lineTo(5, 8); ctx.fill(); break;
      case 'up': ctx.beginPath(); ctx.moveTo(-7, 3); ctx.lineTo(0, -7); ctx.lineTo(7, 3); ctx.stroke(); break;
      case 'sell': this.D.ui.txt('↺', 0, 0, 18, col, 'center', this.D.util.FONT_U, 800); break;
      case 'prio': ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.fill(); break;
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- HUD and input
  private hud() {
    const D = this.D, ctx = D.ctx, V = D.V, g = this.g;
    feltPanel(D, 12, 12, 330, 70);
    // eggs
    ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.ellipse(40, 47, 10, 13, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#c8a888'; ctx.lineWidth = 1.5; ctx.stroke();
    D.ui.txt(`${g.eggs}`, 58, 47, 22, '#3a2a4a', 'left', D.util.FONT_U, 800);
    // shells
    ctx.fillStyle = '#ffb36a'; ctx.beginPath(); ctx.arc(128, 47, 11, Math.PI, TAU); ctx.lineTo(128, 52); ctx.fill();
    D.ui.txt(`${g.shells}`, 146, 47, 22, '#3a2a4a', 'left', D.util.FONT_U, 800);
    D.ui.txt(`wave ${Math.min(g.wave, g.waves.length)}/${g.waves.length}`, 228, 40, 15, '#3a2a4a', 'left', D.util.FONT_U, 800);
    D.ui.txt(g.mode === 'normal' ? g.map.name : `${g.mode === 'heroic' ? 'HEROIC' : 'IRON'} · ${g.map.name}`, 228, 60, 10.5, '#5a4a6a', 'left', D.util.FONT_U, 600);
    if (g.mode === 'iron') D.ui.txt(`towers ${g.towers.length}/${g.maxTowers}`, 24, 98, 13, '#3a2a4a', 'left', D.util.FONT_U, 700);
    // right: speed, quit
    const sp = [0.5, 1, 2], spLabel = this.speed === 0.5 ? '½×' : this.speed === 1 ? '1×' : '2×';
    if (puffButton(D, V.w - 236, 18, 104, 50, `▶ ${spLabel}`, { size: 16, col: '#bfe6ff', sub: 'F' }) || D.Input.pressed['KeyF']) this.speed = sp[(sp.indexOf(this.speed) + 1) % 3];
    if (puffButton(D, V.w - 350, 18, 104, 50, this.paused ? 'Resume' : 'Pause', { size: 15, col: this.paused ? '#ffcf8a' : '#e8f0ff', sub: 'P' }) || D.Input.pressed['KeyP']) this.paused = !this.paused;
    if (this.paused && g.state === 'play') { D.ui.txt('PAUSED: you can still build, upgrade and sell', V.w / 2, 104, 16, '#3a2a4a', 'center', D.util.FONT_U, 800); }
    // the next wave, before you send it: who, how many, and what they shrug off (rule 3)
    if (g.wave < g.waves.length && (g.state === 'ready' || g.canCallNext)) {
      const groups = new Map<string, number>(); for (const q of g.waves[g.wave]) groups.set(q.type, (groups.get(q.type) ?? 0) + q.n);
      const rows = [...groups.entries()], pw = 250, ph = 34 + rows.length * 22, px = V.w - 196 - pw - 14, py = V.h - 20 - ph; // beside the button, clear of the nest
      feltPanel(D, px, py, pw, ph);
      D.ui.txt(`wave ${g.wave + 1}: coming next`, px + 16, py + 20, 13, '#3a2a4a', 'left', D.util.FONT_U, 800);
      rows.forEach(([id, n], j) => { const e = ENEMIES[id as keyof typeof ENEMIES], tr = [e.armor >= 0.5 ? 'armoured' : '', e.mr >= 0.5 ? 'resists stings' : '', e.float ? 'floats' : '', e.spd > 60 ? 'fast' : '', e.boss ? 'BOSS' : ''].filter(Boolean).join(', ');
        D.ui.txt(`${e.name} ×${n}`, px + 16, py + 42 + j * 22, 12.5, '#3a2a4a', 'left', D.util.FONT_U, 700); D.ui.txt(tr, px + pw - 14, py + 42 + j * 22, 11, '#b05a4a', 'right', D.util.FONT_U, 700); });
    }
    // the enemy you clicked (rule 2)
    const se = this.selEnemy !== null ? g.enemies.find((e) => e.id === this.selEnemy && !e.dead) : undefined;
    if (this.selEnemy !== null && !se) this.selEnemy = null;
    if (se) {
      const e = se.def, px = V.w - 290, py = 82; feltPanel(D, px, py, 274, 120);
      D.ui.txt(`${e.name}${e.boss ? '  (boss)' : ''}`, px + 16, py + 22, 15, '#3a2a4a', 'left', D.util.FONT_U, 800);
      D.ui.txt(`health ${Math.ceil(se.hp)} / ${se.maxHp}   ·   speed ${e.spd}`, px + 16, py + 44, 12, '#3a2a4a', 'left', D.util.FONT_U, 700);
      D.ui.txt(`armour ${Math.round(e.armor * 100)}%   ·   resists stings ${Math.round(e.mr * 100)}%${e.float ? '   ·   floats' : ''}`, px + 16, py + 62, 12, '#5a4a6a', 'left', D.util.FONT_U, 700);
      D.ui.wrap(e.desc, px + 16, py + 84, 244, 11.5, '#5a4a6a', 1.3);
      const sc = this.L(se.x, se.y); ctx.strokeStyle = '#d8584a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(sc.x, sc.y - 6, (e.r + 10) * this.k, 0, TAU); ctx.stroke();
    }
    if (puffButton(D, V.w - 122, 18, 104, 50, 'Give up', { size: 15, col: '#e8d8e0' })) { this.done = { stars: 0, quit: true }; }
    // hero abilities
    const h = g.hero;
    const ab = (x: number, label: string, key: string, cd: number, max: number, act: () => void) => {
      const y = V.h - 88, w = 150, ready = cd <= 0 && h.dead <= 0;
      if (puffButton(D, x, y, w, 64, label, { size: 15, col: ready ? '#ffcf8a' : '#e8e0e4', sub: ready ? `key ${key}` : `${Math.ceil(cd)} s`, disabled: !ready && cd > 0 }) || (D.Input.pressed['Digit' + key] && ready)) act();
      if (cd > 0) { ctx.fillStyle = 'rgba(58,42,74,0.15)'; D.ui.rr(x, y, w * (cd / max), 64, 32); ctx.fill(); }
    };
    ab(16, 'Belly Flop', '1', h.flopCd, FLOP_CD, () => { if (g.flop()) D.audio.SFX.chomp(); });
    ab(178, 'Paper Strike', '2', h.strikeCd, STRIKE_CD, () => { this.targeting = !this.targeting; this.sel = null; });
    if (this.targeting) D.ui.txt('click where the plane should bomb  ·  Esc to cancel', V.w / 2, V.h - 30, 15, '#d8584a', 'center', D.util.FONT_U, 800);
    else if (g.state === 'ready') D.ui.txt('Build on the stones, then press GO', V.w * 0.45, V.h - 34, 15, '#3a2a4a', 'center', D.util.FONT_U, 700);
    // call the next wave
    if (g.state === 'ready' || (g.nextIn >= 0 && g.wave < g.waves.length)) {
      const bonus = Math.round(g.nextIn * 2), pulse = g.state === 'play' && g.canCallNext && bonus === 0 ? 0.5 + 0.5 * Math.sin(this.t * 5) : 0;
      if (pulse) { D.ui.glow(V.w - 106, V.h - 56, 110, '#ff9a7a', 0.25 + 0.25 * pulse); }
      if (g.state === 'play' && !g.canCallNext) { /* the wave is still coming in */ }
      else if (puffButton(D, V.w - 196, V.h - 88, 180, 64, g.state === 'ready' ? 'GO!' : 'Next wave', { size: 18, col: '#ff9a7a', sub: g.state === 'ready' ? 'Space' : bonus > 0 ? `early: +${bonus} shells · Space` : 'when you\'re ready · Space' }) || D.Input.pressed['Space']) {
        if (g.state === 'ready') g.startWaves(); else { const b = g.callEarly(); if (b) D.ui.showToast(`Called early: +${b} shells`, '#ffcf8a'); }
        D.audio.SFX.warn?.();
      }
    }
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
      // the wave flags
      if (g.state === 'ready' || g.nextIn >= 0) { const hitFlag = g.map.paths.some((p) => { const [fx, fy] = this.flagAt(p); return Math.hypot(lx - fx, ly - fy) < 30; }); if (hitFlag) { if (g.state === 'ready') g.startWaves(); else g.callEarly(); continue; } }
      const hitE = g.enemies.filter((e) => !e.dead && Math.hypot(lx - e.x, ly - (e.y - (e.def.float ? 12 : 0))) < e.def.r + 10).sort((a, b) => Math.hypot(lx - a.x, ly - a.y) - Math.hypot(lx - b.x, ly - b.y))[0];
      if (hitE) { this.selEnemy = this.selEnemy === hitE.id ? null : hitE.id; this.sel = null; D.audio.SFX.click(); continue; }
      const spot = g.map.spots.findIndex(([x, y]) => Math.hypot(lx - x, (ly - y) * 1.4) < 32);
      if (spot >= 0) {
        const ti = g.towers.findIndex((t) => t.spot === spot);
        this.sel = ti >= 0 ? { kind: 'tower', i: ti } : { kind: 'spot', i: spot };
        D.audio.SFX.click();
        continue;
      }
      if (this.sel) { this.sel = null; continue; }
      if (lx >= 0 && lx <= 1000 && ly >= 0 && ly <= 640) g.moveHero(lx, ly);
    }
  }

  private results() {
    const D = this.D, V = D.V, g = this.g, won = g.state === 'won';
    if (this.resultT < 0.8) return;
    D.ctx.fillStyle = 'rgba(60,40,80,0.35)'; D.ctx.fillRect(0, 0, V.w, V.h);
    const w = 520, h = 300, x = V.w / 2 - w / 2, y = V.h / 2 - h / 2;
    feltPanel(D, x, y, w, h);
    D.ui.txt(won ? 'The nests are safe!' : 'The eggs are taken…', V.w / 2, y + 50, 30, '#3a2a4a', 'center', D.util.FONT_U, 800);
    const st = g.stars;
    for (let i = 0; i < 3; i++) { const sx = V.w / 2 - 70 + i * 70, on = i < st; this.star(sx, y + 120, on ? 26 : 22, on); }
    D.ui.txt(won ? `${g.eggs} of ${g.eggsMax} eggs saved · ${g.kills} driven off` : 'They will come again tomorrow night. So will you.', V.w / 2, y + 170, 15, '#5a4a6a', 'center', D.util.FONT_U, 600);
    if (!won) { // what got through, and one thing that would stop it (rule 11)
      const worst = (Object.entries(g.leaksBy) as [keyof typeof ENEMIES, number][]).sort((a, b) => b[1] - a[1])[0];
      if (worst) { const e = ENEMIES[worst[0]], tip = e.armor >= 0.5 ? 'stings or the beam go through armour' : e.mr >= 0.5 ? 'coral darts work where stings don\'t' : e.float ? 'pearls can\'t reach floaters: try darts or stings' : e.spd > 60 ? 'kelp slows the fast ones' : e.boss ? 'save the Paper Strike for it' : 'more towers near the end of the path';
        D.ui.txt(`Most got through: ${e.name} (${worst[1]}). Tip: ${tip}.`, V.w / 2, y + 196, 13, '#b05a4a', 'center', D.util.FONT_U, 700); }
    }
    const back = Math.max(0, g.wave - 3);
    if (!won && g.snaps.length > 1 && puffButton(D, V.w / 2 - 260, y + h - 80, 170, 56, `From wave ${back + 1}`, { col: '#bfe6ff', size: 15, sub: 'your towers as they were' })) {
      this.g = Defense.retryFrom(g, back, this.opts); this.s3?.setGame(this.g); this.resultT = 0; this.sel = null; this.selEnemy = null; D.Input.clicks.length = 0; return;
    }
    if (puffButton(D, won ? V.w / 2 - 170 : V.w / 2 - 80, y + h - 80, 160, 56, 'Retry', { col: '#bfe6ff', sub: won ? undefined : 'from the start' })) this.done = { stars: st, quit: false, retry: true };
    if (puffButton(D, won ? V.w / 2 + 10 : V.w / 2 + 90, y + h - 80, 160, 56, 'Continue', { col: '#ffcf8a' }) || D.hit('confirm')) this.done = { stars: st, quit: false };
    D.Input.clicks.length = 0;
  }
  private star(x: number, y: number, r: number, on: boolean) {
    const ctx = this.D.ctx;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    ctx.closePath(); ctx.fillStyle = on ? '#ffcf4a' : '#e8e0e4'; ctx.fill(); ctx.strokeStyle = on ? '#c9a24a' : '#c8c0c4'; ctx.lineWidth = 3; ctx.stroke();
  }
}

export { ENEMIES };
