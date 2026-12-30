// The land past the edge of the map. Planes are never turned back (the owner's request), so the hills and the river go on for
// as far as anyone flies. It is laid in squares as big as the map: coarse ones out to the haze, a finer one when you are over it.
// New squares are worked out a little each frame, so nothing hitches.
import * as THREE from 'three';
import { HALF, SIZE, type Terrain } from './terrain';

const REACH = 3, SKIRT = 70; // squares each way; how far each square's edge hangs down, so no gap shows between fine and coarse
interface Square { i: number; j: number; mesh: (number | null)[] }
/** a square's corners and triangles, skirt included, with n cells a side */
const corners = (n: number) => (n + 3) ** 2, points = (n: number) => (n + 2) ** 2 * 6, COARSE = 24, FINE = 64, SLOTS = (2 * REACH + 3) ** 2, NEAR = 9;
interface Job { q: Square; fine: number; n: number; h: Float32Array; x: Float32Array; at: number }
export class Wilds {
  /** every square in one drawing: a square is a piece of it that can be put in, hidden and taken out */
  readonly all: THREE.BatchedMesh; readonly group = new THREE.Group(); private squares = new Map<string, Square>(); private jobs: Job[] = []; private ci = 1e9; private cj = 1e9;
  constructor(private T: Terrain, private mat: THREE.Material) { this.group.name = 'wilds'; const one = new THREE.Matrix4(); this.all = new THREE.BatchedMesh(SLOTS + NEAR, SLOTS * corners(COARSE) + NEAR * corners(FINE), SLOTS * points(COARSE) + NEAR * points(FINE), mat); this.all.receiveShadow = true; this.all.name = 'wilds'; this.all.frustumCulled = false; this.all.sortObjects = false; this.all.perObjectFrustumCulled = true; this.one = one; this.group.add(this.all); this.rim(); this.around(0, 0); while (this.jobs.length) this.work(4000); }
  /** places in the batch: which copy shows which shape, and the free ones of each size, to be written over (so nothing is ever repacked in flight) */
  private one!: THREE.Matrix4; private slot = new Map<number, number>(); private free: [number[], number[]] = [[], []]; private slotsFine = 0;
  private show(id: number, on: boolean) { this.all.setVisibleAt(this.slot.get(id)!, on); }
  private take(q: Square, fine: number) { const id = q.mesh[fine]; if (id === null) return; this.show(id, false); this.free[fine].push(id); q.mesh[fine] = null; }
  /** the map's own edge hangs down too */
  private rim() {
    const n = 256, P: number[] = [], I: number[] = []; const edge: [number, number][] = []; for (let k = 0; k < n; k++) edge.push([-1 + 2 * k / n, -1]); for (let k = 0; k < n; k++) edge.push([1, -1 + 2 * k / n]); for (let k = 0; k < n; k++) edge.push([1 - 2 * k / n, 1]); for (let k = 0; k <= n; k++) edge.push([-1, 1 - 2 * k / n]);
    edge.forEach(([a, b], k) => { const x = a * HALF, z = b * HALF, y = this.T.beyond(x, z); P.push(x, y, z, x * 1.002, y - SKIRT, z * 1.002); if (k) { const o = k * 2; I.push(o - 2, o - 1, o, o, o - 1, o + 1, o, o - 1, o - 2, o + 1, o - 1, o); } }); this.group.add(this.mesh(P, I, P.map((_, k) => (k % 3 === 1 ? 1 : 0))));
  }
  private shape(P: number[] | Float32Array, I: number[], N: number[] | Float32Array) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I);
    const S = new Float32Array(P.length / 3 * 4); for (let i = 0; i < P.length / 3; i++) { const y = P[i * 3 + 1], ny = N[i * 3 + 1], sl = Math.sqrt(Math.max(0, 1 - ny * ny)) / Math.max(0.1, ny), s = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }; const wild = s(HALF, HALF + 700, Math.max(Math.abs(P[i * 3]), Math.abs(P[i * 3 + 2]))) * 130; S[i * 4 + 1] = Math.max(s(0.42, 0.75, sl), s(230 + wild, 330 + wild, y)); /* farther out, grass climbs higher */ S[i * 4 + 3] = s(this.T.waterY + 5, this.T.waterY + 2, y); }
    g.setAttribute('splat', new THREE.BufferAttribute(S, 4)); return g;
  }
  private mesh(P: number[], I: number[], N: number[]) { const m = new THREE.Mesh(this.shape(P, I, N), this.mat); m.receiveShadow = true; m.name = 'wilds'; return m;
  }
  private around(ci: number, cj: number) {
    if (ci === this.ci && cj === this.cj) return; this.ci = ci; this.cj = cj; const want: Square[] = [];
    for (let i = ci - REACH; i <= ci + REACH; i++) for (let j = cj - REACH; j <= cj + REACH; j++) { if (!i && !j) continue; const k = i + ':' + j; if (!this.squares.has(k)) { const q: Square = { i, j, mesh: [null, null] }; this.squares.set(k, q); want.push(q); } }
    want.sort((a, b) => Math.hypot(a.i - ci, a.j - cj) - Math.hypot(b.i - ci, b.j - cj)); for (const q of want) this.lay(q, 0);
    for (const [k, q] of this.squares) if (Math.max(Math.abs(q.i - ci), Math.abs(q.j - cj)) > REACH + 1) { this.take(q, 0); this.take(q, 1); this.squares.delete(k); this.jobs = this.jobs.filter((b) => b.q !== q); }
  }
  private cx = 0; private ck = 1; private cc = 0;
  private lay(q: Square, fine: number) { const n = fine ? FINE : COARSE; this.jobs.push({ q, fine, n, h: new Float32Array((n + 3) ** 2), x: new Float32Array((n + 3) ** 2), at: 0 }); }
  /** heights first (with one row to spare all round, for the slopes), then the square itself */
  private work(budget: number) {
    while (budget > 0 && this.jobs.length) {
      const b = this.jobs[0], w = b.n + 3, step = SIZE / b.n, x0 = b.q.i * SIZE - HALF, z0 = b.q.j * SIZE - HALF;
      // the squares are far coarser than the river is wide, so the five columns nearest to it are drawn in: one down its middle, one at each water's edge, one on each bank
      while (b.at < w * w && budget-- > 0) {
        const i = b.at % w - 1, z = z0 + (Math.floor(b.at / w) - 1) * step; let x = x0 + i * step; if (i === -1) { const [cx, k] = this.T.crossing(z); this.cx = cx; this.ck = k; this.cc = Math.round((cx - x0) / step); }
        const o = i - this.cc; if (Math.abs(o) <= 2) x = this.cx + [0, 24, 50][Math.abs(o)] * Math.sign(o) * this.ck; b.x[b.at] = x; b.h[b.at] = this.T.beyond(x, z); b.at++;
      }
      if (b.at < w * w) return; this.jobs.shift(); const P: number[] = [], N: number[] = [], I: number[] = [], H = (i: number, j: number) => b.h[(j + 1) * w + i + 1], X = (i: number, j: number) => b.x[(j + 1) * w + i + 1], v = new THREE.Vector3();
      for (let j = -1; j <= b.n + 1; j++) for (let i = -1; i <= b.n + 1; i++) { const a = Math.max(0, Math.min(b.n, i)), c = Math.max(0, Math.min(b.n, j)), out = a !== i || c !== j; P.push(X(a, c), H(a, c) - (out ? SKIRT : 0), z0 + c * step); v.set((H(a - 1, c) - H(a + 1, c)) / Math.max(8, X(a + 1, c) - X(a - 1, c)), 1, (H(a, c - 1) - H(a, c + 1)) / (2 * step)).normalize(); N.push(v.x, v.y, v.z); }
      // each cell is folded along its lower diagonal, so a slanting river is never dammed
      for (let j = 0; j < b.n + 2; j++) for (let i = 0; i < b.n + 2; i++) { const o = j * w + i, y = (q: number) => P[q * 3 + 1]; if (y(o) + y(o + w + 1) < y(o + 1) + y(o + w)) I.push(o, o + w, o + w + 1, o, o + w + 1, o + 1); else I.push(o, o + w, o + 1, o + 1, o + w, o + w + 1); }
      const g = this.shape(P, I, N);
      if (b.fine && !this.free[1].length && this.slotsFine >= NEAR) { let far: Square | null = null, fd = -1; for (const q of this.squares.values()) { const d = Math.hypot(q.i - this.ci, q.j - this.cj); if (q.mesh[1] !== null && d > fd) { fd = d; far = q; } } if (far) this.take(far, 1); }
      let id = this.free[b.fine].pop(); if (id === undefined) { id = this.all.addGeometry(g); const at = this.all.addInstance(id); this.all.setMatrixAt(at, this.one); this.slot.set(id, at); if (b.fine) this.slotsFine++; } else this.all.setGeometryAt(id, g);
      g.dispose(); this.show(id, b.fine === 0); b.q.mesh[b.fine] = id;
    }
  }
  update(eye: THREE.Vector3) {
    this.around(Math.round(eye.x / SIZE), Math.round(eye.z / SIZE));
    const low = this.jobs.length === 0; for (const q of this.squares.values()) { const d = Math.max(Math.abs(eye.x - q.i * SIZE), Math.abs(eye.z - q.j * SIZE)) - HALF, close = d < 500 && eye.y < 2500; if (close && q.mesh[1] === null && low && Math.max(Math.abs(eye.x), Math.abs(eye.z)) > HALF - 700) this.lay(q, 1); const fine = close && q.mesh[1] !== null; if (q.mesh[0] !== null) this.show(q.mesh[0], !fine); if (q.mesh[1] !== null) this.show(q.mesh[1], fine); }
    this.work(260);
  }
}
