// Shared UI pieces for the Nexus: wrapped text with a typewriter, gothic panels, title cards.
import type { DeepAPI } from '../deep/types';

export const FONT_G = '"Cormorant Garamond", "Fraunces", Georgia, serif';
export const FONT_M = '"Rubik", "Segoe UI", system-ui, sans-serif';

export function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number, font: string): string[] {
  ctx.font = font;
  const out: string[] = [];
  for (const para of text.split('\n')) {
    let line = '';
    for (const w of para.split(' ')) {
      const t = line ? line + ' ' + w : w;
      if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}

/** Draw wrapped text, revealing only the first `shown` characters (typewriter). Returns the height used. */
export function typeText(D: DeepAPI, text: string, x: number, y: number, maxW: number, size: number, col: string, shown = Infinity, font = D.util.FONT_U, weight = 500, lh = 1.45) {
  const ctx = D.ctx, f = `${weight} ${size}px ${font}`;
  const lines = wrapLines(ctx, text, maxW, f);
  let left = shown;
  ctx.font = f; ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  lines.forEach((ln, i) => {
    if (left <= 0) return;
    const part = ln.slice(0, Math.max(0, Math.floor(left)));
    ctx.fillText(part, x, y + i * size * lh);
    left -= ln.length + 1;
  });
  return lines.length * size * lh;
}

/** The one frame everything sits in: black lacquer, and a thin brass line just inside the edge. */
export function gothicPanel(D: DeepAPI, x: number, y: number, w: number, h: number, a = 0.94) {
  const ctx = D.ctx, big = h > 90, g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, `rgba(26,22,28,${a})`); g.addColorStop(Math.min(1, 60 / h), `rgba(13,11,16,${a})`); g.addColorStop(1, `rgba(9,8,12,${a})`);
  ctx.save(); if (big) { ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 8; } D.ui.rr(x, y, w, h, big ? 8 : 6); ctx.fillStyle = g; ctx.fill(); ctx.restore();
  const i = big ? 7 : 3; D.ui.rr(x + i, y + i, w - i * 2, h - i * 2, big ? 4 : 3); ctx.strokeStyle = 'rgba(201,162,74,0.62)'; ctx.lineWidth = 1.2; ctx.stroke();
}

/** A big cinematic title card (arrivals, chapters). k is 0..1 through its life. */
export function titleCard(D: DeepAPI, title: string, sub: string, k: number, col = '#fff1c8') {
  const ctx = D.ctx, V = D.V;
  const a = Math.min(1, k * 4, (1 - k) * 3);
  if (a <= 0) return;
  const bar = 70 * Math.min(1, k * 5, (1 - k) * 5);
  const bg = ctx.createRadialGradient(V.w / 2, V.h * 0.45, 20, V.w / 2, V.h * 0.45, V.w * 0.45);
  bg.addColorStop(0, `rgba(0,0,0,${0.55 * a})`); bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, V.w, V.h);
  ctx.fillStyle = 'rgba(0,0,0,0.85)'; ctx.fillRect(0, 0, V.w, bar); ctx.fillRect(0, V.h - bar, V.w, bar);
  D.ui.txt(title, V.w / 2, V.h * 0.42, Math.min(72, V.w * 0.065), col, 'center', FONT_G, 700, a);
  ctx.globalAlpha = a * 0.7; ctx.fillStyle = col; ctx.fillRect(V.w / 2 - 120 * a, V.h * 0.42 + 44, 240 * a, 1.5); ctx.globalAlpha = 1;
  D.ui.txt(sub, V.w / 2, V.h * 0.42 + 72, 20, 'rgba(240,230,220,0.9)', 'center', FONT_G, 500, a);
}
