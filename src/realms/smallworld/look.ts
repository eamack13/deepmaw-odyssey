// How the Small World is lit and painted. There is no up here except your own, so every surface works out its own sky: a warm sun on
// one half of the ball, dusk where it ends, lamplight in the dark. One patch, used by everything that stands on the planet.
import * as THREE from 'three';
export const PAL = { night: '#0b1230', dusk: '#3a3f8a', sea: '#4a8adf', land: '#6ac86a', lamp: '#ffe8a8', flower: '#ff5a6a', paper: '#f2e8d2', ink: '#1c1e2c' };
export const LAMPS_MAX = 10;
export const U = { uSun: { value: new THREE.Vector3(0.4, 0.8, 0.45).normalize() }, uT: { value: 0 }, uLamp: { value: Array.from({ length: LAMPS_MAX }, () => new THREE.Vector4(0, 0, 0, 0)) }, uDim: { value: 0 }, uFill: { value: 1 } };
const GL = `
uniform vec3 uSun; uniform vec4 uLamp[${LAMPS_MAX}]; uniform float uDim; uniform float uFill; varying vec3 vBall;
float dayAt(vec3 u) { return smoothstep(-0.10, 0.26, dot(u, uSun)) * (1.0 - uDim); }
vec3 skyOn(vec3 u, vec3 n) { float d = dayAt(u), k = dot(n, u) * 0.5 + 0.5, e = smoothstep(-0.34, 0.0, dot(u, uSun)) * (1.0 - smoothstep(0.0, 0.42, dot(u, uSun)));
  vec3 day = mix(vec3(0.50, 0.46, 0.40), vec3(0.62, 0.80, 1.02), k), dark = mix(vec3(0.075, 0.075, 0.17), vec3(0.17, 0.22, 0.50), k); vec3 c = mix(dark, day, d) * 1.05; return c + vec3(0.42, 0.16, 0.20) * e * (0.35 + 0.65 * k) * (1.0 - uDim); }
vec3 lampOn(vec3 p, vec3 u, vec3 n) { vec3 s = vec3(0.0); float w = 1.0 - dayAt(u) * 0.86; for (int i = 0; i < ${LAMPS_MAX}; i++) { vec4 L = uLamp[i]; if (L.w <= 0.0) continue; vec3 v = L.xyz - p; float q = length(v) / L.w; if (q < 1.0) s += (1.0 - q) * (1.0 - q) * (0.45 + 0.55 * max(0.0, dot(n, normalize(v)))) * vec3(1.0, 0.70, 0.34); } return s * w * 2.6; }
`;
const DONE = new WeakSet<THREE.Material>();
/** make a lit material live on a ball; `win`: a vertex attribute `glow` says where windows are */
export function onBall<T extends THREE.Material>(m: T, win = false): T {
  if (DONE.has(m)) return m; DONE.add(m); const was = m.onBeforeCompile, key = m.customProgramCacheKey.bind(m)();
  m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vBall;${win ? 'attribute float glow; varying float vGlow;' : ''}`).replace('#include <project_vertex>', `#include <project_vertex>\n vec4 wB = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n wB = instanceMatrix * wB;\n#endif\n vBall = (modelMatrix * wB).xyz;${win ? ' vGlow = glow;' : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${GL}${win ? 'varying float vGlow;' : ''}`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      { vec3 bU = normalize(vBall), bN = inverseTransformDirection(normal, viewMatrix); float bD = dayAt(bU); vec3 bA = diffuseColor.rgb * RECIPROCAL_PI * 3.14159;
        reflectedLight.directDiffuse *= bD; reflectedLight.directSpecular *= bD; reflectedLight.indirectDiffuse *= 0.0; reflectedLight.indirectDiffuse += bA * (skyOn(bU, bN) * 0.62 * uFill + lampOn(vBall, bU, bN)); ${win ? 'totalEmissiveRadiance += vGlow * vec3(1.0, 0.76, 0.36) * mix(1.9, 0.25, bD);' : ''} }`);
  }; m.customProgramCacheKey = () => key + '|ball' + (win ? 'w' : ''); m.needsUpdate = true; return m;
}
/** give a loaded character its own copies of its materials, living on the ball */
export function settle(o: THREE.Object3D) { const seen = new Map<THREE.Material, THREE.Material>(); o.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh || !m.material) return; const one = (x: THREE.Material) => { if (!(x as THREE.MeshStandardMaterial).isMeshStandardMaterial) return x; if (DONE.has(x)) return x; let y = seen.get(x); if (!y) { y = onBall(x); seen.set(x, y); } return y; }; m.material = Array.isArray(m.material) ? m.material.map(one) : one(m.material); }); }

/** painted things, gathered: many small shapes in one mesh, each with its own colour, and windows that light at dusk */
export class Clay {
  private p: number[] = []; private n: number[] = []; private c: number[] = []; private g: number[] = []; m = new THREE.Matrix4(); private k = new THREE.Color(); private v = new THREE.Vector3(); private nm = new THREE.Matrix3(); tris = 0;
  add(g0: THREE.BufferGeometry, col: string | THREE.Color, m?: THREE.Matrix4, glow = 0, vary = 0) {
    const g = g0.index ? g0.toNonIndexed() : g0, P = g.getAttribute('position'), Q = g.getAttribute('normal'), M = m ? this.m.clone().multiply(m) : this.m; this.nm.getNormalMatrix(M); this.k.set(col as THREE.Color);
    for (let i = 0; i < P.count; i++) { this.v.fromBufferAttribute(P, i).applyMatrix4(M); this.p.push(this.v.x, this.v.y, this.v.z); this.v.fromBufferAttribute(Q, i).applyMatrix3(this.nm).normalize(); this.n.push(this.v.x, this.v.y, this.v.z); const j = Math.floor(i / 3), w = vary ? 1 + (((j * 7919) % 97) / 97 - 0.5) * vary : 1; this.c.push(this.k.r * w, this.k.g * w, this.k.b * w); this.g.push(glow); } this.tris += P.count / 3; return this;
  }
  mesh(mat: THREE.Material, shadow = true) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('glow', new THREE.Float32BufferAttribute(this.g, 1)); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
export const T = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
let clay: THREE.MeshLambertMaterial | null = null;
export const clayMat = () => (clay ??= onBall(new THREE.MeshLambertMaterial({ vertexColors: true }), true));

// ---------------------------------------------------------------- sky and sea
export function skyDome() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uSun: U.uSun, uDim: U.uDim, uT: U.uT, uUp: { value: new THREE.Vector3(0, 1, 0) }, uDip: { value: 0 }, uHigh: { value: 0 }, uMoon: { value: new THREE.Vector3(-0.6, 0.2, -0.7).normalize() } },
    vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform vec3 uSun, uUp, uMoon; uniform float uDim, uDip, uHigh, uT;
    float h13(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
    void main() { vec3 d = normalize(vD); float e = asin(clamp(dot(d, uUp), -1.0, 1.0)) + uDip, k = clamp(e / 1.35, 0.0, 1.0), s = dot(uUp, uSun), day = smoothstep(-0.16, 0.32, s) * (1.0 - uDim), dusk = smoothstep(-0.42, -0.02, s) * (1.0 - smoothstep(0.05, 0.62, s)), near = pow(max(0.0, dot(d, uSun)), 3.0);
      vec3 nite = mix(vec3(0.060, 0.085, 0.235), vec3(0.010, 0.014, 0.055), pow(k, 0.6)), dayc = mix(vec3(0.46, 0.77, 0.98), vec3(0.05, 0.23, 0.74), pow(k, 0.6)); dayc = mix(dayc, vec3(0.05, 0.10, 0.34), uHigh * 0.55 * smoothstep(0.02, 0.4, k)); vec3 c = mix(nite, dayc, day);
      vec3 du = mix(vec3(1.0, 0.50, 0.30), vec3(0.24, 0.17, 0.46), smoothstep(0.0, 0.42, k)); c = mix(c, du, dusk * (0.30 + 0.62 * near) * (1.0 - smoothstep(0.1, 0.9, k)) * (1.0 - uDim * 0.7));
      vec3 q = d * 72.0, id = floor(q); float r = h13(id); vec3 o = fract(q) - 0.5; float st = smoothstep(0.22, 0.0, length(o - (vec3(h13(id + 3.0), h13(id + 7.0), h13(id + 11.0)) - 0.5) * 0.5)) * step(0.952, r) * (0.45 + 0.55 * sin(uT * (1.0 + r * 2.0) + r * 90.0) * 0.4 + 0.3); c += st * mix(vec3(1.0, 0.93, 0.78), vec3(0.75, 0.85, 1.0), h13(id + 1.0)) * (1.0 - day * 0.93) * smoothstep(-0.02, 0.16, e) * 1.25;
      float a = acos(clamp(dot(d, uSun), -1.0, 1.0)); c += vec3(1.0, 0.86, 0.60) * (smoothstep(0.058, 0.050, a) * 2.4 * (1.0 - uDim) + exp(-a * 7.0) * 0.30 * (1.0 - uDim)); if (uDim > 0.01) { c = mix(c, vec3(0.012, 0.014, 0.04), smoothstep(0.064, 0.056, a) * uDim); c += vec3(1.0, 0.82, 0.56) * uDim * smoothstep(0.024, 0.0, abs(a - 0.066)) * 1.1 + vec3(0.7, 0.55, 0.5) * uDim * exp(-a * 9.0) * 0.32; }
      float b = acos(clamp(dot(d, uMoon), -1.0, 1.0)); vec3 mc = vec3(0.86, 0.86, 0.80); float lit = smoothstep(-0.2, 0.5, dot(normalize(d - uMoon * dot(d, uMoon) + 1e-5), normalize(uSun - uMoon * dot(uSun, uMoon)))); c = mix(c, mix(c * 1.1, mc, 0.25 + 0.75 * lit), smoothstep(0.040, 0.035, b) * (1.0 - day * 0.6) * (1.0 - step(0.01, uDim)));
      gl_FragColor = vec4(c, 1.0); #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`.replace('vec4(c, 1.0); #include', 'vec4(c, 1.0);\n#include') });
  const o = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}
export function seaMat() {
  return new THREE.ShaderMaterial({ transparent: true, uniforms: { ...U }, vertexShader: 'attribute float deep; varying float vDeep; varying vec3 vBall; void main() { vDeep = deep; vBall = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `${GL.replace('varying vec3 vBall;', '')} varying float vDeep; varying vec3 vBall; uniform float uT;
    float hh(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float ns(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }
    void main() { vec3 u = normalize(vBall), v = normalize(cameraPosition - vBall); float d = dayAt(u), far = smoothstep(70.0, 8.0, distance(cameraPosition, vBall)); vec3 q = mat3(0.0, 0.8, 0.6, -0.8, 0.36, -0.48, -0.6, -0.48, 0.64) * vBall; float a = 0.6 * ns(vBall * 0.33 + vec3(uT * 0.08, 0.0, -uT * 0.06)) + 0.4 * ns(q * 0.71 + uT * 0.09), b = mix(0.5, 0.55 * ns(q * 1.35 - vec3(0.0, uT * 0.22, uT * 0.12)) + 0.45 * ns(vBall * 2.6 + uT * 0.2), far);
      vec3 n = normalize(u + (vec3(a, b, mix(0.5, ns(q * 1.7 + 9.0 + uT * 0.1), far)) - 0.5) * 0.24 * (0.35 + 0.65 * far)); float z = clamp(vDeep / 0.72, 0.0, 1.0);
      vec3 shallow = vec3(0.24, 0.66, 0.68), mid = vec3(0.095, 0.34, 0.68), deep = vec3(0.045, 0.17, 0.50), c = mix(mix(shallow, mid, smoothstep(0.05, 0.6, z)), deep, smoothstep(0.5, 1.0, z)); c *= 0.90 + 0.22 * smoothstep(0.42, 0.72, a) + 0.16 * smoothstep(0.58, 0.74, b) * far;
      vec3 l = skyOn(u, n) * 0.55 + vec3(1.0, 0.94, 0.82) * max(0.0, dot(n, uSun)) * 0.75 * d + lampOn(vBall, u, n) * 0.6; c *= l; float fr = pow(1.0 - max(0.0, dot(v, n)), 4.0); c = mix(c, mix(vec3(0.05, 0.07, 0.20), vec3(0.62, 0.78, 0.93), d), fr * 0.55);
      vec3 hf = normalize(v + uSun); c += vec3(1.0, 0.90, 0.70) * pow(max(0.0, dot(n, hf)), 90.0) * 1.1 * d;
      float w = sin(vDeep * 30.0 - uT * 1.3 + a * 5.0), f = smoothstep(0.16, 0.02, vDeep) * smoothstep(0.15, 0.75, w) + smoothstep(0.045, 0.0, vDeep); c = mix(c, vec3(0.96, 0.98, 1.0) * (l * 0.9 + 0.05), clamp(f, 0.0, 1.0) * 0.78);
      gl_FragColor = vec4(c, mix(0.62, 0.97, smoothstep(0.0, 0.5, z)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
}
