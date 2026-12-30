// Salt, stir, taste: five goes at doing it when. Gallow's pot is always worth seven (docs/worlds/refraction.md, 7, Era 3).
import type { DeepAPI } from '../deep/types';
export const GOES = ['Salt', 'Stir', 'Stir again', 'Pepper', 'Taste'], RIVAL = [2, 1, 1, 1, 2];
export const rivalTotal = RIVAL.reduce((a, b) => a + b, 0);

export class Soup {
  go = 0; mine: number[] = []; word = ''; wordT = 0; private p = 0; private wait = 0;
  constructor(private slow: number, private seed = 0.37) {}
  /** where the needle is, 0..1 */
  get needle() { return 0.5 - 0.5 * Math.cos(this.p); }
  get mark() { return 0.24 + ((this.seed + this.go * 0.618) % 1) * 0.52; }
  get half() { return 0.13 - this.go * 0.012; }
  get over() { return this.go >= GOES.length && this.wait <= 0; }
  get total() { return this.mine.reduce((a, b) => a + b, 0); }
  get won() { return this.total > rivalTotal; }
  step(dt: number) { this.wordT -= dt; if (this.wait > 0) { this.wait -= dt; return; } if (this.go < GOES.length) this.p += dt * (1.7 + this.go * 0.22) * this.slow; }
  /** do it now: two if you got it, one if you nearly did */
  press(): number | null { if (this.wait > 0 || this.go >= GOES.length) return null; const d = Math.abs(this.needle - this.mark), n = d < this.half * 0.55 ? 2 : d < this.half * 1.25 ? 1 : 0; this.mine.push(n); this.word = ['Not when', 'Nearly when', 'When'][n]; this.wordT = 1.1; this.go++; this.wait = this.go >= GOES.length ? 1.9 : 0.55; return n; }
  draw(D: DeepAPI) {
    const { ctx, V } = D, u = D.ui, w = Math.min(560, V.w - 40), x = V.w / 2 - w / 2, y = V.h - 178, T = D.util.FONT_T, U = D.util.FONT_U, paper = '#f8ecd0', ink = '#5a3420'; ctx.save(); ctx.shadowColor = 'rgba(60,30,10,0.5)'; ctx.shadowBlur = 18; ctx.fillStyle = paper; u.rr(x, y, w, 150, 10); ctx.fill(); ctx.restore(); ctx.strokeStyle = '#c84a38'; ctx.lineWidth = 3; u.rr(x + 6, y + 6, w - 12, 138, 6); ctx.stroke();
    u.txt(this.wordT > 0 ? this.word : GOES[this.go] ?? 'And that’s the bell', V.w / 2, y + 34, 25, this.wordT > 0 ? '#b83a2c' : ink, 'center', T, 700); const bx = x + 34, bw = w - 68, by = y + 58; ctx.fillStyle = '#d8b888'; u.rr(bx, by, bw, 22, 11); ctx.fill();
    if (this.go < GOES.length) { const m = bx + this.mark * bw, h = this.half * bw; ctx.fillStyle = '#eab85a'; u.rr(m - h * 1.25, by, h * 2.5, 22, 8); ctx.fill(); ctx.fillStyle = '#c84a38'; u.rr(m - h * 0.55, by, h * 1.1, 22, 5); ctx.fill(); const n = bx + this.needle * bw; ctx.fillStyle = ink; u.rr(n - 3, by - 7, 6, 36, 3); ctx.fill(); }
    const row = (X: number, name: string, a: number[]) => { u.txt(name, X, y + 114, 15, ink, 'left', U, 700); for (let i = 0; i < GOES.length; i++) for (let k = 0; k < 2; k++) { ctx.fillStyle = (a[i] ?? 0) > k ? '#c84a38' : 'rgba(90,52,32,0.18)'; ctx.beginPath(); ctx.arc(X + 72 + i * 24 + k * 10, y + 114, 4, 0, 7); ctx.fill(); } }; row(x + 34, 'You', this.mine); row(V.w / 2 + 14, 'Gallow', RIVAL.slice(0, this.mine.length));
  }
}
