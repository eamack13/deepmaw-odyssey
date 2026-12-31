// Iron Tide's tanks (overhaul §6: "bespoke, detailed, PBR materials, no box-tank look"). Every hull is built here from
// sloped plates, cast shapes and fittings, with track links that really run round the wheels. One material does the paint:
// camouflage, chipped edges, rust, dust on top and mud below, all from the tank's own space, so nothing stretches.
// Six draw calls a tank: hull, turret, gun mount, barrel, wheels, links. No insignia anywhere (docs/core-canon.md).
import { faces, type Armour, type Form, type Module, type ModuleId, type PartId, type Space } from './irontide-war-armour';
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import rustC from '../../../assets/textures/iron/rust_color.jpg?url';

export type TankKind = 'maus' | 'minnow' | 'crab' | 'eel' | 'octopus' | 'puffer' | 'squid' | 'gallow';
const SIZE: Record<TankKind, [number, number, number]> = { // length, width, hull height (the physics box uses these too)
  maus: [10, 3.7, 2.1], minnow: [4.6, 2.4, 1.3], crab: [6.0, 2.9, 1.5], eel: [7.6, 3.1, 1.8], octopus: [7.0, 3.0, 1.6], puffer: [6.4, 3.0, 1.5], squid: [7.0, 3.2, 1.7], gallow: [8.6, 3.5, 2.0],
};
export function tankSize(k: TankKind) { return SIZE[k]; }
/** where the tracks touch the ground: half the distance between them, and their width */
export function tankTracks(k: TankKind): [number, number] { const w = SPEC[k].tw; return [SIZE[k][1] / 2 - w / 2, w]; }
/** paint, camouflage colour, how much camouflage */
const PAINT: Record<TankKind, [number, number, number]> = {
  maus: [0x8d7355, 0x3f392e, 0.75], minnow: [0x7b8078, 0x50564f, 0.45], crab: [0x8a8562, 0x5c5a40, 0.45], eel: [0x7c8460, 0x4b5238, 0.6],
  octopus: [0x8f8064, 0x5f5340, 0.4], puffer: [0x7c7868, 0x54524a, 0.35], squid: [0x68745a, 0x414a36, 0.55], gallow: [0x6a5248, 0x3a2b27, 0.6],
};

export interface TankModel {
  /** the drawn armour, for armour.ts to cut its plates from, and what is inside */
  armour: Armour;
  group: THREE.Group; hull: THREE.Group; turret: THREE.Group; gun: THREE.Group; barrel: THREE.Object3D; muzzle: THREE.Object3D;
  /** the bottom of its tracks, in its own space */
  low: number;
  /** how far each track has run, in metres; `roll` lays the links and turns the wheels to match */
  run: [number, number]; roll(): void;
  /** each road wheel finds the ground under it, the belt bends with them, and the skirts swing: `side` is the push sideways in m/s² */
  ride(ground: (x: number, z: number) => number, side: number, dt: number): void;
  /** how far the camera is: past 60 m the links are left out (a dark belt stands in for them), past 140 m the wheels too */
  far(metres: number): void;
  /** its turret is about to fly off: it is not to be left out of the picture because its hull is */
  apart(): void;
  /** 0 = in service, 1 = burnt out */
  burn(v: number): void;
  /** a shell struck here: a hole with a hot rim if it went through, a bright gouge along `dir` if it skated off */
  scar(at: THREE.Vector3, dir: THREE.Vector3, size: number, through: boolean): void;
  /** what the ground and the weather have done to it; the aerial bends with `whip` (sideways, along) */
  readonly wear: { mud: number; dust: number; wet: number; soot: number; whip: [number, number] };
  /** once a frame: hot metal cools, and the wear is handed to the graphics card */
  age(dt: number): void;
  dispose(): void;
}
const SCARS = 10;

// ---------------------------------------------------------------- the paint shop
interface Style { c: number; k?: number; metal: number; rough: number; paint: number }
const PNT = (c: number, k = 1): Style => ({ c, k, metal: 0.12, rough: 0.72, paint: 1 });
const STEEL: Style = { c: 0x5a5854, metal: 0.75, rough: 0.42, paint: 0 }, DARK: Style = { c: 0x24221f, metal: 0.4, rough: 0.75, paint: 0 }, HOLE: Style = { c: 0x050505, metal: 0, rough: 1, paint: 0 };
const RUBBER: Style = { c: 0x1c1b1a, metal: 0, rough: 0.92, paint: 0 }, WOOD: Style = { c: 0x7a5a38, metal: 0, rough: 0.85, paint: 0 }, CLOTH: Style = { c: 0x8a8060, metal: 0, rough: 0.98, paint: 0 }, GLASS: Style = { c: 0xcfd8d0, metal: 0.1, rough: 0.12, paint: 0 }, RUST: Style = { c: 0x6a3c22, metal: 0.25, rough: 0.9, paint: 0 };

/** the strength of the thin light round a tank's upper edges, so it stands clear of dark woods; the mission's mood sets it */
export const RIM = new THREE.Color(0.1, 0.115, 0.13);
let rustT: THREE.Texture | null = null;
function tankMaterial(camo: number, amount: number) {
  rustT ??= (() => { const t = new THREE.TextureLoader().load(rustC); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; })();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  const u = { tRust: { value: rustT }, uCamo: { value: new THREE.Color(camo) }, uAmt: { value: amount }, uBurn: { value: 0 }, uWear: { value: new THREE.Vector4(0.35, 0.4, 0, 0) }, uWhip: { value: new THREE.Vector4() }, uN: { value: 0 }, uScar: { value: Array.from({ length: SCARS }, () => new THREE.Vector4()) }, uGash: { value: Array.from({ length: SCARS }, () => new THREE.Vector4()) }, uMuz: { value: 9 }, uRim: { value: RIM } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aP; attribute vec3 aS; varying vec3 vP; varying vec3 vS; varying vec3 vON; uniform vec4 uWhip;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = aP; vS = aS; vON = normal; if (aS.z < 0.0) { float k = max(0.0, aP.y - uWhip.z) * uWhip.w; transformed.xz += uWhip.xy * k * k; transformed.y -= dot(uWhip.xy, uWhip.xy) * k * k * 0.35; }');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D tRust; uniform vec3 uCamo; uniform float uAmt; uniform float uBurn; uniform vec4 uWear; uniform int uN; uniform vec4 uScar[10]; uniform vec4 uGash[10]; uniform float uMuz; uniform vec3 uRim; varying vec3 vP; varying vec3 vS; varying vec3 vON;
float tHash(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float tNoise(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(tHash(i), tHash(i + vec3(1,0,0)), f.x), mix(tHash(i + vec3(0,1,0)), tHash(i + vec3(1,1,0)), f.x), f.y), mix(mix(tHash(i + vec3(0,0,1)), tHash(i + vec3(1,0,1)), f.x), mix(tHash(i + vec3(0,1,1)), tHash(i + vec3(1,1,1)), f.x), f.y), f.z); }
float tRough, tMetal, tH; vec3 tHot;`)
      .replace('#include <color_fragment>', `
vec3 an = abs(vON); an = pow(an, vec3(4.0)); an /= an.x + an.y + an.z;
vec3 rs = texture2D(tRust, vP.zy * 0.45).rgb * an.x + texture2D(tRust, vP.xz * 0.45).rgb * an.y + texture2D(tRust, vP.xy * 0.45).rgb * an.z;
float rl = dot(rs, vec3(0.33)) * 3.0; // the photo averages about a third grey
float n1 = tNoise(vP * 1.1 + 3.0), n2 = tNoise(vP * 4.3), n3 = tNoise(vP * 17.0);
vec3 pc = vColor.rgb; tRough = vS.y; tMetal = vS.x;
float blot = smoothstep(0.47, 0.53, tNoise(vec3(vP.x * 0.9, vP.y * 1.3, vP.z * 0.75) + 9.0) * 0.8 + n2 * 0.2);
pc = mix(pc, uCamo * (0.7 + 0.5 * dot(vColor.rgb, vec3(0.6))), blot * uAmt * max(vS.z, 0.0));
pc *= 0.74 + 0.34 * n1 + 0.2 * (n3 - 0.5) + 0.3 * (rl - 1.0) * max(vS.z, 0.0);
// rain streaks down the sides, chips and rust where the paint has gone
float side = 1.0 - an.y, streak = smoothstep(0.55, 0.9, tNoise(vec3(vP.x * 9.0, vP.y * 0.7, vP.z * 9.0))) * side;
pc = mix(pc, vec3(0.085, 0.06, 0.042), 0.5 * streak * max(vS.z, 0.0));
float chip = smoothstep(0.6, 0.7, n2 * 0.5 + n3 * 0.5 + (rl - 1.0) * 0.2) * max(vS.z, 0.0);
pc = mix(pc, vec3(0.17, 0.075, 0.035) * (0.7 + 0.6 * n3), chip * 0.85); tRough = mix(tRough, 0.88, chip); tMetal = mix(tMetal, 0.35, chip);
// dust settles on top; mud climbs from below
float dust = smoothstep(0.55, 0.95, vON.y) * (0.14 + 0.3 * n1 + 0.75 * uWear.y * smoothstep(0.35, 0.7, n1 * 0.7 + n2 * 0.3)) * (1.0 - 0.8 * uWear.z); pc = mix(pc, vec3(0.42, 0.34, 0.235), dust * 0.55); tRough = mix(tRough, 0.95, dust); tMetal *= 1.0 - dust * 0.7;
float mud = smoothstep(1.05 + 1.5 * uWear.x, 0.15 + 0.6 * uWear.x, vP.y + (n1 - 0.5) * 0.9 + (n2 - 0.5) * 0.45); mud *= mix(0.35, 0.8, uWear.x) + 0.3 * n2; pc = mix(pc, vec3(0.115, 0.078, 0.047) * (0.75 + 0.5 * n3), mud * 0.88); tRough = mix(tRough, 0.96, mud); tMetal *= 1.0 - mud;
pc *= 0.62 + 0.38 * smoothstep(-0.9, 0.15, vON.y); // undersides sit in shade
float soot = uBurn * (0.75 + 0.25 * n1); pc = mix(pc, mix(vec3(0.018, 0.016, 0.015), vec3(0.16, 0.07, 0.035), smoothstep(0.55, 0.8, n2) * 0.55), soot); tRough = mix(tRough, 0.95, uBurn); tMetal *= 1.0 - 0.8 * uBurn;
// where shells have struck: soot, torn metal, a rim that glows and cools; a skid leaves bare bright steel
tHot = vec3(0.0); for (int i = 0; i < uN; i++) { vec3 q = vP - uScar[i].xyz; float sz = uScar[i].w, d = length(q); if (d > sz * 5.0) continue; float jag = sz * (0.7 + 0.6 * tNoise(q * 9.0 / sz * 0.35 + float(i) * 7.0));
  if (uGash[i].w < 0.0) { float along = dot(q, uGash[i].xyz), off = length(q - uGash[i].xyz * along), g = smoothstep(jag * 0.42, jag * 0.12, off) * smoothstep(sz * 3.4, sz * 1.5, abs(along)); pc = mix(pc, vec3(0.40, 0.38, 0.35) * (0.6 + 0.6 * n3), g * 0.9); tRough = mix(tRough, 0.34, g); tMetal = mix(tMetal, 0.85, g); }
  else { float so = smoothstep(sz * 4.6, sz * 0.8, d) * (0.6 + 0.5 * n2); pc = mix(pc, vec3(0.022, 0.020, 0.018), min(1.0, so * 0.95)); float rim = smoothstep(jag * 1.35, jag * 1.05, d), core = smoothstep(jag * 0.95, jag * 0.8, d); pc = mix(pc, vec3(0.26, 0.22, 0.19), rim * 0.8); tMetal = mix(tMetal, 0.7, rim); pc = mix(pc, vec3(0.004), core); tRough = mix(tRough, 1.0, core); tHot += vec3(3.2, 0.75, 0.12) * uGash[i].w * uGash[i].w * smoothstep(jag * 1.3, jag * 0.95, d) * (1.0 - core * 0.93); } }
// gun smoke blackens the muzzle; water darkens everything and makes it shine
pc = mix(pc, vec3(0.03, 0.028, 0.026), uWear.w * smoothstep(uMuz - 1.3, uMuz - 0.1, vP.z) * 0.85);
float wetT = uWear.z * (0.65 + 0.35 * n1); pc *= 1.0 - 0.38 * wetT; tRough = mix(tRough, 0.22, wetT * 0.75);
tH = (rl * 0.35 + n3 * 0.4 + mud * n2 * 1.4 - chip * 0.8) * 0.006;
diffuseColor.rgb *= pc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = tRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = tMetal;')
      .replace('#include <normal_fragment_maps>', `{ // the same grime, felt as relief
vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float dt = dot(sx, r1);
float fade = 1.0 - smoothstep(12.0, 40.0, length(vViewPosition)); vec3 gr = sign(dt) * (dFdx(tH) * r1 + dFdy(tH) * r2); normal = normalize(abs(dt) * normal - gr * fade); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += tHot + uRim * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0) * smoothstep(-0.2, 0.7, vON.y) * (1.0 - 0.7 * uBurn);');
  };
  m.customProgramCacheKey = () => 'iron-tank'; m.userData.u = u; return m;
}

// ---------------------------------------------------------------- shapes
type V2 = [number, number];
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
/** a flat-shaded solid through rings of the same point count, closed at both ends */
function loft(rings: THREE.Vector3[][]) {
  const v: number[] = [], tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => v.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < rings[r].length; i++) { const j = (i + 1) % rings[r].length, A = rings[r], B = rings[r + 1]; tri(A[i], B[i], A[j]); tri(A[j], B[i], B[j]); }
  const cap = (R: THREE.Vector3[], up: boolean) => { const c = R.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / R.length); R.forEach((p, i) => { const q = R[(i + 1) % R.length]; if (up) tri(c, q, p); else tri(c, p, q); }); };
  cap(rings[0], false); cap(rings[rings.length - 1], true);
  let vol = 0; for (let i = 0; i < v.length; i += 9) vol += v[i] * (v[i + 4] * v[i + 8] - v[i + 5] * v[i + 7]) + v[i + 1] * (v[i + 5] * v[i + 6] - v[i + 3] * v[i + 8]) + v[i + 2] * (v[i + 3] * v[i + 7] - v[i + 4] * v[i + 6]);
  if (vol < 0) for (let i = 0; i < v.length; i += 9) for (let k = 0; k < 3; k++) { const t = v[i + 3 + k]; v[i + 3 + k] = v[i + 6 + k]; v[i + 6 + k] = t; } // whichever way the outline was listed, the faces look outward
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}
/** a side profile (z, y) running across the tank, with bevelled edges; the plan can narrow toward the top */
function slab(profile: V2[], w: number, bev = 0.045) {
  const cx = profile.reduce((s, p) => s + p[0], 0) / profile.length, cy = profile.reduce((s, p) => s + p[1], 0) / profile.length;
  const ring = (x: number, inset: number) => profile.map(([z, y]) => { const d = Math.hypot(z - cx, y - cy) || 1; return new THREE.Vector3(x, y - ((y - cy) / d) * inset, z - ((z - cx) / d) * inset); });
  // (z, y) counter-clockwise seen from +x
  return loft([ring(-w / 2, bev), ring(-w / 2 + bev, 0), ring(w / 2 - bev, 0), ring(w / 2, bev)]);
}
/** a welded turret: plan outlines (x, z) at the foot and the roof, bevelled where they meet */
function welded(foot: V2[], roof: V2[], y0: number, y1: number, bev = 0.05) {
  const c = (P: V2[]) => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
  const ring = (P: V2[], y: number, inset = 0) => { const [cx, cz] = c(P); return P.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz) || 1; return new THREE.Vector3(x - ((x - cx) / d) * inset, y, z - ((z - cz) / d) * inset); }); };
  const k = 1 - bev / (y1 - y0), mid = foot.map((p, i) => [p[0] + (roof[i][0] - p[0]) * k, p[1] + (roof[i][1] - p[1]) * k] as V2);
  return loft([ring(foot, y0), ring(mid, y1 - bev), ring(roof, y1, bev)]);
}
/** a cast shape: a rounded plan (superellipse) that domes over, a little nose-heavy */
function cast(a: number, bz: number, h: number, n = 2.6, nose = 0.12, seg = 26, rows = 9) {
  const P: number[] = [], I: number[] = [];
  for (let r = 0; r <= rows; r++) for (let i = 0; i <= seg; i++) {
    const t = r / rows, e = t * Math.PI / 2, s = Math.pow(Math.cos(e), 0.42), y = h * Math.pow(Math.sin(e), 0.85), th = (i / seg) * Math.PI * 2, c = Math.cos(th), q = Math.sin(th);
    const rad = Math.pow(Math.pow(Math.abs(c), n) + Math.pow(Math.abs(q), n), -1 / n);
    P.push(rad * c * a * s, y, rad * q * bz * s * (q > 0 ? 1 + nose * (1 - t) : 1));
  }
  for (let r = 0; r < rows; r++) for (let i = 0; i < seg; i++) { const a0 = r * (seg + 1) + i, b0 = a0 + seg + 1; I.push(a0, b0, a0 + 1, a0 + 1, b0, b0 + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const rbox = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1));
const cyl = (r0: number, r1: number, h: number, s = 12) => new THREE.CylinderGeometry(r1, r0, h, s);
const lathe = (pts: V2[], s = 14) => toCreasedNormals(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), s), 0.6); // turned metal: round about its axis, sharp at each step
const rod = (pts: [number, number, number][], r: number, seg = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), seg, r, 5);

/** collects styled parts and bakes them into one geometry; (ox, oy, oz) is where this part sits on the tank */
class Shop {
  readonly parts: THREE.BufferGeometry[] = [];
  constructor(private ox = 0, private oy = 0, private oz = 0) {}
  add(g: THREE.BufferGeometry, s: Style, m?: THREE.Matrix4) {
    const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
    if (m) q.applyMatrix4(m);
    const P = q.getAttribute('position'), n = P.count, aP = new Float32Array(n * 3), aS = new Float32Array(n * 3), C = new Float32Array(n * 3), c = new THREE.Color(s.c).multiplyScalar(s.k ?? 1);
    for (let i = 0; i < n; i++) { aP[i * 3] = P.getX(i) + this.ox; aP[i * 3 + 1] = P.getY(i) + this.oy; aP[i * 3 + 2] = P.getZ(i) + this.oz; aS[i * 3] = s.metal; aS[i * 3 + 1] = s.rough; aS[i * 3 + 2] = s.paint; C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b; }
    q.setAttribute('aP', new THREE.BufferAttribute(aP, 3)); q.setAttribute('aS', new THREE.BufferAttribute(aS, 3)); q.setAttribute('color', new THREE.BufferAttribute(C, 3));
    this.parts.push(q); return this;
  }
  bake() { return mergeGeometries(this.parts, false)!; }
}

/** where the track runs: the outline of a belt pulled tight round the wheels, sagging a little along the top */
function belt(circles: [number, number, number][]) { // z, y, r
  const pts: V2[] = [];
  for (let i = 0; i < 720; i++) { const a = (i / 720) * Math.PI * 2, nz = Math.cos(a), ny = Math.sin(a); let b = circles[0], bd = -1e9; for (const c of circles) { const d = c[0] * nz + c[1] * ny + c[2]; if (d > bd) { bd = d; b = c; } } pts.push([b[0] + b[2] * nz, b[1] + b[2] * ny]); }
  const fine: V2[] = []; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(L / 0.05)); for (let k = 0; k < n; k++) { const t = k / n, sag = L > 1 && p[1] > 0.4 ? Math.sin(t * Math.PI) * -0.018 * L : 0; fine.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + sag]); } }
  const S = [0]; for (let i = 0; i < fine.length; i++) { const p = fine[i], q = fine[(i + 1) % fine.length]; S.push(S[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const len = S[S.length - 1]; let j = 0; const N = 512, T = new Float32Array(N * 2); // evenly spaced along the belt
  for (let i = 0; i < N; i++) { const s = (i / N) * len; while (S[j + 1] < s) j++; const t = (s - S[j]) / Math.max(1e-6, S[j + 1] - S[j]), p = fine[j], q = fine[(j + 1) % fine.length]; T[i * 2] = p[0] + (q[0] - p[0]) * t; T[i * 2 + 1] = p[1] + (q[1] - p[1]) * t; }
  return { len, at(s: number): [number, number, number, number] { // position (z, y) and direction
    const f = ((((s / len) % 1) + 1) % 1) * N, i = Math.floor(f) % N, k = (i + 1) % N, t = f - Math.floor(f), h = (i + 5) % N, g = (i - 4 + N) % N, dz = T[h * 2] - T[g * 2], dy = T[h * 2 + 1] - T[g * 2 + 1], L = Math.hypot(dz, dy) || 1;
    return [T[i * 2] + (T[k * 2] - T[i * 2]) * t, T[i * 2 + 1] + (T[k * 2 + 1] - T[i * 2 + 1]) * t, dz / L, dy / L]; } };
}

// ---------------------------------------------------------------- the tanks
interface Spec { tw: number; th: number; wheels: number; skirt: number; glacis: number; turret: 'slab' | 'cast' | 'weld' | 'open' | 'case' | 'flak'; gunL: number; cal: number; tl: number; twid: number; ht: number; tz: number }
const SPEC: Record<TankKind, Spec> = { // track width and height, road wheels a side, skirt coverage, glacis length, turret type, gun length and calibre, turret length, width, height, position
  maus: { tw: 0.95, th: 1.35, wheels: 8, skirt: 0.72, glacis: 1.9, turret: 'slab', gunL: 6.6, cal: 0.17, tl: 4.7, twid: 3.0, ht: 1.42, tz: -0.9 },
  minnow: { tw: 0.42, th: 0.8, wheels: 4, skirt: 0, glacis: 0.9, turret: 'cast', gunL: 2.0, cal: 0.05, tl: 1.7, twid: 1.42, ht: 0.72, tz: 0.05 },
  crab: { tw: 0.52, th: 0.92, wheels: 5, skirt: 0, glacis: 1.25, turret: 'cast', gunL: 3.1, cal: 0.07, tl: 2.4, twid: 1.8, ht: 0.84, tz: 0.15 },
  eel: { tw: 0.58, th: 1.0, wheels: 6, skirt: 0.42, glacis: 1.6, turret: 'case', gunL: 5.2, cal: 0.105, tl: 3.4, twid: 2.5, ht: 0.85, tz: 0.1 },
  octopus: { tw: 0.52, th: 0.95, wheels: 6, skirt: 0, glacis: 1.0, turret: 'open', gunL: 3.0, cal: 0.19, tl: 3.0, twid: 2.3, ht: 1.35, tz: -1.0 },
  puffer: { tw: 0.52, th: 0.92, wheels: 5, skirt: 0, glacis: 1.1, turret: 'flak', gunL: 2.7, cal: 0.045, tl: 2.4, twid: 2.1, ht: 0.95, tz: 0 },
  squid: { tw: 0.6, th: 1.0, wheels: 6, skirt: 0.4, glacis: 1.5, turret: 'weld', gunL: 4.0, cal: 0.09, tl: 2.9, twid: 2.1, ht: 0.85, tz: 0.1 },
  gallow: { tw: 0.8, th: 1.15, wheels: 7, skirt: 0.55, glacis: 1.8, turret: 'weld', gunL: 5.4, cal: 0.13, tl: 3.6, twid: 2.55, ht: 1.05, tz: -0.1 },
};
const linkGeo = new Map<string, THREE.BufferGeometry>(); let wheelGeo: Record<string, THREE.BufferGeometry> = {};

const ARMOUR: Record<string, Armour> = {};
export function makeTank(kind: TankKind, cargo = false): TankModel {
  const [len, wid, hh] = SIZE[kind], sp = SPEC[kind], [pc, camo, amt] = PAINT[kind], P = PNT(pc), PL = PNT(pc, 1.18), PD = PNT(pc, 0.8), mat = tankMaterial(camo, amt);
  const l = len / 2, { tw, th } = sp, tx = wid / 2 - tw / 2, heavy = kind === 'maus' || kind === 'gallow', cl = heavy ? 0.5 : 0.4;
  const forms: Form[] = [], keep = (id: PartId, space: Space, g: THREE.BufferGeometry, m?: THREE.Matrix4, dx = 0, dy = 0, dz = 0) => { const q = (g.index ? g.toNonIndexed() : g.clone()); if (m) q.applyMatrix4(m); q.translate(dx, dy, dz); forms.push({ id, space, pos: q.getAttribute('position').array }); return g; };
  const H = new Shop(), SK = [-1, 1].map((s) => new Shop(s * (wid / 2 + 0.05), th + 0.05, 0)); const bolt = (x: number, y: number, z: number, r = 0.035) => H.add(new THREE.OctahedronGeometry(r, 0), PL, M4(x, y, z));

  // --- hull: a tub between the tracks, and an upper body over them with a sloped glacis
  const deck = hh, gl = sp.glacis;
  H.add(keep('belly', 'hull', slab([[-l + 0.45, cl], [l - 1.05, cl], [l - 0.18, th * 0.72], [l - 0.32, th + 0.05], [-l + 0.12, th + 0.05], [-l + 0.05, th * 0.7]], wid - 2 * tw - 0.04)), PD);
  const up = heavy ? wid - 0.16 : wid - 0.12;
  H.add(keep('hull', 'hull', slab([[-l + 0.16, th + 0.06], [l - 0.3, th + 0.06], [l - gl, deck], [-l + 0.42, deck], [-l + 0.12, deck - 0.22]], up, 0.06)), P);
  // interlocking plates and the weld where the glacis meets the nose
  H.add(rod([[-up / 2 + 0.1, th + 0.07, l - 0.31], [0, th + 0.07, l - 0.3], [up / 2 - 0.1, th + 0.07, l - 0.31]], 0.022, 6), RUST);
  const gA = Math.atan2(deck - th, gl - 0.3), onGl = (t: number, off = 0): [number, number] => [l - 0.3 - (gl - 0.3) * t + Math.sin(gA) * off, th + 0.06 + (deck - th - 0.06) * t + Math.cos(gA) * off]; // (z, y) t up the glacis
  // fenders with turned-down ends
  for (const s of [-1, 1]) {
    H.add(rbox(tw + 0.06, 0.05, len - 0.5, 0.02), P, M4(s * tx, th + 0.05, -0.02));
    H.add(rbox(tw + 0.06, 0.05, 0.62, 0.02), P, M4(s * tx, th - 0.1, l - 0.03, 0.58)); H.add(rbox(tw + 0.06, 0.05, 0.5, 0.02), P, M4(s * tx, th - 0.08, -l + 0.02, -0.62));
    // side skirts: hung plates with gaps, one a little bent
    if (sp.skirt > 0) { const n = heavy ? 6 : 5, L = (len - 1.1) / n, h = th * sp.skirt; for (let i = 0; i < n; i++) { const z = -l + 0.55 + L * (i + 0.5), bent = (i * 7 + kind.length) % 5 === 0 ? 0.07 : 0.015; SK[s > 0 ? 1 : 0].add(rbox(0.05, h, L - 0.05, 0.02), i % 2 ? P : PNT(pc, 0.94), M4(0, -h / 2, z, 0, 0, s * bent)); for (const e of [-1, 1]) bolt(s * (wid / 2 + 0.09), th - 0.03, z + e * L * 0.36); } }
  }
  // engine deck: louvres in frames, two fans on the heavies
  const ez = -l + (heavy ? 1.35 : 1.0), ew = (up - 0.5) / 2;
  for (const s of [-1, 1]) {
    if (heavy) { H.add(cyl(0.52, 0.5, 0.1, 18), PD, M4(s * ew * 0.52, deck + 0.04, ez)); H.add(cyl(0.42, 0.42, 0.04, 18), HOLE, M4(s * ew * 0.52, deck + 0.085, ez)); for (let i = 0; i < 4; i++) H.add(box(0.86, 0.03, 0.04), STEEL, M4(s * ew * 0.52, deck + 0.11, ez, 0, (i / 4) * Math.PI)); }
    else { H.add(rbox(ew * 0.86, 0.07, 1.0, 0.02), PD, M4(s * ew * 0.52, deck + 0.02, ez)); for (let i = 0; i < 7; i++) H.add(box(ew * 0.74, 0.03, 0.07), DARK, M4(s * ew * 0.52, deck + 0.07, ez - 0.4 + i * 0.133, 0.5)); }
    // exhausts, tow hooks, tail lamp
    H.add(cyl(0.14, 0.14, heavy ? 0.9 : 0.6, 10), RUST, M4(s * wid * 0.24, th + 0.28, -l - 0.02)); H.add(cyl(0.06, 0.07, 0.36, 8), RUST, M4(s * wid * 0.24, th + (heavy ? 0.84 : 0.7), -l - 0.09, 0.35)); H.add(box(0.36, 0.05, 0.2), P, M4(s * wid * 0.24, th + 0.14, -l + 0.02));
    H.add(new THREE.TorusGeometry(0.11, 0.032, 5, 10), STEEL, M4(s * (wid / 2 - tw - 0.22), th * 0.62, l - 0.12, 0.3)); H.add(new THREE.TorusGeometry(0.11, 0.032, 5, 10), STEEL, M4(s * (wid / 2 - tw - 0.22), th * 0.6, -l - 0.02));
    // headlamps in brush guards
    if (s < 0 || heavy) { const [lz, ly] = onGl(0.32, 0.17); H.add(lathe([[0, -0.1], [0.1, -0.07], [0.13, 0.06], [0.12, 0.07]], 12), PD, M4(s * (up / 2 - 0.4), ly, lz, Math.PI / 2)); H.add(cyl(0.11, 0.11, 0.02, 12), GLASS, M4(s * (up / 2 - 0.4), ly, lz + 0.065, Math.PI / 2)); H.add(rod([[s * (up / 2 - 0.4) - 0.17, ly - 0.16, lz], [s * (up / 2 - 0.4) - 0.15, ly + 0.12, lz + 0.1], [s * (up / 2 - 0.4) + 0.15, ly + 0.12, lz + 0.1], [s * (up / 2 - 0.4) + 0.17, ly - 0.16, lz]], 0.016, 8), STEEL); }
  }
  // driver's and radio operator's hatches, each with periscopes; the driver's slot in the glacis
  for (const s of [-1, 1]) { const z = l - gl - 0.38, x = s * (up / 2 - (heavy ? 0.78 : 0.62)); H.add(cyl(0.3, 0.28, 0.06, 16), PL, M4(x, deck + 0.03, z)); H.add(box(0.1, 0.05, 0.16), STEEL, M4(x - s * 0.2, deck + 0.07, z)); H.add(rbox(0.24, 0.13, 0.13, 0.03), PD, M4(x, deck + 0.06, z + 0.36)); H.add(box(0.18, 0.05, 0.01), GLASS, M4(x, deck + 0.08, z + 0.43)); }
  { const [z, y] = onGl(0.66, 0.04); H.add(rbox(0.52, 0.2, 0.14, 0.04), PL, M4(-up / 4, y, z, Math.PI / 2 - gA + 0.9)); H.add(box(0.36, 0.035, 0.02), HOLE, M4(-up / 4, y + 0.05, z + 0.1)); const [bz, by] = onGl(0.6, 0.05); H.add(new THREE.SphereGeometry(0.17, 10, 8), PL, M4(up / 4, by, bz)); H.add(cyl(0.028, 0.028, 0.42, 6), STEEL, M4(up / 4, by + 0.03, bz + 0.26, Math.PI / 2)); }
  // spare links on the glacis, tools, a tow cable, stowage
  for (let i = 0; i < (heavy ? 5 : 3); i++) { const [z, y] = onGl(0.18, 0.05); H.add(rbox(0.3, 0.07, 0.2, 0.02), RUST, M4((i - (heavy ? 2 : 1)) * 0.34, y, z, Math.PI / 2 - (Math.PI / 2 - gA))); }
  const fy = th + 0.09, side = heavy ? up / 2 + 0.02 : up / 2;
  H.add(rod([[side, deck - 0.12, l - gl - 0.1], [side + 0.03, deck - 0.2, l * 0.2], [side + 0.03, deck - 0.14, -l * 0.3], [side, deck - 0.24, -l + 0.6]], 0.028, 18), STEEL);
  H.add(cyl(0.022, 0.022, 1.15, 6), WOOD, M4(-side - 0.02, deck - 0.2, 0.3, Math.PI / 2)); H.add(rbox(0.03, 0.2, 0.26, 0.01), STEEL, M4(-side - 0.02, deck - 0.2, 0.98)); H.add(cyl(0.02, 0.02, 0.9, 6), WOOD, M4(-side - 0.02, deck - 0.36, -0.2, Math.PI / 2)); H.add(box(0.06, 0.09, 0.2), STEEL, M4(-side - 0.02, deck - 0.36, 0.27));
  H.add(rbox(0.42, 0.26, 0.9, 0.03), PD, M4(up / 2 - 0.26, deck + 0.13, -l + (heavy ? 2.5 : 1.85))); H.add(box(0.44, 0.02, 0.92), PL, M4(up / 2 - 0.26, deck + 0.25, -l + (heavy ? 2.5 : 1.85)));
  if (kind !== 'eel') { H.add(cyl(0.17, 0.17, up * 0.62, 10), CLOTH, M4(0, deck + 0.17, -l + 0.36, 0, 0, Math.PI / 2)); for (const s of [-1, 1]) H.add(new THREE.TorusGeometry(0.178, 0.014, 4, 12), DARK, M4(s * up * 0.17, deck + 0.17, -l + 0.36, 0, Math.PI / 2)); }
  void fy;

  // --- running gear: wheels and belts
  const wr = Math.min(th * 0.4, (len - 1.7) / sp.wheels / 2 * (kind === 'eel' || kind === 'gallow' ? 1.25 : 1.0)), end = th * 0.33, thick = 0.06;
  const road: [number, number, number][] = Array.from({ length: sp.wheels }, (_, i) => [-l + 1.05 + (i / (sp.wheels - 1)) * (len - 2.25), wr + thick, wr]);
  const front: [number, number, number] = [l - end - 0.16, th - end - 0.07, end], rear: [number, number, number] = [-l + end + 0.14, th - end - 0.13, end * 0.94];
  const loop = belt([...road, front, rear]), pitch0 = heavy ? 0.3 : 0.22, nL = Math.round(loop.len / pitch0), pitch = loop.len / nL;
  const lk = tw.toFixed(2) + ':' + pitch.toFixed(3);
  if (!linkGeo.has(lk)) { const K = new Shop(0, 0.35, 0), shoe: Style = { c: 0x3f3830, metal: 0.18, rough: 0.82, paint: 0 }; K.add(box(tw * 0.94, 0.045, pitch * 0.82), shoe, M4(0, 0.02, 0)); K.add(box(tw * 0.96, 0.05, pitch * 0.2), { ...shoe, c: 0x6a645a }, M4(0, 0.06, 0)); K.add(box(0.07, 0.13, pitch * 0.45), shoe, M4(0, -0.06, 0)); for (const s of [-1, 1]) K.add(box(tw * 0.16, 0.06, pitch * 0.98), { ...shoe, c: 0x38332c }, M4(s * tw * 0.34, 0.015, pitch * 0.25)); linkGeo.set(lk, K.bake()); }
  const links = new THREE.InstancedMesh(linkGeo.get(lk)!, mat, nL * 2);
  // wheels: rubber tyre, dished disc, hub and bolts (axis along x)
  const wk = kind; if (!wheelGeo[wk]) {
    const K = new Shop(0, 0.6, 0), R = M4(0, 0, 0, 0, 0, Math.PI / 2);
    K.add(lathe([[0.86, -0.5], [1, -0.46], [1, 0.46], [0.86, 0.5]], 20), RUBBER, R); K.add(lathe([[0.02, -0.34], [0.3, -0.42], [0.62, -0.2], [0.8, -0.44], [0.88, -0.48]], 20), PD, R); K.add(lathe([[0.88, 0.48], [0.8, 0.44], [0.62, 0.2], [0.3, 0.42], [0.02, 0.34]], 20), P, R);
    for (const e of [-1, 1]) { K.add(cyl(0.2, 0.15, 0.2, 10), STEEL, M4(e * 0.5, 0, 0, 0, 0, Math.PI / 2 * -e)); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; K.add(box(0.08, 0.09, 0.09), PL, M4(e * 0.36, Math.cos(a) * 0.42, Math.sin(a) * 0.42)); } }
    wheelGeo[wk] = K.bake();
  }
  const all = [...road, front, rear], wheels = new THREE.InstancedMesh(wheelGeo[wk], mat, all.length * 2);
  // drive sprocket teeth stay put with the hull's shadow side: final drive housings
  for (const s of [-1, 1]) { H.add(cyl(end * 0.62, end * 0.5, 0.3, 12), PD, M4(s * (wid / 2 - tw - 0.02), front[1], front[0], 0, 0, Math.PI / 2)); for (const w of road) H.add(rbox(0.12, 0.16, 0.5, 0.03), DARK, M4(s * (wid / 2 - tw - 0.02), w[1] + 0.12, w[0] - 0.18, 0.5)); if (sp.skirt < 0.3) for (const z of [-l * 0.42, 0, l * 0.4]) H.add(cyl(0.11, 0.11, tw * 0.7, 10), STEEL, M4(s * tx, th - 0.2, z, 0, 0, Math.PI / 2)); }

  // the dark between the wheels: it closes the gap behind them, throws the running gear's shadow, and stands in for it far off
  for (const s of [-1, 1]) { const R: V2[] = []; for (let i = 0; i < 30; i++) { const [z, y, dz, dy] = loop.at((i / 30) * loop.len); R.push([z + dy * 0.05, y - dz * 0.05]); } keep(s > 0 ? 'left track' : 'right track', 'hull', slab(R, tw + 0.04, 0.001), M4(s * (tx + (sp.skirt > 0 ? 0.03 : 0)), 0, 0)); }
  const back = new Shop(), ring: V2[] = []; for (let i = 0; i < 26; i++) { const [z, y] = loop.at((i / 26) * loop.len); ring.push([z * 0.985, y + (y > th * 0.5 ? -0.05 : 0.05)]); }
  for (const s of [-1, 1]) back.add(slab(ring, tw * 0.3, 0.02), DARK, M4(s * (tx - tw * 0.24), 0, 0));
  // --- turret
  const group = new THREE.Group(), hull = new THREE.Group(), turret = new THREE.Group(), gun = new THREE.Group(), barrel = new THREE.Group(), muzzle = new THREE.Object3D();
  const { tl, twid, ht, tz } = sp, a = twid / 2, b = tl / 2; group.add(hull);
  const isCase = sp.turret === 'case', ty = deck, T = isCase ? H : new Shop(0, ty, tz), at = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => isCase ? M4(x, y + ty, z + tz, rx, ry, rz) : M4(x, y, z, rx, ry, rz);
  let gy = ht * 0.46, gz = b * 0.86, roof = ht;
  const cupola = (x: number, z: number, y: number, r = 0.34) => { T.add(cyl(r * 1.05, r, 0.24, 16), PD, at(x, y + 0.1, z)); T.add(cyl(r * 0.94, r * 0.86, 0.06, 16), PL, at(x, y + 0.25, z)); for (let i = 0; i < 7; i++) { const q = (i / 7) * 6.283; T.add(box(0.15, 0.08, 0.05), GLASS, at(x + Math.sin(q) * r * 1.0, y + 0.15, z + Math.cos(q) * r * 1.0, 0, q)); } T.add(rod([[x - 0.1, y + 0.28, z], [x, y + 0.35, z], [x + 0.1, y + 0.28, z]], 0.015, 6), STEEL); };
  const antenna = (x: number, z: number, y: number, h = 2.2) => { T.add(cyl(0.05, 0.04, 0.14, 8), DARK, at(x, y + 0.05, z)); T.add(new THREE.CylinderGeometry(0.005, 0.012, h, 4, 7), { ...DARK, paint: -1 }, at(x, y + h / 2, z - h * 0.05, -0.1)); (mat.userData.u.uWhip.value as THREE.Vector4).set(0, 0, ty + y, 1 / h); };
  const rail = (s: number, z0: number, z1: number, x: number, y: number) => { T.add(isCase ? rod([[s * x, y + ty, z0 + tz], [s * (x + 0.08), y + ty, z0 + tz + 0.05], [s * (x + 0.08), y + ty, z1 + tz - 0.05], [s * x, y + ty, z1 + tz]], 0.018, 12) : rod([[s * x, y, z0], [s * (x + 0.08), y, z0 + 0.05], [s * (x + 0.08), y, z1 - 0.05], [s * x, y, z1]], 0.018, 12), STEEL); };
  if (cargo) { // a supply carrier: a bed with a canvas tilt on hoops
    const w = wid * 0.86, L = len * 0.62, tilt = new THREE.CylinderGeometry(w / 2, w / 2, L, 14, 1, true, -Math.PI / 2, Math.PI); tilt.rotateX(-Math.PI / 2); tilt.scale(1, 0.8, 1);
    H.add(rbox(w + 0.06, 0.5, L + 0.1, 0.03), P, M4(0, deck + 0.2, -len * 0.1)); H.add(tilt, CLOTH, M4(0, deck + 0.45, -len * 0.1)); for (let i = 0; i < 4; i++) { const tor = new THREE.TorusGeometry(w / 2 + 0.01, 0.025, 4, 14, Math.PI); tor.scale(1, 0.8, 1); H.add(tor, DARK, M4(0, deck + 0.45, -len * 0.1 - L / 2 + (i / 3) * L)); }
    for (const e of [-1, 1]) { const end2 = new THREE.CircleGeometry(w / 2, 14, 0, Math.PI); end2.scale(1, 0.8, 1); H.add(end2, { ...CLOTH, k: 0.75 }, M4(0, deck + 0.45, -len * 0.1 + e * L / 2, 0, e > 0 ? 0 : Math.PI)); }
  } else if (sp.turret === 'slab') { // the Maus: a great cast-fronted box of a turret, 200-odd millimetres all round
    const foot: V2[] = [[-a, -b], [-a, b * 0.62], [-a * 0.8, b * 0.93], [-a * 0.4, b * 1.04], [a * 0.4, b * 1.04], [a * 0.8, b * 0.93], [a, b * 0.62], [a, -b]], top: V2[] = [[-a * 0.82, -b * 0.8], [-a * 0.82, b * 0.52], [-a * 0.68, b * 0.72], [-a * 0.36, b * 0.8], [a * 0.36, b * 0.8], [a * 0.68, b * 0.72], [a * 0.82, b * 0.52], [a * 0.82, -b * 0.8]];
    T.add(keep('turret', 'turret', welded(foot, top, 0.06, ht, 0.1)), P); T.add(cyl(a * 0.97, a * 0.97, 0.1, 28), DARK, at(0, 0.03, -b * 0.05));
    cupola(-a * 0.42, -b * 0.28, ht); T.add(cyl(0.3, 0.3, 0.07, 14), PL, at(a * 0.42, ht + 0.03, -b * 0.28)); T.add(rbox(0.3, 0.16, 0.2, 0.04), PD, at(a * 0.4, ht + 0.07, b * 0.36)); T.add(lathe([[0.24, 0], [0.22, 0.1], [0.12, 0.16], [0, 0.17]], 14), PL, at(0, ht, b * 0.1)); // the fan's armoured cap
    T.add(new THREE.SphereGeometry(0.2, 12, 8), PL, at(-a * 0.45, ht * 0.72, b * 0.8)); // rangefinder blister
    for (const s of [-1, 1]) { for (const z of [-0.62, 0.42]) T.add(new THREE.TorusGeometry(0.1, 0.03, 5, 10), STEEL, at(s * a * 0.86, ht * 0.9, b * z, 0, Math.PI / 2)); for (let i = 0; i < 4; i++) T.add(rbox(0.09, 0.62, 0.28, 0.02), RUST, at(s * a * 0.985, ht * 0.42, -b * 0.62 + i * 0.36, 0, 0, s * 0.13)); rail(s, -b * 0.0, b * 0.5, a * 0.93, ht * 0.66); T.add(cyl(0.13, 0.13, 0.05, 12), PD, at(s * a * 0.95, ht * 0.55, b * 0.2, 0, 0, Math.PI / 2 - s * 0.12)); }
    T.add(rbox(twid * 0.8, 0.5, 0.42, 0.04), PD, at(0, ht * 0.36, -b - 0.12)); for (let i = 0; i < 3; i++) T.add(rbox(0.2, 0.42, 0.34, 0.05), i === 1 ? CLOTH : PNT(0x5a6248), at(-0.6 + i * 0.6, ht * 0.62, -b - 0.12)); antenna(a * 0.6, -b * 0.66, ht, 2.6); gy = ht * 0.42; gz = b * 0.98;
  } else if (sp.turret === 'cast') {
    T.add(keep('turret', 'turret', cast(a, b, ht, 2.35, 0.16)), P); T.add(cyl(a * 0.92, a * 0.92, 0.1, 22), DARK, at(0, 0.0, 0)); roof = ht * 0.96; cupola(-a * 0.36, -b * 0.18, roof - 0.04, kind === 'minnow' ? 0.27 : 0.32); T.add(cyl(0.24, 0.24, 0.05, 12), PL, at(a * 0.36, roof - 0.0, -b * 0.2)); T.add(lathe([[0.14, 0], [0.12, 0.08], [0, 0.1]], 10), PL, at(0.05, roof, b * 0.2));
    for (const s of [-1, 1]) rail(s, -b * 0.45, b * 0.3, a * 0.9, ht * 0.55); T.add(rbox(twid * 0.62, 0.34, 0.36, 0.04), PD, at(0, ht * 0.4, -b - 0.08)); T.add(cyl(0.12, 0.12, twid * 0.55, 8), CLOTH, at(0, ht * 0.4 + 0.27, -b - 0.08, 0, 0, Math.PI / 2)); antenna(-a * 0.55, -b * 0.55, ht * 0.7, 1.9); gy = ht * 0.44; gz = b * 0.95;
  } else if (sp.turret === 'weld') {
    const n = kind === 'gallow' ? 0.5 : 0.62, foot: V2[] = [[-a * 0.86, -b], [-a, -b * 0.3], [-a * 0.92, b * 0.45], [-a * n, b], [a * n, b], [a * 0.92, b * 0.45], [a, -b * 0.3], [a * 0.86, -b]], top = foot.map(([x, z]) => [x * 0.74, z * 0.78 - b * 0.06] as V2);
    T.add(keep('turret', 'turret', welded(foot, top, 0.05, ht, 0.06)), P); T.add(cyl(a * 0.88, a * 0.88, 0.1, 22), DARK, at(0, 0.02, 0)); cupola(-a * 0.34, -b * 0.25, ht); T.add(cyl(0.27, 0.27, 0.06, 12), PL, at(a * 0.34, ht + 0.03, -b * 0.25)); T.add(lathe([[0.17, 0], [0.15, 0.09], [0, 0.12]], 10), PL, at(0, ht, b * 0.25));
    for (const s of [-1, 1]) { rail(s, -b * 0.55, b * 0.1, a * 0.9, ht * 0.55); for (let i = 0; i < 3; i++) T.add(rbox(0.07, 0.4, 0.24, 0.02), RUST, at(s * a * 0.93, ht * 0.4, b * 0.0 + i * 0.27 - 0.1, 0, s * 0.1, s * 0.24)); }
    T.add(rbox(twid * 0.72, 0.42, 0.5, 0.04), PD, at(0, ht * 0.42, -b - 0.18)); antenna(a * 0.5, -b * 0.6, ht, 2.3);
    if (kind === 'squid') for (const s of [-1, 1]) for (let i = 0; i < 3; i++) T.add(cyl(0.06, 0.06, 0.36, 8), STEEL, at(s * a * 0.94, ht * 0.78, b * 0.2 + i * 0.17, 0.75, 0, -s * 0.3)); // smoke dischargers
    if (kind === 'gallow') { const red: Style = { c: 0x9a2c20, metal: 0.1, rough: 0.75, paint: 0.4 }; T.add(rbox(twid * 0.5, 0.05, 0.3, 0.02), red, at(0, ht + 0.02, -b * 0.62)); for (const s of [-1, 1]) T.add(box(0.03, 0.14, tl * 0.5), red, at(s * a * 0.87, ht * 0.8, -b * 0.18, 0, s * 0.02, s * 0.24)); // red bars, no mark, and Gallow's row of kettles
      for (let i = 0; i < 4; i++) T.add(lathe([[0, 0], [0.1, 0.01], [0.12, 0.1], [0.07, 0.17], [0, 0.18]], 10), STEEL, at(-0.5 + i * 0.33, ht * 0.66, -b - 0.18)); }
    gy = ht * 0.46; gz = b * 0.95;
  } else if (isCase) { // the Eel: no turret, a long wedge that grows out of the hull
    H.add(keep('turret', 'hull', slab([[tz - b, deck - 0.05], [tz + b, deck - 0.05], [tz + b - 1.35, deck + ht], [tz - b + 0.5, deck + ht]], twid, 0.07)), P);
    cupola(-0.6, -0.4, ht, 0.3); T.add(cyl(0.26, 0.26, 0.05, 12), PL, at(0.6, ht + 0.02, -0.4)); T.add(rbox(0.3, 0.14, 0.22, 0.03), PD, at(-0.55, ht + 0.05, 0.16)); antenna(0.95, -1.0, ht, 2.4); for (const s of [-1, 1]) rail(s, -0.9, 0.2, twid / 2, ht * 0.6);
    H.add(cyl(0.2, 0.2, twid * 0.8, 10), CLOTH, M4(0, deck + 0.2, tz - b - 0.1, 0, 0, Math.PI / 2)); gy = ht * 0.4; gz = b - 0.72;
  } else if (sp.turret === 'open') { // the Octopus: an open fighting compartment round a great howitzer
    for (const s of [-1, 1]) { T.add(slab([[-b, 0], [b * 0.9, 0], [b * 0.62, ht], [-b * 0.8, ht * 0.86]], 0.08, 0.02), P, at(s * a, 0, 0, 0, 0, s * 0.08)); T.add(rbox(0.12, 0.05, tl * 0.72, 0.02), PL, at(s * (a - 0.12), ht * 0.95, -b * 0.08)); for (let i = 0; i < 3; i++) T.add(cyl(0.1, 0.1, 0.5, 8), i ? WOOD : STEEL, at(s * (a - 0.28), 0.3, -b * 0.6 + i * 0.26)); }
    keep('turret', 'turret', welded([[-a, -b], [-a, b * 0.95], [a, b * 0.95], [a, -b]], [[-a * 0.96, -b * 0.9], [-a * 0.96, b * 0.66], [a * 0.96, b * 0.66], [a * 0.96, -b * 0.9]], 0.02, ht * 0.95));
    T.add(rbox(twid * 0.96, ht * 0.62, 0.08, 0.02), PD, at(0, ht * 0.31, -b)); T.add(rbox(twid * 0.96, 0.07, tl * 0.94, 0.02), DARK, at(0, 0.03, 0)); for (const s of [-1, 1]) T.add(slab([[b * 0.86, 0.05], [b * 0.98, 0.05], [b * 0.7, ht], [b * 0.58, ht]], twid * 0.33, 0.02), P, at(s * twid * 0.32, 0, 0)); T.add(rbox(0.5, 0.1, 0.4, 0.03), CLOTH, at(-0.6, 0.42, -b * 0.4)); antenna(a - 0.1, -b * 0.8, ht * 0.7, 2.0); gy = ht * 0.56; gz = b * 0.4;
  } else { // the Pufferfish: an open flak tub
    const n = 8, foot: V2[] = [], top: V2[] = []; for (let i = 0; i < n; i++) { const q = -((i + 0.5) / n) * 6.283; foot.push([Math.sin(q) * a, Math.cos(q) * b]); top.push([Math.sin(q) * a * 1.12, Math.cos(q) * b * 1.1]); }
    keep('turret', 'turret', welded(foot, top, 0.05, ht));
    foot.forEach((f, i) => { if (i === 0 || i === n - 1) { /* the front plates stand lower, for the guns */ } const f2 = foot[(i + 1) % n], t1 = top[i], t2 = top[(i + 1) % n], h = i === n - 1 ? ht * 0.45 : ht, L = (p: V2, q: V2, k: number, y: number, inn = 1) => new THREE.Vector3((p[0] + (q[0] - p[0]) * k) * inn, y, (p[1] + (q[1] - p[1]) * k) * inn), k = h / ht;
      T.add(loft([[L(f, t1, 0, 0.05), L(f2, t2, 0, 0.05), L(f2, t2, 0, 0.05, 0.95), L(f, t1, 0, 0.05, 0.95)], [L(f, t1, k, h), L(f2, t2, k, h), L(f2, t2, k, h, 0.95), L(f, t1, k, h, 0.95)]]), i % 2 ? P : PNT(pc, 0.92)); });
    T.add(cyl(a * 0.94, a * 0.94, 0.08, 20), DARK, at(0, 0.05, 0)); T.add(rbox(0.4, 0.12, 0.4, 0.03), CLOTH, at(0, 0.42, -b * 0.35)); T.add(rbox(0.34, 0.5, 0.08, 0.03), CLOTH, at(0, 0.7, -b * 0.56)); for (const s of [-1, 1]) T.add(rbox(0.26, 0.34, 0.5, 0.03), PNT(0x5a6248), at(s * a * 0.62, 0.28, -b * 0.3)); antenna(a * 0.8, -b * 0.6, ht * 0.8, 1.8); gy = ht * 0.78; gz = b * 0.2;
  }

  // --- gun: a mount that elevates and a barrel that recoils
  const G = new Shop(0, ty + gy, tz + gz), BR = new Shop(0, ty + gy, tz + gz), c = sp.cal, L = sp.gunL, R = M4(0, 0, 0, Math.PI / 2);
  const shield = (g: THREE.BufferGeometry, m?: THREE.Matrix4) => keep('shield', 'gun', g, m);
  if (cargo) keep('turret', 'turret', box(wid * 0.86 + 0.06, 1.5, len * 0.62), M4(0, 0.7, -len * 0.1 - tz));
  if (!cargo) {
    if (sp.turret === 'slab') { G.add(shield(lathe([[0, -0.3], [0.62, -0.3], [0.66, 0.05], [0.5, 0.42], [0.32, 0.62], [0.27, 0.62]], 20), new THREE.Matrix4().makeScale(1.55, 0.86, 1).multiply(R)), P, new THREE.Matrix4().makeScale(1.55, 0.86, 1).multiply(R)); BR.add(lathe([[0.12, 0], [0.115, 1.9], [0.085, 2.5], [0.08, 3.4], [0.075, 3.42], [0.05, 3.42], [0.05, 3.1], [0, 3.1]], 12), STEEL, M4(0.52, -0.02, 0.3, Math.PI / 2)); } // the smaller gun beside the great one
    else if (isCase) G.add(shield(lathe([[0, -0.4], [0.52, -0.4], [0.5, 0], [0.36, 0.34], [0.2, 0.62]], 18), new THREE.Matrix4().makeScale(1.25, 0.95, 1).multiply(R)), PL, new THREE.Matrix4().makeScale(1.25, 0.95, 1).multiply(R));
    else if (sp.turret === 'open') { G.add(rbox(0.62, 0.6, 1.3, 0.06), PD, M4(0, 0, -0.35)); for (const s of [-1, 1]) G.add(cyl(0.09, 0.09, 1.9, 10), STEEL, M4(s * 0.17, 0.4, 0.5, Math.PI / 2)); G.add(shield(rbox(1.2, 0.72, 0.07, 0.02), M4(0, 0.1, 0.7, -0.25)), P, M4(0, 0.1, 0.7, -0.25)); }
    else if (sp.turret === 'flak') G.add(rbox(1.0, 0.34, 0.9, 0.05), PD, M4(0, -0.05, -0.1));
    else if (sp.turret === 'cast') G.add(shield(rbox(twid * 0.42, ht * 0.5, 0.42, 0.14), M4(0, 0, 0.1)), PL, M4(0, 0, 0.1));
    else { G.add(shield(slab([[-0.2, -ht * 0.3], [0.2, -ht * 0.26], [0.32, 0.06], [0.1, ht * 0.32], [-0.2, ht * 0.34]], twid * 0.5, 0.05)), PL); G.add(lathe([[c * 2.6, 0], [c * 2.4, 0.4], [c * 1.7, 0.56]], 14), PL, M4(0, 0, 0.24, Math.PI / 2)); }
    if (sp.turret !== 'flak' && sp.turret !== 'open') G.add(cyl(0.025, 0.025, 0.4, 6), DARK, M4(-twid * 0.16, 0.05, 0.45, Math.PI / 2));
    if (sp.turret === 'flak') for (const x of [-0.42, -0.24, 0.24, 0.42]) { const y = Math.abs(x) > 0.3 ? 0.1 : -0.08; BR.add(lathe([[c * 1.8, -0.2], [c * 1.8, 0.7], [c, 0.75], [c * 0.85, L - 0.25], [c * 1.0, L - 0.22], [c * 2, L], [c * 1.5, L], [c * 0.6, L - 0.2], [0, L - 0.2]], 8), STEEL, M4(x, y, 0, Math.PI / 2)); }
    else {
      const brake = kind !== 'minnow', e = L - (brake ? c * 5.5 : 0), pts: V2[] = [[c * 1.7, 0.2], [c * 1.65, L * 0.3], [c * 1.32, L * 0.32], [c * 1.28, L * 0.62], [c * 1.05, L * 0.64], [c, e]];
      if (brake) pts.push([c * 1.75, e + c * 0.3], [c * 1.75, e + c * 1.5], [c * 1.15, e + c * 1.55], [c * 1.15, e + c * 2.6], [c * 1.75, e + c * 2.65], [c * 1.75, e + c * 3.9], [c * 1.15, e + c * 3.95], [c * 1.15, e + c * 4.7], [c * 1.55, e + c * 4.75], [c * 1.5, L]); else pts.push([c * 1.25, L - 0.12], [c * 1.25, L]);
      pts.push([c * 0.62, L]); BR.add(lathe(pts, 16), PNT(pc, 0.72), R); BR.add(lathe([[c * 0.62, L], [c * 0.6, L - 0.5], [0, L - 0.5]], 12), HOLE, R);
    }
  }
  // --- assemble
  // one drawing for the whole tank: hull, belts, turret, gun and barrel are the bones of a single skin, each corner belonging to one of them
  const base = new THREE.Object3D(), belts = new THREE.Object3D(), skirts = [new THREE.Object3D(), new THREE.Object3D()], bones: THREE.Object3D[] = [base, belts, turret, gun, barrel, ...skirts], skins: THREE.BufferGeometry[] = [];
  const mesh = (s: Shop, to: THREE.Object3D) => { const g = s.bake(), n = g.getAttribute('position').count, I = new Uint16Array(n * 4), W = new Float32Array(n * 4), b = bones.indexOf(to); for (let i = 0; i < n; i++) { I[i * 4] = b; W[i * 4] = 1; } g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); skins.push(g); };
  hull.add(base, belts, ...skirts); skirts.forEach((k, i) => { k.position.set((i ? 1 : -1) * (wid / 2 + 0.05), th + 0.05, 0); if (SK[i].parts.length) mesh(SK[i], k); }); mesh(H, base); mesh(back, belts); turret.position.set(0, ty, tz); hull.add(turret); if (!isCase && !cargo) mesh(T, turret); gun.position.set(0, gy, gz); turret.add(gun); if (!cargo) { mesh(G, gun); mesh(BR, barrel); } gun.add(barrel); muzzle.position.set(0, 0, L + 0.2); gun.add(muzzle);
  const whole = mergeGeometries(skins)!; skins.forEach((g) => g.dispose()); const skin = new THREE.SkinnedMesh(whole, mat), bonesT = new THREE.Skeleton(bones as THREE.Bone[], bones.map(() => new THREE.Matrix4())); skin.bind(bonesT, new THREE.Matrix4()); skin.castShadow = skin.receiveShadow = true; skin.name = 'tank';
  const round = Math.hypot(len / 2, 2) + L; skin.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), round); hull.add(skin);
  for (const im of [links, wheels]) { im.receiveShadow = true; im.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), len * 0.75); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); hull.add(im); }
  const run: [number, number] = [Math.random() * 3, Math.random() * 3], last = [NaN, NaN];
  const nR = road.length, up8 = [new Float32Array(nR), new Float32Array(nR)], moved = [false, false], hang = [0, 0], hangV = [0, 0], q0 = new THREE.Vector3(), z0 = road[0][0], zs = (road[nR - 1][0] - z0) / (nR - 1);
  const ride = (ground: (x: number, z: number) => number, side: number, dt: number) => {
    hull.updateWorldMatrix(true, false); const e = hull.matrixWorld.elements, k = 1 - Math.exp(-dt * 16);
    for (let s = 0; s < 2; s++) { let bump = 0; for (let i = 0; i < nR; i++) { q0.set((s ? 1 : -1) * tx, 0, road[i][0]).applyMatrix4(hull.matrixWorld); const gap = ground(q0.x, q0.z) - q0.y, want = gap < -0.7 ? 0 : Math.max(-0.13, Math.min(0.12, gap / Math.max(0.5, e[5]))), d = (want - up8[s][i]) * k; if (Math.abs(d) > 0.0015) { up8[s][i] += d; moved[s] = true; bump += Math.abs(d); } }
      const out = s ? 1 : -1; hangV[s] += (-hang[s] * 70 - hangV[s] * 4 - out * side * 0.5 + (bump / nR / Math.max(0.004, dt)) * 4) * dt; hang[s] = Math.max(0, Math.min(0.22, hang[s] + hangV[s] * dt)); if (hang[s] === 0 && hangV[s] < 0) hangV[s] *= -0.3; skirts[s].rotation.z = out * hang[s]; }
  };
  const sink = (s: number, z: number) => { const f = Math.max(0, Math.min(nR - 1.001, (z - z0) / zs)), i = Math.floor(f); return up8[s][i] + (up8[s][i + 1] - up8[s][i]) * (f - i); };
  const roll = () => {
    const A = links.instanceMatrix.array, W = wheels.instanceMatrix.array;
    for (let s = 0; s < 2; s++) {
      if (Math.abs(run[s] - last[s]) < 0.002 && !moved[s]) continue; last[s] = run[s]; moved[s] = false; const x = (s ? 1 : -1) * tx;
      // the belt is listed anticlockwise seen from +x's far side, so along the ground it runs forward: links there stay put as the hull moves on
      for (let i = 0; i < nL; i++) { const [z, y, dz, dy] = loop.at(i * pitch - run[s]), o = (s * nL + i) * 16; A[o] = 1; A[o + 5] = -dz; A[o + 6] = dy; A[o + 9] = dy; A[o + 10] = dz; A[o + 12] = x; A[o + 13] = y < wr ? y + sink(s, z) * (1 - Math.max(0, y) / wr) : y; A[o + 14] = z; A[o + 15] = 1; }
      all.forEach(([z, y, r], i) => { const q = run[s] / r, C = Math.cos(q), S2 = Math.sin(q), o = (s * all.length + i) * 16, k = i >= sp.wheels ? r * 0.96 : r; W[o] = tw * 0.62; W[o + 5] = C * k; W[o + 6] = S2 * k; W[o + 9] = -S2 * k; W[o + 10] = C * k; W[o + 12] = x; W[o + 13] = i < nR ? y + up8[s][i] : y; W[o + 14] = z; W[o + 15] = 1; });
      links.instanceMatrix.needsUpdate = wheels.instanceMatrix.needsUpdate = true;
    }
  };
  roll();
  let low = 9, casts = true; for (let i = 0; i < 60; i++) low = Math.min(low, loop.at((i / 60) * loop.len)[1]);
  // what is inside, laid out as in the real thing: driver in the bows, crew and breech in the turret, engine and fuel behind
  const mod = (id: ModuleId, space: Space, x: number, y: number, z: number, hx: number, hy: number, hz: number): Module => ({ id, space, c: new THREE.Vector3(x, y, z), h: new THREE.Vector3(hx, hy, hz) }), my = (cl + deck) / 2, hy = (deck - cl) / 2;
  const modules = [mod('driver', 'hull', -up * 0.22, my, l - gl - 0.35, 0.3, hy * 0.7, 0.35), mod('engine', 'hull', 0, my, -l + (heavy ? 1.5 : 1.05), up * 0.27, hy * 0.7, heavy ? 1.0 : 0.65), mod('ammo', 'hull', up * 0.3, th * 0.95, tz - b * 0.2, 0.2, 0.24, heavy ? 0.7 : 0.45), mod('fuel', 'hull', -up * 0.32, th * 0.95, -l + (heavy ? 2.9 : 1.95), 0.18, 0.24, 0.35)];
  if (!cargo) modules.push(mod('ring', 'turret', 0, -0.02, 0, a * 0.8, 0.07, b * 0.7), mod('breech', 'turret', 0, gy, gz - 0.75, 0.2, 0.2, 0.5), mod('gunner', 'turret', -a * 0.45, ht * 0.4, b * 0.05, 0.24, ht * 0.32, 0.26), mod('loader', 'turret', a * 0.45, ht * 0.4, -b * 0.25, 0.24, ht * 0.32, 0.26));
  const key = kind + (cargo ? '+' : ''), armour = (ARMOUR[key] ??= { parts: forms.map((f) => ({ id: f.id, space: f.space, faces: faces(f.id, f.pos) })), forms, modules, frame: { turret: new THREE.Vector3(0, ty, tz), gun: new THREE.Vector3(0, gy, gz), cal: sp.cal * 1000 } });
  const U = mat.userData.u, wear = { mud: 0.35, dust: 0.4, wet: 0, soot: 0, whip: [0, 0] as [number, number] }; let next = 0; if (sp.turret !== 'flak' && !cargo) U.uMuz.value = tz + gz + L; const hot = new Float32Array(SCARS);
  const scar = (at: THREE.Vector3, dir: THREE.Vector3, size: number, through: boolean) => {
    group.updateMatrixWorld(true); const p = hull.worldToLocal(at.clone()), up = p.y > ty && !isCase && !cargo, on = up ? turret : hull; if (up) p.copy(turret.worldToLocal(at.clone())).add(new THREE.Vector3(0, ty, tz));
    const d = dir.clone().transformDirection(on.matrixWorld.clone().invert()), i = next++ % SCARS; U.uScar.value[i].set(p.x, p.y, p.z, size); hot[i] = through ? 1 : -1; U.uGash.value[i].set(d.x, d.y, d.z, hot[i]); U.uN.value = Math.min(SCARS, next);
  };
  const age = (dt: number) => { U.uWear.value.set(wear.mud, wear.dust, wear.wet, wear.soot); U.uWhip.value.x = wear.whip[0]; U.uWhip.value.y = wear.whip[1]; for (let i = 0; i < U.uN.value; i++) if (hot[i] > 0) { hot[i] = Math.max(0.0001, hot[i] - dt / 9); U.uGash.value[i].w = hot[i]; } };
  return { apart: () => { skin.boundingSphere!.radius = 45; }, armour, scar, wear, age, low: low - 0.03, far: (d) => { const cast = d < 240; if (cast !== casts) { casts = skin.castShadow = cast; } links.visible = d < 60; wheels.visible = d < 140; belts.scale.x = d < 60 ? 1 : 1.06; }, group, hull, turret, gun, barrel, muzzle, run, roll, ride, burn: (v) => { mat.userData.u.uBurn.value = v; }, dispose: () => { whole.dispose(); bonesT.dispose(); mat.dispose(); links.dispose(); wheels.dispose(); } };
}
