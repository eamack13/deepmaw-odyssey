// The gunner's sight, as sums (overhaul §6: "the reticle, zoom, range and drop marks must be stable at every angle, including
// above the horizon"). No drawing here, so tests can fire shells through it.
export const SIGHT_FOV = 14, PLAIN_FOV = 58, MARKS = [200, 400, 600, 800, 1000, 1200, 1500, 2000];
/** where round the screen a blow came from: 0 is ahead (up), a quarter turn is to the right, half a turn is behind */
export function bearing(look: { x: number; z: number }, me: { x: number; z: number }, from: { x: number; z: number }) {
  const dx = from.x - me.x, dz = from.z - me.z; return Math.atan2(look.x * dz - look.z * dx, look.x * dx + look.z * dz);
}
/** the sight's field of view at a zoom setting (0..2) */
export const sightFov = (zoom: number) => SIGHT_FOV / (1 + zoom * 2);
/** how much closer things look than with the naked eye */
export const magnification = (zoom: number) => Math.round(Math.tan(PLAIN_FOV * Math.PI / 360) / Math.tan(sightFov(zoom) * Math.PI / 360));
/** how far above the line of sight the barrel must point to hit something `range` metres off along a line `pitch` above level */
export function lift(range: number, pitch: number, v: number, g: number): number | null {
  const d = range * Math.cos(pitch), h = range * Math.sin(pitch), v2 = v * v, q = v2 * v2 - g * (g * d * d + 2 * h * v2);
  return q < 0 || d < 1 ? null : Math.atan((v2 - Math.sqrt(q)) / (g * d)) - pitch;
}
/** where each hundred-metre mark sits below the middle of the sight, in pixels; put it on a target that far away */
export function dropMarks(pitch: number, v: number, g: number, fov: number, viewH: number, maxY: number) {
  const px = viewH / 2 / Math.tan(fov * Math.PI / 360), out: { r: number; y: number }[] = [];
  for (const r of MARKS) {
    // the target lies below the middle by its own lift, so aim the sum at that lower line
    let a = 0; for (let i = 0; i < 5; i++) { const n = lift(r, pitch - a, v, g); if (n === null) { a = NaN; break; } a = n; }
    if (!Number.isFinite(a)) break; const y = Math.tan(a) * px; if (y > maxY) break; if (out.length && y - out[out.length - 1].y < 9) continue; out.push({ r, y });
  }
  return out;
}
