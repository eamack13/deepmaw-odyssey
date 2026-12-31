// What a working harbour has standing about in it: nets drying, a crane, pots, washing between the sheds, and a fire in a drum
// that nobody owns. All of it is taller than a barrel, because from eye level a floor with things lying on it is still a floor.
import * as THREE from 'three';
import type { CityWorld } from '../own/walk';
import { GROUND } from '../places';
import { KIND, type Glow } from './glow';
import { KIT, rng } from './houses';
import { boat } from './corners';
import { P, type Mason, type V3 } from './mason';

const WOOD = P('beam', 0x5a4638), PLK = P('plank', 0x7a6854), IRON = KIT.IRON, Y = -0.6;
/** a net hung over a rail to dry: it's drawn as string, so the lamps show through it */
function net(M: Mason, W: CityWorld, x: number, z: number, ry: number, w: number, c: number, seed: number) {
  const R = rng(seed), H = 2.55, str = P('plaster', c, { k: 0.4 }); M.at(x, z); M.frame(x, Y, z, ry, () => {
    for (const s of [-1, 0, 1]) { M.beam([s * w / 2, 0, -0.55], [s * w / 2, H + 0.25, 0.04], 0.1, 0.1, WOOD).beam([s * w / 2, 0, 0.55], [s * w / 2, H + 0.25, -0.04], 0.1, 0.1, WOOD); } M.beam([-w / 2 - 0.25, H, 0], [w / 2 + 0.25, H, 0], 0.09, 0.09, WOOD);
    const n = Math.round(w / 0.2), k = 9, at = (i: number, j: number, s: number): V3 => { const u = i / n, d = j / k, hang = 1.75 + 0.35 * Math.sin(u * 7 + seed + s) + 0.2 * Math.sin(u * 19); return [(u - 0.5) * w * (1 - d * 0.04), H + 0.05 - d * hang, s * (0.05 + d * 0.3 + 0.07 * Math.sin(u * 11 + d * 3 + seed))]; };
    for (const s of [-1, 1]) for (let i = 0; i <= n; i++) for (let j = 0; j < k; j++) { if (i < n) M.beam(at(i, j, s), at(i + 1, j + 1, s), 0.013, 0.013, str); if (i > 0) M.beam(at(i, j, s), at(i - 1, j + 1, s), 0.013, 0.013, str); }
    for (const s of [-1, 1]) for (let i = 0; i <= n; i += 2) { const p = at(i, k, s); M.ball(p[0], p[1], p[2], [0.06, 0.045, 0.06], P('plaster', R() > 0.75 ? 0xd8683a : 0xc8a468, { k: 0.4 }), 6); }
  }); W.turned(x, z, w + 0.2, 1.1, ry, GROUND + Y, GROUND + Y + 2.6);
}
/** crab pots: a half-round cage on a board */
const pot = (M: Mason, x: number, y: number, z: number, ry: number) => M.frame(x, y, z, ry, () => { M.box(0, 0, 0, 0.72, 0.05, 0.46, PLK); const q = P('plaster', 0x8a7a58, { k: 0.4 }); for (const a of [-0.33, 0, 0.33]) { const p: V3[] = []; for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI; p.push([a, 0.05 + Math.sin(t) * 0.36, Math.cos(t) * 0.21]); } M.tube(p, 0.016, WOOD, 5, 14); } for (let i = 1; i < 8; i++) { const t = (i / 8) * Math.PI; M.beam([-0.33, 0.05 + Math.sin(t) * 0.36, Math.cos(t) * 0.21], [0.33, 0.05 + Math.sin(t) * 0.36, Math.cos(t) * 0.21], 0.011, 0.011, q); } });

export function quayLife(M: Mason, G: Glow, W: CityWorld) {
  const g = GROUND + Y; net(M, W, -39.6, 32.6, 0.12, 4.2, 0x8a6a48, 3); net(M, W, -21.6, 32.7, -0.25, 3.4, 0x54706a, 8);
  // the crane: a post, a jib, a wheel to turn, and whatever it was lifting when they went home
  M.at(-35.2, 36.4); M.frame(-35.2, Y, 36.4, -0.45, () => { M.turn(0, 0, 0, [[0.62, 0], [0.62, 0.22], [0.5, 0.3]], P('block', 0x77736a), 18); M.beam([0, 0.3, 0], [0, 4.1, 0], 0.26, 0.26, WOOD); M.beam([0, 1.3, 0.1], [0, 4.5, 3.0], 0.18, 0.18, WOOD).beam([0, 3.95, 0], [0, 4.5, 3.0], 0.05, 0.05, IRON).beam([0, 3.95, 0], [0, 1.0, -1.1], 0.05, 0.05, IRON); M.box(0, 0.32, -0.9, 0.7, 0.7, 0.5, P('block', 0x6a665e), { b: 0.03 }); M.shape(new THREE.TorusGeometry(0.42, 0.035, 8, 24).rotateY(Math.PI / 2), IRON, new THREE.Matrix4().makeTranslation(0.24, 1.35, 0.1)); for (let i = 0; i < 4; i++) { const a = i * 0.785; M.beam([0.24, 1.35 - Math.sin(a) * 0.42, 0.1 - Math.cos(a) * 0.42], [0.24, 1.35 + Math.sin(a) * 0.42, 0.1 + Math.cos(a) * 0.42], 0.03, 0.03, IRON); } M.tube([[0, 4.46, 2.95], [0, 2.5, 2.95]], 0.02, IRON, 5); M.turn(0, 2.35, 2.95, [[0, 0], [0.09, 0.03], [0.09, 0.17], [0, 0.2]], IRON, 10); for (const s of [-1, 1]) M.beam([0, 2.36, 2.95], [s * 0.36, 1.9, 2.95], 0.018, 0.018, WOOD); M.prop('wooden_crate_01', 0, 1.42, 2.95, 0.2, 1.1); M.prop('Lantern_01', 0.17, 2.55, 0.42, 0, 1.4); M.ball(0.17, 2.73, 0.42, 0.055, P('plain', 0xffc070, { glow: 200 }), 8); });
  W.disc(-35.2, 36.4, 0.62, g, g + 4); G.add(-34.9, 2.4, 36.7, KIND.flame, 1.5, 8);
  // pots, stacked by somebody who has done it before
  M.at(-45.2, 31.6); for (let k = 0; k < 4; k++) for (let i = 0; i < 4 - k; i++) pot(M, -45.4 + (i + k * 0.5) * 0.8, Y + k * 0.41, 31.7 + (k % 2) * 0.05, 0.05 * ((i * 7 + k) % 3 - 1)); W.box(-44.2, 31.7, 3.2, 0.6, g, g + 1.6); for (let i = 0; i < 3; i++) pot(M, -26.4 + i * 0.78, Y, 35.6 + (i % 2) * 0.08, 0.3); W.box(-25.6, 35.65, 2.4, 0.6, g, g + 0.9);
  // a fire in a drum, two fish boxes to sit on, and a kettle that's always nearly ready
  M.at(-31.8, 34.6); M.turn(-31.8, g, 34.6, [[0.3, 0], [0.31, 0.03], [0.3, 0.3], [0.315, 0.32], [0.3, 0.34], [0.3, 0.7], [0.32, 0.73], [0.27, 0.73], [0.26, 0.5], [0, 0.5]], P('metal', 0x5a4438, { m: 0.4 }), 18); for (let i = 0; i < 7; i++) M.beam([-31.8 + Math.sin(i * 0.9) * 0.2, g + 0.52, 34.6 + Math.cos(i * 0.9) * 0.2], [-31.8 - Math.sin(i * 0.9) * 0.08, g + 0.86, 34.6 - Math.cos(i * 0.9) * 0.08], 0.06, 0.06, P('beam', 0x2a1c14)); for (let i = 0; i < 9; i++) M.ball(-31.8 + Math.sin(i * 2.4) * 0.15, g + 0.56 + (i % 3) * 0.03, 34.6 + Math.cos(i * 2.4) * 0.15, 0.07, P('plain', i % 2 ? 0xff7a24 : 0xff4a14, { glow: 90 }), 6); W.disc(-31.8, 34.6, 0.34, g, g + 1); G.add(-31.8, 1.0 + Y + 0.4, 34.6, 0xff8a3a, 2.4, 9); M.prop('wooden_crate_01', -32.9, g, 34.1, 0.9, 1).prop('wooden_crate_01', -31.5, g, 35.9, 0.1, 1).prop('brass_pot_01', -32.85, g + 0.36, 34.15, 0.6, 1);
  // washing, out in the rain between the sheds and the crane's lamp post. It has been out since it was dry
  M.at(-38, 28.6); const a: V3 = [-43, g + 3.35, 27.25], b: V3 = [-34.6, g + 3.1, 28.9]; M.beam([b[0], g, b[2]], [b[0], g + 3.25, b[2]], 0.1, 0.1, WOOD); W.disc(b[0], b[2], 0.12, g, g + 3); const line = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 0.5 * 4 * t * (1 - t) * 0.6, a[2] + (b[2] - a[2]) * t]; M.tube([0, 0.25, 0.5, 0.75, 1].map(line), 0.012, WOOD, 4, 20);
  const C = [0xd8d0bc, 0x9a4a3a, 0x3f5f74, 0xd8b25a, 0xc8c4b4, 0x5a6a4a]; for (let i = 0; i < 9; i++) { const t0 = 0.08 + i * 0.1, w = [0.055, 0.07, 0.045][i % 3], h = [0.75, 0.55, 0.95][(i * 2) % 3], q = P('plaster', C[(i * 5) % 6], { k: 0.4 }), p = line(t0), r = line(t0 + w); for (let k = 0; k < 4; k++) { const s = (n: number) => Math.sin(n * 1.3 + i) * 0.05 * n; const A: V3 = [p[0], p[1] - (h * k) / 4, p[2] + s(k)], B: V3 = [r[0], r[1] - (h * k) / 4, r[2] + s(k)], D: V3 = [r[0], r[1] - (h * (k + 1)) / 4, r[2] + s(k + 1)], E: V3 = [p[0], p[1] - (h * (k + 1)) / 4, p[2] + s(k + 1)]; M.face([E, D, B, A], q).face([A, B, D, E], q); } }
  // a small boat hauled out, the right way up, full of rain
  M.at(-17.4, 32.4); M.push(new THREE.Matrix4().makeRotationY(-0.5).setPosition(-17.4, g + 0.12, 32.6)); boat(M, 3.2, 0x8a4a34); M.pop(); for (const s of [-0.8, 0.8]) M.box(-17.4 + s * 0.88, g, 32.6 + s * 0.48, 0.24, 0.16, 1.1, WOOD, { b: 0.02 }); W.turned(-17.4, 32.6, 3.3, 1.3, -0.5, g, g + 1);
  // and light enough to see it by
  G.add(-39.6, 1.5, 34, KIND.sea, 1.5, 8).add(-43.4, 1.7, 29.4, KIND.flame, 1.4, 7).add(-22, 1.5, 34.2, KIND.sea, 1.4, 8).add(-37.5, 1.6, 29.4, KIND.flame, 1.3, 7);
}
