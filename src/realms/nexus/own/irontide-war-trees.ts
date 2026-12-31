// Iron Tide's trees (combat document 12.3).
// One picture holds every leaf, needle and bark (tools/foliage-atlas.py, from CC0 photographs), so a whole tree is one draw.
// Trees near you are real branches with about a hundred leafy sprays each. Past `near.value` metres every tree on the map is
// one flat picture in a single draw: eight views round it and one from above, painted at the start from the real tree. The two
// swap through a dither, so nothing pops. Wind, the whip of a big gun and leaves blown off by shells all happen in the shader.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import atlasUrl from '../../../assets/textures/iron/foliage.webp?url';
import { mulberry } from './irontide-war-terrain';

type V3 = THREE.Vector3; const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const COLS = 4, ROWS = 2, CUT = 0.5;
const enum Cell { Spray, Spray2, Bough, Bough2, Tuft, Bark, PineBark, Birch }

/** how far in front of the camera leaves dissolve, so nothing hides your tank (metres; set by the view every frame) */
export const leafClear = { value: 0 };
/** where real trees give way to painted ones, metres */
export const near = { value: 180 };
const wind = { value: 0 }, gusts = { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 9)) }; let gustAt = 0;
/** a gun or a shell goes off: the trees round it are thrown back, then swing home */
export function whip(x: number, z: number, power: number) { gusts.value[gustAt].set(x, z, power, 0); gustAt = (gustAt + 1) % 4; }
export function blow(dt: number) { wind.value += dt; for (const g of gusts.value) g.w += dt; }

// ---------- the leaf picture, with smaller copies that keep as much leaf as the big one (or far trees thin out and sparkle)
const atlas = new THREE.DataTexture(null, 1, 1); let ready = false;
/** halve a picture again and again; in each leafy cell, alpha is scaled until as much of it passes the cut as in the original */
export function keepLeaf(data: Uint8Array | Uint8ClampedArray, w: number, h: number, cols: number, rows: number, cut: number) {
  const share = (D: Uint8Array | Uint8ClampedArray, W: number, cw: number, ch: number, c: number, r: number, k: number) => { let n = 0; for (let y = r * ch; y < (r + 1) * ch; y++) for (let x = c * cw; x < (c + 1) * cw; x++) if (D[(y * W + x) * 4 + 3] * k >= cut * 255) n++; return n / (cw * ch); };
  const out = [{ data, width: w, height: h }], want: number[] = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) want.push(share(data, w, w / cols, h / rows, c, r, 1));
  let D = data, W = w, H = h;
  while (W > 1 || H > 1) {
    const W2 = Math.max(1, W >> 1), H2 = Math.max(1, H >> 1), E = new Uint8Array(W2 * H2 * 4), sx = W > 1 ? 1 : 0, sy = H > 1 ? 1 : 0;
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const a = ((y << sy) * W + (x << sx)) * 4, b = a + sx * 4, c = a + sy * W * 4, d = c + sx * 4, o = (y * W2 + x) * 4; for (let k = 0; k < 4; k++) E[o + k] = (D[a + k] + D[b + k] + D[c + k] + D[d + k] + 2) >> 2; }
    const F = E.slice(), cw = W2 / cols, ch = H2 / rows;
    if (cw >= 4 && ch >= 4) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const q = want[r * cols + c]; if (q > 0.98 || q < 0.01) continue; let lo = 0.5, hi = 6; for (let i = 0; i < 10; i++) { const m = (lo + hi) / 2; if (share(E, W2, cw, ch, c, r, m) < q) lo = m; else hi = m; } for (let y = r * ch; y < (r + 1) * ch; y++) for (let x = c * cw; x < (c + 1) * cw; x++) { const o = (y * W2 + x) * 4 + 3; F[o] = Math.min(255, Math.ceil(E[o] * hi)); } }
    out.push({ data: F, width: W2, height: H2 }); D = E; W = W2; H = H2;
  }
  return out;
}
let loading: Promise<void> | null = null;
/** resolves once the leaves can be drawn */
export function leavesReady() {
  return loading ??= (async () => {
    const im = new Image(); im.src = atlasUrl; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(im, 0, 0);
    // a canvas throws away the colour of clear pixels; spread the leaves' own colour under them so no dark rim shows
    const D = x.getImageData(0, 0, c.width, c.height).data, cw = c.width / COLS, ch = c.height / ROWS;
    for (let k = 0; k < COLS * ROWS; k++) { const x0 = (k % COLS) * cw, y0 = Math.floor(k / COLS) * ch; let r = 0, g = 0, b = 0, n = 0; for (let y = 0; y < ch; y += 3) for (let i = 0; i < cw; i += 3) { const o = ((y0 + y) * c.width + x0 + i) * 4; if (D[o + 3] > 200) { r += D[o]; g += D[o + 1]; b += D[o + 2]; n++; } } r /= n; g /= n; b /= n;
      for (let y = 0; y < ch; y++) for (let i = 0; i < cw; i++) { const o = ((y0 + y) * c.width + x0 + i) * 4, a = D[o + 3] / 255; if (a < 0.98) { D[o] = r + (D[o] - r) * a; D[o + 1] = g + (D[o + 1] - g) * a; D[o + 2] = b + (D[o + 2] - b) * a; } } }
    const mips = keepLeaf(D, c.width, c.height, COLS, ROWS, CUT).map((m) => ({ data: new Uint8Array(m.data.buffer, m.data.byteOffset, m.data.length), width: m.width, height: m.height }));
    atlas.image = mips[0]; atlas.mipmaps = mips; atlas.format = THREE.RGBAFormat; atlas.type = THREE.UnsignedByteType; atlas.colorSpace = THREE.SRGBColorSpace; atlas.generateMipmaps = false; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.magFilter = THREE.LinearFilter; atlas.anisotropy = 4; atlas.needsUpdate = true; ready = true;
  })();
}

// ---------- building a tree. `aux` on every point: how much it sways, how shaded it is, which spray it belongs to (0 = wood)
const uvOf = (c: Cell, u: number, v: number): [number, number] => { const e = 0.008; return [((c % COLS) + e + u * (1 - 2 * e)) / COLS, (Math.floor(c / COLS) + 1 - e - v * (1 - 2 * e)) / ROWS]; };
class Tree3 {
  P: number[] = []; N: number[] = []; U: number[] = []; A: number[] = [];
  private pt(p: V3, n: V3, uv: [number, number], sway: number, lit: number, id: number) { this.P.push(p.x, p.y, p.z); this.N.push(n.x, n.y, n.z); this.U.push(uv[0], uv[1]); this.A.push(sway, lit, id); }
  /** a limb through some points, tapering; the bark runs up and back so its picture never shows a seam */
  limb(pts: V3[], r0: number, r1: number, cell: Cell, sides = 5, tile = 0.12) {
    const rings: { p: V3; n: V3 }[][] = []; let run = 0; const vs: number[] = [];
    pts.forEach((p, i) => { const d = (pts[i + 1] ?? p).clone().sub(pts[i - 1] ?? p).normalize(), a = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : UP, s = a.clone().cross(d).normalize(), t = d.clone().cross(s), r = r0 + (r1 - r0) * (i / (pts.length - 1)); if (i) run += p.distanceTo(pts[i - 1]); vs.push(run / tile);
      rings.push(Array.from({ length: sides + 1 }, (_, k) => { const q = (k / sides) * Math.PI * 2, n = s.clone().multiplyScalar(Math.cos(q)).addScaledVector(t, Math.sin(q)); return { p: p.clone().addScaledVector(n, r), n }; })); });
    for (let i = 0; i + 1 < pts.length; i++) { const n = Math.max(1, Math.round(vs[i + 1] - vs[i])); for (let m = 0; m < n; m++) for (let k = 0; k < sides; k++) { // one picture's height at a time, turned over every other time
      const at = (ring: number, kk: number) => { const f = (m + ring) / n, a = rings[i][kk], b = rings[i + 1][kk], p = a.p.clone().lerp(b.p, f), nn = a.n.clone().lerp(b.n, f), u = Math.abs(((kk / sides) * 2) % 2 - 1), y = Math.max(0, p.y); this.pt(p, nn, uvOf(cell, u, (m + i) % 2 ? 1 - ring : ring), y * y * 0.35, 0.55 + 0.45 * Math.min(1, y * 6), 0); };
      at(0, k); at(1, k + 1); at(0, k + 1); at(0, k); at(1, k); at(1, k + 1); } }
  }
  /** a leafy spray: its stalk at p, growing along d, w wide and h long, folded down its middle; `out` is which way its light comes from */
  spray(p: V3, d: V3, face: V3, w: number, h: number, fold: number, cell: Cell, out: V3, lit: number, id: number, from = 0.07) {
    const f = d.clone().normalize(), s = f.clone().cross(face).normalize(), n = s.clone().cross(f), g = (u: number, v: number) => p.clone().addScaledVector(f, (v - from) * h).addScaledVector(s, (u - 0.5) * w).addScaledVector(n, -Math.abs(u - 0.5) * 2 * fold * w - (v * v) * fold * 0.35 * h);
    for (const [a, b] of [[0, 0.5], [0.5, 1]]) for (const [u, v] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) { const q = g(u, v), o = out.clone().addScaledVector(s, (u - 0.5) * 0.9).normalize(); this.pt(q, o, uvOf(cell, u, v), Math.max(0, q.y) * 0.35 + v * 0.35, lit * (0.8 + 0.2 * v), id); }
  }
  done() { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', this.P, 3], ['normal', this.N, 3], ['uv', this.U, 2], ['aux', this.A, 3]] as [string, number[], number][]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), n)); return g; }
}
const bent = (a: V3, b: V3, R: () => number, k: number, n = 3) => Array.from({ length: n + 1 }, (_, i) => a.clone().lerp(b, i / n).add(i && i < n ? V((R() - 0.5) * k, (R() - 0.3) * k, (R() - 0.5) * k) : V()));

/** a round-headed tree one unit tall: limbs that fork, each fork carrying a cloud of sprays */
function round(seed: number, o: { trunk: number; fork: number; wide: number; lobes: number; sprays: number; size: number; bark: Cell; lean: number; droop: number }) {
  const R = mulberry(seed), T = new Tree3(), top = V((R() - 0.5) * o.lean, o.fork, (R() - 0.5) * o.lean), mid = V(top.x * 0.6, 0.63, top.z * 0.6); let id = 0;
  T.limb([V(0, -0.03, 0), V(0, 0.015, 0), ...bent(V(0, 0.06, 0), top, R, 0.025)], o.trunk * 1.5, o.trunk * 0.72, o.bark, 7);
  T.limb(bent(top, V(top.x, 0.9, top.z), R, 0.05), o.trunk * 0.7, o.trunk * 0.12, o.bark, 5);
  const lobes: V3[] = [V(top.x, 0.87, top.z)];
  for (let i = 1; i < o.lobes; i++) { const q = i / (o.lobes - 1), a = i * 2.4 + R() * 0.6, y = o.fork + 0.1 + (0.8 - o.fork) * q * 0.85 + R() * 0.05, r = o.wide * (0.62 + 0.38 * Math.sin(Math.PI * (0.25 + q * 0.65))) * (0.6 + R() * 0.25), p = V(top.x + Math.cos(a) * r, y, top.z + Math.sin(a) * r); lobes.push(p); T.limb(bent(V(top.x * (0.7 + q * 0.3), o.fork * (0.72 + q * 0.4), top.z), p, R, 0.05), o.trunk * 0.42, o.trunk * 0.1, o.bark, 4); }
  for (const c of lobes) for (let k = 0, n = Math.round(o.sprays / o.lobes); k < n; k++) {
    const y = 1 - 2 * (k + 0.5) / n, a = k * 2.4 + R(), d = V(Math.cos(a) * Math.sqrt(1 - y * y), y * 0.85 + 0.12, Math.sin(a) * Math.sqrt(1 - y * y)), rr = o.wide * (0.3 + R() * 0.14), p = c.clone().addScaledVector(d, rr * 0.45), out = p.clone().addScaledVector(d, rr).sub(mid).normalize().add(V(0, 0.25, 0)).normalize(), s = o.size * (0.85 + R() * 0.4);
    const deep = Math.min(1, p.distanceTo(mid) / (o.wide * 0.95)), lit = (0.42 + 0.5 * deep) * (0.8 + 0.28 * Math.min(1, Math.max(0, (p.y - 0.35) * 1.7)));
    T.spray(p, d.clone().add(V((R() - 0.5) * 0.7, 0.35 - o.droop, (R() - 0.5) * 0.7)), V(R() - 0.5, R() - 0.5, R() - 0.5).addScaledVector(d, 0.8).normalize(), s * 1.1, s, 0.16, R() < 0.5 ? Cell.Spray : Cell.Spray2, out, lit, ++id);
  }
  return T.done();
}
/** a fir: a straight stem and whorls of boughs that hang like a roof; `ragged` old ones have gaps and a broken top */
function fir(seed: number, wide: number, tiers: number, ragged: number) {
  const R = mulberry(seed), T = new Tree3(), end = ragged > 0.2 ? 0.93 : 1; let id = 0; T.limb([V(0, -0.03, 0), V(0, 0.02, 0), V((R() - 0.5) * 0.01, 0.5, 0), V(0, end, 0)], 0.026, 0.002, Cell.Bark, 7);
  for (let k = 0; k < tiers; k++) {
    const q = k / (tiers - 1), y = 0.11 + ragged * 0.1 + q * (end - 0.17 - ragged * 0.1), L = wide * (Math.pow(1 - q, 0.8) * 0.92 + 0.1) * (0.9 + R() * 0.2), n = q > 0.8 ? 4 : q > 0.5 ? 6 : 7;
    for (let i = 0; i < n; i++) { if (R() < ragged * 0.5) continue; const a = (i / n) * 6.283 + k * 1.1 + R() * 0.5, o = V(Math.cos(a), 0, Math.sin(a)), dip = -0.5 + q * 1.1 + (R() - 0.5) * 0.25, l = L * (0.85 + R() * 0.3), d = o.clone().setY(dip);
      T.spray(V(0, y + (R() - 0.5) * 0.045, 0), d, V(0, 1, 0).addScaledVector(o, -dip).add(V((R() - 0.5) * 0.5, 0, (R() - 0.5) * 0.5)).normalize(), l * 0.95, l * 1.12, 0.3, R() < 0.5 ? Cell.Bough : Cell.Bough2, o.clone().setY(0.55).normalize(), (0.62 + 0.38 * q) * (0.82 + R() * 0.3), ++id, 0.02); }
  }
  if (end === 1) for (let i = 0; i < 3; i++) T.spray(V(0, 0.86, 0), V(0, 1, 0), V(Math.cos(i * 1.05), 0, Math.sin(i * 1.05)), 0.09, 0.16, 0.05, Cell.Bough, V(0, 1, 0), 1, ++id, 0.02);
  return T.done();
}
/** a pine: a tall bare stem, a flat-topped crown of needle tufts */
function pine(seed: number) {
  const R = mulberry(seed), T = new Tree3(), lean = V((R() - 0.5) * 0.09, 0.93, (R() - 0.5) * 0.09); let id = 0; T.limb([V(0, -0.03, 0), V(0, 0.02, 0), ...bent(V(0, 0.08, 0), lean, R, 0.02, 4)], 0.029, 0.006, Cell.PineBark, 7);
  for (let i = 0; i < 15; i++) { const q = i / 14, y = 0.5 + q * 0.42, a = i * 2.4 + R(), r = 0.23 * Math.sin(Math.PI * (0.3 + q * 0.62)) * (0.8 + R() * 0.4), b = V(lean.x * y, y, lean.z * y), e = b.clone().add(V(Math.cos(a) * r, 0.03 + R() * 0.05, Math.sin(a) * r)); T.limb(bent(b, e, R, 0.02, 2), 0.007, 0.002, Cell.PineBark, 3);
    for (let k = 0; k < 6; k++) { const c = e.clone().lerp(b, k < 4 ? R() * 0.25 : 0.3 + R() * 0.3).add(V((R() - 0.5) * 0.09, (R() - 0.2) * 0.06, (R() - 0.5) * 0.09)), out = c.clone().sub(V(b.x, 0.62, b.z)).normalize().add(V(0, 0.35, 0)).normalize(), s = 0.13 + R() * 0.05, d = V(R() - 0.5, R() - 0.5, R() - 0.5).normalize(); T.spray(c, d, V(out.x * 0.6, 0.9, out.z * 0.6).add(V(R() - 0.5, 0, R() - 0.5)).normalize(), s, s, -0.12, Cell.Tuft, out, 0.6 + 0.4 * q, ++id, 0.5); } }
  return T.done();
}
/** what shelling leaves: a splintered stem and a few stubs */
function snag(seed: number) {
  const R = mulberry(seed), T = new Tree3(), top = V(0.03, 0.72 + R() * 0.2, -0.02); T.limb([V(0, -0.03, 0), V(0, 0.02, 0), ...bent(V(0, 0.08, 0), top, R, 0.02, 4)], 0.036, 0.012, Cell.Bark, 7); for (let i = 0; i < 4; i++) T.limb([top.clone(), top.clone().add(V((R() - 0.5) * 0.03, 0.03 + R() * 0.05, (R() - 0.5) * 0.03))], 0.006, 0.0005, Cell.PineBark, 3);
  for (let i = 0; i < 9; i++) { const y = 0.3 + (i / 9) * 0.45, a = i * 2.4 + R(), l = 0.05 + R() * 0.15, b = V(0.03 * y, y, 0); T.limb(bent(b, b.clone().add(V(Math.cos(a) * l, l * (0.2 + R() * 0.6), Math.sin(a) * l)), R, 0.02, 2), 0.009, 0.002, Cell.Bark, 4); }
  return T.done();
}
/** a leafy bush, one unit tall, wider than it is high */
function bushy(seed: number, long = 1.1, deep = 1.1, n = 26, size = 0.62) {
  const R = mulberry(seed), T = new Tree3(); for (let i = 0; i < 5; i++) { const x = (R() - 0.5) * long * 0.7; T.limb([V(x, -0.05, 0), V(x + (R() - 0.5) * 0.3, 0.55, (R() - 0.5) * deep * 0.4)], 0.022, 0.008, Cell.Bark, 3); }
  for (let i = 0; i < n; i++) { const p = V((R() - 0.5) * long * 0.82, 0.02 + R() * 0.5, (R() - 0.5) * deep * 0.62), dome = long > 2 ? 1 : 1 - 0.75 * Math.min(1, (p.x / (long * 0.42)) ** 2 + (p.z / (deep * 0.36)) ** 2); if (long < 2) p.y = 0.02 + (p.y - 0.02) * dome * 1.15; /* round, not a box: low at the edges, one shoulder higher than the other */ if (long < 2) p.y *= 1 + 0.25 * p.x; const out = V(p.x / long * (long > 2 ? 0.4 : 2), 0.25 + p.y, p.z / deep * 2).normalize(), s = size * (0.8 + R() * 0.4) * (long < 2 ? 0.62 + 0.42 * dome : 1); T.spray(p, V((R() - 0.5) * 1.1, 0.9, (R() - 0.5) * 0.9).addScaledVector(out, 0.4), V(R() - 0.5, 0.1, R() - 0.5).add(V(0, 0, p.z > 0 ? 0.5 : -0.5)).normalize(), s * 1.15, s, 0.14, i % 2 ? Cell.Spray : Cell.Spray2, out, 0.5 + 0.55 * Math.min(1, p.y + 0.35), i + 1); }
  return T.done();
}

// ---------- drawing them
const GUST = `uniform vec4 uGust[4]; uniform float uWind;
vec3 treeSway(vec3 at, vec3 aux, float s, float ph) { // metres, world space: the stem slowly, boughs faster, leaves quickest
  float t = uWind; vec3 d = vec3(sin(t * 0.7 + ph) + 0.6 * sin(t * 1.31 + ph * 2.3), 0.0, cos(t * 0.53 + ph * 1.7)) * aux.x * aux.x * 0.012 * s;
  if (aux.z > 0.0) { float q = aux.z * 2.1 + ph; d += vec3(sin(t * 2.1 + q), 0.7 * sin(t * 2.7 + q * 1.7), cos(t * 1.9 + q)) * 0.055 * aux.x + vec3(sin(t * 7.3 + q * 5.0), cos(t * 8.9 + q * 3.0), sin(t * 6.7 + q)) * 0.012; }
  for (int i = 0; i < 4; i++) { vec4 g = uGust[i]; if (g.w > 2.6) continue; vec2 v = at.xz - g.xy; float r = length(v), k = g.z * smoothstep(34.0, 6.0, r) * exp(-g.w * 1.7) * sin(min(g.w * 16.0, 1.57) + max(0.0, g.w - 0.1) * 7.5); d.xz += v / max(r, 1.0) * k * aux.x * s * 0.11; if (aux.z > 0.0) d += vec3(sin(t * 31.0 + aux.z), cos(t * 27.0 + aux.z * 2.0), sin(t * 35.0)) * abs(k) * 0.14; }
  return d; }
float treeDither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;
/** what both the near trees and the painted ones share: one bent normal for both faces, and sunlight coming through the leaves */
const lit = (sh: { fragmentShader: string }, thin: string) => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;').replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
#if NUM_DIR_LIGHTS > 0
{ float toSun = max(0.0, dot(-normalize(vViewPosition), directLight.direction)), wrap = clamp(0.35 - dot(normal, directLight.direction) * 0.65, 0.0, 1.0); reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3(1.05, 1.1, 0.55) * (${thin}) * (wrap * 0.12 + toSun * toSun * toSun * 0.34); }
#endif`); };
function treeMaterial(fades: boolean) {
  const m = new THREE.MeshStandardMaterial({ map: atlas, alphaTest: CUT, side: THREE.DoubleSide, roughness: 0.86, alphaToCoverage: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uClear: leafClear, uNear: near, uWind: wind, uGust: gusts });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aux; varying vec3 vAux; varying float vFar;\n#ifdef USE_INSTANCING\nattribute vec2 state;\n#endif\n${GUST}`).replace('#include <project_vertex>', `vAux = aux; vFar = 0.0;
#ifdef USE_INSTANCING
{ vec3 root = instanceMatrix[3].xyz; float s = length(instanceMatrix[1].xyz), ph = root.x * 0.37 + root.z * 0.21;
  if (aux.z > 0.0 && fract(aux.z * 0.618) < state.x) transformed = vec3(0.0); // blown off
  vec3 w = treeSway(root, aux, s, ph) * (1.0 - state.y); mat3 q = mat3(instanceMatrix); transformed += (transpose(q) * w) / (s * s); vFar = state.y > 0.5 ? 0.0 : distance(root, cameraPosition); }
#endif
#include <project_vertex>`);
    sh.fragmentShader = 'uniform float uClear; uniform float uNear; varying vec3 vAux; varying float vFar;\nfloat treeDither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      diffuseColor.rgb *= vAux.y;
      { float dith = treeDither(gl_FragCoord.xy), d = length(vViewPosition);
        ${fades ? 'if (smoothstep(uNear - 26.0, uNear, vFar) > dith) discard;' : ''}
        if (vAux.z > 0.0) { float off = length(vViewPosition.xy) / max(0.001, vViewPosition.z); // a round window over the middle of the view
          if (max(smoothstep(uClear * 0.82, uClear, d), smoothstep(0.5, 0.95, off) * smoothstep(1.5, 5.0, d)) < dith * 0.98 + 0.01) discard; } }`);
    lit(sh, 'step(0.5, vAux.z) * vAux.y');
  };
  m.customProgramCacheKey = () => 'iron-tree' + fades; return m;
}
export interface TreeType { geo: THREE.BufferGeometry; mat: THREE.MeshStandardMaterial }
/** a broadleaf one unit tall, for planting on its own (the Nexus's square) */
export function broadleaf(seed: number): TreeType { void leavesReady(); return { geo: round(seed, OAK), mat: treeMaterial(false) }; }
/** three metres of hedge */
/** the same hedge from a hundred metres: a few broad sprays */
export function hedgeFar(seed: number) { return mergeGeometries([bushy(seed, 3.3, 0.95, 9, 1.15)])!.scale(1, 1.25, 1); }
export function hedge(seed: number): TreeType { void leavesReady(); return { geo: mergeGeometries([bushy(seed, 3.3, 0.95, 40, 0.72)])!.scale(1, 1.25, 1), mat: treeMaterial(false) }; }
const tint = (k: number, h: number) => new THREE.Color(k * (0.9 + h * 0.2), k, k * (0.86 + h * 0.12));
export const stateOf = (n: number) => new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
/** instance a tree type, with a tint each */
export function instanceTrees(t: TreeType, mats: THREE.Matrix4[], seed: number, shadows: boolean) {
  const R = mulberry(seed), g = t.geo.clone(); g.setAttribute('state', stateOf(Math.max(1, mats.length)));
  const im = new THREE.InstancedMesh(g, t.mat, Math.max(1, mats.length)); im.count = mats.length; mats.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, tint(0.82 + R() * 0.32, R())); }); im.castShadow = shadows; im.receiveShadow = true; im.computeBoundingSphere(); return im;
}

const OAK = { trunk: 0.04, fork: 0.3, wide: 0.4, lobes: 9, sprays: 104, size: 0.24, bark: Cell.Bark, lean: 0.06, droop: 0 };
/** the kinds in the valley: how to build one, how tall in metres, how much of the forest */
export const KINDS: { name: string; tall: number; share: number; make: () => THREE.BufferGeometry }[] = [
  { name: 'fir', tall: 20, share: 0.3, make: () => fir(1, 0.21, 25, 0) }, { name: 'old fir', tall: 23, share: 0.12, make: () => fir(2, 0.185, 26, 0.42) }, { name: 'pine', tall: 18, share: 0.16, make: () => pine(3) },
  { name: 'oak', tall: 13, share: 0.22, make: () => round(4, OAK) }, { name: 'birch', tall: 14, share: 0.18, make: () => round(5, { trunk: 0.017, fork: 0.4, wide: 0.23, lobes: 9, sprays: 90, size: 0.17, bark: Cell.Birch, lean: 0.1, droop: 0.7 }) },
  { name: 'bush', tall: 2.3, share: 0, make: () => bushy(6) }, { name: 'snag', tall: 11, share: 0.02, make: () => snag(7) },
];
export const BUSH = 5, SNAG = 6;
export interface Tree { x: number; z: number; y: number; s: number; rot: number; down: number; type: number; bare: number; k: number; h: number; m: Float32Array }

/** every tree on the map: real ones near the eye, one painted draw for the rest */
export class Forest {
  readonly group = new THREE.Group(); private ims: THREE.InstancedMesh[] = []; private far: THREE.Mesh; private farP: THREE.InstancedBufferAttribute; private grid = new Map<number, number[]>(); private painted = false; private rt: THREE.WebGLRenderTarget | null = null; private last = new THREE.Vector4(1e9); private lastDir = new THREE.Vector3(); private dirty = true; private lost = new Set<number>();
  readonly count = { near: 0, far: 0 }; private base: number; private cap: number;
  /** less than 1 on a machine that cannot keep up: painted trees begin nearer */ ease = 1;
  constructor(readonly trees: Tree[], private quality: 'low' | 'medium' | 'high') {
    this.group.name = 'forest'; this.group.visible = false; this.base = { low: 60, medium: 100, high: 170 }[quality]; this.cap = quality === 'low' ? 260 : 900; const mat = treeMaterial(true);
    KINDS.forEach((k) => { const g = k.make(); g.setAttribute('state', stateOf(this.cap)); const im = new THREE.InstancedMesh(g, mat, this.cap); im.name = 'trees:' + k.name; im.setColorAt(0, new THREE.Color(1, 1, 1)); im.count = 0; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.ims.push(im); this.group.add(im); });
    trees.forEach((t, i) => { const c = this.cell(t.x, t.z); if (!this.grid.has(c)) this.grid.set(c, []); this.grid.get(c)!.push(i); });
    // the painted ones: an upright card and a level one per tree
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0, -0.5, 0, 1, 0.5, 0, 1, 0.5, 1, 1, -0.5, 1, 1]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(24).fill(1), 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    this.farP = new THREE.InstancedBufferAttribute(new Float32Array(trees.length * 4), 4); const Q = new THREE.InstancedBufferAttribute(new Float32Array(trees.length * 4), 4); trees.forEach((t, i) => { this.farP.setXYZW(i, t.x, t.y - 0.2, t.z, t.s); Q.setXYZW(i, t.rot, t.type, t.k, t.h); }); g.setAttribute('aP', this.farP); g.setAttribute('aQ', Q); g.instanceCount = trees.length;
    this.far = new THREE.Mesh(g, this.farMaterial()); this.far.name = 'painted trees'; this.far.frustumCulled = false; this.far.receiveShadow = true; this.group.add(this.far); void leavesReady();
  }
  private cell(x: number, z: number) { return Math.floor(x / 40) * 100003 + Math.floor(z / 40); }
  private pic = { value: null as THREE.Texture | null };
  private farMaterial() {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.9, side: THREE.DoubleSide, alphaTest: 0.42, alphaToCoverage: true });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uPic: this.pic, uNear: near });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aP; attribute vec4 aQ; uniform float uNear; varying vec2 vPic; varying vec3 vTint; varying float vShow;').replace('#include <beginnormal_vertex>', `
vec3 toEye = cameraPosition - aP.xyz; float dist = length(toEye), up = toEye.y / dist; vec2 fw = normalize(toEye.xz + vec2(1e-4)); vec3 rt = vec3(fw.y, 0.0, -fw.x); vec3 objectNormal; vec3 treeAt; float K = aQ.y;
if (position.z < 0.5) { float a = floor(mod((atan(fw.x, fw.y) - aQ.x) / 6.2831853 * 8.0 + 0.5, 8.0)); treeAt = aP.xyz + (rt * position.x * 1.04 + vec3(0.0, position.y * 1.04 - 0.02, 0.0)) * aP.w; vPic = vec2((a + position.x + 0.5) / 8.0, (K + position.y) / 8.0);
  objectNormal = normalize(rt * position.x * 1.5 + vec3(0.0, position.y * 1.1 - 0.1, 0.0) + vec3(fw.x, 0.0, fw.y) * 0.45); vShow = 1.0 - smoothstep(0.62, 0.85, up); }
else { float c = cos(aQ.x), s = sin(aQ.x); vec2 p = vec2(position.x, position.y - 0.5) * 1.04; treeAt = aP.xyz + vec3(c * p.x + s * p.y, K == 5.0 ? 0.6 : 0.62, -s * p.x + c * p.y) * aP.w; vPic = vec2((K + position.x + 0.5) / 8.0, (7.0 + 1.0 - position.y) / 8.0); objectNormal = normalize(vec3(c * p.x + s * p.y, 0.75, -s * p.x + c * p.y)); vShow = smoothstep(0.4, 0.62, up); }
vShow *= smoothstep(uNear - 26.0, uNear, dist); if (vShow <= 0.0) treeAt = aP.xyz; vTint = aQ.z * vec3(0.9 + aQ.w * 0.2, 1.0, 0.86 + aQ.w * 0.12); vTint *= mix(position.z < 0.5 ? 0.5 + 0.32 * position.y : 0.78, 1.0, smoothstep(90.0, 420.0, dist)); /* a real crown shades itself; close to, the painted one has to match it */`).replace('#include <begin_vertex>', 'vec3 transformed = treeAt;');
      sh.fragmentShader = 'uniform sampler2D uPic; varying vec2 vPic; varying vec3 vTint; varying float vShow;\n' + sh.fragmentShader.replace('#include <map_fragment>', `if (vShow <= 0.0 || fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) >= vShow) discard;
vec4 pc = texture2D(uPic, vPic); float lod = max(0.0, 0.5 * log2(max(dot(dFdx(vPic), dFdx(vPic)), dot(dFdy(vPic), dFdy(vPic))) * ${(this.quality === 'low' ? 1024 : 2048) ** 2}.0)); diffuseColor.rgb *= pc.rgb * pc.rgb * vTint; diffuseColor.a = min(1.0, pc.a * (1.0 + lod * 0.28));`);
      lit(sh, '0.8');
    };
    m.customProgramCacheKey = () => 'iron-far-tree'; return m;
  }
  /** paint each kind from eight sides and from above, once, as soon as the leaves have loaded */
  private paint(renderer: THREE.WebGLRenderer) {
    const S = this.quality === 'low' ? 1024 : 2048, c = S / 8, rt = this.rt = new THREE.WebGLRenderTarget(S, S, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }), scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.52, 0.52, 0.52, -0.52, 0.01, 10);
    const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: atlas } }, vertexShader: 'attribute vec3 aux; varying vec2 vU; varying float vL; void main(){ vU = uv; vL = aux.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform sampler2D t; varying vec2 vU; varying float vL; void main(){ vec4 c = texture2D(t, vU, -0.7); if (c.a < 0.45) discard; gl_FragColor = vec4(sqrt(c.rgb * vL), 1.0); }' });
    const was = renderer.getRenderTarget(), col = renderer.getClearColor(new THREE.Color()), al = renderer.getClearAlpha(), auto = renderer.autoClear, sm = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false; rt.scissorTest = true;
    renderer.setClearColor(new THREE.Color(0.02, 0.035, 0.008).convertLinearToSRGB(), 0);
    this.ims.forEach((im, k) => { const g = new THREE.BufferGeometry(); for (const n of ['position', 'uv', 'aux']) g.setAttribute(n, im.geometry.getAttribute(n)); const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; scene.add(mesh);
      for (let v = 0; v < 9; v++) { if (v < 8) { const a = (v / 8) * Math.PI * 2; cam.up.set(0, 1, 0); cam.position.set(Math.sin(a) * 4, 0.5, Math.cos(a) * 4); cam.lookAt(0, 0.5, 0); rt.viewport.set(v * c, k * c, c, c); } else { cam.up.set(0, 0, -1); cam.position.set(0, 4, 0); cam.lookAt(0, 0, 0); rt.viewport.set(k * c, 7 * c, c, c); } rt.scissor.copy(rt.viewport); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam); }
      scene.remove(mesh); });
    rt.viewport.set(0, 0, S, S); rt.scissorTest = false; renderer.setRenderTarget(was); renderer.setClearColor(col, al); renderer.autoClear = auto; renderer.shadowMap.autoUpdate = sm; mat.dispose(); this.pic.value = rt.texture; this.painted = true; this.group.visible = true;
  }
  /** something changed about tree i: it fell, or lost leaves */
  touch(t: Tree) { this.dirty = true; if (t.down > 0) { const i = this.trees.indexOf(t); if (!this.lost.has(i)) { this.lost.add(i); this.farP.setW(i, 0); this.farP.needsUpdate = true; } } }
  update(renderer: THREE.WebGLRenderer, cam: THREE.Camera) {
    if (!this.painted) { if (!ready) return; this.paint(renderer); }
    const zoom = 1 / Math.max(0.05, Math.tan(((cam as THREE.PerspectiveCamera).fov ?? 60) * Math.PI / 360)) * 0.6, R = near.value = this.base * this.ease * Math.min(3, Math.max(1, zoom)), p = cam.position, d = cam.getWorldDirection(new THREE.Vector3());
    if (!this.dirty && Math.hypot(p.x - this.last.x, p.y - this.last.y, p.z - this.last.z) < 5 && R === this.last.w && d.dot(this.lastDir) > 0.997) return;
    this.dirty = false; this.last.set(p.x, p.y, p.z, R); this.lastDir.copy(d); const n = this.ims.map(() => 0), asp = (cam as THREE.PerspectiveCamera).aspect ?? 1.8, half = Math.atan(Math.hypot(1, asp) * 0.6 / zoom) + 0.14, cos = Math.cos(half), all = Math.min(R, this.quality === 'low' ? 45 : 85), col = new THREE.Color(); let total = 0;
    const put = (i: number) => { const t = this.trees[i], dx = t.x - p.x, dy = t.y + t.s * 0.5 - p.y, dz = t.z - p.z, r = Math.hypot(dx, dy, dz), out = t.down > 0; if (r > (out ? 900 : R + 8)) return; if (r > all + t.s && (dx * d.x + dy * d.y + dz * d.z) / r < cos) return; // behind you and too far to throw a shadow into view
      const im = this.ims[t.type], k = n[t.type]; if (k >= this.cap) return; im.instanceMatrix.array.set(t.m, k * 16); im.setColorAt(k, col.setRGB(t.k * (0.9 + t.h * 0.2), t.k, t.k * (0.86 + t.h * 0.12))); (im.geometry.getAttribute('state') as THREE.InstancedBufferAttribute).setXY(k, t.bare, out ? 1 : 0); n[t.type]++; total++; };
    const c = Math.ceil(R / 40); for (let ring = 0; ring <= c; ring++) for (let a = -ring; a <= ring; a++) for (let b = -ring; b <= ring; b++) if (Math.max(Math.abs(a), Math.abs(b)) === ring) for (const i of this.grid.get(this.cell(p.x + a * 40, p.z + b * 40)) ?? []) if (!this.lost.has(i)) put(i);
    for (const i of this.lost) put(i);
    this.ims.forEach((im, k) => { im.count = n[k]; im.visible = n[k] > 0; im.instanceMatrix.needsUpdate = im.instanceColor!.needsUpdate = im.geometry.getAttribute('state').needsUpdate = true; }); this.count.near = total; this.count.far = this.trees.length;
  }
  dispose() { this.ims.forEach((im) => { im.geometry.dispose(); im.dispose(); }); (this.ims[0].material as THREE.Material).dispose(); this.far.geometry.dispose(); (this.far.material as THREE.Material).dispose(); this.rt?.dispose(); }
}
