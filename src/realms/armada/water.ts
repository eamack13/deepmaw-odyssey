// The Grey Armada's sea, sky and everything that marks the water. The three long waves are the sim's own (sea.ts), so a ship
// rides what you see; the small ones, the foam and the glitter are drawn. One draw call for the sea, one for every wake.
import * as THREE from 'three';
import { WAVES } from '../../systems/armada/sea';
import stormU from '../../assets/textures/iron/sky_storm.webp?url';
import dawnU from '../../assets/textures/iron/sky_dawn.webp?url';
import nightU from '../../assets/textures/iron/sky_night.webp?url';

export interface Weather { sky: string; gain: number; turn: number; haze: THREE.ColorRepresentation; sun: [number, number, number]; sunC: number; sunI: number; hemi: [number, number, number]; env: number; deep: string; crest: string; glint: number; night: number }
export type SkyId = 'grey' | 'mist' | 'night';
export const SKIES: Record<SkyId, Weather> = {
  grey: { sky: stormU, gain: 0.92, turn: 0.1, haze: 0x8d979d, sun: [-0.5, 0.52, 0.55], sunC: 0xe6e2d6, sunI: 1.7, hemi: [0xb4c2ce, 0x39434c, 0.85], env: 0.95, deep: '#10181c', crest: '#56696a', glint: 0.4, night: 0 },
  mist: { sky: dawnU, gain: 0.95, turn: 0.5, haze: 0xaeb0aa, sun: [0.7, 0.3, 0.45], sunC: 0xffdfb4, sunI: 2.2, hemi: [0xc6cdd0, 0x4a4e4e, 0.85], env: 0.9, deep: '#152024', crest: '#667a78', glint: 0.7, night: 0 },
  night: { sky: nightU, gain: 0.8, turn: 0.72, haze: 0x2f3a45, sun: [-0.45, 0.5, 0.6], sunC: 0xb8c6da, sunI: 1.9, hemi: [0x7484a0, 0x222830, 1.0], env: 0.8, deep: '#0b1218', crest: '#33474f', glint: 0.5, night: 1 },
};
const LEN = 6.28318, GLW = WAVES.map((w) => `vec4(${(w.amp).toFixed(3)}, ${(LEN / w.len).toFixed(6)}, ${Math.sin(w.dir).toFixed(5)}, ${Math.cos(w.dir).toFixed(5)})`), GLS = WAVES.map((w) => ((w.speed * LEN) / w.len).toFixed(6));
/** height and slope of the long waves, the same sums as sea.ts */
export const WAVE = `vec3 wave(vec2 p, float t){ vec3 o = vec3(0.0); vec4 W[3]; W[0] = ${GLW[0]}; W[1] = ${GLW[1]}; W[2] = ${GLW[2]}; vec3 S = vec3(${GLS.join(', ')});
  for (int i = 0; i < 3; i++) { float a = (p.x * W[i].z + p.y * W[i].w) * W[i].y - t * S[i]; o.x += W[i].x * sin(a); o.yz += W[i].x * W[i].y * cos(a) * W[i].zw; } return o; }`;
const SKY = `uniform sampler2D tSky; uniform float uTurn; uniform float uGain; uniform vec3 uHaze; uniform vec3 uSunD; uniform vec3 uSunC; uniform float uNight; uniform float uFogK;
  vec3 skyAt(vec3 d, float blur){ float y = max(d.y, 0.0); vec2 q = vec2(atan(d.z, d.x) * 0.1591549 + uTurn, asin(clamp(y, 0.0, 1.0)) * 0.3183099 + 0.5); vec3 c = min(textureLod(tSky, q, max(blur, uNight * 4.5)).rgb * uGain, vec3(2.0)); c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))) * vec3(0.94, 1.0, 1.06), mix(0.78, 0.6, uNight));
    return mix(uHaze, c, smoothstep(0.0, 0.10 + 0.55 * uFogK, y)); }`;
export const MARKS = 10, HULLS = 6;

let noiseT: THREE.DataTexture | null = null;
/** tileable water: RG the slope of small waves, B foam cells, A soft noise */
function noise() {
  if (noiseT) return noiseT; const N = 256, D = new Uint8Array(N * N * 4), h = new Float32Array(N * N); let s = 9; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const W = Array.from({ length: 46 }, () => { const k = 2 + Math.floor(R() * R() * 26), a = R() * LEN; return { x: Math.round(Math.cos(a) * k), y: Math.round(Math.sin(a) * k), p: R() * LEN, a: 1 / Math.pow(k, 0.9) }; });
  const G = [8, 16, 32, 64].map((n) => ({ n, v: Float32Array.from({ length: n * n }, () => R()) }));
  const soft = (x: number, y: number) => { let f = 0, a = 0.5; for (const g of G) { const u = (((x / N) % 1) + 1) * g.n, w = (((y / N) % 1) + 1) * g.n, i0 = Math.floor(u), j0 = Math.floor(w), fu = u - i0, fw = w - j0, U = fu * fu * (3 - 2 * fu), V = fw * fw * (3 - 2 * fw), q = (m: number, n: number) => g.v[(n % g.n) * g.n + (m % g.n)]; f += a * ((q(i0, j0) * (1 - U) + q(i0 + 1, j0) * U) * (1 - V) + (q(i0, j0 + 1) * (1 - U) + q(i0 + 1, j0 + 1) * U) * V); a *= 0.55; } return f / 1.13; };
  // foam is torn skin with holes of every size in it, not a net: two sizes of bubble, bent out of true, thick where the noise is
  const cells = (n: number) => { const c = Float32Array.from({ length: n * n * 3 }, () => R()); return (x: number, y: number) => { const u = (((x / N) % 1) + 1) * n, w = (((y / N) % 1) + 1) * n, i0 = Math.floor(u), j0 = Math.floor(w); let m = 9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const k = (((j0 + j + n) % n) * n + ((i0 + i + n) % n)) * 3, d = Math.hypot(i0 + i + c[k] - u, j0 + j + c[k + 1] - w) / (0.35 + c[k + 2] * 0.75); if (d < m) m = d; } return m; }; }, big = cells(11), small = cells(31);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const w of W) { const q = Math.sin(((x * w.x + y * w.y) / N) * LEN + w.p); v += w.a * (1 - Math.abs(q) * 1.35); } h[y * N + x] = v; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, H = (a: number, b: number) => h[((b + N) % N) * N + ((a + N) % N)]; const f = soft(x, y), wx = x + (soft(x + 71, y + 13) - 0.5) * 46, wy = y + (soft(x + 19, y + 117) - 0.5) * 46, t = Math.min(1, big(wx, wy) * 0.95), q = Math.min(1, small(wx, wy) * 0.9), skin = Math.pow(t, 1.5) * (0.45 + 0.55 * q) * (0.55 + 0.9 * f);
    D[i] = Math.max(0, Math.min(255, 128 + (H(x + 1, y) - H(x - 1, y)) * 95)); D[i + 1] = Math.max(0, Math.min(255, 128 + (H(x, y + 1) - H(x, y - 1)) * 95)); D[i + 2] = Math.max(0, Math.min(255, skin * 255)); D[i + 3] = Math.max(0, Math.min(255, f * 255)); }
  noiseT = new THREE.DataTexture(D, N, N); noiseT.wrapS = noiseT.wrapT = THREE.RepeatWrapping; noiseT.magFilter = THREE.LinearFilter; noiseT.minFilter = THREE.LinearMipmapLinearFilter; noiseT.generateMipmaps = true; noiseT.anisotropy = 4; noiseT.needsUpdate = true; return noiseT;
}
const FOG_V = '\n#include <fog_pars_vertex>\n', FOG_F = '\n#include <fog_pars_fragment>\n';

export class Water {
  readonly mesh: THREE.Mesh; readonly dome: THREE.Mesh; readonly u; private skyT: THREE.Texture;
  /** hulls near the camera: where they stand, for the foam round them and their reflections */
  readonly hulls = Array.from({ length: HULLS }, () => ({ p: new THREE.Vector4(), s: new THREE.Vector4() }));
  /** marks on the water: x, z, radius, kind (1 your splash zone, 2 theirs, 3 a lit circle, 4 a bomb's place); then strength and fill */
  readonly marks = Array.from({ length: MARKS }, () => ({ a: new THREE.Vector4(), b: new THREE.Vector4() }));
  constructor(readonly w: Weather, fogK: number, high: boolean, swell: number, onSky: (dome: THREE.Mesh) => void) {
    this.skyT = new THREE.TextureLoader().load(w.sky, () => onSky(this.dome)); this.skyT.colorSpace = THREE.SRGBColorSpace; this.skyT.wrapS = THREE.RepeatWrapping; this.skyT.minFilter = THREE.LinearMipmapLinearFilter; this.skyT.generateMipmaps = true;
    const sun = new THREE.Vector3(...w.sun).normalize(), lin = (c: THREE.ColorRepresentation) => new THREE.Color(c);
    const S = { tSky: { value: this.skyT }, uTurn: { value: w.turn }, uGain: { value: w.gain }, uHaze: { value: lin(w.haze) }, uSunD: { value: sun }, uSunC: { value: lin(w.sunC).multiplyScalar(w.sunI) }, uNight: { value: w.night }, uFogK: { value: fogK } };
    this.u = { ...S, tN: { value: noise() }, uT: { value: 0 }, uK: { value: swell }, uDeep: { value: lin(w.deep) }, uCrest: { value: lin(w.crest) }, uGlint: { value: w.glint }, hP: { value: this.hulls.map((h) => h.p) }, hS: { value: this.hulls.map((h) => h.s) }, mA: { value: this.marks.map((m) => m.a) }, mB: { value: this.marks.map((m) => m.b) }, uRain: { value: 0 }, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) };
    // rings round the camera, close together near it and far apart at the horizon
    const NR = 118, NA = 168, V: number[] = [0, 0, 0], I: number[] = []; for (let r = 0; r < NR; r++) { const q = 1.6 * (Math.pow(1.0655, r) - 1) / 0.0655 + 0.8; for (let a = 0; a < NA; a++) { const an = ((a + (r % 2) * 0.5) / NA) * LEN; V.push(Math.cos(an) * q, 0, Math.sin(an) * q); } } for (let a = 0; a < NA; a++) I.push(0, 1 + ((a + 1) % NA), 1 + a);
    for (let r = 0; r < NR - 1; r++) for (let a = 0; a < NA; a++) { const b = (a + 1) % NA, p = 1 + r * NA, q = p + NA; I.push(p + a, p + b, q + a, p + b, q + b, q + a); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, fog: true, defines: high ? { HIGH: 1 } : {},
      vertexShader: `uniform float uT; uniform float uK; varying vec3 vW; varying float vFar; ${FOG_V}\n${WAVE}
        void main(){ vec4 w = modelMatrix * vec4(position, 1.0); float d = length(position.xz); vFar = 1.0 - smoothstep(500.0, 1500.0, d); w.y = wave(w.xz, uT).x * uK * vFar; vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
      fragmentShader: `uniform sampler2D tN; uniform float uT; uniform float uK; uniform vec3 uDeep; uniform vec3 uCrest; uniform float uGlint; uniform vec4 hP[${HULLS}]; uniform vec4 hS[${HULLS}]; uniform vec4 mA[${MARKS}]; uniform vec4 mB[${MARKS}]; varying vec3 vW; varying float vFar; ${FOG_F}\n${SKY}\n${WAVE}
        void main(){ vec3 V = cameraPosition - vW; float D = length(V); V /= D; vec2 p = vW.xz; vec3 L = wave(p, uT) * uK; float near = 1.0 / (1.0 + D * 0.008), mid = 1.0 / (1.0 + D * 0.0042);
          vec4 a = texture2D(tN, mat2(0.80, 0.60, -0.60, 0.80) * p * 0.0117 + uT * vec2(0.010, 0.016)), b = texture2D(tN, mat2(0.35, -0.94, 0.94, 0.35) * p * 0.043 + uT * vec2(-0.021, 0.013)), fo = texture2D(tN, p * 0.083 + uT * vec2(0.006, -0.004)), c = texture2D(tN, p * 0.171 + uT * vec2(0.03, -0.045));
          vec2 sl = L.yz * vFar / (1.0 + D * 0.0028) + ((a.xy - 0.5) * 0.62 * mid + (b.xy - 0.5) * 0.52 * mid + (c.xy - 0.5) * 0.44 * near) * (0.45 + 0.55 * uK); vec3 N = normalize(vec3(-sl.x, 1.0, -sl.y)); float nv = max(dot(N, V), 0.02); // the side of a wave that faces away can't be seen: lean it back
          vec3 R = reflect(-V, N); R.y = abs(R.y) + 0.02; float fr = 0.02 + 0.98 * pow(1.0 - nv, 5.0); fr *= mix(1.0, 0.62, smoothstep(60.0, 900.0, D)); vec3 ref = skyAt(normalize(R), 2.5);
          // the near hulls stand in the water: their dark reflections, and the white round them
          float foam = 0.0, hush = 0.0;
          for (int i = 0; i < ${HULLS}; i++) { vec4 q = hP[i], s = hS[i]; if (s.x < 1.0) continue; vec2 o = p - q.xy; vec2 f = vec2(sin(q.z), cos(q.z)); vec2 l = vec2(o.x * f.y - o.y * f.x, dot(o, f)); if (dot(l, l) > s.x * s.x * 12.0) continue;
            float u = l.y / s.x, taper = u > 0.1 ? 1.0 - pow(clamp((u - 0.1) / 0.92, 0.0, 1.0), 1.9) : 1.0 - 0.3 * pow(clamp((-u - 0.4) / 0.6, 0.0, 1.0), 2.0), side = abs(l.x) - s.y * taper, end = max(0.0, abs(u) - 1.0) * s.x, d = length(vec2(max(side, 0.0), end)), sp = clamp(q.w / 14.0, 0.0, 1.2);
            float skirt = exp(-d * mix(1.5, 0.42, sp * smoothstep(-0.6, 0.8, u))) * (0.18 + (0.34 + 0.5 * smoothstep(-0.2, 0.9, u)) * sp); foam = max(foam, skirt * s.w); hush = max(hush, exp(-d * 0.16) * s.w);
            #ifdef HIGH
            vec3 r = normalize(vec3(R.x * f.y - R.z * f.x, R.y, R.x * f.x + R.z * f.y)), o3 = vec3(l.x, 0.0, l.y), bx = vec3(s.y * 0.9, s.z, s.x * 0.86), inv = 1.0 / (r + 0.0001), t0 = (-bx - o3) * inv, t1 = (bx - o3) * inv, mn = min(t0, t1), mx = max(t0, t1); float tn = max(max(mn.x, mn.z), 0.0), tf = min(mx.x, mx.z), yy = o3.y + r.y * tn; float hit = step(tn, tf) * step(0.001, tf) * smoothstep(s.z * 1.3, s.z * 0.55, yy) * s.w; ref = mix(ref, uDeep * 1.5 + uHaze * 0.10, hit * 0.82);
            #endif
          }
          // the water: dark, a little green where a wave is thin enough to let the day through
          float thin = clamp(vW.y * 0.32 + 0.35 + (a.a - 0.5) * 0.5, 0.0, 1.0); vec3 body = mix(uDeep, uCrest, thin * thin * (0.30 + 0.55 * pow(clamp(1.0 - V.y, 0.0, 1.0), 2.0)) * (1.0 - hush * 0.4)); vec3 col = mix(body, ref, fr);
          vec3 H = normalize(V + uSunD); float gl = pow(max(dot(N, H), 0.0), mix(420.0, 90.0, smoothstep(0.0, 500.0, D))) * uGlint; col += uSunC * gl * 0.9 * (0.3 + a.a);
          // foam: where the long waves stand up, in torn lace; left behind in streaks
          float crest = smoothstep(0.62, 1.25, (vW.y / max(uK, 0.3)) * 0.55 + (a.a - 0.5) * 1.7 + (b.a - 0.5) * 0.7) * smoothstep(0.35, 0.9, uK) * mid * mid, lace = smoothstep(0.30, 0.95, fo.b * 0.40 + c.b * 0.30 * near + fo.a * 0.62 + b.a * 0.25 - 0.10), old = smoothstep(0.60, 0.8, texture2D(tN, p * vec2(0.006, 0.021) + uT * 0.002).a) * smoothstep(0.55, 0.95, fo.b) * 0.22 * uK * mid;
          float f = max(max(crest * lace, old), clamp(foam * (0.08 + 1.3 * lace), 0.0, 1.0) * smoothstep(0.06, 0.35, foam)); vec3 white = uHaze * 0.72 + uSunC * 0.13 * max(dot(N, uSunD), 0.0) + 0.05 * (1.0 - uNight); col = mix(col, white, clamp(f, 0.0, 0.94));
          // the marks the captain sees on the water
          for (int i = 0; i < ${MARKS}; i++) { vec4 m = mA[i], k = mB[i]; if (m.w < 0.5) continue; vec2 o = p - m.xy; float d = length(o), pw = max(0.35, D * 0.0022), an = atan(o.y, o.x);
            if (m.w > 2.5 && m.w < 3.5) { col += col * k.x * 5.0 * smoothstep(m.z, m.z * 0.7, d) + vec3(0.95, 0.94, 0.86) * k.x * 0.10 * smoothstep(m.z, m.z * 0.6, d); continue; }
            float ring = smoothstep(pw * 1.7, pw * 0.5, abs(d - m.z)), dash = m.w > 1.5 ? 1.0 : step(0.35, fract(an * 3.8197)); vec3 mc = m.w > 1.5 && m.w < 2.5 ? vec3(1.0, 0.52, 0.10) : vec3(0.93, 0.90, 0.78); float v = ring * dash + smoothstep(m.z, m.z * 0.2, d) * 0.10; if (m.w < 1.5) { float turned = fract((an + 1.5708) / 6.28318 + 1.0); v += smoothstep(pw * 1.7, pw * 0.5, abs(d - m.z * 0.86)) * step(turned, k.y) * 1.2; } if (m.w > 3.5) v += smoothstep(pw, 0.0, min(abs(o.x), abs(o.y))) * step(d, m.z) * 0.8; col = mix(col, mc * (0.55 + 0.6 * (1.0 - uNight)), clamp(v * k.x, 0.0, 0.92)); }
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -5;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(4000, 40, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: { ...S, uFlash: { value: 0 }, uEnv: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vD; uniform float uFlash; uniform float uEnv; ${SKY} void main(){ vec3 d = normalize(vD); vec3 c = skyAt(d, 0.0); float s = max(dot(d, uSunD), 0.0); c += uSunC * (pow(s, 40.0) * 0.05 + pow(s, 9.0) * 0.03) * (1.0 - uFogK * 0.5); if (uNight > 0.5) { vec3 g = d * 150.0, id = floor(g), f = fract(g) - 0.5; float h = fract(sin(dot(id, vec3(12.99, 78.23, 37.72))) * 43758.55); float cl = dot(c, vec3(0.4)); if (h > 0.9935) c += vec3(0.62, 0.66, 0.74) * smoothstep(0.30, 0.0, length(f)) * (0.2 + 0.8 * fract(h * 7919.0)) * smoothstep(0.08, 0.35, d.y) * (1.0 - uFogK) * smoothstep(0.10, 0.02, cl); } if (uNight > 0.5) c += vec3(0.75, 0.80, 0.95) * smoothstep(0.99935, 0.99955, s) * 0.8; c += vec3(0.5, 0.55, 0.65) * uFlash; if (d.y < 0.0) c = mix(c, vec3(0.03, 0.05, 0.06), uEnv); gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); this.dome.frustumCulled = false; this.dome.renderOrder = -10;
  }
  update(t: number, cam: THREE.Vector3) { this.u.uT.value = t; this.mesh.position.set(cam.x, 0, cam.z); }
  dispose() { for (const m of [this.mesh, this.dome]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } this.skyT.dispose(); }
}

/** every wake in one mesh: a strip of churned water behind each hull and each torpedo, widening and fading */
interface Trail { id: string; pts: { x: number; z: number; t: number; fx: number; fz: number; k: number }[]; w0: number; grow: number; life: number; alive: boolean; arms: number; gap: number }
export class Wakes {
  private MAXQ = 900; private trails = new Map<string, Trail>(); readonly mesh: THREE.Mesh; private pos: THREE.BufferAttribute; private dat: THREE.BufferAttribute;
  constructor(water: Water) {
    const n = this.MAXQ * 2, g = new THREE.BufferGeometry(), I: number[] = []; for (let i = 0; i < this.MAXQ - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', (this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3))); g.setAttribute('aD', (this.dat = new THREE.BufferAttribute(new Float32Array(n * 4), 4))); this.pos.setUsage(THREE.DynamicDrawUsage); this.dat.setUsage(THREE.DynamicDrawUsage); g.setIndex(I);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { ...water.u }, vertexShader: `attribute vec4 aD; uniform float uT; uniform float uK; varying vec4 vD; varying vec2 vP; varying float vC; ${FOG_V}\n${WAVE}\nvoid main(){ vec3 p = position; float d = length(p.xz - cameraPosition.xz); p.y = wave(p.xz, uT).x * uK * (1.0 - smoothstep(500.0, 1500.0, d)) + 0.06 + d * 0.0014; vD = aD; vP = p.xz; vC = d; vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
      fragmentShader: `uniform sampler2D tN; uniform vec3 uHaze; uniform vec3 uSunC; uniform float uNight; varying vec4 vD; varying vec2 vP; varying float vC; ${FOG_F}\nvoid main(){ float s = vD.x, age = vD.y; vec4 a = texture2D(tN, vP * 0.085), b = texture2D(tN, vP.yx * 0.23); float lace = smoothstep(0.25 + age * 0.45, 0.8 + age * 0.3, a.b * 0.36 + b.b * 0.32 / (1.0 + vC * 0.004) + a.a * 0.5 + b.a * 0.25), mid = smoothstep(1.0, 0.2, abs(s) / max(0.25, 1.0 - vD.w * 0.62)), arm = vD.w * smoothstep(0.62, 0.86, abs(s)) * smoothstep(1.0, 0.9, abs(s)); float f = (mid * (1.0 - age) + arm * 1.1 * (1.0 - age * age)) * lace * vD.z * smoothstep(1.0, 0.8, abs(s) + a.a * 0.12); if (f < 0.01) discard; gl_FragColor = vec4(uHaze * 0.78 + uSunC * 0.10 + 0.04 * (1.0 - uNight), min(f, 0.86));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = -4;
  }
  /** something moved: `k` how hard it churns (0 none) */
  mark(id: string, x: number, z: number, h: number, t: number, k: number, o: { w0: number; grow: number; life: number; arms?: number; gap?: number }) {
    let q = this.trails.get(id); if (!q) this.trails.set(id, (q = { id, pts: [], alive: true, arms: o.arms ?? 0, gap: o.gap ?? 7, ...{ w0: o.w0, grow: o.grow, life: o.life } })); q.alive = true; const l = q.pts[q.pts.length - 2], p = { x, z, t, fx: Math.sin(h), fz: Math.cos(h), k };
    if (!q.pts.length) { q.pts.push({ ...p }, p); return; } if (l && Math.hypot(l.x - x, l.z - z) > q.gap) q.pts.push(p); else Object.assign(q.pts[q.pts.length - 1], p);
  }
  update(t: number) {
    const P = this.pos.array as Float32Array, D = this.dat.array as Float32Array; let n = 0; const put = (x: number, z: number, s: number, age: number, k: number, arm: number) => { P[n * 3] = x; P[n * 3 + 2] = z; D[n * 4] = s; D[n * 4 + 1] = age; D[n * 4 + 2] = k; D[n * 4 + 3] = arm; n++; };
    for (const q of this.trails.values()) { while (q.pts.length > 2 && t - q.pts[1].t > q.life) q.pts.shift(); if (!q.alive && q.pts.length && t - q.pts[q.pts.length - 1].t > q.life) { this.trails.delete(q.id); continue; } q.alive = false; if (q.pts.length < 2 || n / 2 + q.pts.length + 2 > this.MAXQ) continue;
      const row = (p: Trail['pts'][0], k: number) => { const age = Math.min(1, (t - p.t) / q.life), w = q.w0 + (t - p.t) * q.grow; put(p.x + p.fz * w, p.z - p.fx * w, 1, age, k, q.arms); put(p.x - p.fz * w, p.z + p.fx * w, -1, age, k, q.arms); };
      const a = q.pts[0]; put(a.x, a.z, 1, 1, 0, 0); put(a.x, a.z, -1, 1, 0, 0); for (const p of q.pts) row(p, p.k); const e = q.pts[q.pts.length - 1]; put(e.x, e.z, 1, 1, 0, 0); put(e.x, e.z, -1, 1, 0, 0); }
    (this.mesh.geometry as THREE.BufferGeometry).setDrawRange(0, Math.max(0, (n / 2 - 1) * 6)); this.pos.needsUpdate = this.dat.needsUpdate = true;
  }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}

/** water thrown up by a shell: tall, white, torn at the top, and gone in two seconds. All of them are one draw call */
export class Plumes {
  private MAX = 48; readonly mesh: THREE.Mesh; private a: THREE.InstancedBufferAttribute; private b: THREE.InstancedBufferAttribute; private i = 0; private L: { t: number; T: number }[] = [];
  constructor(water: Water) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('aA', (this.a = new THREE.InstancedBufferAttribute(new Float32Array(this.MAX * 4), 4))); g.setAttribute('aB', (this.b = new THREE.InstancedBufferAttribute(new Float32Array(this.MAX * 4), 4))); g.instanceCount = this.MAX; for (let i = 0; i < this.MAX; i++) this.L.push({ t: 9, T: 1 });
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, uniforms: { ...water.u }, vertexShader: `attribute vec4 aA; attribute vec4 aB; varying vec2 vU; varying vec4 vB; ${FOG_V}\nvoid main(){ vU = position.xy; vB = aB; vec3 c = aA.xyz; vec3 r = normalize(cross(vec3(0.0, 1.0, 0.0), cameraPosition - c)); float h = aA.w; vec3 p = c + r * position.x * h * 0.42 + vec3(0.0, (position.y * 1.12 - 0.1) * h, 0.0); if (aB.x >= 1.0) p = vec3(0.0, -999.0, 0.0); vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
      fragmentShader: `uniform sampler2D tN; uniform vec3 uHaze; uniform vec3 uSunC; uniform float uNight; varying vec2 vU; varying vec4 vB; ${FOG_F}\nvoid main(){ float k = vB.x, up = sin(min(k * 1.5, 1.0) * 1.5708) - max(0.0, k - 0.45) * 0.55, y = vU.y / max(up, 0.05), x = abs(vU.x); if (y > 1.15) discard; vec4 n = texture2D(tN, vec2(vU.x * 0.11 + vB.y, vU.y * 0.13 - k * 0.13 + vB.z)), m = texture2D(tN, vec2(vU.x * 0.42 + vB.z, vU.y * 0.34 - k * 0.42));
        float wide = 0.16 + 0.26 * k + 0.24 * pow(y, 3.0) * (0.6 + k) + 0.34 * exp(-vU.y * 13.0) * (0.5 + k), edge = smoothstep(wide, wide * 0.25, x + (n.a - 0.5) * 0.34 * (0.4 + y)), top = smoothstep(1.05, 0.55, y + (m.a - 0.5) * 0.75), a = edge * top * smoothstep(0.25 + k * 0.5, 0.75 + k * 0.35, n.a * 0.6 + m.a * 0.55 + 0.22 * (1.0 - y)) * smoothstep(1.0, 0.62, k); if (a < 0.01) discard; float lit = 0.62 + 0.38 * smoothstep(-0.4, 0.4, vU.x) + (m.a - 0.5) * 0.3; vec3 c = (uHaze * 0.85 + uSunC * 0.14 + 0.05 * (1.0 - uNight)) * lit; c = mix(c, vec3(1.0, 0.55, 0.2), vB.w * smoothstep(0.35, 0.0, k) * 0.8); gl_FragColor = vec4(c, a * 0.96);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }` })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
  }
  add(x: number, y: number, z: number, h: number, fire = 0) { const i = this.i++ % this.MAX; this.L[i] = { t: 0, T: 1.5 + h * 0.05 }; this.a.setXYZW(i, x, y, z, h); this.b.setXYZW(i, 0, Math.random(), Math.random(), fire); this.a.needsUpdate = true; }
  update(dt: number) { this.L.forEach((q, i) => { q.t += dt; this.b.setX(i, Math.min(1, q.t / q.T)); }); this.b.needsUpdate = true; }
  get alive() { return this.L.filter((q) => q.t < q.T).length; }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
/** every lamp at sea in one draw call: points that keep a least size, so a light a mile off is still a light */
export class Lamps {
  private MAX = 160; readonly mesh: THREE.Points; private p: THREE.BufferAttribute; private c: THREE.BufferAttribute; private n = 0;
  constructor(tex: THREE.Texture) { const g = new THREE.BufferGeometry(); g.setAttribute('position', (this.p = new THREE.BufferAttribute(new Float32Array(this.MAX * 3), 3))); g.setAttribute('aC', (this.c = new THREE.BufferAttribute(new Float32Array(this.MAX * 4), 4))); this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: tex }, uH: { value: 800 } }, vertexShader: 'attribute vec4 aC; uniform float uH; varying vec4 vC; void main(){ vC = aC; vec4 m = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = clamp(aC.w * uH / max(1.0, -m.z), 5.0, 90.0); }', fragmentShader: 'uniform sampler2D t; varying vec4 vC; void main(){ float a = texture2D(t, gl_PointCoord).a; gl_FragColor = vec4(vC.rgb * a, a); }' })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; }
  begin(h: number) { this.n = 0; (this.mesh.material as THREE.ShaderMaterial).uniforms.uH.value = h; }
  put(x: number, y: number, z: number, c: THREE.Color, size: number, k = 1) { if (this.n >= this.MAX) return; this.p.setXYZ(this.n, x, y, z); this.c.setXYZW(this.n, c.r * k, c.g * k, c.b * k, size); this.n++; }
  end() { this.mesh.geometry.setDrawRange(0, this.n); this.p.needsUpdate = this.c.needsUpdate = true; }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); }
}
