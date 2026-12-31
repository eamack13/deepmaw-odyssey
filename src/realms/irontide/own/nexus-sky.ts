// The sky, the far city and the sea of Vey, each drawn by one small shader. No textures to load: one tileable noise, made here.
import * as THREE from 'three';
import { mulberry32 } from '../../../engine/rng';

export const HORIZON = 0x2a2240;
export const MOON = new THREE.Vector3(-160, 150, -330).normalize();

let noiseT: THREE.DataTexture | null = null;
/** tileable noise: R soft clouds, G finer clouds, BA the slope of a rippled surface */
function noise() {
  if (noiseT) return noiseT;
  const N = 256, R = mulberry32(77), field = (cells: number) => { const g = Float32Array.from({ length: cells * cells }, () => R()); return (x: number, y: number) => { const u = (x / N) * cells, v = (y / N) * cells, i = Math.floor(u), k = Math.floor(v), s = (t: number) => t * t * (3 - 2 * t), a = s(u - i), b = s(v - k), at = (p: number, q: number) => g[((q + cells) % cells) * cells + ((p + cells) % cells)]; return (at(i, k) * (1 - a) + at(i + 1, k) * a) * (1 - b) + (at(i, k + 1) * (1 - a) + at(i + 1, k + 1) * a) * b; }; };
  const o = [4, 8, 16, 32, 64].map(field), w = [12, 24, 48].map(field), D = new Uint8Array(N * N * 4), fb = (fs: typeof o, x: number, y: number) => { let s = 0, a = 0.5, t = 0; for (const f of fs) { s += f(x, y) * a; t += a; a *= 0.5; } return s / t; };
  const h = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = fb(w, x, y);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, H = (p: number, q: number) => h[((q + N) % N) * N + ((p + N) % N)]; D[i] = fb(o, x, y) * 255; D[i + 1] = fb(o.slice(2), x, y) * 255; D[i + 2] = Math.max(0, Math.min(255, 128 + (H(x + 1, y) - H(x - 1, y)) * 900)); D[i + 3] = Math.max(0, Math.min(255, 128 + (H(x, y + 1) - H(x, y - 1)) * 900)); }
  noiseT = new THREE.DataTexture(D, N, N); noiseT.wrapS = noiseT.wrapT = THREE.RepeatWrapping; noiseT.magFilter = THREE.LinearFilter; noiseT.minFilter = THREE.LinearMipmapLinearFilter; noiseT.generateMipmaps = true; noiseT.anisotropy = 8; noiseT.needsUpdate = true; return noiseT;
}
/** the same sky for the dome and for its reflection */
const SKY = `uniform vec3 uHor; uniform vec3 uMoon; uniform sampler2D tN; uniform float uT; uniform float uFlash;
  vec3 skyAt(vec3 d) { float y = max(d.y, 0.0), m = max(dot(d, uMoon), 0.0);
    vec3 c = mix(uHor, vec3(0.0032, 0.0028, 0.0085), smoothstep(0.0, 0.62, y)); c += vec3(0.030, 0.012, 0.011) * exp(-y * 9.0); // the last of the day, a long way off
    return c + vec3(0.075, 0.072, 0.13) * (pow(m, 60.0) * 0.55 + pow(m, 7.0) * 0.12); }`;
const uni = () => ({ uHor: { value: new THREE.Color(HORIZON) }, uMoon: { value: MOON }, tN: { value: noise() }, uT: { value: 0 }, uFlash: { value: 0 } });

export class Sky {
  readonly dome: THREE.Mesh; private mat: THREE.ShaderMaterial; readonly group = new THREE.Group();
  constructor() {
    this.mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uni(),
      vertexShader: 'varying vec3 vD; void main() { vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 vD; ${SKY}
        void main() { vec3 d = normalize(vD); vec3 c = skyAt(d); float y = max(d.y, 0.0);
          vec2 q = d.xz / (y + 0.16); float m = max(dot(d, uMoon), 0.0);
          float a = texture2D(tN, q * 0.085 + uT * vec2(0.0011, 0.0004)).r, b = texture2D(tN, q * 0.23 + uT * vec2(0.0023, -0.0006)).g;
          float cl = smoothstep(0.46, 0.72, a * 0.68 + b * 0.32) * smoothstep(0.015, 0.16, y);
          float star = 0.0; vec3 g = d * 190.0, id = floor(g), f = fract(g) - 0.5; float h = fract(sin(dot(id, vec3(12.99, 78.23, 37.72))) * 43758.55); // faint stars, only between the clouds
          if (h > 0.9965) star = smoothstep(0.34, 0.0, length(f)) * (0.25 + 0.75 * fract(h * 7919.0)) * (0.75 + 0.25 * sin(uT * 1.7 + h * 900.0));
          c += vec3(0.62, 0.66, 0.85) * star * (1.0 - cl) * smoothstep(0.05, 0.3, y);
          float disc = smoothstep(0.99955, 0.99970, m); float mare = texture2D(tN, d.xy * 7.0).r; c += vec3(0.62, 0.58, 0.78) * disc * (0.55 + 0.6 * mare) * (1.0 - cl * 0.75);
          vec3 cc = mix(vec3(0.020, 0.015, 0.034), vec3(0.11, 0.10, 0.18), pow(m, 9.0) * (1.0 - a * 0.6) + b * 0.12); cc = mix(uHor * 1.15, cc, smoothstep(0.02, 0.3, y));
          c = mix(c, cc, cl * 0.85); c += vec3(0.5, 0.5, 0.8) * uFlash * (0.15 + cl * 0.5);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), this.mat); this.dome.frustumCulled = false; this.dome.renderOrder = -10; this.dome.name = 'sky'; this.group.add(this.dome);
    this.far();
  }
  /** the city that goes on after the city: three rings of roofs, each paler, with the same office standing up out of every one */
  private far() {
    const hor = new THREE.Color(HORIZON);
    [[150, 30, 0.62, 5], [230, 52, 0.40, 9], [330, 84, 0.22, 14]].forEach(([r, H, dark, seed], k) => {
      const W = 4096, hh = 256, c = document.createElement('canvas'); c.width = W; c.height = hh; const g = c.getContext('2d')!, R = mulberry32(seed as number);
      const col = hor.clone().lerp(new THREE.Color(0x07050d), dark); g.fillStyle = '#' + col.getHexString(); const lit = (x: number, y: number, a: number) => { g.fillStyle = `rgba(236,170,92,${a})`; g.fillRect(x, y, 2, 3); g.fillStyle = '#' + col.getHexString(); };
      for (let x = 0; x < W;) {
        const w = 26 + R() * 62, h = 26 + R() * 58, y = hh - h, t = R(); if (x + w > W) break; // the seam falls between two roofs
        if (R() < 0.13) { x += w * 0.7; g.fillRect(x - w * 0.7, hh - 14, w * 0.7, 14); continue; } // a gap: water
        if (t < 0.075) { const u = 66; if (x + u < W) { g.fillRect(x, hh - 120, u, 120); g.fillRect(x + 11, hh - 172, 44, 60); g.fillRect(x + 20, hh - 236, 26, 70); for (let i = 0; i < 7; i++) for (let q = 0; q < 12; q++) if (R() < 0.2) lit(x + 7 + i * 8, hh - 112 + q * 9, 0.55 - k * 0.13); for (let q = 0; q < 6; q++) for (let i = 0; i < 4; i++) if (R() < 0.2) lit(x + 16 + i * 9, hh - 166 + q * 9, 0.5 - k * 0.13); x += u + 5; continue; } }
        g.fillRect(x, y, w + 1, h); if (t < 0.6) { g.beginPath(); g.moveTo(x - 2, y + 1); g.lineTo(x + w / 2, y - 10 - R() * 24); g.lineTo(x + w + 3, y + 1); g.fill(); } else if (t < 0.72) { g.beginPath(); g.moveTo(x + w * 0.3, y + 1); g.lineTo(x + w * 0.5, y - 58 - R() * 30); g.lineTo(x + w * 0.7, y + 1); g.fill(); }
        if (R() < 0.6) g.fillRect(x + w * (0.15 + R() * 0.6), y - 16 - R() * 8, 5, 26); for (let i = 0; i < 5; i++) if (R() < 0.4) lit(x + 5 + R() * (w - 12), y + 7 + R() * (h - 26), 0.6 - k * 0.14); x += w;
      }
      // the sea mist takes the feet of it
      g.globalCompositeOperation = 'source-atop'; const m = g.createLinearGradient(0, hh - 90, 0, hh), hs = hor.getStyle(); void hs; const rgb = [hor.clone().getHex()].map((v) => `${(v >> 16) & 255},${(v >> 8) & 255},${v & 255}`)[0]; m.addColorStop(0, `rgba(${rgb},0)`); m.addColorStop(1, `rgba(${rgb},0.96)`); g.fillStyle = m; g.fillRect(0, hh - 90, W, 90);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r as number, r as number, H as number, 64, 1, true), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.BackSide, fog: false, depthWrite: false })); ring.position.y = (H as number) / 2 - 0.6; ring.rotation.y = k * 1.3; ring.renderOrder = -7 - k; ring.name = 'farCity'; this.group.add(ring);
    });
  }
  update(t: number, flash: number, cam: THREE.Vector3) { this.mat.uniforms.uT.value = t; this.mat.uniforms.uFlash.value = flash; this.group.position.set(cam.x * 0.8, 0, cam.z * 0.8); }
}

export interface SeaLight { p: THREE.Vector3; c: THREE.Color; on: () => number }
export class Sea {
  readonly mesh: THREE.Mesh; private mat: THREE.ShaderMaterial; private lights: SeaLight[] = [];
  constructor(private max: number) {
    this.mat = new THREE.ShaderMaterial({ fog: false, defines: { NL: max }, uniforms: { ...uni(), uL: { value: Array.from({ length: max }, () => new THREE.Vector4()) }, uC: { value: Array.from({ length: max }, () => new THREE.Vector3()) }, uN: { value: 0 } },
      vertexShader: 'varying vec3 vP; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec3 vP; uniform vec4 uL[NL]; uniform vec3 uC[NL]; uniform int uN; ${SKY}
        void main() { vec3 V = vP - cameraPosition; float dist = length(V); V /= dist;
          vec2 a = texture2D(tN, vP.xz * 0.045 + uT * vec2(0.010, 0.006)).ba, b = texture2D(tN, vP.zx * 0.13 + uT * vec2(-0.017, 0.011)).ba, c0 = texture2D(tN, vP.xz * 0.011 - uT * vec2(0.002, 0.003)).ba;
          vec2 s = (a + b * 0.7 + c0 * 0.9 - 1.3) * 0.34; s *= 1.0 / (1.0 + dist * 0.012);
          vec3 N = normalize(vec3(-s.x, 1.0, -s.y)), R = reflect(V, N); R.y = abs(R.y);
          float F = 0.03 + 0.97 * pow(1.0 - max(dot(-V, N), 0.0), 5.0);
          vec3 deep = vec3(0.0035, 0.0055, 0.0105) + vec3(0.002, 0.006, 0.007) * max(0.0, s.x * 6.0 + 0.4);
          vec3 c = mix(deep, skyAt(R) * 1.1, F); c += vec3(0.62, 0.6, 0.86) * pow(max(dot(R, uMoon), 0.0), 220.0) * 0.55; // the moon's road
          for (int i = 0; i < NL; i++) { if (i >= uN) break; vec3 L = uL[i].xyz - vP; float d = length(L); L /= d; vec2 rh = normalize(R.xz), lh = normalize(L.xz); if (dot(rh, lh) < 0.0) continue;
            float side = rh.x * lh.y - rh.y * lh.x, e = R.y - L.y; c += uC[i] * exp(-side * side * 620.0 - e * e * 16.0) * (0.12 + F) * uL[i].w / (1.0 + d * d * 0.004); }
          c += vec3(0.25, 0.25, 0.4) * uFlash * F; float fog = 1.0 - exp(-dist * dist * 0.00013); c = mix(c, uHor, fog);
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), this.mat); this.mesh.rotation.x = -Math.PI / 2; this.mesh.position.y = -0.2; this.mesh.name = 'water';
  }
  /** rain standing on the stones: [x, z, half-width, half-depth] each. It shares the sea's lights and sky, lies nearly flat, and has an edge like water's */
  puddles(at: [number, number, number, number][], y: number) {
    const src = this.mat, u = { ...src.uniforms, uL: { value: Array.from({ length: this.max }, () => new THREE.Vector4()) }, uC: { value: Array.from({ length: this.max }, () => new THREE.Vector3()) }, uN: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ fog: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, defines: { NL: this.max }, uniforms: u,
      vertexShader: 'attribute vec3 aIn; varying vec3 vP; varying vec3 vI; void main() { vP = position; vI = aIn; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: src.fragmentShader.replace('void main() {', `varying vec3 vI; void main() { float edge = 1.0 - length(vI.xy) + (texture2D(tN, vP.xz * 0.055 + vI.z).r - 0.5) * 1.5 + (texture2D(tN, vP.xz * 0.21).g - 0.5) * 0.45, wet = smoothstep(0.15, 0.23, edge); if (wet < 0.01) discard;`)
        .replace('* 0.34; s *=', '* 0.045; s *=').replace('220.0) * 0.55', '2600.0) * 0.8').replace('side * side * 620.0 - e * e * 16.0', 'side * side * 1500.0 - e * e * 90.0').replace('mix(deep, skyAt(R) * 1.1, F)', 'mix(deep * 4.0, skyAt(R) * 1.9 + vec3(0.006, 0.005, 0.012), F * 0.7 + 0.3)').replace('gl_FragColor = vec4(c, 1.0);', 'gl_FragColor = vec4(c, wet * mix(0.42, 0.9, F));') });
    const g = new THREE.BufferGeometry(), P: number[] = [], I: number[] = [], X: number[] = []; at.forEach(([x, z, w, d], i) => { const b = i * 4; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x + a * w * 1.35, y, z + c * d * 1.35); I.push(a * 1.35, c * 1.35, i * 0.37); } X.push(b, b + 2, b + 1, b, b + 3, b + 2); });
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aIn', new THREE.Float32BufferAttribute(I, 3)); g.setIndex(X);
    this.pools = { u: u as unknown as Record<string, { value: unknown }>, l: [] }; const m = new THREE.Mesh(g, mat); m.name = 'puddles'; return m;
  }
  private pools: { u: Record<string, { value: unknown }>; l: SeaLight[] } | null = null;
  /** the lamps nearest the puddles */
  setPoolLights(l: SeaLight[]) { if (this.pools) this.pools.l = l.slice(0, this.max); }
  /** the lamps along the water, whose light lies down across it */
  setLights(l: SeaLight[]) { this.lights = l.slice(0, this.max); this.lights.forEach((q, i) => { (this.mat.uniforms.uL.value as THREE.Vector4[])[i].set(q.p.x, q.p.y, q.p.z, 1); (this.mat.uniforms.uC.value as THREE.Vector3[])[i].set(q.c.r, q.c.g, q.c.b); }); this.mat.uniforms.uN.value = this.lights.length; }
  update(t: number, flash: number) { this.mat.uniforms.uT.value = t; this.mat.uniforms.uFlash.value = flash;
    if (this.pools) { const p = this.pools, l = p.l; p.u.uN.value = l.length; l.forEach((q, i) => { (p.u.uL.value as THREE.Vector4[])[i].set(q.p.x, q.p.y, q.p.z, q.on()); (p.u.uC.value as THREE.Vector3[])[i].set(q.c.r, q.c.g, q.c.b).multiplyScalar(1.4); }); }
    this.lights.forEach((q, i) => { (this.mat.uniforms.uL.value as THREE.Vector4[])[i].w = q.on(); }); }
}
