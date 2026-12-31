// What collects along the edge of water: moored boats, striped posts, washing nobody takes in, a ladder, a net; and what collects
// along the edge of people: horns, clocks that disagree, notices, a window that is shut, and pipes carrying everybody's papers home.
import * as THREE from 'three';
import * as B from '../look/build';
import { LINEN, painted, STONE, WATER, WOOD } from '../look/draw';
import { C } from '../look/palette';
import { GROUND } from '../places';

const PI = Math.PI;
/** boats that stay where they're tied: x, z, which way they point, and whether somebody is selling something out of it */
const TIED: [number, number, number, boolean?][] = [[15, -3.4, 0.03], [20.05, -6.2, 0.05], [14.95, 18.6, -0.04], [20.1, 15.9, 0.1], [24.9, 5.95, PI / 2, true], [31.4, 4.5, PI / 2 + 0.04, true], [35.8, 6.05, PI / 2 - 0.03, true], [42.2, 4.6, PI / 2], [-14.9, 3.4, 0.04], [-17.1, 21.8, PI - 0.03], [5.2, -13, PI / 2 + 0.03], [37.6, -13, PI / 2 - 0.04], [25.6, -17.1, PI / 2], [-14.4, 29.4, 0.6]];
export function canalside(S: B.Site, scene: THREE.Object3D) {
  const { M, W, glow } = S;
  for (const [x, z, h, t] of [[15.3, -7.0, 1.5, 0.05], [15.5, -0.2, 1.3, -0.08], [15.2, 7.0, 1.6, 0.08], [15.15, 11.4, 1.35, 0], [14.5, 21.9, 1.5, 0.06], [19.8, -4.1, 1.5, -0.07], [19.75, -8.2, 1.3, 0.04], [19.8, 3.9, 1.6, 0.06], [19.8, 6.8, 1.4, -0.06], [22.4, 4.1, 1.35, 0.04], [26.3, 6.4, 1.4, -0.05], [30.1, 4.1, 1.3, 0.05], [34.6, 6.4, 1.4, 0.04], [40.6, 6.4, 1.4, 0], [19.9, 13.6, 1.4, 0], [-14.6, 6.0, 1.5, 0.05], [-14.6, 0.4, 1.35, -0.05], [-17.3, 11.8, 1.4, 0.06], [-17.4, 19.7, 1.3, 0], [2.2, -12.7, 1.5, 0.05], [8.2, -12.6, 1.3, -0.04], [34.8, -12.6, 1.4, 0.05], [40.4, -12.6, 1.4, -0.03], [22.8, -17.6, 1.4, 0], [28.2, -17.4, 1.3, 0.04], [-7.4, 28, 1.6, 0.05], [7.6, 28.1, 1.45, -0.05]] as const) B.mooring(S, x, z, h, t);
  B.washing(S, [28.4, 6.6, 0.1], [29.6, 6.9, 10.4]); B.washing(S, [40.6, 7, 0.1], [40.9, 6.5, 10.4]); B.washing(S, [-23.1, 5.6, 2.2], [-25.9, 5.9, 3.0]); B.washing(S, [-23.1, 5.4, -1.2], [-26, 5.1, -0.4]);
  for (const [x, z, k, tr] of [[22.5, 0.5, 1, 1], [33.9, -7.4, 0.9, 1], [24.9, 10.2, 0.85, 1], [43.9, 3.0, 0.9, 1], [-25.2, 6.9, 0.9, 1], [-19.7, 12.9, 0.9, 1], [-5.4, -22.9, 0.9, 1], [15, -19.2, 1, 1], [46.6, -19.2, 1, 1], [38.6, -19.2, 1, 1]] as const) B.pot(S, x, z, k, !!tr);
  B.booth(S, 11.4, 11.9, 0, 'WINDOW 9');
  for (const [x, y, z, r] of [[21.9, 2.95, -7.2, -PI / 2], [44, 2.95, 9.2, -2.4], [25.6, 2.95, 7.7, 2.8], [-9.4, 2.95, 0.4, -1.2], [3.8, 2.95, 13.4, 0.4], [-36.4, 2.95, 30.6, 0.9], [-10.9, 2.95, -25.4, 0.7], [27, 5.2, -19.86, 0], [33, 5.2, -19.86, 0]] as const) B.horn(S, x + Math.sin(r) * 0.1, y, z + Math.cos(r) * 0.1, r);
  for (const [x, y, z, r, h, s] of [[22.86, 3, -0.75, -PI / 2, 4.62, 0.42], [25.56, 5.6, 14.6, -PI / 2, 11.35, 0.5], [34.35, 5.4, 10.36, PI, 1.8, 0.5], [-17.86, 5.6, 3.9, PI / 2, 6.4, 0.5], [30, 9.2, -19.84, 0, 9.1, 1.15], [-33.1, 2.9, 24.0, 0, 3.3, 0.4]] as const) B.clock(S, x, y, z, r, h, s);
  B.pipes(S, [[13.7, 3.8, -6.9], [13.7, 9.4, -7.3], [18.6, 10.6, -19.9]]); B.pipes(S, [[23.3, 3.8, -8.15], [23.3, 9.0, -8.15], [24.6, 11.6, -19.9]]); B.pipes(S, [[32.8, 9.6, -8.1], [32.8, 13, -19.9]]); B.pipes(S, [[-18, 9, -5], [-9, 14.6, -4.4], [-3.6, 15.5, -1.6]], 2); B.pipes(S, [[3.6, 21, -1.2], [18, 23.5, -20]], 2);
  for (const [x, z, ry] of [[22.94, -3.2, -PI / 2], [22.94, -6.4, -PI / 2], [35.44, -3, -PI / 2], [33.06, -5.2, PI / 2], [25.64, 12.6, -PI / 2], [-23.06, -2.2, -PI / 2], [-23.06, 5.6, -PI / 2], [-26, 7, 0], [27.4, -19.94, 0], [32.7, -19.94, 0]] as const) { M.at(x, z); M.frame(x, 1.95, z, ry, () => B.bill(S, 0, 0, 0.02)); }
  M.at(14, 13); M.frame(14.1, 0, 12.6, 0, () => { for (const q of [-0.22, 0.22]) M.beam([0.02, -2, q], [0, 0.75, q], 0.05, 0.05, WOOD); for (let y = -1.6; y < 0.6; y += 0.3) M.beam([0.01, y, -0.22], [0.01, y, 0.22], 0.035, 0.035, WOOD); });
  M.at(21, -7); M.frame(20.97, 0, -6.9, 0, () => { for (let i = 0; i <= 7; i++) M.tube([[0.1, 0.09, i * 0.2 - 0.7], [-0.07, 0, i * 0.2 - 0.7], [-0.09, -0.5, i * 0.18 - 0.62], [-0.05, -0.95, i * 0.15 - 0.5]], 0.011, LINEN, 4); for (let j = 0; j < 5; j++) M.tube([[-0.09, -0.08 - j * 0.18, -0.7 + j * 0.03], [-0.1, -0.12 - j * 0.18, 0], [-0.09, -0.08 - j * 0.18, 0.7 - j * 0.03]], 0.011, LINEN, 4); });
  for (const [x, z, r] of [[21.5, -4.6, PI / 2], [-13.45, 4.4, PI / 2], [34.3, -11.5, 0], [-20.4, 9.6, 0.15]] as const) { M.at(x, z); M.frame(x, 0, z, r, () => { M.box(0, 0.42, 0, 1.9, 0.09, 0.5, STONE, { b: 0.02 }); for (const q of [-0.7, 0.7]) M.box(q, 0, 0, 0.18, 0.42, 0.42, STONE); }); W.turned(x, z, 1.9, 0.5, r, GROUND, GROUND + 0.5, 'thin'); }
  const hull = B.boatShape(), shop = B.boatShape(true, 4.4), P = painted();
  const l = TIED.map(([x, z, a, sells], k) => { const o = new THREE.Mesh(sells ? shop : hull, P); o.name = 'tied'; o.position.set(x, WATER, z); o.rotation.y = a; scene.add(o); glow.add(x, 1, z, C.lamp, sells ? 1.1 : 0.6, sells ? 8 : 5); return { o, x, z, a, k: k * 1.7 }; });
  /** they lie to their ropes */ return (t: number) => { for (const q of l) { q.o.position.set(q.x + Math.sin(t * 0.37 + q.k) * 0.05, WATER + Math.sin(t * 1.1 + q.k) * 0.035, q.z); q.o.rotation.set(Math.sin(t * 0.7 + q.k) * 0.01, q.a + Math.sin(t * 0.21 + q.k) * 0.025, Math.sin(t * 0.83 + q.k) * 0.03); } };
}
