// How the war finds its way: a coarse map of what the ground costs a tank (roads cheap, slopes dear, houses and cliffs
// shut), and the cheapest path across it. Each crew leans to its own side of the valley, so a column spreads into lanes
// instead of queuing on one line. Pure data, so it is tested in Node.
import { SIZE, HALF, heightAt, distToPolyline, forestAt, mulberry, type Terrain } from './terrain';

export const G = 128, STEP = SIZE / G;
const SHUT = 1e6;
export class Nav {
  readonly cost = new Float32Array(G * G);
  constructor(public T: Terrain) {
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const [x, z] = this.at(j * G + i), h = heightAt(T, x, z), s = Math.max(Math.abs(heightAt(T, x + 9, z) - heightAt(T, x - 9, z)), Math.abs(heightAt(T, x, z + 9) - heightAt(T, x, z - 9))) / 18;
      const rd = distToPolyline(x, z, T.road).d; let c = 1 + s * 5;
      if (s > 0.72 || Math.max(Math.abs(x), Math.abs(z)) > HALF - 60) c = SHUT; else if (rd < 14) c = 0.62; else { c += forestAt(T, x, z) * 1.6; if (h < T.waterY + 0.6) c += 5; }
      this.cost[j * G + i] = c;
    }
    for (const v of T.villages) for (const h of v.houses) { const k = this.cell(h.x, h.z); if (distToPolyline(h.x, h.z, T.road).d > 14) this.cost[k] += 6; }
  }
  cell(x: number, z: number) { const q = (v: number) => Math.max(0, Math.min(G - 1, Math.floor((v + HALF) / STEP))); return q(z) * G + q(x); }
  at(k: number): [number, number] { return [-HALF + ((k % G) + 0.5) * STEP, -HALF + (Math.floor(k / G) + 0.5) * STEP]; }
  /** the way from a to b, as a few points to drive through; `lane` picks which way round a crew prefers */
  path(ax: number, az: number, bx: number, bz: number, lane = 0): [number, number][] {
    const s = this.cell(ax, az), e = this.cell(bx, bz), D = new Float32Array(G * G).fill(Infinity), from = new Int32Array(G * G).fill(-1), heap: [number, number][] = [], ex = e % G, ey = Math.floor(e / G);
    const push = (f: number, k: number) => { heap.push([f, k]); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const t = heap[0], l = heap.pop()!; if (heap.length) { heap[0] = l; for (let i = 0; ;) { let m = i; for (const c of [i * 2 + 1, i * 2 + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return t; };
    // a lane is a slow swell in the cost across the valley: each crew finds different ground cheap
    const R = mulberry(lane * 97 + 3), px = R() * 6.28, py = R() * 6.28, lean = (x: number, y: number) => 1 + 0.55 * (lane ? 0.5 + 0.5 * Math.sin(x / 9 + px) * Math.cos(y / 13 + py) : 0);
    D[s] = 0; push(0, s);
    while (heap.length) {
      const [f, k] = pop(); if (k === e) break; const x = k % G, y = Math.floor(k / G); if (f > D[k] + Math.hypot(ex - x, ey - y) * 0.6 + 1e-3) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy; if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= G || ny >= G) continue; const n = ny * G + nx;
        const d = D[k] + Math.min(SHUT, this.cost[n]) * lean(nx, ny) * (dx && dy ? 1.414 : 1); if (d < D[n]) { D[n] = d; from[n] = k; push(d + Math.hypot(ex - nx, ey - ny) * 0.6, n); }
      }
    }
    const out: [number, number][] = [[bx, bz]]; for (let k = from[e], i = 1; k >= 0 && k !== s; k = from[k], i++) if (i % 2 === 0) out.push(this.at(k)); return out.reverse();
  }
}
