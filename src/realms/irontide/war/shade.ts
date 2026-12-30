// What makes things sit in the world (docs/iron-tide-combat.md, section 12.2).
//  Sun      one sun, three shadow maps: sharp ones round you, wide ones to the horizon, each moved by whole texels so no edge
//           crawls. Three.js would light everything three times for that, so one shader chunk is taught that three shadowed suns
//           are one sun; no material needs to know. The shadows of the clouds drift over the valley in the same place.
//  Contact  the dark under a hull and its tracks, laid on the ground, one draw for every tank near you, at every quality.
//  bakeShade  the dark under trees and along walls, stored in the land map's spare channel, free while playing.
import * as THREE from 'three';
import { SIZE, HALF, heightAt, type Terrain } from './terrain';
import { groundAt, ROAD } from './ground';

const DEEP = 1000, NEAR = 60, FAR = 1960;
let patched = false;
/** no other scene here has three shadowed suns, so the rest of the game keeps three.js's own shading */
function patch() {
  if (patched) return; patched = true; const C = THREE.ShaderChunk as Record<string, string>;
  C.shadowmap_pars_fragment += `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
// the spare numbers of the three lights: how strong cloud shade is, how wide the maps are, and how far the clouds have drifted
float sunIgn(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
float sunHash(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float sunNoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sunHash(i), sunHash(i + vec2(1, 0)), f.x), mix(sunHash(i + vec2(0, 1)), sunHash(i + vec2(1, 1)), f.x), f.y); }
bool sunIn(vec3 c, float m){ return all(greaterThan(c.xy, vec2(m))) && all(lessThan(c.xy, vec2(1.0 - m))) && c.z < 1.0; }
/** ten taps on a turned spiral, r wide (in the map's own units) */
float sunDisc(sampler2D m, vec3 c, float r, float a){ float s = 0.0; for (int i = 0; i < 10; i++) { float k = float(i) + 0.5, t = k * 2.39996 + a; s += texture2DCompare(m, c.xy + vec2(cos(t), sin(t)) * sqrt(k / 10.0) * r, c.z); } return s * 0.1; }
/** how far behind its caster this point is, metres: the farther, the softer the edge */
float sunGap(sampler2D m, vec3 c, float r, float a){ float s = 0.0, n = 0.0; for (int i = 0; i < 4; i++) { float t = float(i) * 1.5708 + a, d = unpackRGBAToDepth(texture2D(m, c.xy + vec2(cos(t), sin(t)) * r)); if (d < c.z) { s += c.z - d; n += 1.0; } } return n > 0.0 ? s / n * ${(FAR - NEAR).toFixed(1)} : 0.0; }
float sunShade(){
  float ign = sunIgn(gl_FragCoord.xy), a = ign * 6.2831853, s = 1.0; vec3 c0 = vDirectionalShadowCoord[0].xyz, c1 = vDirectionalShadowCoord[1].xyz, c2 = vDirectionalShadowCoord[2].xyz; float m = 0.012 + 0.05 * ign;
  c0.z += directionalLightShadows[0].shadowBias; c1.z += directionalLightShadows[1].shadowBias; c2.z += directionalLightShadows[2].shadowBias;
  if (sunIn(c0, m)) { float px = 1.0 / directionalLightShadows[0].shadowMapSize.x, w = directionalLightShadows[1].shadowIntensity, g = sunGap(directionalShadowMap[0], c0, 6.0 * px, a); s = sunDisc(directionalShadowMap[0], c0, clamp((0.02 + g * 0.022) / w, 1.3 * px, 9.0 * px), a); }
  else if (sunIn(c1, m)) s = sunDisc(directionalShadowMap[1], c1, 1.7 / directionalLightShadows[1].shadowMapSize.x, a);
  else if (sunIn(c2, m)) s = sunDisc(directionalShadowMap[2], c2, 1.5 / directionalLightShadows[2].shadowMapSize.x, a);
  vec2 q = (c2.xy * directionalLightShadows[2].shadowIntensity + vec2(directionalLightShadows[0].shadowRadius, directionalLightShadows[1].shadowRadius)) / 260.0;
  float cl = sunNoise(q) * 0.62 + sunNoise(q * 2.3 + 7.0) * 0.26 + sunNoise(q * 5.1 + 3.0) * 0.12; return s * (1.0 - directionalLightShadows[0].shadowIntensity * smoothstep(0.5, 0.68, cl));
}
#endif
`;
  const at = '#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )', src = C.lights_fragment_begin; if (!src.includes(at)) throw new Error('three.js moved its sun: see shade.ts');
  C.lights_fragment_begin = src.replace(at, `#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3 && defined( RE_Direct )
  { getDirectionalLightInfo( directionalLights[ 0 ], directLight ); if ( receiveShadow ) directLight.color *= sunShade(); RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }
#elif ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`);
}

const v = new THREE.Vector3(), c = new THREE.Vector3(), f = new THREE.Vector3();
export class Sun {
  readonly lights: THREE.DirectionalLight[] = []; private dir: THREE.Vector3; private x = new THREE.Vector3(); private y = new THREE.Vector3(); private n = 0; private drift = 0; private at2 = new THREE.Vector2(); private wide = [0, 0, 0]; private bands: number;
  constructor(scene: THREE.Scene, to: [number, number, number], color: number, intensity: number, quality: 'low' | 'medium' | 'high', private clouds: number) {
    patch(); this.dir = new THREE.Vector3(...to).normalize(); this.bands = quality === 'low' ? 1 : 3; const size = quality === 'low' ? [1024] : quality === 'high' ? [2048, 2048, 2048] : [1024, 1024, 1024];
    // the light's own sideways and upward directions, as its camera will have them
    const m = new THREE.Matrix4().lookAt(this.dir, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); this.x.setFromMatrixColumn(m, 0); this.y.setFromMatrixColumn(m, 1);
    for (let i = 0; i < this.bands; i++) {
      const l = new THREE.DirectionalLight(color, i ? 0 : intensity), s = l.shadow; l.castShadow = true; s.mapSize.set(size[i], size[i]); s.camera.near = NEAR; s.camera.far = FAR; s.bias = [-0.00006, -0.00014, -0.0005][i]; s.normalBias = [0.05, 0.16, 0.7][i]; if (this.bands === 1) { s.normalBias = 0.12; s.radius = 1.6; }
      scene.add(l, l.target); this.lights.push(l);
    }
  }
  private place(i: number, half: number) {
    const l = this.lights[i], cam = l.shadow.camera, px = (half * 2) / l.shadow.mapSize.x; if (this.wide[i] !== half) { this.wide[i] = half; cam.left = cam.bottom = -half; cam.right = cam.top = half; cam.updateProjectionMatrix(); }
    const a = Math.round(c.dot(this.x) / px) * px, b = Math.round(c.dot(this.y) / px) * px, d = c.dot(this.dir); c.copy(this.x).multiplyScalar(a).addScaledVector(this.y, b).addScaledVector(this.dir, d);
    l.target.position.copy(c); l.position.copy(c).addScaledVector(this.dir, DEEP); l.updateMatrixWorld(); l.target.updateMatrixWorld(); return [a - half, b - half];
  }
  /** 0, 1 or 2 steps down on a machine that cannot keep up: the middle and far maps are drawn less often */ ease = 0;
  /** what the eye looks at decides where the maps go: near on the tank, middle ahead of it, far over the valley */
  update(dt: number, cam: THREE.Camera, focus: THREE.Vector3, floor: number) {
    cam.getWorldDirection(f); f.y = 0; f.normalize(); const up = Math.max(0, cam.position.y - floor), step = (h: number) => Math.ceil(h / 40) * 40, L = this.lights;
    if (this.bands === 1) { c.copy(focus).addScaledVector(f, 24); this.place(0, 62); return; }
    const by = cam.position.distanceTo(focus) < 60; c.copy(by ? focus : cam.position).addScaledVector(f, by ? 12 : 26); this.place(0, 36);
    c.copy(cam.position).addScaledVector(f, 90 + up * 0.8); c.y = floor; const mid = L[1].shadow; mid.autoUpdate = !this.ease; if (!this.ease || this.n % (this.ease * 2) === 0) { this.place(1, up > 60 ? step(130 + up * 0.7) : 130); mid.needsUpdate = true; }
    // the far map every fourth frame
    this.drift += dt * 9; const far = L[2].shadow; far.autoUpdate = false; if (this.n++ % (this.ease ? 8 : 4) === 0) { c.copy(cam.position).addScaledVector(f, 420); c.y = floor; const [a, b] = this.place(2, 780); this.at2.set(a, b); far.needsUpdate = true; }
    // the spare numbers the shader reads (see patch)
    L[0].shadow.intensity = this.clouds; L[1].shadow.intensity = 72; far.intensity = 1560; L[0].shadow.radius = this.at2.x + this.drift; L[1].shadow.radius = this.at2.y + this.drift * 0.35;
  }
}

const NU = 6, NV = 10, MOST = 14, VERTS = (NU + 1) * (NV + 1);
/** a hull: its middle, how it lies, its size, and how high its middle rides over level ground */
export interface Foot { p: THREE.Vector3; q: THREE.Quaternion; len: number; wid: number; ride: number }
export class Contact {
  readonly mesh: THREE.Mesh; private pos: THREE.BufferAttribute; private col: THREE.BufferAttribute;
  constructor(private T: Terrain) {
    const g = new THREE.BufferGeometry(), uv: number[] = [], idx: number[] = []; for (let k = 0; k < MOST; k++) for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) { uv.push(i / NU, j / NV); if (i < NU && j < NV) { const o = k * VERTS + j * (NU + 1) + i; idx.push(o, o + NU + 1, o + 1, o + 1, o + NU + 1, o + NU + 2); } }
    this.pos = new THREE.BufferAttribute(new Float32Array(MOST * VERTS * 3), 3); this.col = new THREE.BufferAttribute(new Float32Array(MOST * VERTS), 1); this.pos.setUsage(THREE.DynamicDrawUsage); this.col.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('k', this.col); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5, vertexShader: 'attribute float k; varying float vK; varying vec2 vUv; void main(){ vK = k; vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // the patch is 1.5 times the tank: a soft pool under the belly, two darker bands where the tracks press
      fragmentShader: 'varying float vK; varying vec2 vUv; void main(){ vec2 p = abs(vUv) * 1.5; float hull = smoothstep(1.42, 0.62, p.x) * smoothstep(1.3, 0.82, p.y), tr = smoothstep(0.3, 0.05, abs(p.x - 0.8)) * smoothstep(1.06, 0.86, p.y); gl_FragColor = vec4(0.012, 0.011, 0.013, vK * max(hull * 0.62, tr * 0.86)); }' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; this.mesh.name = 'contact';
  }
  update(feet: Foot[], eye: THREE.Vector3) {
    const L = feet.map((o) => ({ o, d: o.p.distanceToSquared(eye) })).filter((q) => q.d < 260 * 260).sort((a, b) => a.d - b.d).slice(0, MOST), P = this.pos.array as Float32Array, K = this.col.array as Float32Array; let n = 0;
    for (const { o, d } of L) { const fade = 1 - Math.max(0, (Math.sqrt(d) - 180) / 80); for (let j = 0; j <= NV; j++) for (let i = 0; i <= NU; i++) {
      v.set((i / NU - 0.5) * o.wid * 1.5, 0, (j / NV - 0.5) * o.len * 1.5).applyQuaternion(o.q); const x = o.p.x + v.x, z = o.p.z + v.z, y = groundAt(this.T, x, z);
      P[n * 3] = x; P[n * 3 + 1] = y + 0.035; P[n * 3 + 2] = z; const gap = o.p.y + v.y - y; K[n++] = fade * (1 - Math.min(1, Math.max(0, (gap - o.ride - 0.2) / 1.3))); } }
    this.mesh.geometry.setDrawRange(0, L.length * NU * NV * 6); this.pos.needsUpdate = this.col.needsUpdate = true;
  }
}

/** the land map's fourth channel: 0 open ground, 255 deep shade */
export function bakeShade(M: Uint8Array, T: Terrain, trees: { x: number; z: number; s: number; type: number }[]) {
  const px = SIZE / ROAD, S = new Float32Array(ROAD * ROAD), blot = (x: number, z: number, r: number, k: number) => {
    const i0 = Math.max(0, Math.floor((x - r + HALF) / px)), i1 = Math.min(ROAD - 1, Math.ceil((x + r + HALF) / px)), j0 = Math.max(0, Math.floor((z - r + HALF) / px)), j1 = Math.min(ROAD - 1, Math.ceil((z + r + HALF) / px));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot((i + 0.5) * px - HALF - x, (j + 0.5) * px - HALF - z) / r; if (d < 1) { const o = j * ROAD + i; S[o] += (1 - S[o]) * k * (1 - d * d); } }
  };
  for (const t of trees) blot(t.x, t.z, t.s < 4 ? 1.8 : Math.max(3.2, t.s * 0.3), t.s < 4 ? 0.2 : 0.34);
  // walls: a dark foot, deeper in the lanes between two houses
  for (const w of T.villages) for (const h of w.houses) { const co = Math.cos(h.rot), si = Math.sin(h.rot), a = h.w / 2 + 2.6, b = h.d / 2 + 2.6, r = Math.hypot(a, b);
    for (let j = Math.max(0, Math.floor((h.z - r + HALF) / px)); j <= Math.min(ROAD - 1, (h.z + r + HALF) / px); j++) for (let i = Math.max(0, Math.floor((h.x - r + HALF) / px)); i <= Math.min(ROAD - 1, (h.x + r + HALF) / px); i++) {
      const dx = (i + 0.5) * px - HALF - h.x, dz = (j + 0.5) * px - HALF - h.z, e = Math.min(a - Math.abs(dx * co - dz * si), b - Math.abs(dx * si + dz * co)); if (e > 0) { const o = j * ROAD + i; S[o] += (1 - S[o]) * 0.55 * Math.min(1, e / 2.6); } } }
  // hollows: ground lower than the land round it
  const g = 7; for (let j = 0; j < ROAD; j += 2) for (let i = 0; i < ROAD; i += 2) { const x = (i + 1) * px - HALF, z = (j + 1) * px - HALF, dip = (heightAt(T, x + g, z) + heightAt(T, x - g, z) + heightAt(T, x, z + g) + heightAt(T, x, z - g)) / 4 - heightAt(T, x, z), k = Math.max(0, Math.min(0.4, dip * 0.45)); if (k > 0.02) for (const o of [j * ROAD + i, j * ROAD + i + 1, (j + 1) * ROAD + i, (j + 1) * ROAD + i + 1]) S[o] += (1 - S[o]) * k; }
  for (let i = 0; i < S.length; i++) M[i * 4 + 3] = Math.round(Math.min(1, S[i]) * 255);
}
