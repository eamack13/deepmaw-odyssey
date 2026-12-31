// Armour: what a tank is made of, and what one shot does to it (docs/iron-tide-combat.md, section 5). The plates are cut from
// the very shapes that are drawn (tankModel.ts hands them over), so what you see is what you hit. Pure sums: no dice, no
// drawing, no physics engine. The damage, the sight's verdict, the enemy gunners and the tests all call `shoot`.
import * as THREE from 'three';
import { shotResult, type Round, type Result } from './irontide-war-ballistics';

/** which part of the tank a shape turns with */
export type Space = 'hull' | 'turret' | 'gun';
export type PartId = 'hull' | 'belly' | 'turret' | 'shield' | 'left track' | 'right track';
/** a drawn shape handed over by the model: corner points in its own space (x, y, z, x, y, z ...) and its triangles' normals */
export interface Form { id: PartId; space: Space; pos: ArrayLike<number> }
export interface PlateFace { n: THREE.Vector3; d: number; name: string; /** its share of the front, side, rear or top figure, and which */ k: number; of: 0 | 1 | 2 | 3; at: THREE.Vector3; area: number }
export interface Part { id: PartId; space: Space; faces: PlateFace[] }
export type ModuleId = 'driver' | 'gunner' | 'loader' | 'ammo' | 'engine' | 'fuel' | 'breech' | 'ring';
export interface Module { id: ModuleId; space: Space; c: THREE.Vector3; h: THREE.Vector3 }
export interface Frame { /** where the turret stands on the hull, and the gun on the turret */ turret: THREE.Vector3; gun: THREE.Vector3; cal: number }
export interface Armour { parts: Part[]; modules: Module[]; frame: Frame; /** the drawn plates it was cut from */ forms: Form[] }
export interface Stance { pos: THREE.Vector3; q: THREE.Quaternion; yaw: number; pitch: number }

const TRACK = 25;
/** the name of a plate and how thick it is, from the way it faces: a plate that leans is rolled thinner, so that square on it is worth its figure */
function naming(id: PartId, n: THREE.Vector3): { name: string; k: number; of: 0 | 1 | 2 | 3 } {
  const flat = Math.max(0.36, Math.hypot(n.x, n.z)), side = Math.abs(n.x), round = Math.abs(Math.atan2(n.x, n.z));
  if (id.endsWith('track')) return { name: 'tracks', k: 1, of: 1 };
  if (id === 'shield') return { name: 'gun shield', k: 1.12, of: 0 };
  if (n.y < -0.8 && n.z < 0.25) return { name: 'belly', k: 0.7, of: 3 };
  if (id === 'turret') return n.y > 0.84 ? { name: 'turret roof', k: 1, of: 3 } : round < 0.8 ? { name: 'turret front', k: flat, of: 0 } : round > 2.2 ? { name: 'turret rear', k: flat, of: 2 } : { name: 'turret side', k: flat, of: 1 };
  if (n.y > 0.94) return { name: 'deck', k: 1, of: 3 };
  if (side > Math.abs(n.z)) return { name: id === 'belly' ? 'lower side' : 'side', k: flat, of: 1 };
  return n.z > 0 ? { name: id === 'belly' ? 'lower front' : 'upper front', k: id === 'belly' ? flat * 0.8 : flat, of: 0 } : { name: 'rear', k: flat, of: 2 };
}
/** the flat faces round a drawn convex shape */
export function faces(id: PartId, P: ArrayLike<number>): PlateFace[] {
  const out: { n: THREE.Vector3; sum: THREE.Vector3; at: THREE.Vector3; area: number }[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), mid = new THREE.Vector3(), N = P.length / 3; for (let i = 0; i < N; i++) mid.add(a.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])); mid.divideScalar(N);
  for (let i = 0; i + 2 < N; i += 3) {
    a.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); b.set(P[i * 3 + 3], P[i * 3 + 4], P[i * 3 + 5]); c.set(P[i * 3 + 6], P[i * 3 + 7], P[i * 3 + 8]); const n = b.clone().sub(a).cross(c.clone().sub(a)), ar = n.length() / 2; if (ar < 1e-4) continue; n.normalize(); const m = a.clone().add(b).add(c).divideScalar(3); if (n.dot(m.clone().sub(mid)) < 0) n.negate();
    const f = out.find((q) => q.n.dot(n) > 0.992); if (f) { f.sum.addScaledVector(n, ar); f.at.addScaledVector(m, ar); f.area += ar; } else out.push({ n, sum: n.clone().multiplyScalar(ar), at: m.multiplyScalar(ar), area: ar });
  }
  if (!out.some((f) => f.n.y < -0.9)) { let y = Infinity, ax = 0, az = 0; for (let i = 0; i < N; i++) { y = Math.min(y, P[i * 3 + 1]); ax += P[i * 3] / N; az += P[i * 3 + 2] / N; } const n = new THREE.Vector3(0, -1, 0); out.push({ n, sum: n.clone(), at: new THREE.Vector3(ax, y, az), area: 1 }); } // (a cast turret is drawn without a floor)
  return out.map((f) => { const n = f.sum.normalize(); let d = -Infinity; for (let i = 0; i < N; i++) d = Math.max(d, P[i * 3] * n.x + P[i * 3 + 1] * n.y + P[i * 3 + 2] * n.z); return { n, d, ...naming(id, n), at: f.at.divideScalar(f.area), area: f.area }; });
}
export const mmOf = (f: PlateFace, armor: readonly number[]) => (f.name === 'tracks' ? TRACK : armor[f.of] * f.k);

/** into a part's own space, and back out again */
const HALF = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
function place(A: Armour, pose: Stance, space: Space) { const q = pose.q.clone(), p = pose.pos.clone(); if (space !== 'hull') { p.add(A.frame.turret.clone().applyQuaternion(q)); q.multiply(HALF.setFromAxisAngle(Y, pose.yaw)); if (space === 'gun') { p.add(A.frame.gun.clone().applyQuaternion(q)); q.multiply(HALF.setFromAxisAngle(X, -pose.pitch)); } } return { p, q, inv: q.clone().invert() }; }
type Places = Record<Space, ReturnType<typeof place>>;
const places = (A: Armour, pose: Stance): Places => ({ hull: place(A, pose, 'hull'), turret: place(A, pose, 'turret'), gun: place(A, pose, 'gun') });

export interface Struck { part: Part; face: PlateFace; t: number; out: number; n: THREE.Vector3 }
/** every part a straight line goes into, nearest first, as far as `far` metres */
export function through(A: Armour, pose: Stance, from: THREE.Vector3, dir: THREE.Vector3, far = 1e4, W = places(A, pose)): Struck[] {
  const hits: Struck[] = [], o = new THREE.Vector3(), d = new THREE.Vector3();
  for (const part of A.parts) {
    const w = W[part.space]; o.copy(from).sub(w.p).applyQuaternion(w.inv); d.copy(dir).applyQuaternion(w.inv); let t0 = 0, t1 = far, f: PlateFace | null = null;
    for (const g of part.faces) { const den = g.n.dot(d), num = g.d - g.n.dot(o); if (Math.abs(den) < 1e-9) { if (num < 0) { t1 = -1; break; } continue; } const t = num / den; if (den < 0) { if (t > t0) { t0 = t; f = g; } } else if (t < t1) t1 = t; if (t0 > t1) break; }
    if (f && t0 <= t1) hits.push({ part, face: f, t: t0, out: t1, n: f.n.clone().applyQuaternion(w.q) });
  }
  return hits.sort((a, b) => a.t - b.t);
}

export interface Shot { /** metres to the first thing it met */ t: number; at: THREE.Vector3; n: THREE.Vector3; plate: string; of: number; mm: number; ang: number; res: Result; /** the track it broke on the way */ track: 'left' | 'right' | null; inside: ModuleId[]; /** for the hit camera: where it went in, how far, and its fragments */ enter: THREE.Vector3 | null; deep: number; frags: { dir: THREE.Vector3; len: number }[]; part: PartId }
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/** how far along a line a box is met, or -1 */
function boxAt(m: Module, o: THREE.Vector3, d: THREE.Vector3, far: number) { let a = 0, b = far; for (const k of ['x', 'y', 'z'] as const) { const q = m.c[k] - o[k]; if (Math.abs(d[k]) < 1e-9) { if (Math.abs(q) > m.h[k]) return -1; continue; } const u = (q - m.h[k]) / d[k], v = (q + m.h[k]) / d[k]; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); } return a <= b ? a : -1; }

/** One shot along a straight line, start to finish: what it met, whether it went through, and what it broke inside. The same line always gives the same answer. */
export function shoot(A: Armour, armor: readonly number[], pose: Stance, from: THREE.Vector3, dir: THREE.Vector3, round: Round, dist: number, far = 1e4): Shot | null {
  const W = places(A, pose), hits = through(A, pose, from, dir, far, W); if (!hits.length) return null;
  let track: Shot['track'] = null, pen = round, first = hits[0], h = hits[0], res: Result | null = null, ang = 0, mm = 0;
  for (const q of hits) {
    h = q; mm = mmOf(q.face, armor); ang = Math.acos(Math.min(1, Math.max(0, -q.n.dot(dir)))); res = shotResult(pen, mm, ang, dist);
    if (!q.part.id.endsWith('track')) break;
    // the running gear breaks, and takes its share of the shell on the way through
    if (res.what === 'penetrated') { track = q.part.id === 'left track' ? 'left' : 'right'; pen = { ...round, pen: Math.max(1, round.pen - res.eff) }; res = { ...res, what: 'broke', why: 'Hit the tracks' }; if (round.kind === 'he') break; } else break;
  }
  const at = from.clone().addScaledVector(dir, first.t), base = { t: first.t, at, n: first.n, plate: h.face.name, of: h.face.of, mm, ang, track, part: h.part.id };
  if (res!.what !== 'penetrated') return { ...base, res: track ? { ...res!, what: 'broke', why: 'Hit the tracks' } : res!, inside: [], enter: null, deep: 0, frags: [] };
  // inside: the shell carries on with what it has left, and a cone of fragments goes with it
  const enter = from.clone().addScaledVector(dir, h.t), deep = Math.min(Math.max(0.3, h.out - h.t), 1 + res!.left * 0.02), seed = Math.round(enter.clone().sub(pose.pos).applyQuaternion(pose.q.clone().invert()).multiplyScalar(20).dot(new THREE.Vector3(1, 17, 289))), side = new THREE.Vector3(1, 0.3, 0.2).cross(dir).normalize(), up = side.clone().cross(dir), frags: Shot['frags'] = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832 + hash(seed + i) * 0.5, r = Math.tan(0.262 * Math.sqrt(hash(seed * 3 + i * 7 + 1))); frags.push({ dir: dir.clone().addScaledVector(side, Math.cos(a) * r).addScaledVector(up, Math.sin(a) * r).normalize(), len: 2.5 }); }
  const inside: ModuleId[] = [], o = new THREE.Vector3(), d = new THREE.Vector3();
  for (const m of A.modules) { const w = W[m.space]; o.copy(enter).sub(w.p).applyQuaternion(w.inv); let k = boxAt(m, o, d.copy(dir).applyQuaternion(w.inv), deep) >= 0 ? 3 : 0; if (!k) for (const f of frags) if (boxAt(m, o, d.copy(f.dir).applyQuaternion(w.inv), f.len) >= 0) k++; if (k >= 3 && !inside.includes(m.id)) inside.push(m.id); }
  return { ...base, res: res!, inside, enter, deep, frags };
}

/** from a burst at `p`: how far the tank's body is, and the thinnest plate that faces it */
export function facing(A: Armour, armor: readonly number[], pose: Stance, p: THREE.Vector3): { d: number; mm: number; at: THREE.Vector3 } {
  const W = places(A, pose), o = new THREE.Vector3(); let d = Infinity, mm = Infinity, at = p.clone();
  for (const part of A.parts) {
    const w = W[part.space]; o.copy(p).sub(w.p).applyQuaternion(w.inv); let s = -Infinity, f = part.faces[0]; for (const g of part.faces) { const q = g.n.dot(o) - g.d; if (q > s) { s = q; f = g; } if (q > 0 && !part.id.endsWith('track') && g.name !== 'belly' && g.area > 0.15) mm = Math.min(mm, mmOf(g, armor) / Math.max(0.3, q / Math.max(0.01, o.distanceTo(g.at)))); }
    if (s < d) { d = s; at = p.clone().addScaledVector(f.n.clone().applyQuaternion(w.q), -Math.max(0, s)); }
  }
  return { d: Math.max(0, d), mm: Number.isFinite(mm) ? mm : armor[3], at };
}
/** what a burst does at that distance through that plate */
/** a bomb: deadly to 16 m, hurts to 30 */
export const bombBlast = (full: number, d: number, mm: number) => (full * (d < 16 ? 1 : d >= 30 ? 0 : (1 - (d - 16) / 14) ** 2)) / (1 + mm / Math.max(30, full / 5));
export const blast = (full: number, d: number, radius: number, mm: number) => (d >= radius ? 0 : full * (1 - d / radius) ** 2) / (1 + mm / Math.max(30, full / 5));

/** the best place to aim at from `eye`: through a plate if any gives way, else at the tracks. `at` is in the world. */
export function weakSpot(A: Armour, armor: readonly number[], pose: Stance, eye: THREE.Vector3, round: Round): { at: THREE.Vector3; pierce: boolean; tracks: boolean; margin: number; plate: string } {
  const W = places(A, pose), n = new THREE.Vector3(), c = new THREE.Vector3(), to = new THREE.Vector3(), dist = eye.distanceTo(pose.pos); let best: ReturnType<typeof weakSpot> | null = null, bs = -Infinity, belt: THREE.Vector3 | null = null, bt = 0.2, most = 0;
  for (const part of A.parts) for (const f of part.faces) {
    if (f.area < 0.25) continue; const w = W[part.space]; n.copy(f.n).applyQuaternion(w.q); c.copy(f.at).applyQuaternion(w.q).add(w.p); to.copy(c).sub(eye).normalize(); const face = -n.dot(to); if (face < 0.15) continue;
    if (part.id.endsWith('track')) { if (face * f.area > bt) { bt = face * f.area; belt = c.clone(); } continue; }
    const r = shotResult(round, mmOf(f, armor), Math.acos(Math.min(1, face)), dist), go = r.what === 'penetrated', margin = r.pen / r.eff, show = Math.min(5, f.area * face); most = Math.max(most, margin); const score = (go ? 10 + Math.min(1.5, margin) * 2 : r.what === 'bounced' ? -6 : 0) + show; if (score > bs) { bs = score; best = { at: c.clone(), pierce: go, tracks: false, margin, plate: f.name }; }
  }
  if (!best || !best.pierce) if (belt) return { at: belt, pierce: false, tracks: true, margin: most, plate: 'tracks' };
  return best ?? { at: pose.pos.clone().add(new THREE.Vector3(0, 1, 0)), pierce: false, tracks: false, margin: 0, plate: 'side' };
}
