// The picture (docs/iron-tide-combat.md, section 12.1): the battle is drawn in real light into a half-float target with four
// samples a pixel, then one pass turns that light into a picture: exposure, bloom, tone curve, grade, a little sharpening,
// vignette and dither. Three small helpers feed it: a quarter-size copy whose smaller levels are the bloom (and, in alpha, how
// bright the view is), a single pixel that
// remembers the exposure from frame to frame, and (Medium and High) a half-size picture of how closed-in every spot is.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

export type Curve = 'aces' | 'agx';
const V = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
/** light brighter than this blooms: flashes, fire, tracers, the sun on metal. Clouds and pale walls stay under it */
export const BLOOM_FROM = 1.7;

const quarter = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: V, fragmentShader: `
uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
void main(){ vec3 sum = vec3(0.0); float lum = 0.0;
  for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 0 || i == 2 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0); vec3 c = min(texture2D(t, vUv + o * px).rgb, vec3(24.0)); if (!(dot(c, vec3(1.0)) >= 0.0)) c = vec3(0.0);
    float m = max(c.r, max(c.g, c.b)); sum += c * max(0.0, m - ${BLOOM_FROM.toFixed(2)}) / max(m, 0.001); lum += log2(0.004 + dot(c, vec3(0.2126, 0.7152, 0.0722))); }
  gl_FragColor = vec4(sum * 0.25, lum * 0.25); }` });
/** the eye: opens slowly to a dark wood, and never far; the ground in the middle of the view counts, the sky hardly does */
const eye = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { t: { value: null }, was: { value: null }, dt: { value: 0 }, first: { value: 1 }, key: { value: 0.2 } }, vertexShader: V, fragmentShader: `
uniform sampler2D t; uniform sampler2D was; uniform float dt; uniform float first; uniform float key;
void main(){ float l = 0.0, w = 0.0; for (int j = 0; j < 4; j++) for (int i = 0; i < 5; i++) { vec2 p = vec2(0.14 + float(i) * 0.18, 0.1 + float(j) * 0.17); float k = 1.0 - 0.6 * abs(p.x - 0.5); l += min(textureLod(t, p, 5.0).a, 0.3) * k; w += k; }
  float want = clamp(pow(key / exp2(l / w), 0.4), 0.8, 1.45), old = texture2D(was, vec2(0.5)).r; float rate = want > old ? 1.0 : 2.2;
  gl_FragColor = vec4(first > 0.5 ? want : mix(old, want, 1.0 - exp(-dt * rate))); }` });
const final = (curve: Curve) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, defines: curve === 'agx' ? { AGX: '' } : {}, vertexShader: V,
  uniforms: { t: { value: null }, q: { value: null }, ex: { value: null }, px: { value: new THREE.Vector2() }, qpx: { value: new THREE.Vector2() }, gain: { value: 1 }, dip: { value: 1 }, bloom: { value: 0.55 }, sharp: { value: 0.22 }, vig: { value: 0.16 }, seed: { value: 0 }, warm: { value: new THREE.Vector3(1.035, 1.0, 0.955) }, cool: { value: new THREE.Vector3(0.93, 0.985, 1.08) }, sat: { value: 1 }, con: { value: 1.06 }, ao: { value: null }, apx: { value: new THREE.Vector2() }, aoK: { value: 0 }, sun: { value: new THREE.Vector4() }, sunC: { value: new THREE.Color() } }, fragmentShader: `
uniform sampler2D t; uniform sampler2D q; uniform sampler2D ex; uniform vec2 px; uniform vec2 qpx; uniform float gain; uniform float dip; uniform float bloom; uniform float sharp; uniform float vig; uniform float seed; uniform vec3 warm; uniform vec3 cool; uniform float sat; uniform float con; uniform sampler2D ao; uniform vec2 apx; uniform float aoK; uniform vec4 sun; uniform vec3 sunC; varying vec2 vUv;
const vec3 LUM = vec3(0.2126, 0.7152, 0.0722);
vec3 tent(float lod){ vec2 o = qpx * exp2(lod) * 0.75; return (textureLod(q, vUv + o, lod).rgb + textureLod(q, vUv - o, lod).rgb + textureLod(q, vUv + vec2(o.x, -o.y), lod).rgb + textureLod(q, vUv + vec2(-o.x, o.y), lod).rgb) * 0.25; }
#ifdef AGX
vec3 agxC(vec3 x){ vec3 a = x * x, b = a * a; return 15.5 * b * a - 40.14 * b * x + 31.96 * b - 6.868 * a * x + 0.4298 * a + 0.1191 * x - 0.00232; }
vec3 curve(vec3 c){
  const mat3 A = mat3(0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104);
  const mat3 B = mat3(1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116);
  c = A * max(c, vec3(1e-10)); c = clamp((log2(c) + 12.47393) / 16.5, 0.0, 1.0); c = agxC(c);
  float l = dot(c, LUM); c = pow(max(c, 0.0), vec3(1.28)); l = dot(c, LUM); c = l + 1.32 * (c - l); // the "punchy" look: AgX alone is a flat negative
  return pow(max(B * c, 0.0), vec3(2.2)); }
#else
vec3 curve(vec3 c){ // Stephen Hill's fit of ACES, as three.js draws it
  const mat3 A = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), B = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  c = A * (c / 0.6); c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(B * c, 0.0, 1.0); }
#endif
float grain(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main(){
  vec3 c = texture2D(t, vUv).rgb; vec3 n = texture2D(t, vUv + vec2(0.0, px.y)).rgb, s = texture2D(t, vUv - vec2(0.0, px.y)).rgb, e = texture2D(t, vUv + vec2(px.x, 0.0)).rgb, w = texture2D(t, vUv - vec2(px.x, 0.0)).rgb;
  // sharpen, by brightness only and never past what the neighbours show, so no edge grows a halo
  float lc = dot(c, LUM), ln = dot(n, LUM), ls = dot(s, LUM), le = dot(e, LUM), lw = dot(w, LUM), lo = min(lc, min(min(ln, ls), min(le, lw))), hi = max(lc, max(max(ln, ls), max(le, lw)));
  float l2 = clamp(lc + (lc * 4.0 - ln - ls - le - lw) * sharp, lo * 0.85, hi * 1.12); c = max(c * (l2 / max(lc, 1e-4)), 0.0);
  if (aoK > 0.0) { // the closed-in light, smoothed over its neighbours at the same distance; less of it through haze, none on fire
    vec2 m = texture2D(ao, vUv).rg; float s = m.x, w = 1.0; for (int i = 0; i < 8; i++) { float t = float(i) * 2.39996 + 0.5; vec2 o = texture2D(ao, vUv + vec2(cos(t), sin(t)) * apx * (0.9 + float(i) * 0.24)).rg; float k = max(0.0, 1.0 - abs(o.y - m.y) / (0.25 + m.y * 0.02)); s += o.x * k; w += k; }
    c *= mix(1.0, s / w, aoK * smoothstep(170.0, 40.0, m.y) * (1.0 - smoothstep(1.0, 2.2, lc))); }
  c += (tent(0.0) * 0.34 + tent(1.0) * 0.26 + tent(2.0) * 0.2 + tent(3.0) * 0.12 + tent(4.0) * 0.08) * bloom;
  if (sun.z > 0.0) { // shafts: how much open sky lies between this spot and the sun, twelve looks, scattered so no steps show; most of it right round the sun
    vec2 to = sun.xy - vUv; float off = length(to * vec2(sun.w, 1.0)), sum = 0.0, j = grain(gl_FragCoord.xy); vec2 st = to * min(1.0, 0.62 / max(off, 0.001)) / 12.0;
    for (int i = 0; i < 12; i++) { vec2 p = vUv + st * (float(i) + j); sum += (p.y > 1.0 ? 1.0 : smoothstep(1200.0, 4200.0, texture2D(ao, p).g)) * (1.0 - float(i) * 0.05); }
    float here = smoothstep(1200.0, 4200.0, texture2D(ao, vUv).g); c += sunC * (sum / 8.7) * sun.z * smoothstep(1.05, 0.0, off) * mix(1.0, 0.35, here); }
  vec2 d = vUv - 0.5; c *= gain * dip * texture2D(ex, vec2(0.5)).r * (1.0 - vig * smoothstep(0.12, 0.62, dot(d, d) * 1.35));
  c = curve(c);
  // the grade: warm sun, cool shade; greens and browns pulled toward neutral, so fire and tracers own the colour
  float l = dot(c, LUM); c *= mix(cool, warm, smoothstep(0.02, 0.42, l)); c = mix(vec3(l), c, sat); c = pow(max(c, 0.0), vec3(con)) * 1.02;
  c = mix(12.92 * c, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
  gl_FragColor = vec4(c + (grain(gl_FragCoord.xy + seed) - 0.5) / 255.0, 1.0); }` });

/** how closed-in each spot is: ten looks round it within a metre or so, from the depth alone. Red: the light left; green: how far it is */
const crease = () => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: { z: { value: null }, px: { value: new THREE.Vector2() }, inv: { value: new THREE.Vector4() }, reach: { value: 1.25 } }, vertexShader: V, fragmentShader: `
uniform highp sampler2D z; uniform vec2 px; uniform vec4 inv; uniform float reach; varying vec2 vUv; // inv: tan of half the view (x, y), near, far
float far(vec2 p){ float d = texture2D(z, p).x; return inv.z * inv.w / (inv.w - d * (inv.w - inv.z)); }
vec3 at(vec2 p){ float d = far(p); return vec3((p * 2.0 - 1.0) * inv.xy * d, -d); }
void main(){ vec3 P = at(vUv); float d = -P.z; if (d > 170.0) { gl_FragColor = vec4(1.0, d, 0.0, 1.0); return; }
  vec3 r = at(vUv + vec2(px.x, 0.0)) - P, l = P - at(vUv - vec2(px.x, 0.0)), u = at(vUv + vec2(0.0, px.y)) - P, b = P - at(vUv - vec2(0.0, px.y));
  vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b)); float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853, sum = 0.0; vec2 rad = min(vec2(reach / d) / inv.xy * 0.5, vec2(0.12));
  for (int i = 0; i < 10; i++) { float k = (float(i) + 0.5) / 10.0, t = float(i) * 2.39996 + a; vec3 q = at(vUv + vec2(cos(t), sin(t)) * rad * sqrt(k)) - P; float dd = dot(q, q); sum += max(0.0, dot(q, n) - 0.03 - d * 0.0016) / (dd + 0.06) * smoothstep(reach * reach * 2.2, reach * reach * 0.6, dd); }
  gl_FragColor = vec4(pow(max(0.0, 1.0 - sum * 0.17 * reach), 1.3), d, 0.0, 1.0); }` });

export class Picture {
  private main: THREE.WebGLRenderTarget | null = null; private q: THREE.WebGLRenderTarget | null = null; private ex: THREE.WebGLRenderTarget[] = []; private ao: THREE.WebGLRenderTarget | null = null; private mA: THREE.ShaderMaterial | null = null;
  private mQ = quarter(); private mE = eye(); private mF: THREE.ShaderMaterial; private quad = new FullScreenQuad(); private first = 1; private hurt = 0; private size = new THREE.Vector2();
  /** how strong the closed-in shading is, 0..1 */
  aoK = 0.8;
  /** High only: the sun (a direction), its colour, and how strongly its light stands in the air */
  shafts: { dir: THREE.Vector3; k: number } | null = null; private sp = new THREE.Vector3(); private high: boolean;
  /** 0, 1 or 2 steps down on a machine that cannot keep up: no edge smoothing, then no closed-in shading */ ease = 0; private drawn = 0; private samples: number;
  /** what the last frame's scene cost */
  readonly cost = { calls: 0, triangles: 0 };
  constructor(quality: 'low' | 'medium' | 'high', curve: Curve = 'agx') { this.high = quality === 'high'; this.samples = quality === 'high' ? 4 : 2; this.mF = final(curve); this.mF.uniforms.gain.value = 1.32; if (quality === 'low') this.mF.uniforms.sharp.value = 0.3; else this.mA = crease(); }
  setCurve(c: Curve) { this.mF.dispose(); const u = this.mF.uniforms; this.mF = final(c); for (const k in u) this.mF.uniforms[k].value = u[k].value; }
  get look() { return this.mF.uniforms; }
  /** a big blast: the view dips by about a seventh for a fifth of a second */
  blast(k = 1) { this.hurt = Math.max(this.hurt, Math.min(1, k)); }
  private fit(R: THREE.WebGLRenderer) {
    R.getDrawingBufferSize(this.size); const { x: w, y: h } = this.size; if (this.main && this.main.width === w && this.main.height === h && this.drawn === this.ease) return; this.drawn = this.ease;
    this.main?.dispose(); this.q?.dispose(); const half = { type: THREE.HalfFloatType, colorSpace: THREE.LinearSRGBColorSpace } as const;
    this.main = new THREE.WebGLRenderTarget(w, h, { ...half, samples: this.ease ? 0 : this.samples, generateMipmaps: false, minFilter: THREE.LinearFilter });
    if (this.mA) { this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); this.ao?.dispose(); this.ao = new THREE.WebGLRenderTarget(Math.max(1, w >> 1), Math.max(1, h >> 1), { ...half, depthBuffer: false }); }
    this.q = new THREE.WebGLRenderTarget(Math.max(1, w >> 2), Math.max(1, h >> 2), { ...half, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    if (!this.ex.length) this.ex = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { ...half, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
    this.first = 1;
  }
  private pass(R: THREE.WebGLRenderer, m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) { this.quad.material = m; R.setRenderTarget(to); this.quad.render(R); }
  /**
   * Behind the loading card: every shader built for the picture it will really be drawn into (built for the bare screen they are
   * different shaders, and all of them were being built again on the first frame), then one frame drawn, so the textures are on the
   * graphics card too. `extra` things are ones that only turn up later; they are kept, because a shader goes when its last user does.
   */
  async prepare(R: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, extra: THREE.Object3D[] = [], draw = () => this.render(R, scene, cam, 0.016)) {
    this.fit(R); const culled: THREE.Object3D[] = []; if (extra.length) scene.add(...extra);
    try {
      R.setRenderTarget(this.main); const done = R.compileAsync(scene, cam); R.setRenderTarget(null); await done;
      scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; culled.push(o); } }); draw(); this.first = 1;
    } finally { R.setRenderTarget(null); for (const o of culled) o.frustumCulled = true; if (extra.length) scene.remove(...extra); }
  }
  render(R: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, dt: number) {
    this.fit(R); const M = this.main!, Q = this.q!, [a, b] = this.ex, i = R.info.render;
    const I = R.info; I.autoReset = false; I.reset(); R.setRenderTarget(M); R.render(scene, cam); this.cost.calls = i.calls; this.cost.triangles = i.triangles; I.autoReset = true; // (three.js leaves the shadow maps out unless told)
    this.mQ.uniforms.t.value = M.texture; this.mQ.uniforms.px.value.set(1 / M.width, 1 / M.height); this.pass(R, this.mQ, Q);
    if (this.ease > 1) { this.mF.uniforms.aoK.value = 0; this.mF.uniforms.sun.value.z = 0; } else if (this.mA && this.ao) { const U = this.mA.uniforms, p = cam as THREE.PerspectiveCamera, ty = Math.tan((p.fov * Math.PI) / 360); U.z.value = M.depthTexture; U.px.value.set(1 / this.ao.width, 1 / this.ao.height); U.inv.value.set(ty * p.aspect, ty, p.near, p.far); this.pass(R, this.mA, this.ao); const G = this.mF.uniforms; G.ao.value = this.ao.texture; G.apx.value.copy(U.px.value); G.aoK.value = this.aoK;
      const s = this.shafts; let k = 0; if (s && this.high) { const v = this.sp.copy(s.dir).multiplyScalar(1000).add(p.position); const f = this.sp.clone().sub(p.position).normalize().dot(p.getWorldDirection(new THREE.Vector3())); v.project(p); if (f > 0.15) { const out = Math.max(Math.abs(v.x), Math.abs(v.y)); k = s.k * Math.max(0, Math.min(1, (1.9 - out) / 0.7)); G.sun.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, k, p.aspect); } } if (!k) G.sun.value.z = 0; }
    const E = this.mE.uniforms; E.t.value = Q.texture; E.was.value = a.texture; E.dt.value = Math.min(dt, 0.1); E.first.value = this.first; this.pass(R, this.mE, b); this.first = 0; this.ex = [b, a];
    this.hurt = Math.max(0, this.hurt - dt / 0.2); const F = this.mF.uniforms; F.t.value = M.texture; F.q.value = Q.texture; F.ex.value = b.texture; F.px.value.set(1 / M.width, 1 / M.height); F.qpx.value.set(1 / Q.width, 1 / Q.height); F.dip.value = 1 - 0.15 * Math.sin(Math.min(1, this.hurt * 1.4) * Math.PI / 2); F.seed.value = (F.seed.value + 7.13) % 61;
    this.pass(R, this.mF, null);
  }
  /** the exposure now (tests only: it waits for the graphics card) */
  exposure(R: THREE.WebGLRenderer) { const o = new Uint16Array(4); R.readRenderTargetPixels(this.ex[0], 0, 0, 1, 1, o); return THREE.DataUtils.fromHalfFloat(o[0]); }
  dispose() { this.main?.depthTexture?.dispose(); this.ao?.dispose(); this.mA?.dispose(); this.main?.dispose(); this.q?.dispose(); for (const e of this.ex) e.dispose(); for (const m of [this.mQ, this.mE, this.mF]) m.dispose(); this.quad.dispose(); this.main = this.q = null; }
}
