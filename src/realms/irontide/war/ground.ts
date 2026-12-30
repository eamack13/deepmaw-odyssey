// The living ground of Iron Tide (overhaul §6: "real 3D instanced grass with wind sway that gets crushed and flattened where
// tanks drive, leaving visible tracks").
//  Marks  what has happened to the ground: every metre a track has rolled over, every crater, every house floor. It draws the
//         track prints as one strip mesh and paints a small map around the camera that tells the grass where it lies flat.
//  Grass  two instanced patches (near: bent blades; far: single wide ones) laid out in tiles round the camera. The graphics
//         card stands each tuft on the terrain, sways it and presses it down, so the processor only picks the tiles.
import * as THREE from 'three';
import { SIZE, N, CELL, HALF, heightAt as groundAt, mulberry, inPlot, type Terrain } from './terrain';

export { heightAt as groundAt } from './terrain';
/** the road as a smooth line, not a staircase of height samples: 0..255 at every 2.3 m, for the ground and the grass alike */
export const ROAD = 1024;
export function roadMap(T: Terrain) {
  const M = new Uint8Array(ROAD * ROAD), px = SIZE / ROAD, w = 9;
  for (let i = 0; i < T.road.length - 1; i++) {
    const [ax, az] = T.road[i], [bx, bz] = T.road[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, lo = (v: number) => Math.max(0, Math.floor((v - w + HALF) / px)), hi = (v: number) => Math.min(ROAD - 1, Math.ceil((v + w + HALF) / px));
    for (let j = lo(Math.min(az, bz)); j <= hi(Math.max(az, bz)); j++) for (let k = lo(Math.min(ax, bx)); k <= hi(Math.max(ax, bx)); k++) {
      const x = (k + 0.5) * px - HALF, z = (j + 0.5) * px - HALF, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), d = Math.hypot(x - ax - dx * t, z - az - dz * t), v = Math.round(255 * Math.max(0, Math.min(1, (w - d) / 6))); if (v > M[j * ROAD + k]) M[j * ROAD + k] = v;
    }
  }
  return M;
}
/** which side of the road's middle, and how far: 128 on the line itself, 14 a metre. A distance without a side cannot be
 *  read between two samples across the middle; this can, so the ruts run true at 2.3 m a sample. */
export function sideMap(T: Terrain) {
  const M = new Uint8Array(ROAD * ROAD), D = new Float32Array(ROAD * ROAD).fill(1e9), px = SIZE / ROAD, w = 14;
  for (let i = 0; i < T.road.length - 1; i++) {
    const [ax, az] = T.road[i], [bx, bz] = T.road[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1, lo = (v: number) => Math.max(0, Math.floor((v - w + HALF) / px)), hi = (v: number) => Math.min(ROAD - 1, Math.ceil((v + w + HALF) / px));
    for (let j = lo(Math.min(az, bz)); j <= hi(Math.max(az, bz)); j++) for (let k = lo(Math.min(ax, bx)); k <= hi(Math.max(ax, bx)); k++) {
      const x = (k + 0.5) * px - HALF, z = (j + 0.5) * px - HALF, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), d = Math.hypot(x - ax - dx * t, z - az - dz * t), o = j * ROAD + k;
      if (d < D[o]) { D[o] = d; M[o] = Math.max(0, Math.min(255, Math.round(128 + 14 * d * Math.sign((x - ax) * dz - (z - az) * dx)))); }
    }
  }
  return M;
}
/** two maps in one picture for the graphics card: red the road, green the crops (wheat bright, plough dark, pasture none) */
export function landMap(T: Terrain) {
  const M = roadMap(T), out = new Uint8Array(ROAD * ROAD * 4), px = SIZE / ROAD; for (let i = 0; i < M.length; i++) out[i * 4] = M[i];
  // a field isn't a rectangle of paint: its edge wanders, the corners are cut where the plough turns, a strip round it goes unsown, and
  // you can see from the air which way it's worked
  const wob = (x: number, z: number) => Math.sin(x * 0.31 + Math.sin(z * 0.17) * 2) * 0.9 + Math.sin(z * 0.43 + x * 0.12) * 0.8 + Math.sin(x * 1.1 - z * 0.9) * 0.45;
  for (const p of T.plots) if (p.crop !== 'pasture') { const r = Math.hypot(p.w, p.d) + 2, lo = (v: number) => Math.max(0, Math.floor((v - r + HALF) / px)), hi = (v: number) => Math.min(ROAD - 1, Math.ceil((v + r + HALF) / px));
    for (let j = lo(p.z); j <= hi(p.z); j++) for (let k = lo(p.x); k <= hi(p.x); k++) { const [u, v] = inPlot(p, (k + 0.5) * px - HALF, (j + 0.5) * px - HALF), U = p.w - Math.abs(u), V = p.d - Math.abs(v), e = Math.min(U, V, (U + V) * 0.72 - 1.5) + wob(u + p.x, v + p.z), head = Math.min(1, Math.max(0, (U - 7) / 2)), row = p.crop === 'wheat' ? (Math.abs((((v + 60) % 14) + 14) % 14 - 7) < 1.3 && head > 0.5 ? 0.45 : 1) : 0.66 + 0.34 * Math.cos((v * Math.PI * 2) / 8.5) * head, q = Math.max(0, Math.min(1, (e - 1.8) / 3.2)) * row; if (q > 0) out[(j * ROAD + k) * 4 + (p.crop === 'wheat' ? 1 : 2)] = Math.round(q * 255); } }
  return out;
}
/** how much grass grows at a height sample, 0..1 (the road is cut out separately) */
export function grassAt(T: Terrain, k: number) {
  const s = T.splat, up = T.h[k] - T.waterY, bare = Math.max(s[k * 4 + 1] * 1.6, s[k * 4 + 3] * Math.max(0, Math.min(1, (4.6 - up) / 2.4)), s[k * 4] * 0.8);
  return T.h[k] < T.waterY + 0.6 ? 0 : Math.max(0, Math.min(1, 1 - bare));
}

const MAP = 512, SPAN = 160, PX = SPAN / MAP, KEEP = 14000, SEGS = 6000, TAPER = 4;
export class Marks {
  /** x, z, radius, how flat (0..1), and which way the grass was pushed */
  private pts = new Float32Array(KEEP * 6); private n = 0;
  private fixed: number[][] = [];
  readonly data = new Uint8Array(MAP * MAP * 4); readonly map: THREE.DataTexture; readonly centre = new THREE.Vector2(1e9, 1e9);
  readonly mesh: THREE.Mesh; private pos: THREE.BufferAttribute; private nor: THREE.BufferAttribute; private seg = 0; private lo = 1e9; private hi = -1;
  private last = new Map<string, { x: number; z: number; l: number[]; r: number[]; v: number; run: number; tail: number[] }>();
  /** how strong each print is: the strips taper in and out, and are lighter where grass covers the soil */
  private tone = new THREE.BufferAttribute(new Uint8Array(SEGS * 16).fill(255), 4, true);
  private tint(i: number, a0: number, a1: number) { const A = this.tone.array, o = (i % SEGS) * 16; A[o + 3] = A[o + 7] = a0 * 255; A[o + 11] = A[o + 15] = a1 * 255; this.lo = Math.min(this.lo, i % SEGS); this.hi = Math.max(this.hi, i % SEGS); }
  /** for tests: a print's strength at its older and newer end, 0..1 */
  strength(i: number) { const A = this.tone.array, o = (i % SEGS) * 16; return [A[o + 3] / 255, A[o + 11] / 255]; }
  constructor(private T: Terrain) {
    this.map = new THREE.DataTexture(this.data, MAP, MAP); this.map.magFilter = this.map.minFilter = THREE.LinearFilter;
    const g = new THREE.BufferGeometry(); this.pos = new THREE.BufferAttribute(new Float32Array(SEGS * 12), 3); this.nor = new THREE.BufferAttribute(new Float32Array(SEGS * 12), 3);
    const uv = new Float32Array(SEGS * 8), idx = new Uint32Array(SEGS * 6);
    for (let i = 0; i < SEGS; i++) { const v = i % 4; uv.set([0, v / 4, 1, v / 4, 0, (v + 1) / 4, 1, (v + 1) / 4], i * 8); idx.set([i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3], i * 6); }
    this.pos.setUsage(THREE.DynamicDrawUsage); this.nor.setUsage(THREE.DynamicDrawUsage); this.tone.setUsage(THREE.DynamicDrawUsage); g.setAttribute('color', this.tone);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.97, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.renderOrder = 1; this.mesh.name = 'tracks'; g.setDrawRange(0, 0);
  }
  /** the print itself, painted: churned earth with a bar for each link (in the browser only) */
  paint() {
    const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d')!, R = mulberry(5);
    x.fillStyle = 'rgba(58,42,28,0.62)'; x.fillRect(12, 0, 104, 256);
    for (let i = 0; i < 16; i++) { const y = i * 16; x.fillStyle = 'rgba(24,16,10,0.78)'; x.fillRect(14, y + 1, 100, 7); x.fillStyle = 'rgba(120,92,62,0.55)'; x.fillRect(14, y + 9, 100, 3); x.fillStyle = 'rgba(20,14,9,0.6)'; x.fillRect(58, y, 12, 16); }
    for (let i = 0; i < 900; i++) { const a = R(), y = R() * 256, px = 6 + R() * 116; x.fillStyle = a < 0.5 ? 'rgba(30,20,12,0.45)' : 'rgba(104,80,54,0.4)'; x.fillRect(px, y, 1 + R() * 4, 1 + R() * 3); }
    x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { const s = i % 2 ? 1 : -1, d = R() * 14; x.fillStyle = `rgba(0,0,0,${0.3 + R() * 0.6})`; x.beginPath(); x.ellipse(s > 0 ? 122 - d : 6 + d, R() * 256, 2 + R() * 5, 3 + R() * 7, 0, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; (this.mesh.material as THREE.MeshStandardMaterial).map = t; return this;
  }
  /** bare ground that never grows back: a floor */
  floor(x: number, z: number, w: number, d: number, rot: number) { const c = Math.cos(rot), s = Math.sin(rot), r = Math.min(w, d) * 0.36, nx = Math.ceil(w / r), nz = Math.ceil(d / r); for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const a = (i / nx - 0.5) * (w - r), b = (j / nz - 0.5) * (d - r); this.fixed.push([x + a * c + b * s, z - a * s + b * c, r, 1, 0, 0]); } }
  press(x: number, z: number, r: number, flat: number, dx = 0, dz = 0) { const p = [x, z, r, flat, dx, dz]; this.pts.set(p, (this.n++ % KEEP) * 6); this.stamp(p); }
  /** a track rolls: call every step; it lays a print each 0.6 m */
  roll(key: string, x: number, z: number, dx: number, dz: number, w: number) {
    let L = this.last.get(key); const d = L ? Math.hypot(x - L.x, z - L.z) : 1e9; if (d < 0.6) return;
    const T = this.T, rx = dz * w / 2, rz = -dx * w / 2, P = (px: number, pz: number) => [px, groundAt(T, px, pz) + 0.045, pz], l = P(x - rx, z - rz), r = P(x + rx, z + rz);
    if (L && d < 3) {
      const i = this.seg % SEGS, k = Math.floor((x + HALF) / CELL), m = Math.floor((z + HALF) / CELL), o = Math.max(0, Math.min(N - 2, m)) * N + Math.max(0, Math.min(N - 2, k)), H = T.h, nx = H[o] - H[o + 1], nz = H[o] - H[o + N], q = Math.hypot(nx, CELL, nz);
      // the strip's quarter-turns of the pattern follow the slot, so each print meets the last
      this.pos.array.set([...L.l, ...L.r, ...l, ...r], i * 12); for (let a = 0; a < 4; a++) this.nor.array.set([nx / q, CELL / q, nz / q], i * 12 + a * 3);
      const soil = 1 - 0.45 * grassAt(T, o), a = soil * Math.min(1, L.run / TAPER); L.run += d; this.tint(i, L.v, a); L.v = a; L.tail.push(this.seg); if (L.tail.length > 9) L.tail.shift();
      this.seg++; this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i); this.mesh.geometry.setDrawRange(0, Math.min(this.seg, SEGS) * 6);
      this.press((x + L.x) / 2, (z + L.z) / 2, w * 0.56, 0.86, (x - L.x) / d, (z - L.z) / d);
    }
    // a jump (a tank towed off, a respawn): the strip it leaves behind thins out instead of stopping dead
    if (L && d >= 3) { const n = L.tail.length; L.tail.forEach((q, k) => { if (this.seg - q > SEGS - 2) return; const [a, b] = this.strength(q); this.tint(q, a * (1 - k / n), b * (1 - (k + 1) / n)); }); L.tail = []; L.run = L.v = 0; }
    if (!L) this.last.set(key, L = { x, z, l, r, v: 0, run: 0, tail: [] }); else { L.x = x; L.z = z; L.l = l; L.r = r; }
  }
  get prints() { return this.seg; }
  /** how flat the grass lies here, 0..1 (inside the map round the camera) */
  flatAt(x: number, z: number) { const i = Math.floor((x - this.centre.x) / PX + MAP / 2), j = Math.floor((z - this.centre.y) / PX + MAP / 2); return i < 0 || j < 0 || i >= MAP || j >= MAP ? 0 : this.data[(j * MAP + i) * 4] / 255; }
  private stamp(p: ArrayLike<number>, o = 0) {
    const cx = (p[o] - this.centre.x) / PX + MAP / 2, cz = (p[o + 1] - this.centre.y) / PX + MAP / 2, r = p[o + 2] / PX; if (!(cx > -r && cz > -r && cx < MAP + r && cz < MAP + r)) return;
    const D = this.data, v = p[o + 3] * 255;
    for (let j = Math.max(1, Math.floor(cz - r)); j <= Math.min(MAP - 2, cz + r); j++) for (let i = Math.max(1, Math.floor(cx - r)); i <= Math.min(MAP - 2, cx + r); i++) {
      const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cz) / r; if (d > 1) continue; const a = v * Math.min(1, (1 - d) * 3), k = (j * MAP + i) * 4;
      if (a >= D[k]) { D[k] = a; D[k + 1] = 128 + p[o + 4] * 127; D[k + 2] = 128 + p[o + 5] * 127; D[k + 3] = 255; }
    }
    this.map.needsUpdate = true;
  }
  /** keep the map round the camera; when it moves far enough, paint it again from memory */
  follow(x: number, z: number) {
    if (Math.abs(x - this.centre.x) > 24 || Math.abs(z - this.centre.y) > 24) {
      this.centre.set(Math.round(x / PX) * PX, Math.round(z / PX) * PX); this.data.fill(0); for (const p of this.fixed) this.stamp(p); for (let i = 0; i < Math.min(this.n, KEEP); i++) this.stamp(this.pts, i * 6); this.map.needsUpdate = true;
    }
    if (this.hi >= 0) { for (const a of [this.pos, this.nor]) { a.addUpdateRange(this.lo * 12, (this.hi - this.lo + 1) * 12); a.needsUpdate = true; } this.tone.addUpdateRange(this.lo * 16, (this.hi - this.lo + 1) * 16); this.tone.needsUpdate = true; this.lo = 1e9; this.hi = -1; }
  }
}

/** shared by the ground and the grass, so the blades take the colour of the field they stand in */
export const FIELD = `
float hsh(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y); }
// the same noise on turned, bent ground: a plain grid of it lines up in rows a kilometre off
vec2 bent(vec2 p){ return mat2(0.8, 0.6, -0.6, 0.8) * p + (vec2(vn(p / 37.0), vn(p.yx / 41.0 + 7.0)) - 0.5) * 34.0; }
vec3 fieldTint(vec2 wp){ vec2 q = bent(wp); return mix(vec3(0.62, 0.72, 0.50), vec3(0.96, 0.87, 0.68), vn(q / 120.0) * 0.6 + vn(mat2(0.5, 0.866, -0.866, 0.5) * q / 33.0) * 0.4); }
// a field under a crop: k from the map of plots; wheat stands gold
vec3 crop(vec3 c, float k){ return mix(c, vec3(dot(c, vec3(0.5, 0.5, 0.1))) * vec3(1.75, 1.32, 0.52), k); }`;

const TILE = 8;
/** the same field from pictures: each upright card carries a whole clump, two crossed cards to a tuft, for a sixth of the corners */
function cards(tufts: number, planes: number, w: number, seed: number) {
  const R = mulberry(seed), a: number[] = [], b: number[] = [], idx: number[] = []; let v = 0;
  for (let i = 0; i < tufts; i++) { const x = R() * TILE, z = R() * TILE, q0 = R() * 6.283, h = 0.9 + R() * 0.5; for (let k = 0; k < planes; k++) {
    const q = q0 + (k * Math.PI) / planes + (R() - 0.5) * 0.4, wide = w * (0.8 + R() * 0.4); for (const t of [0, 1]) for (const s of [-1, 1]) { a.push(x, z, t, s * wide); b.push(q, h, (R() - 0.5) * 0.02 + 0.12, 0); }
    idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); v += 4;
  } }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(v * 3), 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(a, 4)); g.setAttribute('aB', new THREE.Float32BufferAttribute(b, 4)); g.setIndex(idx); return g;
}
/** four clumps side by side, painted blade by blade: the darker ones behind, the light down the middle of each, and thinning out to the sides */
const SHEET = 1024;
function clumps(): THREE.Texture | null {
  if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = SHEET; c.height = SHEET / 4; const x = c.getContext('2d'); if (!x) return null; const R = mulberry(91), H = c.height, W = SHEET / 4;
  for (let n = 0; n < 4; n++) { x.save(); x.beginPath(); x.rect(n * W + 2, 0, W - 4, H); x.clip(); const many = 58; for (let i = 0; i < many; i++) {
    const deep = i / many, u = (R() + R()) / 2, tall = H * (0.96 - Math.abs(u - 0.5) * 0.9) * (0.45 + R() * 0.55), bx = n * W + W * (0.14 + u * 0.72), tip = bx + (u - 0.5) * W * 0.32 + (R() - 0.5) * W * 0.3, w = 3.2 + R() * 3.4, k = Math.round(120 + deep * 80 + R() * 50), mid = bx + (tip - bx) * 0.25;
    const g = x.createLinearGradient(0, H, 0, H - tall); g.addColorStop(0, `rgb(${k * 0.72 | 0},${k * 0.72 | 0},${k * 0.72 | 0})`); g.addColorStop(1, `rgb(${k},${k},${k})`); x.fillStyle = g;
    x.beginPath(); x.moveTo(bx - w, H); x.quadraticCurveTo(mid - w, H - tall * 0.55, tip, H - tall); x.quadraticCurveTo(mid + w, H - tall * 0.55, bx + w, H); x.fill();
  }
    // flower heads: red without green marks them, and only a clump that is in flower shows them as anything but grass
    x.fillStyle = 'rgb(255,0,0)'; for (let i = 0; i < 9; i++) { const u = 0.2 + R() * 0.6; x.beginPath(); x.ellipse(n * W + W * u, H * (0.12 + Math.abs(u - 0.5) * 0.7 + R() * 0.3), 5.5, 4.5, 0, 0, 7); x.fill(); } x.restore(); }
  // the empty parts take the grey of the blades, so that no dark rim shows round them from afar
  const d = x.getImageData(0, 0, c.width, H); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3] < 8) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 165; } const t = new THREE.DataTexture(new Uint8Array(d.data.buffer), c.width, H); // (a canvas would drop the grey under clear pixels)
  t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}
export class Grass {
  /** the painted clumps */ sheet: THREE.Texture | null = null;
  readonly land: THREE.DataTexture; readonly group = new THREE.Group(); private layers: { mesh: THREE.Mesh; at: THREE.InstancedBufferAttribute; r0: number; r1: number }[] = [];
  private u: Record<string, THREE.IUniform>; private fr = new THREE.Frustum(); private pv = new THREE.Matrix4(); private box = new THREE.Box3();
  constructor(private T: Terrain, private marks: Marks, quality: 'low' | 'medium' | 'high', calm: boolean, road: THREE.Texture, sun = new THREE.Vector3(0, 1, 0)) {
    const d = new Float32Array(N * N * 4); for (let k = 0; k < N * N; k++) { const i = k % N, j = Math.floor(k / N), H = T.h; d[k * 4] = H[k]; d[k * 4 + 1] = (H[k - (i ? 1 : 0)] - H[k + (i < N - 1 ? 1 : 0)]) / (2 * CELL); d[k * 4 + 2] = (H[k - (j ? N : 0)] - H[k + (j < N - 1 ? N : 0)]) / (2 * CELL); d[k * 4 + 3] = grassAt(T, k); }
    const land = new THREE.DataTexture(d, N, N, THREE.RGBAFormat, THREE.FloatType); land.needsUpdate = true; this.land = land;
    const far = quality === 'low' ? 40 : quality === 'high' ? 88 : 62, near = quality === 'low' ? 24 : quality === 'high' ? 40 : 34 /* the change to broader blades begins at six tenths of this: beyond your own tank, which rides ten to eighteen metres ahead of the eye */, out = far * (quality === 'low' ? 1.9 : 2.1); this.reach = out;
    this.u = { tRoad: { value: road }, tLand: { value: land }, tMark: { value: marks.map }, uC: { value: marks.centre }, uT: { value: 0 }, uEye: { value: new THREE.Vector3() }, uSun: { value: sun }, uFar: { value: out }, uMid: { value: far }, uWave: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uHull: { value: this.hull }, uHalf: { value: this.half }, uWind: { value: calm ? 0.25 : 1 } };
    const sheet = this.sheet = clumps(); const make = (r0: number, r1: number) => { const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.38, alphaToCoverage: true });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u, { tClump: { value: sheet }, uBand: { value: new THREE.Vector2(r0, r1) } });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aA; attribute vec4 aB; attribute vec2 iTile; uniform highp sampler2D tLand; uniform sampler2D tMark; uniform sampler2D tRoad; uniform vec2 uC; uniform float uT; uniform vec3 uEye; uniform vec3 uSun; uniform vec4 uWave[4]; uniform vec4 uHull[6]; uniform vec2 uHalf[6]; uniform float uFar; uniform float uMid; uniform vec2 uBand; uniform float uWind; varying vec3 vCol; varying vec3 vBloom; varying vec2 vClump; ${FIELD}
vec4 gLand; vec3 gPos; vec3 gNor;
void blade(){
  vec2 tuft = iTile + aA.xy, g = (tuft + ${HALF.toFixed(1)}) / ${CELL.toFixed(5)}, f = fract(g); ivec2 c = ivec2(clamp(floor(g), 0.0, ${(N - 2).toFixed(1)}));
  vec4 a = texelFetch(tLand, c, 0), b = texelFetch(tLand, c + ivec2(1, 0), 0), d = texelFetch(tLand, c + ivec2(0, 1), 0), e = texelFetch(tLand, c + ivec2(1, 1), 0);
  float y = f.x + f.y < 1.0 ? a.x + f.x * (b.x - a.x) + f.y * (d.x - a.x) : e.x + (1.0 - f.x) * (d.x - e.x) + (1.0 - f.y) * (b.x - e.x);
  gLand = mix(mix(a, b, f.x), mix(d, e, f.x), f.y); float rnd = hsh(tuft * 7.31), t = aA.z;
  float dist = distance(vec3(tuft.x, y, tuft.y), uEye), lush = 0.55 + 0.75 * vn(tuft / 9.0);
  vec4 plot = texture2D(tRoad, tuft / ${SIZE.toFixed(1)} + 0.5); float verge = smoothstep(0.30, 0.72, plot.x + (vn(tuft / 2.6) - 0.5) * 0.5); gLand.w *= 1.0 - verge; gLand.w *= 1.0 - plot.z * 0.93; gLand.w = max(gLand.w, plot.y);
  float grow = smoothstep(rnd * 0.8, rnd * 0.8 + 0.2, gLand.w) * (1.0 - smoothstep(uFar * 0.6, uFar, dist + rnd * uFar * 0.18));
  // from fine blades to broad ones to clumps: one tuft at a time over the last stretch, so nothing changes in a square or all at once
  float turn = 0.1 + 0.8 * hsh(tuft * 9.7 + 1.0), b0 = uBand.x > 0.0 ? smoothstep(uBand.x * 0.6, uBand.x, dist) : 1.0, b1 = uBand.y < uFar ? smoothstep(uBand.y * 0.6, uBand.y, dist) : 0.0; grow *= smoothstep(turn - 0.1, turn + 0.1, b0 + (uBand.x > 0.0 ? 0.0 : 0.2)) * (1.0 - smoothstep(turn - 0.1, turn + 0.1, b1));
  vec2 muv = (tuft - uC) / ${SPAN.toFixed(1)} + 0.5; vec4 mk = texture2D(tMark, muv); if (muv.x < 0.0 || muv.y < 0.0 || muv.x > 1.0 || muv.y > 1.0) mk.x = 0.0;
  // three heights in one field: short turf, the blades, and here and there a tall seed head or a broad weed
  float kind = hsh(tuft * 5.13 + 2.0), stand = smoothstep(0.45, 0.75, vn(tuft / 17.0 + 3.0)), seed = step(0.93, kind) * stand * (1.0 - plot.y), weed = step(kind, 0.05) * (1.0 - plot.y);
  float h = 0.62 * (0.55 + 0.45 * smoothstep(0.3, 0.9, gLand.w)) * aB.y * mix(lush * mix(0.62, 1.15, stand), 1.75, plot.y) * mix(1.0, 0.45, smoothstep(0.02, 0.3, plot.x)) * (1.0 + 0.45 * seed - 0.25 * weed) * grow; vec2 dir = vec2(sin(aB.x), cos(aB.x)), root = tuft + dir * aB.w * (1.0 + t);
  // the wind: slow gusts crossing the field, and a quick flutter in each blade
  float gust = vn(tuft / 13.0 - vec2(uT * 0.9, uT * 0.35)), sway = (gust * gust * 0.9 + 0.12 * sin(uT * 3.1 + rnd * 40.0 + tuft.x)) * uWind;
  vec2 lean = dir * aB.z * 0.55 + vec2(0.92, 0.38) * sway * 0.75; vec2 push = (mk.yz * 2.0 - 1.0) * 1.1 + dir * 0.5;
  for (int i = 0; i < 4; i++) { float age = uT - uWave[i].z; if (age > 1.6) continue; vec2 o = tuft - uWave[i].xy; float d = length(o), front = age * 34.0, R = 15.0 * uWave[i].w; if (d > R * 1.4 || d > front) continue; float hit = exp(-(front - d) / 9.0 * 1.1) * (1.0 - smoothstep(R * 0.4, R * 1.4, d)); lean += o / max(d, 0.5) * hit * 1.5; }
  lean *= min(1.0, 1.25 / max(length(lean), 0.01)); lean = mix(lean, push, mk.x); h *= mix(1.0, 0.5, mk.x); if (mk.x > 0.95 || max(abs(tuft.x), abs(tuft.y)) > ${(HALF - 2).toFixed(1)}) h = 0.0; // a floor or a crater: nothing grows
  // under a tank it lies flat, and along its sides it is pressed outward: nothing comes up through the hull
  for (int i = 0; i < 6; i++) { if (uHalf[i].x <= 0.0) continue; vec2 o = tuft - uHull[i].xy; if (dot(o, o) > 49.0) continue; vec2 ax = uHull[i].zw, l = vec2(o.x * ax.y - o.y * ax.x, dot(o, ax)), q = abs(l) - uHalf[i]; float d = length(max(q, 0.0)); if (d > 0.7) continue;
    float k = 1.0 - smoothstep(0.1, 0.7, d); vec2 e = q.x > q.y ? vec2(ax.y, -ax.x) * sign(l.x) : ax * sign(l.y); lean = mix(lean, e * 1.15, k); h *= mix(1.0, d > 0.0 ? 0.5 : 0.22, k); }
  vClump = vec2((floor(hsh(tuft * 11.3 + aB.x) * 4.0) + (hsh(tuft * 2.9) > 0.5 ? step(0.0, aA.w) : 1.0 - step(0.0, aA.w)) * 0.98 + 0.01) / 4.0, 1.0 - t);
  float up = mix(sqrt(max(0.1, 1.0 - dot(lean, lean) * 0.5)), 0.12, mk.x);
  vec2 side = vec2(dir.y, -dir.x); float wide = aA.w * (1.0 + 0.3 * weed - 0.35 * seed) * (0.6 + 0.4 * grow) * step(0.02, grow) * (1.0 + min(dist, uMid) * 0.006);
  gPos = vec3(root.x + side.x * wide + lean.x * h * t * t, y - 0.03 + h * t * up, root.y + side.y * wide + lean.y * h * t * t);
  gNor = normalize(vec3(gLand.y + lean.x * 0.25 * t, 1.0, gLand.z + lean.y * 0.25 * t));
  vec3 base = fieldTint(tuft); float dry = smoothstep(0.62, 0.9, rnd * 0.5 + vn(tuft / 5.0) * 0.5);
  // its roots take the colour of the soil it stands in, and its tip is only a little brighter than the field: from a tank's
  // height it is one meadow, not a thousand separate blades
  vec3 field = vec3(0.122, 0.150, 0.045) * base * 1.9;
  vCol = mix(field, vec3(0.30, 0.25, 0.12), dry * 0.55) * mix(0.62, 1.22, t) * (0.9 + 0.2 * rnd) * (1.0 + sway * 0.3 * t);
  vCol = mix(vCol, vec3(0.34, 0.27, 0.15) * (0.7 + 0.5 * t), seed * (0.35 + 0.6 * step(0.5, t))); vCol = mix(vCol, vec3(0.085, 0.135, 0.040) * (0.7 + 0.6 * t), weed);
  vCol = mix(vCol, field * 1.3, smoothstep(uMid * 0.12, uMid * 0.7, dist) * 0.86);
  { float thin = 1.0 - smoothstep(0.35, 0.8, gLand.w); vCol = mix(vCol, vec3(0.37, 0.355, 0.165) * mix(0.8, 1.2, t) * (0.9 + 0.2 * rnd), thin * 0.85 * (1.0 - plot.y)); } // thin grass on stony ground is dry, and pale as the ground is
  vCol = mix(vCol, vec3(0.52, 0.36, 0.11) * mix(0.35, 1.25, t) * (0.85 + 0.3 * rnd), plot.y); vCol = mix(vCol, vec3(0.16, 0.12, 0.06), mk.x * 0.55);
  vCol *= mix(vec3(1.0), vec3(0.62, 0.65, 0.66), plot.w);
  // the sun behind it shines through the blade
  vec3 look = normalize(vec3(tuft.x, y, tuft.y) - uEye); vCol *= 1.0 + 0.75 * pow(max(dot(look, uSun), 0.0), 2.0) * (0.45 + 0.55 * t);
  float fl = hsh(tuft * 3.7 + 5.0); vBloom = plot.y > 0.2 || fl < 0.94 || mk.x > 0.3 ? vec3(0.0) : fl > 0.985 ? vec3(0.75, 0.10, 0.05) : fl > 0.965 ? vec3(0.85, 0.80, 0.68) : vec3(0.80, 0.55, 0.08); // wildflowers
}`).replace('#include <beginnormal_vertex>', 'blade(); vec3 objectNormal = gNor;').replace('#include <begin_vertex>', 'vec3 transformed = gPos;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCol; varying vec3 vBloom; varying vec2 vClump; uniform sampler2D tClump;').replace('#include <color_fragment>', `vec4 cl = texture2D(tClump, vClump); vec2 dx = dFdx(vClump) * vec2(${SHEET}.0, ${SHEET / 4}.0), dy = dFdy(vClump) * vec2(${SHEET}.0, ${SHEET / 4}.0); float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))); float head = smoothstep(0.25, 0.6, cl.r - cl.g); vec3 leaf = vCol * (0.25 + mix(cl.g, 0.65, head) * 1.12); diffuseColor = vec4(mix(leaf, vBloom, head * step(0.01, vBloom.r)), min(1.0, cl.a * (1.0 + lod * 0.3)));`)
        .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); // both sides of a blade are lit like the field
    };
    mat.customProgramCacheKey = () => 'iron-grass'; return mat; };
    const k = quality === 'high' ? 1.35 : quality === 'low' ? 0.6 : 0.85;
    const add = (g: THREE.InstancedBufferGeometry, r0: number, r1: number) => { const n = Math.ceil(((r1 * 2) / TILE + 3) ** 2), at = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iTile', at); g.instanceCount = 0; const m = new THREE.Mesh(g, make(r0, r1)); m.frustumCulled = false; m.receiveShadow = quality !== 'low'; this.group.add(m); this.layers.push({ mesh: m, at, r0, r1 }); };
    add(cards(Math.round(330 * k), 2, 0.52, 3), 0, near); add(cards(Math.round(170 * k), 2, 0.7, 4), near, far); add(cards(Math.round(75 * k), 1, 1.0, 6), far, out);
    this.group.name = 'grass';
  }
  private hull = Array.from({ length: 6 }, () => new THREE.Vector4()); private half = Array.from({ length: 6 }, () => new THREE.Vector2());
  /** where the tanks stand: the grass gives way to the six nearest */
  tanks(feet: { p: THREE.Vector3; q: THREE.Quaternion; len: number; wid: number }[], eye: THREE.Vector3) {
    const L = feet.map((o) => ({ o, d: o.p.distanceToSquared(eye) })).filter((q) => q.d < 70 * 70 && q.o.p.y - groundAt(this.T, q.o.p.x, q.o.p.z) < 1.4).sort((a, b) => a.d - b.d); const f = new THREE.Vector3();
    for (let i = 0; i < 6; i++) { const o = L[i]?.o; if (!o) { this.half[i].set(0, 0); continue; } f.set(0, 0, 1).applyQuaternion(o.q); const n = Math.hypot(f.x, f.z) || 1; this.hull[i].set(o.p.x, o.p.z, f.x / n, f.z / n); this.half[i].set(o.wid / 2 + 0.05, o.len / 2 + 0.05); }
  }
  /** less than 1 on a machine that cannot keep up */ ease = 1; private reach = 60; private nextWave = 0;
  /** a gun goes off, or a shell: the grass lies down in a ring that runs outward */
  wave(x: number, z: number, power: number) { const w = this.u.uWave.value as THREE.Vector4[]; w[this.nextWave++ % w.length].set(x, z, this.u.uT.value, power); }
  /** pick the tiles in view; the taller the camera flies, the less there is to see */
  update(dt: number, cam: THREE.Camera) {
    const c = cam.position, T = this.T; this.u.uT.value += dt; (this.u.uEye.value as THREE.Vector3).copy(c); const up = c.y - groundAt(T, c.x, c.z); this.group.visible = up < this.reach; if (!this.group.visible) return;
    this.marks.follow(c.x, c.z); this.fr.setFromProjectionMatrix(this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const E = this.ease; this.u.uFar.value = this.reach * E; for (const L of this.layers) { if (L.r0 >= this.reach * E) { L.mesh.visible = false; continue; }
      let n = 0; const A = L.at.array as Float32Array, r = L.r1 + TILE, x0 = Math.floor((c.x - r) / TILE), x1 = Math.floor((c.x + r) / TILE), z0 = Math.floor((c.z - r) / TILE), z1 = Math.floor((c.z + r) / TILE);
      for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
        const x = i * TILE, z = j * TILE, mx = x + TILE / 2, mz = z + TILE / 2, y = groundAt(T, mx, mz), ax = Math.abs(mx - c.x), az = Math.abs(mz - c.z), dy = Math.abs(y - c.y), H = TILE / 2; if (Math.hypot(ax + H, az + H, dy + 4) < L.r0 * 0.6 || Math.hypot(Math.max(0, ax - H), Math.max(0, az - H), Math.max(0, dy - 4)) > Math.min(L.r1, this.reach * E) || Math.max(Math.abs(mx), Math.abs(mz)) > SIZE / 2 - TILE) continue;
        this.box.min.set(x, y - 5, z); this.box.max.set(x + TILE, y + 5, z + TILE); if (!this.fr.intersectsBox(this.box)) continue;
        if (n * 2 + 1 < A.length) { A[n * 2] = x; A[n * 2 + 1] = z; n++; }
      }
      (L.mesh.geometry as THREE.InstancedBufferGeometry).instanceCount = n; L.mesh.visible = n > 0; L.at.needsUpdate = true;
    }
  }
}
