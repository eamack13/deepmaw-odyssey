// The gunner: picks what is worth shooting at and where on it, lays the gun with an error that drifts slowly and shrinks
// as the crew watches its shells land, and waits for the gun to settle. The same sums the player's sight uses decide what
// a shell will go through.
import * as THREE from 'three';
import { strike } from '../ballistics';

export interface Gun { on: number; /** metres off at 400 m, and which way */ err: number; way: number; settle: number; vx: number; vz: number; /** seconds until the last shell is seen to land */ land: number; /** how well it had each of its other targets */ knew: Map<number, number> }
export const newGun = (): Gun => ({ on: -1, err: 2.5, way: 0, settle: 0, vx: 0, vz: 0, land: 0, knew: new Map() });
export interface Box { len: number; wid: number; hgt: number }
/** the best place on a hull to hit from where the gunner stands: the point (in the hull's own space) and whether a shell would go through there */
export function weakSpot(hull: Box, armor: readonly number[], pen: number, toMe: THREE.Vector3): { at: THREE.Vector3; pierce: boolean; tracks: boolean; margin: number } {
  const d = Math.hypot(toMe.x, toMe.z) || 1, fz = toMe.z / d, fx = toMe.x / d, sx = Math.sign(fx) || 1; let best = { at: new THREE.Vector3(0, 0.2, 0), pierce: false, tracks: false, margin: -1 }, bs = -Infinity;
  const faces = [{ c: fz, a: armor[0], w: hull.wid, at: [0, 0.15, hull.len * 0.42] }, { c: -fz, a: armor[2], w: hull.wid, at: [0, 0.15, -hull.len * 0.42] }, { c: Math.abs(fx), a: armor[1], w: hull.len, at: [sx * hull.wid * 0.42, 0.25, 0] }] as const;
  for (const f of faces) { if (f.c < 0.12) continue; const s = strike(f.a, Math.acos(Math.min(1, f.c)), pen), margin = pen / s.eff, show = f.w * f.c, go = s.what === 'pierce' || s.what === 'maybe', score = (go ? 10 + Math.min(1.5, margin) * 2 : s.what === 'bounce' ? -6 : 0) + Math.min(5, show); if (score > bs) { bs = score; best = { at: new THREE.Vector3(...f.at), pierce: go, tracks: false, margin }; } }
  if (!best.pierce && Math.abs(fx) > 0.3) best = { at: new THREE.Vector3(sx * hull.wid * 0.45, -hull.hgt * 0.3, 0), pierce: false, tracks: true, margin: best.margin }; // nothing goes through: stop it moving
  return best;
}
/** the error, in metres across and up, on a target this far off; it swings slowly, never jumps */
export function errorAt(g: Gun, dist: number) { const s = g.err * Math.max(0.3, dist / 400); return { across: Math.cos(g.way) * s, up: Math.sin(g.way * 0.7 + 1) * s * 0.28 }; }
/** a moment passes: the error drifts, the watched shell lands and is corrected for, a target that swerves throws the gunner off */
export function track(g: Gun, id: number, v: { x: number; z: number }, dt: number, fresh: number, least: number, roll: () => number) {
  if (g.on !== id) { if (g.on !== -1) g.knew.set(g.on, g.err); g.on = id; g.err = Math.min(fresh, (g.knew.get(id) ?? fresh) * 1.25); g.way = roll() * 6.283; g.settle = 0; g.land = 0; g.vx = v.x; g.vz = v.z; }
  g.way += dt * 0.22; if (g.land > 0 && (g.land -= dt) <= 0) g.err = Math.max(least, g.err * 0.72);
  const dv = Math.hypot(v.x - g.vx, v.z - g.vz); if (dv > 3.5) { g.err = Math.min(fresh, g.err + dv * 0.1); g.vx = v.x; g.vz = v.z; }
}
