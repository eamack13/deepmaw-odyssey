// The Seams (spec 2.3): every crossing between realms is a crafted moment.
// The outgoing frame is captured, then dissolved away over the incoming realm while the
// palette bleeds from one world's colour into the next, the leitmotif plays in the new
// world's arrangement, and the Portrait flickers once on screen.
import type { Game } from './game';
import type { Realm } from './realm';
import { playLeitmotif } from './music';
import { drawPortrait } from '../portrait/portrait';

export interface SeamStyle {
  kind: 'ink' | 'crack' | 'rise' | 'fold';
  dur?: number;
  fromCol: string;
  toCol: string;
  world: string; // arrangement for the leitmotif
  portrait?: boolean;
  label?: string;
  /** fold only: what the folding page shows. 'ocean' paints the 2D Deep, so the sea itself folds into the 3D city. */
  page?: 'snapshot' | 'ocean';
}

export class Seam {
  readonly game: Game;
  readonly style: SeamStyle;
  readonly snap: HTMLCanvasElement;
  private mask: HTMLCanvasElement;
  private t = 0;
  readonly dur: number;
  private blots: { x: number; y: number; r: number; d: number }[] = [];
  private portraitCv: HTMLCanvasElement | null = null;
  private motes: { u: number; v: number; s: number; d: number }[] = [];

  constructor(game: Game, _from: Realm, _to: Realm, style: SeamStyle) {
    this.game = game;
    this.style = style;
    this.dur = style.dur ?? 2.2;
    const cv = game.canvas;
    this.snap = document.createElement('canvas');
    this.snap.width = cv.width; this.snap.height = cv.height;
    const sx = this.snap.getContext('2d')!;
    // a 3D realm draws on its own WebGL canvas underneath the 2D one: capture both, in order
    const gl = document.getElementById('gl') as HTMLCanvasElement | null;
    if (gl && gl.style.display !== 'none') { sx.fillStyle = '#000'; sx.fillRect(0, 0, cv.width, cv.height); sx.drawImage(gl, 0, 0, cv.width, cv.height); }
    sx.drawImage(cv, 0, 0);
    if (style.kind === 'fold' && style.page === 'ocean') paintOcean(this.snap, game.deep.util.mulberry(7));
    this.mask = document.createElement('canvas');
    this.mask.width = cv.width; this.mask.height = cv.height;
    // ink blots that grow and eat the old world
    const rng = game.deep.util.mulberry((game.t * 1000) | 0);
    for (let i = 0; i < 26; i++) this.blots.push({ x: rng(), y: rng(), r: 0.08 + rng() * 0.22, d: rng() * 0.45 });
    for (let i = 0; i < 140; i++) this.motes.push({ u: rng(), v: rng() * 0.25, s: 0.6 + rng() * 1.6, d: rng() });
    if (style.portrait !== false) {
      this.portraitCv = document.createElement('canvas');
      this.portraitCv.width = 220; this.portraitCv.height = 280;
      try { drawPortrait(this.portraitCv.getContext('2d')!, 220, 280, game.state, game.t); } catch { this.portraitCv = null; }
    }
    playLeitmotif(game.deep, style.world, 1.4, 0.1);
  }

  /** Returns true when finished. Drawn on top of the incoming realm. */
  draw(dt: number): boolean {
    this.t += dt;
    const D = this.game.deep, ctx = D.ctx, V = D.V, cv = this.game.canvas;
    const k = Math.min(1, this.t / this.dur);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const W = cv.width, H = cv.height, big = Math.max(W, H);
    if (this.style.kind === 'fold') {
      // 1'. the dimension folds: the old world tips back like a page hinged at the bottom, in perspective, shading as
      // it turns away; light leaks through the crease; the far edge comes apart into sparks that rise like rain in reverse
      const e = D.util.easeInOut(k), th = e * Math.PI * 0.56, F = H * 1.25, hz = H * 0.42, n = 110, hs = H / n;
      const proj = (y: number) => { const d = H - y, z = d * Math.sin(th), f = F / (F + z), yy = H - d * Math.cos(th); return { y: hz + (yy - hz) * f, f }; };
      const fade = Math.min(1, (1 - k) * 2.6);
      for (let i = 0; i < n; i++) {
        const a = proj(i * hs), b = proj((i + 1) * hs);
        if (b.y - a.y < 0.3) continue;
        const f = (a.f + b.f) / 2, edge = i / n; // the far edge dissolves first
        const gone = Math.max(0, Math.min(1, (e * 1.5 - edge * 0.9 - 0.25) * 3));
        ctx.globalAlpha = fade * (1 - gone);
        if (ctx.globalAlpha < 0.01) continue;
        ctx.drawImage(this.snap, 0, i * hs, W, hs, W / 2 - (W * f) / 2, a.y, W * f, b.y - a.y + 0.6);
      }
      // shading: the page darkens as it turns away from you (only over the page, never a full-screen wash)
      const top = proj(0), bot = proj(H);
      ctx.globalAlpha = 0.55 * Math.sin(th) * fade; ctx.fillStyle = '#02040a';
      ctx.beginPath(); ctx.moveTo(W / 2 - (W * top.f) / 2, top.y); ctx.lineTo(W / 2 + (W * top.f) / 2, top.y); ctx.lineTo(W / 2 + (W * bot.f) / 2, bot.y); ctx.lineTo(W / 2 - (W * bot.f) / 2, bot.y); ctx.fill();
      ctx.globalAlpha = 1;
      // sparks from the dissolving edge
      ctx.globalCompositeOperation = 'lighter';
      for (const m of this.motes) {
        const q = (e * 1.4 - m.d * 0.6); if (q <= 0 || q > 1.2) continue;
        const p = proj(m.v * H), x = W / 2 + (m.u - 0.5) * W * p.f, y = p.y - q * H * 0.35 * m.s;
        const r = (2 + m.s * 2) * (W / 1280), a = Math.max(0, Math.sin(Math.min(1, q) * Math.PI)) * 0.9;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3); g.addColorStop(0, `rgba(200,240,255,${a})`); g.addColorStop(1, 'rgba(200,240,255,0)');
        ctx.fillStyle = g; ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
      }
      // a seam of light along the hinge, bright at the crossing's middle
      const bell2 = Math.sin(k * Math.PI);
      const g = ctx.createLinearGradient(0, H - 70, 0, H); g.addColorStop(0, 'rgba(255,241,200,0)'); g.addColorStop(1, `rgba(255,241,200,${0.75 * bell2})`);
      ctx.fillStyle = g; ctx.fillRect(0, H - 70, W, 70);
      ctx.globalCompositeOperation = 'source-over';
    } else {
    // 1. the old world, eaten by ink blots
    const m = this.mask.getContext('2d')!;
    m.globalCompositeOperation = 'source-over';
    m.clearRect(0, 0, cv.width, cv.height);
    m.drawImage(this.snap, 0, 0);
    m.globalCompositeOperation = 'destination-out';
    if (this.style.kind === 'rise') {
      const y = H * (1 - D.util.easeInOut(k) * 1.1);
      m.fillRect(0, y, W, H);
    } else {
      for (const b of this.blots) {
        const q = Math.max(0, (k - b.d) / (1 - b.d));
        if (q <= 0) continue;
        const r = b.r * big * D.util.easeOut(q) * 2.2;
        const g = m.createRadialGradient(b.x * W, b.y * H, r * 0.4, b.x * W, b.y * H, r);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        m.fillStyle = g; m.beginPath(); m.arc(b.x * W, b.y * H, r, 0, Math.PI * 2); m.fill();
      }
      if (k > 0.85) { m.fillStyle = `rgba(0,0,0,${(k - 0.85) / 0.15})`; m.fillRect(0, 0, W, H); }
    }
    ctx.drawImage(this.mask, 0, 0);
    }
    // 2. the palette bleed: a wash that slides from the old world's colour to the new one's
    const bell = Math.sin(k * Math.PI);
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = 0.65 * bell;
    ctx.fillStyle = D.util.mix(this.style.fromCol, this.style.toCol, D.util.easeInOut(k));
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.restore();
    // 3. the Portrait flickers, once, in the middle of the crossing
    D.setView();
    if (this.portraitCv) {
      const f = k > 0.38 && k < 0.62 ? Math.pow(Math.sin(((k - 0.38) / 0.24) * Math.PI), 2) : 0;
      const flick = f * (0.75 + 0.25 * Math.sin(this.t * 63));
      if (flick > 0.01) {
        ctx.globalAlpha = flick * 0.55;
        const w = 150, h = 190;
        ctx.drawImage(this.portraitCv, V.w / 2 - w / 2, V.h / 2 - h / 2, w, h);
        ctx.globalAlpha = 1;
      }
    }
    if (this.style.label) D.ui.txt(this.style.label, V.w / 2, V.h * 0.82, 20, '#f2fbff', 'center', D.util.FONT_T, 500, bell * 0.9);
    return k >= 1;
  }
}

/** The 2D Deep, painted for the fold: a sunlit surface, god rays, layers of blue going down, kelp, bubbles, and the
 *  broken shape of the Leviathan far below. Drawn once into the page canvas. */
function paintOcean(cv: HTMLCanvasElement, R: () => number) {
  const x = cv.getContext('2d')!, W = cv.width, H = cv.height;
  const g = x.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#6fd6e6'); g.addColorStop(0.18, '#2aa0c0'); g.addColorStop(0.5, '#0f5a86'); g.addColorStop(0.8, '#0a2c52'); g.addColorStop(1, '#06142a');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  // the surface line and its light
  x.fillStyle = 'rgba(230,255,255,0.6)'; for (let i = 0; i <= W; i += 8) x.fillRect(i, H * 0.04 + Math.sin(i * 0.02) * 4, 8, 2);
  x.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 9; i++) {
    const cx = W * (0.08 + i * 0.11 + R() * 0.04), w = W * (0.02 + R() * 0.03), tilt = W * 0.08;
    const rg = x.createLinearGradient(0, 0, 0, H * 0.8); rg.addColorStop(0, 'rgba(210,250,255,0.22)'); rg.addColorStop(1, 'rgba(210,250,255,0)');
    x.fillStyle = rg; x.beginPath(); x.moveTo(cx - w, 0); x.lineTo(cx + w, 0); x.lineTo(cx + w * 2 + tilt, H * 0.8); x.lineTo(cx - w * 2 + tilt, H * 0.8); x.fill();
  }
  x.globalCompositeOperation = 'source-over';
  // the Leviathan, broken, far below: a long dark shape with a cracked glow
  x.fillStyle = 'rgba(2,8,20,0.75)'; x.beginPath(); x.ellipse(W * 0.55, H * 0.86, W * 0.32, H * 0.07, -0.05, 0, Math.PI * 2); x.fill();
  x.strokeStyle = 'rgba(255,190,120,0.55)'; x.lineWidth = Math.max(2, W / 600); x.beginPath(); x.moveTo(W * 0.42, H * 0.85); x.lineTo(W * 0.5, H * 0.88); x.lineTo(W * 0.55, H * 0.84); x.lineTo(W * 0.63, H * 0.87); x.stroke();
  // kelp silhouettes rising from the bottom edge
  for (let i = 0; i < 14; i++) {
    const bx = R() * W, h = H * (0.25 + R() * 0.35), sw = W * 0.004 + R() * W * 0.004;
    x.strokeStyle = `rgba(6,40,40,${0.5 + R() * 0.4})`; x.lineWidth = sw * 2; x.beginPath(); x.moveTo(bx, H);
    for (let k = 1; k <= 8; k++) x.lineTo(bx + Math.sin(k * 0.9 + i) * W * 0.012, H - (h * k) / 8);
    x.stroke();
  }
  // bubbles
  for (let i = 0; i < 90; i++) { const bx = R() * W, by = R() * H, r = (1 + R() * 4) * (W / 1280); x.strokeStyle = 'rgba(220,250,255,0.45)'; x.lineWidth = 1; x.beginPath(); x.arc(bx, by, r, 0, Math.PI * 2); x.stroke(); }
}
