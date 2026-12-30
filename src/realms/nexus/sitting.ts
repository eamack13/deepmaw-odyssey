// The last sitting, played (src/story/sitting.ts): your own Portrait, wet, with the Painter finishing it a dab at a time from the
// edges in. Move the mouse over it, or the arrow keys, and you smear it. Do nothing at all, and you're finished.
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { portraitCanvas, varnish } from '../../portrait/portrait';
import { AT_WORK } from '../../story/sitting';
import { mulberry32 } from '../../engine/rng';

const W = 440, H = 560, NX = 11, NY = 14, CW = W / NX, CH = H / NY, R = 30;
/** which bits are finished, and how it ends: the rules, with no picture in them */
export class Wet {
  cells = new Float32Array(NX * NY); t = 0; private order: number[]; private i = 0; private due = 0; smears = 0;
  constructor(seed = 5) { const rnd = mulberry32(seed), edge = (k: number) => Math.min(k % NX, NX - 1 - (k % NX), Math.floor(k / NX), NY - 1 - Math.floor(k / NX)); this.order = [...Array(NX * NY).keys()].map((k) => ({ k, o: edge(k) + rnd() * 1.6 })).sort((a, b) => a.o - b.o).map((q) => q.k); }
  get done() { let n = 0; for (const c of this.cells) n += c; return n / this.cells.length; }
  /** the next dabs, by cell */
  step(dt: number): number[] { this.t += dt; this.due += dt * (this.t > 75 ? 40 : this.t > 45 ? 9 : 5.4); const out: number[] = []; while (this.due >= 1) { this.due--; for (let n = 0; n < this.order.length; n++) { const k = this.order[this.i++ % this.order.length]; if (!this.cells[k]) { this.cells[k] = 1; out.push(k); break; } } } return out; }
  smear(x: number, y: number) { this.smears++; for (let k = 0; k < this.cells.length; k++) if (Math.hypot((k % NX + 0.5) * CW - x, (Math.floor(k / NX) + 0.5) * CH - y) < R + 12) this.cells[k] = 0; }
  get end(): '' | 'finished' | 'thumb' { return this.done > 0.985 ? 'finished' : this.t > 22 && this.smears > 60 && (this.done < 0.7 || this.t > 70) ? 'thumb' : ''; }
}
export class Sitting {
  wet = new Wet(); private live = canvas(); private fin = canvas(); private mask = canvas(); private mix = canvas(); private brush = { x: W / 2, y: -40, tx: W / 2, ty: 0 }; private hand = { x: W * 0.5, y: H * 0.72, on: false }; private last = { x: -1, y: -1 }; private line = ''; private lineT = 9; private nextLine = 3; private said = { still: 0, smear: 0 }; private lastSmear = -9; private fade = 0; over: '' | 'finished' | 'thumb' = '';
  private box = { x: 0, y: 0, k: 1 };
  constructor(private D: DeepAPI, s: GameState) {
    const src = portraitCanvas(s, W, H); this.live.getContext('2d')!.drawImage(src, 0, 0);
    // what finished looks like: the same, stiller, browner, and with a fine net of cracks in the varnish
    const c = this.fin.getContext('2d')!; c.drawImage(src, 0, 0); varnish(c, W, H);
  }
  private smear(x0: number, y0: number, x1: number, y1: number) {
    const c = this.live.getContext('2d')!, d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 5)); if (d < 0.6) return;
    for (let i = 0; i < n; i++) { const ax = x0 + ((x1 - x0) * i) / n, ay = y0 + ((y1 - y0) * i) / n, bx = x0 + ((x1 - x0) * (i + 1)) / n, by = y0 + ((y1 - y0) * (i + 1)) / n; c.save(); c.beginPath(); c.arc(bx, by, R * 0.8, 0, 7); c.clip(); c.globalAlpha = 0.72; c.drawImage(this.live, ax - R, ay - R, R * 2, R * 2, bx - R, by - R, R * 2, R * 2); c.restore();
      const m = this.mask.getContext('2d')!; m.globalCompositeOperation = 'destination-out'; const g = m.createRadialGradient(bx, by, R * 0.5, bx, by, R + 12); g.addColorStop(0, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g; m.fillRect(bx - 50, by - 50, 100, 100); m.globalCompositeOperation = 'source-over'; this.wet.smear(bx, by); }
    if (this.wet.t - this.lastSmear > 0.12) this.D.audio.noise(0.09, 0.03, 500 + (y1 / H) * 400, 0.8, 'bandpass'); this.lastSmear = this.wet.t;
  }
  update(dt: number) {
    const I = this.D.Input, B = this.box; this.lineT += dt; if (this.over) { this.fade += dt; return; }
    const x = (I.mx - B.x) / B.k, y = (I.my - B.y) / B.k, inside = x > 6 && y > 6 && x < W - 6 && y < H - 6; if ((x !== this.last.x || y !== this.last.y) && B.k !== 1) { if (inside && this.last.x >= 0 && Math.hypot(x - this.last.x, y - this.last.y) < 160) { this.hand.x = x; this.hand.y = y; this.hand.on = true; this.smear(this.last.x, this.last.y, x, y); } this.last = { x, y }; }
    const kx = (this.D.held('right') ? 1 : 0) - (this.D.held('left') ? 1 : 0), ky = (this.D.held('down') ? 1 : 0) - (this.D.held('up') ? 1 : 0); if (kx || ky) { const h = this.hand, v = 330 * dt, nx = Math.max(12, Math.min(W - 12, h.x + kx * v)), ny = Math.max(12, Math.min(H - 12, h.y + ky * v)); h.on = true; this.smear(h.x, h.y, nx, ny); h.x = nx; h.y = ny; }
    I.clicks.length = 0;
    for (const k of this.wet.step(dt)) { const cx = (k % NX + 0.5) * CW, cy = (Math.floor(k / NX) + 0.5) * CH, m = this.mask.getContext('2d')!, g = m.createRadialGradient(cx, cy, 8, cx, cy, CW); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.6, 'rgba(0,0,0,0.9)'); g.addColorStop(1, 'rgba(0,0,0,0)'); m.fillStyle = g; m.fillRect(cx - CW, cy - CW, CW * 2, CW * 2); this.brush.tx = cx; this.brush.ty = cy; }
    const b = this.brush, e = Math.min(1, dt * 11); b.x += (b.tx - b.x) * e; b.y += (b.ty - b.y) * e;
    if ((this.nextLine -= dt) < 0) { const k = this.wet.t - this.lastSmear < 2.5 ? 'smear' : 'still', L = AT_WORK[k]; if (this.said[k] < L.length) { this.line = L[this.said[k]++]; this.lineT = 0; } this.nextLine = 5.4; }
    const end = this.wet.end; if (end) { this.over = end; this.D.audio.tone(this.D.audio.midi(end === 'thumb' ? 67 : 45), 1.4, 'sine', 0.07, 0, 0); }
  }
  get finished() { return this.over && this.fade > 1.5 ? this.over : ''; }
  /** what's left on the canvas, to keep */ get picture() { return this.live; }
  draw(FONT_G: string) {
    const { D } = this, V = D.V, c = D.ctx, h = Math.min(V.h - 150, 640), k = h / H, w = W * k, x = V.w / 2 - w / 2, y = 36; this.box = { x, y, k: k === 1 ? 1.0001 : k };
    const g = c.createRadialGradient(V.w / 2, V.h * 0.4, 80, V.w / 2, V.h * 0.5, V.w * 0.7); g.addColorStop(0, '#4a3226'); g.addColorStop(0.5, '#22161c'); g.addColorStop(1, '#0a0709'); c.fillStyle = g; c.fillRect(0, 0, V.w, V.h);
    // the easel, and a lamp on each side
    c.strokeStyle = '#3a2416'; c.lineWidth = 16; c.lineCap = 'round'; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(V.w / 2 + sx * w * 0.16, y - 60); c.lineTo(V.w / 2 + sx * w * 0.62, V.h + 40); c.stroke(); } c.fillStyle = '#4a2e1c'; c.fillRect(x - 30, y + h, w + 60, 18); for (const sx of [x - 150, x + w + 150]) D.ui.glow(sx, V.h * 0.42, 190, '#ffb868', 0.32 + 0.02 * Math.sin(this.wet.t * 7 + sx)); for (const sx of [x - 150, x + w + 150]) { const ly = V.h * 0.42; c.fillStyle = '#2a1a12'; c.fillRect(sx - 4, ly + 20, 8, V.h); c.fillStyle = '#c9a24a'; c.beginPath(); c.roundRect(sx - 22, ly + 14, 44, 12, 5); c.fill(); c.fillStyle = '#fff0c4'; c.beginPath(); c.moveTo(sx, ly - 26 + Math.sin(this.wet.t * 9 + sx) * 2); c.quadraticCurveTo(sx + 14, ly + 2, sx, ly + 12); c.quadraticCurveTo(sx - 14, ly + 2, sx, ly - 26 + Math.sin(this.wet.t * 9 + sx) * 2); c.fill(); c.strokeStyle = 'rgba(255,240,210,0.35)'; c.lineWidth = 2; c.beginPath(); c.ellipse(sx, ly - 8, 20, 32, 0, 0, 7); c.stroke(); }
    const m = this.mix.getContext('2d')!; m.globalCompositeOperation = 'source-over'; m.clearRect(0, 0, W, H); m.drawImage(this.fin, 0, 0); m.globalCompositeOperation = 'destination-in'; m.drawImage(this.mask, 0, 0);
    c.save(); c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 40; c.shadowOffsetY = 14; c.drawImage(this.live, x, y, w, h); c.restore(); c.drawImage(this.mix, x, y, w, h);
    const b = this.brush, bx = x + b.x * k, by = y + b.y * k + Math.sin(this.wet.t * 15) * 3; if (!this.over) { c.save(); c.translate(bx, by); c.rotate(0.62); c.fillStyle = '#d8a0b0'; c.beginPath(); c.moveTo(0, 6); c.quadraticCurveTo(11, -10, 7, -30); c.lineTo(-7, -30); c.quadraticCurveTo(-11, -10, 0, 6); c.fill(); c.fillStyle = '#c9a24a'; c.fillRect(-7.5, -50, 15, 21); const hg = c.createLinearGradient(-8, 0, 8, 0); hg.addColorStop(0, '#5a2a22'); hg.addColorStop(0.5, '#a04a38'); hg.addColorStop(1, '#4a201a'); c.fillStyle = hg; c.beginPath(); c.moveTo(-7, -50); c.lineTo(7, -50); c.quadraticCurveTo(10, -120, 3, -250); c.lineTo(-3, -250); c.quadraticCurveTo(-10, -120, -7, -50); c.fill(); c.restore(); }
    if (this.hand.on && !this.over) { const hx = x + this.hand.x * k, hy = y + this.hand.y * k; c.save(); c.translate(hx, hy); c.rotate(-0.35); const lg = c.createLinearGradient(-22, 0, 24, 0); lg.addColorStop(0, '#4a3022'); lg.addColorStop(0.4, '#9a6e4c'); lg.addColorStop(1, '#4a3022'); c.fillStyle = lg; c.strokeStyle = 'rgba(30,16,10,0.8)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-17, 14); c.quadraticCurveTo(-17, -12, 0, -13); c.quadraticCurveTo(17, -12, 18, 14); c.lineTo(24, 88); c.lineTo(-23, 88); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = 'rgba(230,200,160,0.5)'; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(0, -4); c.lineTo(1, 74); c.stroke(); c.setLineDash([]); c.fillStyle = '#c9a24a'; c.strokeStyle = '#5a4014'; c.beginPath(); c.roundRect(-30, 82, 60, 20, 5); c.fill(); c.stroke(); c.restore(); }
    if (this.wet.t < 6 && !this.over) D.ui.txt('Move, and it smears. Keep still, and it’s finished.', V.w / 2, V.h - 82, 18, '#f1e6d0', 'center', FONT_G, 600, Math.min(1, this.wet.t, 6 - this.wet.t));
    const a = Math.min(1, this.lineT * 4, (4.4 - this.lineT) * 2); if (a > 0 && this.line) D.ui.txt('“' + this.line + '”', V.w / 2, V.h - 44, 22, '#e8a0c8', 'center', FONT_G, 600, a);
    if (this.fade > 0.6) { c.fillStyle = `rgba(6,5,10,${Math.min(1, (this.fade - 0.6) * 1.3)})`; c.fillRect(0, 0, V.w, V.h); }
  }
}
const canvas = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
