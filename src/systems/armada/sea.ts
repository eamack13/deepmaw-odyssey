// The Grey Armada's sea: three long waves. The same numbers move the water in the shader and lift the ships here.
export interface Wave { amp: number; len: number; dir: number; speed: number }
export const WAVES: Wave[] = [
  { amp: 1.4, len: 90, dir: 0.35, speed: 9.2 }, { amp: 0.7, len: 41, dir: -0.55, speed: 7.1 }, { amp: 0.3, len: 17, dir: 1.25, speed: 4.6 },
];
/** height of the water; `k` calms it (0 flat .. 1 as written) */
export function seaY(x: number, z: number, t: number, k = 1): number {
  let y = 0; for (const w of WAVES) y += w.amp * Math.sin(((x * Math.sin(w.dir) + z * Math.cos(w.dir)) * 2 * Math.PI) / w.len - (t * w.speed * 2 * Math.PI) / w.len);
  return y * k;
}
/** how a hull of this length and beam sits on the water: height at its middle, pitch (bow up) and roll (to its left) */
export function ride(x: number, z: number, h: number, len: number, beam: number, t: number, k = 1) {
  const fx = Math.sin(h), fz = Math.cos(h), a = len * 0.36, b = beam * 0.5, bow = seaY(x + fx * a, z + fz * a, t, k), aft = seaY(x - fx * a, z - fz * a, t, k), port = seaY(x + fz * b, z - fx * b, t, k), star = seaY(x - fz * b, z + fx * b, t, k);
  return { y: (bow + aft + port + star) / 4, pitch: Math.atan2(bow - aft, a * 2), roll: Math.atan2(port - star, b * 2) * Math.min(1, 12 / beam) * 0.7 };
}
