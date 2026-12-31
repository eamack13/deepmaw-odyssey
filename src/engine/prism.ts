// White splits into seven, and slides together again as gold. No flash: it rises and falls (docs/worlds/refraction.md, 1 and 12).
const BANDS = ['#e8604a', '#f0924a', '#f4cf6a', '#8ac87a', '#5ab8c8', '#6a86d8', '#a878d0'];
/** k 0..1: the bands come in, meet, and are gold at 1 */
export function drawPrism(ctx: CanvasRenderingContext2D, w: number, h: number, k: number, gold = '#ffd890') {
  const s = k * k * (3 - 2 * k), W = w * 1.5; ctx.save();
  BANDS.forEach((c, i) => { const off = (i - 3) * (1 - s) * w * 0.32, x = w / 2 + off, bw = (W / 7) * (0.25 + s * 1.5), l = ctx.createLinearGradient(x - bw, 0, x + bw, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(0.5, c); l.addColorStop(1, 'rgba(255,255,255,0)'); ctx.save(); ctx.globalAlpha = Math.min(1, k * 2.2) * 0.75; ctx.transform(1, 0, -0.18, 1, h * 0.09, 0); ctx.fillStyle = l; ctx.fillRect(x - bw, 0, bw * 2, h); ctx.restore(); });
  ctx.globalAlpha = Math.max(0, (k - 0.45) / 0.55); ctx.fillStyle = gold; ctx.fillRect(0, 0, w, h); ctx.restore();
}
