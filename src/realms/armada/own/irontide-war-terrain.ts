import { Vector3 } from 'three';
// Iron Tide battlefields (Owner Playtest Feedback #1, item 1): enormous valleys, kilometres across. Pure data, so it
// runs in Node for tests and in the browser for rendering. Everything is seeded: one seed, one map, every time.
//
// A map: mountains walling the edges, rolling hills and ridges, a river winding through the valley floor (with
// fords and bridges where the road crosses), a road linking the villages, forests, and flattened village plots.
// Units are metres; +x east, +z south, y up.

export const SIZE = 2400; // metres across
export const N = 257; // height samples per side (9.4 m apart): the physics heightfield and the render mesh
export const CELL = SIZE / (N - 1);
export const HALF = SIZE / 2;

export type Rng = () => number;
export function mulberry(seed: number): Rng { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** 2D value noise with smooth interpolation, plus fbm and ridged variants */
function makeNoise(seed: number) {
  const R = mulberry(seed), P = new Float32Array(512 * 512);
  for (let i = 0; i < P.length; i++) P[i] = R();
  const v = (x: number, y: number) => { const i = ((x % 512) + 512) % 512, j = ((y % 512) + 512) % 512; return P[j * 512 + i]; };
  const n = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf);
    return (v(xi, yi) * (1 - u) + v(xi + 1, yi) * u) * (1 - w) + (v(xi, yi + 1) * (1 - u) + v(xi + 1, yi + 1) * u) * w;
  };
  const fbm = (x: number, y: number, oct = 5) => { let s = 0, a = 0.5, f = 1; for (let o = 0; o < oct; o++) { s += a * n(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };
  const ridged = (x: number, y: number, oct = 5) => { let s = 0, a = 0.5, f = 1; for (let o = 0; o < oct; o++) { s += a * (1 - Math.abs(n(x * f, y * f) * 2 - 1)) ** 2; a *= 0.5; f *= 2.1; } return s; };
  return { n, fbm, ridged };
}

export interface Village { x: number; z: number; r: number; name: string; houses: { x: number; z: number; w: number; d: number; h: number; rot: number; kind: number; ruined: boolean }[] }
export interface Bridge { x: number; z: number; rot: number; len: number; /** the height of the deck's middle: its top is 0.4 above */ y: number }
export interface Terrain {
  seed: number;
  h: Float32Array; // N*N heights, row-major [iz*N + ix]
  river: [number, number][]; // the river's centre line
  waterY: number;
  road: [number, number][]; // the road's centre line
  villages: Village[];
  bridges: Bridge[];
  forest: Float32Array; // N*N density 0..1
  /** splat weights per sample: dirt, rock, road, mud (grass is what is left) */
  splat: Float32Array;
  /** walled and hedged fields on the flat ground outside the villages */
  plots: Plot[];
  /** a railway along the river's east bank, on the maps that have one */
  rail: [number, number][];
  /** the land past the edge of the map, as far as anyone flies: the same hills and the same river, carried on */
  beyond(x: number, z: number): number;
  /** where the river's middle crosses this line of z, and how much wider it is measured along x, for running across it aslant */
  crossing(z: number): [number, number];
  /** the river's centre line, 20 km each way */
  riverOn: [number, number][];
}
/** a field: its centre, half-sizes, which way it lies, what grows there and what stands round it */
export interface Plot { x: number; z: number; w: number; d: number; rot: number; crop: 'wheat' | 'plough' | 'pasture'; edge: 'hedge' | 'wall' | 'fence'; /** fruit trees in rows, on what would be pasture */ orchard?: boolean }

const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function distToPolyline(x: number, z: number, pl: [number, number][]) {
  let best = Infinity, bt = 0;
  for (let i = 0; i < pl.length - 1; i++) {
    const [ax, az] = pl[i], [bx, bz] = pl[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L || 1))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best) { best = d; bt = i + t; }
  }
  return { d: best, t: bt };
}

const VILLAGE_NAMES = ['Kelpford', 'Barnacle Cross', 'Saltmarsh', 'Weedwater', 'Old Mill', 'Rustbridge', 'Shellbury', 'Lowtide'];

export function generate(seed: number, rails = false): Terrain {
  const R = mulberry(seed * 7919 + 13), noise = makeNoise(seed);
  // the river: a sine-ish meander across the map from north to south
  const river: [number, number][] = [];
  const rx0 = (R() - 0.5) * 500, amp = 220 + R() * 160, ph = R() * 6.28;
  const reach = (i: number): [number, number] => { const z = -HALF - 100 + (i / 48) * (SIZE + 200); return [rx0 + Math.sin(z / 420 + ph) * amp + Math.sin(z / 170 + ph * 2) * 40, z]; };
  for (let i = 0; i <= 48; i++) river.push(reach(i));
  const near = Array.from({ length: 25 }, () => [0, 0] as [number, number]), toRiver = (x: number, z: number) => { // past the map, only the stretch beside you counts
    if (Math.max(Math.abs(x), Math.abs(z)) <= HALF) return distToPolyline(x, z, river).d; const i0 = Math.round(((z + HALF + 100) / (SIZE + 200)) * 48) - 12; for (let k = 0; k < 25; k++) near[k] = reach(i0 + k); return distToPolyline(x, z, near).d; };
  // villages: two on each bank, inside the valley
  const villages: Village[] = [];
  const spots: [number, number][] = [[-1, -0.55], [1, -0.15], [-1, 0.2], [1, 0.55]];
  spots.forEach(([side, k], i) => {
    const z = k * HALF * 0.95, rc = distToPolyline(0, z, river), rxz = river[Math.round(((z + HALF + 100) / (SIZE + 200)) * 48)][0];
    void rc; const x = rxz + side * (260 + R() * 160);
    villages.push({ x, z, r: 95 + R() * 30, name: VILLAGE_NAMES[(seed + i) % VILLAGE_NAMES.length], houses: [] });
  });
  // the road: through every village in order, from the north edge to the south edge
  // the road ends where each side's base is, inside the valley (never cut through the mountain rim)
  const road: [number, number][] = [[villages[0].x * 0.7, -HALF * 0.66], ...villages.map((v) => [v.x, v.z] as [number, number]), [villages[3].x * 0.7, HALF * 0.66]];
  // densify the road with gentle curves
  const rd: [number, number][] = [];
  for (let i = 0; i < road.length - 1; i++) { const [ax, az] = road[i], [bx, bz] = road[i + 1]; for (let k = 0; k < 12; k++) { const t = k / 12, bend = Math.sin(t * Math.PI) * 40 * (i % 2 ? 1 : -1); rd.push([ax + (bx - ax) * t + bend, az + (bz - az) * t]); } }
  rd.push(road[road.length - 1]);
  // bridges: where the road crosses the river
  const bridges: Bridge[] = [];
  for (let i = 0; i < rd.length - 1; i++) {
    const a = distToPolyline(rd[i][0], rd[i][1], river).d, b = distToPolyline(rd[i + 1][0], rd[i + 1][1], river).d;
    const sideA = Math.sign(rd[i][0] - river[Math.round(((rd[i][1] + HALF + 100) / (SIZE + 200)) * 48)][0]), sideB = Math.sign(rd[i + 1][0] - river[Math.round(((rd[i + 1][1] + HALF + 100) / (SIZE + 200)) * 48)][0]);
    if (sideA !== sideB && a < 120 && b < 120) bridges.push({ x: (rd[i][0] + rd[i + 1][0]) / 2, z: (rd[i][1] + rd[i + 1][1]) / 2, rot: Math.atan2(rd[i + 1][0] - rd[i][0], rd[i + 1][1] - rd[i][1]), len: 70, y: 0 });
  }
  const waterY = 6;
  // the natural ground, before villages and roads shape it
  const base = (x: number, z: number) => {
    const u = x / 600, w = z / 600;
    let y = 18 + noise.fbm(u, w) * 55 + noise.ridged(u * 0.7 + 3, w * 0.7) * 40;
    // mountains walling the map: a rounded, noisy rim (no straight edges), higher and craggier further out
    const edge = Math.pow(Math.pow(Math.abs(x) / HALF, 4) + Math.pow(Math.abs(z) / HALF, 4), 0.25) + (noise.fbm(u * 2 + 40, w * 2) - 0.5) * 0.22;
    y += smooth(0.6, 1.02, edge) * (170 + noise.ridged(u * 1.3, w * 1.3) * 270);
    // the river valley: a broad, smooth V carved all the way through (no vertical cuts where it leaves the mountains)
    const rv = toRiver(x, z), valley = smooth(520, 50, rv);
    y = y * (1 - valley) + (waterY + 2 + rv * 0.06) * valley;
    if (rv < 40) y = Math.min(y, waterY - 3 + (rv / 40) ** 2 * 7);
    return { y, edge, rv };
  };
  // each village sits at the average height of its own ground (no pits, no plinths)
  const vTarget = villages.map((v) => { let s2 = 0, n2 = 0; for (let a = 0; a < 12; a++) for (const rr of [0, v.r * 0.5, v.r]) { s2 += base(v.x + Math.cos(a) * rr, v.z + Math.sin(a) * rr).y; n2++; } return Math.max(waterY + 6, s2 / n2); });
  // heights
  const h = new Float32Array(N * N), forest = new Float32Array(N * N), splat = new Float32Array(N * N * 4);
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
    const x = -HALF + ix * CELL, z = -HALF + iz * CELL, u = x / 600, w = z / 600;
    const b0 = base(x, z), edge = b0.edge, rv = b0.rv;
    let y = b0.y;
    // the road: flatten a band and lift it out of the water at bridges
    const rdd = distToPolyline(x, z, rd).d;
    // villages: flatten the plots
    let vfl = 0, vy = y;
    villages.forEach((v, vi) => { const d = Math.hypot(x - v.x, z - v.z); const k = smooth(v.r + 70, v.r * 0.6, d); if (k > vfl) { vfl = k; vy = vTarget[vi] + noise.n(x / 40, z / 40) * 2; } });
    y = y * (1 - vfl) + vy * vfl;
    h[iz * N + ix] = y;
    // splat: rock on steep or high ground (slope is filled in below), mud near the river, road
    const roadW = smooth(9, 4, rdd);
    splat[(iz * N + ix) * 4 + 2] = roadW;
    splat[(iz * N + ix) * 4 + 3] = smooth(70, 30, rv) * (1 - roadW);
    splat[(iz * N + ix) * 4 + 0] = Math.max(0, (noise.fbm(u * 3 + 9, w * 3) - 0.48) * 3) * (1 - roadW) + vfl * 0.35;
    // forests: away from roads, villages, the river and the mountains' bare rock
    const f = smooth(0.48, 0.62, noise.fbm(u * 1.6 + 20, w * 1.6 - 7, 4));
    forest[iz * N + ix] = f * smooth(14, 40, rdd) * (1 - vfl) * smooth(40, 80, rv) * smooth(0.95, 0.75, edge);
  }
  // road flattening pass: blend the road band toward its local average so tanks drive a level road
  for (let iz = 1; iz < N - 1; iz++) for (let ix = 1; ix < N - 1; ix++) {
    const k = splat[(iz * N + ix) * 4 + 2]; if (k <= 0) continue;
    const avg = (h[iz * N + ix - 1] + h[iz * N + ix + 1] + h[(iz - 1) * N + ix] + h[(iz + 1) * N + ix] + h[iz * N + ix] * 2) / 6;
    h[iz * N + ix] = h[iz * N + ix] * (1 - k * 0.7) + avg * k * 0.7;
  }
  // bridges: the deck lies level at the height of the higher bank, and an earth ramp carries the road up to it at both ends
  const lie = (x: number, z: number) => h[Math.round((z + HALF) / CELL) * N + Math.round((x + HALF) / CELL)];
  for (const b of bridges) {
    const s = Math.sin(b.rot), c = Math.cos(b.rot), e = b.len / 2; b.y = Math.max(lie(b.x - s * e, b.z - c * e), lie(b.x + s * e, b.z + c * e), waterY + 3) + 0.2;
    for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) { const dx = -HALF + ix * CELL - b.x, dz = -HALF + iz * CELL - b.z, on = Math.abs(dx * s + dz * c), off = Math.abs(dx * c - dz * s); if (on < e - 5 || on > e + 95 || off > 34) continue; const k = smooth(e + 95, e + 21, on) * smooth(34, 16, off), i = iz * N + ix; h[i] = h[i] * (1 - k) + (b.y + 0.25) * k; }
  }
  // slope → rock
  for (let iz = 1; iz < N - 1; iz++) for (let ix = 1; ix < N - 1; ix++) {
    const dx = (h[iz * N + ix + 1] - h[iz * N + ix - 1]) / (2 * CELL), dz = (h[(iz + 1) * N + ix] - h[(iz - 1) * N + ix]) / (2 * CELL), sl = Math.hypot(dx, dz);
    splat[(iz * N + ix) * 4 + 1] = Math.max(smooth(0.42, 0.75, sl), smooth(230, 330, h[iz * N + ix]));
    forest[iz * N + ix] *= smooth(0.7, 0.35, sl);
  }
  // the outermost samples take their neighbour's ground, or the map's edge shows as a thin green line from the air
  for (let k = 0; k < N; k++) for (const [a, b] of [[k, N + k], [(N - 1) * N + k, (N - 2) * N + k], [k * N, k * N + 1], [k * N + N - 1, k * N + N - 2]]) splat[a * 4 + 1] = splat[b * 4 + 1];
  // houses in each village, along the road and around a square
  for (const v of villages) {
    const RV = mulberry(seed * 31 + Math.round(v.x));
    const n = 9 + Math.floor(RV() * 6);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + RV() * 0.4, d = 30 + RV() * (v.r - 35);
      const x = v.x + Math.cos(a) * d, z = v.z + Math.sin(a) * d;
      if (distToPolyline(x, z, rd).d < 12) continue;
      v.houses.push({ x, z, w: 7 + RV() * 5, d: 6 + RV() * 4, h: 4.5 + RV() * 3.5, rot: a + Math.PI / 2 + (RV() - 0.5) * 0.3, kind: Math.floor(RV() * 4), ruined: RV() < 0.25 });
    }
  }
  // the railway: 82 m from the river's middle, where the valley floor is level; trees are cleared off the line
  const rail: [number, number][] = [];
  if (rails) for (let i = 2; i <= 46; i++) { const [ax, az] = river[i - 1], [bx, bz] = river[i + 1], L = Math.hypot(bx - ax, bz - az); rail.push([river[i][0] + ((bz - az) / L) * 82, river[i][1] - ((bx - ax) / L) * 82]); }
  const T: Terrain = { seed, h, river, waterY, road: rd, villages, bridges, forest, splat, plots: [], rail, beyond: (x, z) => base(x, z).y, crossing: (z) => { const at = (q: number) => reach(((q + HALF + 100) / (SIZE + 200)) * 48)[0], d = (at(z + 1) - at(z - 1)) / 2; return [at(z), Math.hypot(1, d)]; }, riverOn: Array.from({ length: 789 }, (_, i) => reach(i - 370)) };
  // fields: round each village and along the road, wherever a rectangle of ground is dry, open and nearly level
  const RP = mulberry(seed * 57 + 9), crops: Plot['crop'][] = ['wheat', 'plough', 'pasture'], edges: Plot['edge'][] = ['hedge', 'wall', 'fence'];
  const corners = (p: Plot, m = 0): [number, number][] => [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => { const u = a * (p.w + m), v = b * (p.d + m); return [p.x + u * Math.cos(p.rot) + v * Math.sin(p.rot), p.z - u * Math.sin(p.rot) + v * Math.cos(p.rot)] as [number, number]; }));
  for (let k = 0; k < 260 && T.plots.length < 18; k++) {
    const v = villages[k % 4], a = RP() * 6.283, d = v.r + 45 + RP() * 190, i = Math.floor(RP() * 3);
    const p: Plot = { x: v.x + Math.cos(a) * d, z: v.z + Math.sin(a) * d, w: 24 + RP() * 22, d: 18 + RP() * 16, rot: Math.round(RP() * 5) * 0.31 + v.x * 0.01, crop: crops[i], edge: edges[Math.floor(RP() * 3)] }, C = corners(p, 6), hs = C.map(([x, z]) => heightAt(T, x, z));
    if (Math.max(...hs) - Math.min(...hs) > 9 || Math.min(...hs) < waterY + 2.5) continue;
    if (C.some(([x, z]) => Math.max(Math.abs(x), Math.abs(z)) > HALF * 0.8 || distToPolyline(x, z, rd).d < 14 || (rails && distToPolyline(x, z, rail).d < 24) || forestAt(T, x, z) > 0.45 || villages.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 8))) continue;
    if (T.plots.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < Math.hypot(q.w, q.d) + Math.hypot(p.w, p.d) + 4)) continue;
    if (p.crop === 'pasture' && T.plots.filter((q) => q.orchard).length < 3) p.orchard = true;
    T.plots.push(p);
  }
  for (let iz = 0; iz < N; iz++) for (let ix = 0; ix < N; ix++) {
    const x = -HALF + ix * CELL, z = -HALF + iz * CELL, k = iz * N + ix; if (rails && forest[k] > 0) forest[k] *= smooth(9, 20, distToPolyline(x, z, rail).d);
    for (const p of T.plots) if (Math.hypot(p.x - x, p.z - z) < p.w + p.d) { const [u, v] = inPlot(p, x, z); if (Math.max(Math.abs(u) - p.w, Math.abs(v) - p.d) < 10) forest[k] = 0; }
  }
  return T;
}
/** a point in a plot's own space: along its width, along its depth */
export function inPlot(p: Plot, x: number, z: number): [number, number] { const dx = x - p.x, dz = z - p.z, c = Math.cos(p.rot), s = Math.sin(p.rot); return [dx * c - dz * s, dx * s + dz * c]; }

/** terrain height at any x,z (bilinear) */
/** the ground's height, on the very triangles that are drawn and that the tanks drive on (physics.ts splits its squares the same way) */
export function heightAt(T: Terrain, x: number, z: number) {
  if (Math.abs(x) > HALF || Math.abs(z) > HALF) return T.beyond(x, z);
  const fx = Math.max(0, Math.min(N - 1.001, (x + HALF) / CELL)), fz = Math.max(0, Math.min(N - 1.001, (z + HALF) / CELL)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, w = fz - j, H = T.h, o = j * N + i;
  return u + w < 1 ? H[o] + u * (H[o + 1] - H[o]) + w * (H[o + N] - H[o]) : H[o + N + 1] + (1 - u) * (H[o + N] - H[o + N + 1]) + (1 - w) * (H[o + 1] - H[o + N + 1]);
}
export function normalAt(T: Terrain, x: number, z: number): [number, number, number] {
  const e = CELL * 0.5, dx = heightAt(T, x + e, z) - heightAt(T, x - e, z), dz = heightAt(T, x, z + e) - heightAt(T, x, z - e);
  const nx = -dx, ny = 2 * e, nz = -dz, L = Math.hypot(nx, ny, nz); return [nx / L, ny / L, nz / L];
}
export function forestAt(T: Terrain, x: number, z: number) {
  const ix = Math.round((x + HALF) / CELL), iz = Math.round((z + HALF) / CELL);
  if (ix < 0 || iz < 0 || ix >= N || iz >= N) return 0; return T.forest[iz * N + ix];
}
/** how fast this ground lets a tank go, of its best: road 1, grass 0.9, rock and bare earth a little less, mud 0.65, shallow water 0.5 */
export function going(T: Terrain, x: number, y: number, z: number) {
  const g = heightAt(T, x, z); if (y > g + 2.4) return 1; if (g < T.waterY - 0.15) return 0.5; const i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL); if (i < 0 || j < 0 || i >= N || j >= N) return 0.9;
  const o = (j * N + i) * 4, S = T.splat, road = Math.min(1, S[o + 2]), mud = Math.min(1, S[o + 3]) * (g < T.waterY + 5 || S[o + 3] > 0.95 ? 1 : 0.35); return 0.9 * (1 - road) * (1 - mud) + road + 0.65 * mud * (1 - road);
}
/** what lies under a track here */
export function groundOf(T: Terrain, x: number, z: number): 'water' | 'mud' | 'road' | 'rock' | 'grass' {
  const g = heightAt(T, x, z); if (g < T.waterY - 0.15) return 'water'; const i = Math.round((x + HALF) / CELL), j = Math.round((z + HALF) / CELL); if (i < 0 || j < 0 || i >= N || j >= N) return 'rock';
  const o = (j * N + i) * 4, S = T.splat; return S[o + 2] > 0.4 ? 'road' : S[o + 3] > 0.45 && g < T.waterY + 4 ? 'mud' : S[o + 1] > 0.5 ? 'rock' : 'grass';
}
export function onRoad(T: Terrain, x: number, z: number) { return distToPolyline(x, z, T.road).d; }
export { distToPolyline };

/** where a ray meets the ground, between two distances along it, or null if it never does */
export function groundHit(T: Terrain, o: Vector3, dir: Vector3, from: number, to: number): Vector3 | null {
  const above = (d: number) => o.y + dir.y * d - heightAt(T, o.x + dir.x * d, o.z + dir.z * d);
  if (above(from) <= 0) return null; let a = from;
  for (let d = from; d < to;) {
    const x = o.x + dir.x * d, z = o.z + dir.z * d; if (Math.abs(x) > HALF || Math.abs(z) > HALF) return null;
    const h = above(d);
    if (h <= 0) { let b = d; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (above(m) > 0) a = m; else b = m; } return o.clone().addScaledVector(dir, b); }
    a = d; d += Math.max(0.6, Math.min(12, h * 0.5 + d * 0.004));
  }
  return null;
}
