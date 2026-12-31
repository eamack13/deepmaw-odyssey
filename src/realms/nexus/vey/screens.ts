// The few things on the screen while he walks, the menu, and the Lamp Room. (The map is in chart.ts.)
import type { GameState } from '../../../state/gamestate';
import { FONT_G, gothicPanel } from '../ui';
import { ROMAN } from '../draw';
import { CREAM, GOLDEN, GREEN, SOFT, type Rect, type Skinned } from './skin';

/** fourteen lamps, a button, and nothing else */
export function hud(D: Skinned, lit: number, key: string): boolean {
  const ctx = D.ctx, V = D.V, w = 344, x = V.w / 2 - w / 2; gothicPanel(D, x, 12, w, 40, 0.86);
  for (let i = 0; i < 14; i++) { const a = x + 29 + i * 22, on = i < lit; if (on) D.ui.glow(a, 32, 15, '#fff1c8', 0.8); ctx.beginPath(); ctx.moveTo(a, 24); ctx.lineTo(a + 5, 32); ctx.lineTo(a, 40); ctx.lineTo(a - 5, 32); ctx.closePath(); ctx.fillStyle = on ? '#fff3cc' : 'rgba(241,230,208,0.12)'; ctx.fill(); ctx.strokeStyle = on ? '#ffe9a8' : i === 13 ? 'rgba(255,110,124,0.75)' : 'rgba(241,230,208,0.5)'; ctx.lineWidth = 1.1; ctx.stroke(); }
  return D.ui.button(V.w - 136, 12, 120, 40, `Menu  ·  ${key}`, { size: 16 });
}
/** one line on a solid plate, for as long as it takes to read */
export function plate(D: Skinned, text: string, y: number, a: number, col = GOLDEN) { if (a <= 0) return; const ctx = D.ctx; ctx.font = `500 16px ${D.util.FONT_U}`; const w = Math.min(D.V.w - 40, ctx.measureText(text).width + 48), x = D.V.w / 2 - w / 2; ctx.save(); ctx.globalAlpha = a; gothicPanel(D, x, y, w, 40, 0.95); D.ui.txt(text, D.V.w / 2, y + 21, 16, col, 'center', undefined, 500, a); ctx.restore(); }

export interface Row { label: string; go: () => void; off?: boolean; note?: string }
/** the title of a panel, and its way out: always the same corner */
export function head(D: Skinned, r: Rect, title: string, back: boolean): boolean { D.ui.txt(title, r.x + 32, r.y + 44, 34, CREAM, 'left', FONT_G, 700); return D.ui.button(r.x + r.w - 128, r.y + 24, 104, 40, back ? 'Back' : 'Close', { size: 16 }); }
export function menu(D: Skinned, r: Rect, o: { left: Row[]; mid: Row[]; errand: string; sub: string; people: { name: string; how: string; col: string }[]; help: string[] }) {
  const gap = 24, cw = Math.floor((r.w - 64 - gap * 2) / 3), y0 = r.y + 88, step = 48; [o.left, o.mid].forEach((L, c) => L.forEach((q, i) => { if (D.ui.button(r.x + 32 + c * (cw + gap), y0 + i * step, cw, 40, q.label, { primary: c === 0 && i === 0, disabled: q.off, left: true, note: q.note })) q.go(); }));
  const x = r.x + 32 + 2 * (cw + gap); let y = y0 + 12; D.ui.txt('Now', x, y, 18, CREAM, 'left', FONT_G, 700); y = D.ui.wrap(o.errand, x, y + 28, cw, 16, GOLDEN, 1.4, 'left', 500); y = D.ui.wrap(o.sub, x, y + 4, cw, 14, SOFT, 1.45) + 16;
  if (o.people.length) { D.ui.txt('People', x, y, 18, CREAM, 'left', FONT_G, 700); y += 28; for (const p of o.people) { if (y > r.y + r.h - 92) break; D.fit(p.name, x, y, cw * 0.56, 16, p.col, FONT_G, 700); D.fit(p.how, x + cw, y, cw * 0.42, 14, SOFT, undefined, 400, 'right'); y += 25; } }
  o.help.forEach((h, i) => D.ui.txt(h, r.x + 32, r.y + r.h - 52 + i * 24, 14, SOFT));
}

export interface LampView { lit: number; /** what to do next, in one sentence */ next: string; /** and a second, smaller one */ why: string; have?: number; need?: number; button: string; ready: boolean; go: () => void }
/** the Lamp Room answers one question: what do I do next? */
export function lampRoom(D: Skinned, r: Rect, o: LampView) {
  const ctx = D.ctx, x = r.x + 32, w = r.w - 64, cx = r.x + r.w / 2, R = Math.min(112, w * 0.28), cy = r.y + 92 + R + 24;
  D.ui.glow(cx, cy, R * 1.5, '#fff1c8', 0.08 + o.lit * 0.025);
  for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + (i / 14) * Math.PI * 2, lx = cx + Math.cos(a) * R, ly = cy + Math.sin(a) * R, on = i < o.lit, nx = i === o.lit && i < 13; if (on) D.ui.glow(lx, ly, 27, '#fff1c8', 0.9); ctx.beginPath(); ctx.arc(lx, ly, on ? 8 : 7, 0, 7); ctx.fillStyle = on ? '#fff6d8' : 'rgba(241,230,208,0.12)'; ctx.fill(); ctx.strokeStyle = nx ? GOLDEN : i === 13 ? 'rgba(255,110,124,0.8)' : 'rgba(241,230,208,0.45)'; ctx.lineWidth = nx ? 2.4 : 1.2; ctx.stroke(); D.ui.txt(ROMAN[i + 1], cx + Math.cos(a) * (R + 22), cy + Math.sin(a) * (R + 22), 14, on || nx ? CREAM : 'rgba(241,230,208,0.55)', 'center', FONT_G, 700); }
  D.ui.txt(String(o.lit), cx, cy - 8, 34, CREAM, 'center', FONT_G, 700); D.ui.txt('of fourteen', cx, cy + 20, 14, SOFT, 'center');
  let y = cy + R + 68; ctx.font = `500 22px ${D.util.FONT_U}`; y = D.ui.wrap(o.next, x, y, w, 22, CREAM, 1.35, 'left', 500) + 2;
  if (o.need !== undefined) { const k = Math.min(1, (o.have ?? 0) / Math.max(1, o.need)); D.ui.rr(x, y, w, 12, 6); ctx.fillStyle = 'rgba(241,230,208,0.14)'; ctx.fill(); if (k > 0.02) { D.ui.rr(x, y, Math.max(12, w * k), 12, 6); ctx.fillStyle = o.ready ? GREEN : '#ffe28a'; ctx.fill(); } y += 32; D.ui.txt(`${Math.floor((o.have ?? 0) * 10) / 10} of ${o.need} Light`, x, y, 14, SOFT); y += 28; }
  D.ui.wrap(o.why, x, y, w, 16, SOFT, 1.45); if (D.ui.button(x, r.y + r.h - 76, w, 48, o.button, { primary: true, size: 18 })) o.go();
}
export const lampsOf = (s: GameState) => s.odyssey.lampsLit;
