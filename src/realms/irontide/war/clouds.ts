// Clouds you can fly into: fair-weather heaps between 600 and 1,200 m, built from soft puffs that are lit by the mission's sun.
// They drift with the wind and come round again, so there are always some about however far you fly.
import * as THREE from 'three';
import { mulberry } from './terrain';
import { WIND } from './fx';
import type { Mood } from './moods';
import puffsUrl from '../../../assets/textures/fx/puffs.webp';

const SPAN = 5200, PUFFS = 22;
interface Heap { x: number; y: number; z: number; r: number; d: number; puffs: { x: number; y: number; z: number; s: number; c: number; q: number }[] }
export class Clouds {
  readonly mesh: THREE.Mesh; readonly heaps: Heap[] = []; private at4: THREE.InstancedBufferAttribute; private at3: THREE.InstancedBufferAttribute; private t = 0;
  constructor(seed: number, mood: Mood, quality: 'low' | 'medium' | 'high') {
    const R = mulberry(seed * 389 + 17), n = Math.round((quality === 'high' ? 24 : quality === 'medium' ? 18 : 9) * (mood.fog > 0.003 ? 0.12 : mood.fog > 0.002 ? 0.3 : 1) * (mood.glare === 0 ? 1.3 : 1));
    for (let i = 0; i < n; i++) {
      const r = 110 + R() * R() * 230, puffs = Array.from({ length: PUFFS }, (_, k) => { const a = R() * 6.283, d = Math.sqrt(R()) * r * 1.15, h = R(); return { x: Math.cos(a) * d * 1.35, y: k < 4 ? 0 : h * r * 0.62 * (1 - d / r / 1.5), z: Math.sin(a) * d, s: r * (0.40 + R() * 0.42) * (1.15 - 0.45 * d / r), c: Math.floor(R() * 4), q: R() * 6.283 }; });
      this.heaps.push({ x: (R() - 0.5) * SPAN, y: 620 + R() * 520, z: (R() - 0.5) * SPAN, r, d: 0, puffs });
    }
    const q = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = q.index; g.setAttribute('position', q.getAttribute('position')); g.setAttribute('uv', q.getAttribute('uv'));
    this.at4 = new THREE.InstancedBufferAttribute(new Float32Array(n * PUFFS * 4), 4); this.at3 = new THREE.InstancedBufferAttribute(new Float32Array(n * PUFFS * 3), 3); this.at4.setUsage(THREE.DynamicDrawUsage); this.at3.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aP', this.at4); g.setAttribute('aQ', this.at3); g.instanceCount = n * PUFFS;
    const map = new THREE.TextureLoader().load(puffsUrl); map.colorSpace = THREE.SRGBColorSpace; const lit = Math.min(1, mood.sunI / 3.4) * mood.gain, dim = mood.sunI < 1 && mood.wet < 0.5 ? 0.12 : 1;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, uSun: { value: new THREE.Vector3(...mood.sun).normalize() }, uSunC: { value: new THREE.Color(mood.sunC).multiplyScalar(0.62 * lit * dim) }, uSky: { value: new THREE.Color(mood.hemi[0]).lerp(new THREE.Color(1, 1, 1), 0.72).multiplyScalar(1.4 * mood.env * Math.min(1, mood.gain) * dim) } }]),
      vertexShader: `attribute vec4 aP; attribute vec3 aQ; uniform vec3 uSun; varying vec2 vU; varying vec2 vC; varying vec3 vS; varying vec3 vY; varying float vA; varying float vH;
#include <fog_pars_vertex>
void main(){ vec4 mvPosition = viewMatrix * vec4(aP.xyz, 1.0); float d = length(mvPosition.xyz), c = cos(aQ.x), s = sin(aQ.x); vec2 p = mat2(c, s, -s, c) * position.xy; vC = p; vS = mat3(viewMatrix) * uSun; vY = mat3(viewMatrix) * vec3(0.0, 1.0, 0.0); vH = aQ.z;
  vA = smoothstep(aP.w * 0.25, aP.w * 1.15, d) * smoothstep(5200.0, 3300.0, d); mvPosition.xy += p * aP.w; vU = (vec2(aQ.y, 1.0) + uv) / vec2(4.0, 2.0); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`, fragmentShader: `uniform sampler2D map; uniform vec3 uSunC; uniform vec3 uSky; varying vec2 vU; varying vec2 vC; varying vec3 vS; varying vec3 vY; varying float vA; varying float vH;
#include <fog_pars_fragment>
void main(){ vec4 t = texture2D(map, vU); float rr = dot(vC, vC), a = t.a * smoothstep(1.0, 0.25, rr) * vA * 0.7; if (a < 0.004) discard;
  vec3 n = normalize(vec3(vC + (t.r - 0.5) * 0.8, sqrt(max(0.0, 1.0 - rr)) + 0.35)); float sun = smoothstep(-0.7, 0.9, dot(n, vS)), up = 0.5 + 0.5 * dot(n, vY), base = smoothstep(-0.1, 0.55, vH + 0.3 * dot(vC, vY.xy));
  float edge = pow(max(0.0, -vS.z), 2.0) * (1.35 - t.a) * 1.5; gl_FragColor = vec4((0.8 + 0.2 * t.rgb) * (uSunC * (sun * mix(0.45, 1.0, base) + edge) + uSky * mix(0.80, 1.0, up * 0.5 + base * 0.5)), a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
    m.uniforms.map.value = map; this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.name = 'clouds';
  }
  /** how thick the cloud is here: 0 clear air, 1 the middle of one */
  thick(p: THREE.Vector3) { let k = 0; for (const h of this.heaps) { const dx = (p.x - h.x) / (h.r * 1.35), dy = (p.y - h.y - h.r * 0.2) / (h.r * 0.75), dz = (p.z - h.z) / h.r; k = Math.max(k, 1 - Math.sqrt(dx * dx + dy * dy + dz * dz)); } return Math.max(0, Math.min(1, k * 2.2)); }
  update(dt: number, eye: THREE.Vector3) {
    this.t += dt; for (const h of this.heaps) { h.x += WIND[0] * 2.2 * dt; h.z += WIND[1] * 2.2 * dt; h.x -= Math.round((h.x - eye.x) / SPAN) * SPAN; h.z -= Math.round((h.z - eye.z) / SPAN) * SPAN; h.d = (h.x - eye.x) ** 2 + (h.y - eye.y) ** 2 + (h.z - eye.z) ** 2; }
    this.heaps.sort((a, b) => b.d - a.d); const A = this.at4.array, Q = this.at3.array; let i = 0;
    for (const h of this.heaps) { if (h.d < 4e6) h.puffs.sort((a, b) => ((b.x + h.x - eye.x) ** 2 + (b.y + h.y - eye.y) ** 2 + (b.z + h.z - eye.z) ** 2) - ((a.x + h.x - eye.x) ** 2 + (a.y + h.y - eye.y) ** 2 + (a.z + h.z - eye.z) ** 2)); for (const p of h.puffs) { A[i * 4] = h.x + p.x; A[i * 4 + 1] = h.y + p.y; A[i * 4 + 2] = h.z + p.z; A[i * 4 + 3] = p.s; Q[i * 3] = p.q; Q[i * 3 + 1] = p.c; Q[i * 3 + 2] = p.y / h.r; i++; } }
    this.at4.needsUpdate = this.at3.needsUpdate = true;
  }
}
