// Words over the flight: cream lettering with a dark plum edge, so it reads on foam, cloud and night alike.
import type { DeepAPI } from '../deep/types';
export function label(D: DeepAPI, text: string, x: number, y: number, size: number, col = '#ffffff', align: CanvasTextAlign = 'center', a = 1) {
  if (a <= 0.01) return; const c = D.ctx; c.save(); c.globalAlpha *= Math.min(1, a); c.font = `800 ${size}px ${D.util.FONT_U}`; c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
  c.strokeStyle = 'rgba(44,28,62,0.78)'; c.lineWidth = Math.max(3, size * 0.2); c.strokeText(text, x, y + size * 0.04); c.fillStyle = col; c.fillText(text, x, y); c.restore();
}
