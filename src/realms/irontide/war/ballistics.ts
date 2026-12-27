// Where shells go and what armour does to them: the sums shared by the guns, the crosshair and the tests.
import { GRAVITY } from './physics';

/** the gun elevation (relative to the horizontal) that lands a shell of speed v on a point d away and dy above; null if it is out of reach */
export function solve(d: number, dy: number, v: number): number | null {
  const v2 = v * v, disc = v2 * v2 - GRAVITY * (GRAVITY * d * d + 2 * dy * v2);
  return disc < 0 ? null : Math.atan((v2 - Math.sqrt(disc)) / (GRAVITY * d));
}
/** a howitzer fires at one steep angle and picks its charge: the speed that lands a shell d away and dy above */
export function lobSpeed(d: number, dy: number, angle: number) {
  const c = Math.cos(angle), k = d * Math.tan(angle) - dy; return Math.min(400, Math.sqrt((GRAVITY * d * d) / (2 * c * c * Math.max(1, k))));
}
export const lobTime = (d: number, v: number, angle: number) => d / (v * Math.cos(angle));

export type Plate = 0 | 1 | 2 | 3;
export const PLATES = ['front', 'side', 'rear', 'top'] as const;
/** which plate a surface normal belongs to, in the hull's own space (z forward) */
export function plateOf(n: { x: number; y: number; z: number }): Plate { const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z); return y > x && y > z ? 3 : z >= x ? (n.z > 0 ? 0 : 2) : 1; }
/** steeper than this (from square on) and a shell skates off whatever it hits */
export const SKATE = 1.22;
/** what a shell of `pen` millimetres does to a plate `armor` thick struck `ang` radians off square: the plate counts for more the more it leans */
export function strike(armor: number, ang: number, pen: number, burst = false): { eff: number; what: 'pierce' | 'maybe' | 'stop' | 'bounce' } {
  const eff = armor / Math.max(0.05, Math.cos(ang)); if (ang > SKATE && !burst) return { eff, what: 'bounce' };
  return { eff, what: pen >= eff * 1.12 ? 'pierce' : pen >= eff * 0.9 ? 'maybe' : 'stop' };
}
