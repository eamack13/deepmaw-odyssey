// Skyward's air and water, shared by the flights and the Nest: one sky, one sea, one bank of clouds.
// Everything here paints its own colours (no tone mapping), and the sea reflects and fades into the same sky function
// the dome draws, so the horizon never shows a seam.
import * as THREE from 'three';
import { mulberry32 } from '../../engine/rng';
import type { AirLook } from './zoneLooks';
import cloudsT from '../../assets/textures/sky/clouds.webp?url';

export const hexCol = (c: string) => new THREE.Color(c);

// ---------------------------------------------------------------- the sky, as a function of direction
const SKY_GLSL = `
uniform vec3 uTop, uMid, uHor, uGlow, uSun;
vec3 skyCol(vec3 d){
  float e = max(d.y, 0.0);
  vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.17, e)); c = mix(c, uTop, smoothstep(0.09, 0.46, e));
  float s = max(dot(normalize(vec3(d.x, d.y * 1.5, d.z)), normalize(vec3(uSun.x, uSun.y * 1.5, uSun.z))), 0.0);
  return c + uGlow * (pow(s, 9.0) * 0.13 * (1.0 - smoothstep(0.0, 0.5, e)) + pow(s, 80.0) * 0.16);
}`;
type U = Record<string, THREE.IUniform>;
const skyUniforms = (L: AirLook): U => ({ uTop: { value: hexCol(L.sky[0]) }, uMid: { value: hexCol(L.sky[1]) }, uHor: { value: hexCol(L.sky[2]) }, uGlow: { value: hexCol(L.glow) }, uSun: { value: new THREE.Vector3(...L.sun).normalize() } });
const NOISE_GLSL = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= 0.5; } return s; }`;

export function makeSky(L: AirLook) {
  const u: U = { ...skyUniforms(L), uSunCol: { value: hexCol(L.sunCol) }, uR: { value: L.sunR }, uNight: { value: L.night }, uCirrus: { value: L.cirrus }, uT: { value: 0 }, uFlash: { value: 0 } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(30000, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec3 vd; void main(){ vd = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 vd; uniform vec3 uSunCol; uniform float uR, uNight, uCirrus, uT, uFlash; ${SKY_GLSL} ${NOISE_GLSL}
      void main(){
        vec3 d = normalize(vd), c = skyCol(d); float s = dot(d, uSun), ang = acos(clamp(s, -1.0, 1.0));
        // high thin cloud, stretched by the wind, brighter toward the sun
        float e = max(d.y, 0.0); vec2 q = d.xz / (e + 0.12);
        float ci = fb(q * vec2(0.55, 1.5) + vec2(uT * 0.004, 0.0) + fb(q * 0.9) * 1.4); ci = smoothstep(0.42, 0.95, ci) * smoothstep(0.03, 0.16, e) * uCirrus;
        c = mix(c, mix(uHor, uSunCol, 0.45 + 0.4 * pow(max(s, 0.0), 6.0)), ci * 0.5);
        // stars, with a few bright ones that twinkle, and the pale river of them
        if (uNight > 0.05) { vec2 g = vec2(atan(d.x, -d.z) * 60.0, d.y * 62.0), id = floor(g), f = fract(g) - 0.5; float r = h21(id); vec2 o = vec2(h21(id + 7.1), h21(id + 3.3)) - 0.5;
          float st = smoothstep(0.86, 1.0, r) * smoothstep(0.075 * r, 0.0, length(f - o * 0.7)) * (0.65 + 0.35 * sin(uT * (1.0 + r * 3.0) + r * 60.0));
          float mw = smoothstep(0.5, 0.0, abs(d.y - 0.34 - d.x * 0.35)) * fb(d.xy * 9.0) ; c += (vec3(st) + uTop * mw * 1.6 + vec3(0.05, 0.05, 0.09) * mw) * uNight * smoothstep(0.02, 0.2, e) * (1.0 - ci); }
        // the disc: a soft-edged sun, or a moon with seas on it
        float disc = smoothstep(uR, uR * 0.9, ang);
        vec3 face = uSunCol; if (uNight > 0.5) { vec3 a = normalize(cross(uSun, vec3(0, 1, 0))), b = cross(a, uSun); vec2 mp = vec2(dot(d, a), dot(d, b)) / uR; face *= 0.78 + 0.3 * smoothstep(0.35, 0.6, fb(mp * 1.7 + 4.0)); }
        c = mix(c, max(c, face), disc * (1.0 - ci * 0.5)); c += uGlow * exp(-ang / (uR * 1.5)) * 0.36;
        c += uFlash * vec3(0.5, 0.52, 0.7);
        c += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 160.0; // dither: no bands in the long gradients
        gl_FragColor = vec4(max(c, 0.0), 1.0);
        #include <colorspace_fragment>
      }` }));
  m.renderOrder = -10; m.frustumCulled = false; return { mesh: m, u };
}

// ---------------------------------------------------------------- the sea
/** the swell: direction, wavelength (m) and height (m). The last ones are too short for the mesh: they only bend the light. */
const SWELL: [dx: number, dz: number, len: number, amp: number][] = [[0.86, 0.5, 118, 1.0], [-0.42, 0.91, 73, 0.62], [0.99, -0.12, 47, 0.4], [0.3, 0.95, 31, 0.26], [-0.8, 0.6, 19, 0.15], [0.64, -0.77, 12, 0.085]];
const W = SWELL.map(([dx, dz, l, a]) => { const n = Math.hypot(dx, dz), k = (Math.PI * 2) / l; return { x: dx / n, z: dz / n, k, a, w: Math.sqrt(9.8 * k) * 0.8 }; });
/** the height of the drawn water at a point: what buoys, wakes and rafts float on */
export function seaHeight(x: number, z: number, t: number, wave: number) { let y = 0; for (let i = 0; i < 4; i++) { const q = W[i]; y += Math.sin((q.x * x + q.z * z) * q.k - q.w * t) * q.a; } return y * wave; }

/** Tileable ripples (rg = slope, b = height, a = cells of broken foam). Mipmaps flatten them with distance. */
let waterTex: THREE.DataTexture | null = null;
function ripples(): THREE.DataTexture {
  if (waterTex) return waterTex;
  const N = 256, R = mulberry32(99), h = new Float32Array(N * N), K: number[][] = [];
  for (let i = 0; i < 40; i++) { const k = 2 + Math.pow(R(), 1.5) * 18, a = R() * Math.PI * 2; K.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), R() * 6.283, 1 / Math.pow(k, 1.1)]); }
  let lo = 1e9, hi = -1e9;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; for (const [kx, ky, ph, a] of K) v += (1 - Math.abs(Math.sin(((kx * x + ky * y) / N) * Math.PI + ph))) * a; h[y * N + x] = v; lo = Math.min(lo, v); hi = Math.max(hi, v); }
  // foam: the walls between scattered cells (a wrapped Voronoi), which is how sea foam tears
  const P = Array.from({ length: 90 }, () => [R() * N, R() * N]), cell = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 1e9, b = 1e9; for (const [px, py] of P) { const dx = Math.min(Math.abs(x - px), N - Math.abs(x - px)), dy = Math.min(Math.abs(y - py), N - Math.abs(y - py)), d = Math.sqrt(dx * dx + dy * dy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } cell[y * N + x] = 1 - Math.min(1, (b - a) / 9); }
  const d = new Uint8Array(N * N * 4), at = (x: number, y: number) => (h[((y + N) % N) * N + ((x + N) % N)] - lo) / (hi - lo);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, c = (v: number) => 128 + Math.max(-1, Math.min(1, v)) * 127; d[i] = c((at(x + 1, y) - at(x - 1, y)) * 5); d[i + 1] = c((at(x, y + 1) - at(x, y - 1)) * 5); d[i + 2] = at(x, y) * 255; d[i + 3] = cell[y * N + x] * 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return (waterTex = t);
}

export const MAX_SHORES = 10;
export interface SeaFrame { t: number; cam: THREE.Vector3; flash?: number }
/** The sea to the horizon: a fan of water around the camera with real swells, and everything light does to it. */
export class Sea {
  readonly mesh: THREE.Mesh; readonly u: U; readonly wave: number;
  /** what the swell breaks on: ellipses (x, z, half-width, half-depth) with foam lapping round them */
  readonly shores = Array.from({ length: MAX_SHORES }, () => new THREE.Vector4(0, 0, 0, 0));
  constructor(L: AirLook, quality: 'low' | 'medium' | 'high', readonly level = 0) {
    const low = quality === 'low', A = low ? 90 : quality === 'high' ? 200 : 150, N = low ? 130 : quality === 'high' ? 260 : 210, P = new Float32Array((A + 1) * (N + 1) * 3), I: number[] = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= A; i++) { const o = (j * (A + 1) + i) * 3; P[o] = (i / A) * 2 - 1; P[o + 1] = 0; P[o + 2] = j / N; if (i && j) { const a = j * (A + 1) + i, b = a - A - 1; I.push(b - 1, b, a, b - 1, a, a - 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(I);
    this.wave = L.wave;
    this.u = { ...skyUniforms(L), uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uSpan: { value: 1.2 }, uNear: { value: 20 }, uLevel: { value: level }, uShallow: { value: hexCol(L.sea[0]) }, uDeep: { value: hexCol(L.sea[1]) }, uSunCol: { value: hexCol(L.sunCol) }, uNight: { value: L.night }, uWave: { value: L.wave }, uFoam: { value: L.foam }, uGlit: { value: L.glitter },
      uBed: { value: L.bed }, uBedCol: { value: hexCol(L.bedCol) }, uPlank: { value: L.plankton }, uHaze: { value: new THREE.Vector2(...L.haze) }, uRip: { value: ripples() }, uShore: { value: this.shores }, uFlash: { value: 0 },
      uBoss: { value: null }, uBossAt: { value: new THREE.Vector4(0, 0, 1, 0) }, uBossK: { value: 0 }, uCut: { value: 1e9 }, uBeam: { value: new THREE.Vector3(0, 0, 0) },
      uW: { value: W.map((q) => new THREE.Vector4(q.x, q.z, q.k, q.a)) }, uWs: { value: W.map((q) => q.w) } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u,
      vertexShader: `uniform vec3 uCam; uniform float uT, uSpan, uNear, uLevel, uWave; uniform vec4 uW[6]; uniform float uWs[6]; varying vec3 vP; varying vec2 vQ; varying float vH;
        void main(){
          float r = uNear * pow(9000.0 / uNear, position.z); if (position.z > 0.999) r = 58000.0;
          float a = position.x * uSpan; vec2 p = uCam.xz + r * vec2(sin(a), -cos(a)); vQ = p; float y = 0.0; vec2 o = vec2(0.0);
          float step_ = r * 0.035; // how far apart the rings of water are here: swells too short for the mesh are left out
          for (int i = 0; i < 4; i++) { vec4 w = uW[i]; float fade = smoothstep(w.z * step_, w.z * step_ * 2.0, 1.6) * uWave, ph = dot(w.xy, p) * w.z - uWs[i] * uT; y += sin(ph) * w.w * fade; o += w.xy * cos(ph) * w.w * fade * 0.85; }
          vH = y; vP = vec3(p.x + o.x, uLevel + y, p.y + o.y); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
        }`,
      fragmentShader: `uniform float uCut, uT, uNight, uWave, uFoam, uGlit, uBed, uPlank, uFlash, uLevel, uBossK; uniform vec3 uCam, uShallow, uDeep, uSunCol, uBedCol, uBeam; uniform vec2 uHaze; uniform vec4 uW[6]; uniform float uWs[6]; uniform sampler2D uRip, uBoss; uniform vec4 uShore[${MAX_SHORES}], uBossAt;
        varying vec3 vP; varying vec2 vQ; varying float vH; ${SKY_GLSL} ${NOISE_GLSL}
        void main(){
          if (vP.z > uCut) discard; // a flight sees the sea cut open along its own plane (section.ts)
          vec3 V = uCam - vP; float dist = length(V); V /= dist; vec2 p = vQ; vec2 fx = dFdx(p), fy = dFdy(p); float px = max(length(fx), length(fy));
          // --- the shape of the water: swells, then three sizes of ripple; whatever is too small to see turns into gloss
          vec2 g = vec2(0.0); float crest = 0.0, lost = 0.0015;
          for (int i = 0; i < 6; i++) { vec4 w = uW[i]; float k = 1.0 - smoothstep(0.18, 0.5, px * w.z * 0.159), ph = dot(w.xy, p) * w.z - uWs[i] * uT, s = w.w * w.z * uWave; g += w.xy * cos(ph) * s * k; crest += sin(ph) * w.w * k; lost += s * s * 0.5 * (1.0 - k); }
          vec2 bend = vec2(vn(p * 0.006), vn(p * 0.006 + 9.0)) * 60.0;
          vec4 r1 = texture2D(uRip, p / 17.0 + vec2(uT * 0.045, uT * 0.02)), r2 = texture2D(uRip, mat2(0.8, -0.6, 0.6, 0.8) * p / 53.0 - vec2(uT * 0.02, uT * 0.012)), r3 = texture2D(uRip, mat2(0.28, 0.96, -0.96, 0.28) * (p + bend) / 190.0 + vec2(uT * 0.006, -uT * 0.004));
          vec2 rip = (r1.xy - 0.5) * 0.3 + (r2.xy - 0.5) * 0.36 + (r3.xy - 0.5) * 0.26; float gust = smoothstep(0.25, 0.75, vn((p + bend) * 0.0042 + uT * 0.02));
          rip *= (0.55 + 0.75 * gust) * (0.7 + 0.3 * uWave); lost += 0.0028 * smoothstep(1.0, 14.0, px) * (0.4 + gust);
          vec3 n = normalize(vec3(-(g.x + rip.x), 1.0, -(g.y + rip.y))), nBig = normalize(vec3(-(g.x + rip.x * 0.55), 1.0, -(g.y + rip.y * 0.55)));
          float ndv = max(dot(nBig, V), 0.0), sig = sqrt(lost); float fres = 0.02 + 0.98 * pow(1.0 - ndv, 5.0 * exp(-2.69 * sig)) / (1.0 + 22.7 * pow(sig, 1.5));
          // --- how deep it is here: sand bars and reef under clear water, and the shelf round every shore
          float shore = 1e4; for (int i = 0; i < ${MAX_SHORES}; i++) { vec4 s = uShore[i]; if (s.z > 0.0) { vec2 q = (p - s.xy) / s.zw; float a = pow(pow(abs(q.x), 3.0) + pow(abs(q.y), 3.0), 0.3333); shore = min(shore, (a - 1.0) * min(s.z, s.w)); } }
          float see = 1.0 - fres; float shelf = exp(-max(shore, 0.0) / 34.0);
          vec2 pr = p + n.xz * 14.0; float bars = smoothstep(0.48, 0.74, fb(pr * 0.0062 + 2.0)) * uBed, clear = max(bars, shelf * 0.9);
          vec3 body = mix(uDeep, uShallow, clamp(0.2 + crest * 0.16 / max(0.4, uWave) * uWave + gust * 0.14 + clear * 0.55, 0.0, 1.0));
          if (uBed > 0.0) { float tx = fb(pr * 0.075); vec3 bed = uBedCol * (0.55 + 0.7 * tx); float caus = pow(1.0 - abs(2.0 * texture2D(uRip, pr / 41.0 + uT * 0.012).b - 1.0), 3.0); body = mix(body, bed * mix(vec3(1.0), uShallow, 0.35) + uShallow * caus * 0.25, bars * (0.35 + 0.35 * tx) * (1.0 - smoothstep(300.0, 2400.0, dist) * 0.6)); }
          // the thing below: a silhouette, bent by the waves over it
          if (uBossK > 0.0) { vec2 q = (p + n.xz * 9.0 - uBossAt.xy) / uBossAt.z; q.y += sin(q.x * 5.0 - uT * 1.3) * 0.05 * uBossAt.w; q = vec2(q.x, q.y * 2.0) + 0.5; vec4 b = texture2D(uBoss, q, 1.0); float in_ = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0); body = mix(body, uDeep * 0.18, b.a * in_ * uBossK); body += b.rgb * b.a * in_ * uBossK * 1.6; }
          // light through the backs of the waves when you look toward the sun
          vec3 L2 = normalize(vec3(uSun.x, 0.0, uSun.z)); float back = pow(max(dot(normalize(vec3(-V.x, 0.0, -V.z)), L2), 0.0), 3.0);
          body += uShallow * uSunCol * (0.1 + 0.38 * back) * smoothstep(0.1, 1.5, crest) * (1.0 - uNight * 0.7);
          // --- what it mirrors: the sky, softened by the ripples
          vec3 R = reflect(-V, n); R.y = abs(R.y); vec3 c = mix(body, skyCol(normalize(R + vec3(0.0, 0.06 + sig, 0.0))), clamp(fres, 0.0, 1.0));
          // --- the sun's road: a soft gloss that widens with distance, and separate sparks close by
          vec3 H = normalize(V + uSun); vec2 sl = H.xz / max(H.y, 0.05) + n.xz / n.y; float s2 = 0.006 + lost * 1.6 + 0.018 * smoothstep(0.0, 5.0, px);
          float road = exp(-dot(sl, sl) / (2.0 * s2)) * (0.012 / s2); vec2 sp = H.xz / max(H.y, 0.05) + g + rip * 2.6; float spark = exp(-dot(sp, sp) / 0.0045) * (1.0 - smoothstep(0.6, 3.5, px));
          c += uSunCol * uGlit * (min(road, 1.0) * 0.5 + spark * 0.85);
          // --- foam: torn cells on the breaking crests, streaks downwind, and lace round the shores
          float cells = mix(texture2D(uRip, p / 21.0 + n.xz * 0.05).a, texture2D(uRip, p / 57.0 - uT * 0.004).a, 0.4), near = 1.0 - smoothstep(2.0, 11.0, px);
          float brk = smoothstep(0.8, 1.7, crest * 1.25 + (r2.b - 0.5) * 1.8 + (gust - 0.4) * 1.1) * uFoam * smoothstep(0.35, 1.0, uWave + uFoam * 0.4);
          float cap = brk * smoothstep(0.25, 0.85, cells + brk * 0.45);
          float lap = 0.5 + 0.5 * sin(shore * 0.55 + uT * 0.9 + vn(p * 0.11) * 5.0), lace = (1.0 - smoothstep(0.0, 13.0, shore)) * smoothstep(0.3, 0.8, cells * 0.7 + lap * 0.5) + (1.0 - smoothstep(0.0, 2.6, shore)) * 0.8;
          float foam = clamp(max(cap * near, lace), 0.0, 1.0) * mix(1.0, 0.42, uNight); c = mix(c, mix(uSunCol, skyCol(vec3(0.0, 0.7, -0.7)), 0.35) * 0.98 + 0.05, foam * 0.88);
          // plankton lit by its own fright, along the crests
          if (uPlank > 0.0) c += vec3(0.1, 0.75, 0.95) * uPlank * (pow(max(cells, 0.0), 3.0) * smoothstep(0.5, 1.4, crest + (r2.b - 0.4)) * 0.5 * near + (1.0 - smoothstep(0.0, 9.0, shore)) * 0.35);
          // the Lighthouse's beam where it lies on the water
          c += vec3(1.0, 0.93, 0.74) * uBeam.z * exp(-pow((p.x - uBeam.x) / uBeam.y, 2.0)) * (0.16 + 0.5 * pow(max(n.x * 0.6 + 0.4, 0.0), 2.0));
          c += uFlash * vec3(0.24, 0.26, 0.38) * (0.4 + fres);
          // --- haze: the air takes the colour of the sky just above the horizon
          float hz = 1.0 - exp(-pow(max(dist - uHaze.x, 0.0) / uHaze.y, 0.9) * 1.7); hz = max(hz, smoothstep(9000.0, 26000.0, dist));
          c = mix(c, skyCol(normalize(vec3(-V.x, 0.012, -V.z))), clamp(hz, 0.0, 1.0));
          gl_FragColor = vec4(max(c, 0.0), 1.0);
          #include <colorspace_fragment>
        }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -5;
  }
  update(o: SeaFrame, cam: THREE.PerspectiveCamera) {
    this.u.uT.value = o.t; (this.u.uCam.value as THREE.Vector3).copy(o.cam); this.u.uFlash.value = o.flash ?? 0;
    this.u.uSpan.value = Math.min(1.5, Math.atan(Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect) * 1.12 + 0.03); this.u.uNear.value = Math.max(4, (o.cam.y - this.level) * 0.75);
  }
}

// ---------------------------------------------------------------- clouds
/** cells of the baked atlas (tools/assets/bake_clouds.cjs): four heaps, two towers, two wisps */
const HEAPS = [0, 1, 2, 3], TOWERS = [4, 5], WISPS = [6, 7];
let atlas: THREE.Texture | null = null;
const cloudAtlas = () => { if (!atlas) { atlas = new THREE.TextureLoader().load(cloudsT); atlas.colorSpace = THREE.NoColorSpace; atlas.anisotropy = 4; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; } return atlas; };
export interface Puff { x: number; y: number; z: number; w: number; cell: number; flip: boolean; a: number; /** 0: a real place in the world; 1: hung in the sky at a height above the horizon */ far: number; dark?: number }

/** Every cloud in the scene as one draw: billboards that carry baked light, painted with this sky's sun and shade. */
export class Clouds {
  readonly mesh: THREE.Mesh; readonly u: U;
  /** `fixed`: these belong to one place (a storm front) and do not wrap round the camera; `lift` holds them at the top of the view */
  constructor(L: AirLook, puffs: Puff[], fixed = false) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 0.5); g.index = q.index; g.setAttribute('position', q.getAttribute('position')); g.setAttribute('uv', q.getAttribute('uv'));
    const list = [...puffs].sort((a, b) => a.z - b.z), n = list.length, at = new Float32Array(n * 4), k = new Float32Array(n * 4);
    list.forEach((c, i) => { at.set([c.x, c.y, c.z, c.w * (c.flip ? -1 : 1)], i * 4); k.set([c.cell, c.a, c.far, c.dark ?? 0], i * 4); });
    g.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 4)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(k, 4)); g.instanceCount = n;
    this.u = { ...skyUniforms(L), uAtlas: { value: cloudAtlas() }, uCam: { value: new THREE.Vector3() }, uLit: { value: hexCol(L.cloud.sun) }, uShade: { value: hexCol(L.cloud.shade) }, uSunCol: { value: hexCol(L.sunCol) }, uT: { value: 0 }, uHaze: { value: new THREE.Vector2(...L.haze) }, uAlpha: { value: L.cloud.alpha }, uFlash: { value: 0 }, uLift: { value: 0 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, defines: fixed ? { FIXED: 1 } : {},
      vertexShader: `attribute vec4 aAt, aK; uniform vec3 uCam; uniform float uT, uLift; varying vec2 vU; varying vec3 vK, vW; varying float vD;
        void main(){
          float w = abs(aAt.w), depth = uCam.z - aAt.z, span = max(900.0, depth * 1.9 + w * 2.0), drift = uT * (1.5 + aK.x * 0.3) * (aK.z > 0.5 ? 3.0 : 1.0);
          #ifdef FIXED
          float x = aAt.x + sin(uT * 0.3 + aAt.x) * 2.0, y = aAt.y + uLift;
          #else
          float x = aAt.x + drift; x += span * floor((uCam.x - x) / span + 0.5); // each cloud wraps round the camera, always out of sight
          float y = aK.z > 0.5 ? uCam.y + aAt.y * depth : aAt.y;
          #endif
          vec3 c = vec3(x, y + sin(uT * 0.2 + aAt.x) * w * 0.004, aAt.z); vec3 p = c + vec3(position.x * w, (position.y + 0.18) * w, 0.0); vW = p; vD = depth; vK = vec3(aK.y, aK.w, aK.z);
          vec2 u = aAt.w < 0.0 ? vec2(1.0 - uv.x, uv.y) : uv; vU = (vec2(mod(aK.x, 2.0), 3.0 - floor(aK.x / 2.0)) + clamp(u, 0.004, 0.996)) * vec2(0.5, 0.25);
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `uniform sampler2D uAtlas; uniform vec3 uCam, uLit, uShade, uSunCol; uniform vec2 uHaze; uniform float uAlpha, uFlash; varying vec2 vU; varying vec3 vK, vW; varying float vD; ${SKY_GLSL}
        void main(){
          vec4 t = texture2D(uAtlas, vU); float a = t.a * vK.x * uAlpha; if (a < 0.004) discard;
          vec3 d = normalize(vW - uCam); float s = max(dot(d, uSun), 0.0);
          vec3 c = mix(uShade * (0.5 + 0.6 * t.g), uLit, clamp(t.r * 1.05, 0.0, 1.0)); c = mix(c, c * vec3(0.42, 0.42, 0.52), vK.y);
          c += uSunCol * pow(s, 18.0) * ((1.0 - t.a) * 0.9 + t.b * 0.25) * (1.0 - vK.y * 0.7); // the bright rim round the sun
          c += uFlash * vec3(0.55, 0.55, 0.75) * (0.3 + t.g) * vK.y;
          float hz = 1.0 - exp(-pow(max(vD - uHaze.x, 0.0) / uHaze.y, 0.9) * 1.1); hz = max(hz * 0.85, vK.z * smoothstep(0.11, 0.0, d.y) * 0.9); // sunk in the haze low down
          c = mix(c, skyCol(vec3(d.x, max(d.y, 0.01), d.z)), clamp(hz, 0.0, 1.0)); a *= mix(1.0, smoothstep(-0.004, 0.012, d.y), vK.z);
          gl_FragColor = vec4(c, a);
          #include <colorspace_fragment>
        }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = -2;
  }
  update(t: number, cam: THREE.Vector3, flash = 0, lift = 0) { this.u.uT.value = t; this.u.uLift.value = lift; (this.u.uCam.value as THREE.Vector3).copy(cam); this.u.uFlash.value = flash; }
}

/** The usual sky: heaps standing on the horizon, wisps above them, and a few clouds close enough to fly past. */
export function skyPuffs(L: AirLook, seed: number): Puff[] {
  const R = mulberry32(seed), out: Puff[] = [], pick = (a: number[]) => a[Math.floor(R() * a.length)];
  for (let i = 0; i < L.cloud.far; i++) { const u = (i + R()) / L.cloud.far, z = -9000 + u * 7600, big = R(), w = -z * (0.16 + big * 0.3); out.push({ x: R() * 30000, y: 0.012 + R() * R() * 0.2 + (i % 5 === 0 ? 0.12 : 0), z, w, cell: i % 5 === 0 ? pick(TOWERS) : pick(HEAPS), flip: R() < 0.5, a: 0.95, far: 1, dark: L.night * 0.3 }); }
  for (let i = 0; i < 7; i++) out.push({ x: R() * 30000, y: 0.2 + R() * 0.16, z: -8000 + i * 500, w: 3200 + R() * 2600, cell: pick(WISPS), flip: R() < 0.5, a: 0.5, far: 1 });
  for (let i = 0; i < L.cloud.mid; i++) { const z = -150 - (i / L.cloud.mid) * 900 - R() * 90; out.push({ x: R() * 6000, y: 95 + R() * 190 + -z * 0.05, z, w: 110 + R() * 170, cell: pick(HEAPS), flip: R() < 0.5, a: 0.95, far: 0 }); }
  // mist lying on the water
  for (let i = 0; i < L.cloud.low; i++) out.push({ x: R() * 6000, y: 4 + R() * 14, z: -90 - R() * 900, w: 240 + R() * 260, cell: pick(WISPS), flip: R() < 0.5, a: 0.55, far: 0 });
  return out;
}
