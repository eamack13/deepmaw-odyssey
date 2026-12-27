// Skyward's moving bits: one pool of particles (one draw call), wingtip ribbons, foam laid on the water, and terns.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** cells of the little particle sheet, drawn once in code: soft dot, droplet, star, puff, ring, scrap of paper */
export const SP = { dot: 0, drop: 1, star: 2, puff: 3, ring: 4, paper: 5 } as const;
let sheet: THREE.CanvasTexture | null = null;
function particleSheet() {
  if (sheet) return sheet; const S = 128, cv = document.createElement('canvas'); cv.width = S * 6; cv.height = S; const g = cv.getContext('2d')!, rad = (i: number, x: number, y: number, r: number, st: [number, number][]) => { const q = g.createRadialGradient(i * S + x, y, 0, i * S + x, y, r); for (const [k, a] of st) q.addColorStop(k, `rgba(255,255,255,${a})`); g.fillStyle = q; g.fillRect(i * S, 0, S, S); };
  rad(0, 64, 64, 60, [[0, 1], [0.25, 0.62], [0.6, 0.16], [1, 0]]); rad(1, 64, 64, 46, [[0, 1], [0.62, 0.95], [0.82, 0.45], [1, 0]]);
  g.fillStyle = '#fff'; g.save(); g.translate(2.5 * S, S / 2); for (let k = 0; k < 2; k++) { g.rotate((k * Math.PI) / 4); const R = k ? 26 : 58, w = k ? 5 : 8; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? w : R; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); } g.restore();
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 6 + (i % 5) * 6.5; const q = g.createRadialGradient(3.5 * S + Math.cos(a) * r, 64 + Math.sin(a) * r, 0, 3.5 * S + Math.cos(a) * r, 64 + Math.sin(a) * r, 26); q.addColorStop(0, 'rgba(255,255,255,0.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(3 * S, 0, S, S); }
  g.lineWidth = 7; for (const [r, a] of [[50, 0.9], [44, 0.35], [38, 0.14]]) { g.strokeStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(4.5 * S, 64, r, 0, 7); g.stroke(); }
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(5 * S + 22, 38); g.lineTo(5 * S + 104, 30); g.lineTo(5 * S + 98, 92); g.lineTo(5 * S + 30, 98); g.fill();
  sheet = new THREE.CanvasTexture(cv); sheet.colorSpace = THREE.NoColorSpace; sheet.premultiplyAlpha = false; return sheet;
}
export interface Spark { x: number; y: number; z?: number; vx?: number; vy?: number; vz?: number; life: number; size: number; grow?: number; col: number; a?: number; kind?: number; g?: number; drag?: number; spin?: number; add?: number; stretch?: number }
interface Live extends Required<Omit<Spark, 'col'>> { t: number; r: number; gC: number; b: number; rot: number }

/** Billboards with one material: `add` 0 is paint, 1 is light. Oldest are dropped when the pool is full. */
export class Particles {
  readonly mesh: THREE.Mesh; private live: Live[] = []; private at: Float32Array; private col: Float32Array; private k: Float32Array; private geo = new THREE.InstancedBufferGeometry(); private c = new THREE.Color();
  constructor(readonly max = 420) {
    const q = new THREE.PlaneGeometry(1, 1), g = this.geo; g.index = q.index; g.setAttribute('position', q.getAttribute('position')); g.setAttribute('uv', q.getAttribute('uv'));
    this.at = new Float32Array(max * 4); this.col = new Float32Array(max * 4); this.k = new Float32Array(max * 4); g.setAttribute('aAt', new THREE.InstancedBufferAttribute(this.at, 4)); g.setAttribute('aCol', new THREE.InstancedBufferAttribute(this.col, 4)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(this.k, 4));
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uS: { value: particleSheet() } },
      vertexShader: 'attribute vec4 aAt, aCol, aK; varying vec2 vU; varying vec4 vC; varying float vA; void main(){ vec4 p = viewMatrix * vec4(aAt.xyz, 1.0); float c = cos(aK.y), s = sin(aK.y); vec2 q = position.xy * vec2(aK.w, 1.0); p.xy += mat2(c, s, -s, c) * q * aAt.w; vU = vec2((aK.x + clamp(uv.x, 0.02, 0.98)) / 6.0, uv.y); vC = aCol; vA = aK.z; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform sampler2D uS; varying vec2 vU; varying vec4 vC; varying float vA; void main(){ float a = texture2D(uS, vU).a * vC.a; if (a < 0.003) discard; gl_FragColor = vec4(vC.rgb, 1.0);\n#include <colorspace_fragment>\n gl_FragColor.rgb *= a; gl_FragColor.a = a * (1.0 - vA); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; g.instanceCount = 0;
  }
  add(s: Spark) { this.c.setHex(s.col); if (this.live.length >= this.max) this.live.shift(); this.live.push({ x: s.x, y: s.y, z: s.z ?? 0, vx: s.vx ?? 0, vy: s.vy ?? 0, vz: s.vz ?? 0, life: s.life, size: s.size, grow: s.grow ?? 0, a: s.a ?? 1, kind: s.kind ?? 0, g: s.g ?? 0, drag: s.drag ?? 0, spin: s.spin ?? 0, add: s.add ?? 0, stretch: s.stretch ?? 1, t: 0, r: this.c.r, gC: this.c.g, b: this.c.b, rot: s.stretch ? Math.atan2(s.vy ?? 0, s.vx ?? 0) : Math.random() * (s.spin ? 6.28 : 0) }); }
  get count() { return this.live.length; }
  update(dt: number) {
    let n = 0; for (const p of this.live) {
      p.t += dt; if (p.t >= p.life) continue; const d = Math.exp(-p.drag * dt); p.vx *= d; p.vy = p.vy * d - p.g * dt; p.vz *= d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot = p.stretch !== 1 ? Math.atan2(p.vy, p.vx) : p.rot + p.spin * dt; if (p.g && p.y < 0) continue;
      const u = p.t / p.life, i = n * 4; this.live[n++] = p; this.at[i] = p.x; this.at[i + 1] = p.y; this.at[i + 2] = p.z; this.at[i + 3] = p.size * (1 + p.grow * u); this.col[i] = p.r; this.col[i + 1] = p.gC; this.col[i + 2] = p.b; this.col[i + 3] = p.a * Math.min(1, u * 12) * Math.min(1, (1 - u) * 2.2); this.k[i] = p.kind; this.k[i + 1] = p.rot; this.k[i + 2] = p.add; this.k[i + 3] = p.stretch;
    }
    this.live.length = n; this.geo.instanceCount = n; for (const k of ['aAt', 'aCol', 'aK']) this.geo.getAttribute(k).needsUpdate = true; this.mesh.visible = n > 0;
  }
}

/** Two thin ribbons of air off the wingtips. */
export class Trails {
  readonly mesh: THREE.Mesh; private pts: { a: THREE.Vector3; b: THREE.Vector3; w: number }[] = []; private P: Float32Array; private A: Float32Array; private geo = new THREE.BufferGeometry(); readonly mat: THREE.ShaderMaterial;
  constructor(readonly n = 64, col = 0xffffff) {
    this.P = new Float32Array(n * 4 * 3); this.A = new Float32Array(n * 4); const I: number[] = []; for (let s = 0; s < 2; s++) for (let i = 1; i < n; i++) { const a = (s * n + i) * 2, b = a - 2; I.push(b, a, b + 1, b + 1, a, a + 1); }
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.P, 3)); this.geo.setAttribute('aA', new THREE.BufferAttribute(this.A, 1)); this.geo.setIndex(I);
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(col) } }, vertexShader: 'attribute float aA; varying float a; void main(){ a = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 c; varying float a; void main(){ gl_FragColor = vec4(c, a * 0.75);\n#include <colorspace_fragment>\n }' });
    this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  clear() { this.pts.length = 0; }
  /** `w`: how much air the wings are cutting now, 0..1; `s`: metres of ribbon width at full */
  push(a: THREE.Vector3, b: THREE.Vector3, w: number) { this.pts.unshift({ a: a.clone(), b: b.clone(), w }); if (this.pts.length > this.n) this.pts.pop(); }
  update(s: number) {
    const m = this.pts.length; for (let k = 0; k < 2; k++) for (let i = 0; i < this.n; i++) { const p = this.pts[Math.min(i, m - 1)], j = (k * this.n + i) * 2, u = i / this.n; if (!p) { this.A[j] = this.A[j + 1] = 0; continue; } const q = k ? p.b : p.a, h = s * (1 - u * 0.4) * 0.5; this.P.set([q.x, q.y + h, q.z, q.x, q.y - h, q.z], j * 3); this.A[j] = this.A[j + 1] = i < m ? p.w * (1 - u) * (1 - u) : 0; }
    this.geo.getAttribute('position').needsUpdate = true; this.geo.getAttribute('aA').needsUpdate = true;
  }
}

/** Foam laid flat on the water where something touched it: rings that widen, streaks that fade. */
export class Wakes {
  readonly mesh: THREE.InstancedMesh; private live: { x: number; z: number; t: number; life: number; r: number; grow: number; long: number; a: number }[] = []; private al: THREE.InstancedBufferAttribute; private M = new THREE.Matrix4();
  constructor(readonly max = 60, col = 0xffffff) {
    const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); this.al = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); g.setAttribute('aA', this.al);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { c: { value: new THREE.Color(col) } }, vertexShader: 'attribute vec2 aA; varying vec2 u, a; void main(){ u = uv * 2.0 - 1.0; a = aA; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform vec3 c; varying vec2 u, a; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); } void main(){ float r = length(u), k = a.y, edge = smoothstep(1.0, 0.86, r) * smoothstep(0.35 + 0.42 * k, 0.9, r), in_ = smoothstep(0.8, 0.0, r) * (1.0 - k) * (1.0 - k); float q = n(u * 5.0 + k * 3.0) * 0.6 + n(u * 13.0) * 0.4; float al = (edge * 0.9 + in_) * smoothstep(0.2 + k * 0.35, 0.62 + k * 0.2, q) * a.x; if (al < 0.01) discard; gl_FragColor = vec4(c, al);\n#include <colorspace_fragment>\n }' });
    this.mesh = new THREE.InstancedMesh(g, m, max); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.count = 0;
  }
  add(x: number, z: number, r: number, life = 1.6, grow = 2.4, long = 1, a = 1) { if (this.live.length >= this.max) this.live.shift(); this.live.push({ x, z, t: 0, life, r, grow, long, a }); }
  update(dt: number, height: (x: number, z: number) => number) { let n = 0; for (const w of this.live) { w.t += dt; if (w.t >= w.life) continue; const u = w.t / w.life, s = w.r * (1 + w.grow * Math.sqrt(u)); this.live[n] = w; this.M.makeScale(s * w.long, 1, s); this.M.setPosition(w.x, height(w.x, w.z) + 0.12, w.z); this.mesh.setMatrixAt(n, this.M); this.al.setXY(n, w.a * Math.min(1, u * 8) * (1 - u), u); n++; } this.live.length = n; this.mesh.count = n; this.mesh.visible = n > 0; this.mesh.instanceMatrix.needsUpdate = true; this.al.needsUpdate = true; }
}

// ---------------------------------------------------------------- terns
let ternGeo: THREE.BufferGeometry | null = null;
/** a tern about 1 unit long, nose along +x: white, black-capped, coral-billed, wings that bend, a forked tail */
function tern() {
  if (ternGeo) return ternGeo; const paint = (g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => number, flap = false) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute('uv'); q.computeVertexNormals(); const p = q.getAttribute('position'), c = new Float32Array(p.count * 3), w = new Float32Array(p.count), col = new THREE.Color(); for (let i = 0; i < p.count; i++) { col.setHex(f(p.getX(i), p.getY(i), p.getZ(i))); c.set([col.r, col.g, col.b], i * 3); w[i] = flap ? p.getZ(i) : 0; } q.setAttribute('color', new THREE.BufferAttribute(c, 3)); q.setAttribute('aWing', new THREE.BufferAttribute(w, 1)); return q; };
  const body = new THREE.SphereGeometry(1, 14, 10); body.scale(0.32, 0.085, 0.08); const head = new THREE.SphereGeometry(0.075, 12, 9); head.translate(0.32, 0.045, 0); const bill = new THREE.ConeGeometry(0.02, 0.15, 6); bill.rotateZ(-Math.PI / 2); bill.translate(0.46, 0.035, 0);
  const list = [paint(body, (x, y) => (y > 0.03 ? 0xcdd6e2 : 0xffffff)), paint(head, (_x, y) => (y > 0.055 ? 0x20242e : 0xffffff)), paint(bill, () => 0xf0683c)];
  for (const s of [1, -1]) {
    // the wing in three panels: broad arm, swept hand, a dark tip
    const L = [[0.13, -0.13, 0.05], [0.17, -0.1, 0.3], [0.1, -0.12, 0.6], [-0.06, -0.17, 0.86], [-0.24, -0.26, 1.02]], v: number[] = []; for (let i = 1; i < L.length; i++) { const [a, b, z] = L[i - 1], [c, d, w] = L[i]; v.push(a, 0.03, s * z, c, 0.03, s * w, b, 0.03, s * z, b, 0.03, s * z, c, 0.03, s * w, d, 0.03, s * w); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((v.length / 3) * 2), 2)); list.push(paint(g, (_x, _y, z) => (Math.abs(z) > 0.84 ? 0x4a5262 : Math.abs(z) > 0.2 ? 0xdfe6ee : 0xc4cedb), true));
    const tl = new THREE.BufferGeometry(); tl.setAttribute('position', new THREE.Float32BufferAttribute([-0.26, 0.01, s * 0.05, -0.26, 0.01, -s * 0.01, -0.62, 0.02, s * 0.12], 3)); tl.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2)); list.push(paint(tl, () => 0xffffff));
  }
  return (ternGeo = mergeGeometries(list, false)!);
}
export class Birds {
  readonly mesh: THREE.InstancedMesh; private ph: THREE.InstancedBufferAttribute; private uT = { value: 0 }; private n = 0; private M = new THREE.Matrix4(); private Q = new THREE.Quaternion(); private E = new THREE.Euler(); private S = new THREE.Vector3(); private P = new THREE.Vector3();
  constructor(max: number) {
    const g = tern().clone(); this.ph = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2); g.setAttribute('aPh', this.ph);
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.12 }); m.onBeforeCompile = (sh) => { sh.uniforms.uT = this.uT; sh.vertexShader = 'uniform float uT; attribute float aWing; attribute vec2 aPh;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float z_ = abs(aWing), b_ = uT * aPh.y + aPh.x; transformed.y += (sin(b_) * z_ * 0.55 + sin(b_ - 0.9) * max(0.0, z_ - 0.42) * 0.6 + z_ * 0.12) * step(0.001, z_); transformed.z *= 1.0 - 0.12 * abs(sin(b_)) * step(0.001, z_);'); };
    this.mesh = new THREE.InstancedMesh(g, m, max); this.mesh.frustumCulled = false; this.mesh.count = 0;
  }
  begin(t: number) { this.uT.value = t; this.n = 0; }
  /** `yaw` 0 flies along +x; `beat` is wingbeats in radians a second (small: gliding) */
  put(x: number, y: number, z: number, size: number, yaw: number, pitch: number, roll: number, phase: number, beat: number) { if (this.n >= this.mesh.instanceMatrix.count) return; this.M.compose(this.P.set(x, y, z), this.Q.setFromEuler(this.E.set(roll, yaw, pitch, 'YZX')), this.S.setScalar(size)); this.mesh.setMatrixAt(this.n, this.M); this.ph.setXY(this.n, phase, beat); this.n++; }
  end() { this.mesh.count = this.n; this.mesh.visible = this.n > 0; this.mesh.instanceMatrix.needsUpdate = true; this.ph.needsUpdate = true; }
}
