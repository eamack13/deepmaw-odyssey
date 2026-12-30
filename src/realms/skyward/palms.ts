// Palms grown in code: a ringed, leaning trunk, coconuts, and arching fronds split into leaflets that move in the wind.
// Three shapes, one mesh and one material each, shared by the Nest, its beaches and the flight's islands.
import * as THREE from 'three';
import { mulberry32 } from '../../engine/rng';

const wind = { value: 0 }, shapes = new Map<string, THREE.BufferGeometry>();
let stuff: THREE.MeshStandardMaterial | null = null, shade: THREE.MeshDepthMaterial | null = null;
const SWAY = `float pk = clamp((position.y - 0.35) * 1.5, 0.0, 1.0); vec4 pw = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); float pt = uW * 1.3 + pw.x * 0.7 + pw.z * 0.4;
  transformed.x += pk * pk * (sin(pt) * 0.010 + aSway * sin(pt * 2.1 + position.x * 9.0) * 0.012); transformed.y += aSway * sin(pt * 1.7 + position.z * 8.0 + position.x * 6.0) * 0.014;`;
const sway = (sh: { uniforms: Record<string, unknown>; vertexShader: string }) => { sh.uniforms.uW = wind; sh.vertexShader = 'uniform float uW; attribute float aSway;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SWAY); };

function grow(seed: number): THREE.BufferGeometry {
  const R = mulberry32(seed * 977 + 3), P: number[] = [], N: number[] = [], C: number[] = [], W: number[] = [], I: number[] = [], c = new THREE.Color(), n = new THREE.Vector3();
  const v = (p: THREE.Vector3, q: THREE.Vector3, col: THREE.Color, w: number) => { P.push(p.x, p.y, p.z); N.push(q.x, q.y, q.z); C.push(col.r, col.g, col.b); W.push(w); return P.length / 3 - 1; };
  // the trunk: thick at the foot, thin at the top, with the scars of old fronds
  const lean = 0.1 + R() * 0.16, dir = R() * 6.28, axis = (u: number) => new THREE.Vector3(Math.cos(dir) * lean * u * u, u * 0.78, Math.sin(dir) * lean * u * u), rings = 46, seg = 12, bark = [new THREE.Color(0x8a6a4a), new THREE.Color(0xb89870), new THREE.Color(0x5a4230)];
  for (let j = 0; j <= rings; j++) { const u = j / rings, a = axis(u), scar = Math.abs((u * 15) % 1 - 0.5) * 2, r = (0.042 * (1 - u) ** 1.6 + 0.0215 + (u < 0.08 ? (0.08 - u) * 0.36 : 0)) * (1 + scar * 0.12); c.copy(bark[2]).lerp(bark[scar > 0.6 ? 1 : 0], 0.35 + scar * 0.65); c.multiplyScalar(0.72 + 0.4 * Math.min(1, u * 5) - (u > 0.93 ? (u - 0.93) * 5 : 0));
    for (let i = 0; i < seg; i++) { const q = (i / seg) * 6.2832, k = 1 + 0.05 * Math.sin(q * 3 + j); v(a.clone().add(n.set(Math.cos(q) * r * k, 0, Math.sin(q) * r * k)), new THREE.Vector3(Math.cos(q), scar > 0.8 ? -0.3 : 0.12, Math.sin(q)).normalize(), c, 0); } }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * seg + i, b = j * seg + ((i + 1) % seg), d = a + seg, e = b + seg; I.push(a, d, b, b, d, e); }
  const top = axis(1);
  const orb = (at: THREE.Vector3, r: number, col: number, sy = 1) => { const s = new THREE.IcosahedronGeometry(1, 2), q = s.getAttribute('position'); for (let i = 0; i < q.count; i += 3) { const t: number[] = []; for (let k = 0; k < 3; k++) { n.fromBufferAttribute(q, i + k).normalize(); c.setHex(col).multiplyScalar(0.62 + 0.38 * (n.y * 0.5 + 0.5)); t.push(v(at.clone().add(new THREE.Vector3(n.x * r, n.y * r * sy, n.z * r)), n.clone(), c, 0)); } I.push(t[0], t[1], t[2]); } };
  for (let i = 0; i < 3 + Math.floor(R() * 3); i++) { const q = R() * 6.28; orb(top.clone().add(new THREE.Vector3(Math.cos(q) * 0.034, -0.028 - R() * 0.014, Math.sin(q) * 0.034)), 0.021, [0x7a4a26, 0x8a5a30, 0x6e8a3a][i % 3], 1.15); }
  orb(top, 0.03, 0x8a7a48, 1.3);
  // fronds: a rib that rises, arches and falls, with a comb of leaflets on both sides
  const deep = new THREE.Color(0x1f6a34), fresh = new THREE.Color(0x6cc24a), dry = new THREE.Color(0xb8a24a), tipC = new THREE.Color(0xc8d860), F = 13 + Math.floor(R() * 3);
  for (let f = 0; f < F; f++) {
    const tier = f % 3, a = (f / F) * 6.2832 * 2.0 + R() * 0.3 + tier, len = 0.36 + R() * 0.08 - (tier === 0 ? 0.06 : 0), up = [1.15, 0.72, 0.28][tier] + R() * 0.16, fall = [0.6, 0.95, 1.0][tier] + R() * 0.2, out = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a)), old = tier === 2 && R() < 0.25;
    const rib = (u: number) => top.clone().addScaledVector(out, len * u * (1 - 0.16 * u * up)).add(new THREE.Vector3(0, len * (up * u - (up * 0.55 + fall) * u * u), 0)), M = 24, base = old ? dry : deep, end = old ? dry : fresh;
    for (let j = 0; j < M; j++) { const u = j / M, u2 = (j + 1) / M, p = rib(u), q = rib(u2), w = 0.0052 * (1 - u) + 0.0012, k = c.copy(tipC).lerp(end, 0.5); const x = v(p.clone().addScaledVector(side, -w), new THREE.Vector3(0, 1, 0), k, u * u), y = v(p.clone().addScaledVector(side, w), new THREE.Vector3(0, 1, 0), k, u * u), z = v(q.clone().addScaledVector(side, -w * 0.9), new THREE.Vector3(0, 1, 0), k, u2 * u2), o = v(q.clone().addScaledVector(side, w * 0.9), new THREE.Vector3(0, 1, 0), k, u2 * u2); I.push(x, y, z, z, y, o); }
    for (let j = 1; j < M; j++) for (const s of [-1, 1]) {
      const u = (j + (s > 0 ? 0.4 : 0)) / M, p = rib(u), t = rib(Math.min(1, u + 0.03)).sub(p).normalize(), L = 0.155 * Math.sin(Math.PI * Math.min(1, u * 0.82 + 0.13)) ** 0.8 * (0.86 + R() * 0.28), w = 0.0105 * (1 - u * 0.45), q = side.clone().multiplyScalar(s).addScaledVector(t, 0.62 + u * 0.9).normalize(), droop = 0.45 + u * 0.35 + R() * 0.2, b: number[] = [];
      const nn = new THREE.Vector3(q.x * -0.25, 1, q.z * -0.25).normalize(), tone = 0.82 + R() * 0.34;
      for (let k = 0; k <= 3; k++) { const e = k / 3, m = p.clone().addScaledVector(q, L * e).add(new THREE.Vector3(0, 0.02 * Math.sin(e * 2.4) - L * droop * e * e, 0)), ww = w * (k === 3 ? 0.08 : 0.55 + 0.9 * Math.sin(Math.PI * Math.min(0.92, e * 0.75 + 0.2))) ; c.copy(base).lerp(end, 0.25 + e * 0.45 + u * 0.2).multiplyScalar(tone * (0.6 + 0.4 * Math.min(1, e * 1.6 + u))); if (k === 3) c.lerp(tipC, 0.4); const wt = u * u + e * 0.35; b.push(v(m.clone().addScaledVector(t, -ww), nn, c, wt), v(m.clone().addScaledVector(t, ww).add(new THREE.Vector3(0, 0.004, 0)), nn, c, wt)); }
      for (let k = 0; k < 3; k++) I.push(b[k * 2], b[k * 2 + 1], b[k * 2 + 2], b[k * 2 + 2], b[k * 2 + 1], b[k * 2 + 3]);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aSway', new THREE.Float32BufferAttribute(W, 1)); g.setIndex(I); g.userData.shared = true; g.computeBoundingSphere(); return g;
}
/** a palm `size` tall, standing on the ground; the same name always gives the same tree */
export function palm(name: string, size: number): THREE.Group {
  let g = shapes.get(name); if (!g) { g = grow([...name].reduce((a, q) => a * 7 + q.charCodeAt(0), 0) % 971); shapes.set(name, g); }
  if (!stuff) {
    stuff = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.62, envMapIntensity: 0.5 });
    // light comes through a leaf: both faces are lit alike, and a little brighter against the sun
    stuff.onBeforeCompile = (sh) => { sway(sh as never); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (!gl_FrontFacing) normal = -normal;'); }; stuff.customProgramCacheKey = () => 'palm';
    shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); shade.onBeforeCompile = (sh) => sway(sh as never);
  }
  const m = new THREE.Mesh(g, stuff), grp = new THREE.Group(); m.userData.shared = true; m.customDepthMaterial = shade!; m.castShadow = m.receiveShadow = true; m.scale.setScalar(size); m.onBeforeRender = () => { wind.value = performance.now() / 1000; }; grp.add(m); return grp;
}
