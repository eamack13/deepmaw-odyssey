// Iron Tide's houses, built to be knocked down (overhaul §6: "staged damage into debris and rubble, dust, physics chunks, and
// the rubble stays"; polish notes: "pre-cut rather than calculated mid-battle").
// A house stands as a few plain meshes until something hits it. Then its walls and roof are cut along Voronoi cells, the
// cells near the blow fly out, whatever they held up comes down after them, and every piece lands on the ground and stays.
// The flight is worked out once, when the piece breaks off; the graphics card plays it back, so a collapse costs a few draws.
import { G } from './irontide-war-ballistics';
import type { Row } from './irontide-war-row';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry, type Rng } from './irontide-war-terrain';
import plasterC from '../../../assets/textures/iron/plaster_color.jpg?url';
import plasterN from '../../../assets/textures/iron/plaster_normal.jpg?url';
import bricksC from '../../../assets/textures/iron/bricks_color.jpg?url';
import bricksN from '../../../assets/textures/iron/bricks_normal.jpg?url';
import stoneC from '../../../assets/textures/iron/stone_color.jpg?url';
import stoneN from '../../../assets/textures/iron/stone_normal.jpg?url';
import wornC from '../../../assets/textures/iron/worn_color.jpg?url';
import wornN from '../../../assets/textures/iron/worn_normal.jpg?url';
import roofC from '../../../assets/textures/iron/roof_color.jpg?url';
import roofN from '../../../assets/textures/iron/roof_normal.jpg?url';
import timberC from '../../../assets/textures/iron/timber_color.jpg?url';
import timberN from '../../../assets/textures/iron/timber_normal.jpg?url';

type Mat = 'plaster' | 'bricks' | 'stone' | 'worn' | 'roof' | 'timber' | 'glass';
type P2 = [number, number];
const TILE: Record<Mat, number> = { plaster: 3, bricks: 2.4, stone: 3, worn: 3.4, roof: 3, timber: 2.2, glass: 1 };
const THICK = 0.32;

let mats: Record<Mat, THREE.MeshStandardMaterial> | null = null;
export function materials() {
  if (mats) return mats; const L = new THREE.TextureLoader();
  const t = (u: string, c: boolean) => { const x = L.load(u); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.anisotropy = 4; if (c) x.colorSpace = THREE.SRGBColorSpace; return x; };
  const m = (c: string, n: string, color: number, r = 0.92) => new THREE.MeshStandardMaterial({ map: t(c, true), normalMap: t(n, false), color, roughness: r, vertexColors: true });
  return mats = { plaster: m(plasterC, plasterN, 0xfff2dc), bricks: m(bricksC, bricksN, 0xe8d8cc), stone: m(stoneC, stoneN, 0xe8e2d4), worn: m(wornC, wornN, 0xf0ead8), roof: m(roofC, roofN, 0xf0e4d8, 0.85), timber: m(timberC, timberN, 0xd8c8b4), glass: new THREE.MeshStandardMaterial({ color: 0x2a343a, roughness: 0.12, metalness: 0.5, vertexColors: true }) };
}

/** lamps behind the glass, for the dark battles */
export function windowGlow(k: number) { const g = materials().glass; g.emissive.setHex(0xffa24a); g.emissiveIntensity = k; }

/** a flat piece of the house: an outline in its own plane, a frame to stand it up, and how thick it is */
interface Slab { mat: Mat; poly: P2[]; m: THREE.Matrix4; thick: number; cell: number; part: 'wall' | 'roof' | 'trim' }
interface Chunk { mat: Mat; geo: THREE.BufferGeometry; c: THREE.Vector3; r: number; part: Slab['part']; alive: boolean; host: number }

// ---------------------------------------------------------------- cutting
const area = (p: P2[]) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
/** keep the part of a convex outline on the side of a line nearer to s than to o */
function nearer(p: P2[], s: P2, o: P2): P2[] {
  const nx = o[0] - s[0], ny = o[1] - s[1], d = (o[0] * o[0] + o[1] * o[1] - s[0] * s[0] - s[1] * s[1]) / 2, out: P2[] = [];
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], da = a[0] * nx + a[1] * ny - d, db = b[0] * nx + b[1] * ny - d; if (da <= 0) out.push(a); if (da < 0 !== db < 0 && da !== db) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
  return out;
}
/** Voronoi cells over a convex outline: they tile it exactly, with no gaps and no overlaps */
export function shatter(poly: P2[], cell: number, R: Rng): P2[][] {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), nx = Math.max(1, Math.round((Math.max(...xs) - x0) / cell)), ny = Math.max(1, Math.round((Math.max(...ys) - y0) / cell)), cx = (Math.max(...xs) - x0) / nx, cy = (Math.max(...ys) - y0) / ny;
  const S: P2[] = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) S.push([x0 + (i + 0.5 + (R() - 0.5) * 0.85) * cx, y0 + (j + 0.5 + (R() - 0.5) * 0.85) * cy]);
  const out: P2[][] = []; for (const s of S) { let p = poly; for (const o of S) { if (o === s || Math.hypot(o[0] - s[0], o[1] - s[1]) > cell * 3.6) continue; p = nearer(p, s, o); if (p.length < 3) break; } if (p.length >= 3 && Math.abs(area(p)) > 0.01) out.push(p); }
  return out;
}
/** an outline given thickness; `edge` darkens the broken faces */
function prism(poly: P2[], thick: number, m: THREE.Matrix4, tile: number, edges: boolean, tint = 1) {
  const v: number[] = [], uv: number[] = [], col: number[] = [], t2 = thick / 2, p = area(poly) < 0 ? [...poly].reverse() : poly;
  const push = (a: P2, z: number, u: P2, c: number) => { v.push(a[0], a[1], z); uv.push(u[0] / tile, u[1] / tile); col.push(c, c, c); };
  for (const [z, f] of [[t2, 1], [-t2, 0]] as const) for (let i = 1; i < p.length - 1; i++) { const T = f ? [p[0], p[i], p[i + 1]] : [p[0], p[i + 1], p[i]]; for (const q of T) push(q, z, q, f ? tint : tint * 0.55); }
  if (edges) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = tint * 0.62; const A: P2 = [0, 0], B: P2 = [L, 0], C: P2 = [L, thick], D: P2 = [0, thick]; push(a, -t2, A, k); push(b, -t2, B, k); push(b, t2, C, k); push(a, -t2, A, k); push(b, t2, C, k); push(a, t2, D, k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.applyMatrix4(m); g.computeVertexNormals(); return g;
}
const rect = (w: number, h: number): P2[] => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
const at = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);

// ---------------------------------------------------------------- the plan of a house
function plan(w: number, d: number, h: number, kind: number, R: Rng): Slab[] {
  const S: Slab[] = [], wall: Mat = (['worn', 'bricks', 'plaster', 'stone'] as Mat[])[kind % 4], rh = Math.min(w, d) * 0.52, framed = wall === 'plaster', plinth = 0.7, two = h > 6;
  const add = (mat: Mat, poly: P2[], m: THREE.Matrix4, thick: number, cell: number, part: Slab['part']) => S.push({ mat, poly, m, thick, cell, part });
  const beam = (bw: number, bh: number, bd: number, m: THREE.Matrix4, mat: Mat = 'timber') => add(mat, rect(bw, bh), m, bd, 9, 'trim');
  // long walls, and gable ends that run up under the roof in one piece
  for (const s of [-1, 1]) add(wall, rect(w, h), at(0, h / 2, s * (d / 2 - THICK / 2), s > 0 ? 0 : Math.PI), THICK, 1.25, 'wall');
  const e = d / 2 - THICK; for (const s of [-1, 1]) add(wall, [[-e, 0], [e, 0], [e, h], [0, h + rh * (e / (d / 2))], [-e, h]], at(s * (w / 2 - THICK / 2), 0, 0, s * Math.PI / 2), THICK, 1.25, 'wall');
  if (wall !== 'stone') for (const s of [-1, 1]) { beam(w + 0.1, plinth, 0.12, at(0, plinth / 2 - 0.1, s * (d / 2 + 0.02), s > 0 ? 0 : Math.PI), 'stone'); beam(d + 0.1, plinth, 0.12, at(s * (w / 2 + 0.02), plinth / 2 - 0.1, 0, s * Math.PI / 2), 'stone'); }
  // the roof: two thick slopes that overhang, a ridge, barge boards
  const ov = 0.55, sl = Math.hypot(d / 2, rh), a = Math.atan2(rh, d / 2), L = sl + ov;
  for (const s of [-1, 1]) add('roof', rect(w + 0.9, L), at(0, h + rh + 0.12 - Math.sin(a) * L / 2, s * Math.cos(a) * L / 2, s > 0 ? 0 : Math.PI, -(Math.PI / 2 - a)), 0.2, 1.5, 'roof');
  beam(w + 1.0, 0.26, 0.3, at(0, h + rh + 0.16, 0), 'roof'); for (const s of [-1, 1]) for (const q of [-1, 1]) beam(0.07, L, 0.24, at(s * (w / 2 + 0.47), h + rh + 0.04 - Math.sin(a) * L / 2, q * Math.cos(a) * L / 2, q > 0 ? 0 : Math.PI, -(Math.PI / 2 - a)));
  // the floor above, seen once a wall is gone
  add('timber', rect(w - THICK * 2, d - THICK * 2), at(0, two ? h * 0.5 : h - 0.15, 0, 0, -Math.PI / 2), 0.16, 1.8, 'roof');
  // timber framing
  if (framed) for (const s of [-1, 1]) {
    const z = s * (d / 2 + 0.03), ry = s > 0 ? 0 : Math.PI, n = Math.max(3, Math.round(w / 2)); for (let i = 0; i <= n; i++) beam(0.2, h - plinth, 0.1, at(-w / 2 + 0.1 + (i / n) * (w - 0.2), plinth + (h - plinth) / 2, z, ry));
    for (const y of [plinth + 0.1, h * 0.52, h - 0.1]) beam(w, 0.2, 0.12, at(0, y, z, ry)); for (const q of [-1, 1]) beam(0.16, Math.hypot(w / n, h * 0.45), 0.09, at(q * (w / 2 - w / n / 2), plinth + h * 0.23, z, ry, 0, q * s * Math.atan2(w / n, h * 0.45)));
    const x = s * (w / 2 + 0.03); for (const y of [h * 0.52, h - 0.1]) beam(d, 0.2, 0.12, at(x, y, 0, s * Math.PI / 2)); for (const q of [-1, 0, 1]) beam(0.2, h - plinth + (q ? 0 : rh * 0.8), 0.1, at(x, plinth + (h - plinth + (q ? 0 : rh * 0.8)) / 2, q * (d / 2 - 0.1), s * Math.PI / 2));
  }
  // windows with frames, sills and shutters; a door with a lintel and a step
  const win = (x: number, y: number, z: number, ry: number) => {
    const q = (dx: number, dy: number, dz: number, rz = 0, sy = 0) => at(x, y, z, ry).multiply(at(dx, dy, dz, sy, 0, rz)); beam(0.95, 1.25, 0.06, q(0, 0, 0.0), 'glass');
    for (const s of [-1, 1]) { beam(0.09, 1.4, 0.14, q(s * 0.5, 0, 0.02)); beam(1.1, 0.09, 0.14, q(0, s * 0.66, 0.02)); if (R() < 0.8) beam(0.5, 1.3, 0.05, q(s * 0.8, 0, 0.06, R() < 0.15 ? s * 0.12 : 0, s * -0.12)); } beam(0.05, 1.25, 0.08, q(0, 0, 0.02)); beam(0.95, 0.05, 0.08, q(0, 0.15, 0.02)); beam(1.3, 0.1, 0.26, q(0, -0.72, 0.08), 'stone');
  };
  const nW = Math.max(2, Math.floor(w / 2.7)), door = Math.floor(nW / 2);
  for (const s of [-1, 1]) for (let i = 0; i < nW; i++) {
    const x = -w / 2 + (i + 0.5) * (w / nW), z = s * (d / 2 + 0.02), ry = s > 0 ? 0 : Math.PI;
    if (s === 1 && i === door) { beam(1.1, 2.15, 0.1, at(x, 1.1, z, ry)); beam(1.5, 0.22, 0.2, at(x, 2.3, z, ry), 'stone'); for (const q of [-1, 1]) beam(0.16, 2.2, 0.18, at(x + q * 0.66, 1.1, z, ry), 'stone'); beam(1.7, 0.18, 0.7, at(x, 0.09, z + 0.35, ry), 'stone'); } else win(x, 1.75, z, ry);
    if (two) win(x, h * 0.5 + 1.45, z, ry);
  }
  for (const s of [-1, 1]) win(s * (w / 2 + 0.02), two ? h * 0.5 + 1.45 : 1.75, 0, s * Math.PI / 2);
  // the chimney, four sides, with a pot
  const cx = w * 0.27, top = h + rh + 0.9, base = h + rh * 0.35; for (let i = 0; i < 4; i++) add('bricks', rect(0.8, top - base), at(cx + Math.sin(i * Math.PI / 2) * 0.34, (top + base) / 2, -d * 0.12 + Math.cos(i * Math.PI / 2) * 0.34, i * Math.PI / 2), 0.13, 9, 'trim'); beam(0.98, 0.98, 0.14, at(cx, top, -d * 0.12, 0, -Math.PI / 2), 'stone');
  return S;
}

// ---------------------------------------------------------------- pieces in the air
const airShader = (uT: THREE.IUniform) => (sh: { uniforms: Record<string, THREE.IUniform>; vertexShader: string }) => {
  sh.uniforms.uT = uT;
  sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 aC; attribute vec4 aV; attribute vec4 aW; uniform float uT; mat3 rotM(vec3 a, float t){ float c = cos(t), s = sin(t), k = 1.0 - c; return mat3(c + a.x*a.x*k, a.y*a.x*k + a.z*s, a.z*a.x*k - a.y*s, a.x*a.y*k - a.z*s, c + a.y*a.y*k, a.z*a.y*k + a.x*s, a.x*a.z*k + a.y*s, a.y*a.z*k - a.x*s, c + a.z*a.z*k); }`)
    .replace('#include <beginnormal_vertex>', 'float tt = clamp(uT - 0.0, 0.0, aV.w); mat3 rm = rotM(aW.xyz, aW.w * tt); vec3 objectNormal = rm * normal;')
    .replace('#include <begin_vertex>', `vec3 transformed = rm * (position - aC) + aC + aV.xyz * tt - vec3(0.0, ${(G / 2).toFixed(2)} * tt * tt, 0.0);`);
};
interface Fall { mesh: THREE.Mesh[]; t: number; end: number; u: THREE.IUniform; bits: { geo: THREE.BufferGeometry; mat: Mat; c: THREE.Vector3; v: THREE.Vector3; ax: THREE.Vector3; w: number; land: number }[] }

export class Building {
  readonly group = new THREE.Group(); readonly slabs: Slab[]; private chunks: Chunk[] | null = null; private still: THREE.BufferGeometry[] = []; private falls: Fall[] = []; private rest: Partial<Record<Mat, THREE.BufferGeometry[]>> = {};
  private R: Rng; down = false; private row: { R: Row; key: number; had: Set<Mat> } | null = null;
  /** stand in a row: drawn with the other houses from here on (call it once the house is in its place) */
  join(R: Row) { this.group.updateMatrixWorld(true); this.row = { R, key: R.key(), had: new Set() }; this.show(); }
  constructor(readonly w: number, readonly d: number, readonly h: number, kind: number, seed: number) {
    this.R = mulberry(seed); this.slabs = plan(w, d, h, kind, this.R); this.show();
  }
  /** how much of the walls still stands, 0..1 */
  get standing() { if (!this.chunks) return 1; let a = 0, n = 0; for (const c of this.chunks) if (c.part === 'wall') { n++; if (c.alive) a++; } return a / n; }
  get falling() { return this.falls.length; }
  /** one mesh per material; beams and panes cast no shadow of their own, since the walls behind them already do */
  private show() {
    for (const m of [...this.group.children]) if (m.name === 'still') { this.group.remove(m); (m as THREE.Mesh).geometry.dispose(); }
    const by: Partial<Record<Mat, THREE.BufferGeometry[]>> = {}; const put = (m: Mat, g: THREE.BufferGeometry) => { (by[m] ??= []).push(g); };
    if (!this.chunks) for (const s of this.slabs) put(s.mat, prism(s.poly, s.thick, s.m, TILE[s.mat], true)); else for (const c of this.chunks) if (c.alive) put(c.mat, c.geo);
    for (const k of Object.keys(this.rest) as Mat[]) for (const g of this.rest[k]!) put(k, g);
    const M = materials(), W = this.row;
    if (W) { for (const k of W.had) if (!by[k]) W.R.put(W.key, k, M[k], null, this.group.matrixWorld, true); for (const k of Object.keys(by) as Mat[]) { const g = mergeGeometries(by[k]!, false)!; W.R.put(W.key, k, M[k], g, this.group.matrixWorld, k !== 'glass' && k !== 'timber'); W.had.add(k); g.dispose(); if (!this.chunks) by[k]!.forEach((x) => x.dispose()); } return; }
    for (const k of Object.keys(by) as Mat[]) { const g = mergeGeometries(by[k]!, false)!, m = new THREE.Mesh(g, M[k]); m.castShadow = k !== 'glass' && k !== 'timber'; m.receiveShadow = true; m.name = 'still'; this.group.add(m); if (!this.chunks) by[k]!.forEach((x) => x.dispose()); }
  }
  private cut() {
    if (this.chunks) return this.chunks; const out: Chunk[] = [];
    for (const s of this.slabs) for (const p of s.cell > 5 ? [s.poly] : shatter(s.poly, s.cell, this.R)) {
      const g = prism(p, s.thick, s.m, TILE[s.mat], true, s.part === 'trim' ? 1 : 0.98 + this.R() * 0.03); g.computeBoundingSphere(); out.push({ mat: s.mat, geo: g, c: g.boundingSphere!.center.clone(), r: g.boundingSphere!.radius, part: s.part, alive: true, host: -1 });
    }
    // windows, beams and doors hang on the nearest piece of wall
    const walls = out.map((c, i) => [c, i] as const).filter(([c]) => c.part === 'wall'); for (const c of out) if (c.part === 'trim') { let b = 1e9; for (const [q, i] of walls) { const d = q.c.distanceToSquared(c.c); if (d < b) { b = d; c.host = i; } } }
    return this.chunks = out;
  }
  /** a blow at a point (in the house's own space): what is within r breaks off, then whatever that held up; returns how many pieces fell */
  hit(p: THREE.Vector3, r: number, force = 1, at0 = false) {
    const C = this.cut(), lost: [Chunk, number][] = []; const lose = (c: Chunk, delay: number) => { c.alive = false; lost.push([c, delay]); };
    for (const c of C) if (c.alive && c.c.distanceTo(p) < r + c.r * 0.35) lose(c, 0);
    // what stood on them: a wall piece needs a living piece under it (or the ground); a roof piece needs wall near its foot; trim needs its host
    for (let pass = 0; pass < 8; pass++) { let n = 0; const alive = C.filter((c) => c.alive && c.part === 'wall');
      for (const c of C) if (c.alive) {
        const ok = c.part === 'trim' ? C[c.host]?.alive ?? true : c.part === 'wall' ? c.c.y < 1.3 || alive.some((q) => q !== c && q.c.y < c.c.y - 0.15 && c.c.y - q.c.y < 2.4 && Math.hypot(q.c.x - c.c.x, q.c.z - c.c.z) < 1.25)
          : alive.some((q) => q.c.y > c.c.y - 4.2 && Math.hypot(q.c.x - c.c.x, q.c.z - c.c.z) < Math.min(this.w, this.d) * 0.42);
        if (!ok) { lose(c, 0.12 + pass * 0.13); n++; }
      } if (!n) break; }
    if (lost.length) this.launch(lost, p, force, at0); return lost.length;
  }
  /** everything comes down, from the blow outward */
  collapse(p: THREE.Vector3, force = 1, at0 = false) { this.down = true; const C = this.cut(), lost: [Chunk, number][] = []; for (const c of C) if (c.alive && !(c.part === 'wall' && c.c.y < 1.1 && this.R() < 0.6)) { c.alive = false; lost.push([c, c.c.distanceTo(p) * 0.045 + (c.part === 'roof' ? 0.05 : 0)]); } if (lost.length) this.launch(lost, p, force, at0); }
  /** the heap the pieces come to rest on, highest in the middle */
  private heap(x: number, z: number) { if (!this.down) return 0; const q = Math.max(Math.abs(x) / (this.w * 0.62), Math.abs(z) / (this.d * 0.66)); return Math.max(0, 1 - q * q) * this.h * 0.2; }
  private launch(lost: [Chunk, number][], p: THREE.Vector3, force: number, at0: boolean) {
    const R = this.R, F: Fall = { mesh: [], t: 0, end: 0, u: { value: 0 }, bits: [] };
    for (const [c, delay] of lost) {
      const away = c.c.clone().sub(p); away.y = Math.max(0, away.y); const dist = away.length() || 1, k = delay > 0 ? 0.35 : force * 5.5 / (0.8 + dist * 0.5); away.normalize();
      // thrown out of the wall they stood in, or simply dropped
      const v = new THREE.Vector3(away.x * k + (R() - 0.5) * 1.4, (delay > 0 ? 0 : 1.5 + R() * 3 * force), away.z * k + (R() - 0.5) * 1.4), small = Math.min(0.32, c.r * 0.28);
      let land = 1; for (let i = 0; i < 4; i++) { const y = this.heap(c.c.x + v.x * land, c.c.z + v.z * land) + small * (0.4 + R() * 0.9); land = (v.y + Math.sqrt(Math.max(0.0001, v.y * v.y + 2 * G * Math.max(0.01, c.c.y - y)))) / G; }
      // it comes to rest lying nearly flat: turn by whatever angle brings its broad side up
      const n = new THREE.Vector3().fromBufferAttribute(c.geo.getAttribute('normal') as THREE.BufferAttribute, 0), up = new THREE.Vector3((R() - 0.5) * 0.7, 1, (R() - 0.5) * 0.7).normalize(); if (n.y < 0) up.negate(); const ax = n.clone().cross(up); if (ax.lengthSq() < 1e-6) ax.set(1, 0, 0); ax.normalize();
      const w = n.angleTo(up) + (delay > 0 || R() < 0.5 ? 0 : Math.PI * 2); F.bits.push({ geo: c.geo, mat: c.mat, c: c.c, v, ax, w: w / land, land }); F.end = Math.max(F.end, land);
    }
    if (at0) { this.settle(F); this.show(); return; }
    const M = materials(), by = new Map<Mat, THREE.BufferGeometry[]>();
    for (const b of F.bits) { const g = b.geo.clone(), n = g.getAttribute('position').count, C = new Float32Array(n * 3), V = new Float32Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { C.set([b.c.x, b.c.y, b.c.z], i * 3); V.set([b.v.x, b.v.y, b.v.z, b.land], i * 4); W.set([b.ax.x, b.ax.y, b.ax.z, b.w], i * 4); } g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aV', new THREE.BufferAttribute(V, 4)); g.setAttribute('aW', new THREE.BufferAttribute(W, 4)); if (!by.has(b.mat)) by.set(b.mat, []); by.get(b.mat)!.push(g); }
    for (const [k, list] of by) { const m = M[k].clone(); m.onBeforeCompile = airShader(F.u); m.customProgramCacheKey = () => 'iron-fall'; const x = new THREE.Mesh(mergeGeometries(list, false)!, m); x.frustumCulled = false; x.receiveShadow = true; this.group.add(x); F.mesh.push(x); }
    this.falls.push(F); this.show();
  }
  /** landed: the pieces join the still picture where they lie */
  private settle(F: Fall) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(); for (const b of F.bits) { const g = b.geo.clone(), o = b.c.clone().addScaledVector(b.v, b.land); o.y -= G / 2 * b.land * b.land; m.makeTranslation(-b.c.x, -b.c.y, -b.c.z); g.applyMatrix4(m); m.compose(o, q.setFromAxisAngle(b.ax, b.w * b.land), new THREE.Vector3(1, 1, 1)); g.applyMatrix4(m); (this.rest[b.mat] ??= []).push(g); }
    for (const x of F.mesh) { this.group.remove(x); x.geometry.dispose(); (x.material as THREE.Material).dispose(); }
  }
  step(dt: number) { if (!this.falls.length) return; let done = false; for (const F of this.falls) { F.t += dt; F.u.value = F.t; if (F.t >= F.end) { this.settle(F); done = true; } } if (done) { this.falls = this.falls.filter((F) => F.t < F.end); this.show(); } }
  /** the highest point of the pieces at rest (tests use it: nothing may hang in the air) */
  restTop() { let y = 0; for (const k of Object.keys(this.rest) as Mat[]) for (const g of this.rest[k]!) { g.computeBoundingBox(); y = Math.max(y, g.boundingBox!.max.y); } return y; }
}
