// Shared UI pieces for the Nexus: wrapped text with a typewriter, gothic panels, title cards.
import type { DeepAPI } from '../../deep/types';

export const FONT_G = '"Cormorant Garamond", "Fraunces", Georgia, serif';
export const FONT_M = '"IBM Plex Mono", ui-monospace, monospace';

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

/** A gothic panel: black lacquer with thin brass corners. */
export function gothicPanel(D: DeepAPI, x: number, y: number, w: number, h: number, a = 0.94) {
  const ctx = D.ctx;
  D.ui.rr(x, y, w, h, 10);
  ctx.fillStyle = `rgba(14,10,22,${a})`; ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,74,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(201,162,74,0.9)'; ctx.lineWidth = 2;
  const c = 16;
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]] as [number, number, number, number][]) {
    ctx.beginPath(); ctx.moveTo(cx + sx * 4, cy + sy * (c + 4)); ctx.lineTo(cx + sx * 4, cy + sy * 4); ctx.lineTo(cx + sx * (c + 4), cy + sy * 4); ctx.stroke();
    ctx.fillStyle = 'rgba(201,162,74,0.9)'; ctx.beginPath(); ctx.arc(cx + sx * 9, cy + sy * 9, 2, 0, Math.PI * 2); ctx.fill();
  }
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
