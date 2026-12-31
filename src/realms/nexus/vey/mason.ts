// The tools every building in the new city is made with: blocks, beams, turned and cut shapes, panes of glass and painted signs.
// Everything goes into a few large pieces (one per patch of the city) so that the whole of Vey is drawn in a handful of strokes.
import * as THREE from 'three';
import { GROUND } from '../places';
import { glass, LAYERS, mean, propMat, SPAN, stone, type Stuff } from './stuff';
import HEADS from '../../../assets/hub/props/props.json';
import BIN from '../../../assets/hub/props/props.bin?url';

export type V3 = [number, number, number];
export interface Paint { s: Stuff; /** the colour it averages to; left out, the picture's own */ c?: number; /** shine: 1 as the picture, less is glossier */ r?: number; m?: number; glow?: number; /** turn the grain */ turn?: boolean; /** picture size */ k?: number; pave?: boolean }
export const P = (s: Stuff, c?: number, o: Partial<Paint> = {}): Paint => ({ s, c, ...o });
class Bin { p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; s: number[] = []; i: number[] = []; get v() { return this.p.length / 3; } }
interface PropGeo { p: Float32Array; n: Float32Array; u: Float32Array; l: Uint8Array; i: Uint16Array; size: V3 }
let props: Promise<Map<string, PropGeo>> | null = null;
export const loadProps = () => props ??= fetch(BIN).then((r) => r.arrayBuffer()).then((b) => { const M = new Map<string, PropGeo>(); for (const [name, v, i, e, size, at] of HEADS as [string, number, number, number, V3, number][]) { let o = at; const q = new Int16Array(b.slice(o, o + v * 6)); o += v * 6; const u = new Uint16Array(b.slice(o, o + v * 4)); o += v * 4; const x = new Uint16Array(b.slice(o, o + i * 2)); o += i * 2; const n = new Int8Array(b.slice(o, o + v * 3)); o += v * 3; const l = new Uint8Array(b.slice(o, o + v * 2)); M.set(name, { p: Float32Array.from(q, (k) => (k / 32767) * e), n: Float32Array.from(n, (k) => k / 127), u: Float32Array.from(u, (k) => k / 65535), l, i: x, size }); } return M; });

const CELL = 34;
export class Mason {
  private bins = new Map<string, Bin>(); private cur!: Bin; private group = 'a'; private mat: THREE.Matrix4 | null = null; private nm = new THREE.Matrix3(); private stackM: (THREE.Matrix4 | null)[] = [];
  /** crookedness, put on last: it moves points of the thing being built, in the city's own metres */ bend: ((p: THREE.Vector3) => void) | null = null;
  private panes: { p: number[]; n: number[]; u: number[]; r: number[]; k: number[]; c: number[]; i: number[] }[] = []; private pc = new Map<string, number>();
  private signs: { p: number[]; n: number[]; u: number[]; i: number[]; g: number[] } = { p: [], n: [], u: [], i: [], g: [] }; private sheet = document.createElement('canvas'); private pen: CanvasRenderingContext2D; private sx = 0; private sy = 0; private sh = 0;
  private wants: { name: string; m: THREE.Matrix4; c: number; group: string }[] = [];
  seed = 1; private off: V3 = [0, 0, 0];
  constructor() { this.sheet.width = this.sheet.height = 2048; this.pen = this.sheet.getContext('2d')!; this.at(0, 0); }
  /** what's built next belongs to this patch of the city */
  at(x: number, z: number, group = '') { const k = group || `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; this.group = k; this.cur = this.bins.get(k) ?? this.bins.set(k, new Bin()).get(k)!; this.off = [Math.abs(Math.sin(x * 12.9 + z * 4.1)) * 3, Math.abs(Math.sin(x * 3.7 + z * 9.3)) * 3, 0]; return this; }
  push(m: THREE.Matrix4) { this.stackM.push(this.mat); this.mat = this.mat ? this.mat.clone().multiply(m) : m; this.nm.getNormalMatrix(this.mat); return this; }
  pop() { this.mat = this.stackM.pop() ?? null; if (this.mat) this.nm.getNormalMatrix(this.mat); return this; }
  /** work in a frame of its own: at x,y,z above the square, turned */
  frame(x: number, y: number, z: number, ry: number, f: () => void) { this.push(new THREE.Matrix4().makeRotationY(ry).setPosition(x, GROUND + y, z)); f(); this.pop(); return this; }
  private v = new THREE.Vector3(); private w = new THREE.Vector3();
  private place(p: ArrayLike<number>, i = 0) { const v = this.v.set(p[i], p[i + 1], p[i + 2]); if (this.mat) v.applyMatrix4(this.mat); if (this.bend) this.bend(v); return v; }
  private vert(B: Bin, x: number, y: number, z: number, n: THREE.Vector3, u: number, v: number, P: Paint, tint: V3) { const q = this.place([x, y, z]); B.p.push(q.x, q.y, q.z); B.n.push(n.x, n.y, n.z); B.u.push(u, v); B.c.push(...tint); B.s.push(LAYERS.indexOf(P.s), (P.m ?? 0) * 255, (P.r ?? 1) * 127.5, P.pave ? 250 : Math.min(240, P.glow ?? 0)); return B.v - 1; }
  private tint(q: Paint, k = 1): V3 { if (q.c === undefined) return [127.5 * k, 127.5 * k, 127.5 * k]; const c = new THREE.Color(q.c), m = mean[q.s]; return [c.r / m.r, c.g / m.g, c.b / m.b].map((v) => Math.min(255, v * 127.5 * k)) as V3; }
  /** a flat face through these corners (anticlockwise from outside); `along` is which way the picture's rows run */
  face(pts: V3[], q: Paint, along?: V3, k = 1) {
    const B = this.cur, a = new THREE.Vector3(...pts[0]), n = new THREE.Vector3(); for (let i = 1; i < pts.length - 1 && n.lengthSq() < 1e-10; i++) n.crossVectors(new THREE.Vector3(...pts[i]).sub(a), new THREE.Vector3(...pts[i + 1]).sub(a)); if (n.lengthSq() < 1e-12) return this; n.normalize();
    const u = along ? new THREE.Vector3(...along) : Math.abs(n.y) > 0.92 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0).cross(n); u.addScaledVector(n, -u.dot(n)).normalize(); const w = n.clone().cross(u); // u to the right, w up the face
    const wn = n.clone(); if (this.mat) wn.applyMatrix3(this.nm).normalize(); const s = 1 / (SPAN[q.s] * (q.k ?? 1)), t = this.tint(q, k), r = this.w, id: number[] = [];
    for (const p of pts) { r.set(p[0], p[1], p[2]); const x = r.dot(u) + this.off[0], y = -r.dot(w) + this.off[1]; id.push(this.vert(B, p[0], p[1], p[2], wn, (q.turn ? y : x) * s, (q.turn ? x : y) * s, q, t)); }
    if (pts.length === 4) B.i.push(id[0], id[1], id[2], id[0], id[2], id[3]); else for (const f of THREE.ShapeUtils.triangulateShape(pts.map((p) => { r.set(...p); return new THREE.Vector2(r.dot(u), r.dot(w)); }), [])) B.i.push(id[f[0]], id[f[1]], id[f[2]]); return this;
  }
  /** a wall with holes in it: [u, v, w, h] each, on the plane z = 0 facing +z */
  sheetWall(w: number, y0: number, y1: number, holes: [number, number, number, number][], q: Paint, x0 = 0, deep = 0.18, z = 0, reveal: Paint = q) {
    const X = [...new Set([x0, x0 + w, ...holes.flatMap((h) => [h[0], h[0] + h[2]])])].sort((a, b) => a - b), Y = [...new Set([y0, y1, ...holes.flatMap((h) => [h[1], h[1] + h[3]])])].sort((a, b) => a - b), inn = (x: number, y: number) => holes.some((h) => x > h[0] && x < h[0] + h[2] && y > h[1] && y < h[1] + h[3]);
    for (let j = 0; j < Y.length - 1; j++) for (let i = 0; i < X.length - 1; ) { if (inn((X[i] + X[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2)) { i++; continue; } let e = i + 1; while (e < X.length - 1 && !inn((X[e] + X[e + 1]) / 2, (Y[j] + Y[j + 1]) / 2)) e++; this.face([[X[i], Y[j], z], [X[e], Y[j], z], [X[e], Y[j + 1], z], [X[i], Y[j + 1], z]], q); i = e; }
    for (const [a, b, c, d] of holes) { const k = z - deep; this.face([[a, b, z], [a + c, b, z], [a + c, b, k], [a, b, k]].reverse() as V3[], reveal); this.face([[a, b + d, z], [a + c, b + d, z], [a + c, b + d, k], [a, b + d, k]], reveal, undefined, 0.6); this.face([[a, b, k], [a, b, z], [a, b + d, z], [a, b + d, k]].reverse() as V3[], reveal, undefined, 0.8); this.face([[a + c, b, z], [a + c, b, k], [a + c, b + d, k], [a + c, b + d, z]].reverse() as V3[], reveal, undefined, 0.8); } return this;
  }
  /** a block standing at y, its middle at x,z. `b` takes the sharp edge off; `skip` leaves out faces nobody sees */
  box(x: number, y: number, z: number, w: number, h: number, d: number, q: Paint, o: { b?: number; skip?: string; along?: V3 } = {}) {
    const X = w / 2, Z = d / 2, s = o.skip ?? '', b = Math.min(o.b ?? 0, w * 0.3, h * 0.3, d * 0.3), f = (n: string, p: V3[], a?: V3) => { if (!s.includes(n)) this.face(p.map(([i, j, k]) => [x + i, y + j, z + k]) as V3[], q, o.along ?? a); }, i = X - b, k = Z - b, lo = b, hi = h - b;
    f('s', [[-i, lo, Z], [i, lo, Z], [i, hi, Z], [-i, hi, Z]]); f('n', [[i, lo, -Z], [-i, lo, -Z], [-i, hi, -Z], [i, hi, -Z]]); f('e', [[X, lo, k], [X, lo, -k], [X, hi, -k], [X, hi, k]]); f('w', [[-X, lo, -k], [-X, lo, k], [-X, hi, k], [-X, hi, -k]]);
    f('t', [[-i, h, k], [i, h, k], [i, h, -k], [-i, h, -k]]); f('b', [[-i, 0, -k], [i, 0, -k], [i, 0, k], [-i, 0, k]]);
    if (b > 0) { for (const [c, e] of [[1, 1], [1, -1], [-1, -1], [-1, 1]]) { const p: V3[] = [[c * i, lo, e * Z], [c * X, lo, e * k], [c * X, hi, e * k], [c * i, hi, e * Z]]; f('x', c * e > 0 ? p : p.reverse()); f('t', (c * e > 0 ? [[c * i, hi, e * Z], [c * X, hi, e * k], [c * i, h, e * k]] : [[c * i, h, e * k], [c * X, hi, e * k], [c * i, hi, e * Z]]) as V3[]); }
      f('t', [[-i, hi, Z], [i, hi, Z], [i, h, k], [-i, h, k]]); f('t', [[i, hi, -Z], [-i, hi, -Z], [-i, h, -k], [i, h, -k]]); f('t', [[X, hi, k], [X, hi, -k], [i, h, -k], [i, h, k]]); f('t', [[-X, hi, -k], [-X, hi, k], [-i, h, k], [-i, h, -k]]); }
    return this;
  }
  /** a beam from a to b, `w` wide and `d` deep, its grain along it */
  beam(a: V3, b: V3, w: number, d: number, q: Paint, up: V3 = [0, 1, 0]) {
    const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), l = D.length(); if (l < 0.01) return this; D.divideScalar(l); let U = new THREE.Vector3(...up); if (Math.abs(U.dot(D)) > 0.95) U = new THREE.Vector3(1, 0, 0); const R = new THREE.Vector3().crossVectors(D, U).normalize(); U.crossVectors(R, D); const at = (t: number, r: number, u: number): V3 => { const p = A.clone().addScaledVector(D, t).addScaledVector(R, (r * w) / 2).addScaledVector(U, (u * d) / 2); return [p.x, p.y, p.z]; }, g: V3 = [D.x, D.y, D.z], T = { ...q, turn: !q.turn };
    this.face([at(0, -1, 1), at(0, 1, 1), at(l, 1, 1), at(l, -1, 1)], T, g).face([at(0, 1, -1), at(0, -1, -1), at(l, -1, -1), at(l, 1, -1)], T, g).face([at(0, 1, 1), at(0, 1, -1), at(l, 1, -1), at(l, 1, 1)], T, g).face([at(0, -1, -1), at(0, -1, 1), at(l, -1, 1), at(l, -1, -1)], T, g).face([at(0, -1, -1), at(0, 1, -1), at(0, 1, 1), at(0, -1, 1)], q).face([at(l, 1, -1), at(l, -1, -1), at(l, -1, 1), at(l, 1, 1)], q); return this;
  }
  /** turned on a lathe: [radius, height] from the bottom up */
  turn(x: number, y: number, z: number, pts: [number, number][], q: Paint, n = 16, a0 = 0, a1 = Math.PI * 2) { return this.shape(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(r, 1e-4), h)), n, a0, a1 - a0), q, new THREE.Matrix4().makeTranslation(x, y, z), 'round'); }
  tube(pts: V3[], r: number, q: Paint, n = 7, seg = 0, closed = false) { return this.shape(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'catmullrom', 0.4), seg || Math.max(3, pts.length * 4), r, n, closed), q, undefined, 'tube'); }
  ball(x: number, y: number, z: number, r: number | V3, q: Paint, n = 14) { return this.shape(new THREE.SphereGeometry(1, n, Math.ceil(n * 0.7)).scale(...((typeof r === 'number' ? [r, r, r] : r) as V3)), q, new THREE.Matrix4().makeTranslation(x, y, z)); }
  /** any other shape. Its picture is laid on from whichever side a face looks */
  shape(g0: THREE.BufferGeometry, q: Paint, m?: THREE.Matrix4, how: 'box' | 'round' | 'tube' = 'box', skin?: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => [number, number]) {
    if (m) g0.applyMatrix4(m); const ix = g0.index, uv = g0.getAttribute('uv'), B = this.cur, s = 1 / (SPAN[q.s] * (q.k ?? 1)), t = this.tint(q), nn = new THREE.Vector3(); if (!g0.getAttribute('normal')) g0.computeVertexNormals(); const p = g0.getAttribute('position'), n = g0.getAttribute('normal');
    const wide = (() => { if (how === 'box') return [1, 1]; g0.computeBoundingBox(); const b = g0.boundingBox!; return how === 'round' ? [(b.max.x - b.min.x) * 3.1, b.max.y - b.min.y] : [b.max.distanceTo(b.min), 0.5]; })(), b = B.v, flip = (this.mat?.determinant() ?? 1) < 0;
    for (let i = 0; i < p.count; i++) { nn.fromBufferAttribute(n, i); const ax = Math.abs(nn.x), ay = Math.abs(nn.y), az = Math.abs(nn.z), x = p.getX(i), y = p.getY(i), z = p.getZ(i); let u: number, v: number; if (how !== 'box' && uv) { u = uv.getX(i) * wide[0]; v = how === 'round' ? -y : uv.getY(i) * wide[1]; } else if (ay > ax && ay > az) { u = x; v = z; } else { u = ax > az ? z : x; v = -y; } if (q.turn) [u, v] = [v, u]; if (this.mat) nn.applyMatrix3(this.nm).normalize(); if (skin) { const [c, r] = skin(x, y, z, n.getX(i), n.getY(i), n.getZ(i)), Q = { ...q, c, r }; this.vert(B, x, y, z, nn, u * s, v * s, Q, this.tint(Q)); } else this.vert(B, x, y, z, nn, u * s, v * s, q, t); }
    if (ix) for (let i = 0; i < ix.count; i += 3) { const a = b + ix.getX(i), c = b + ix.getX(i + 1), d = b + ix.getX(i + 2); if (flip) B.i.push(a, d, c); else B.i.push(a, c, d); } else for (let i = 0; i < p.count; i += 3) B.i.push(b + i, b + i + (flip ? 2 : 1), b + i + (flip ? 1 : 2)); g0.dispose(); return this;
  }
  /** a pane of glass with a room behind it, on the plane z facing +z. `from`: how many lamps before anyone's home (99: never) */
  pane(x: number, y: number, z: number, w: number, h: number, o: { c?: number; from?: number; power?: number; deep?: number; curtain?: number } = {}) {
    const k = this.group; let b = this.pc.get(k); if (b === undefined) { b = this.panes.length; this.panes.push({ p: [], n: [], u: [], r: [], k: [], c: [], i: [] }); this.pc.set(k, b); } const B = this.panes[b], s = B.p.length / 3, n = new THREE.Vector3(0, 0, 1); if (this.mat) n.applyMatrix3(this.nm).normalize(); const c = new THREE.Color(o.c ?? 0xffa552), sd = (this.seed = (this.seed * 1.37 + 0.71) % 97);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const q = this.place([x + u * w, y + v * h, z]); B.p.push(q.x, q.y, q.z); B.n.push(n.x, n.y, n.z); B.u.push(u, v); B.r.push(w, h, sd, 0); B.k.push(o.deep ?? 2.2, o.from ?? 0, o.curtain ?? 0, o.power ?? 1); B.c.push(c.r, c.g, c.b); } B.i.push(s, s + 1, s + 2, s, s + 2, s + 3); return this;
  }
  /** something painted: a sign, a poster, a plate. `w`×`h` metres, facing +z of the frame, at its middle */
  sign(x: number, y: number, z: number, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, o: { px?: number; glow?: number; both?: boolean; ry?: number } = {}) {
    const px = o.px ?? 180, W = Math.min(1020, Math.ceil(w * px)), H = Math.min(1020, Math.ceil(h * px)); if (this.sx + W + 4 > 2048) { this.sx = 0; this.sy += this.sh + 4; this.sh = 0; } if (this.sy + H > 2048) { console.warn('no room for another sign'); return this; }
    const g = this.pen; g.save(); g.beginPath(); g.rect(this.sx, this.sy, W, H); g.clip(); g.translate(this.sx, this.sy); draw(g, W, H); g.restore(); const u0 = this.sx / 2048, u1 = (this.sx + W) / 2048, v0 = this.sy / 2048, v1 = (this.sy + H) / 2048; this.sx += W + 4; this.sh = Math.max(this.sh, H);
    const B = this.signs, c = Math.cos(o.ry ?? 0), s = Math.sin(o.ry ?? 0); for (const f of o.both ? [1, -1] : [1]) { const b = B.p.length / 3, n = new THREE.Vector3(s * f, 0, c * f); if (this.mat) n.applyMatrix3(this.nm).normalize(); for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const lx = (u - 0.5) * w * f, q = this.place([x + lx * c + s * 0.012 * f, y + (v - 0.5) * h, z - lx * s + c * 0.012 * f]); B.p.push(q.x, q.y, q.z); B.n.push(n.x, n.y, n.z); B.u.push(u0 + (u1 - u0) * u, v1 + (v0 - v1) * v); B.g.push(o.glow ?? 0); } B.i.push(b, b + 1, b + 2, b, b + 2, b + 3); } return this;
  }
  /** a real thing from the store (props.json), standing on y */
  prop(name: string, x: number, y: number, z: number, ry = 0, s: number | V3 = 1, c = 0xffffff, tilt: V3 = [0, 0, 0]) { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt[0], ry, tilt[2], 'YXZ')), new THREE.Vector3(...((typeof s === 'number' ? [s, s, s] : s) as V3))); const g = this.mat ? this.mat.clone().multiply(m) : m; if (this.bend) { const p = new THREE.Vector3().setFromMatrixPosition(g), q = p.clone(); this.bend(q); g.premultiply(new THREE.Matrix4().makeTranslation(q.x - p.x, q.y - p.y, q.z - p.z)); } this.wants.push({ name, m: g, c, group: this.group }); return this; }

  private mesh(B: Bin, mat: THREE.Material, scene: THREE.Object3D, name: string) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(B.p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(B.n, (v) => Math.round(v * 127)), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(B.u), 2)); g.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from(B.c, (v) => Math.max(0, Math.min(255, Math.round(v)))), 3, true)); g.setAttribute('aS', new THREE.BufferAttribute(Uint8Array.from(B.s, (v) => Math.max(0, Math.min(255, Math.round(v)))), 4, true)); g.setIndex(B.v > 65535 ? new THREE.BufferAttribute(new Uint32Array(B.i), 1) : new THREE.BufferAttribute(new Uint16Array(B.i), 1));
    const m = new THREE.Mesh(g, mat); m.name = name; m.castShadow = m.receiveShadow = true; scene.add(m); return m;
  }
  /** put it all up */
  async raise(scene: THREE.Object3D) {
    const out: THREE.Mesh[] = []; for (const [k, B] of this.bins) if (B.v) out.push(this.mesh(B, stone(), scene, 'stone:' + k)); this.bins.clear(); this.at(0, 0);
    for (const B of this.panes) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', B.p, 3], ['normal', B.n, 3], ['uv', B.u, 2], ['aR', B.r, 4], ['aK', B.k, 4], ['aC', B.c, 3]] as [string, number[], number][]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); g.setIndex(B.i); const m = new THREE.Mesh(g, glass()); m.name = 'glass'; scene.add(m); out.push(m); } this.panes = []; this.pc.clear();
    if (this.signs.i.length) { const B = this.signs, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.g.flatMap((v) => [v, v, v]), 3)); g.setIndex(B.i); const t = new THREE.CanvasTexture(this.sheet); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 6; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, alphaTest: 0.5 }); m.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 color; varying float vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = color.r;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vG;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vG;'); }; m.customProgramCacheKey = () => 'veysign'; const s = new THREE.Mesh(g, m); s.name = 'signs'; s.receiveShadow = true; scene.add(s); out.push(s); this.signs = { p: [], n: [], u: [], i: [], g: [] }; const old = this.sheet; this.sheet = document.createElement('canvas'); this.sheet.width = this.sheet.height = 2048; this.pen = this.sheet.getContext('2d')!; this.sx = this.sy = this.sh = 0; void old; }
    if (this.wants.length) { const M = await loadProps(), by = new Map<string, Bin>(), v = new THREE.Vector3(), nm = new THREE.Matrix3(); for (const w of this.wants) { const q = M.get(w.name); if (!q) { console.warn('no such thing: ' + w.name); continue; } const B = by.get(w.group) ?? by.set(w.group, new Bin()).get(w.group)!, b = B.v, c = new THREE.Color(w.c), t = [c.r * 127.5, c.g * 127.5, c.b * 127.5]; nm.getNormalMatrix(w.m); for (let i = 0; i < q.p.length; i += 3) { v.set(q.p[i], q.p[i + 1], q.p[i + 2]).applyMatrix4(w.m); B.p.push(v.x, v.y, v.z); v.set(q.n[i], q.n[i + 1], q.n[i + 2]).applyMatrix3(nm).normalize(); B.n.push(v.x, v.y, v.z); B.u.push(q.u[(i / 3) * 2], q.u[(i / 3) * 2 + 1]); B.c.push(...t); B.s.push(q.l[(i / 3) * 2], q.l[(i / 3) * 2 + 1], 127.5, 0); } for (const i of q.i) B.i.push(b + i); } for (const [k, B] of by) { const m = this.mesh(B, propMat(), scene, 'props:' + k); out.push(m); } this.wants = []; }
    return out;
  }
}
/** the size of a thing in the store */
export const sizeOf = (name: string) => (HEADS as [string, number, number, number, V3, number][]).find((h) => h[0] === name)![4];
