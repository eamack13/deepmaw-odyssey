// The plan of the new city, as numbers (docs/hub-canals.md, and hub-canals-map.png). Origin at the middle of the Lighthouse, +x east, +z south,
// metres; heights are above Lamp Square. Everything here is data, so the tests can walk it without drawing it.
export type P2 = [number, number];
/** where the sea lies, against the square: the eighth step is always under it */
export const TIDE = -0.7;
const clamp = (v: number) => Math.max(0, Math.min(1, v)), ease = (v: number) => { const k = clamp(v); return k * k * (3 - 2 * k); };
export const inPoly = (x: number, z: number, q: P2[]) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, b] = q[i], [e, f] = q[j]; if (b > z !== f > z && x < ((e - a) * (z - b)) / (f - b) + a) c = !c; } return c; };
const segDist = (x: number, z: number, a: P2, b: P2) => { const ex = b[0] - a[0], ez = b[1] - a[1], l = ex * ex + ez * ez, t = l ? clamp(((x - a[0]) * ex + (z - a[1]) * ez) / l) : 0; return Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t); };
export const polyDist = (x: number, z: number, q: P2[]) => { if (inPoly(x, z, q)) return 0; let d = Infinity; for (let i = 0; i < q.length; i++) d = Math.min(d, segDist(x, z, q[i], q[(i + 1) % q.length])); return d; };

export interface Ground { id: string; poly: P2[]; h: (x: number, z: number) => number }
/** the Steps: eight, and the last is always under the tide */
export const steps = { x: 4, z0: 27, z1: 34, rise: 0.1, run: 0.875, n: 8 };
export const SQUARE: P2[] = [[-13, -9], [-8, -12], [9, -12], [14, -8], [14, 20], [12, 27], [-12, 27], [-14, 20], [-14, -8]];
/** the Hill climbs west of Lantern Lane, and the Archive stands above it */
export const HILL = 1.5, TERRACE = 4;
export const hill = (x: number, _z: number) => HILL * ease((-33.2 - x) / 3.8);
export interface Stair { id: string; x0: number; x1: number; z0: number; z1: number; /** the way up */ up: 'n' | 's' | 'e' | 'w'; lo: number; hi: number; n: number }
/** flights of real steps. Each fills its box from one end to the other */
export const STAIRS: Stair[] = [
  { id: 'archive', x0: -41.2, x1: -37.2, z0: -12, z1: -6.6, up: 'n', lo: HILL, hi: TERRACE, n: 15 },
  { id: 'observatory', x0: -21, x1: -12.7, z0: -26.9, z1: -24.6, up: 'w', lo: 0, hi: TERRACE, n: 25 },
];
export const stairAt = (q: Stair, x: number, z: number) => { const k = q.up === 'n' ? (q.z1 - z) / (q.z1 - q.z0) : q.up === 's' ? (z - q.z0) / (q.z1 - q.z0) : q.up === 'w' ? (q.x1 - x) / (q.x1 - q.x0) : (x - q.x0) / (q.x1 - q.x0); return q.lo + ((q.hi - q.lo) * Math.min(q.n, Math.floor(clamp(k) * q.n) + 1)) / q.n; };
/** a hump of stone over so much water. `ns`: it runs north and south */
export interface Bridge { id: string; x: number; z: number; span: number; wide: number; rise: number; ns?: boolean; lamps?: boolean }
export const BRIDGES: Bridge[] = [
  { id: 'sky', x: 17.5, z: -10, span: 7, wide: 2.3, rise: 1.12 }, { id: 'row', x: 17.5, z: 1.75, span: 7, wide: 2.3, rise: 1.12 }, { id: 'market', x: 17.5, z: 8.75, span: 7, wide: 2.3, rise: 1.12 },
  { id: 'eels', x: 28, z: 5.25, span: 3.5, wide: 2, rise: 0.85, ns: true, lamps: false }, { id: 'hats', x: 39, z: 5.25, span: 3.5, wide: 2, rise: 0.85, ns: true, lamps: false },
  { id: 'bureau', x: 30, z: -15.1, span: 6.2, wide: 2.6, rise: 1.1, ns: true }, { id: 'walk', x: -5, z: -17.7, span: 11.4, wide: 2.2, rise: 1.25, ns: true },
  { id: 'lift', x: -16, z: -9.9, span: 4, wide: 2, rise: 1, lamps: false }, { id: 'lane', x: -16, z: 10.5, span: 4, wide: 2.2, rise: 1 }, { id: 'inn', x: -16, z: 18.2, span: 4, wide: 2, rise: 1, lamps: false }, { id: 'harbour', x: -15.2, z: 25.4, span: 5.6, wide: 2.2, rise: 1.05 },
];
/** how high its back is there (the same curve look/build.ts cuts it to) */
export const deck = (b: Bridge, x: number, z: number): number | null => { const L = b.span + 2.3, p = b.ns ? z - b.z : x - b.x, q = b.ns ? x - b.x : z - b.z; return Math.abs(p) > L / 2 || Math.abs(q) > b.wide / 2 + 0.05 ? null : b.rise * Math.sin(Math.PI * (p / L + 0.5)) ** 2; };
const flat = (v: number) => () => v;
/** listed from the top: where two overlap, the first one is what you stand on */
export const GROUNDS: Ground[] = [
  { id: 'steps', poly: [[-4, 27], [4, 27], [4, 34], [-4, 34]], h: (_x, z) => -Math.min(steps.n, Math.max(1, Math.ceil((z - steps.z0) / steps.run))) * steps.rise },
  { id: 'square', poly: SQUARE, h: flat(0) },
  { id: 'row', poly: [[21, -12], [45, -12], [45, 3.5], [21, 3.5]], h: flat(0) },
  { id: 'market', poly: [[21, 7], [45, 7], [45, 17], [23, 17], [21, 14]], h: flat(0) },
  { id: 'rushpier', poly: [[45, 7.6], [53.4, 7.6], [54.4, 24.2], [46, 24.2]], h: flat(0) },
  { id: 'bureau', poly: [[13, -39], [49, -39], [49, -18.2], [13, -18.2]], h: flat(0) },
  { id: 'terrace', poly: [[-43.6, -12], [-43.6, -32], [-38.4, -36], [-18, -36], [-18, -26.9], [-21, -26.9], [-21, -24.6], [-18, -24.6], [-18, -14.1], [-21.7, -14.1], [-21.7, -12]], h: flat(TERRACE) },
  { id: 'inn', poly: [[-31, 13.4], [-18, 13.4], [-18, 24.02], [-31, 24.02]], h: flat(0) },
  { id: 'lane', poly: [[-43.6, -12.02], [-21.7, -12.02], [-21.7, -14.12], [-18, -14.12], [-18, 24.02], [-33.4, 24.02], [-33.4, 13], [-40, 12], [-42, -4]], h: hill },
  { id: 'observatory', poly: [[-12.7, -23.4], [-12.7, -33.6], [-9.6, -35], [-5.4, -34.4], [-2.6, -23.4]], h: flat(0) },
  { id: 'harbour', poly: [[-18, 24], [-18, 33.4], [-38, 34.4], [-40, 24]], h: flat(0) },
  { id: 'pier', poly: [[-37.4, 34], [-33.2, 34], [-35.2, 44.4], [-39.2, 43.4]], h: flat(0) },
];
/** the height of the paving there, or null over water. `bridges` false: as if there weren't any */
export function veyGround(x: number, z: number, bridges = true): number | null {
  for (const s of STAIRS) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return stairAt(s, x, z);
  let y: number | null = null; for (const g of GROUNDS) if (inPoly(x, z, g.poly)) { y = g.h(x, z); break; }
  if (bridges) for (const b of BRIDGES) { const d = deck(b, x, z); if (d !== null) return Math.max(y ?? d, d); }
  return y;
}
export const onBridge = (x: number, z: number): Bridge | null => { for (const b of BRIDGES) if (deck(b, x, z) !== null) return b; return null; };
export const placeAt = (x: number, z: number): string => { for (const s of STAIRS) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return s.id; for (const g of GROUNDS) if (inPoly(x, z, g.poly)) return g.id; return onBridge(x, z) ? 'bridge' : ''; };

/** a house: where it stands, on what, how many floors, and how it differs from the one beside it. That's all that differs */
export interface House { id: string; x0: number; x1: number; z0: number; z1: number; /** the ground it stands on, and its roof above that */ y: number; h: number; fl: number; shade: number; /** sides that show windows */ faces: string; /** sides whose feet are in the canal */ wet?: string; /** [side, floor, bay] */ bal?: [string, number, number]; shop?: string; name?: string; door?: [string, number]; chim?: number; /** a roof you can stand on */ flat?: boolean }
const G0 = 3.35, FH = 2.95; /** how tall so many floors are */ export const tall = (fl: number) => G0 + FH * (fl - 1) + 0.25;
type Plan = Omit<House, 'y' | 'h' | 'id'> & { y?: number; h?: number };
const row = (id: string, l: Plan[]): House[] => l.map((q, i) => ({ id: id + i, y: 0, h: tall(q.fl), ...q }));
const NARROW = ([[-8, -4.2, 4, 3], [-4.2, 0, 3, 2], [0, 3.8, 4, 0], [3.8, 8, 3, 1]] as const).map(([z0, z1, fl, shade], i): Plan => ({ x0: -23, x1: -18, z0, z1, fl, shade, faces: 'enw' + (i === 3 ? 's' : ''), wet: 'e', door: i % 2 ? ['e', 1] : ['w', 1], bal: ['e', 1 + (i % 2), (i + 1) % 2] }));
export const HOUSES: House[] = [
  ...row('row', [
    { x0: 23, x1: 28.2, z0: -4.1, z1: 0, fl: 4, shade: 0, faces: 'ws', bal: ['w', 1, 1], shop: 's', name: 'Bess: Lamps & Oil', chim: 0.7 }, { x0: 23, x1: 28.2, z0: -8, z1: -4.1, fl: 3, shade: 3, faces: 'wn', door: ['w', 0], bal: ['w', 2, 0], chim: 0.3 }, { x0: 28.2, x1: 33, z0: -8, z1: 0, fl: 3, shade: 2, faces: 'sen', shop: 's', name: 'Forms, New & Used', bal: ['s', 1, 1], door: ['n', 1] },
    { x0: 35.5, x1: 39.6, z0: -8, z1: 0, fl: 4, shade: 1, faces: 'swn', door: ['s', 1], bal: ['s', 2, 0] }, { x0: 39.6, x1: 43.5, z0: -8, z1: 0, fl: 3, shade: 0, faces: 'sen', shop: 'n', name: 'Dead Letters', door: ['s', 0] },
  ]),
  ...row('shop', [
    { x0: 25.7, x1: 28.9, z0: 10.5, z1: 17, fl: 3, shade: 2, faces: 'wns', shop: 'n', name: 'The Late Loaf', bal: ['w', 1, 1], chim: 0.6 }, { x0: 28.9, x1: 32.6, z0: 10.5, z1: 17, fl: 4, shade: 1, faces: 'nsw', door: ['n', 0], bal: ['n', 2, 1] }, { x0: 32.6, x1: 36.2, z0: 10.5, z1: 17, fl: 3, shade: 3, faces: 'ns', shop: 'n', name: 'Waiting Room' },
    { x0: 36.2, x1: 39.8, z0: 10.5, z1: 17, fl: 4, shade: 0, faces: 'nse', door: ['n', 1], bal: ['n', 1, 0] }, { x0: 39.8, x1: 43, z0: 10.5, z1: 17, fl: 3, shade: 2, faces: 'nse', door: ['n', 0] },
  ]),
  ...row('front', NARROW),
  ...row('lane', [{ x0: -33, x1: -30.9, z0: -2, z1: 1, fl: 2, shade: 1, faces: 'nw' }, { x0: -28.1, x1: -26, z0: -2, z1: 1, fl: 2, shade: 2, faces: 'ne' }, { x0: -33, x1: -26, z0: 1, z1: 6, fl: 3, shade: 0, faces: 'esw', shop: 's', name: 'The Cheese', bal: ['e', 1, 1], door: ['e', 0] }]),
  ...row('roof', [{ x0: -39.6, x1: -33.6, z0: -34.5, z1: -28.5, fl: 2, shade: 3 }, { x0: -31.6, x1: -27.6, z0: -34.5, z1: -28.5, fl: 2, shade: 1 }, { x0: -25.2, x1: -21, z0: -33.5, z1: -28.9, fl: 2, shade: 2, h: 4.6 }].map((q): Plan => ({ y: TERRACE, h: 5.04, faces: 'sew', door: ['s', 0], flat: true, ...q }))),
  ...row('shed', [{ x0: -39.2, x1: -34.8, z0: 24.3, z1: 28.2, fl: 1, shade: 2, faces: 's', door: ['s', 1] }, { x0: -34.8, x1: -31.4, z0: 24.3, z1: 28.2, fl: 1, shade: 3, faces: 'se', chim: 0.7 }]),
  { id: 'inn', x0: -31, x1: -19.4, z0: 13.4, z1: 24, y: 0, h: 9, fl: 0, shade: 0, faces: '' }, { id: 'archive', x0: -42, x1: -30, z0: -26, z1: -14, y: TERRACE, h: 18, fl: 0, shade: 0, faces: '' }, { id: 'tidewatch', x0: 45, x1: 48.2, z0: -11.8, z1: -8.4, y: -3, h: 17, fl: 0, shade: 0, faces: '' },
];
/** the fourteen posts, one for each lamp */
export const POSTS: P2[] = [[21.9, -7.2], [34.2, 1.3], [-29.6, -9.4], [25.6, 7.7], [44, 9.2], [-9.4, 0.4], [34.2, -9.4], [-36.4, 30.6], [-19.6, 31.6], [-10.9, -25.4], [8.4, -8.4], [-8.4, -6.4], [6.9, 25.4], [3.8, 13.4]];
/** the Rill: rain from the Archive down Lantern Lane and into the Narrow Water; and what the fountain spills, out down the Steps */
export const RILL: P2[] = [[-36.9, -6.2], [-35.6, 2], [-34.4, 7.4], [-30, 8.3], [-24, 8.6], [-17.9, 8.7]], RILL2: P2[] = [[-4.6, 18.9], [-1.4, 21.6], [-1, 27.3]];
/** the Lamplighter's Walk: one brass line past every place */
export const LINE: P2[] = [[-5, -9], [4, -9.6], [11.6, -10], [23, -9.9], [30, -9.8], [44, -9.8], [44.2, 1], [39, 1], [39, 9.4], [28, 9.4], [21.6, 8.75], [12, 8.75], [8.6, 16.6], [2.4, 24.4], [-6, 25.2], [-20, 25.5], [-29.6, 29.8], [-32.4, 29], [-32.4, 12], [-35.8, 9], [-38.8, 2], [-39.2, -13], [-28.6, -13], [-28.6, -26.9], [-22, -26], [-11, -25.8], [-6, -24.6], [-5, -9]];
/** the trips the plan protects: to Wren, running, in seconds */
export const TRIPS: { id: string; from: P2; s: number }[] = [
  { id: 'Drain', from: [-8.2, 9], s: 2 }, { id: 'Lantern Stair', from: [-7.8, 1.3], s: 3 }, { id: 'Iron Gate', from: [10.4, 22.8], s: 4 }, { id: 'Sky Stair', from: [22.6, -10], s: 6 }, { id: 'Tide Gate', from: [0, 31], s: 5 },
  { id: 'Grotto Well', from: [-25.6, -4.9], s: 7 }, { id: 'Rush', from: [47.4, 8.6], s: 8 }, { id: 'Observatory', from: [-8.4, -25.2], s: 8 }, { id: 'Armada Pier', from: [-36.8, 40.4], s: 9 },
];

/** the notes and the keys, wherever this city hides them: [x, height above the square, z] */
const S0 = { roof: TERRACE + 5.04, low: TERRACE + 4.6 };
/** the lantern shrine, against the terrace wall */ export const SHRINE: P2 = [-31.2, -11.72];
export const NOTES2: Record<string, [number, number, number]> = { 'note:lane': [SHRINE[0], 0, SHRINE[1] + 0.75], 'note:roof': [-38.6, S0.roof, -29.5], 'note:niche': [-30.2, 1, -0.4], 'note:wick': [-1.4, 0, -7.2], 'note:market': [41, 0, 8.4], 'note:harbour': [-22.3, 0, 32.5], 'note:sketch': [8.1, 0, -0.2] };
export const KEYS2: Record<string, { at: [number, number, number]; hint: string }> = { k1: { at: [-35.6, S0.roof, -32.9], hint: 'on the first roof above the terrace' }, k2: { at: [-23.1, S0.low, -31.5], hint: 'on the roof past the gap that looks worse than it is' }, k3: { at: [-29, 1, 0.1], hint: 'in the hidden niche off Lantern Lane' }, k4: { at: [-4.6, deck(BRIDGES[6], -4.6, -19)!, -19], hint: 'on the long bridge behind the Lighthouse' }, k5: { at: [8.95, 2.9, -0.3], hint: 'on the Studio’s porch roof' }, k6: { at: [-2.8, -0.7, 32.7], hint: 'at the waterline on the Steps' }, k7: { at: [0, 0, 0], hint: 'high on the Sky Stair' } };
