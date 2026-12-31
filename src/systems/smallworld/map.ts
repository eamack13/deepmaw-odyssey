// What stands where on the Small World: pure, so that tests can walk it. Flat places are levelled here, before the ground is made.
import * as THREE from 'three';
import { mulberry32 } from '../../engine/rng';
import { Frame, ground, landAt, level, place, type LandId, type Post } from './ball';
import { BUILDINGS, type SmallState } from './state';
type V3 = THREE.Vector3;
export const SPOT = { flower: place('hill', 0, 0), arrive: place('hill', 7.5, 10.5), chair: place('hill', -1.75, -1.15), aster: place('hill', -2.9, 0.1), bell: place('hill', 2.6, -1.5), can: place('hill', 1.3, 1.25), plane: place('hill', 4.2, 1.6), mayor: place('city', 0, -5.4), star: place('cap', 6, -9), sign: place('hill', 5.6, 5.2) };
export interface Errand { land: LandId; name: string; /** what the thing there says when you come near */ ask: string; verb: string; pick: string; things: [number, number][]; goal: [number, number]; goalName: string; goalVerb: string; done: string }
export const ERRAND: Errand[] = [
  { land: 'cap', name: 'Three pebbles', ask: 'A penguin the size of your thumb looks at you, then at an empty nest. It counts to three with one foot.', verb: 'pick up', pick: 'a pebble', things: [[-10, 5], [9, 8], [3, -15]], goal: [-2.5, -4], goalName: 'A very small penguin', goalVerb: 'give', done: 'It arranges all three, takes one out, looks at it, and gives it back to you. You’re the fourth.' },
  { land: 'wall', name: 'Three bricks', ask: 'The Long Wall has a gap in it. Somebody has put up a sign: PLEASE.', verb: 'pick up', pick: 'a brick', things: [[-13, 3], [6, -9], [14, 10]], goal: [2.6, 3.4], goalName: 'The gap', goalVerb: 'mend', done: 'The wall is whole. On the other side of it is some more hill.' },
  { land: 'city', name: 'The cat', ask: 'The tower leans because a cat sleeps on one side of it. The cat would like a fish. The city would like you to know it’s fine.', verb: 'pick up', pick: 'a fish', things: [[-19, 2], [-13, -15], [17, 7]], goal: [6.6, 5.2], goalName: 'The leaning tower', goalVerb: 'leave the fish', done: 'The cat wakes, eats, and lies down on the other side. The tower leans the other way. Tiny applause.' },
  { land: 'sand', name: 'A swept step', ask: 'The smallest triangle has a door, and the sand has been at it again. There are brooms, somewhere. There are always brooms.', verb: 'pick up', pick: 'a broom', things: [[-14, -2], [4, 15], [13, -8]], goal: [-6.4, -5.4], goalName: 'The smallest triangle', goalVerb: 'sweep', done: 'You sweep. A very small bell rings inside. Nobody comes to the door, but politely.' },
  { land: 'isles', name: 'Three umbrellas', ask: 'It rains here on one island at a time, so that the others can watch. The umbrellas have blown away.', verb: 'pick up', pick: 'an umbrella', things: [[-6, 3], [4, -6], [6, 5]], goal: [0.4, -1.4], goalName: 'The umbrella stand', goalVerb: 'put back', done: 'All three back in the stand. It starts to rain, now that it’s allowed to.' },
  { land: 'wood', name: 'Lanterns for an owl', ask: 'An owl the size of a walnut is sitting in the dark, being brave about it.', verb: 'light', pick: 'a lantern', things: [[-12, 6], [2, -14], [15, -3]], goal: [-1, 1.5], goalName: 'A very small owl', goalVerb: 'tell', done: 'Three lights between the trees. “Who,” says the owl. You tell it. It seems satisfied.' },
  { land: 'quiet', name: 'The wrong way', ask: 'Stone heads, up to their chins in the grass, all looking away from the sea. One of them has a stiff neck.', verb: 'turn', pick: 'a head', things: [[-4.6, 2], [0.4, 5.6], [5.2, 0.6]], goal: [0.4, -4.2], goalName: 'The smallest head', goalVerb: 'turn', done: 'Now they can all see the water. The smallest one sighs. It might have been the wind; there isn’t any.' },
];
level(SPOT.flower, 3.8); level(SPOT.arrive, 1.6); level(SPOT.mayor, 2.4); level(place('city', 0, 2), 9); level(place('sand', 0, 0), 6.5); level(place('sand', -6.4, -4.4), 3); for (const b of BUILDINGS) level(place(b.land, b.e, b.nn), b.r + 0.8);
export const siteOf = (id: string) => { const b = BUILDINGS.find((q) => q.id === id)!; return place(b.land, b.e, b.nn); };

export type TreeKind = 'round' | 'cone' | 'palm' | 'birch' | 'coat';
export interface Tree { n: V3; k: TreeKind; s: number; spin: number; tint: number }
const near = (n: V3, m: V3, d: number) => n.angleTo(m) * 90 < d;
let trees: Tree[] | null = null;
/** where nothing may grow: anything you have to reach */
export function keep(): [V3, number][] { const o: [V3, number][] = [[SPOT.flower, 5.5], [SPOT.arrive, 2], [SPOT.mayor, 3], [SPOT.star, 3], [SPOT.sign, 1.5]]; for (const b of BUILDINGS) o.push([place(b.land, b.e, b.nn), b.r + 1.6]); for (const e of ERRAND) { for (const t of [...e.things, e.goal]) o.push([place(e.land, ...t), 1.7]); } return o; }
export function forest(): Tree[] {
  if (trees) return trees; trees = []; const R = mulberry32(41), K = keep(); trees.push({ n: place('hill', -6.4, -1.6), k: 'coat', s: 1, spin: 0.4, tint: 0.5 });
  const sow = (land: LandId, tries: number, half: number, gap: number, kinds: TreeKind[], lo: number, hi: number, inn = 0.14) => { for (let i = 0; i < tries; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * half, n = place(land, Math.sin(a) * d, Math.cos(a) * d), l = landAt(n); if (l.id !== land || l.inn < inn || ground(n) < 0.4) continue; const s = lo + R() * (hi - lo); if (K.some(([m, r]) => near(n, m, r + s * 0.4)) || trees!.some((t) => near(n, t.n, gap))) continue; trees!.push({ n, k: kinds[Math.floor(R() * kinds.length)], s, spin: R() * 6.28, tint: R() }); } };
  sow('wood', 900, 44, 2.1, ['round', 'round', 'cone', 'birch'], 1.5, 3.4); sow('wall', 260, 40, 3.6, ['cone', 'cone', 'birch'], 1.1, 2.3); sow('cap', 120, 38, 5, ['cone'], 1, 1.9); sow('isles', 160, 16, 2.6, ['palm'], 1.7, 2.6, 0.2); sow('sand', 90, 34, 5, ['palm'], 1.8, 2.7, 0.12); sow('quiet', 60, 15, 4, ['round', 'palm'], 1.2, 1.9, 0.2); sow('city', 200, 33, 2.6, ['round', 'birch'], 0.8, 1.4, 0.1); trees = trees.filter((t) => landAt(t.n).id !== 'city' || !near(t.n, place('city', 0, 2), 14)); return trees;
}
export interface House { n: V3; w: number; d: number; h: number; spin: number; k: number; tint: number }
let houses: House[] | null = null;
/** the Lamp City: a skyline that comes up to your chest, in rings round a square */
export function city(): House[] { if (houses) return houses; houses = []; const R = mulberry32(9), K = keep(); for (const [r, n] of [[5.4, 10], [7.6, 15], [9.9, 20], [12.3, 24]]) for (let i = 0; i < n; i++) { const a = ((i + (r % 1)) / n) * Math.PI * 2 + 0.12; if (Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))) < 1.5 / r) continue; const e = Math.sin(a) * r, nn = 2 + Math.cos(a) * r, p = place('city', e, nn); if (K.some(([m, q]) => near(p, m, q * 0.72)) || landAt(p).inn < 0.1) continue; houses.push({ n: p, w: 0.75 + R() * 0.55, d: 0.75 + R() * 0.4, h: (0.7 + R() * 1.2) * (r < 8 ? 1.25 : 0.85), spin: a, k: Math.floor(R() * 4), tint: R() }); } return houses; }
/** the Long Wall: a line of points along the hills, with a gap where the errand is */
export function longWall(): V3[] { const o: V3[] = []; for (let i = 0; i <= 44; i++) { const t = i / 44, e = -24 + t * 50, nn = 3.2 + Math.sin(t * 9) * 4.2 * Math.abs(t - 0.53) * 2; o.push(place('wall', e, nn)); } return o; }
export const HEADS: [number, number, number][] = [[-4.6, 2, 1.5], [0.4, 5.6, 1.9], [5.2, 0.6, 1.6], [0.4, -4.2, 0.8]];
export const PYRAMIDS: [number, number, number][] = [[0, 0, 5.6], [9.5, -3, 3.6], [-6.4, -3.6, 1.8]];

/** everything solid */
export function posts(s: SmallState): Post[] {
  const o: Post[] = [{ n: SPOT.flower, r: 0.32, h: 3 }, { n: SPOT.chair, r: 0.42, h: 1 }, { n: SPOT.aster, r: 0.42, h: 3 }, { n: SPOT.bell, r: 0.2, h: 3 }, { n: SPOT.sign, r: 0.15, h: 3 }]; for (const t of forest()) o.push({ n: t.n, r: t.k === 'coat' ? 0.14 : 0.1 + t.s * 0.07, h: 4 }); for (const h of city()) o.push({ n: h.n, r: Math.max(h.w, h.d) * 0.55, h: h.h });
  for (const [e, n, h] of HEADS) o.push({ n: place('quiet', e, n), r: h * 0.36, h }); for (const [e, n, h] of PYRAMIDS) o.push({ n: place('sand', e, n), r: h * 0.72, h: h * 0.4 }); for (const b of BUILDINGS) if (s.built[b.id] && b.id !== 'pond') o.push({ n: siteOf(b.id), r: b.r * (b.id === 'harbour' ? 0.3 : 0.72), h: b.id === 'chair' ? 1 : 3 }); o.push({ n: place('city', 6.6, 6.6), r: 0.7, h: 3 }, { n: place('city', 0, 2), r: 0.6, h: 4 });
  const W = longWall(); for (let i = 0; i < W.length; i++) { if (gap(i)) continue; o.push({ n: W[i], r: 0.55, h: 0.9 }); } return o;
}
export const gap = (i: number) => i === 23;
/** round stones from where you land to the flower */
export function stones(): V3[] { const f = new Frame(SPOT.arrive), o: V3[] = []; for (let i = 0; i < 11; i++) { const t = f.to(SPOT.flower), d = Math.hypot(t.x, t.z); if (d < 3.2) break; f.glide((t.x / d) * 1.0 + Math.sin(i * 1.7) * 0.22, (t.z / d) * 1.0 + Math.cos(i * 2.1) * 0.18); if (i > 0) o.push(f.up()); } return o; }
