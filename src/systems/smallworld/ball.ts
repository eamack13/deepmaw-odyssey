// The ball itself: a planet 90 m in radius. Everything that moves on it or over it carries its own flat piece of ground with it (a
// Frame), slides that along the curve and never turns it: so there are no poles, no latitude, and walking or flying a full lap
// brings you back exactly as you left. Pure maths: tested in Node, drawn in src/realms/smallworld.
import * as THREE from 'three';
export const R = 90;
/** flight is the shared flight model, eight times smaller */
export const SCALE = 8;
type V3 = THREE.Vector3;
const Y = new THREE.Vector3(0, 1, 0), tA = new THREE.Vector3(), tB = new THREE.Vector3(), tQ = new THREE.Quaternion(), tI = new THREE.Quaternion();
export const from = (lat: number, lon: number): V3 => { const a = (lat * Math.PI) / 180, b = (lon * Math.PI) / 180; return new THREE.Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)); };

export class Frame {
  /** local to world: Y is up, X and Z lie on the ground */
  q = new THREE.Quaternion();
  constructor(n?: V3, toward?: V3) { if (n) this.set(n, toward); }
  set(n: V3, toward?: V3) { const u = tA.copy(n).normalize(), z = tB.copy(toward ?? (Math.abs(u.y) < 0.9 ? Y : new THREE.Vector3(0, 0, 1))); z.addScaledVector(u, -z.dot(u)); if (z.lengthSq() < 1e-9) z.set(1, 0, 0).addScaledVector(u, -u.x); z.normalize(); this.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(u, z), u, z)); return this; }
  clone() { const f = new Frame(); f.q.copy(this.q); return f; }
  up(o = new THREE.Vector3()) { return o.set(0, 1, 0).applyQuaternion(this.q); }
  /** where it is in the world, at a height above the sea */
  pos(h: number, o = new THREE.Vector3()) { return this.up(o).multiplyScalar(R + h); }
  /** slide along the ground by so many metres at height h, without turning */
  glide(dx: number, dz: number, h = 0) { const d = Math.hypot(dx, dz); if (d < 1e-9) return this; const t = tA.set(dx / d, 0, dz / d).applyQuaternion(this.q), ax = tB.set(0, 1, 0).applyQuaternion(this.q).cross(t).normalize(); this.q.premultiply(tQ.setFromAxisAngle(ax, d / (R + h))).normalize(); return this; }
  /** which way and how far, over the ground, to a point on the ball: metres east and north in this frame */
  to(n: V3, o = new THREE.Vector3()): V3 { const u = this.up(tA), c = Math.max(-1, Math.min(1, u.dot(n))), a = Math.acos(c); o.copy(n).addScaledVector(u, -c); const l = o.length(); if (l < 1e-9) return o.set(0, 0, 0); return o.multiplyScalar((a * R) / l).applyQuaternion(tI.copy(this.q).invert()).setY(0); }
  dist(n: V3) { return Math.acos(Math.max(-1, Math.min(1, this.up(tA).dot(n)))) * R; }
  /** a direction of theirs, said in ours */
  hear(f: Frame, v: V3, o = new THREE.Vector3()) { return o.copy(v).applyQuaternion(f.q).applyQuaternion(tI.copy(this.q).invert()); }
}

// ---------------------------------------------------------------- the land
export type LandId = 'hill' | 'cap' | 'wall' | 'city' | 'sand' | 'isles' | 'wood' | 'quiet';
export interface Land { id: LandId; name: string; n: V3; r: number; hills: number; /** its other islands */ more?: [V3, number][] }
export const LANDS: Land[] = [
  { id: 'hill', name: 'the Hill', n: from(40, 0), r: 0.23, hills: 0 },
  { id: 'cap', name: 'the Cold Cap', n: from(86, 200), r: 0.44, hills: 3.2 },
  { id: 'wall', name: 'the Long Wall Hills', n: from(22, 74), r: 0.46, hills: 6.4 },
  { id: 'city', name: 'the Lamp City', n: from(-8, 142), r: 0.38, hills: 0.7 },
  { id: 'sand', name: 'the Sand Triangles', n: from(-14, 28), r: 0.4, hills: 1.8 },
  { id: 'isles', name: 'the Rainy Isles', n: from(-46, 92), r: 0.17, hills: 2.2, more: [[from(-36, 108), 0.11], [from(-56, 112), 0.13], [from(-40, 76), 0.09]] },
  { id: 'wood', name: 'the Great Wood', n: from(8, -66), r: 0.5, hills: 2.6 },
  { id: 'quiet', name: 'the Quiet Sea', n: from(-34, -128), r: 0.17, hills: 1.4, more: [[from(-58, -40), 0.2], [from(24, -150), 0.12]] },
];
export const LAND = Object.fromEntries(LANDS.map((l) => [l.id, l])) as Record<LandId, Land>;
/** so many metres east and north of the middle of a land */
export function place(id: LandId, east: number, north: number): V3 { const f = new Frame(LAND[id].n), p = f.glide(-east, north).up(); return p.normalize(); }

// value noise on a lattice, smooth, the same every time
const hash = (x: number, y: number, z: number) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 ^ 0x5bd1e995); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const sm = (t: number) => t * t * (3 - 2 * t), clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), step = (a: number, b: number, v: number) => sm(clamp((v - a) / (b - a)));
export function noise(x: number, y: number, z: number) { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = sm(x - i), v = sm(y - j), w = sm(z - k), L = (a: number, b: number, t: number) => a + (b - a) * t; return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w) * 2 - 1; }

/** which land a point belongs to, and how far inland it is: 0 at the shore, 1 in the middle (negative: sea) */
export function landAt(n: V3): { id: LandId; inn: number } {
  let id: LandId = 'quiet', best = -9; const w = noise(n.x * 3.1 + 7, n.y * 3.1, n.z * 3.1) * 0.2 + noise(n.x * 8, n.y * 8 + 3, n.z * 8) * 0.07;
  for (const l of LANDS) for (const [c, r] of [[l.n, l.r] as [V3, number], ...(l.more ?? [])]) { const d = 1 - Math.acos(clamp(c.dot(n), -1, 1)) / r + w * (l.id === 'hill' ? 0.35 : 1); if (d > best) { best = d; id = l.id; } } return { id, inn: best };
}
function rough(n: V3): number {
  const { id, inn } = landAt(n), l = LAND[id]; if (inn < 0) return Math.max(-0.75, inn * 3.2) + 0.02;
  const k = noise(n.x * 6 + 20, n.y * 6, n.z * 6) * 0.65 + noise(n.x * 11, n.y * 11 + 9, n.z * 11) * 0.35, shore = step(0, 0.16, inn) * 0.55;
  if (id === 'hill') return shore + step(0.28, 1, inn) * 2.6;
  if (id === 'wall') return shore + step(0.1, 0.6, inn) * l.hills * (0.35 + 0.65 * Math.pow(1 - Math.abs(k), 2)); // ridges
  if (id === 'city') return shore + step(0.15, 0.4, inn) * 0.35;
  return shore + step(0.08, 0.6, inn) * l.hills * (0.5 + 0.5 * k);
}
/** flat places to stand and to build on: a point, how wide, and the height it is levelled to is the height at its middle */
const FLATS: [V3, number][] = []; const flatH: number[] = [];
export function level(n: V3, r: number) { FLATS.push([n, r]); flatH.push(Math.max(0.35, rough(n))); }
export function height(n: V3): number { let h = rough(n); for (let i = 0; i < FLATS.length; i++) { const d = Math.acos(clamp(FLATS[i][0].dot(n), -1, 1)) * R, r = FLATS[i][1]; if (d < r * 1.9) h += (flatH[i] - h) * step(r * 1.9, r, d); } return h; }

// ---------------------------------------------------------------- the ground as it is drawn: six faces of squares
export const N = 72;
const FACES: [V3, V3, V3][] = ([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as [number, number, number][]).map((a) => { const n = new THREE.Vector3(...a), u = Math.abs(n.y) > 0.5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), v = new THREE.Vector3().crossVectors(n, u); return [n, u, v]; });
/** the unit vector of a grid point; the tangent makes the squares nearly equal */
export function gridAt(f: number, i: number, j: number, o = new THREE.Vector3()) { const [n, u, v] = FACES[f], a = Math.tan((i / N - 0.5) * Math.PI * 0.5), b = Math.tan((j / N - 0.5) * Math.PI * 0.5); return o.copy(n).addScaledVector(u, a).addScaledVector(v, b).normalize(); }
let H: Float32Array[] | null = null;
export function grid(): Float32Array[] { if (H) return H; const o = new THREE.Vector3(); H = FACES.map((_, f) => { const a = new Float32Array((N + 1) * (N + 1)); for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) a[j * (N + 1) + i] = height(gridAt(f, i, j, o)); return a; }); return H; }
/** the height of the drawn ground under a point: exactly the triangle you see, so feet never sink or float */
export function ground(n: V3): number {
  const G = grid(), ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z), f = ax >= ay && ax >= az ? (n.x > 0 ? 0 : 1) : ay >= az ? (n.y > 0 ? 2 : 3) : n.z > 0 ? 4 : 5, [d, u, v] = FACES[f], k = n.dot(d);
  const x = clamp((Math.atan(n.dot(u) / k) / (Math.PI * 0.5) + 0.5) * N, 0, N - 1e-6), y = clamp((Math.atan(n.dot(v) / k) / (Math.PI * 0.5) + 0.5) * N, 0, N - 1e-6), i = Math.floor(x), j = Math.floor(y), s = x - i, t = y - j, a = G[f], at = (p: number, q: number) => a[q * (N + 1) + p];
  return s + t <= 1 ? at(i, j) + (at(i + 1, j) - at(i, j)) * s + (at(i, j + 1) - at(i, j)) * t : at(i + 1, j + 1) + (at(i, j + 1) - at(i + 1, j + 1)) * (1 - s) + (at(i + 1, j) - at(i + 1, j + 1)) * (1 - t);
}

// ---------------------------------------------------------------- walking
export interface Post { n: V3; r: number; /** how high it reaches above the ground it stands on */ h: number }
const GRAV = 13.2, JUMP = 7.2;
/** On foot. Directions are in its own frame; `face` is the way the body looks. Wading slows you; nothing here can hold you fast. */
export class Walker {
  f: Frame; h: number; vy = 0; on = true; face = 0; walk = 0; moving = false; air = 0; wet = false; walked = 0; private buf = 0; private coy = 0;
  constructor(n: V3, public posts: Post[] = [], toward?: V3) { this.f = new Frame(n, toward); this.h = ground(this.f.up()); }
  get n() { return this.f.up(); }
  put(n: V3, toward?: V3) { this.f.set(n, toward); this.h = this.floor(); this.vy = 0; this.on = true; }
  floor() { return ground(this.f.up()); }
  step(dt: number, mx: number, mz: number, jump: boolean, speed = 4.4) {
    const ev = { jumped: false, landed: 0 }, l = Math.hypot(mx, mz); this.moving = l > 0.01; this.wet = this.h < -0.12;
    if (this.moving) { const v = speed * (this.wet ? 0.72 : 1) * Math.min(1, l) * dt; this.f.glide((mx / l) * v, (mz / l) * v, this.h); this.walked += v; let d = Math.atan2(mx, mz) - this.face; d = Math.atan2(Math.sin(d), Math.cos(d)); this.face += d * Math.min(1, dt * 12); if (this.on) this.walk += v * 1.95; }
    for (const p of this.posts) { const t = this.f.to(p.n), d = Math.hypot(t.x, t.z), m = p.r + 0.28; if (d < m && this.h < ground(p.n) + p.h - 0.05) { if (d < 1e-4) this.f.glide(m, 0); else this.f.glide((-t.x / d) * (m - d), (-t.z / d) * (m - d)); } }
    this.buf = jump ? 0.14 : Math.max(0, this.buf - dt); this.coy = this.on ? 0.1 : Math.max(0, this.coy - dt); if (this.buf > 0 && this.coy > 0) { this.vy = JUMP; this.on = false; this.buf = this.coy = 0; ev.jumped = true; }
    let g = this.floor(); for (const p of this.posts) { const top = ground(p.n) + p.h; if (p.h < 3 && this.f.dist(p.n) < p.r && this.h >= top - 0.06) g = Math.max(g, top); }
    if (!this.on || this.h > g + 0.12) { this.on = false; this.vy = Math.max(-24, this.vy - GRAV * (Math.abs(this.vy) < 1.6 ? 0.6 : 1) * dt); this.h += this.vy * dt; this.air += dt; if (this.h <= g && this.vy <= 0) { ev.landed = this.air > 0.2 ? Math.min(1, -this.vy / 12) : 0; this.h = g; this.vy = 0; this.on = true; this.air = 0; } }
    else { this.h = g; this.air = 0; } return ev;
  }
}
