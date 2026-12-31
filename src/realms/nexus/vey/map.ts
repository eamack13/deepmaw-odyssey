// The plan of the new city, as numbers (docs/hub-build.md, section 4). Origin at the middle of the Lighthouse, +x east, +z south,
// metres; heights are above Lamp Square. Everything here is data, so the tests can walk it without drawing it.
export type P2 = [number, number];
/** where the sea lies, against the square: the eighth step is always under it */
export const TIDE = -0.7;
const clamp = (v: number) => Math.max(0, Math.min(1, v)), ease = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
export const inPoly = (x: number, z: number, q: P2[]) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, b] = q[i], [e, f] = q[j]; if (b > z !== f > z && x < ((e - a) * (z - b)) / (f - b) + a) c = !c; } return c; };
const segDist = (x: number, z: number, a: P2, b: P2) => { const ex = b[0] - a[0], ez = b[1] - a[1], l = ex * ex + ez * ez, t = l ? clamp(((x - a[0]) * ex + (z - a[1]) * ez) / l) : 0; return Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t); };
export const polyDist = (x: number, z: number, q: P2[]) => { if (inPoly(x, z, q)) return 0; let d = Infinity; for (let i = 0; i < q.length; i++) d = Math.min(d, segDist(x, z, q[i], q[(i + 1) % q.length])); return d; };

export interface Ground { id: string; poly: P2[]; h: (x: number, z: number) => number; /** the tallest first */ over?: number }
/** the Salt Steps: eight, and the last is always under the tide */
export const steps = { x: 4, z0: 30, z1: 37, rise: 0.15, run: 0.875, n: 8 };
export const SQUARE: P2[] = [[-15, -7], [-9, -13], [13, -13], [17, -6], [17, 10], [22, 20], [23, 28], [14, 31], [4, 31], [4, 30], [-4, 30], [-4, 31], [-12, 31], [-15, 26]];
/** the hill climbs from the foot of Lantern Lane, and from the west side of the Well court */
export const hill = (x: number, z: number) => { const s = ease((z - 1) / 7), a = -28 + s * 7, b = -37 + s * 6; return 2.5 * clamp((a - x) / (a - b)); };
export interface Stair { id: string; x0: number; x1: number; z0: number; z1: number; /** the way up */ up: 'n' | 's' | 'e' | 'w'; lo: number; hi: number; n: number }
/** flights of real steps. Each fills its box from one end to the other */
export const STAIRS: Stair[] = [
  { id: 'archive', x0: -43.4, x1: -39, z0: -13.2, z1: -7.6, up: 'n', lo: 2.5, hi: 5, n: 15 },
  { id: 'observatory', x0: -22.4, x1: -12, z0: -32.9, z1: -30.1, up: 'w', lo: 0.3, hi: 5, n: 29 },
  { id: 'harbour', x0: -37, x1: -31.2, z0: 14, z1: 24, up: 'n', lo: -0.6, hi: 2.5, n: 19 },
];
export const stairAt = (q: Stair, x: number, z: number) => { const k = q.up === 'n' ? (q.z1 - z) / (q.z1 - q.z0) : q.up === 's' ? (z - q.z0) / (q.z1 - q.z0) : q.up === 'w' ? (q.x1 - x) / (q.x1 - q.x0) : (x - q.x0) / (q.x1 - q.x0); return q.lo + ((q.hi - q.lo) * Math.min(q.n, Math.floor(clamp(k) * q.n) + 1)) / q.n; };
const flat = (v: number) => () => v;
/** listed from the top: where two overlap, the first one is what you stand on */
export const GROUNDS: Ground[] = [
  { id: 'steps', poly: [[-4, 30], [4, 30], [4, 37], [-4, 37]], h: (_x, z) => -Math.min(steps.n, Math.max(1, Math.ceil((z - steps.z0) / steps.run))) * steps.rise },
  { id: 'square', poly: SQUARE, h: flat(0) },
  { id: 'inn', poly: [[-27, 15], [-14.8, 15], [-14.8, 26], [-27, 26]], h: flat(0) },
  { id: 'rushpier', poly: [[55, 16], [62, 14], [66, 27], [56, 30]], h: (x, z) => 0.3 * clamp((z - 14.4) / 0.9) },
  { id: 'market', poly: [[16.9, 1], [23, -3], [60, -3], [62, 12], [58, 19], [30, 18], [24, 14], [16.9, 12]], h: flat(0) },
  { id: 'quay', poly: [[12, -13.5], [62, -13.5], [62, -2.9], [58, -2.9], [58, -9], [24, -9], [23, -5.9], [12, -5.9]], h: flat(0) },
  { id: 'passage', poly: [[39.8, -9.2], [42.6, -9.2], [42.6, -2.8], [39.8, -2.8]], h: flat(0) },
  { id: 'studio', poly: [[16.8, -6.2], [23.4, -6.2], [23.4, 1.2], [16.8, 1.2]], h: flat(0) },
  { id: 'bridge', poly: [[35.8, -21.2], [40.2, -21.2], [40.2, -13.4], [35.8, -13.4]], h: (_x, z) => 0.55 * Math.sin(Math.PI * clamp((z + 21.2) / 7.8)) },
  { id: 'bureau', poly: [[18, -43.6], [60, -43.6], [60, -21], [18, -21]], h: flat(0) },
  { id: 'terrace', poly: [[-20, -13.8], [-20, -30.1], [-22.4, -30.1], [-22.4, -33.15], [-36, -34], [-60, -31], [-61, -12], [-50, -6.4], [-44, -8], [-43.4, -8.08], [-43.4, -13.2], [-39, -13.2], [-39, -8.6], [-36, -9], [-34, -13]], h: flat(5) },
  { id: 'lane', poly: [[-20, -13], [-34, -13], [-36, -9], [-44, -7.6], [-46, -7], [-44, 10], [-37, 14], [-14.9, 14], [-14.9, 8.8], [-20, 8.8]], h: hill },
  { id: 'observatory', poly: [[-12.1, -33.4], [-12.1, -37.4], [-3.6, -37.6], [-1.6, -29], [-10, -26.6], [-12.1, -29.6]], h: flat(0.3) },
  { id: 'walk', poly: [[-4.8, -12.9], [-1.6, -12.9], [-4.4, -28.6], [-8.2, -27.6]], h: (_x, z) => 0.3 * clamp((-13.2 - z) / 6) },
  { id: 'harbour', poly: [[-11.9, 29], [-15, 25.8], [-28, 25.8], [-30, 24], [-49, 23], [-51, 37], [-30, 39], [-14, 36.4], [-4, 34.6], [-4, 31], [-12, 31]], h: (x, z) => -0.6 * clamp(polyDist(x, z, SQUARE) / 1.7) },
  { id: 'pier', poly: [[-42, 36.6], [-46.2, 47.6], [-42.6, 49], [-38, 37.4]], h: flat(-0.6) },
];
/** the height of the paving there, or null over water */
export function veyGround(x: number, z: number): number | null {
  for (const s of STAIRS) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return stairAt(s, x, z);
  for (const g of GROUNDS) if (inPoly(x, z, g.poly)) return g.h(x, z);
  return null;
}
export const placeAt = (x: number, z: number): string => { for (const s of STAIRS) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return s.id; for (const g of GROUNDS) if (inPoly(x, z, g.poly)) return g.id; return ''; };

export interface House { id: string; x0: number; x1: number; z0: number; z1: number; /** the ground it stands on, and its roof above that */ y: number; h: number; tint: number }
const row = (from: number, to: number, w: number[], z0: number, z1: number, y: number, hs: number[], tints: number[], id: string): House[] => { const t = w.reduce((a, b) => a + b, 0); let x = from; return w.map((v, i) => { const a = x; x += (v / t) * (to - from); return { id: id + i, x0: a, x1: x, z0, z1, y, h: hs[i], tint: tints[i % tints.length] }; }); };
const WARM = [0xa8786a, 0xb89a6a, 0x7a8a7c, 0x8a7a92, 0xa88a78, 0x6e8090];
/** the middle of the Market's crooked street */
export const street = (x: number) => 5.6 + 1.5 * Math.sin((x - 24) / 5.2);
export const HOUSES: House[] = [
  ...row(24, 39.8, [4, 5, 3.4, 4], -9, -3, 0, [9.5, 11, 8, 10.4], WARM, 'row'), ...row(42.6, 58, [3.6, 5, 3.6, 5], -9, -3, 0, [10.6, 8.4, 11, 9], WARM.slice(2), 'post'),
  ...row(30.5, 52, [5, 4, 6, 4, 5], 13.6, 18, 0, [7.4, 8, 6.6, 8, 7], WARM.slice(1), 'shop').map((h) => ({ ...h, z0: street((h.x0 + h.x1) / 2) + 3.5 })),
  ...row(25.6, 39.4, [4, 5, 4.6], -3, 0, 0, [4.4, 5.2, 3.8], WARM.slice(3), 'back').map((h) => ({ ...h, z1: street((h.x0 + h.x1) / 2) - 3.5 })), ...row(43, 56, [4.4, 4.6, 4], -3, 0, 0, [5, 4, 4.8], WARM, 'yard').map((h) => ({ ...h, z1: street((h.x0 + h.x1) / 2) - 3.5 })),
  { id: 'roof0', x0: -44, x1: -38, z0: -30, z1: -24, y: 5, h: 5.04, tint: 0x8a7a92 }, { id: 'roof1', x0: -36, x1: -32, z0: -30, z1: -24, y: 5, h: 5.04, tint: 0xa88a78 }, { id: 'roof2', x0: -29.6, x1: -25.4, z0: -29, z1: -24.4, y: 5, h: 4.6, tint: 0x7a8a7c },
  { id: 'tidewatch', x0: 62.2, x1: 65.4, z0: -13.2, z1: -9.8, y: -3, h: 17, tint: 0x6e8090 },
  { id: 'inn', x0: -27, x1: -15.4, z0: 15.2, z1: 25.8, y: 0, h: 9, tint: 0x9a7452 },
  { id: 'front0', x0: -20, x1: -15, z0: -6.4, z1: -1, y: 0, h: 8.4, tint: 0x8a7a92 }, { id: 'front1', x0: -20, x1: -15, z0: -1, z1: 4, y: 0, h: 7.4, tint: 0xb89a6a }, { id: 'front2', x0: -20, x1: -15, z0: 4, z1: 8.8, y: 0, h: 9, tint: 0x7a8a7c },
  { id: 'paternoster', x0: -20, x1: -15, z0: -13.8, z1: -6.4, y: 0, h: 9.4, tint: 0x6e8090 },
  { id: 'lane0', x0: -34, x1: -32.1, z0: -1, z1: 2, y: 0, h: 8, tint: 0xa8786a }, { id: 'lane1', x0: -29, x1: -27, z0: -1, z1: 2, y: 0, h: 8, tint: 0xa8786a }, { id: 'lane2', x0: -34, x1: -27, z0: 2, z1: 7, y: 0, h: 9, tint: 0xa88a78 },
  { id: 'archive', x0: -58, x1: -46, z0: -26, z1: -14, y: 5, h: 18, tint: 0x8a8478 },
  { id: 'shed0', x0: -46, x1: -40.4, z0: 23, z1: 27, y: -0.6, h: 5, tint: 0x5e7a74 }, { id: 'shed1', x0: -40.4, x1: -37.2, z0: 23.4, z1: 27, y: -0.6, h: 4.2, tint: 0x6a6a5a },
];
/** the fourteen posts, one for each lamp */
export const POSTS: P2[] = [[13.4, -11.8], [28, -12.4], [-29.5, -3.5], [22.6, 11.2], [55, 10.5], [-10.5, 4], [56, -12.4], [-38, 34], [-22, 31.5], [-4.2, -30.4], [8, -4], [-8, -4], [7, 28.5], [4, 14]];
/** the Rill: rain from the Archive down Lantern Lane, through the fountain, and out down the Steps */
export const RILL: P2[] = [[-44.4, -12], [-44.4, -7.4], [-36, -3], [-35, 8.8], [-31, 11], [-24, 12], [-14, 12.4], [-9.6, 14.4]], RILL2: P2[] = [[-4.4, 19.8], [-1, 23.4], [-0.9, 30.3]];
/** the Lamplighter's Walk: one brass line past every place */
export const LINE: P2[] = [[-4, -9.4], [4, -10], [14, -9.8], [20, -11.2], [60, -11.2], [60, 1], [56, 6.4], [47, 4.4], [40, 5.7], [32, 7.1], [24, 6], [19, 16.5], [11, 23.6], [2, 28.7], [-8, 28.9], [-18, 29.2], [-31, 30], [-33.6, 25], [-34, 13], [-36.6, 9], [-37, -4], [-41, -7], [-41, -13.6], [-37, -20.4], [-24, -22.6], [-22.6, -31.4], [-12, -31.4], [-6, -28], [-4, -9.4]];
/** the trips the plan protects: to Wren, running, in seconds */
export const TRIPS: { id: string; from: P2; s: number }[] = [
  { id: 'Drain', from: [-8.2, 9], s: 2 }, { id: 'Lantern Stair', from: [-7.8, 1.3], s: 3 }, { id: 'Iron Gate', from: [19.2, 24.4], s: 5 }, { id: 'Sky Stair', from: [14.6, -9.4], s: 5 }, { id: 'Tide Gate', from: [0, 34], s: 6 },
  { id: 'Grotto Well', from: [-24.2, -4.6], s: 7 }, { id: 'Rush', from: [58, 14], s: 9 }, { id: 'Observatory', from: [-7.6, -29.4], s: 9 }, { id: 'Armada Pier', from: [-43.4, 45.6], s: 11 },
];

/** the notes and the keys, wherever this city hides them: [x, height above the square, z] */
export const NOTES2: Record<string, [number, number, number]> = { 'note:lane': [-27.6, 0, -11.2], 'note:roof': [-42.8, 10.04, -25], 'note:niche': [-31.2, 1.2, 0.7], 'note:wick': [-1.4, 0, -7.2], 'note:market': [41, 0, 8.4], 'note:harbour': [-19.4, -0.6, 32.4], 'note:sketch': [15.6, 0, -5.4] };
export const KEYS2: Record<string, { at: [number, number, number]; hint: string }> = { k1: { at: [-40, 10.04, -28.4], hint: 'on the first roof above the terrace' }, k2: { at: [-27.5, 9.6, -27], hint: 'on the roof past the gap that looks worse than it is' }, k3: { at: [-30, 1.2, 1.1], hint: 'in the hidden niche off Lantern Lane' }, k4: { at: [-5.6, 0.3, -21.4], hint: 'on the walk behind the Lighthouse' }, k5: { at: [16.3, 2.9, -4.2], hint: 'on the Studio’s porch roof' }, k6: { at: [-2.8, -1.05, 35.7], hint: 'at the waterline on the Salt Steps' }, k7: { at: [0, 0, 0], hint: 'high on the Sky Stair' } };
