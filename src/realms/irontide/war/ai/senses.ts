// What a crew knows: only what it has seen, been told by a friend, or felt hit it. Noticing takes time (longer for a far,
// still tank in the bushes), firing gives a tank away at once, and a tank that drops out of sight is remembered for twelve
// seconds where it should be by now. Nobody is ever told where you really are.
import * as THREE from 'three';
import { heightAt, forestAt, type Terrain } from '../terrain';

export const REMEMBER = 12;
export interface Contact { pos: THREE.Vector3; vel: THREE.Vector3; /** when last seen, when first noticed */ t: number; first: number; /** 0..1: how nearly noticed */ note: number; /** in plain view of this crew right now */ vis: boolean; /** a guess from where a shell came */ guess?: boolean }
export const newContact = (): Contact => ({ pos: new THREE.Vector3(), vel: new THREE.Vector3(), t: -99, first: -99, note: 0, vis: false });
/** how long until a crew makes a tank out, seconds */
export function noticeTime(dist: number, speed: number, cover: number, firing: boolean) { return firing ? 0 : 0.4 * Math.max(0.25, dist / 200) * (speed > 1.5 ? 1 : 1.25) * (1 + 0.8 * Math.min(1, cover) * (speed > 1.5 ? 0.4 : 1)); }
/** where a tank lost from sight should be by now */
export function whereNow(c: { pos: THREE.Vector3; vel: THREE.Vector3; t: number }, now: number) { return c.pos.clone().addScaledVector(c.vel, Math.min(3, Math.max(0, now - c.t))); }
export interface Wall { x: number; z: number; w: number; d: number; h: number; rot: number; y: number; ruined?: boolean }
/** does a line pass through a box standing on the ground? */
export function through(a: THREE.Vector3, b: THREE.Vector3, h: Wall) {
  const c = Math.cos(h.rot), s = Math.sin(h.rot), w = h.w / 2, d = h.d / 2, ax = (a.x - h.x) * c - (a.z - h.z) * s, az = (a.x - h.x) * s + (a.z - h.z) * c, bx = (b.x - h.x) * c - (b.z - h.z) * s, bz = (b.x - h.x) * s + (b.z - h.z) * c; let t0 = 0, t1 = 1;
  for (const [p, q, r] of [[ax, bx, w], [az, bz, d]] as const) { const v = q - p; if (Math.abs(v) < 1e-6) { if (Math.abs(p) > r) return false; continue; } const m = (-r - p) / v, n = (r - p) / v; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n)); if (t0 > t1) return false; }
  return Math.min(a.y + (b.y - a.y) * t0, a.y + (b.y - a.y) * t1) < h.y + h.h * (h.ruined ? 0.2 : 1);
}
/** is there clear air between two points? Hills, walls and more than about thirty metres of thick wood all block it. */
export function clear(T: Terrain, walls: Wall[], a: THREE.Vector3, b: THREE.Vector3) {
  const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), n = Math.max(2, Math.ceil(d / 11)); let wood = 0;
  for (let i = 1; i < n; i++) { const k = i / n, x = a.x + dx * k, z = a.z + dz * k, y = a.y + (b.y - a.y) * k, g = heightAt(T, x, z); if (y < g) return false; if (y < g + 9 && k * d > 14 && (1 - k) * d > 14) { wood += (forestAt(T, x, z) * d) / n; if (wood > 30) return false; } }
  const mx = Math.min(a.x, b.x) - 14, Mx = Math.max(a.x, b.x) + 14, mz = Math.min(a.z, b.z) - 14, Mz = Math.max(a.z, b.z) + 14; for (const h of walls) if (h.x > mx && h.x < Mx && h.z > mz && h.z < Mz && through(a, b, h)) return false; return true;
}
