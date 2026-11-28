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
    this.mask = document.createElement('canvas');
    this.mask.width = cv.width; this.mask.height = cv.height;
    // ink blots that grow and eat the old world
    const rng = game.deep.util.mulberry((game.t * 1000) | 0);
    for (let i = 0; i < 26; i++) this.blots.push({ x: rng(), y: rng(), r: 0.08 + rng() * 0.22, d: rng() * 0.45 });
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
      // 1'. the dimension folds: the old world tips back like a page hinged at the bottom, in perspective
      const th = D.util.easeInOut(k) * Math.PI * 0.53, F = H * 1.25, hz = H * 0.42, n = 96, hs = H / n;
      ctx.globalAlpha = Math.min(1, (1 - k) * 3);
      for (let i = 0; i < n; i++) {
        const proj = (y: number) => { const d = H - y, z = d * Math.sin(th), f = F / (F + z), yy = H - d * Math.cos(th); return { y: hz + (yy - hz) * f, f }; };
        const a = proj(i * hs), b = proj((i + 1) * hs);
        if (b.y - a.y < 0.3) continue;
        const f = (a.f + b.f) / 2;
        ctx.drawImage(this.snap, 0, i * hs, W, hs, W / 2 - (W * f) / 2, a.y, W * f, b.y - a.y + 0.6);
      }
      ctx.globalAlpha = 0.5 * Math.sin(th); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
      // a seam of light along the hinge
      const g = ctx.createLinearGradient(0, H - 30, 0, H); g.addColorStop(0, 'rgba(255,241,200,0)'); g.addColorStop(1, `rgba(255,241,200,${0.6 * Math.sin(k * Math.PI)})`);
      ctx.fillStyle = g; ctx.fillRect(0, H - 30, W, 30);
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
