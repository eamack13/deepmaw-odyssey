// Nobody sees a door handle from across the lagoon. Each patch of the city is one long list of triangles; this puts the big things first
// and the crumbs last, and then draws only as much of the list as can be made out from where you're standing. The water's copy of the
// city, which is small and never still, makes do with much less.
import * as THREE from 'three';

/** sizes, in metres, at which the list can be cut */ const CUTS = [0, 0.08, 0.12, 0.16, 0.2, 0.26, 0.32, 0.4, 0.5, 0.65, 0.8, 1, 1.2, 1.5, 1.9, 2.4, 3];
/** how small a thing may look, in radians, before it isn't drawn */ export const crumbs = { eye: 0.011, water: 0.064, /** the water's looking (look/draw.ts says when) */ wet: false };

/** which triangles hold together, how big each such thing is, and where its middle is */
function things(p: ArrayLike<number>, index: ArrayLike<number>) {
  const n = p.length / 3, up = new Int32Array(n), at = (i: number) => { while (up[i] !== i) { up[i] = up[up[i]]; i = up[i]; } return i; }; for (let i = 0; i < n; i++) up[i] = i;
  let cap = 1024; while (cap < n * 2) cap *= 2; const slot = new Int32Array(cap).fill(-1), q = new Int32Array(n * 3); for (let i = 0; i < n * 3; i++) q[i] = Math.round(p[i] * 500);
  for (let i = 0; i < n; i++) { let h = (Math.imul(q[i * 3], 73856093) ^ Math.imul(q[i * 3 + 1], 19349663) ^ Math.imul(q[i * 3 + 2], 83492791)) & (cap - 1); for (;;) { const j = slot[h]; if (j < 0) { slot[h] = i; break; } if (q[j * 3] === q[i * 3] && q[j * 3 + 1] === q[i * 3 + 1] && q[j * 3 + 2] === q[i * 3 + 2]) { up[i] = at(j); break; } h = (h + 1) & (cap - 1); } }
  for (let i = 0; i < index.length; i += 3) { const a = at(index[i]); up[at(index[i + 1])] = a; up[at(index[i + 2])] = a; }
  const lo = new Float32Array(n * 3).fill(1e9), hi = new Float32Array(n * 3).fill(-1e9); for (let i = 0; i < n; i++) { const r = at(i); for (let k = 0; k < 3; k++) { const v = p[i * 3 + k]; if (v < lo[r * 3 + k]) lo[r * 3 + k] = v; if (v > hi[r * 3 + k]) hi[r * 3 + k] = v; } }
  const band = new Int8Array(n).fill(-1); return { of: (i: number): [number, number, number] => { const r = at(i); if (band[r] < 0) band[r] = cut(Math.hypot(hi[r * 3] - lo[r * 3], hi[r * 3 + 1] - lo[r * 3 + 1], hi[r * 3 + 2] - lo[r * 3 + 2])); return [(lo[r * 3] + hi[r * 3]) / 2, (lo[r * 3 + 2] + hi[r * 3 + 2]) / 2, band[r]]; } };
}
/** sort a mesh's triangles by the size of the thing each belongs to */
export function bySize(p: ArrayLike<number>, index: ArrayLike<number>): { index: Uint32Array; upto: number[] } {
  const part = things(p, index), T = index.length / 3, band = new Uint8Array(T), count = CUTS.map(() => 0); for (let i = 0; i < T; i++) { const b = part.of(index[i * 3])[2]; band[i] = b; count[b]++; }
  const start = CUTS.map(() => 0), upto = CUTS.map(() => 0); let sum = 0; for (let b = CUTS.length - 1; b >= 0; b--) { start[b] = sum; sum += count[b]; upto[b] = sum * 3; }
  const out = new Uint32Array(index.length); for (let i = 0; i < T; i++) { const o = start[band[i]]++ * 3; out[o] = index[i * 3]; out[o + 1] = index[i * 3 + 1]; out[o + 2] = index[i * 3 + 2]; } return { index: out, upto };
}
/** draw only what can be made out */
export function sparing(m: THREE.Mesh, upto: number[]) {
  const g = m.geometry, d = new THREE.Vector3(); g.computeBoundingBox(); const b = g.boundingBox!;
  m.onBeforeRender = (_r, _s, c) => { const wet = crumbs.wet, far = b.distanceToPoint(d.setFromMatrixPosition(c.matrixWorld)), least = wet ? Math.max(0.3, far * crumbs.water) : (c.type === 'PerspectiveCamera' ? far * crumbs.eye * (1 + far / 110) : 0); g.setDrawRange(0, wet && far > 95 ? 0 : upto[cut(least)]); };
  m.onBeforeShadow = () => g.setDrawRange(0, Infinity);
}
/** something that moves: past here the water doesn't hold it */
export function shy(m: THREE.Mesh, far: number) { const g = m.geometry, d = new THREE.Vector3(), e = new THREE.Vector3(); m.onBeforeRender = (_r, _s, c) => { const wet = crumbs.wet; g.setDrawRange(0, wet && d.setFromMatrixPosition(c.matrixWorld).distanceTo(e.setFromMatrixPosition(m.matrixWorld)) > far ? 0 : Infinity); }; }

const CELL = 11;
interface Cell { box: THREE.Box3; at: number; upto: number[]; /** the piece it was. Hide that and this is hidden */ of: THREE.Mesh }
/** All of it, in one stroke. Every thing goes with its neighbours in a cell a few strides across, and the graphics card is given a list of
 *  which cells to draw and how much of each. (three calls that a BatchedMesh, and takes this for one.) */
export class Whole extends THREE.Mesh {
  isBatchedMesh = true; _multiDrawStarts = new Int32Array(0); _multiDrawCounts = new Int32Array(0); _multiDrawCount = 0; _multiDrawInstances = null; _matricesTexture = null; _indirectTexture = null; _colorsTexture = null; private cells: Cell[] = [];
  constructor(from: THREE.Mesh[]) {
    const names = ['position', 'normal', 'uv', 'color', 'aS'], n = from.reduce((k, m) => k + m.geometry.getAttribute('position').count, 0), g = new THREE.BufferGeometry(); super(g, from[0].material); this.name = 'whole'; this.frustumCulled = false; this.castShadow = this.receiveShadow = true;
    for (const k of names) { const a0 = from[0].geometry.getAttribute(k) as THREE.BufferAttribute, T = a0.array.constructor as Float32ArrayConstructor, out = new T(n * a0.itemSize); let o = 0; for (const m of from) { const a = m.geometry.getAttribute(k); out.set(a.array as Float32Array, o); o += a.array.length; } g.setAttribute(k, new THREE.BufferAttribute(out, a0.itemSize, a0.normalized)); }
    // which thing is every triangle part of? Things are whatever holds together, inside one of the old pieces
    const P = g.getAttribute('position').array as Float32Array, total = from.reduce((k, m) => k + m.geometry.index!.count, 0), index = new Uint32Array(total), cells = new Map<string, { tri: number[][]; box: THREE.Box3; of: THREE.Mesh }>(); let base = 0; const v = new THREE.Vector3();
    for (const m of from) { const I = m.geometry.index!.array, c = m.geometry.getAttribute('position').count, part = things(P.subarray(base * 3, (base + c) * 3), I); for (let i = 0; i < I.length; i += 3) { const [x, z, b] = part.of(I[i]), key = (/^(stone:-?\d+,-?\d+|props:~.*)$/.test(m.name) ? '' : m.name + ' ') + Math.floor(x / CELL) + ',' + Math.floor(z / CELL), q = cells.get(key) ?? cells.set(key, { tri: CUTS.map(() => []), box: new THREE.Box3(), of: m }).get(key)!; q.tri[b].push(base + I[i], base + I[i + 1], base + I[i + 2]); for (let k = 0; k < 3; k++) { const j = (base + I[i + k]) * 3; q.box.expandByPoint(v.set(P[j], P[j + 1], P[j + 2])); } } base += c; }
    let at = 0; for (const q of cells.values()) { const upto = CUTS.map(() => 0), s = at; for (let b = CUTS.length - 1; b >= 0; b--) { for (const i of q.tri[b]) index[at++] = i; upto[b] = at - s; } this.cells.push({ box: q.box, at: s, upto, of: q.of }); } g.setIndex(new THREE.BufferAttribute(index, 1)); this._multiDrawStarts = new Int32Array(this.cells.length); this._multiDrawCounts = new Int32Array(this.cells.length);
    const F = new THREE.Frustum(), M = new THREE.Matrix4(), e = new THREE.Vector3(); this.onBeforeRender = (_r, _s, c) => { const wet = crumbs.wet; F.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); e.setFromMatrixPosition(c.matrixWorld); let n = 0; for (const q of this.cells) { if (!q.of.visible) continue; const far = q.box.distanceToPoint(e); if ((wet && far > 90) || !F.intersectsBox(q.box)) continue; const k = cut(wet ? Math.max(0.3, far * crumbs.water) : (c.type === 'PerspectiveCamera' ? far * crumbs.eye * (1 + far / 110) : 0)); if (!q.upto[k]) continue; this._multiDrawStarts[n] = q.at * 4; this._multiDrawCounts[n++] = q.upto[k]; } this._multiDrawCount = n; };
    this.onBeforeShadow = () => { let n = 0; for (const q of this.cells) if (q.of.visible) { this._multiDrawStarts[n] = q.at * 4; this._multiDrawCounts[n++] = q.upto[0]; } this._multiDrawCount = n; };
    this.customDepthMaterial = new THREE.ShaderMaterial({ name: 'whole depth', vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: '#include <packing>\nvoid main() { gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }' }); // (the shadows' own would look for a list of matrices, and there isn't one)
  }
}
/** the biggest cut that leaves out nothing larger than this */
const cut = (least: number) => { let k = CUTS.length - 1; while (k > 0 && CUTS[k] > least) k--; return k; };
