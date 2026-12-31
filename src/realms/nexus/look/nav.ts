// How anybody in Vey gets from one place to another without walking through a house: the shortest way over paving and bridges,
// then the corners taken off. One grid for the whole city, looked at only where somebody needs it.
import { GROUND } from '../places';
import type { CityWorld } from '../own/walk';

export type P2 = [number, number];
const S = 0.5, X0 = -52, Z0 = -44, W = 226, H = 192, G = GROUND, R = 0.36;
export class Nav {
  /** 0: not looked at yet; 1: no; 2: yes, but tight; 3: yes */ private ok = new Uint8Array(W * H); private kept = new Map<string, P2[]>();
  constructor(private world: CityWorld, private ground: (x: number, z: number) => number | null) {}
  private at(i: number): P2 { return [X0 + (i % W) * S, Z0 + Math.floor(i / W) * S]; }
  private cell(x: number, z: number) { return Math.max(0, Math.min(W - 1, Math.round((x - X0) / S))) + W * Math.max(0, Math.min(H - 1, Math.round((z - Z0) / S))); }
  /** could somebody stand there? */
  free(x: number, z: number, r = R) { const h = this.ground(x, z); if (h === null) return false; const y = G + h; for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const g = this.ground(x + a, z + b); if (g === null || Math.abs(g - h) > 0.5 || this.world.blocked(x + a, z + b, y, 0.3)) return false; } return true; }
  private look(i: number) { let v = this.ok[i]; if (!v) { const [x, z] = this.at(i); v = this.ok[i] = !this.free(x, z) ? 1 : this.free(x, z, 0.8) ? 3 : 2; } return v; }
  private near(x: number, z: number) { const c = this.cell(x, z); if (this.look(c) > 1) return c; for (let r = 1; r < 9; r++) { let best = -1, bd = 1e9; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue; const i = c + a + b * W; if (i < 0 || i >= W * H || this.look(i) < 2) continue; const [p, q] = this.at(i), d = Math.hypot(p - x, q - z); if (d < bd) { bd = d; best = i; } } if (best >= 0) return best; } return -1; }
  /** a straight walk with nothing in it */
  clear(a: P2, b: P2) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.25); let h = this.ground(a[0], a[1]); for (let i = 1; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n, g = this.ground(x, z); if (g === null || h === null || Math.abs(g - h) > 0.36 || !this.free(x, z, 0.42)) return false; h = g; } return true; }
  /** the way there, not counting where you're standing. Empty: there isn't one */
  route(from: P2, to: P2): P2[] {
    const a = this.near(...from), b = this.near(...to); if (a < 0 || b < 0) return []; if (a === b) return [to]; const key = a + '>' + b, was = this.kept.get(key); if (was) return was;
    const [bx, bz] = this.at(b), far = new Map<number, number>([[a, 0]]), via = new Map<number, number>(), heap: [number, number][] = [[0, a]], done = new Set<number>();
    const push = (k: number, v: number) => { heap.push([k, v]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } }, pop = () => { const t = heap[0], l = heap.pop()!; if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return t[1]; };
    while (heap.length) { const i = pop(); if (i === b) break; if (done.has(i)) continue; done.add(i); const [x, z] = this.at(i), h = this.ground(x, z)!, d = far.get(i)!;
      for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const j = i + p + q * W; if (j < 0 || j >= W * H || done.has(j)) continue; const v = this.look(j); if (v < 2 || (p && q && (this.look(i + p) < 2 || this.look(i + q * W) < 2))) continue; const [u, w] = this.at(j); if (Math.abs(this.ground(u, w)! - h) > 0.42) continue; const e = d + (p && q ? 0.707 : 0.5) * (v === 2 ? 1.6 : 1); if (e < (far.get(j) ?? 1e9)) { far.set(j, e); via.set(j, i); push(e + Math.hypot(u - bx, w - bz), j); } } }
    if (!via.has(b)) { this.kept.set(key, []); return []; }
    const l: P2[] = []; for (let i: number | undefined = b; i !== undefined; i = via.get(i)) l.unshift(this.at(i)); const out: P2[] = [l[0]]; for (let i = 0; i < l.length - 1; ) { let j = Math.min(l.length - 1, i + 40); while (j > i + 1 && !this.clear(l[i], l[j])) j--; out.push(l[j]); i = j; }
    out.shift(); if (this.free(...to)) out[out.length - 1] = to; if (this.kept.size > 400) this.kept.clear(); this.kept.set(key, out); return out;
  }
}
