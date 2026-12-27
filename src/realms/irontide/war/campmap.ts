// The campaign map: a surveyor's sheet of the whole front, drawn once in ink on stained paper. Hills are hachured where the
// ground is steep, woods are little trees, the river runs to the Grey Shore on the south.
import { mulberry } from './terrain';

export const MAP_W = 1600, MAP_H = 900;
/** the height of the drawn country, 0..1; the sea is below 0.2 */
function land(R: () => number) {
  const L = Float32Array.from({ length: 4096 }, () => R()), n = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (a: number, b: number) => L[((b & 63) * 64 + (a & 63))]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; };
  return (x: number, y: number) => { const h = n(x / 210, y / 210) * 0.55 + n(x / 90 + 9, y / 90) * 0.28 + n(x / 38, y / 38 + 20) * 0.17, shore = Math.max(0, (y - 760 - Math.sin(x / 120) * 26 - n(x / 60, 3) * 40) / 60); return h * (1.08 - (y / MAP_H) * 0.25) - shore * 0.5; };
}
export function drawMap(): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = MAP_W; c.height = MAP_H; const x = c.getContext('2d')!, R = mulberry(77), H = land(mulberry(5)), img = x.createImageData(MAP_W, MAP_H), G = mulberry(3);
  for (let j = 0; j < MAP_H; j++) for (let i = 0; i < MAP_W; i++) {
    const h = H(i, j), hx = H(i + 3, j) - h, hy = H(i, j + 3) - h, sea = h < 0.2, o = (j * MAP_W + i) * 4, fib = (G() - 0.5) * 9, edge = Math.min(i, j, MAP_W - i, MAP_H - j), burn = Math.max(0, 1 - edge / 90) ** 2 * 46, sh = Math.max(-26, Math.min(20, (-hx - hy * 1.2) * 420));
    const k = (h * 16) % 1, line = !sea && (k < 0.07 || k > 0.95) ? 13 : 0, lap = sea && ((0.2 - h) * 26) % 1 < 0.16 && h > 0.02 ? 16 : 0;
    img.data[o] = (sea ? 178 : 214) + sh + fib - burn - line - lap; img.data[o + 1] = (sea ? 176 : 199) + sh + fib - burn * 1.15 - line * 1.2 - lap; img.data[o + 2] = (sea ? 158 : 164) + sh * 0.9 + fib - burn * 1.3 - line * 1.5 - lap * 0.8; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0); x.lineCap = 'round'; const ink = (a: number) => `rgba(46,34,20,${a})`;
  // hachures down the steep sides
  x.lineWidth = 1; for (let i = 0; i < 9000; i++) { const a = R() * MAP_W, b = R() * MAP_H, h = H(a, b); if (h < 0.24) continue; const gx = H(a + 5, b) - H(a - 5, b), gy = H(a, b + 5) - H(a, b - 5), s = Math.hypot(gx, gy); if (s < 0.034) continue; const l = Math.min(13, s * 150); x.strokeStyle = ink(0.16 + Math.min(0.26, s * 3)); x.beginPath(); x.moveTo(a, b); x.lineTo(a - gx / s * l, b - gy / s * l); x.stroke(); }
  // the river, from the hills to the sea, twice inked
  const riv: [number, number][] = []; for (let i = 0; i <= 60; i++) { const t = i / 60; riv.push([80 + t * 1040 + Math.sin(t * 9) * 54, 330 + t * 470 + Math.sin(t * 15 + 1) * 34]); }
  const path = (P: [number, number][]) => { x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
  x.strokeStyle = ink(0.55); x.lineWidth = 9; path(riv); x.strokeStyle = '#b9b8a4'; x.lineWidth = 6; path(riv);
  // woods
  for (let k = 0; k < 26; k++) { const cx = 60 + R() * (MAP_W - 120), cy = 60 + R() * 640; for (let i = 0; i < 26; i++) { const a = cx + (R() + R() - 1) * 74, b = cy + (R() + R() - 1) * 40, h = H(a, b); if (h < 0.26 || riv.some(([p, q]) => Math.hypot(p - a, q - b) < 15)) continue; x.fillStyle = 'rgba(92,98,58,0.42)'; x.strokeStyle = ink(0.5); x.lineWidth = 1; x.beginPath(); x.arc(a, b, 4.6, Math.PI * 0.95, Math.PI * 2.05); x.quadraticCurveTo(a, b + 3, a - 4.6, b); x.fill(); x.stroke(); x.beginPath(); x.moveTo(a, b + 1); x.lineTo(a, b + 5); x.stroke(); } }
  // shell holes along the front, a faint survey grid, stains, folds
  for (let i = 0; i < 150; i++) { const a = R() * MAP_W, b = 420 + Math.sin(a * 0.006) * 120 + (R() - 0.5) * 120; if (H(a, b) < 0.24) continue; x.strokeStyle = ink(0.3); x.beginPath(); x.arc(a, b, 1.5 + R() * 3, 0, 5); x.stroke(); }
  x.strokeStyle = ink(0.08); x.lineWidth = 1; for (let a = 80; a < MAP_W; a += 80) { x.beginPath(); x.moveTo(a, 0); x.lineTo(a, MAP_H); x.stroke(); } for (let b = 80; b < MAP_H; b += 80) { x.beginPath(); x.moveTo(0, b); x.lineTo(MAP_W, b); x.stroke(); }
  for (const [a, b, r] of [[1330, 210, 74], [240, 690, 58]]) { x.strokeStyle = 'rgba(96,58,24,0.17)'; x.lineWidth = 7; x.beginPath(); x.arc(a, b, r, 0.3, 6.1); x.stroke(); x.fillStyle = 'rgba(96,58,24,0.05)'; x.fill(); }
  for (const a of [MAP_W / 3, MAP_W * 2 / 3]) { const g = x.createLinearGradient(a - 16, 0, a + 16, 0); g.addColorStop(0, 'rgba(60,40,20,0)'); g.addColorStop(0.48, 'rgba(60,40,20,0.2)'); g.addColorStop(0.52, 'rgba(255,244,214,0.3)'); g.addColorStop(1, 'rgba(255,244,214,0)'); x.fillStyle = g; x.fillRect(a - 16, 0, 32, MAP_H); }
  // names, in the surveyor's hand, and his compass
  x.fillStyle = ink(0.5); x.textAlign = 'center'; const name = (s: string, a: number, b: number, px: number, r = 0, sp = 6) => { x.save(); x.translate(a, b); x.rotate(r); x.font = `italic 600 ${px}px "Cormorant Garamond", Georgia, serif`; (x as unknown as { letterSpacing: string }).letterSpacing = sp + 'px'; x.fillText(s, 0, 0); x.restore(); };
  name('The Grey Shore', 700, 868, 34, 0, 9); name('Octopus Ridge', 420, 214, 26, -0.08); name('The Rustwater Flats', 800, 214, 22, 0.05); name('The Riveted Crown', 1180, 110, 30, 0, 10); name('The Free Columns', 330, 560, 26, -0.06, 8); name('river Wend', 560, 520, 18, 0.42, 3);
  x.save(); x.translate(1500, 800); x.strokeStyle = ink(0.6); x.lineWidth = 1.4; x.beginPath(); x.arc(0, 0, 34, 0, 6.3); x.stroke(); for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.fillStyle = ink(i % 2 ? 0.7 : 0.45); x.beginPath(); x.moveTo(0, -46); x.lineTo(7, -8); x.lineTo(0, 0); x.lineTo(-7, -8); x.fill(); } x.restore(); name('N', 1500, 744, 20, 0, 0);
  return c;
}
