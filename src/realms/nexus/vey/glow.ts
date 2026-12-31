// Lamplight, painted into the city in advance (docs/hub-build.md, section 6): a few hundred lamps for the price of one picture.
// The light of every lamp, stopped by the walls it meets, is kept on four floors above the ground; stone, people and props all read it.
import * as THREE from 'three';
import { GROUND } from '../places';
import { to, up } from '../own/move';

export interface Lamp { x: number; /** above the square */ y: number; z: number; c: THREE.Color; /** how far it reaches */ r: number; /** how many lamps must burn before this one does */ from: number; until?: number }
const X0 = -56, Z0 = -42, W = 114, D = 92, NX = 400, NZ = 322, SX = W / NX, SZ = D / NZ;
/** the four floors */ const YS = [0.3, 3, 7.5, 14];
export const KIND = { flame: 0xffa962, window: 0xffb46a, gold: 0xffbd62, candle: 0xff9c4e, honey: 0xffc684, office: 0xa9d6b0, sea: 0x5fd0bc, white: 0xffe9bd, cold: 0x8fb6ff, rose: 0xff6a78 };

export class Glow {
  readonly lamps: Lamp[] = []; private top = new Float32Array(NX * NZ).fill(-9);
  /** colour, and which way it comes from (with whether rain reaches there) */
  readonly light: THREE.DataTexture; readonly from: THREE.DataTexture; private E = new Float32Array(NX * NZ * 4 * 6); private last = -1;
  constructor() {
    const mk = (a: Uint16Array | Uint8Array, t: THREE.TextureDataType) => { const q = new THREE.DataTexture(a as never, NX * 2, NZ * 2, THREE.RGBAFormat, t); q.minFilter = q.magFilter = THREE.LinearFilter; q.needsUpdate = true; return q; };
    this.light = mk(new Uint16Array(NX * NZ * 16), THREE.HalfFloatType); this.from = mk(new Uint8Array(NX * NZ * 16).fill(128), THREE.UnsignedByteType);
  }
  static readonly vol = new THREE.Vector4(X0, Z0, 1 / W, 1 / D);
  add(x: number, y: number, z: number, c: number, power = 1, r = 9, from = 0, until?: number) { [x, z] = to(x, z); y = up(y); this.lamps.push({ x, y, z, c: new THREE.Color(c).multiplyScalar(power), r, from, until }); return this; }
  /** something light can't get through, up to `top` above the square */
  wall(x0: number, x1: number, z0: number, z1: number, top: number) { { const [a, c] = to(x0, z0), [b, d] = to(x1, z1); [x0, x1, z0, z1] = [Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d)]; top = up(top); } for (let j = Math.max(0, Math.ceil((z0 - Z0) / SZ - 0.5)); j < NZ && Z0 + (j + 0.5) * SZ < z1; j++) for (let i = Math.max(0, Math.ceil((x0 - X0) / SX - 0.5)); i < NX && X0 + (i + 0.5) * SX < x1; i++) this.top[j * NX + i] = Math.max(this.top[j * NX + i], top); return this; }
  private roof = new Float32Array(NX * NZ).fill(-9);
  /** somewhere rain doesn't fall, below `y` */
  cover(x0: number, x1: number, z0: number, z1: number, y: number) { { const [a, c] = to(x0, z0), [b, d] = to(x1, z1); [x0, x1, z0, z1] = [Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d)]; y = up(y); } for (let j = Math.max(0, Math.ceil((z0 - Z0) / SZ - 0.5)); j < NZ && Z0 + (j + 0.5) * SZ < z1; j++) for (let i = Math.max(0, Math.ceil((x0 - X0) / SX - 0.5)); i < NX && X0 + (i + 0.5) * SX < x1; i++) this.roof[j * NX + i] = Math.max(this.roof[j * NX + i], y); return this; }
  dry(x: number, y: number, z: number) { const i = Math.floor((x - X0) / SX), j = Math.floor((z - Z0) / SZ); return i >= 0 && j >= 0 && i < NX && j < NZ && this.roof[j * NX + i] > y; }
  /** does the light at `a` reach that place? */
  private clear(l: Lamp, x: number, y: number, z: number) {
    const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz), n = Math.ceil(d / 0.36); for (let k = 1; k < n; k++) { const t = k / n, i = Math.floor((l.x + dx * t - X0) / SX), j = Math.floor((l.z + dz * t - Z0) / SZ); if (i < 0 || j < 0 || i >= NX || j >= NZ) continue; const h = this.top[j * NX + i]; if (h > l.y + (y - l.y) * t && !(k < 2 || d * t < 0.5)) return false; } return true;
  }
  /** paint it again, with so many lamps lit in the tower */
  bake(lit: number) {
    const key = this.lamps.reduce((a, l, i) => a + (this.on(l, lit) ? i * 7 + 1 : 0), 0); if (key === this.last) return false; this.last = key; const E = this.E; E.fill(0);
    for (const l of this.lamps) { if (!this.on(l, lit)) continue; const i0 = Math.max(0, Math.floor((l.x - l.r - X0) / SX)), i1 = Math.min(NX - 1, Math.ceil((l.x + l.r - X0) / SX)), j0 = Math.max(0, Math.floor((l.z - l.r - Z0) / SZ)), j1 = Math.min(NZ - 1, Math.ceil((l.z + l.r - Z0) / SZ));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = X0 + (i + 0.5) * SX, z = Z0 + (j + 0.5) * SZ, h2 = (x - l.x) ** 2 + (z - l.z) ** 2; if (h2 > l.r * l.r) continue;
        for (let f = 0; f < 4; f++) { const y = YS[f], dy = l.y - y, d2 = h2 + dy * dy, q = 1 - d2 / (l.r * l.r); if (q <= 0) continue; const solid = this.top[j * NX + i] > y + 0.2; if (!solid && !this.clear(l, x, y, z)) continue; const v = (q * q) / (0.55 + d2 * 0.3) * (solid ? 0.5 : 1), d = Math.sqrt(d2) + 0.01, o = (f * NX * NZ + j * NX + i) * 6, w = v * (l.c.r + l.c.g + l.c.b); E[o] += v * l.c.r; E[o + 1] += v * l.c.g; E[o + 2] += v * l.c.b; E[o + 3] += (w * (l.x - x)) / d; E[o + 4] += (w * dy) / d; E[o + 5] += (w * (l.z - z)) / d; } } }
    // walls hold no light of their own: they take it from whatever is beside them, so nothing bleeds dark at a corner
    const A = this.light.image.data as unknown as Uint16Array, B = this.from.image.data as unknown as Uint8Array, H = THREE.DataUtils.toHalfFloat;
    for (let f = 0; f < 4; f++) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { let r = 0, g = 0, b = 0, x = 0, y = 0, z = 0, w = 0; for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) { const m = i + a, n = j + c; if (m < 0 || n < 0 || m >= NX || n >= NZ) continue; const k = (a || c ? (a && c ? 0.5 : 0.75) : 1.4) * (this.top[n * NX + m] > YS[f] + 0.2 ? 0.05 : 1), o = (f * NX * NZ + n * NX + m) * 6; r += E[o] * k; g += E[o + 1] * k; b += E[o + 2] * k; x += E[o + 3] * k; y += E[o + 4] * k; z += E[o + 5] * k; w += k; }
      const o = ((j + (f >> 1) * NZ) * NX * 2 + i + (f & 1) * NX) * 4, s = r + g + b + 1e-6; A[o] = H(r / w); A[o + 1] = H(g / w); A[o + 2] = H(b / w); A[o + 3] = H(1); B[o] = 128 + (127 * x) / s; B[o + 1] = 128 + (127 * y) / s; B[o + 2] = 128 + (127 * z) / s; B[o + 3] = this.roof[j * NX + i] > YS[f] ? 0 : 255; }
    this.light.needsUpdate = this.from.needsUpdate = true; return true;
  }
  on(l: Lamp, lit: number) { return lit >= l.from && !(l.until !== undefined && lit >= l.until); }
  /** the brightest lamps near a place, for the smears they leave on wet stone */
  near(x: number, z: number, lit: number, n: number): Lamp[] { return this.lamps.filter((l) => this.on(l, lit)).map((l) => ({ l, k: (l.c.r + l.c.g) * Math.min(1, l.r / 6) / (6 + Math.hypot(l.x - x, l.z - z)) })).sort((a, b) => b.k - a.k).slice(0, n).map((q) => q.l); }
}
void GROUND;
