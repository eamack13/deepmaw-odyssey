// Everything built before the paintbox, repainted with it. The city's older pieces ask for nineteen surfaces and hundreds of colours;
// this turns each request into one of the kinds in draw.ts and the nearest colour in palette.ts, so all of Vey matches in one go.
import * as THREE from 'three';
import type { Paint } from '../vey/mason';
import { KINDS, painted, panes, Q, type Kind } from './draw';
import { halo } from '../vey/stuff';
import { C, PLASTER } from './palette';

type Lab = [number, number, number];
const lab = (c: THREE.Color): Lab => { const l = Math.cbrt(0.4122 * c.r + 0.5363 * c.g + 0.0515 * c.b), m = Math.cbrt(0.2119 * c.r + 0.6807 * c.g + 0.1074 * c.b), s = Math.cbrt(0.0883 * c.r + 0.2817 * c.g + 0.63 * c.b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
const made = (l: readonly number[]) => l.map((c) => ({ c, q: lab(new THREE.Color(c)) }));
const near = (from: ReturnType<typeof made>, c: THREE.Color, hue = 2.4) => { const a = lab(c); let b = from[0].c, d = 9; for (const o of from) { const e = (a[0] - o.q[0]) ** 2 + hue * ((a[1] - o.q[1]) ** 2 + (a[2] - o.q[2]) ** 2) * 4; if (e < d) { d = e; b = o.c; } } return b; };
const WALLS = made(PLASTER), THINGS = made([C.stone, C.terra, C.ochre, C.rose, C.wood, C.green, C.gold, C.linen, C.red, C.copper, C.leaf, C.ink, C.paper, C.socket]), LIGHTS = made([C.lamp, C.window, C.office, C.beam, C.moon]);
const JOIN = made([C.green, C.wood, C.stone, C.linen, C.red]);
const done = new Map<string, Paint>();
/** what an old paint is, in the new box. `up`: the face looks at the sky; `size`: the longer side of it, in metres */
export function repaint(q: Paint, up = 0, size = 1): Paint {
  if (q.own) return q; const flat = up > 0.9, big = size > 2.2, key = [q.s, q.c, q.m, q.glow, q.turn, q.pave, q.k, flat, big].join(); const had = done.get(key); if (had) return had;
  const c = new THREE.Color(q.c ?? C.stone), g = q.glow ?? 0; const of = (k: Kind, col: number, lined = false) => Q(k, col, { glow: q.glow, turn: q.turn, lined }); let r: Paint;
  if (g >= 20) r = of('stone', near(LIGHTS, c, 1.4));
  else if (q.pave || ((q.s === 'sett' || q.s === 'cobble' || q.s === 'flag') && flat)) r = Q('pave', C.stone);
  else switch (q.s) {
    case 'ashlar': case 'rubble': case 'concrete': case 'block': case 'sett': case 'cobble': case 'flag': r = flat && big ? Q('pave', C.stone) : of(big && Math.abs(up) < 0.5 ? 'block' : 'stone', C.stone); break;
    case 'plaster': case 'render': case 'brick': case 'whitebrick': r = q.k !== undefined && c.g > c.r ? of('leaf', C.leaf) : of('plaster', near(WALLS, c, 4)); break;
    case 'slate': case 'shingle': case 'clay': r = of('tile', C.tile); break;
    case 'plank': case 'beam': r = of('wood', C.wood); break;
    case 'paint': { const k = near(JOIN, c); r = big && k !== C.green && k !== C.wood ? of('plaster', near(WALLS, c, 4)) : k === C.stone || k === C.linen ? of('stone', C.stone) : k === C.wood ? of('wood', k) : of('paint', k); break; }
    case 'metal': { const l = lab(c); r = l[2] > 0.045 ? of('gold', C.gold) : l[0] > 0.62 ? of('gold', C.copper) : of('paint', C.green); break; }
    default: { const k = near(THINGS, c); r = k === C.gold ? of('gold', k) : k === C.wood ? of('wood', k) : k === C.leaf ? of('leaf', k) : k === C.linen || k === C.red ? of('cloth', k) : k === C.stone ? of('stone', k) : of('paint', k); }
  }
  done.set(key, r); return r;
}
/** the colour of a thing out of the store: its own, pulled most of the way to the nearest in the box */
export function dye(r: number, g: number, b: number, out: number[], at: number) { const c = new THREE.Color(r, g, b), k = new THREE.Color(near(THINGS, c)); const w = lab(c)[0], v = lab(k)[0]; k.multiplyScalar(Math.max(0.7, Math.min(1.25, (w + 0.35) / (v + 0.35)))); c.lerp(k, 0.5); out[at] = Math.min(255, c.r * 127.5); out[at + 1] = Math.min(255, c.g * 127.5); out[at + 2] = Math.min(255, c.b * 127.5); return KINDS.indexOf(near(THINGS, new THREE.Color(r, g, b)) === C.gold ? 'gold' : 'paint'); }
/** the city's skin: the Mason builds all of it out of this */
export const whole = { stone: painted as () => THREE.Material, glass: panes as () => THREE.Material, halo: halo as () => THREE.Material, map: repaint, dye };
