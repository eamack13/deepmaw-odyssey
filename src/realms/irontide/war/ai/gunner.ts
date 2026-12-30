// The gunner: picks what is worth shooting at and where on it, lays the gun with an error that drifts slowly and shrinks
// as the crew watches its shells land, and waits for the gun to settle. Where a shell goes
// through is armour.ts's business (weakSpot), the same sums as the player's sight.
import * as THREE from 'three';

export interface Gun { on: number; /** metres off at 400 m, and which way */ err: number; way: number; settle: number; vx: number; vz: number; /** seconds until the last shell is seen to land */ land: number; /** how well it had each of its other targets */ knew: Map<number, number> }
export const newGun = (): Gun => ({ on: -1, err: 2.5, way: 0, settle: 0, vx: 0, vz: 0, land: 0, knew: new Map() });
/** the error, in metres across and up, on a target this far off; it swings slowly, never jumps */
export function errorAt(g: Gun, dist: number) { const s = g.err * Math.max(0.3, dist / 400); return { across: Math.cos(g.way) * s, up: Math.sin(g.way * 0.7 + 1) * s * 0.28 }; }
/** a moment passes: the error drifts, the watched shell lands and is corrected for, a target that swerves throws the gunner off */
export function track(g: Gun, id: number, v: { x: number; z: number }, dt: number, fresh: number, least: number, roll: () => number) {
  if (g.on !== id) { if (g.on !== -1) g.knew.set(g.on, g.err); g.on = id; g.err = Math.min(fresh, (g.knew.get(id) ?? fresh) * 1.25); g.way = roll() * 6.283; g.settle = 0; g.land = 0; g.vx = v.x; g.vz = v.z; }
  g.way += dt * 0.22; if (g.land > 0 && (g.land -= dt) <= 0) g.err = Math.max(least, g.err * 0.72);
  const dv = Math.hypot(v.x - g.vx, v.z - g.vz); if (dv > 3.5) { g.err = Math.min(fresh, g.err + dv * 0.1); g.vx = v.x; g.vz = v.z; }
}
