// The Seams (spec 2.3): every crossing between realms is a crafted moment.
// The outgoing frame is captured, then dissolved away over the incoming realm while the
// palette bleeds from one world's colour into the next, the leitmotif plays in the new
// world's arrangement, and the Portrait flickers once on screen.
import { shakeOf } from './settings';
import type { Game } from './game';
import type { Realm } from './realm';
import { playLeitmotif } from './music';
import { drawPortrait } from '../portrait/portrait';
import { drawForm, type Form } from './forms';
import { drawPrism } from './prism';
const easeIn = (x: number) => x * x * x;

export interface SeamStyle {
  kind: 'ink' | 'crack' | 'rise' | 'fold' | 'drown' | 'tear' | 'crumple' | 'rivet' | 'unbolt' | 'melt' | 'bloom' | 'pixel' | 'shutter' | 'prism';
  /** the Diver's silhouette holds through the crossing and transforms from the first form to the second */
  forms?: [Form, Form];
  /** the rim light around the silhouette */
  rim?: string;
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
  readonly snap: HTMLCanvasElement; private small: HTMLCanvasElement | null = null;
  private mask: HTMLCanvasElement;
  private t = 0;
  readonly dur: number;
  private blots: { x: number; y: number; r: number; d: number }[] = [];
  private portraitCv: HTMLCanvasElement | null = null;
  private motes: { u: number; v: number; s: number; d: number }[] = [];
  private formCv: HTMLCanvasElement | null = null;
  private hit = false;
  private tearPts: [number, number][] = [];
  private drips: number[] = [];
  private plates: { x: number; y: number; w: number; h: number; d: number; spin: number }[] = [];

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
    const from3d = !!gl && gl.style.display !== 'none';
    if (from3d) { sx.fillStyle = '#000'; sx.fillRect(0, 0, cv.width, cv.height); sx.drawImage(gl, 0, 0, cv.width, cv.height); }
    // leaving a 3D world with a transformation, the world tears/melts/drowns, not its HUD: keep only the 3D layer
    if (!(from3d && style.forms)) sx.drawImage(cv, 0, 0);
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
    if (style.forms) {
      this.formCv = document.createElement('canvas'); this.formCv.width = this.formCv.height = 512;
      // the swell: a low chord rising under a filtered rush, building to the transformation
      const A = game.deep.audio, d = this.dur;
      A.noise(d * 0.5, 0.07, 220, 0.8, 'lowpass', 0, 9);
      [38, 45, 50].forEach((n, i) => A.tone(A.midi(n), d * 0.5, 'sawtooth', 0.025, 2, i * 0.04, 900));
    }
    // per-kind geometry, made once so every frame of the crossing agrees with itself
    const W = cv.width, H = cv.height;
    let y = H * 0.48; for (let i = 0; i <= 28; i++) { y += (rng() - 0.5) * H * 0.07 + (H * 0.5 - y) * 0.15; this.tearPts.push([(i / 28) * W, y + (i % 2 ? 1 : -1) * H * 0.012]); }
    for (let i = 0; i < 96; i++) this.drips.push(0.4 + rng() * 1.3 + (i % 7 === 0 ? 0.8 : 0));
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) this.plates.push({ x: (c / 4) * W, y: (r / 3) * H, w: W / 4, h: H / 3, d: 0.35 + rng() * 0.35, spin: (rng() - 0.5) * 2 });
  }

  /** Returns true when finished. Drawn on top of the incoming realm. */
  draw(dt: number): boolean {
    this.t += dt;
    const D = this.game.deep, ctx = D.ctx, V = D.V, cv = this.game.canvas;
    const k = Math.min(1, this.t / this.dur);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const W = cv.width, H = cv.height, big = Math.max(W, H);
    const kind = this.style.kind, e = D.util.easeInOut(k), snap = this.snap;
    if (kind === 'drown') {
      // the Drowning: the sea rises up the screen; above the line the old city, below it the city goes under, wavering,
      // and lets the Deep show through
      const wl = H * (1 - D.util.easeInOut(Math.min(1, k / 0.7)) * 1.12), under = Math.max(0, 1 - Math.max(0, k - 0.45) / 0.45);
      if (wl > 0) ctx.drawImage(snap, 0, 0, W, Math.max(1, wl), 0, 0, W, Math.max(1, wl));
      const n = 60, sh = H / n;
      for (let i = 0; i < n; i++) { const y0 = i * sh; if (y0 + sh < wl) continue; const off = Math.sin(i * 0.5 + this.t * 6) * W * 0.012; ctx.globalAlpha = under * 0.85; ctx.drawImage(snap, 0, y0, W, sh, off, y0, W, sh + 1); }
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(8,40,70,${0.55 * under + 0.2})`; ctx.fillRect(0, Math.max(0, wl), W, H);
      ctx.strokeStyle = 'rgba(220,250,255,0.85)'; ctx.lineWidth = Math.max(2, H / 250); ctx.beginPath();
      for (let x = 0; x <= W; x += W / 60) { const yy = wl + Math.sin(x * 0.02 + this.t * 5) * H * 0.008; if (x) ctx.lineTo(x, yy); else ctx.moveTo(x, yy); } ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      for (const m of this.motes) { const yy = H - ((this.t * 0.35 * m.s + m.d) % 1) * (H - Math.max(0, wl)); if (yy < wl) continue; ctx.strokeStyle = 'rgba(200,240,255,0.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(m.u * W, yy, (2 + m.s * 3) * W / 1280, 0, Math.PI * 2); ctx.stroke(); }
      ctx.globalCompositeOperation = 'source-over';
    } else if (kind === 'tear') {
      // the Tear: the rain stops mid-air, then the old world tears like paper and the halves pull apart onto sunlight
      const pull = easeIn(Math.max(0, (k - 0.15) / 0.7)), up = -pull * H * 0.75, down = pull * H * 0.75;
      const half = (top: boolean, dy: number) => {
        ctx.save(); ctx.beginPath();
        if (top) { ctx.moveTo(0, 0); ctx.lineTo(W, 0); for (let i = this.tearPts.length - 1; i >= 0; i--) ctx.lineTo(this.tearPts[i][0], this.tearPts[i][1]); }
        else { ctx.moveTo(0, H); ctx.lineTo(W, H); for (let i = this.tearPts.length - 1; i >= 0; i--) ctx.lineTo(this.tearPts[i][0], this.tearPts[i][1]); }
        ctx.closePath(); ctx.translate(0, dy); ctx.rotate((top ? -1 : 1) * pull * 0.04); ctx.clip(); ctx.translate(0, 0);
        ctx.drawImage(snap, 0, 0);
        ctx.restore();
        // the torn edge: white paper fibres
        ctx.save(); ctx.translate(0, dy); ctx.rotate((top ? -1 : 1) * pull * 0.04);
        ctx.strokeStyle = 'rgba(255,250,235,0.95)'; ctx.lineWidth = Math.max(3, H / 120) * (pull > 0 ? 1 : 0); ctx.beginPath();
        this.tearPts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.restore();
      };
      if (k < 0.15) ctx.drawImage(snap, 0, 0); else { half(true, up); half(false, down); }
      // the rain, frozen in the air
      const freeze = Math.min(1, k / 0.12) * (1 - Math.max(0, (k - 0.3) / 0.3));
      if (freeze > 0) { ctx.strokeStyle = `rgba(200,210,240,${0.6 * freeze})`; ctx.lineWidth = 1.2; for (const m of this.motes) { const x = m.u * W, y = m.v * 4 * H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 2, y + 14); ctx.stroke(); } }
      // ...and turns to golden motes rising
      if (k > 0.25) { ctx.globalCompositeOperation = 'lighter'; for (const m of this.motes) { const q = (k - 0.25) / 0.75, x = m.u * W, y = m.v * 4 * H - q * H * 0.5 * m.s; const g = ctx.createRadialGradient(x, y, 0, x, y, 8); g.addColorStop(0, `rgba(255,226,122,${0.8 * (1 - q)})`); g.addColorStop(1, 'rgba(255,226,122,0)'); ctx.fillStyle = g; ctx.fillRect(x - 8, y - 8, 16, 16); } ctx.globalCompositeOperation = 'source-over'; }
    } else if (kind === 'pixel') {
      // the Dithering: the world is drawn in bigger and bigger squares, and then the squares go out, in no hurry
      const q = Math.min(1, k / 0.5), px = Math.max(1, Math.round(2 ** (q * 5.6))), w = Math.max(8, Math.round(W / px)), h = Math.max(6, Math.round(H / px)); this.small ??= document.createElement('canvas'); const sm = this.small; if (sm.width !== w || sm.height !== h) { sm.width = w; sm.height = h; } const sg = sm.getContext('2d')!; sg.drawImage(snap, 0, 0, w, h);
      if (k > 0.5) { const out = (k - 0.5) / 0.5, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if ((B[(y % 4) * 4 + (x % 4)] + 0.5) / 16 < out * 1.05) sg.clearRect(x, y, 1, 1); } ctx.imageSmoothingEnabled = false; ctx.drawImage(sm, 0, 0, w, h, 0, 0, W, H); ctx.imageSmoothingEnabled = true;
    } else if (kind === 'shutter') {
      // the Signal: iron slats swing shut over the old world, the lamp behind them says long, long, short, and they open on the sea
      const shut = Math.min(1, k / 0.22), open = Math.max(0, (k - 0.74) / 0.26), a = D.util.easeInOut(shut) * (1 - D.util.easeInOut(open)), n = 11, h = H / n; if (k < 0.74) ctx.drawImage(snap, 0, 0); const on = [[0.28, 0.4], [0.46, 0.58], [0.64, 0.7]].some(([p, q]) => k > p && k < q);
      if (a > 0) for (let i = 0; i < n; i++) { const y = (i + 0.5) * h, w = h * a; const G = ctx.createLinearGradient(0, y - w / 2, 0, y + w / 2); G.addColorStop(0, '#5a646a'); G.addColorStop(0.18, '#2c343a'); G.addColorStop(0.85, '#161c20'); G.addColorStop(1, '#0a0e12'); ctx.fillStyle = G; ctx.fillRect(0, y - w / 2, W, w + 1); }
      if (on && a > 0.9) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i <= n; i++) { const y = i * h, G = ctx.createLinearGradient(0, y - h * 0.34, 0, y + h * 0.34); G.addColorStop(0, 'rgba(255,236,190,0)'); G.addColorStop(0.5, 'rgba(255,240,205,0.85)'); G.addColorStop(1, 'rgba(255,236,190,0)'); ctx.fillStyle = G; ctx.fillRect(0, y - h * 0.34, W, h * 0.68); } ctx.globalCompositeOperation = 'source-over'; }
    } else if (kind === 'crumple') {
      // the Crumple: the bright page balls up, creasing, and drops away into the rain
      const q = easeIn(Math.min(1, k / 0.75)), sc = 1 - q * 0.92, cx = W / 2, cy = H / 2 + q * q * H * 0.7;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(q * 1.4); ctx.scale(sc, sc);
      ctx.beginPath(); const n = 18; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, j = 1 - q * 0.35 * (0.5 + 0.5 * Math.sin(i * 7.3)), rx = (W / 2) * j * 1.42, ry = (H / 2) * j * 1.42; const x = Math.max(-W / 2, Math.min(W / 2, Math.cos(a) * rx)), y = Math.max(-H / 2, Math.min(H / 2, Math.sin(a) * ry)); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.closePath(); ctx.clip(); ctx.globalAlpha = 1 - Math.max(0, (k - 0.7) / 0.3); ctx.drawImage(snap, -W / 2, -H / 2);
      ctx.strokeStyle = `rgba(80,60,40,${0.5 * q})`; ctx.lineWidth = 3 / Math.max(0.1, sc); for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(Math.cos(i * 2.1) * W * 0.6, Math.sin(i * 1.7) * H * 0.6); ctx.lineTo(Math.cos(i * 2.1 + 2.5) * W * 0.6, Math.sin(i * 1.7 + 2) * H * 0.6); ctx.stroke(); }
      ctx.restore(); ctx.globalAlpha = 1;
    } else if (kind === 'rivet' || kind === 'unbolt') {
      // Iron: shutters of rusted plate slam shut over the old world with sparks, then grind open onto the new one
      // (rivet); or the old world is plated over and the plates fall away, one by one, onto the city (unbolt)
      const rust = (x: number, y: number, w: number, h: number) => {
        const g = ctx.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, '#5a3a24'); g.addColorStop(0.5, '#7a4a2a'); g.addColorStop(1, '#3a281c');
        ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.strokeStyle = 'rgba(20,12,8,0.8)'; ctx.lineWidth = Math.max(2, W / 400); ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = 'rgba(30,18,10,0.85)'; const rr = Math.max(3, W / 260);
        for (let i = 0; i < 6; i++) for (const yy of [y + rr * 3, y + h - rr * 3]) { ctx.beginPath(); ctx.arc(x + ((i + 0.5) / 6) * w, yy, rr, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = 'rgba(160,90,50,0.25)'; for (let i = 0; i < 8; i++) ctx.fillRect(x + ((i * 37) % 97) / 97 * w, y + ((i * 53) % 89) / 89 * h, w * 0.08, h * 0.03);
      };
      if (kind === 'rivet') {
        if (k < 0.5) ctx.drawImage(snap, 0, 0);
        const shut = k < 0.45 ? easeIn(k / 0.45) : k < 0.55 ? 1 : 1 - D.util.easeInOut((k - 0.55) / 0.45);
        const bounce = k > 0.45 && k < 0.52 ? Math.sin(((k - 0.45) / 0.07) * Math.PI) * 0.015 : 0;
        const w = (W / 2) * (shut - bounce);
        rust(0, 0, w, H); rust(W - w, 0, w, H);
        if (k > 0.43 && k < 0.6) { ctx.globalCompositeOperation = 'lighter'; for (const m of this.motes) { const q = (k - 0.43) / 0.17, x = W / 2 + (m.u - 0.5) * W * 0.5 * q, y = m.v * 4 * H + q * q * H * 0.4; ctx.fillStyle = `rgba(255,${160 + m.s * 40},80,${1 - q})`; ctx.fillRect(x, y, 3, 3); } ctx.globalCompositeOperation = 'source-over'; }
      } else {
        const cover = Math.min(1, k / 0.18);
        if (k < 0.2) ctx.drawImage(snap, 0, 0);
        for (const pl of this.plates) {
          const fall = Math.max(0, (k - pl.d) / 0.5); if (fall >= 1) continue;
          ctx.save(); ctx.translate(pl.x + pl.w / 2, pl.y + pl.h / 2 + fall * fall * H * 1.3); ctx.rotate(pl.spin * fall); ctx.globalAlpha = Math.min(1, cover * 1.5);
          rust(-pl.w / 2 * Math.min(1, cover), -pl.h / 2 * Math.min(1, cover), pl.w * Math.min(1, cover), pl.h * Math.min(1, cover)); ctx.restore();
        }
        ctx.globalAlpha = 1;
      }
    } else if (kind === 'melt') {
      // the Melt: the old world runs down the screen in columns, like wax, and the Grotto's light comes up behind it
      const n = this.drips.length, cw = W / n, q = easeIn(Math.min(1, k / 0.85));
      for (let i = 0; i < n; i++) { const dy = q * H * this.drips[i]; ctx.globalAlpha = 1 - Math.max(0, (k - 0.55) / 0.4); ctx.drawImage(snap, i * cw, 0, cw, H, i * cw, dy, cw + 1, H); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
      for (const m of this.motes) { const a = Math.max(0, Math.sin((k * 2 + m.d) * Math.PI)) * 0.7, x = m.u * W, y = (m.v * 4) * H; const g = ctx.createRadialGradient(x, y, 0, x, y, 6 + m.s * 4); g.addColorStop(0, `rgba(127,255,224,${a})`); g.addColorStop(1, 'rgba(127,255,224,0)'); ctx.fillStyle = g; ctx.fillRect(x - 12, y - 12, 24, 24); }
      ctx.globalCompositeOperation = 'source-over';
    } else if (kind === 'prism') {
      // the Prism: seven colours come in from the sides, meet as gold, and the gold thins into the new place
      if (k < 0.5) { ctx.drawImage(snap, 0, 0); drawPrism(ctx, W, H, k / 0.5); } else drawPrism(ctx, W, H, 1 - (k - 0.5) / 0.5);
    } else if (kind === 'bloom') {
      // the Bloom: light rises out of the Well and opens the city around you
      const r = e * big * 1.25, cx = W / 2, cy = H * 0.86;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(cx, cy, r, 0, Math.PI * 2, true); ctx.clip('evenodd'); ctx.globalAlpha = 1 - Math.max(0, (k - 0.8) / 0.2); ctx.drawImage(snap, 0, 0); ctx.restore(); ctx.globalAlpha = 1;
      const g = ctx.createRadialGradient(cx, cy, Math.max(0, r - big * 0.08), cx, cy, r + big * 0.02); g.addColorStop(0, 'rgba(127,255,224,0)'); g.addColorStop(0.7, `rgba(200,255,240,${0.8 * (1 - k)})`); g.addColorStop(1, 'rgba(127,255,224,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
    } else if (this.style.kind === 'fold') {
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
    // 1b. the same character crossing over: the silhouette holds, shudders, flashes and transforms at the heart
    if (this.style.forms && this.formCv) {
      const [f0, f1] = this.style.forms, fx = this.formCv.getContext('2d')!, S = 512, mid = 0.5;
      const form = k < mid ? f0 : f1;
      fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, S, S); fx.setTransform(S * 0.8, 0, 0, S * 0.8, S / 2, S / 2);
      fx.fillStyle = '#0a0812'; drawForm(fx, form, this.t);
      const vis = Math.min(1, k / 0.1) * Math.min(1, (1 - k) / 0.14);
      const shake = k > 0.3 && k < mid ? Math.pow((k - 0.3) / (mid - 0.3), 2) * H * 0.012 * shakeOf(this.game) : 0;
      const pulse = 1 + Math.max(0, 1 - Math.abs(k - mid) / 0.08) * 0.28;
      const size = H * 0.3 * pulse, sx = W / 2 - size / 2 + (Math.random() - 0.5) * shake, sy = H * 0.58 - size / 2 + (Math.random() - 0.5) * shake;
      ctx.save(); ctx.globalAlpha = vis; ctx.shadowColor = this.style.rim ?? '#fff1c8'; ctx.shadowBlur = H * 0.04;
      ctx.drawImage(this.formCv, sx, sy, size, size); ctx.drawImage(this.formCv, sx, sy, size, size); ctx.restore();
      // the transformation: a flash and rings at the crossing's heart (and the sound of it)
      const fl = Math.max(0, 1 - Math.abs(k - mid) / 0.06);
      if (fl > 0) {
        ctx.fillStyle = `rgba(255,250,235,${0.75 * fl})`; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = `rgba(255,250,235,${fl})`; ctx.lineWidth = H * 0.01;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(W / 2, H * 0.58, (1 - fl) * H * (0.3 + i * 0.25), 0, Math.PI * 2); ctx.stroke(); }
      }
      if (!this.hit && k >= mid - 0.02) {
        this.hit = true; const A = D.audio;
        A.noise(0.9, 0.16, 1400, 0.6, 'bandpass', 0, 0.2); A.tone(A.midi(62), 1.4, 'triangle', 0.1, 0.5); A.tone(A.midi(74), 1.2, 'sine', 0.07, 1.5, 0.02);
      }
    }
    // 2. the palette bleed: a wash that slides from the old world's colour to the new one's
    const bell = Math.sin(k * Math.PI);
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = (this.style.forms ? 0.28 : 0.65) * bell;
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
        const w = 150, h = 190, py = this.style.forms ? V.h * 0.2 : V.h / 2; // above the transforming silhouette
        ctx.drawImage(this.portraitCv, V.w / 2 - w / 2, py - h / 2, w, h);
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
