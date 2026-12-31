// Echoes (docs/worlds/refraction.md, 8.8): a minute of what you did in an earlier Facet, played back in this one. Pure.
import type { WorldId } from '../state/gamestate';
import type { GameState } from '../state/gamestate';

export const HZ = 5, LONG = 60 * HZ, KEPT = 8;
export type Pt = [number, number];
/** steps of `unit`, difference by difference, in base 36: a minute's walk is under 2 kB */
export const encode = (p: Pt[], unit: number) => { let lx = 0, ly = 0; return p.slice(0, LONG).map(([x, y]) => { const a = Math.round(x / unit), b = Math.round(y / unit), o = `${(a - lx).toString(36)},${(b - ly).toString(36)}`; lx = a; ly = b; return o; }).join(' '); };
export const decode = (d: string, unit: number): Pt[] => { let x = 0, y = 0; if (!d) return []; return d.split(' ').map((q) => { const [a, b] = q.split(',').map((v) => parseInt(v, 36)); x += a || 0; y += b || 0; return [x * unit, y * unit] as Pt; }); };
export const travelled = (p: Pt[]) => p.reduce((a, q, i) => a + (i ? Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
/** where it is, `t` seconds in (between two points), or null when it's over */
export function echoAt(p: Pt[], t: number): { x: number; y: number; vx: number; vy: number } | null { const i = Math.floor(t * HZ), f = t * HZ - i; if (i < 0 || i >= p.length - 1) return null; const a = p[i], b = p[i + 1]; return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, vx: (b[0] - a[0]) * HZ, vy: (b[1] - a[1]) * HZ }; }

/** the last minute, always; and of all the minutes, the one in which you went furthest */
export class Recorder {
  private pts: Pt[] = []; private gone = 0; private due = 0; best: Pt[] = []; far = 0;
  step(dt: number, x: number, y: number, jump: number) {
    if ((this.due -= dt) > 0) return; this.due = 1 / HZ; const l = this.pts[this.pts.length - 1], d = l ? Math.hypot(x - l[0], y - l[1]) : 0; if (d > jump) { this.pts = []; this.gone = 0; } else this.gone += d; this.pts.push([x, y]);
    if (this.pts.length > LONG) { const a = this.pts.shift()!, b = this.pts[0]; this.gone -= Math.hypot(b[0] - a[0], b[1] - a[1]); } if (this.pts.length >= 12 * HZ && this.gone > this.far * 1.08) { this.far = this.gone; this.best = this.pts.slice(); }
  }
}
/** keep it, if it beats what this Facet already has from that world; the oldest go when there are too many */
export function keepEcho(s: GameState, w: WorldId, p: Pt[], unit: number) {
  if (p.length < 12 * HZ) return; const n = s.loops + 1, E = s.refraction.echoes, old = E.find((e) => e.w === w && e.n === n); if (old) { if (travelled(decode(old.d, unit)) >= travelled(p)) return; old.d = encode(p, unit); return; } E.push({ w, n, d: encode(p, unit) }); while (E.length > KEPT) E.shift();
}
/** the newest one from a Facet that's over */
export function echoFor(s: GameState, w: WorldId, unit: number): { n: number; pts: Pt[] } | null { const e = s.refraction.echoes.filter((q) => q.w === w && q.n <= s.loops).pop(); return e ? { n: e.n, pts: decode(e.d, unit) } : null; }
export const UNIT: Partial<Record<WorldId, number>> = { nexus: 0.05, skyward: 1 };
