// Where to fight from. A crew looks at two dozen places near it and near where it was sent, and takes the one that suits
// it best: a clear shot, a hill or a wall over the hull, room from its friends, few other guns on it, and a way out.
// No drawing, no physics.
import * as THREE from 'three';
import { HALF, heightAt, type Terrain } from '../terrain';
import type { Nav } from './nav';
import { clear, type Wall } from './senses';

export interface Spot { x: number; z: number; score: number; /** where to back into to reload, out of the enemy's sight */ hide: [number, number] | null; /** the hull is covered there; the gun can bear from there */ low: boolean; shot: boolean; /** in a few words, for the F4 view */ why: string }
/** everything a crew weighs; `range` is how far off this tank likes to be, `side` how much it wants their side or tail */
export interface Query {
  T: Terrain; nav: Nav; walls: Wall[]; me: THREE.Vector3; hgt: number; team: 0 | 1; foe: { pos: THREE.Vector3; fx: number; fz: number }; more: THREE.Vector3[]; mates: { x: number; z: number }[]; range: number; side: number;
  /** ground it was told to keep to, and how far it may stray; without a leash it is only drawn that way */ anchor: { x: number; z: number } | null; leash: number; /** places it was hit at, or has just fired from */ sore: { x: number; z: number }[];
  /** the player's gun and which way it points: friends keep out of that line */ gun: { x: number; z: number; dx: number; dz: number } | null; /** looking for somewhere to get out of sight, not to shoot from */ cower?: boolean; now: Spot | null; rnd: () => number;
}
const eye = (q: Query, x: number, z: number, up: number) => new THREE.Vector3(x, heightAt(q.T, x, z) + up, z);
/** can a tank at (x, z) be seen or hit there: its gun, and its hull? */
export function bare(q: Query, x: number, z: number, foe: THREE.Vector3) { const f = foe.clone().setY(heightAt(q.T, foe.x, foe.z) + 2.4), gun = clear(q.T, q.walls, eye(q, x, z, q.hgt * 0.5 + 1.3), f); return { gun, hull: gun && clear(q.T, q.walls, eye(q, x, z, 0.7), f) }; }
/** a place to back into, close behind, that the enemy cannot see */
export function cover(q: Query, x: number, z: number): [number, number] | null {
  const dx = x - q.foe.pos.x, dz = z - q.foe.pos.z, a0 = Math.atan2(dx, dz); for (const r of [14, 20, 27]) for (const da of [0, 0.7, -0.7, 1.3, -1.3]) { const px = x + Math.sin(a0 + da) * r, pz = z + Math.cos(a0 + da) * r; if (!q.nav.shut(px, pz) && q.nav.straight(x, z, px, pz, 9) && !bare(q, px, pz, q.foe.pos).gun) return [px, pz]; } return null;
}
export function weigh(q: Query, x: number, z: number): Spot {
  const f = q.foe.pos, dx = x - f.x, dz = z - f.z, d = Math.hypot(dx, dz) || 1, B = bare(q, x, z, f), go = Math.hypot(x - q.me.x, z - q.me.z), why: string[] = []; let s = 0; const add = (v: number, w = '') => { s += v; if (w && Math.abs(v) > 7) why.push(w); };
  if (q.cower) { add(B.gun ? -60 : 40, B.gun ? 'in view' : 'out of sight'); add(Math.min(20, (d - Math.hypot(q.me.x - f.x, q.me.z - f.z)) * 0.3)); }
  else { add(B.gun ? 34 : -22, B.gun ? 'clear shot' : 'no shot'); if (B.gun && !B.hull) add(20, 'hull down'); add(-Math.min(34, Math.abs(d - q.range) * 0.14), d < q.range ? 'too close' : 'too far'); add(q.side * 26 * (1 - (dx * q.foe.fx + dz * q.foe.fz) / d) * 0.5, 'on their side'); }
  let seen = 0; for (const o of q.more) if (Math.hypot(o.x - x, o.z - z) < 600 && bare(q, x, z, o).gun) seen++; add(-seen * 12, 'open to others');
  add(-go * 0.13); for (const m of q.mates) { const r = Math.hypot(m.x - x, m.z - z); if (r < 34) add(-(34 - r) * 1.1, 'by a friend'); }
  // on the skyline: higher than the enemy, with the ground falling away behind
  const h = heightAt(q.T, x, z), back = heightAt(q.T, x + (dx / d) * 26, z + (dz / d) * 26); if (B.hull && h > heightAt(q.T, f.x, f.z) + 3 && back < h - 1) add(-12, 'skyline');
  let ways = 0; for (let i = 0; i < 6; i++) if (!q.nav.shut(x + Math.cos(i * 1.047) * 18, z + Math.sin(i * 1.047) * 18)) ways++; add(ways < 3 ? -16 : ways > 4 ? 5 : 0, 'boxed in');
  for (const p of q.sore) { const r = Math.hypot(p.x - x, p.z - z); if (r < 30) add(-(30 - r) * 0.8, 'been hit there'); } add(-2 * q.nav.heat[q.team][q.nav.cell(x, z)]);
  if (q.anchor) { const a = Math.hypot(q.anchor.x - x, q.anchor.z - z); add(q.leash ? (a > q.leash ? -60 - a * 0.2 : 0) : -Math.min(40, a * 0.05)); }
  if (q.gun) { const on = (x - q.gun.x) * q.gun.dx + (z - q.gun.z) * q.gun.dz, off = Math.abs((x - q.gun.x) * q.gun.dz - (z - q.gun.z) * q.gun.dx); if (on > 0 && on < 260 && off < 11) add(-45, 'in your line of fire'); }
  if (q.T.waterY > h - 0.2) add(-30); return { x, z, score: s, hide: null, low: B.gun && !B.hull, shot: B.gun, why: why.slice(0, 3).join(', ') };
}
/** look at about 24 places and take the best; the one it already holds is worth a little more, so it does not dither */
export function bestSpot(q: Query): Spot {
  const L: [number, number][] = [[q.me.x, q.me.z]], a0 = q.rnd() * 6.28; for (let i = 0; i < 6; i++) L.push([q.me.x + Math.cos(a0 + i * 1.047) * 24, q.me.z + Math.sin(a0 + i * 1.047) * 24]); for (let i = 0; i < 8; i++) L.push([q.me.x + Math.cos(a0 + i * 0.785) * 58, q.me.z + Math.sin(a0 + i * 0.785) * 58]);
  const b = Math.atan2(q.me.x - q.foe.pos.x, q.me.z - q.foe.pos.z), r = q.cower ? Math.hypot(q.me.x - q.foe.pos.x, q.me.z - q.foe.pos.z) + 45 : q.range; for (let i = 0; i < 8; i++) { const a = b + (i - 3.5) * (0.16 + q.side * 0.2) + (q.rnd() - 0.5) * 0.1; L.push([q.foe.pos.x + Math.sin(a) * r, q.foe.pos.z + Math.cos(a) * r]); }
  if (q.anchor && q.leash) for (let i = 0; i < 4; i++) L.push([q.anchor.x + Math.cos(a0 + i * 1.571) * q.leash * 0.6, q.anchor.z + Math.sin(a0 + i * 1.571) * q.leash * 0.6]);
  let best: Spot | null = q.now ? weigh(q, q.now.x, q.now.z) : null; if (best) best.score += 14;
  for (const [x, z] of L) { if (Math.max(Math.abs(x), Math.abs(z)) > HALF * 0.9 || q.nav.shut(x, z)) continue; const s = weigh(q, x, z); if (!best || s.score > best.score) best = s; }
  best ??= { x: q.me.x, z: q.me.z, score: -99, hide: null, low: false, shot: false, why: 'nowhere better' }; if (!q.cower) best.hide = cover(q, best.x, best.z); return best;
}
