// Who lives where: every ordinary house in the city, built from the one kind of house there is (look/build.ts, numbers in map.ts).
import { house as stand, type Site } from '../look/build';
import { moved } from '../own/move';
import { GROUND } from '../places';
import { KIT, roofOver } from './houses';
import { HOUSES } from './map';
import { KIND, type Glow } from './glow';
import { P, type Mason } from './mason';

export function town(S: Site) {
  for (const h of HOUSES) {
    if (h.id === 'archive' || h.id === 'tidewatch') { S.glow.wall(h.x0, h.x1, h.z0, h.z1, h.y + h.h); S.W.box((h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2, h.x1 - h.x0, h.z1 - h.z0, GROUND + h.y - 1, GROUND + h.y + h.h); }
    S.glow.cover(h.x0 - 0.3, h.x1 + 0.3, h.z0 - 0.3, h.z1 + 0.3, h.y + h.h - 0.5); if (!h.fl) continue;
    moved({ dx: 0, dz: 0, dy: h.y }, () => stand(S, h.flat ? { ...h, low: h.h } : h));
    if (!h.flat) S.W.box((h.x0 + h.x1) / 2, (h.z0 + h.z1) / 2, h.x1 - h.x0, h.z1 - h.z0, GROUND + h.h, 90, 'barrier'); // nobody gets onto a pitched roof
  }
  tidewatch(S.M, S.glow);
}
/** the old tower at the end of the quay, with fourteen marks on it */
function tidewatch(M: Mason, G: Glow) {
  const h = HOUSES.find((q) => q.id === 'tidewatch')!, cx = (h.x0 + h.x1) / 2, cz = (h.z0 + h.z1) / 2, w = h.x1 - h.x0, st = P('rubble', 0x6c716e); M.at(cx, cz); M.frame(cx, -3.4, cz, 0, () => { M.box(0, 0, 0, w + 0.3, 5, w + 0.3, P('block', 0x55595a), { b: 0.06 }).box(0, 5, 0, w, 11.4, w, st, { skip: 'b' }); for (const y of [8.6, 12.6]) M.box(0, y, 0, w + 0.16, 0.24, w + 0.16, KIT.STONE, { b: 0.04 }); for (const s of [-1, 1]) for (const c of [-1, 1]) for (let i = 0; i < 24; i++) M.box(s * (w / 2 - 0.12), 5 + i * 0.47, c * (w / 2 - 0.12), 0.4 + (i % 2) * 0.12, 0.45, 0.4 + ((i + 1) % 2) * 0.12, KIT.STONE, { b: 0.02, skip: 'b' }); });
  M.frame(h.x0, 0, cz, -Math.PI / 2, () => { M.sign(0, 4.6, 0.07, 0.7, 6.4, (g, W, H) => { g.fillStyle = '#d8ccb0'; g.fillRect(0, 0, W, H); g.fillStyle = '#2a221c'; g.textAlign = 'right'; for (let i = 0; i < 14; i++) { const y = H - ((i + 0.6) / 14) * H; g.fillRect(0, y, W * 0.4, 4); g.font = `700 ${H * 0.036}px Georgia`; g.fillText(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV'][i], W * 0.92, y + H * 0.012); } }, { px: 120 }); M.box(0, 9.6, 0.05, 2.1, 2.1, 0.14, KIT.STONE, { b: 0.04 }); M.sign(0, 10.65, 0.14, 1.8, 1.8, (g, W) => { g.clearRect(0, 0, W, W); g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(W / 2, W / 2, W / 2 - 2, 0, 7); g.fill(); g.fillStyle = '#1e1a18'; g.font = `700 ${W * 0.1}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 1; i <= 14; i++) { const a = (i / 14) * 6.283; g.fillText(String(i), W / 2 + Math.sin(a) * W * 0.4, W / 2 - Math.cos(a) * W * 0.4); } g.lineWidth = 7; g.beginPath(); g.moveTo(W / 2, W / 2); g.lineTo(W * 0.3, W * 0.36); g.moveTo(W / 2, W / 2); g.lineTo(W * 0.62, W * 0.2); g.stroke(); }, { px: 150, glow: 0.55 }); });
  roofOver(M, G, { x0: h.x0, x1: h.x1, z0: h.z0, z1: h.z1, y: 13, ridge: 'x', rise: 3.8, wall: st, wood: P('beam', 0x4a382c), roof: P('slate'), R: (() => { let i = 0; return () => [0.4, 0.2, 0.7][i++ % 3]; })(), faces: ['w', 's'], dormers: 0, stacks: 0, trim: P('paint', 0xd8cfbe), from: 0, gc: 0xffa552 }); G.add(h.x0 - 0.9, 2.8, cz + 0.6, KIND.flame, 1, 7);
}
