// Where a conversation is filmed from: over one shoulder or the other, so you see both of them, and never through anything.
import type { World } from '../../../engine/thirdPerson';
import { clearAt, reach } from './follow';
export interface Shot { cam: [number, number, number]; look: [number, number, number]; score: number }
type P3 = [number, number, number];
/** `me` and `them` are where their feet are. The best of four places: past the Diver's left or right shoulder, or square on from either side */
export function twoShot(W: World, me: P3, them: P3, tall = 1.62, seen?: (a: P3, b: P3) => boolean): Shot {
  const dx = them[0] - me[0], dz = them[2] - me[2], d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, nx = -uz, nz = ux, face: P3 = [them[0], them[1] + tall - 0.1, them[2]], helm: P3 = [me[0], me[1] + 1.66, me[2]];
  let best: Shot | null = null;
  // [how far back past him, how far to the side, how high, how good it is when nothing's in the way]
  for (const [back, side, up, good] of [[1.35, 1.22, 1.74, 4], [1.35, -1.22, 1.74, 3.9], [-0.55, 2.5, 1.62, 2.6], [-0.55, -2.5, 1.62, 2.5]]) for (const k of [1, 0.82, 0.66]) {
    const c: P3 = [me[0] - ux * back * k + nx * side * k, me[1] + up, me[2] - uz * back * k + nz * side * k], look: P3 = [me[0] + dx * 0.6 , (helm[1] + face[1]) / 2 - 0.12, me[2] + dz * 0.6]; let s = good - (1 - k) * 1.5;
    if (!clearAt(W, ...c, 0.2)) s -= 10; if (reach(W, c, face, 0.05) < 0.97) s -= 8; if (reach(W, c, helm, 0.05) < 0.9) s -= 6; if (seen) { if (!seen(c, face)) s -= 5; if (!seen(c, helm)) s -= 3; }
    if (!best || s > best.score) best = { cam: c, look, score: s };
  }
  return best!;
}
/** is this person in the picture where they shouldn't be? (in front of either face, between the two, or on top of the camera) */
export function inTheWay(x: number, z: number, cam: P3 | number[], me: P3 | number[], them: P3 | number[]) {
  const near = (a: number[], b: number[]) => { const ex = b[0] - a[0], ez = b[2] - a[2], l = ex * ex + ez * ez || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[2]) * ez) / l)); return Math.hypot(x - a[0] - ex * t, z - a[2] - ez * t); };
  return Math.min(near(cam as number[], me as number[]), near(cam as number[], them as number[]), near(me as number[], them as number[])) < 0.95;
}
