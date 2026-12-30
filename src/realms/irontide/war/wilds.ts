// The land past the edge of the map. Planes are never turned back (the owner's request), so the hills and the river go on for
// as far as anyone flies. It is laid in squares as big as the map: coarse ones out to the haze, a finer one when you are over it.
// New squares are worked out a little each frame, so nothing hitches.
import * as THREE from 'three';
import { HALF, SIZE, type Terrain } from './terrain';

const REACH = 3, SKIRT = 70; // squares each way; how far each square's edge hangs down, so no gap shows between fine and coarse
interface Square { i: number; j: number; mesh: (THREE.Mesh | null)[] }
interface Job { q: Square; fine: number; n: number; h: Float32Array; at: number }
export class Wilds {
  readonly group = new THREE.Group(); private squares = new Map<string, Square>(); private jobs: Job[] = []; private ci = 1e9; private cj = 1e9;
  constructor(private T: Terrain, private mat: THREE.Material) { this.group.name = 'wilds'; this.rim(); this.around(0, 0); while (this.jobs.length) this.work(4000); }
  /** the map's own edge hangs down too */
  private rim() {
    const n = 256, P: number[] = [], I: number[] = []; const edge: [number, number][] = []; for (let k = 0; k < n; k++) edge.push([-1 + 2 * k / n, -1]); for (let k = 0; k < n; k++) edge.push([1, -1 + 2 * k / n]); for (let k = 0; k < n; k++) edge.push([1 - 2 * k / n, 1]); for (let k = 0; k <= n; k++) edge.push([-1, 1 - 2 * k / n]);
    edge.forEach(([a, b], k) => { const x = a * HALF, z = b * HALF, y = this.T.beyond(x, z); P.push(x, y, z, x * 1.002, y - SKIRT, z * 1.002); if (k) { const o = k * 2; I.push(o - 2, o - 1, o, o, o - 1, o + 1, o, o - 1, o - 2, o + 1, o - 1, o); } }); this.group.add(this.mesh(P, I, P.map((_, k) => (k % 3 === 1 ? 1 : 0))));
  }
  private mesh(P: number[] | Float32Array, I: number[], N: number[] | Float32Array) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I);
    const S = new Float32Array(P.length / 3 * 4); for (let i = 0; i < P.length / 3; i++) { const y = P[i * 3 + 1], ny = N[i * 3 + 1], sl = Math.sqrt(Math.max(0, 1 - ny * ny)) / Math.max(0.1, ny), s = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }; const wild = s(HALF, HALF + 700, Math.max(Math.abs(P[i * 3]), Math.abs(P[i * 3 + 2]))) * 130; S[i * 4 + 1] = Math.max(s(0.42, 0.75, sl), s(230 + wild, 330 + wild, y)); /* farther out, grass climbs higher */ S[i * 4 + 3] = s(this.T.waterY + 5, this.T.waterY + 2, y); }
    g.setAttribute('splat', new THREE.BufferAttribute(S, 4)); const m = new THREE.Mesh(g, this.mat); m.receiveShadow = true; m.name = 'wilds'; return m;
  }
  private around(ci: number, cj: number) {
    if (ci === this.ci && cj === this.cj) return; this.ci = ci; this.cj = cj; const want: Square[] = [];
    for (let i = ci - REACH; i <= ci + REACH; i++) for (let j = cj - REACH; j <= cj + REACH; j++) { if (!i && !j) continue; const k = i + ':' + j; if (!this.squares.has(k)) { const q: Square = { i, j, mesh: [null, null] }; this.squares.set(k, q); want.push(q); } }
    want.sort((a, b) => Math.hypot(a.i - ci, a.j - cj) - Math.hypot(b.i - ci, b.j - cj)); for (const q of want) this.lay(q, 0);
    for (const [k, q] of this.squares) if (Math.max(Math.abs(q.i - ci), Math.abs(q.j - cj)) > REACH + 1) { q.mesh.forEach((m) => { if (m) { this.group.remove(m); m.geometry.dispose(); } }); this.squares.delete(k); this.jobs = this.jobs.filter((b) => b.q !== q); }
  }
  private lay(q: Square, fine: number) { const n = fine ? 64 : 24; this.jobs.push({ q, fine, n, h: new Float32Array((n + 3) ** 2), at: 0 }); }
  /** heights first (with one row to spare all round, for the slopes), then the square itself */
  private work(budget: number) {
    while (budget > 0 && this.jobs.length) {
      const b = this.jobs[0], w = b.n + 3, step = SIZE / b.n, x0 = b.q.i * SIZE - HALF, z0 = b.q.j * SIZE - HALF;
      while (b.at < w * w && budget-- > 0) { b.h[b.at] = this.T.beyond(x0 + (b.at % w - 1) * step, z0 + (Math.floor(b.at / w) - 1) * step); b.at++; }
      if (b.at < w * w) return; this.jobs.shift(); const P: number[] = [], N: number[] = [], I: number[] = [], H = (i: number, j: number) => b.h[(j + 1) * w + i + 1], v = new THREE.Vector3();
      for (let j = -1; j <= b.n + 1; j++) for (let i = -1; i <= b.n + 1; i++) { const a = Math.max(0, Math.min(b.n, i)), c = Math.max(0, Math.min(b.n, j)), out = a !== i || c !== j; P.push(x0 + a * step, H(a, c) - (out ? SKIRT : 0), z0 + c * step); v.set(H(a - 1, c) - H(a + 1, c), 2 * step, H(a, c - 1) - H(a, c + 1)).normalize(); N.push(v.x, v.y, v.z); }
      for (let j = 0; j < b.n + 2; j++) for (let i = 0; i < b.n + 2; i++) { const o = j * w + i; I.push(o, o + w, o + 1, o + 1, o + w, o + w + 1); }
      const m = this.mesh(P, I, N); m.visible = b.fine === 0; b.q.mesh[b.fine] = m; this.group.add(m);
    }
  }
  update(eye: THREE.Vector3) {
    this.around(Math.round(eye.x / SIZE), Math.round(eye.z / SIZE));
    const low = this.jobs.length === 0; for (const q of this.squares.values()) { const d = Math.max(Math.abs(eye.x - q.i * SIZE), Math.abs(eye.z - q.j * SIZE)) - HALF, close = d < 500 && eye.y < 2500; if (close && !q.mesh[1] && low && Math.max(Math.abs(eye.x), Math.abs(eye.z)) > HALF - 700) this.lay(q, 1); const fine = close && !!q.mesh[1]; if (q.mesh[0]) q.mesh[0].visible = !fine; if (q.mesh[1]) q.mesh[1].visible = fine; }
    this.work(260);
  }
}
