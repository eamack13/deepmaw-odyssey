// Skyward's ground: photographed cliff stone wrapped round any shape from three sides, moss where rain would sit, a wet dark
// band at the waterline; and the shapes themselves (boulders, stacks, the home island), smooth-shaded so no facet goes black.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../../../engine/rng';
import type { AirLook } from './skyward-zoneLooks';
import cliffC from '../../../assets/textures/sky/cliff_color.webp?url';
import cliffN from '../../../assets/textures/sky/cliff_normal.webp?url';
import plankC from '../../../assets/textures/sky/plank_color.webp?url';
import plankN from '../../../assets/textures/sky/plank_normal.webp?url';
import grassC from '../../../assets/textures/sky/grass_color.jpg?url';
import sandC from '../../../assets/textures/sky/sand_color.jpg?url';

const cache = new Map<string, THREE.Texture>();
/** a repeating texture, loaded once and kept (materials that use it are marked shared, so scenes don't dispose it) */
export function tile(url: string, srgb = true) {
  let t = cache.get(url); if (!t) { t = new THREE.TextureLoader().load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; cache.set(url, t); } return t;
}
export const TEX = { grass: () => tile(grassC), sand: () => tile(sandC), plank: () => tile(plankC), plankN: () => tile(plankN, false) };

const TRI = `
varying vec3 vWp, vWn; uniform sampler2D tCol, tNor; uniform float uScale, uWet; uniform vec3 uMoss; uniform float uMossy;
float rh(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1, 0)), f.x), mix(rh(i + vec2(0, 1)), rh(i + vec2(1, 1)), f.x), f.y); }
`;
/** `scale`: metres per tile of stone */
export function rockMat(L: AirLook, scale = 24, o: { mossy?: number; wet?: number; tint?: string } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: o.tint ?? L.rock, roughness: 0.92, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tCol: { value: tile(cliffC) }, tNor: { value: tile(cliffN, false) }, uScale: { value: scale }, uWet: { value: o.wet ?? 1 }, uMoss: { value: new THREE.Color(L.moss) }, uMossy: { value: o.mossy ?? 1 } });
    sh.vertexShader = 'varying vec3 vWp, vWn;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { mat4 mm = modelMatrix;
      #ifdef USE_INSTANCING
        mm = modelMatrix * instanceMatrix;
      #endif
      vWp = (mm * vec4(position, 1.0)).xyz; vWn = normalize(mat3(mm) * normal); }`);
    sh.fragmentShader = TRI + sh.fragmentShader.replace('#include <map_fragment>', `
      vec3 wn = normalize(vWn), bw = pow(abs(wn), vec3(4.0)); bw /= bw.x + bw.y + bw.z; vec3 q = vWp / uScale;
      vec3 cx = texture2D(tCol, q.zy).rgb, cy = texture2D(tCol, q.xz).rgb, cz = texture2D(tCol, q.xy).rgb, st = cx * bw.x + cy * bw.y + cz * bw.z;
      vec3 big = texture2D(tCol, (q.xy + q.zz) * 0.23).rgb; st *= 0.55 + 0.75 * big.g; // the same stone at another size breaks up the repeat
      float mn = rn(vWp.xz * 3.0 / uScale) * 0.6 + rn(vWp.xz * 11.0 / uScale + vWp.y / uScale * 4.0) * 0.4;
      float ms = smoothstep(0.5, 0.78, wn.y * 0.75 + (mn - 0.5) * 0.9) * uMossy; st = mix(st, uMoss * (0.35 + 0.75 * mn) * (0.55 + st.g * 0.75), ms);
      float wet = (1.0 - smoothstep(0.04, 0.17, vWp.y / uScale + (mn - 0.5) * 0.06)) * uWet; st *= mix(vec3(1.0), vec3(0.36, 0.42, 0.4), wet);
      diffuseColor.rgb *= st;`).replace('#include <normal_fragment_maps>', `
      { vec3 n1 = texture2D(tNor, q.zy).xyz * 2.0 - 1.0, n2 = texture2D(tNor, q.xz).xyz * 2.0 - 1.0, n3 = texture2D(tNor, q.xy).xyz * 2.0 - 1.0;
        vec3 wb = normalize(vec3(0.0, n1.y, n1.x) * bw.x + vec3(n2.x, 0.0, n2.y) * bw.y + vec3(n3.x, n3.y, 0.0) * bw.z + wn * 1.15); normal = normalize(mix(normal, (viewMatrix * vec4(wb, 0.0)).xyz, 1.0 - ms * 0.6)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.35, wet * 0.8);');
  };
  return m;
}
/** turf (or sand) with light and dark drifts and worn patches, so it is not one flat tile */
export function groundMat(kind: 'grass' | 'sand', scale: number, tint: THREE.Color) {
  const m = new THREE.MeshStandardMaterial({ map: kind === 'grass' ? TEX.grass() : TEX.sand(), color: tint, roughness: 1 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uS = { value: scale };
    sh.vertexShader = 'varying vec3 vP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vP; uniform float uS; float hh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }\n' + sh.fragmentShader.replace('#include <map_fragment>', `
      vec3 g1 = texture2D(map, vP.xz / uS).rgb, g2 = texture2D(map, vP.zx / uS * 0.37 + 0.4).rgb; diffuseColor.rgb *= mix(g1, g2, 0.45);
      vec2 w = vP.xz / uS; float q = nn(w * 1.2) * 0.65 + nn(w * 4.4) * 0.35; diffuseColor.rgb *= mix(vec3(0.74, 0.84, 0.7), vec3(1.2, 1.15, 0.92), q);
      ${kind === 'grass' ? 'float worn = smoothstep(0.7, 0.86, nn(w * 0.86 + 7.0) * 0.8 + nn(w * 7.8) * 0.28); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.46, 0.28) * (0.75 + q * 0.4), worn * 0.6);' : 'float damp_ = 1.0 - smoothstep(0.5, 2.2, vP.y); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.62, 0.58, 0.5), damp_);'}`);
  };
  return m;
}
export const woodMat = (tint = 0xffffff) => new THREE.MeshStandardMaterial({ map: TEX.plank(), normalMap: TEX.plankN(), color: tint, roughness: 0.82 });

/** tufts of grass: a few bent blades each, dark at the root and sunlit at the tip, stirring in the wind (one draw) */
export function grass(at: THREE.Matrix4[], root: number, tip: number, uT: { value: number }) {
  const P: number[] = [], C: number[] = [], I: number[] = [], a = new THREE.Color(root), b = new THREE.Color(tip), R = mulberry32(5);
  for (let k = 0; k < 9; k++) { const q = R() * 6.28, d = R() * 0.13, bend = 0.1 + R() * 0.24, h = 0.2 + R() * 0.24, w = 0.016 + R() * 0.012, o = P.length / 3, x = Math.cos(q), z = Math.sin(q); for (let j = 0; j <= 4; j++) { const u = j / 4, c = a.clone().lerp(b, u), r = d + bend * u * u, e = w * (1 - u * 0.92); P.push(x * r - z * e, h * u, z * r + x * e, x * r + z * e, h * u, z * r - x * e); C.push(c.r, c.g, c.b, c.r, c.g, c.b); if (j) { const n = o + j * 2; I.push(n - 2, n - 1, n, n - 1, n + 1, n); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, envMapIntensity: 0.3 }); m.onBeforeCompile = (sh) => { sh.uniforms.uT = uT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);').replace('#include <begin_vertex>', '#include <begin_vertex>\n { float p_ = instanceMatrix[3].x * 0.6 + instanceMatrix[3].z * 0.4; transformed.xz += vec2(sin(uT * 1.7 + p_), cos(uT * 1.3 + p_)) * position.y * position.y * 0.28; }'); sh.fragmentShader = sh.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;'); };
  const o = new THREE.InstancedMesh(g, m, Math.max(1, at.length)), c = new THREE.Color(); o.count = at.length; at.forEach((q, i) => { o.setMatrixAt(i, q); const v = 0.78 + R() * 0.42; o.setColorAt(i, c.setRGB(v * (0.95 + R() * 0.2), v, v * 0.9)); }); o.frustumCulled = false; o.receiveShadow = true; return o;
}

// ---------------------------------------------------------------- shapes
const hash3 = (x: number, y: number, z: number) => { let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** smooth 3D value noise, 0..1 */
export function noise3(x: number, y: number, z: number) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), s = (t: number) => t * t * (3 - 2 * t), fx = s(x - ix), fy = s(y - iy), fz = s(z - iz), L = (a: number, b: number, t: number) => a + (b - a) * t;
  const e = (dy: number, dz: number) => L(hash3(ix, iy + dy, iz + dz), hash3(ix + 1, iy + dy, iz + dz), fx); return L(L(e(0, 0), e(1, 0), fy), L(e(0, 1), e(1, 1), fy), fz);
}
export const fbm3 = (x: number, y: number, z: number) => noise3(x, y, z) * 0.55 + noise3(x * 2.1 + 5, y * 2.1, z * 2.1) * 0.29 + noise3(x * 4.3, y * 4.3 + 9, z * 4.3) * 0.16;
/** give a shape its shading colours: darker in hollows and toward the foot */
export function shade(g: THREE.BufferGeometry, f: (x: number, y: number, z: number, i: number) => number) {
  const p = g.getAttribute('position'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.fill(f(p.getX(i), p.getY(i), p.getZ(i), i), i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
}
/** a boulder about 1 unit across: a lump cut by a few flat faces, the way stone splits, then worn */
export function boulder(seed: number, detail = 5): THREE.BufferGeometry {
  const R = mulberry32(seed * 131 + 7), src = new THREE.IcosahedronGeometry(1, detail); src.deleteAttribute('normal'); src.deleteAttribute('uv'); const g = mergeVertices(src, 1e-4), p = g.getAttribute('position') as THREE.BufferAttribute;
  const cuts = Array.from({ length: 11 }, () => ({ n: new THREE.Vector3(R() - 0.5, (R() - 0.42) * 0.9, R() - 0.5).normalize(), h: 0.6 + R() * 0.26 })), v = new THREE.Vector3(), o = seed * 9.7, dep = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); for (const c of cuts) { const d = v.dot(c.n) - c.h; if (d > 0) v.addScaledVector(c.n, -d * 0.86); } const k = (fbm3(v.x * 2.2 + o, v.y * 2.2, v.z * 2.2) - 0.5) * 0.34; dep[i] = k; v.multiplyScalar(1 + k); v.y *= 0.82; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return shade(g, (_x, y, _z, i) => Math.min(1.15, 0.86 + dep[i] * 1.7 + y * 0.16));
}
/** a column of rock from a profile of [radius, height], with ledges and buttresses. Good for stacks, needles and pillars. */
export function stack(seed: number, prof: [number, number][], o: { rough?: number; seg?: number; rings?: number; lean?: number; top?: boolean } = {}): THREE.BufferGeometry {
  const S = o.seg ?? 40, J = o.rings ?? 34, P: number[] = [], I: number[] = [], C: number[] = [], y0 = prof[0][1], y1 = prof[prof.length - 1][1], rmax = Math.max(...prof.map((q) => q[0])), rough = o.rough ?? 0.3, sd = seed * 17.3;
  const rad = (y: number) => { for (let i = 1; i < prof.length; i++) if (y <= prof[i][1]) { const a = prof[i - 1], b = prof[i], t = (y - a[1]) / Math.max(1e-4, b[1] - a[1]); return a[0] + (b[0] - a[0]) * t * t * (3 - 2 * t); } return prof[prof.length - 1][0]; };
  for (let j = 0; j <= J; j++) { const y = y0 + ((y1 - y0) * j) / J, r = rad(y), led = Math.abs((((y / rmax) * 2.6 + noise3(sd, y / rmax, 0) * 1.4) % 1) - 0.5) * 2; for (let i = 0; i <= S; i++) { const a = ((i % S) / S) * 6.28318, c = Math.cos(a), s = Math.sin(a), n = fbm3(c * 1.7 + sd, (y / rmax) * 0.9, s * 1.7), f = fbm3(c * 5 + sd, (y / rmax) * 3, s * 5), k = 1 + ((n - 0.5) * 1.5 + (f - 0.5) * 0.5 + (led - 0.5) * 0.16) * rough; P.push(c * r * k + (o.lean ?? 0) * (y - y0), y, s * r * k); const sh = 0.62 + n * 0.5 + led * 0.1; C.push(sh, sh, sh); if (i && j) { const q = j * (S + 1) + i, w = q - S - 1; I.push(w - 1, q, w, w - 1, q - 1, q); } } }
  if (o.top !== false) { const b = P.length / 3, r = J * (S + 1); P.push((o.lean ?? 0) * (y1 - y0), y1 + rmax * 0.05, 0); C.push(1, 1, 1); for (let i = 1; i <= S; i++) I.push(r + i - 1, b, r + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return smoothSeam(g, S + 1, J + 1);
}
/** normals that agree where a wrapped grid meets itself */
function smoothSeam(g: THREE.BufferGeometry, w: number, h: number) { g.computeVertexNormals(); const n = g.getAttribute('normal') as THREE.BufferAttribute, v = new THREE.Vector3(), u = new THREE.Vector3(); for (let j = 0; j < h; j++) { const a = j * w, b = a + w - 1; v.fromBufferAttribute(n, a).add(u.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } return g; }
/** stone swept along a curve: arches, ribs, roots. `r(u)` is the radius along it. */
export function swept(seed: number, curve: THREE.Curve<THREE.Vector3>, r: (u: number) => number, rough = 0.35, seg = 60, sides = 18): THREE.BufferGeometry {
  const g = new THREE.TubeGeometry(curve, seg, 1, sides, false), p = g.getAttribute('position') as THREE.BufferAttribute, c = new THREE.Vector3(), v = new THREE.Vector3(), sd = seed * 13.1, w = sides + 1, C: number[] = [];
  for (let j = 0; j <= seg; j++) { curve.getPointAt(j / seg, c); const R = r(j / seg); for (let i = 0; i < w; i++) { const k = j * w + i; v.fromBufferAttribute(p, k).sub(c); const n = fbm3(c.x / R * 0.35 + v.x * 1.3 + sd, c.y / R * 0.35 + v.y * 1.3, c.z / R * 0.35 + v.z * 1.3), f = fbm3(c.x / R * 1.4 + v.x * 3, c.y / R * 1.4 + v.y * 3 + sd, v.z * 3); v.multiplyScalar(R * (1 + ((n - 0.5) * 1.6 + (f - 0.5) * 0.6) * rough)).add(c); p.setXYZ(k, v.x, v.y, v.z); const s = 0.6 + n * 0.6; C.push(s, s, s); } }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.deleteAttribute('uv'); g.computeVertexNormals(); const nn = g.getAttribute('normal') as THREE.BufferAttribute; for (let j = 0; j <= seg; j++) { const a = j * w, b = a + sides; nn.setXYZ(b, nn.getX(a), nn.getY(a), nn.getZ(a)); } return g;
}
/** several shapes as one; what only some of them carry (a colour, say) is left behind, or they could not be joined */
export const merged = (list: THREE.BufferGeometry[]) => mergeGeometries(list.map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(k) || !list.every((o) => o.getAttribute(k))) q.deleteAttribute(k); return q; }), false)!;
export const placed = (g: THREE.BufferGeometry, x: number, y: number, z: number, s: number | [number, number, number] = 1, ry = 0) => { const q = g.clone(); q.rotateY(ry); if (typeof s === 'number') q.scale(s, s, s); else q.scale(...s); q.translate(x, y, z); return q; };

/** The home island: a rounded plateau of turf, its cliff falling in buttresses and ledges to a skirt of boulders. The lip is
 *  at x = 0. Its footprint for the sea's foam is `HOME_SHORE`. */
export const HOME = { cx: -84, cz: -34, rx: 86, rz: 52 };
export function homeIsland(L: AirLook, H: number): THREE.Group {
  const g = new THREE.Group(), A = 240, { cx, cz, rx, rz } = HOME;
  const edge = (a: number) => 0.955 + 0.045 * Math.sin(a * 5 + 1) * Math.sin(a * 3) + (noise3(Math.cos(a) * 6 + 20, Math.sin(a) * 6, 3) - 0.5) * 0.05;
  const rim = (i: number, k: number) => { const a = (i / A) * 6.28318, c = Math.cos(a), q = Math.sin(a), n = Math.pow(Math.pow(Math.abs(c), 4) + Math.pow(Math.abs(q), 4), -0.25) * edge(a) * k; return [cx + c * n * rx, cz + q * n * rz]; };
  const grid = (J: number, at: (j: number, i: number) => [number, number, number, number]) => { const P: number[] = [], C: number[] = [], I: number[] = []; for (let j = 0; j < J; j++) for (let i = 0; i <= A; i++) { const [x, y, z, s] = at(j, i % A); P.push(x, y, z); C.push(s, s, s); if (j && i) { const a = j * (A + 1) + i, b = a - A - 1; I.push(b - 1, b, a, b - 1, a, a - 1); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I); return smoothSeam(q, A + 1, J); };
  const ks = [0.01, 0.2, 0.4, 0.6, 0.78, 0.9, 0.97, 1.0, 1.008], top = grid(ks.length, (j, i) => { const [x, z] = rim(i, ks[j]); return [x, H + 0.8 + (j < 7 ? (noise3(x * 0.05, 1, z * 0.05) - 0.5) * 0.5 : 0) - (j === 6 ? 0.12 : j === 7 ? 0.55 : j === 8 ? 1.7 : 0), z, 1]; });
  const gm = groundMat('grass', 13, new THREE.Color(1.45, 1.62, 1.0)); gm.side = THREE.DoubleSide; g.add(new THREE.Mesh(top, gm));
  const J = 30, cliff = grid(J, (j, i) => { const u = j / (J - 1), y = H - 0.6 - u * (H + 10), [bx, bz] = rim(i, 1), but = fbm3(bx * 0.05, y * 0.012, bz * 0.05), led = Math.abs(((y * 0.17 + noise3(bx * 0.04, 0, bz * 0.04) * 1.6) % 1 + 1) % 1 - 0.5) * 2, f = fbm3(bx * 0.19, y * 0.19, bz * 0.19), k = 0.995 - u * 0.03 + (j ? (but - 0.5) * 0.16 + (led - 0.5) * 0.012 + (f - 0.5) * 0.045 : 0), [x, z] = rim(i, k); return [x, y, z, (j < 2 ? 0.62 : 0.7) + but * 0.45 + led * 0.08]; });
  const rm = rockMat(L, 26, { mossy: 0.8 }); rm.side = THREE.DoubleSide; g.add(new THREE.Mesh(cliff, rm));
  // the skirt: fallen stone, big to small, half in the water
  const R = mulberry32(8), kinds = [1, 2, 3].map((q) => boulder(q)), rocks: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 46; i++) { const a = Math.floor(R() * A), big = i % 4 === 0, [x, z] = rim(a, 0.99 + R() * (big ? 0.05 : 0.09)), s = big ? 4 + R() * 4 : 1.2 + R() * 2.4; if (z < cz - 10 && x < -20) continue; rocks.push(placed(kinds[i % 3], x, -0.6 + s * 0.1, z, [s * (0.9 + R() * 0.4), s * (0.7 + R() * 0.5), s], R() * 6.28)); }
  g.add(new THREE.Mesh(merged(rocks), rockMat(L, 15, { mossy: 0.6 })));
  return g;
}
