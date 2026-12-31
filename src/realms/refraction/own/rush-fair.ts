// The fairground after dark: what's round every game in the Rush. A square on the roofs of the city, a wheel turning,
// strings of lamps, a crowd that jumps, the sea fog underneath and the Lighthouse behind it all.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { drawHalfShade, getGL, showGL, sizeGL } from '../../../engine/gl';
import { mulberry32 } from '../../../engine/rng';
import { stoneMat, texBox } from '../../../engine/kit';
import { Sky, Sea } from '../../nexus/sky';
import { lighthouse } from '../../nexus/kit3d';

export const BUNT = ['#c8584a', '#e8b04a', '#5a9a8a', '#5a7ab8', '#b87aa8'];
export const mat = (c: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.8, ...o });
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); return o; };
export const lathe = (p: [number, number][], m: THREE.Material, seg = 32) => mesh(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), seg), m);
/** give a geometry one colour, so many can be one mesh */
export function dye(g: THREE.BufferGeometry, c: THREE.ColorRepresentation, m?: THREE.Matrix4) { const q = g.index ? g.toNonIndexed() : g.clone(); if (m) q.applyMatrix4(m); for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k); const n = q.getAttribute('position').count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); q.setAttribute('color', new THREE.BufferAttribute(a, 3)); return q; }
export const M4 = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
export const fuse = (gs: THREE.BufferGeometry[], o: THREE.MeshStandardMaterialParameters = {}) => { const m = mesh(mergeGeometries(gs, false)!, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, ...o })); return m; };

/** a picture made here: a sign, a cloth, a poster */
export function paint(w: number, h: number, f: (g: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
/** letters the way a fairground paints them: fat, with a shadow and a light edge */
export function fairLetters(g: CanvasRenderingContext2D, s: string, x: number, y: number, px: number, col = '#ffe9b8', shadow = '#5a1c1c', maxW = 9999) {
  g.textAlign = 'center'; g.textBaseline = 'middle'; let q = px; do { g.font = `800 ${q}px "Fraunces", Georgia, serif`; q -= 2; } while (g.measureText(s).width > maxW && q > 8); g.lineJoin = 'round';
  g.fillStyle = shadow; for (let i = 1; i <= Math.ceil(px * 0.09); i++) g.fillText(s, x + i, y + i); g.lineWidth = px * 0.07; g.strokeStyle = '#2a1018'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y);
}
export function signBoard(w: number, h: number, title: string, sub: string, bg: string, col = '#ffe9b8') {
  const W = 768, H = Math.round((W * h) / w), t = paint(W, H, (g) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, bg); q.addColorStop(1, '#' + new THREE.Color(bg).multiplyScalar(0.55).getHexString()); g.fillStyle = q; g.fillRect(0, 0, W, H); g.strokeStyle = '#e8c878'; g.lineWidth = 10; g.strokeRect(14, 14, W - 28, H - 28); g.lineWidth = 2; g.strokeRect(28, 28, W - 56, H - 56); fairLetters(g, title, W / 2, sub ? H * 0.42 : H * 0.52, H * (sub ? 0.42 : 0.52), col, '#2a0c14', W * 0.86); if (sub) { g.font = `600 ${H * 0.15}px "Fraunces", Georgia, serif`; g.fillStyle = 'rgba(255,240,210,0.85)'; g.fillText(sub, W / 2, H * 0.77); } });
  const o = mesh(new THREE.BoxGeometry(w, h, 0.08), mat(0x3a2420)); o.material = [0, 1, 2, 3].map(() => mat(0x4a2c20)).concat([new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 }), mat(0x3a2420)]) as unknown as THREE.Material; return o;
}

/** every lit bulb in the place, in one draw: a hot dot and a soft halo, which can chase or twinkle */
export class Bulbs {
  readonly points: THREE.Points; private m: THREE.ShaderMaterial;
  constructor(at: { p: THREE.Vector3; c?: THREE.ColorRepresentation; s?: number; ph?: number }[]) {
    const g = new THREE.BufferGeometry(), P: number[] = [], C: number[] = [], S: number[] = [], k = new THREE.Color(); for (const b of at) { P.push(b.p.x, b.p.y, b.p.z); k.set(b.c ?? 0xffb860); C.push(k.r, k.g, k.b); S.push(b.s ?? 1, b.ph ?? -1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 2));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uH: { value: 900 } }, vertexColors: true,
      vertexShader: 'attribute vec2 aS; varying vec3 vC; varying float vB; uniform float uT; uniform float uH; void main() { vC = color; vB = aS.y < 0.0 ? 1.0 : 0.45 + 0.55 * step(0.5, fract(aS.y - uT * 0.8)); vec4 q = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = clamp(aS.x * uH * 0.62 / -q.z, 3.0, 190.0); }',
      fragmentShader: 'varying vec3 vC; varying float vB; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; if (r > 1.0) discard; float core = smoothstep(0.2, 0.1, r), halo = pow(1.0 - r, 2.6); gl_FragColor = vec4((vC * halo * 0.62 + mix(vC, vec3(1.0), 0.65) * core * 1.5) * vB, 1.0);\n#include <colorspace_fragment>\n}' });
    this.points = new THREE.Points(g, this.m); this.points.frustumCulled = false; this.points.renderOrder = 6;
  }
  update(t: number, h: number) { this.m.uniforms.uT.value = t; this.m.uniforms.uH.value = h; }
}
export type BulbAt = { p: THREE.Vector3; c?: THREE.ColorRepresentation; s?: number; ph?: number };
/** a sagging line between two points */
export const sag = (a: THREE.Vector3, b: THREE.Vector3, d: number, n: number) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, p = a.clone().lerp(b, u); p.y -= d * 4 * u * (1 - u); return p; });
/** bunting along lines: little flags of faded cotton that shiver in the wind (one draw) */
export function bunting(lines: THREE.Vector3[][], size = 0.34, uT: { value: number } = { value: 0 }) {
  const P: number[] = [], C: number[] = [], W: number[] = [], k = new THREE.Color(); let n = 0;
  for (const L of lines) for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], u = b.clone().sub(a), len = u.length(), c = Math.max(1, Math.round(len / (size * 1.25))); for (let j = 0; j < c; j++) { const p = a.clone().lerp(b, (j + 0.12) / c), q = a.clone().lerp(b, (j + 0.88) / c), m = p.clone().lerp(q, 0.5); m.y -= size * 1.15; P.push(p.x, p.y, p.z, m.x, m.y, m.z, q.x, q.y, q.z); k.set(BUNT[n++ % 5]); for (let z = 0; z < 3; z++) C.push(k.r, k.g, k.b); W.push(0, n, 1, n, 0, n); }
    P.push(a.x, a.y + 0.012, a.z, a.x, a.y - 0.012, a.z, b.x, b.y, b.z); for (let z = 0; z < 3; z++) { C.push(0.03, 0.025, 0.03); W.push(0, 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(W, 2)); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9 }); m.onBeforeCompile = (s) => { s.uniforms.uT = uT; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aW; uniform float uT;').replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed.z += aW.x * ${(size * 0.45).toFixed(3)} * sin(uT * 3.1 + aW.y * 1.7) + aW.x * 0.05; transformed.x += aW.x * ${(size * 0.18).toFixed(3)} * sin(uT * 2.3 + aW.y * 0.9);`); };
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; return o;
}

/** people on the roofs and behind the ropes: round shoulders and hats, warm on the side the lamps are. They jump */
export class Crowd {
  readonly mesh: THREE.InstancedMesh; private base: { p: THREE.Vector3; s: number; ry: number; ph: number }[]; private hop = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private v = new THREE.Vector3();
  constructor(at: THREE.Vector3[], look: THREE.Vector3, seed = 5) {
    const R = mulberry32(seed), body = new THREE.LatheGeometry([[0, 0], [0.24, 0], [0.27, 0.3], [0.31, 0.72], [0.25, 0.98], [0.1, 1.08], [0, 1.1]].map(([r, y]) => new THREE.Vector2(r, y)), 10), head = new THREE.SphereGeometry(0.17, 12, 9);
    const g = mergeGeometries([dye(body, '#ffffff'), dye(head, '#e8c8a8', M4(0, 1.23, 0.01)), dye(new THREE.CylinderGeometry(0.14, 0.17, 0.16, 10), '#8a8078', M4(0, 1.4, -0.01)), dye(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 12), '#8a8078', M4(0, 1.33, 0)), dye(new THREE.SphereGeometry(0.025, 6, 5), '#181018', M4(0.07, 1.25, 0.155)), dye(new THREE.SphereGeometry(0.025, 6, 5), '#181018', M4(-0.07, 1.25, 0.155)), dye(new THREE.CapsuleGeometry(0.065, 0.42, 3, 7), '#dddddd', M4(0.31, 0.66, 0.06, -0.25, 0, 0.12)), dye(new THREE.CapsuleGeometry(0.065, 0.42, 3, 7), '#dddddd', M4(-0.31, 0.66, 0.06, -0.25, 0, -0.12))], false)!;
    this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), at.length); this.mesh.frustumCulled = false; const cols = ['#4a5a78', '#7a4a4a', '#4a6a5e', '#8a6a44', '#5a4a70', '#36405a', '#94785a', '#6a3a50'];
    this.base = at.map((p, i) => { this.mesh.setColorAt(i, new THREE.Color(cols[Math.floor(R() * cols.length)])); return { p, s: 0.86 + R() * 0.3, ry: Math.atan2(look.x - p.x, look.z - p.z) + (R() - 0.5) * 0.5, ph: R() * 6.28 }; }); this.update(0, 0);
  }
  cheer(k = 1) { this.hop = Math.max(this.hop, k); }
  update(t: number, dt: number) { this.hop = Math.max(0, this.hop - dt * 0.55); this.base.forEach((b, i) => { const j = Math.max(0, this.hop - (i % 7) * 0.04), y = j > 0 ? Math.abs(Math.sin(t * 8.4 + b.ph)) * 0.42 * Math.min(1, j * 2.4) : 0, w = Math.sin(t * 1.4 + b.ph) * 0.05; this.v.setScalar(b.s); this.q.setFromEuler(new THREE.Euler(0, b.ry + w * 2, w)); this.m.compose(new THREE.Vector3(b.p.x, b.p.y + y, b.p.z), this.q, this.v); this.mesh.setMatrixAt(i, this.m); }); this.mesh.instanceMatrix.needsUpdate = true; }
}

/** paper, thrown: also splashes, dust and pie filling. One draw for the lot */
export class Bits {
  readonly mesh: THREE.InstancedMesh; private a: { p: THREE.Vector3; v: THREE.Vector3; r: THREE.Vector3; w: THREE.Vector3; life: number; max: number; s: number; g: number; drag: number; flat: boolean }[] = []; private k = 0; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler();
  constructor(private n = 260) { const g = new THREE.IcosahedronGeometry(0.5, 1); this.mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.6 }), n); this.mesh.frustumCulled = false; this.mesh.castShadow = false; for (let i = 0; i < n; i++) { this.mesh.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); this.mesh.setColorAt(i, new THREE.Color(1, 1, 1)); this.a.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Vector3(), w: new THREE.Vector3(), life: 0, max: 1, s: 0, g: 9, drag: 0, flat: false }); } }
  add(x: number, y: number, z: number, vx: number, vy: number, vz: number, col: THREE.ColorRepresentation, o: { s?: number; life?: number; g?: number; drag?: number; flat?: boolean } = {}) { const i = this.k++ % this.n, b = this.a[i], R = Math.random; b.p.set(x, y, z); b.v.set(vx, vy, vz); b.r.set(R() * 6, R() * 6, R() * 6); b.w.set(R() * 10 - 5, R() * 10 - 5, R() * 10 - 5); b.life = b.max = o.life ?? 1; b.s = o.s ?? 0.1; b.g = o.g ?? 9; b.drag = o.drag ?? 0.4; b.flat = !!o.flat; this.mesh.setColorAt(i, new THREE.Color(col)); if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; }
  clear() { const z = new THREE.Matrix4().makeScale(0, 0, 0); this.a.forEach((b, i) => { b.life = 0; this.mesh.setMatrixAt(i, z); }); this.mesh.instanceMatrix.needsUpdate = true; }
  confetti(c: THREE.Vector3, w = 5, n = 120) { for (let i = 0; i < n; i++) { const R = Math.random; this.add(c.x + (R() - 0.5) * w, c.y + R() * 1.4, c.z + (R() - 0.5) * w * 0.5, (R() - 0.5) * 5, 3 + R() * 5, (R() - 0.5) * 4, BUNT[i % 5], { s: 0.13, life: 2.6 + R(), g: 5, drag: 2.2, flat: true }); } }
  puff(x: number, y: number, z: number, n: number, col: THREE.ColorRepresentation, sp = 3, up = 2.4, s = 0.16, life = 0.6) { for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + Math.random(), k = 0.4 + Math.random() * 0.8; this.add(x, y, z, Math.cos(a) * sp * k, up * (0.4 + Math.random()), Math.sin(a) * sp * k, col, { s: s * (0.6 + Math.random() * 0.8), life: life * (0.7 + Math.random() * 0.6), g: 10, drag: 1.2 }); } }
  update(dt: number) { let any = false; this.a.forEach((b, i) => { if (b.life <= 0) return; any = true; b.life -= dt; b.v.y -= b.g * dt; const d = Math.exp(-b.drag * dt); b.v.multiplyScalar(d); b.p.addScaledVector(b.v, dt); b.r.addScaledVector(b.w, dt); const s = b.life <= 0 ? 0 : b.s * Math.min(1, (b.life / b.max) * 2.4); this.e.set(b.r.x, b.r.y, b.r.z); this.q.setFromEuler(this.e); this.m.compose(b.p, this.q, new THREE.Vector3(s, b.flat ? s * 0.12 : s, b.flat ? s * 0.7 : s)); this.mesh.setMatrixAt(i, this.m); }); if (any) this.mesh.instanceMatrix.needsUpdate = true; }
}

/** a striped canvas roof, scalloped at the edge: square plan, w wide and d deep */
export function awning(w: number, d: number, h: number, c1: string, c2 = '#f4e6c8', n = 10) {
  const gs: THREE.BufferGeometry[] = []; const quad = (a: number[], b: number[], c: number[], e: number[], col: string) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...e], 3)); g.computeVertexNormals(); gs.push(dye(g, col)); };
  const sides: [number, number, number, number, number][] = [[-w / 2, d / 2, w / 2, d / 2, n], [w / 2, d / 2, w / 2, -d / 2, Math.max(4, Math.round((n * d) / w))], [w / 2, -d / 2, -w / 2, -d / 2, n], [-w / 2, -d / 2, -w / 2, d / 2, Math.max(4, Math.round((n * d) / w))]];
  for (const [x0, z0, x1, z1, k] of sides) for (let i = 0; i < k; i++) {
    const u0 = i / k, u1 = (i + 1) / k, col = i % 2 ? c2 : c1, T = 0.12, P = (u: number, q: number): number[] => { const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * u, s = T + (1 - T) * q, y = h * Math.pow(1 - q, 1.45); return [x * s, y, z * s]; };
    for (let j = 0; j < 4; j++) quad(P(u0, j / 4), P(u0, (j + 1) / 4), P(u1, (j + 1) / 4), P(u1, j / 4), col);
    for (let j = 0; j < 4; j++) { const a = u0 + ((u1 - u0) * j) / 4, b = u0 + ((u1 - u0) * (j + 1)) / 4, dy = (v: number) => -0.16 - 0.16 * Math.sin(((v - u0) / (u1 - u0)) * Math.PI), A = P(a, 1), B = P(b, 1); quad(A, [A[0], dy(a), A[2]], [B[0], dy(b), B[2]], B, col); }
  }
  const m = fuse(gs, { side: THREE.DoubleSide, roughness: 0.85 }); m.name = 'awning'; return m;
}

/** the arch you come in under, here and on the Market's quay: two barber-pole pillars and a double hoop of bulbs */
export function fairArch(B: BulbAt[], x0: number, z: number) {
  const gs: THREE.BufferGeometry[] = []; for (const s of [-1, 1]) { gs.push(dye(new THREE.CylinderGeometry(0.26, 0.32, 3.6, 14), '#e8d8b0', M4(x0 + s * 2.1, 1.8, z)), dye(new THREE.CylinderGeometry(0.42, 0.5, 0.35, 14), '#6a4a48', M4(x0 + s * 2.1, 0.17, z)), dye(new THREE.SphereGeometry(0.34, 16, 12), '#c89a48', M4(x0 + s * 2.1, 3.85, z))); for (let i = 0; i < 6; i++) gs.push(dye(new THREE.TorusGeometry(0.28, 0.06, 6, 18), '#b8483c', M4(x0 + s * 2.1, 0.7 + i * 0.52, z, Math.PI / 2 + 0.4))); }
  gs.push(dye(new THREE.TorusGeometry(2.1, 0.16, 8, 36, Math.PI), '#b8483c', M4(x0, 3.55, z)), dye(new THREE.TorusGeometry(2.42, 0.08, 8, 36, Math.PI), '#e8b04a', M4(x0, 3.55, z))); for (let i = 0; i <= 18; i++) { const a = (i / 18) * Math.PI; B.push({ p: new THREE.Vector3(x0 + Math.cos(a) * 2.27, 3.55 + Math.sin(a) * 2.27, z + 0.2), s: 0.5, ph: (i % 5) / 5 }); }
  return fuse(gs);
}

/** the big wheel: twelve tubs, all lit, going round whether or not there's anybody in it */
export class Wheel {
  readonly group = new THREE.Group(); private rim = new THREE.Group(); private tubs: THREE.Object3D[] = []; readonly bulbs: Bulbs;
  constructor(r = 9) {
    const iron = '#6a5a62', gs: THREE.BufferGeometry[] = [], B: BulbAt[] = [];
    for (const z of [-0.6, 0.6]) { gs.push(dye(new THREE.TorusGeometry(r, 0.11, 6, 72), '#a04038', M4(0, 0, z)), dye(new THREE.TorusGeometry(r * 0.62, 0.07, 6, 60), '#c89a48', M4(0, 0, z))); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; gs.push(dye(new THREE.CylinderGeometry(0.045, 0.045, r, 5), iron, M4(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, z, 0, 0, a - Math.PI / 2))); for (let j = 1; j < 7; j++) B.push({ p: new THREE.Vector3(Math.cos(a) * r * (j / 7), Math.sin(a) * r * (j / 7), z * 1.1), c: i % 2 ? '#ffb860' : '#ff8a5a', s: 0.42, ph: j / 7 }); } for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.2832; B.push({ p: new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z * 1.15), c: '#ffd890', s: 0.5 }); } }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832; gs.push(dye(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 5), iron, M4(Math.cos(a) * r, Math.sin(a) * r, 0, Math.PI / 2))); }
    gs.push(dye(new THREE.CylinderGeometry(0.55, 0.55, 1.7, 18), '#c89a48', M4(0, 0, 0, Math.PI / 2))); this.rim.add(fuse(gs, { metalness: 0.3, roughness: 0.55 })); this.bulbs = new Bulbs(B); this.rim.add(this.bulbs.points);
    for (let i = 0; i < 12; i++) { const c = BUNT[i % 5], g = fuse([dye(new THREE.LatheGeometry([[0, -1.25], [0.55, -1.2], [0.72, -0.75], [0.74, -0.6], [0.66, -0.6], [0.6, -1.05], [0, -1.05]].map(([x, y]) => new THREE.Vector2(x, y)), 14), c), dye(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 5), iron, M4(0.6, -0.28, 0)), dye(new THREE.CylinderGeometry(0.03, 0.03, 0.7, 5), iron, M4(-0.6, -0.28, 0)), dye(new THREE.ConeGeometry(0.85, 0.42, 14), '#f4e6c8', M4(0, 0.24, 0)), dye(new THREE.TorusGeometry(0.8, 0.05, 5, 18), c, M4(0, 0.05, 0, Math.PI / 2))]); this.tubs.push(g); this.group.add(g); }
    const legs: THREE.BufferGeometry[] = []; for (const z of [-1.1, 1.1]) for (const s of [-1, 1]) { const L = Math.hypot(r * 0.62, r + 1.6); legs.push(dye(new THREE.CylinderGeometry(0.16, 0.24, L, 8), '#5a4a58', M4((s * r * 0.62) / 2, -(r + 1.6) / 2, z, 0, 0, s * Math.atan2(r * 0.62, r + 1.6)))); } this.group.add(fuse(legs), this.rim); this.r = r;
  }
  private r: number;
  update(t: number, h: number) { const a = t * 0.11; this.rim.rotation.z = a; this.tubs.forEach((o, i) => { const q = a + (i / 12) * 6.2832; o.position.set(Math.cos(q) * this.r, Math.sin(q) * this.r, 0); o.rotation.z = Math.sin(t * 1.3 + i) * 0.07; }); this.bulbs.update(t, h); }
}

export interface Shot { pos: THREE.Vector3; look: THREE.Vector3; fov: number }
export interface FrameOpt { t: number; dt: number; quality: 'low' | 'medium' | 'high'; still: boolean }

/** the scene everything stands in: sky, sea, far roofs, lamps; the street or one game's arena is put on top */
export class Fair {
  readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(42, 1.6, 0.1, 2000); readonly bits = new Bits(); readonly uT = { value: 0 };
  readonly key: THREE.SpotLight; /** the square and its roofs: put away when a game is indoors */ readonly out = new THREE.Group(); private sky = new Sky(); private sea = new Sea(4); private wheel = new Wheel(); private lh: THREE.Group; private beam: THREE.Mesh; private env: THREE.Texture; private roofs = new THREE.Group();
  private pos = new THREE.Vector3(0, 6, 16); private look = new THREE.Vector3(); private cut = true; private shake = 0; private fov = 42; /** pixels high, for the bulbs */ h = 900;
  readonly moon: THREE.DirectionalLight; readonly fill: THREE.HemisphereLight; readonly warm: THREE.PointLight;
  constructor() {
    const S = this.scene; S.background = new THREE.Color(0x0a0814); S.fog = new THREE.FogExp2(0x2a2240, 0.0065); S.add(this.out); this.out.add(this.sky.group); this.sea.mesh.position.y = -13; this.out.add(this.sea.mesh);
    this.env = nightEnv(); S.environment = this.env; S.environmentIntensity = 0.75;
    this.fill = new THREE.HemisphereLight(0x9aa4e0, 0x6a4636, 1.15); this.moon = new THREE.DirectionalLight(0xa8b4ff, 0.9); this.moon.position.set(-9, 12, -10); S.add(this.fill, this.moon);
    this.key = new THREE.SpotLight(0xffd9a0, 420, 60, 0.62, 0.55, 1.6); this.key.castShadow = true; this.key.shadow.mapSize.set(2048, 2048); this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.03; this.key.shadow.radius = 3.5; S.add(this.key, this.key.target);
    this.warm = new THREE.PointLight(0xff9a5a, 40, 26, 1.7); S.add(this.warm);
    const L = lighthouse(); this.lh = L.group; L.beam.visible = false; L.light.removeFromParent(); L.lampMat.forEach((m, i) => { m.emissiveIntensity = i < 5 ? 2.4 : 0; }); this.lh.position.set(17, -14, -62); this.lh.scale.setScalar(1.0); this.out.add(this.lh); this.wheel.group.position.set(-17, 5.5, -27); this.out.add(this.wheel.group);
    { const g = new THREE.ConeGeometry(5, 90, 20, 1, true); g.rotateZ(Math.PI / 2); g.translate(-45, 0, 0); this.beam = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float vX; varying vec3 vN; varying vec3 vV; void main() { vX = -position.x / 90.0; vec4 q = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -q.xyz; gl_Position = projectionMatrix * q; }', fragmentShader: 'varying float vX; varying vec3 vN; varying vec3 vV; void main() { float e = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); gl_FragColor = vec4(vec3(1.0, 0.82, 0.5) * e * 0.085 * (1.0 - vX) * (1.0 - vX), 1.0); }' })); this.beam.position.set(17, 22, -62); this.out.add(this.beam); }
    this.build(); this.out.add(this.roofs); S.add(this.bits.mesh);
  }
  /** the roofs round about: slates, chimneys and lit attics, all one mesh, standing in the fog */
  private build() {
    const R = mulberry32(31), gs: THREE.BufferGeometry[] = [], B: BulbAt[] = [], box = (w: number, h: number, d: number, c: string, x: number, y: number, z: number, ry = 0) => gs.push(dye(new THREE.BoxGeometry(w, h, d), c, M4(x, y, z, 0, ry)));
    const wall = ['#7a5a62', '#665670', '#8a6a68', '#6a5c80'], slate = ['#4e4c74', '#5c5480', '#4a4268'];
    for (let i = 0; i < 46; i++) { const a = -2.75 + (i / 45) * 5.5, ring = i % 3, r = 25 + ring * 9 + R() * 4, x = Math.sin(a) * r, z = -Math.cos(a) * r - 2; if (Math.abs(x - 17) < 5 && z < -38) continue; const w = 5 + R() * 4, d = 5 + R() * 3, top = -3.4 + ring * 1.9 + R() * 2.4, h = 14, ry = Math.atan2(-x, -z), c = wall[i % 4];
      box(w, h, d, c, x, top - h / 2, z, ry); const rh = w * (0.45 + R() * 0.35), roof = new THREE.CylinderGeometry(0.01, w * 0.74, rh, 4, 1); roof.rotateY(Math.PI / 4); gs.push(dye(roof, slate[i % 3], M4(x, top + rh / 2, z, 0, ry, 0, [1, 1, d / w]))); const cx = x + Math.cos(ry) * w * 0.27, cz = z - Math.sin(ry) * w * 0.27; box(0.6, 1.9, 0.6, '#5a4048', cx, top + rh * 0.55, cz, ry); gs.push(dye(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 7), '#8a5a44', M4(cx, top + rh * 0.55 + 1.15, cz)));
      const f = new THREE.Vector3(Math.sin(ry), 0, Math.cos(ry)), s = new THREE.Vector3(Math.cos(ry), 0, -Math.sin(ry)); for (let k = -1; k <= 1; k++) if (R() < 0.62) { const p = new THREE.Vector3(x, top - 1.5, z).addScaledVector(f, d / 2 + 0.03).addScaledVector(s, k * w * 0.29); gs.push(dye(new THREE.PlaneGeometry(0.62, 1.05), '#ffa850', M4(p.x, p.y, p.z, 0, ry))); if (R() < 0.5) B.push({ p: p.addScaledVector(f, 0.1), c: '#ff9a48', s: 1.5 }); } }
    const m = fuse(gs, { roughness: 0.9 }); m.castShadow = false; (m.material as THREE.MeshStandardMaterial).onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (vColor.r > 0.9) totalEmissiveRadiance += vColor * 0.9;'); }; this.roofs.add(m); this.glow = new Bulbs(B); this.roofs.add(this.glow.points);
  }
  private glow!: Bulbs;
  /** go straight there (no slide) next frame */ jump() { this.cut = true; this.bits.clear(); }
  jolt(k: number) { this.shake = Math.max(this.shake, k); }
  aim(s: Shot, o: FrameOpt) { const k = this.cut || o.still ? 1 : 1 - Math.exp(-o.dt * 4.2); this.cut = false; this.pos.lerp(s.pos, k); this.look.lerp(s.look, k); this.fov += (s.fov - this.fov) * k; }
  render(o: FrameOpt) {
    const { renderer } = getGL(); showGL(true); const asp = sizeGL(o.quality); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; this.key.castShadow = o.quality !== 'low'; this.h = renderer.domElement.height; this.uT.value = o.t;
    this.shake = Math.max(0, this.shake - o.dt * 6); const j = o.still ? 0 : this.shake; this.cam.position.copy(this.pos); if (j > 0) this.cam.position.add(new THREE.Vector3(Math.sin(o.t * 91), Math.sin(o.t * 73), 0).multiplyScalar(j * 0.12)); this.cam.lookAt(this.look); this.cam.fov = asp < 1.5 ? 2 * Math.atan((Math.tan((this.fov * Math.PI) / 360) * 1.5) / asp) * (180 / Math.PI) : this.fov; this.cam.aspect = asp; this.cam.updateProjectionMatrix();
    this.sky.update(o.t, 0, this.cam.position); this.sea.update(o.t, 0); this.wheel.update(o.t, this.h); this.glow.update(o.t, this.h); this.beam.rotation.y = o.t * 0.3; this.bits.update(o.dt); drawHalfShade(this.scene, this.cam, this.key);
  }
  /** where something in the scene is on the 2D layer (Vw × Vh), or null when it's behind you */
  project(p: THREE.Vector3, Vw: number, Vh: number): { x: number; y: number } | null { const q = p.clone().project(this.cam); return q.z > 1 ? null : { x: (q.x * 0.5 + 0.5) * Vw, y: (0.5 - q.y * 0.5) * Vh }; }
}
/** what shiny things see: a dark blue night with warm lamps in a ring */
function nightEnv() {
  const s = new THREE.Scene(), gen = new THREE.PMREMGenerator(getGL().renderer), g = new THREE.SphereGeometry(30, 24, 16), n = g.getAttribute('position').count, c = new Float32Array(n * 3), a = new THREE.Color('#4a3a34'), b = new THREE.Color('#3a4270'); for (let i = 0; i < n; i++) { const k = new THREE.Color().lerpColors(a, b, THREE.MathUtils.smoothstep(g.getAttribute('position').getY(i), -12, 14)); c.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (let i = 0; i < 9; i++) { const q = (i / 9) * 6.28, m = new THREE.Mesh(new THREE.SphereGeometry(1.7, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 5.6, 2.6) })); m.position.set(Math.cos(q) * 18, 9 + (i % 3) * 3, Math.sin(q) * 18); s.add(m); }
  const t = gen.fromScene(s, 0.03).texture; gen.dispose(); return t;
}
/** free everything a stage made (shared models and materials stay) */
export function drop(o: THREE.Object3D, keep: Set<THREE.Material> = new Set()) { o.traverse((q) => { const m = q as THREE.Mesh; if (!m.isMesh && !(q as THREE.Points).isPoints) return; if (!m.geometry.userData.shared) m.geometry.dispose(); for (const x of Array.isArray(m.material) ? m.material : [m.material]) if (!keep.has(x)) { const p = x as THREE.MeshStandardMaterial; if (p.map instanceof THREE.CanvasTexture) p.map.dispose(); x.dispose(); } }); o.removeFromParent(); }
export { stoneMat, texBox };
