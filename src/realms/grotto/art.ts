// The Still Grotto's art: soft, round, bioluminescent. Turtles are drawn here: the Gardener, you, and the small ones.
import type { DeepAPI } from '../deep/types';

const TAU = Math.PI * 2;

/** A small ancient turtle-like creature. Feet at (0,0), facing right, ~70px long at scale 1. form 0..5 adds moss, a lantern, a reef, age. */
export function drawTurtle(D: DeepAPI, x: number, y: number, o: { t: number; scale?: number; face?: number; form?: number; gardener?: boolean; talk?: number; bob?: number }) {
  const ctx = D.ctx, s = o.scale ?? 1, f = o.form ?? 0, t = o.t;
  ctx.save(); ctx.translate(x, y - (o.bob ?? 0)); ctx.scale((o.face ?? 1) * s, s);
  const shell = o.gardener ? '#5a6a4a' : ['#7ad0b8', '#5ab89a', '#4a9a7a', '#3a8a7a', '#4a7a8a', '#6a6a5a'][f];
  const skin = o.gardener ? '#a8b89a' : '#bfe8d8';
  // legs
  ctx.fillStyle = skin;
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * 18, -6, 8, 6, 0, 0, TAU); ctx.fill(); }
  // head and neck (stretches a little while talking, like an old turtle making a point)
  const neck = 4 + (o.talk ? Math.abs(Math.sin(t * 10)) * 3 : Math.sin(t * 0.8) * 1.5);
  ctx.beginPath(); ctx.ellipse(28 + neck, -20, 11, 9, -0.1, 0, TAU); ctx.fill();
  ctx.fillRect(16, -24, 12 + neck, 10);
  const blink = (t + x * 0.1) % 5 < 0.15;
  ctx.fillStyle = '#10201c';
  if (blink) ctx.fillRect(31 + neck, -23, 5, 1.4); else { ctx.beginPath(); ctx.arc(33 + neck, -22, 2.2, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(34 + neck, -23, 0.8, 0, TAU); ctx.fill(); }
  ctx.strokeStyle = 'rgba(16,32,28,0.6)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(35 + neck, -17, 3, 0.2, 1.4); ctx.stroke();
  if (o.gardener) { // a long white beard of moss, spectacles of sea-glass
    ctx.fillStyle = '#e8f0e0'; ctx.beginPath(); ctx.moveTo(30 + neck, -14); ctx.quadraticCurveTo(36 + neck, 4 + Math.sin(t) * 2, 26 + neck, 8); ctx.quadraticCurveTo(28 + neck, -6, 24 + neck, -14); ctx.fill();
    ctx.strokeStyle = '#9fe0d0'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(33 + neck, -22, 4, 0, TAU); ctx.stroke();
  }
  // shell: a dome with plates
  const g = ctx.createRadialGradient(-4, -30, 4, 0, -18, 34); g.addColorStop(0, D.util.mix(shell, '#ffffff', 0.25)); g.addColorStop(1, shell);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, -16, 30, 22, 0, Math.PI, TAU); ctx.lineTo(30, -12); ctx.quadraticCurveTo(0, -4, -30, -12); ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,25,0.35)'; ctx.lineWidth = 1.5;
  for (const [px, py, r] of [[0, -26, 8], [-15, -20, 6], [15, -20, 6]] as [number, number, number][]) { ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.stroke(); }
  // the evolution, worn on the back
  if (f >= 2 || o.gardener) { ctx.fillStyle = 'rgba(140,220,120,0.9)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-22 + i * 5.5, -34 + Math.abs(i - 4) * 2.4, 3.2, 0, TAU); ctx.fill(); } }
  if (f >= 2) for (let i = 0; i < 3; i++) D.ui.glow(-12 + i * 12, -38, 6, '#c8ffb0', 0.6 + 0.3 * Math.sin(t * 3 + i));
  if (f >= 3) { ctx.strokeStyle = '#3a5a4a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(30 + neck, -28); ctx.quadraticCurveTo(44 + neck, -48, 52 + neck, -36); ctx.stroke(); D.ui.glow(52 + neck, -34, 14, '#9ff8ff', 0.9); ctx.fillStyle = '#e8ffff'; ctx.beginPath(); ctx.arc(52 + neck, -34, 3, 0, TAU); ctx.fill(); }
  if (f >= 4) { const cols = ['#ff8aa8', '#ffb36a', '#c8a8ff']; for (let i = 0; i < 5; i++) { ctx.strokeStyle = cols[i % 3]; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-14 + i * 7, -36); ctx.lineTo(-16 + i * 7, -46 - (i % 2) * 6); ctx.stroke(); } }
  if (f >= 5) { ctx.fillStyle = 'rgba(255,241,200,0.8)'; for (let i = 0; i < 6; i++) { const a = t * 0.6 + i; ctx.beginPath(); ctx.arc(Math.cos(a) * 34, -24 + Math.sin(a) * 12, 1.6, 0, TAU); ctx.fill(); } }
  ctx.restore();
}

/** The pearl bed: a giant clam holding a glowing pearl. `squash` 0..1 bounces it when clicked. */
export function drawPearlBed(D: DeepAPI, x: number, y: number, r: number, t: number, squash: number, frenzy: boolean) {
  const ctx = D.ctx;
  const k = 1 + squash * 0.12, open = 0.5 + 0.08 * Math.sin(t * 1.2) + squash * 0.15;
  D.ui.glow(x, y - r * 0.4, r * (2.4 + squash), frenzy ? '#ffe27a' : '#9ff8e8', 0.55 + squash * 0.3);
  ctx.save(); ctx.translate(x, y); ctx.scale(k, 2 - k);
  // lower shell
  ctx.fillStyle = D.ui.grad(0, -r * 0.2, 0, r * 0.5, [[0, '#b8e8e0'], [1, '#4a8a8a']]) as unknown as string;
  ctx.beginPath(); ctx.ellipse(0, 0, r * 1.25, r * 0.5, 0, 0, Math.PI); ctx.lineTo(-r * 1.25, 0); ctx.fill();
  ctx.strokeStyle = 'rgba(20,60,60,0.35)'; ctx.lineWidth = 2;
  for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(0, r * 0.4); ctx.lineTo(i * r * 0.28, r * 0.02); ctx.stroke(); }
  // the pearl
  const pr = r * 0.48;
  const pg = ctx.createRadialGradient(-pr * 0.35, -pr * 0.9, pr * 0.1, 0, -pr * 0.55, pr);
  pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.5, frenzy ? '#ffe9a0' : '#e8fff8'); pg.addColorStop(1, frenzy ? '#e8b84a' : '#8ad8d0');
  ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, -pr * 0.55, pr, 0, TAU); ctx.fill();
  // upper shell, hinged at the back
  ctx.save(); ctx.translate(0, -r * 0.05); ctx.rotate(-open * 0.9);
  ctx.fillStyle = D.ui.grad(0, -r, 0, 0, [[0, '#d8fff4'], [1, '#6ab8b0']]) as unknown as string;
  ctx.beginPath(); ctx.ellipse(-r * 0.2, 0, r * 1.2, r * 0.55, 0, Math.PI, TAU); ctx.fill();
  ctx.restore();
  ctx.restore();
}
