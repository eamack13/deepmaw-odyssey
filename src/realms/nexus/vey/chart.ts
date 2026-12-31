// The map in his pocket: Vey as somebody drew it, in ink, on paper that's been wet more than once. Tab opens it. Anywhere he has
// been can be clicked, and so can any world whose door is open, so nothing in the city has to be walked twice.
import { CREAM, GOLDEN, SOFT, type Skinned } from './skin';
import { FONT_G } from '../ui';
import { BRIDGES, GROUNDS, HOUSES, LINE, RILL, RILL2, SQUARE, STAIRS, placeAt, type P2 } from './map';

/** somewhere he can be put down: where, facing which way, and what it's called on the map (and where the name goes) */
export interface Spot2 { id: string; name: string; at: [number, number, number]; tag: [number, number]; from: string[] }
const PI = Math.PI;
export const PLACES: Spot2[] = [
  { id: 'tower', name: 'The Lighthouse', at: [1.4, 10.6, PI], tag: [0, 8.6], from: ['square'] }, { id: 'square', name: 'Lamp Square', at: [0.6, 23, PI], tag: [2, 21.4], from: ['square', 'steps'] }, { id: 'inn', name: 'The Eighth Step', at: [-18.6, 18.4, -PI / 2], tag: [-25.4, 18.8], from: ['inn'] },
  { id: 'market', name: 'The Market', at: [21.9, 8.8, PI / 2], tag: [34, 6.4], from: ['market'] }, { id: 'quay', name: 'Studio Row', at: [22, -9.6, PI / 2], tag: [34, -10.4], from: ['row'] }, { id: 'bureau', name: 'The Bureau', at: [30, -18.9, PI], tag: [31, -29], from: ['bureau'] },
  { id: 'lane', name: 'Lantern Lane', at: [-20.6, 10.6, -PI / 2], tag: [-29, 9.6], from: ['lane'] }, { id: 'well', name: 'The Well', at: [-24.6, -8.6, -1.2], tag: [-26.6, -9.4], from: ['lane'] }, { id: 'terrace', name: 'The Archive', at: [-27.6, -20, -PI / 2], tag: [-36, -20], from: ['terrace', 'archive'] },
  { id: 'observatory', name: 'The Observatory', at: [-7.6, -24.6, PI], tag: [-8.4, -32.2], from: ['observatory'] }, { id: 'harbour', name: 'The Harbour', at: [-27, 30.2, -PI / 2], tag: [-29, 31.4], from: ['harbour', 'pier'] },
];
/** the place he's standing in just now, as a flag to keep */
export const beenKey = (x: number, z: number) => { const p = placeAt(x, z), q = PLACES.find((k) => k.from.includes(p)); if (!q) return ''; if (p === 'lane') return x > -33 && z < -2 ? 'vey_well' : 'vey_lane'; return 'vey_' + q.id; };
export const been = (flags: Record<string, unknown>, id: string) => id === 'tower' || id === 'square' || !!flags['vey_' + id];

export interface Door { spot: string; name: string; x: number; z: number; open: boolean; /** what it's waiting for */ wait: string; mark: string }
const X0 = -52, X1 = 61, Z0 = -42, Z1 = 48;
let sheet: HTMLCanvasElement | null = null, sheetW = 0;
const INK = '#3a2c1c';
/** the drawing itself, once: water, stone, steps, roofs, and the tower in the middle */
function paper(W: number, H: number): HTMLCanvasElement {
  if (sheet && sheetW === W) return sheet; const k = 2, c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const g = c.getContext('2d')!; g.scale(k, k); sheet = c; sheetW = W;
  const s = Math.min(W / (X1 - X0), H / (Z1 - Z0)), X = (x: number) => (x - X0) * s, Y = (z: number) => (z - Z0) * s; let r = 11; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const wob = (p: P2[], j = 0.7) => { g.beginPath(); p.forEach(([x, z], i) => { const [a, b] = p[(i + 1) % p.length], n = Math.max(1, Math.round(Math.hypot(a - x, b - z) / 3)); for (let q = 0; q < n; q++) { const X1 = X(x + ((a - x) * q) / n) + (R() - 0.5) * j, Y1 = Y(z + ((b - z) * q) / n) + (R() - 0.5) * j; if (!i && !q) g.moveTo(X1, Y1); else g.lineTo(X1, Y1); } }); g.closePath(); };
  // the paper
  g.fillStyle = '#d9c79c'; g.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { const x = R() * W, y = R() * H, q = 30 + R() * 130, a = g.createRadialGradient(x, y, q * 0.5, x, y, q); a.addColorStop(0, `rgba(120,84,40,${0.02 + R() * 0.03})`); a.addColorStop(0.93, `rgba(120,84,40,${0.03 + R() * 0.05})`); a.addColorStop(1, 'rgba(120,84,40,0)'); g.fillStyle = a; g.fillRect(0, 0, W, H); }
  // water: short strokes, thick near the shore the way engravers do it
  g.strokeStyle = 'rgba(52,84,92,0.34)'; g.lineWidth = 0.8; for (let y = 5; y < H; y += 6.5) for (let x = -10 + R() * 14; x < W; ) { const w = 9 + R() * 26; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 4, y - 1.6, x + w / 2, y); g.quadraticCurveTo(x + (w * 3) / 4, y + 1.6, x + w, y); g.stroke(); x += w + 8 + R() * 40; }
  const lands = GROUNDS.filter((q) => q.id !== 'square'); for (const [w, a] of [[15, 0.1], [9, 0.13], [4.5, 0.2]]) { g.lineJoin = 'round'; g.lineWidth = w; g.strokeStyle = `rgba(52,84,92,${a})`; for (const q of lands) { wob(q.poly, 0); g.stroke(); } wob(SQUARE, 0); g.stroke(); }
  for (const q of [...lands, { poly: SQUARE }]) { wob(q.poly, 0); g.fillStyle = '#ecdfbb'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(); } for (const q of [...lands, { poly: SQUARE }]) { wob(q.poly, 0); g.fillStyle = '#ecdfbb'; g.fill(); } // (the seams between places go, the shore stays)
  g.strokeStyle = 'rgba(58,44,28,0.2)'; g.lineWidth = 0.6; for (let i = 0; i < 130; i++) { const x = -14 + R() * 28, z = -12 + R() * 39; if (Math.hypot(x, z) < 7 || placeAt(x, z) !== 'square') continue; g.beginPath(); g.moveTo(X(x), Y(z)); g.lineTo(X(x + 0.9), Y(z)); g.lineTo(X(x + 0.9), Y(z + 0.5)); g.stroke(); }
  // steps
  for (const t of [...STAIRS.map((t) => ({ ...t, n: Math.min(t.n, 12) })), { x0: -4, x1: 4, z0: 27, z1: 34, up: 'n', n: 8 }]) { g.fillStyle = '#ecdfbb'; g.fillRect(X(t.x0), Y(t.z0), (t.x1 - t.x0) * s, (t.z1 - t.z0) * s); g.strokeStyle = 'rgba(58,44,28,0.75)'; g.lineWidth = 0.8; for (let i = 0; i <= t.n; i++) { g.beginPath(); if (t.up === 'n' || t.up === 's') { const y = Y(t.z0 + ((t.z1 - t.z0) * i) / t.n); g.moveTo(X(t.x0), y); g.lineTo(X(t.x1), y); } else { const x = X(t.x0 + ((t.x1 - t.x0) * i) / t.n); g.moveTo(x, Y(t.z0)); g.lineTo(x, Y(t.z1)); } g.stroke(); } }
  // the bridges, each a hump with a rail either side
  for (const b of BRIDGES) { const L = b.span + 1.6, w = b.ns ? b.wide : L, h = b.ns ? L : b.wide, a = X(b.x - w / 2), e = Y(b.z - h / 2); g.fillStyle = '#e4d3a8'; g.fillRect(a, e, w * s, h * s); g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); if (b.ns) { g.moveTo(a, e); g.lineTo(a, e + h * s); g.moveTo(a + w * s, e); g.lineTo(a + w * s, e + h * s); } else { g.moveTo(a, e); g.lineTo(a + w * s, e); g.moveTo(a, e + h * s); g.lineTo(a + w * s, e + h * s); } g.stroke(); g.strokeStyle = 'rgba(58,44,28,0.35)'; g.lineWidth = 0.7; for (let i = 1; i < 7; i++) { g.beginPath(); if (b.ns) { g.moveTo(a, e + (h * s * i) / 7); g.lineTo(a + w * s, e + (h * s * i) / 7); } else { g.moveTo(a + (w * s * i) / 7, e); g.lineTo(a + (w * s * i) / 7, e + h * s); } g.stroke(); } }
  // the Rill, and the brass line
  const run = (p: P2[], col: string, w: number, dash: number[] = []) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(X(x), Y(z)) : g.moveTo(X(x), Y(z)))); g.stroke(); g.setLineDash([]); }; run(RILL, 'rgba(48,96,112,0.7)', 2); run(RILL2, 'rgba(48,96,112,0.7)', 2); run(LINE, 'rgba(160,110,30,0.75)', 1.4, [5, 3]);
  // roofs, each with its ridge and a side in shade
  const roof = (x0: number, z0: number, x1: number, z1: number, col: string) => { const a = X(x0), b = Y(z0), w = (x1 - x0) * s, h = (z1 - z0) * s; g.fillStyle = 'rgba(58,44,28,0.28)'; g.fillRect(a + 2.5, b + 2.5, w, h); g.fillStyle = col; g.fillRect(a, b, w, h); const wide = w >= h; g.save(); g.beginPath(); if (wide) g.rect(a, b + h / 2, w, h / 2); else g.rect(a + w / 2, b, w / 2, h); g.clip(); g.strokeStyle = 'rgba(58,44,28,0.38)'; g.lineWidth = 0.7; for (let q = -h; q < w + h; q += 2.6) { g.beginPath(); g.moveTo(a + q, b); g.lineTo(a + q + h * 0.4, b + h); g.stroke(); } g.restore(); g.strokeStyle = INK; g.lineWidth = 1.1; g.strokeRect(a, b, w, h); g.lineWidth = 0.8; g.beginPath(); if (wide) { g.moveTo(a + 2, b + h / 2); g.lineTo(a + w - 2, b + h / 2); } else { g.moveTo(a + w / 2, b + 2); g.lineTo(a + w / 2, b + h - 2); } g.stroke(); };
  for (const q of HOUSES) roof(q.x0, q.z0, q.x1, q.z1, q.id === 'inn' ? '#c9764a' : q.id === 'archive' ? '#a99a80' : /^(row|post)/.test(q.id) ? '#c7a070' : /^shed/.test(q.id) ? '#9aa890' : '#bfa27c'); roof(7.3, -7, 14, -1, '#b98a96'); roof(14, -38, 48, -20, '#a3a89a'); g.strokeStyle = 'rgba(58,44,28,0.5)'; for (let i = 0; i < 9; i++) { g.strokeRect(X(16 + i * 3.4), Y(-36.4), 2.4 * s, 1.1 * s); g.strokeRect(X(16 + i * 3.4), Y(-23.2), 2.4 * s, 1.1 * s); }
  // the fountain, the Well, the wheel, the green dome
  const ring = (x: number, z: number, q: number, col: string, w = 1.1) => { g.beginPath(); g.arc(X(x), Y(z), q * s, 0, 7); g.fillStyle = col; g.fill(); g.strokeStyle = INK; g.lineWidth = w; g.stroke(); }; ring(-6, 17, 3, '#8fb0ae'); ring(-6, 17, 1.2, '#dba83e'); ring(-27.3, -6.6, 1.3, '#4d8f7e'); ring(-8.6, -31.3, 2.6, '#7fa07a'); ring(50.2, 17.8, 3.6, 'rgba(0,0,0,0)', 1.4); for (let i = 0; i < 8; i++) run([[50.2, 17.8], [50.2 + Math.cos(i * 0.785) * 3.6, 17.8 + Math.sin(i * 0.785) * 3.6]], INK, 0.8);
  // the tower: rays first
  g.strokeStyle = 'rgba(190,130,30,0.55)'; for (let i = 0; i < 28; i++) { const a = (i / 28) * PI * 2, l = i % 2 ? 9.2 : 7.8; g.lineWidth = 1.1; g.beginPath(); g.moveTo(X(Math.cos(a) * 6.6), Y(Math.sin(a) * 6.6)); g.lineTo(X(Math.cos(a) * l), Y(Math.sin(a) * l)); g.stroke(); } ring(0, 0, 5.5, '#f6ecce', 2); ring(0, 0, 3.7, '#ecd89a'); ring(0, 0, 1.6, '#fff6d8');
  // the edge of the paper
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.66); v.addColorStop(0, 'rgba(70,40,14,0)'); v.addColorStop(1, 'rgba(70,40,14,0.42)'); g.fillStyle = v; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(58,44,28,0.7)'; g.lineWidth = 1.2; g.strokeRect(7, 7, W - 14, H - 14); g.lineWidth = 0.6; g.strokeRect(10.5, 10.5, W - 21, H - 21);
  g.save(); g.translate(X(54), Y(40)); g.fillStyle = INK; for (let i = 0; i < 4; i++) { g.rotate(PI / 2); g.beginPath(); g.moveTo(0, -21); g.lineTo(3.4, -3.4); g.lineTo(0, 0); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, -21); g.lineTo(-3.4, -3.4); g.lineTo(0, 0); g.closePath(); g.lineWidth = 0.8; g.stroke(); } g.font = `700 14px ${FONT_G}`; g.textAlign = 'center'; g.fillText('N', 0, -25); g.restore();
  return c;
}

/** draws the map; says what was clicked: a place, or a door */
export function chart(D: Skinned, r: { x: number; y: number; w: number; h: number }, o: { me: [number, number, number]; wren: [number, number] | null; goal: [number, number] | null; flags: Record<string, unknown>; doors: Door[]; t: number }): { place?: Spot2; door?: Door } | null {
  const ctx = D.ctx, side = 272, W = r.w - 48 - side - 16, H = r.h - 88 - 56, x0 = r.x + 24, y0 = r.y + 80, s = Math.min(W / (X1 - X0), H / (Z1 - Z0)), X = (x: number) => x0 + (x - X0) * s, Y = (z: number) => y0 + (z - Z0) * s, I = D.Input; let out: { place?: Spot2; door?: Door } | null = null;
  ctx.drawImage(paper(Math.round(W), Math.round(H)), x0, y0, W, H);
  // what the doors look like from here: lit, or not yet
  for (const d of o.doors) { const a = X(d.x), b = Y(d.z); if (d.open) D.ui.glow(a, b, 15, '#ffb43a', 0.75); ctx.beginPath(); ctx.arc(a, b, 5.2, 0, 7); ctx.fillStyle = d.open ? '#ffe08a' : '#6e6250'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke(); }
  let tip = '';
  for (const p of PLACES) {
    const ok = been(o.flags, p.id); ctx.font = `italic 700 18px ${FONT_G}`; const w = Math.max(64, ctx.measureText(p.name).width + 18), a = Math.max(x0 + 12, Math.min(x0 + W - w - 12, X(p.tag[0]) - w / 2)), b = Y(p.tag[1]) - 13, q = { x: a, y: b, w, h: 26 }, i = D.nav.list.length; if (ok) D.nav.list.push(q);
    const hot = ok && ((I.mx > a && I.mx < a + w && I.my > b && I.my < b + 26) || (D.nav.on && D.nav.at === i)); D.ui.rr(a, b, w, 26, 4); ctx.fillStyle = hot ? '#3a2c1c' : ok ? 'rgba(246,236,206,0.93)' : 'rgba(228,214,176,0.8)'; ctx.fill(); if (ok) { ctx.strokeStyle = 'rgba(58,44,28,0.8)'; ctx.lineWidth = hot ? 2 : 1.1; ctx.stroke(); }
    D.ui.txt(ok ? p.name : '?', a + w / 2, b + 14, 18, hot ? '#ffe9b0' : ok ? INK : 'rgba(58,44,28,0.7)', 'center', FONT_G, 700); if (hot) tip = p.name;
    if (ok && (D.clickIn(a, b, w, 26) || (D.nav.on && D.nav.press && D.nav.at === i))) { D.nav.press = false; out = { place: p }; }
  }
  if (o.goal) { const a = X(o.goal[0]), b = Y(o.goal[1]), k = 1 + Math.sin(o.t * 3) * 0.12; ctx.strokeStyle = '#b8321e'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(a, b, 11 * k, 0, 7); ctx.stroke(); }
  { const a = X(o.me[0]), b = Y(o.me[1]), h = o.me[2]; ctx.save(); ctx.translate(a, b); ctx.rotate(PI - h); ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fillStyle = '#b8321e'; ctx.fill(); ctx.strokeStyle = '#fff2d0'; ctx.lineWidth = 1.6; ctx.stroke(); ctx.restore(); }
  const cx = x0 + W + 16; D.ui.txt('Doors to other worlds', cx, y0 + 8, 18, CREAM, 'left', FONT_G, 700); const rh = Math.min(48, (H - 28) / o.doors.length); o.doors.forEach((d, i) => { if (D.ui.button(cx, y0 + 26 + i * rh, side, rh - 7, d.name, { disabled: !d.open, size: 16, left: true, note: d.open ? d.mark : d.wait })) out = { door: d }; });
  D.ui.txt(tip ? `Click to go to ${tip.replace(/^The /, 'the ')}` : 'Click a name to go there. The red arrow is you.', x0, y0 + H + 30, 16, tip ? GOLDEN : SOFT); return out;
}
