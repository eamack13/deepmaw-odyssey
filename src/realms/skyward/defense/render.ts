// Skyward tower defense: Canvas 2D drawing of the simulation. Smooth vector art, cheap paths only.
import type { DeepAPI } from '../../deep/types';
import { drawPilot } from '../flyer';
import { mulberry32 } from '../../../engine/rng';
import { TOWERS, type MapDef, type TowerId, type EnemyId } from './data';
import { DefenseSim, distToPath, HERO, type Enemy, type Tower } from './sim';

const TAU = Math.PI * 2;
export const SKY = '#bfe6ff', BUTTER = '#ffe27a', CREAM = '#fff6e4', SLATE = '#34475c', CORAL = '#ff8a5c', SEA = '#7ccdee', WRONG = '#9a9aa3';
export const MAP_W = 1000, MAP_H = 620, HUD_H = 90;

export interface View { ox: number; oy: number; sc: number }
export function computeView(V: { w: number; h: number }): View {
  const aw = V.w - 16, ah = V.h - HUD_H - 10, sc = Math.min(aw / MAP_W, ah / MAP_H);
  return { sc, ox: (V.w - MAP_W * sc) / 2, oy: HUD_H + (ah - MAP_H * sc) / 2 };
}

interface Floater { x: number; y: number; s: string; col: string; t: number; life: number; size: number }
interface Decor { x: number; y: number; k: 'rock' | 'tuft' | 'flower' | 'shell'; s: number; c: number }

export class DefenseRenderer {
  floaters: Floater[] = [];
  wobble = 0;
  private bg: HTMLCanvasElement | null = null;
  private bgKey = '';
  private decor: Decor[] = [];
  private decorMap = '';

  constructor(private D: DeepAPI) {}

  float(x: number, y: number, s: string, col: string, size = 13, life = 0.8): void {
    if (this.floaters.length > 90) this.floaters.shift();
    this.floaters.push({ x, y, s, col, t: 0, life, size });
  }
  update(dt: number): void {
    for (const f of this.floaters) { f.t += dt; f.y -= dt * 34; }
    this.floaters = this.floaters.filter((f) => f.t < f.life);
    this.wobble = Math.max(0, this.wobble - dt);
  }

  // ------------------------------------------------------------ backdrop
  drawSky(t: number): void {
    const { ctx, V } = this.D;
    ctx.fillStyle = this.D.ui.grad(0, 0, 0, V.h, [[0, '#a9dcff'], [0.5, SKY], [1, '#e4f5ff']]);
    ctx.fillRect(0, 0, V.w, V.h);
    // cream clouds, one of them the wrong grey
    for (let i = 0; i < 7; i++) {
      const w = 120 + (i * 53) % 90, x = ((i * 211 + t * (6 + i)) % (V.w + 300)) - 150, y = 40 + (i * 97) % Math.max(100, V.h - 80);
      this.cloud(x, y, w, i === 5 ? 'rgba(160,160,170,0.55)' : 'rgba(255,250,236,0.85)');
    }
  }
  private cloud(x: number, y: number, w: number, col: string): void {
    const ctx = this.D.ctx;
    ctx.fillStyle = col; ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, w * 0.16, 0, 0, TAU); ctx.ellipse(x - w * 0.18, y - w * 0.1, w * 0.2, w * 0.16, 0, 0, TAU); ctx.ellipse(x + w * 0.12, y - w * 0.13, w * 0.24, w * 0.2, 0, 0, TAU);
    ctx.fill();
  }

  private makeDecor(m: MapDef): void {
    if (this.decorMap === m.id) return;
    this.decorMap = m.id; this.decor = [];
    const R = mulberry32(m.id.length * 9173 + m.id.charCodeAt(m.id.length - 1));
    let tries = 0;
    while (this.decor.length < 70 && tries++ < 2000) {
      const x = 20 + R() * (MAP_W - 40), y = 20 + R() * (MAP_H - 40);
      if (this.inSea(m, x, y, 30)) continue;
      if (m.paths.some((p) => distToPath(x, y, p) < 34)) continue;
      if (m.spots.some((s) => Math.hypot(s.x - x, s.y - y) < 40)) continue;
      if (Math.hypot(m.nest.x - x, m.nest.y - y) < 60) continue;
      const r = R();
      this.decor.push({ x, y, k: r < 0.22 ? 'rock' : r < 0.7 ? 'tuft' : r < 0.9 ? 'flower' : 'shell', s: 0.6 + R() * 0.8, c: R() });
    }
  }
  private coast(m: MapDef, side: string, u: number): number { return 62 + Math.sin(u * 0.021 + side.length) * 12 + Math.sin(u * 0.057) * 6; }
  private inSea(m: MapDef, x: number, y: number, pad = 0): boolean {
    return (m.sea.includes('left') && x < this.coast(m, 'left', y) + pad) || (m.sea.includes('top') && y < this.coast(m, 'top', x) + pad)
      || (m.sea.includes('right') && x > MAP_W - this.coast(m, 'right', y) - pad) || (m.sea.includes('bottom') && y > MAP_H - this.coast(m, 'bottom', x) - pad);
  }

  /** Static ground, coast, trail, decor and empty spot plinths, cached at the current pixel scale. */
  private ensureBg(m: MapDef, view: View): HTMLCanvasElement {
    const px = view.sc * this.D.V.sc, key = m.id + ':' + px.toFixed(3);
    if (this.bg && this.bgKey === key) return this.bg;
    this.makeDecor(m);
    const cv = this.bg ?? document.createElement('canvas');
    cv.width = Math.ceil(MAP_W * px); cv.height = Math.ceil(MAP_H * px);
    const c = cv.getContext('2d')!;
    c.setTransform(px, 0, 0, px, 0, 0);
    // ground, meadow patches, a sand band along each coast, the trail, then the sea over the trail's start
    c.fillStyle = '#c3e59b'; c.fillRect(0, 0, MAP_W, MAP_H);
    c.fillStyle = 'rgba(230,248,190,0.55)';
    for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(150 + (i * 337) % 760, 80 + (i * 211) % 480, 90, 40, i, 0, TAU); c.fill(); }
    const seaPoly = (side: string, inset: number) => {
      c.beginPath();
      if (side === 'left') { c.moveTo(-10, -10); for (let y = -10; y <= MAP_H + 10; y += 20) c.lineTo(this.coast(m, side, y) + inset, y); c.lineTo(-10, MAP_H + 10); }
      else if (side === 'top') { c.moveTo(-10, -10); for (let x = -10; x <= MAP_W + 10; x += 20) c.lineTo(x, this.coast(m, side, x) + inset); c.lineTo(MAP_W + 10, -10); }
      else if (side === 'right') { c.moveTo(MAP_W + 10, -10); for (let y = -10; y <= MAP_H + 10; y += 20) c.lineTo(MAP_W - this.coast(m, side, y) - inset, y); c.lineTo(MAP_W + 10, MAP_H + 10); }
      else { c.moveTo(-10, MAP_H + 10); for (let x = -10; x <= MAP_W + 10; x += 20) c.lineTo(x, MAP_H - this.coast(m, side, x) - inset); c.lineTo(MAP_W + 10, MAP_H + 10); }
      c.closePath();
    };
    c.fillStyle = '#f6dfa4'; for (const sd of m.sea) { seaPoly(sd, 28); c.fill(); }
    c.lineJoin = 'round'; c.lineCap = 'round';
    for (const [w, col] of [[50, 'rgba(160,130,80,0.25)'], [44, '#e9cf96'], [32, '#f6e3b6']] as [number, string][]) {
      c.lineWidth = w; c.strokeStyle = col;
      for (const p of m.paths) { c.beginPath(); c.moveTo(p[0].x, p[0].y); for (const q of p) c.lineTo(q.x, q.y); c.stroke(); }
    }
    c.setLineDash([3, 14]); c.lineWidth = 3; c.strokeStyle = 'rgba(190,160,110,0.45)';
    for (const p of m.paths) { c.beginPath(); c.moveTo(p[0].x, p[0].y); for (const q of p) c.lineTo(q.x, q.y); c.stroke(); }
    c.setLineDash([]);
    const sg = c.createLinearGradient(0, 0, 120, 120); sg.addColorStop(0, '#4fb6e6'); sg.addColorStop(1, SEA);
    c.fillStyle = 'rgba(255,255,255,0.85)'; for (const sd of m.sea) { seaPoly(sd, 4); c.fill(); }
    c.fillStyle = sg; for (const sd of m.sea) { seaPoly(sd, 0); c.fill(); }
    // decor
    for (const d of this.decor) {
      if (d.k === 'rock') {
        c.fillStyle = d.c < 0.15 ? WRONG : '#c9c3d6'; c.beginPath(); c.ellipse(d.x, d.y, 14 * d.s, 9 * d.s, 0, 0, TAU); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.ellipse(d.x - 4 * d.s, d.y - 3 * d.s, 6 * d.s, 3 * d.s, 0, 0, TAU); c.fill();
      } else if (d.k === 'tuft') {
        c.strokeStyle = d.c < 0.5 ? '#8fcf72' : '#a6da7e'; c.lineWidth = 2.2;
        for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(d.x + i * 3, d.y); c.quadraticCurveTo(d.x + i * 5, d.y - 8 * d.s, d.x + i * 8, d.y - 12 * d.s); c.stroke(); }
      } else if (d.k === 'flower') {
        c.fillStyle = d.c < 0.5 ? '#ffd1e0' : BUTTER; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(d.x + Math.cos(i * 1.26) * 3.5, d.y + Math.sin(i * 1.26) * 3.5, 2.6, 0, TAU); c.fill(); }
        c.fillStyle = '#fff'; c.beginPath(); c.arc(d.x, d.y, 2, 0, TAU); c.fill();
      } else {
        c.fillStyle = '#ffd9c4'; c.beginPath(); c.moveTo(d.x - 6, d.y + 3); c.quadraticCurveTo(d.x, d.y - 9, d.x + 6, d.y + 3); c.closePath(); c.fill();
      }
    }
    // spot plinths
    for (const s of m.spots) {
      c.fillStyle = 'rgba(90,80,60,0.18)'; c.beginPath(); c.ellipse(s.x, s.y + 6, 30, 13, 0, 0, TAU); c.fill();
      c.fillStyle = '#e8dcc4'; c.beginPath(); c.ellipse(s.x, s.y, 28, 13, 0, 0, TAU); c.fill();
      c.strokeStyle = '#cbb894'; c.lineWidth = 2; c.stroke();
    }
    // the faint wrong grey at the very edges
    const vg = c.createRadialGradient(MAP_W / 2, MAP_H / 2, MAP_H * 0.45, MAP_W / 2, MAP_H / 2, MAP_W * 0.62);
    vg.addColorStop(0, 'rgba(130,130,140,0)'); vg.addColorStop(1, 'rgba(130,130,140,0.22)');
    c.fillStyle = vg; c.fillRect(0, 0, MAP_W, MAP_H);
    this.bg = cv; this.bgKey = key;
    return cv;
  }

  // ------------------------------------------------------------ world
  /** Draws the map and everything on it. The caller has set ctx to the virtual view (D.setView). */
  drawWorld(sim: DefenseSim, view: View, t: number, sel: { spot: number; preview: TowerId | null; hoverSpot: number; aiming: boolean; mx: number; my: number }): void {
    const D = this.D, ctx = D.ctx, m = sim.map;
    const bg = this.ensureBg(m, view);
    ctx.save();
    ctx.translate(view.ox, view.oy); ctx.scale(view.sc, view.sc);
    ctx.save(); D.ui.rr(0, 0, MAP_W, MAP_H, 18); ctx.clip();
    ctx.drawImage(bg, 0, 0, MAP_W, MAP_H);
    this.foam(m, t);
    // empty spots
    m.spots.forEach((s, i) => {
      if (sim.towers[i]) return;
      const hot = i === sel.hoverSpot || i === sel.spot;
      ctx.strokeStyle = hot ? '#fff' : 'rgba(255,255,255,0.6)'; ctx.lineWidth = hot ? 3 : 2; ctx.setLineDash([6, 6]); ctx.lineDashOffset = -t * 12;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 22, 9, 0, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      // little flag
      ctx.strokeStyle = '#8a7a60'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(s.x + 14, s.y); ctx.lineTo(s.x + 14, s.y - 22); ctx.stroke();
      ctx.fillStyle = hot ? BUTTER : '#ffd3a8'; ctx.beginPath(); ctx.moveTo(s.x + 14, s.y - 22); ctx.lineTo(s.x + 26 + Math.sin(t * 4 + i) * 2, s.y - 18); ctx.lineTo(s.x + 14, s.y - 14); ctx.fill();
    });
    // fx under creatures
    for (const f of sim.fx) {
      if (f.kind === 'kelp') {
        const a = 1 - f.t / f.life; ctx.strokeStyle = `rgba(70,160,70,${0.6 * a})`; ctx.lineWidth = 3;
        for (let i = 0; i < 7; i++) { const an = i / 7 * TAU, r = f.r * (0.4 + 0.6 * Math.min(1, f.t * 5)); ctx.beginPath(); ctx.moveTo(f.x + Math.cos(an) * r, f.y + Math.sin(an) * r * 0.5); ctx.quadraticCurveTo(f.x + Math.cos(an + 0.5) * r * 0.5, f.y - 6, f.x + Math.cos(an) * r * 0.2, f.y - 14 * a); ctx.stroke(); }
      } else if (f.kind === 'slide') {
        const a = 1 - f.t / f.life; ctx.fillStyle = `rgba(255,255,255,${0.7 * a})`; ctx.beginPath(); ctx.ellipse(f.x, f.y + 8, 16 * (1 + f.t), 5, 0, 0, TAU); ctx.fill();
      }
    }
    this.drawNests(m, t, sim.lives / sim.maxLives);
    // range circle
    const rangeAt = (x: number, y: number, r: number, col: string) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([8, 6]); ctx.stroke(); ctx.setLineDash([]); };
    if (sel.spot >= 0) {
      const tw = sim.towers[sel.spot], s = m.spots[sel.spot];
      if (tw) rangeAt(tw.x, tw.y, tw.st.range, 'rgba(255,240,180,0.16)');
      else if (sel.preview) rangeAt(s.x, s.y, TOWERS[sel.preview].range, 'rgba(255,240,180,0.16)');
    }
    // depth-sorted towers, creatures, hero
    const items: { y: number; f: () => void }[] = [];
    for (const tw of sim.towers) if (tw) items.push({ y: tw.y, f: () => this.drawTower(tw, t) });
    for (const e of sim.enemies) items.push({ y: e.y, f: () => this.drawEnemy(e) });
    const h = sim.hero;
    if (h.alive) items.push({ y: h.y, f: () => this.drawHero(sim, t) });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.f();
    if (!h.alive) { // a ghost marker where it will come back
      const hx = m.hero.x, hy = m.hero.y; ctx.globalAlpha = 0.5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy, 14, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - h.respawnT / HERO.respawn)); ctx.stroke(); ctx.globalAlpha = 1;
      D.ui.txt(Math.ceil(h.respawnT) + '', hx, hy, 12, '#fff', 'center', D.util.FONT_U, 700);
    }
    // projectiles
    for (const p of sim.projectiles) {
      if (p.kind === 'spike') {
        const a = Math.atan2(p.vy, p.vx); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(a);
        ctx.fillStyle = p.pierce > 1 ? '#ffb0d0' : '#ff7a6a'; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -2.6); ctx.lineTo(-6, 2.6); ctx.fill(); ctx.restore();
      } else {
        const r = p.kind === 'pearl' ? 6 + Math.min(4, p.splash / 20) : 4;
        ctx.fillStyle = 'rgba(60,50,40,0.18)'; ctx.beginPath(); ctx.ellipse(p.sx + (p.tx - p.sx) * Math.min(1, p.t / p.dur), p.sy + 16 + (p.ty - p.sy) * Math.min(1, p.t / p.dur), r, r * 0.4, 0, 0, TAU); ctx.fill();
        D.ui.drawPearl(p.x, p.y, r, p.kind === 'pearl');
      }
    }
    // fx over creatures
    for (const f of sim.fx) {
      const a = 1 - f.t / f.life;
      if (f.kind === 'zap') {
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const [w, col] of [[6, `rgba(200,160,255,${0.5 * a})`], [2, `rgba(255,255,255,${a})`]] as [number, string][]) {
          ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(f.pts[0], f.pts[1]);
          for (let i = 2; i < f.pts.length; i += 2) { const mx = (f.pts[i - 2] + f.pts[i]) / 2, my = (f.pts[i - 1] + f.pts[i + 1]) / 2, j = Math.sin(t * 90 + i) * 8; ctx.lineTo(mx + j, my - j); ctx.lineTo(f.pts[i], f.pts[i + 1]); }
          ctx.stroke();
        }
      } else if (f.kind === 'beam') {
        ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(255,226,122,${0.45 * a})`; ctx.lineWidth = f.w * 1.6; ctx.beginPath(); ctx.moveTo(f.x1, f.y1); ctx.lineTo(f.x2, f.y2); ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,240,${a})`; ctx.lineWidth = f.w * 0.45 * a + 1; ctx.stroke();
      } else if (f.kind === 'boom') {
        const k = f.t / f.life; ctx.strokeStyle = `rgba(255,255,255,${1 - k})`; ctx.lineWidth = 4 * (1 - k) + 1;
        ctx.beginPath(); ctx.ellipse(f.x, f.y, f.r * (0.3 + 0.7 * k), f.r * (0.3 + 0.7 * k) * 0.6, 0, 0, TAU); ctx.stroke();
        ctx.fillStyle = `rgba(255,240,210,${0.35 * (1 - k)})`; ctx.fill();
      } else if (f.kind === 'ink') {
        const k = f.t / f.life;
        if (f.lamp) { D.ui.glow(f.x, f.y, f.r * (0.5 + k), '#f4ffd0', 0.9 * (1 - k)); }
        else { ctx.fillStyle = `rgba(40,30,60,${0.45 * (1 - k)})`; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(f.x + Math.cos(i * 1.05) * f.r * 0.5 * k, f.y + Math.sin(i * 1.05) * f.r * 0.35 * k, 14 + f.r * 0.25 * k, 0, TAU); ctx.fill(); } }
      }
    }
    // aiming the slide
    if (sel.aiming && h.alive) {
      const dx = sel.mx - h.x, dy = sel.my - h.y, L = Math.hypot(dx, dy) || 1, len = Math.min(HERO.slideMax, Math.max(90, L));
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -t * 30;
      ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(h.x + dx / L * len, h.y + dy / L * len); ctx.stroke(); ctx.setLineDash([]);
    }
    // floaters
    for (const f of this.floaters) D.ui.txt(f.s, f.x, f.y, f.size, f.col, 'center', D.util.FONT_U, 800, Math.min(1, (1 - f.t / f.life) * 2));
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3; D.ui.rr(0, 0, MAP_W, MAP_H, 18); ctx.stroke();
    ctx.restore();
  }

  private foam(m: MapDef, t: number): void {
    const ctx = this.D.ctx;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    for (let k = 0; k < 2; k++) {
      const o = 10 + k * 14 + Math.sin(t * 1.3 + k * 2) * 4;
      if (m.sea.includes('left')) { ctx.beginPath(); for (let y = 0; y <= MAP_H; y += 24) { const x = this.coast(m, 'left', y) - o - 8; if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x + Math.sin(y * 0.1 + t * 2) * 3, y); } ctx.stroke(); }
      if (m.sea.includes('top')) { ctx.beginPath(); for (let x = 0; x <= MAP_W; x += 24) { const y = this.coast(m, 'top', x) - o - 8; if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y + Math.sin(x * 0.1 + t * 2) * 3); } ctx.stroke(); }
    }
    // a few sparkles on the water
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 10; i++) {
      const s = (Math.sin(t * 2 + i * 3.1) + 1) / 2; if (s < 0.6) continue;
      const x = m.sea.includes('left') ? 10 + (i * 13) % 35 : 40 + i * 90, y = m.sea.includes('left') ? 30 + i * 58 : 12 + (i * 7) % 30;
      ctx.beginPath(); ctx.arc(x, y, 1.8 * s, 0, TAU); ctx.fill();
    }
  }

  private drawNests(m: MapDef, t: number, lifeFrac: number): void {
    const ctx = this.D.ctx, w = this.wobble;
    const eggs = Math.max(0, Math.round(lifeFrac * 9));
    const nests = [[-26, -18], [24, -10], [-4, 20]];
    nests.forEach(([dx, dy], ni) => {
      const x = m.nest.x + dx, y = m.nest.y + dy;
      ctx.fillStyle = 'rgba(80,60,30,0.2)'; ctx.beginPath(); ctx.ellipse(x, y + 8, 26, 9, 0, 0, TAU); ctx.fill();
      for (let e = 0; e < 3; e++) {
        const idx = ni * 3 + e; if (idx >= eggs) continue;
        const ex = x - 10 + e * 10, wob = Math.sin(t * 30 + idx) * 0.35 * Math.min(1, w * 2);
        ctx.save(); ctx.translate(ex, y - 2); ctx.rotate(wob);
        ctx.fillStyle = idx === 4 ? '#e6e6ea' : CREAM; ctx.beginPath(); ctx.ellipse(0, -6, 6, 8, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(120,170,200,0.4)'; ctx.beginPath(); ctx.arc(-2, -8, 1.4, 0, TAU); ctx.arc(2, -4, 1, 0, TAU); ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = '#b48a52'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, y + 1, 21, 8, 0, 0, Math.PI); ctx.stroke();
      ctx.strokeStyle = '#d3a96a'; ctx.lineWidth = 2; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x - 20 + i * 8, y - 1); ctx.lineTo(x - 14 + i * 8, y + 7); ctx.stroke(); }
    });
  }

  // ------------------------------------------------------------ creatures
  drawEnemyArt(id: EnemyId, x: number, y: number, r: number, t: number, ang = 0, o: Partial<{ flash: number; inflate: number; moving: boolean; roll: number; dash: boolean }> = {}): void {
    const D = this.D, ctx = D.ctx;
    const art: Record<EnemyId, string> = { sprat: 'minnow', piranha: 'piranha', crab: 'crab', puffer: 'puffer', jelly: 'jelly', urchin: 'urchin', urchinlet: 'urchin', eel: 'barracuda', squid: 'squidling', isopod: 'isopod', gulleater: 'angler' };
    const fn = D.ui.ART[art[id]]; if (!fn) return;
    ctx.save(); ctx.translate(x, y);
    if (id === 'urchin' || id === 'urchinlet') ctx.rotate(o.roll ?? 0);
    else if (id !== 'crab' && id !== 'jelly') { ctx.rotate(ang); if (Math.cos(ang) < 0) ctx.scale(1, -1); }
    const sc = id === 'eel' ? 0.85 : 1;
    if (sc !== 1) ctx.scale(sc, sc);
    fn({ r, t, flash: o.flash ?? 0, vx: o.moving === false ? 0 : 10, inflate: o.inflate ?? 0, ext: 1, vis: 1, tele: 0, state: o.dash ? 'dash' : 'idle', seed: 1, variant: id === 'eel' ? 'pike' : '', jet: 0 });
    ctx.restore();
  }

  private drawEnemy(e: Enemy): void {
    const D = this.D, ctx = D.ctx, def = e.def, r = def.r;
    const bob = def.id === 'jelly' ? Math.sin(e.t * 3) * 4 + 8 : 0;
    ctx.fillStyle = 'rgba(40,60,70,0.18)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + r * 0.7, r * 1.1, r * 0.4, 0, 0, TAU); ctx.fill();
    const inflate = e.inflateT > 0 ? Math.min(1, e.inflateT * 4, (def.inflate!.dur - e.inflateT) * 6 + 0.3) : 0;
    if (def.boss) D.ui.glow(e.x + Math.cos(e.ang) * r * 1.6, e.y - r * 0.9, 60, '#e8ffb0', 0.5 + 0.2 * Math.sin(e.t * 5));
    this.drawEnemyArt(def.id, e.x, e.y - bob, r, e.t, e.ang, { flash: e.flash, inflate, moving: !e.blocked && e.stunT <= 0 && e.rootT <= 0, roll: e.d / r, dash: e.burstT > 0 });
    const top = e.y - bob - r * (1.4 + inflate);
    if (e.stunT > 0) { ctx.fillStyle = BUTTER; for (let i = 0; i < 3; i++) { const a = e.t * 8 + i * 2.1; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * r, top - 4 + Math.sin(a) * 3, 2.5, 0, TAU); ctx.fill(); } }
    if (e.rootT > 0) { ctx.strokeStyle = '#4fae52'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(e.x, e.y + r * 0.3, r * 1.1, r * 0.45, 0, 0, TAU); ctx.stroke(); }
    else if (e.slowT > 0) { ctx.strokeStyle = 'rgba(120,200,255,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(e.x, e.y + r * 0.5, r, r * 0.35, 0, 0, TAU); ctx.stroke(); }
    if (e.inflateT > 0) D.ui.txt('puffed!', e.x, top - 8, 10, '#fff', 'center', D.util.FONT_U, 800);
    if (e.hp < e.maxHp && !def.boss) {
      const w = Math.max(18, r * 2); ctx.fillStyle = 'rgba(30,40,50,0.55)'; ctx.fillRect(e.x - w / 2, top, w, 4);
      ctx.fillStyle = e.armor < def.armor ? '#ffb070' : '#7ee07a'; ctx.fillRect(e.x - w / 2, top, w * Math.max(0, e.hp / e.maxHp), 4);
    }
  }

  private drawHero(sim: DefenseSim, t: number): void {
    const D = this.D, ctx = D.ctx, h = sim.hero;
    ctx.fillStyle = 'rgba(40,60,70,0.22)'; ctx.beginPath(); ctx.ellipse(h.x, h.y + 12, 16, 5, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,122,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(h.x, h.y + 12, 19, 7, 0, 0, TAU); ctx.stroke();
    const bob = h.moving ? Math.abs(Math.sin(t * 12)) * 3 : 0, peck = h.peckT > 0 ? Math.sin((h.peckT / 0.18) * Math.PI) * 6 : 0;
    ctx.save(); ctx.translate(h.x + peck * h.face, h.y - 4 - bob); ctx.scale(h.face, 1);
    if (h.slide) ctx.rotate(0.15); else ctx.rotate(-0.5); // upright-ish when standing, flat on the belly when sliding
    drawPilot(D, 0, 0, { stage: 5, s: 26, t, flap: h.slide ? -0.8 : h.moving ? Math.sin(t * 14) : Math.sin(t * 3) * 0.3 });
    ctx.restore();
    if (h.hp < h.maxHp) { ctx.fillStyle = 'rgba(30,40,50,0.55)'; ctx.fillRect(h.x - 15, h.y - 32, 30, 4); ctx.fillStyle = '#ffd34d'; ctx.fillRect(h.x - 15, h.y - 32, 30 * h.hp / h.maxHp, 4); }
  }

  // ------------------------------------------------------------ towers
  drawTowerIcon(id: TowerId, x: number, y: number, s: number, t: number): void {
    const ctx = this.D.ctx; ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    this.towerBody({ id, tier: 1, branch: '', aim: -0.6, fireT: 0, blindT: 0 }, t);
    ctx.restore();
  }
  private drawTower(tw: Tower, t: number): void {
    const ctx = this.D.ctx; ctx.save(); ctx.translate(tw.x, tw.y);
    this.towerBody(tw, t);
    // tier pips
    for (let i = 0; i < tw.tier; i++) { ctx.fillStyle = i === 2 ? (tw.branch === 'a' ? '#ff9ec7' : '#8fe3ff') : BUTTER; ctx.beginPath(); ctx.arc(-12 + i * 12, 14, 3.2, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(80,60,40,0.5)'; ctx.lineWidth = 1; ctx.stroke(); }
    if (tw.blindT > 0) { ctx.fillStyle = 'rgba(40,30,60,0.75)'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-10 + i * 7, -24 + Math.sin(i * 2) * 6, 7 - i % 2 * 2, 0, TAU); ctx.fill(); } this.D.ui.txt('?', 0, -44, 14, '#fff', 'center', this.D.util.FONT_U, 800); }
    ctx.restore();
  }

  private towerBody(tw: { id: TowerId; tier: number; branch: '' | 'a' | 'b'; aim: number; fireT: number; blindT: number }, t: number): void {
    const D = this.D, ctx = D.ctx, k = tw.tier, f = tw.fireT / 0.2;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(60,50,40,0.2)'; ctx.beginPath(); ctx.ellipse(0, 4, 24, 9, 0, 0, TAU); ctx.fill();
    if (tw.id === 'coral') {
      if (k === 3 && tw.branch === 'a') {
        ctx.fillStyle = '#e8607a'; ctx.beginPath(); ctx.ellipse(0, -6, 16, 10, 0, 0, TAU); ctx.fill();
        ctx.save(); ctx.translate(0, -20); ctx.rotate(t * (f > 0 ? 14 : 3));
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; ctx.fillStyle = i % 2 ? '#ff9a8a' : '#ffb7a6'; ctx.beginPath(); ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, 5, 0, TAU); ctx.fill(); }
        ctx.restore(); ctx.fillStyle = '#ffd6c8'; ctx.beginPath(); ctx.arc(0, -20, 5, 0, TAU); ctx.fill();
      } else if (k === 3) {
        ctx.fillStyle = '#f39ab8'; ctx.beginPath(); ctx.ellipse(0, -14, 20, 17, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#d06a90'; ctx.lineWidth = 2;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-15, -22 + i * 6); for (let x = -15; x <= 15; x += 5) ctx.lineTo(x, -22 + i * 6 + ((x / 5) % 2 ? 3 : -3)); ctx.stroke(); }
        ctx.save(); ctx.translate(0, -30); ctx.rotate(tw.aim); ctx.fillStyle = '#fff0f4'; ctx.beginPath(); ctx.moveTo(18 + f * 4, 0); ctx.lineTo(0, -4); ctx.lineTo(0, 4); ctx.fill(); ctx.restore();
      } else {
        const n = 3 + k, H = 26 + k * 7;
        ctx.strokeStyle = '#ff7a6a'; ctx.lineWidth = 6 + k;
        for (let i = 0; i < n; i++) {
          const a = -Math.PI / 2 + (i / (n - 1) - 0.5) * 1.4, sw = Math.sin(t * 2 + i) * 0.04;
          const ex = Math.cos(a + sw) * H * (i % 2 ? 0.75 : 1), ey = Math.sin(a + sw) * H * (i % 2 ? 0.75 : 1);
          ctx.beginPath(); ctx.moveTo(0, -2); ctx.quadraticCurveTo(ex * 0.2, ey * 0.6, ex, ey); ctx.stroke();
          ctx.fillStyle = '#ffb3a6'; ctx.beginPath(); ctx.arc(ex, ey, 3.5 + k * 0.5, 0, TAU); ctx.fill();
        }
      }
    } else if (tw.id === 'pearl') {
      const s = 1 + k * 0.12 + (k === 3 && tw.branch === 'a' ? 0.25 : 0), open = 0.35 + f * 0.5;
      ctx.save(); ctx.scale(s, s);
      ctx.fillStyle = '#f1d9c6'; ctx.beginPath(); ctx.moveTo(-20, -4); ctx.quadraticCurveTo(0, 12, 20, -4); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#d6b8a0'; ctx.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 3, 4); ctx.lineTo(i * 8, -3); ctx.stroke(); }
      const pearls = k === 3 && tw.branch === 'b' ? 5 : 1;
      for (let i = 0; i < pearls; i++) D.ui.drawPearl(pearls > 1 ? -10 + i * 5 : 0, pearls > 1 ? -8 - (i % 2) * 3 : -9, pearls > 1 ? 3.5 : 6 + k, k >= 2);
      ctx.save(); ctx.translate(-20, -4); ctx.rotate(-open);
      ctx.fillStyle = '#ffe9d8'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(20, -22, 40, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e2c4ad'; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(20, -2); ctx.lineTo(i * 8, -12 + Math.abs(i - 2.5) * 3); ctx.stroke(); }
      ctx.restore();
      if (k === 3 && tw.branch === 'a') { ctx.fillStyle = '#c9b6e8'; ctx.fillRect(-5, -34, 10, 16); ctx.fillStyle = '#e6dcf6'; ctx.beginPath(); ctx.ellipse(0, -34, 7, 3, 0, 0, TAU); ctx.fill(); }
      ctx.restore();
    } else if (tw.id === 'jelly') {
      const big = k === 3 && tw.branch === 'a' ? 1.2 : 1, H = (30 + k * 4) * big;
      ctx.fillStyle = '#b07a4a'; ctx.fillRect(-13, -6, 26, 8);
      ctx.fillStyle = 'rgba(220,240,255,0.45)'; D.ui.rr(-12 * big, -H, 24 * big, H - 4, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5; ctx.stroke();
      const pulse = 1 + Math.sin(t * 4) * 0.08 + f * 0.25;
      D.ui.glow(0, -H * 0.55, 26 * big, '#d6b8ff', 0.4 + f * 0.5);
      ctx.fillStyle = tw.branch === 'b' && k === 3 ? '#9a6bff' : '#e1b5ff'; ctx.beginPath(); ctx.ellipse(0, -H * 0.6, 8 * pulse * big, 6 * pulse * big, 0, Math.PI, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(225,180,255,0.9)'; ctx.lineWidth = 1.5; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 4, -H * 0.6); ctx.quadraticCurveTo(i * 5 + Math.sin(t * 5 + i) * 3, -H * 0.4, i * 4, -H * 0.22); ctx.stroke(); }
      if (k >= 2) { ctx.strokeStyle = '#d8894a'; ctx.lineWidth = 2; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(0, -8 - i * 6, 13 * big, 3, 0, 0, Math.PI); ctx.stroke(); } }
      if (k === 3 && tw.branch === 'b') { ctx.fillStyle = '#c58cff'; ctx.beginPath(); ctx.moveTo(-6, -H); ctx.quadraticCurveTo(0, -H - 16, 8, -H); ctx.closePath(); ctx.fill(); }
      if (k === 3 && tw.branch === 'a') { ctx.strokeStyle = BUTTER; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, -H - 2); ctx.lineTo(2, -H - 10); ctx.lineTo(-1, -H - 10); ctx.lineTo(4, -H - 18); ctx.stroke(); }
    } else if (tw.id === 'kelp') {
      ctx.fillStyle = '#b8b0c8'; ctx.beginPath(); ctx.ellipse(0, -2, 17, 9, 0, 0, TAU); ctx.fill();
      const forest = k === 3 && tw.branch === 'a', strang = k === 3 && tw.branch === 'b';
      const n = forest ? 8 : 3 + Math.min(2, k), H = (forest ? 44 : 28 + k * 5);
      ctx.lineWidth = strang ? 6 : 4;
      for (let i = 0; i < n; i++) {
        const x0 = (i / (n - 1) - 0.5) * 22, sw = Math.sin(t * 1.8 + i * 0.9) * 6 + f * 6;
        ctx.strokeStyle = strang ? (i % 2 ? '#5a8a3a' : '#7a5a3a') : i % 2 ? '#6cc464' : '#8fd67a';
        ctx.beginPath(); ctx.moveTo(x0, -4); ctx.bezierCurveTo(x0 + sw, -H * 0.4, x0 - sw, -H * 0.7, x0 + sw * 0.6, -H * (i % 2 ? 0.85 : 1)); ctx.stroke();
        if (strang) { ctx.fillStyle = '#4a6a2a'; ctx.beginPath(); ctx.arc(x0 + sw * 0.2, -H * 0.5, 3, 0, TAU); ctx.fill(); }
      }
    } else {
      const fres = k === 3 && tw.branch === 'a', rev = k === 3 && tw.branch === 'b';
      const H = 34 + k * 6;
      ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(-7, -H); ctx.lineTo(7, -H); ctx.lineTo(11, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff7a6a';
      for (let i = 0; i < 3; i++) { const y0 = -6 - i * H / 3.2, y1 = y0 - H / 7, w0 = 11 - (4 * -y0) / H, w1 = 11 - (4 * -y1) / H; ctx.beginPath(); ctx.moveTo(-w0, y0); ctx.lineTo(-w1, y1); ctx.lineTo(w1, y1); ctx.lineTo(w0, y0); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = SLATE; ctx.fillRect(-9, -H - 3, 18, 3);
      const lampY = -H - 10;
      D.ui.glow(0, lampY, 22 + f * 30, BUTTER, 0.5 + f * 0.5);
      ctx.fillStyle = fres ? '#e8fbff' : BUTTER; ctx.beginPath(); if (fres) { ctx.moveTo(0, lampY - 9); ctx.lineTo(7, lampY); ctx.lineTo(0, lampY + 7); ctx.lineTo(-7, lampY); } else ctx.arc(0, lampY, 6, 0, TAU); ctx.fill();
      ctx.fillStyle = rev ? '#ff7a6a' : SLATE; ctx.beginPath(); ctx.moveTo(-9, lampY - 6); ctx.lineTo(0, lampY - 15); ctx.lineTo(9, lampY - 6); ctx.closePath(); ctx.fill();
      const a = rev ? t * 3 : tw.aim; ctx.strokeStyle = `rgba(255,240,170,${0.5 + f * 0.5})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, lampY); ctx.lineTo(Math.cos(a) * 14, lampY + Math.sin(a) * 14); ctx.stroke();
      if (rev) { ctx.beginPath(); ctx.moveTo(0, lampY); ctx.lineTo(-Math.cos(a) * 14, lampY - Math.sin(a) * 14); ctx.stroke(); }
    }
  }

  /** The Gull-Eater's health bar along the top of the map. */
  drawBossBar(sim: DefenseSim, view: View): void {
    const boss = sim.enemies.find((e) => e.def.boss); if (!boss) return;
    const D = this.D, ctx = D.ctx, w = Math.min(520, MAP_W * view.sc * 0.6), x = view.ox + (MAP_W * view.sc - w) / 2, y = view.oy + MAP_H * view.sc - 42;
    D.ui.panel(x - 10, y - 6, w + 20, 34, 'rgba(30,26,46,0.78)', 'rgba(232,255,176,0.6)', 12);
    ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(x, y + 16, w, 7);
    ctx.fillStyle = '#e8ffb0'; ctx.fillRect(x, y + 16, w * Math.max(0, boss.hp / boss.maxHp), 7);
    D.ui.txt(boss.def.name.toUpperCase(), x + w / 2, y + 6, 12, '#f4ffd8', 'center', D.util.FONT_U, 800);
  }
}
