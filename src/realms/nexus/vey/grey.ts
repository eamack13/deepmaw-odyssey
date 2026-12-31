// The new city in plain blocks (docs/hub-build.md, stage one): every shape at its real size, tinted by place, ruled in metres.
// Each piece is solid as it is drawn. As a place is finished, its blocks here give way to the real thing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CityWorld } from '../own/walk';
import { GROUND } from '../places';
import type { P2 } from './map';
import { inPoly } from './map';

/** a sheet ruled in metres */
function ruled() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; g.fillStyle = '#e8e8ea'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#a8a8b0'; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); g.strokeStyle = 'rgba(150,150,160,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(64, 0); g.lineTo(64, 128); g.moveTo(0, 64); g.lineTo(128, 64); g.stroke();
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** the picture on it lies by where it is, so a metre is a metre on every face */
function byPlace(g: THREE.BufferGeometry, tint: number) {
  const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); const p = n.getAttribute('position'), m = n.getAttribute('normal'), uv = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3), c = new THREE.Color(tint);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(m.getX(i)), ay = Math.abs(m.getY(i)), az = Math.abs(m.getZ(i)), x = p.getX(i), y = p.getY(i), z = p.getZ(i); uv[i * 2] = ay > 0.5 ? x : ax > az ? z : x; uv[i * 2 + 1] = ay > 0.5 ? z : y; col.set([c.r, c.g, c.b], i * 3); }
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal'].includes(k)) n.deleteAttribute(k); n.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); n.setAttribute('color', new THREE.BufferAttribute(col, 3)); return n;
}
/** cut a polygon to a square */
export function cut(q: P2[], x0: number, x1: number, z0: number, z1: number): P2[] {
  let o = q; for (const [ax, v, keep] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]] as [0 | 1, number, number][]) { const n: P2[] = []; for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length], da = (a[ax] - v) * keep, db = (b[ax] - v) * keep; if (da >= 0) n.push(a); if (da * db < 0) { const t = da / (da - db); n.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } o = n; if (o.length < 3) return []; } return o;
}
export class Grey {
  private solid: THREE.BufferGeometry[] = []; private floor: THREE.BufferGeometry[] = [];
  /** off: solid, but drawn by somebody else */ draw = true;
  readonly mat = new THREE.MeshStandardMaterial({ map: ruled(), vertexColors: true, roughness: 0.92 });
  constructor(private W: CityWorld) {}
  private put(g: THREE.BufferGeometry, tint: number, floor = false) { if (!this.draw) { g.dispose(); return; } (floor ? this.floor : this.solid).push(byPlace(g, tint)); }
  /** a box standing on y (above the square), solid unless it's only to look at */
  box(x: number, z: number, w: number, d: number, y: number, h: number, tint = 0x9a9aa2, o: { ry?: number; walk?: boolean; ghost?: boolean; tag?: string } = {}) {
    const g = new THREE.BoxGeometry(w, h, d); if (o.ry) g.rotateY(o.ry); g.translate(x, GROUND + y + h / 2, z); this.put(g, tint, o.walk); if (!o.ghost) this.W.turned(x, z, w, d, o.ry ?? 0, GROUND + y, GROUND + y + h, o.tag); return this;
  }
  round(x: number, z: number, r: number, y: number, h: number, tint = 0x9a9aa2, top = r, ghost = false) { const g = new THREE.CylinderGeometry(top, r, h, 24); g.translate(x, GROUND + y + h / 2, z); this.put(g, tint); if (!ghost) this.W.disc(x, z, r, GROUND + y, GROUND + y + h); return this; }
  shape(g: THREE.BufferGeometry, tint: number) { this.put(g, tint); return this; }
  /** a house: walls you can't pass, a pitched or flat roof, and dry ground above it as far as the rain knows */
  house(x0: number, x1: number, z0: number, z1: number, y: number, h: number, tint: number, flat = false) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0; this.box(cx, cz, w, d, y - 1, h + 1, tint, { walk: flat });
    if (!flat) { const along = w > d, r = Math.min(3.2, Math.min(w, d) * 0.55), a = (along ? d : w) / 2 + 0.25, l = (along ? w : d) + 0.1, s = new THREE.Shape([new THREE.Vector2(-a, 0), new THREE.Vector2(a, 0), new THREE.Vector2(0, r)]), g = new THREE.ExtrudeGeometry(s, { depth: l, bevelEnabled: false }).translate(0, 0, -l / 2); if (along) g.rotateY(Math.PI / 2); g.translate(cx, GROUND + y + h, cz); this.put(g, new THREE.Color(tint).multiplyScalar(0.55).getHex()); this.W.box(cx, cz, w, d, GROUND + y + h, 80, 'barrier'); }
    return this;
  }
  /** paving over an outline, following the lie of the land, thick enough that nothing gets under it */
  ground(poly: P2[], h: (x: number, z: number) => number, outside: (x: number, z: number) => number | null, tint: number, order: number, cell: number, wall = true) {
    const X = poly.map((p) => p[0]), Z = poly.map((p) => p[1]), pos: number[] = [], lift = -order * 0.0015;
    for (let x = Math.floor(Math.min(...X) / cell) * cell; x < Math.max(...X); x += cell) for (let z = Math.floor(Math.min(...Z) / cell) * cell; z < Math.max(...Z); z += cell) {
      const q = cut(poly, x, x + cell, z, z + cell); if (q.length < 3) continue; const v = q.map((p) => new THREE.Vector2(p[0], p[1]));
      for (const t of THREE.ShapeUtils.triangulateShape(v, [])) { const [a, b, c] = t.map((i) => q[i]), up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) < 0; if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) < 1e-7) continue; for (const p of up ? [a, b, c] : [a, c, b]) pos.push(p[0], GROUND + h(p[0], p[1]) + lift, p[1]); }
    }
    const top = new THREE.BufferGeometry(); top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); this.put(top, tint, true);
    // its sides, down into the sea; and where the land outside is lower, a wall you can't walk through
    const side: number[] = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(len / 1.2)); if (len < 0.02) continue; const ex = (b[0] - a[0]) / len, ez = (b[1] - a[1]) / len; let nx = ez, nz = -ex; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (inPoly(mx + nx * 0.03, mz + nz * 0.03, poly)) { nx = -nx; nz = -nz; } // n points out
      for (let k = 0; k < n; k++) { const p: P2 = [a[0] + (b[0] - a[0]) * (k / n), a[1] + (b[1] - a[1]) * (k / n)], q: P2 = [a[0] + (b[0] - a[0]) * ((k + 1) / n), a[1] + (b[1] - a[1]) * ((k + 1) / n)], hp = h(p[0] - nx * 0.01, p[1] - nz * 0.01), hq = h(q[0] - nx * 0.01, q[1] - nz * 0.01), P = [p[0], GROUND + hp + lift, p[1]], Q = [q[0], GROUND + hq + lift, q[1]], P0 = [p[0], -3.4, p[1]], Q0 = [q[0], -3.4, q[1]], flip = (q[0] - p[0]) * nz - (q[1] - p[1]) * nx > 0;
        side.push(...(flip ? [...P, ...P0, ...Q, ...Q, ...P0, ...Q0] : [...P, ...Q, ...P0, ...Q, ...Q0, ...P0]));
        const out = outside((p[0] + q[0]) / 2 + nx * 0.25, (p[1] + q[1]) / 2 + nz * 0.25), lo = Math.min(hp, hq); if (wall && (out === null || out < lo - 0.3)) this.W.poly([p, q, [q[0] - nx * 0.4, q[1] - nz * 0.4], [p[0] - nx * 0.4, p[1] - nz * 0.4]], -4, GROUND + lo - 0.02);
      } }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(side, 3)); this.put(s, new THREE.Color(tint).multiplyScalar(0.7).getHex()); return this;
  }
  /** everything, by squares of twenty-two metres: [what you can walk on, the rest] */
  done(scene: THREE.Scene): { floors: THREE.Mesh[]; rest: THREE.Mesh[] } {
    const sets = (l: THREE.BufferGeometry[], name: string) => { const by = new Map<string, THREE.BufferGeometry[]>(); for (const g of l) { g.computeBoundingBox(); const b = g.boundingBox!, k = `${Math.round((b.min.x + b.max.x) / 60)},${Math.round((b.min.z + b.max.z) / 60)}`; (by.get(k) ?? by.set(k, []).get(k)!).push(g); } return [...by.values()].map((q) => { const m = new THREE.Mesh(mergeGeometries(q)!, this.mat); m.castShadow = m.receiveShadow = true; m.name = name; scene.add(m); return m; }); };
    const out = { floors: sets(this.floor, 'floors'), rest: sets(this.solid, 'blocks') }; this.floor = []; this.solid = []; return out;
  }
}
