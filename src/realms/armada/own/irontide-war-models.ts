// Iron Tide's authored models (Owner Playtest Feedback #1, item 1): aircraft and bridges, built in code
// and dressed in the graded CC0 photo textures (docs/assets.md), for a grounded War Thunder / World of Tanks look.
// No insignia anywhere, ever (docs/core-canon.md): every mark is painted out.
import * as THREE from 'three';
import { materials } from './irontide-war-buildings';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import stoneC from '../../../assets/textures/iron/stone_color.jpg?url';
import stoneN from '../../../assets/textures/iron/stone_normal.jpg?url';
import gravelC from '../../../assets/textures/iron/gravel_color.jpg?url';
import gravelN from '../../../assets/textures/iron/gravel_normal.jpg?url';
import rustC from '../../../assets/textures/iron/rust_color.jpg?url';
import concreteC from '../../../assets/textures/iron/concrete_color.jpg?url';
import concreteN from '../../../assets/textures/iron/concrete_normal.jpg?url';

const L = new THREE.TextureLoader(), texC = new Map<string, THREE.Texture>();
function tex(url: string, srgb: boolean) { let t = texC.get(url); if (!t) { t = L.load(url); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; texC.set(url, t); } return t; }

/** UVs that keep a constant texel density on a box (metres per tile) */
function boxUV(g: THREE.BoxGeometry, w: number, h: number, d: number, tile: number) {
  const uv = g.getAttribute('uv') as THREE.BufferAttribute, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tile, uv.getY(i) * dims[f][1] / tile); }
  return g;
}
function mesh(g: THREE.BufferGeometry, m: THREE.Material) { const x = new THREE.Mesh(g, m); x.castShadow = x.receiveShadow = true; return x; }
function bx(w: number, h: number, d: number, m: THREE.Material, tile = 2) { return mesh(boxUV(new THREE.BoxGeometry(w, h, d), w, h, d, tile), m); }

export { makeTank, tankSize, tankTracks, type TankKind, type TankModel } from './irontide-war-tankModel';
/** merge a group's direct mesh children by material (skipping the given child groups) */
function mergeChildren(g: THREE.Object3D, ...keep: THREE.Object3D[]) {
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>(), drop: THREE.Object3D[] = [];
  for (const c of g.children) {
    const m = c as THREE.Mesh; if (!m.isMesh || keep.includes(c)) continue;
    c.updateMatrix(); const geo = m.geometry.clone().applyMatrix4(c.matrix);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(k === 'color' && (m.material === paints || m.material === metals))) geo.deleteAttribute(k);
    const ng = geo.index ? geo.toNonIndexed() : geo;
    const mat = m.material as THREE.Material; if (!by.has(mat)) by.set(mat, []); by.get(mat)!.push(ng); drop.push(c);
  }
  for (const c of drop) g.remove(c);
  for (const [mat, list] of by) { const merged = mergeGeometries(list, false); if (merged) g.add(mesh(merged, mat)); }
}

// ---------------------------------------------------------------- aircraft
export interface PlaneModel { group: THREE.Group; prop: THREE.Object3D; muzzles: THREE.Object3D[] }
/** what the wings are covered in: folded paper, ruled and written on, creased and dog-eared (yours); doped red cloth (theirs) */
const skins = new Map<boolean, THREE.MeshStandardMaterial>();
function skin(enemy: boolean) {
  let m = skins.get(enemy); if (m) return m;
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d')!, b = document.createElement('canvas'); b.width = b.height = 512; const y = b.getContext('2d')!;
  let r = 7; const R = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
  x.fillStyle = enemy ? '#5e1c18' : '#e9dfc6'; x.fillRect(0, 0, 512, 512); y.fillStyle = '#808080'; y.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { const s = 10 + R() * 70; x.fillStyle = enemy ? `rgba(${R() < 0.5 ? '20,8,6' : '150,70,50'},0.05)` : `rgba(${R() < 0.6 ? '140,110,60' : '255,250,235'},0.05)`; x.beginPath(); x.ellipse(R() * 512, R() * 512, s, s * (0.3 + R() * 0.7), R() * 3, 0, 7); x.fill(); }
  if (!enemy) { // a page out of a book: blue rules, a red margin, lines of someone's handwriting
    x.strokeStyle = 'rgba(70,110,160,0.35)'; x.lineWidth = 1.4; for (let i = 1; i < 24; i++) { x.beginPath(); x.moveTo(0, i * 21.3); x.lineTo(512, i * 21.3 + 1); x.stroke(); }
    x.strokeStyle = 'rgba(170,60,50,0.5)'; x.beginPath(); x.moveTo(60, 0); x.lineTo(60, 512); x.stroke(); x.strokeStyle = 'rgba(40,40,70,0.55)'; x.lineWidth = 1.3;
    for (let i = 1; i < 23; i++) { if (R() < 0.2) continue; let px = 70; while (px < 340 + R() * 130) { const w = 10 + R() * 34; x.beginPath(); for (let k = 0; k <= w; k += 2.5) x.lineTo(px + k, i * 21.3 - 3 - Math.abs(Math.sin(k * 0.9 + i)) * 6 * (0.5 + R() * 0.7)); x.stroke(); px += w + 9; } }
  }
  // ribs under the skin, and the creases it was folded on
  for (let i = 0; i <= 8; i++) { const g = y.createLinearGradient(i * 64 - 9, 0, i * 64 + 9, 0); g.addColorStop(0, 'rgba(128,128,128,0)'); g.addColorStop(0.5, 'rgba(230,230,230,0.9)'); g.addColorStop(1, 'rgba(128,128,128,0)'); y.fillStyle = g; y.fillRect(i * 64 - 9, 0, 18, 512); x.fillStyle = enemy ? 'rgba(20,6,4,0.25)' : 'rgba(110,86,50,0.2)'; x.fillRect(i * 64 - 1, 0, 2, 512); }
  for (const [ax, ay, bx2, by] of enemy ? [] : [[0, 256, 512, 250], [256, 0, 256, 512], [0, 0, 256, 256], [512, 0, 256, 256]]) for (const [k, st, w] of [[y, '#202020', 4], [x, 'rgba(120,96,56,0.4)', 2]] as [CanvasRenderingContext2D, string, number][]) { k.strokeStyle = st; k.lineWidth = w; k.beginPath(); k.moveTo(ax, ay); k.lineTo(bx2, by); k.stroke(); }
  const t = new THREE.CanvasTexture(c), u = new THREE.CanvasTexture(b); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; for (const q of [t, u]) q.wrapS = q.wrapT = THREE.RepeatWrapping;
  m = new THREE.MeshStandardMaterial({ map: t, bumpMap: u, bumpScale: 2, roughness: enemy ? 0.6 : 0.9, side: THREE.DoubleSide }); skins.set(enemy, m); return m;
}
/** a wing: a real aerofoil in section, rounded at the tips, with a little upward lean */
function wing(span: number, chord: number, thick: number, lean: number) {
  const nS = 14, prof: [number, number][] = [[-0.5, 0], [-0.2, 0.55], [0.15, 1], [0.38, 0.8], [0.5, 0.15], [0.38, -0.12], [0, -0.05]], P: number[] = [], U: number[] = [], I: number[] = [], m = prof.length;
  for (let i = 0; i <= nS; i++) { const s = i / nS * 2 - 1, tip = Math.sqrt(Math.max(0.02, 1 - Math.max(0, (Math.abs(s) - 0.8) / 0.2) ** 2)); for (const [z, y] of prof) { P.push(s * span / 2, y * thick * tip + Math.abs(s) * lean, z * chord * (0.35 + 0.65 * tip)); U.push((s * 0.5 + 0.5) * span / 4, z * chord / 2.4 + (y > 0.05 ? 0.3 : 0.8)); } }
  for (let i = 0; i < nS; i++) for (let k = 0; k < m; k++) { const a = i * m + k, b = i * m + (k + 1) % m, c = a + m, d = b + m; I.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** your plane is the paper plane's grown-up self, folded out of a written page; the enemy flies dark-red triplanes */
export function makePlane(enemy: boolean): PlaneModel {
  const group = new THREE.Group(), cloth = skin(enemy), std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);
  const wood = std({ color: enemy ? 0x2a1a16 : 0x7a5230, roughness: 0.65 }), metal = std({ color: 0x4a4744, roughness: 0.38, metalness: 0.85 }), dark = std({ color: 0x1a1614, roughness: 0.9 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => { const q = mesh(g, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); group.add(q); return q; };
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material) => { const d = b.clone().sub(a), q = add(new THREE.CylinderGeometry(r, r, d.length(), 5), m, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); }, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const fus = new THREE.LatheGeometry([[0.05, -3.3], [0.2, -2.9], [0.42, -1.6], [0.56, -0.5], [0.58, 0.5], [0.5, 1.35]].map(([r, y]) => new THREE.Vector2(r, y)), 12); fus.rotateX(Math.PI / 2); fus.scale(0.86, 1.12, 1); add(fus, cloth, 0, 0, 0);
  // the cowling, the cylinders standing out round it, the exhausts
  add(new THREE.CylinderGeometry(0.52, 0.56, 0.6, 16).rotateX(Math.PI / 2), metal, 0, 0, 1.6); add(new THREE.CircleGeometry(0.42, 16), dark, 0, 0, 1.92);
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; add(new THREE.CylinderGeometry(0.075, 0.075, 0.4, 6), dark, Math.sin(a) * 0.42, Math.cos(a) * 0.42, 1.84, 0, 0, -a); } for (const s of [-1, 1]) add(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6).rotateX(Math.PI / 2 - 0.12), metal, s * 0.5, -0.24, 1.1);
  const levels = enemy ? [[0.95, 6.0], [0.22, 5.4], [-0.45, 4.9]] : [[0.98, 7.8], [-0.36, 7.0]]; for (const [y, span] of levels) add(wing(span, 1.35, 0.13, enemy ? 0 : 0.2), cloth, 0, y, 0.55 + y * 0.25);
  const top = levels[0][0], low = levels[levels.length - 1][0], sx = enemy ? 2.1 : 2.6, dy = enemy ? 0 : 0.14;
  for (const s of [-1, 1]) {
    for (const z of [0.15, 0.95]) rod(V(s * sx, low + dy, z - 0.1), V(s * sx, top + dy, z + 0.2), 0.035, wood);
    if (!enemy) for (const [a, b] of [[V(s * sx, low + dy, 0.1), V(s * 0.5, top, 0.4)], [V(s * sx, top + dy, 0.4), V(s * 0.5, low, 0.2)], [V(s * sx, low + dy, 0.9), V(s * 0.5, top, 1.1)]]) rod(a, b, 0.009, metal);
    rod(V(s * 0.3, 0.45, 0.6), V(s * 0.45, top, 0.75), 0.03, wood); rod(V(s * 0.35, -0.4, 0.9), V(s * 0.72, -1.2, 1.0), 0.035, wood); rod(V(s * 0.35, -0.4, 0.2), V(s * 0.72, -1.2, 1.0), 0.03, wood);
    const wh = add(new THREE.TorusGeometry(0.28, 0.075, 7, 16), dark, s * 0.78, -1.22, 1.0, 0, Math.PI / 2); void wh; add(new THREE.CylinderGeometry(0.25, 0.25, 0.05, 14), cloth, s * 0.78, -1.22, 1.0, 0, 0, Math.PI / 2);
    add(new THREE.CylinderGeometry(0.035, 0.04, 1.1, 6).rotateX(Math.PI / 2), metal, s * 0.2, 0.62, 1.15);
  }
  rod(V(-0.78, -1.22, 1), V(0.78, -1.22, 1), 0.03, wood); rod(V(0, -0.2, -3.0), V(0, -0.62, -3.25), 0.025, wood);
  add(wing(2.7, 0.95, 0.05, 0), cloth, 0, 0.12, -2.9); const fin = wing(1.5, 0.95, 0.04, 0); fin.rotateZ(Math.PI / 2); add(fin, cloth, 0, 0.45, -3.0);
  // the pilot's place: a padded rim, a scrap of windscreen, a scarf
  add(new THREE.TorusGeometry(0.33, 0.055, 7, 16).rotateX(Math.PI / 2), wood, 0, 0.56, -0.55); add(new THREE.CircleGeometry(0.31, 14).rotateX(-Math.PI / 2), dark, 0, 0.55, -0.55);
  add(new THREE.SphereGeometry(0.19, 12, 9), std({ color: enemy ? 0x3a2c24 : 0x8a5a34, roughness: 0.7 }), 0, 0.74, -0.58); add(new THREE.PlaneGeometry(0.16, 1.0, 1, 1).rotateX(1.35), std({ color: enemy ? 0x2a2a2a : 0xb0402e, roughness: 0.95, side: THREE.DoubleSide }), 0.05, 0.72, -1.2, 0, 0.12);
  const prop = new THREE.Group(); prop.position.set(0, 0, 2.05); mergeChildren(group);
  for (const s of [0, Math.PI]) { const bl = mesh(new THREE.CylinderGeometry(0.05, 0.12, 1.15, 6).scale(1, 1, 0.35), wood); bl.position.set(-Math.sin(s) * 0.58, Math.cos(s) * 0.58, 0); bl.rotation.set(0, 0.5, s); prop.add(bl); }
  prop.add(new THREE.Mesh(new THREE.CircleGeometry(1.2, 28), new THREE.MeshBasicMaterial({ color: 0x8a7a6a, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }))); const hub = mesh(new THREE.SphereGeometry(0.14, 10, 8), metal); prop.add(hub); group.add(prop);
  return { group, prop, muzzles: [-0.2, 0.2].map((x) => { const m = new THREE.Object3D(); m.position.set(x, 0.62, 2.0); group.add(m); return m; }) };
}

/** an air-to-air missile, nose toward +z */
export function makeMissile(): THREE.Group {
  const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.5, metalness: 0.3 }), red = new THREE.MeshStandardMaterial({ color: 0xb03a2a, roughness: 0.6 });
  const tube = mesh(new THREE.CylinderGeometry(0.14, 0.14, 2, 10), body); tube.rotation.x = Math.PI / 2; g.add(tube);
  const nose = mesh(new THREE.ConeGeometry(0.14, 0.5, 10), red); nose.rotation.x = Math.PI / 2; nose.position.z = 1.25; g.add(nose);
  for (let i = 0; i < 4; i++) { const f = bx(0.55, 0.04, 0.5, red, 1), h = new THREE.Group(); f.position.set(0.3, 0, -0.8); h.rotation.z = (i / 4) * Math.PI * 2 + Math.PI / 4; h.add(f); g.add(h); }
  return g;
}

/** a bomb, nose toward +z: a fat body, a tail cone and a ring of fins */
export function makeBomb(): THREE.Group {
  const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: 0x4e5540, roughness: 0.55, metalness: 0.35 }), band = new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.6 });
  const m = mesh(new THREE.LatheGeometry([[0, -0.85], [0.1, -0.8], [0.2, -0.45], [0.27, 0], [0.27, 0.35], [0.2, 0.65], [0.08, 0.82], [0, 0.85]].map(([r, y]) => new THREE.Vector2(r, y)), 12).rotateX(Math.PI / 2), body); g.add(m);
  const ring = mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.07, 12, 1, true).rotateX(Math.PI / 2), band); ring.position.z = 0.32; g.add(ring); const hoop = mesh(new THREE.TorusGeometry(0.27, 0.02, 5, 14), body); hoop.position.z = -0.82; g.add(hoop);
  for (let i = 0; i < 4; i++) { const f = mesh(new THREE.BoxGeometry(0.54, 0.02, 0.32), body); f.position.z = -0.8; f.rotation.z = (i * Math.PI) / 4; g.add(f); } g.scale.setScalar(1.25); return g;
}

// ---------------------------------------------------------------- buildings
let concMat: THREE.MeshStandardMaterial | null = null;
let stoneM: THREE.MeshStandardMaterial | null = null, cobM: THREE.MeshStandardMaterial | null = null;
export const stone = () => stoneM ??= new THREE.MeshStandardMaterial({ map: tex(stoneC, true), normalMap: tex(stoneN, false), color: 0xe4dcc8, roughness: 0.93 }), cobble = () => cobM ??= new THREE.MeshStandardMaterial({ map: tex(gravelC, true), normalMap: tex(gravelN, false), color: 0xffffff, roughness: 0.95 });
export function concrete() { return concMat ??= new THREE.MeshStandardMaterial({ map: tex(concreteC, true), normalMap: tex(concreteN, false), color: 0xb4aa98, roughness: 0.9 }); }
/** where along a bridge its two piers stand (the river breaks on them: world3d) */
export const pierSpots = (len: number) => { const s = (len * 0.72 - 8) / 3; return [-(s + 4) / 2, (s + 4) / 2]; };
/** a stone road bridge: three arches standing in the river, cutwaters, parapets with posts, a worn cobbled deck */
export function makeBridge(len: number, drop: number): THREE.Group {
  const g = new THREE.Group(), st = stone(), n = 3, pier = 4, span = (len * 0.72 - pier * (n - 1)) / n, x0 = -(span * n + pier * (n - 1)) / 2, spring = -drop * 0.55, rise = Math.min(span / 2, drop * 0.55 - 1.1);
  const sh = new THREE.Shape(); sh.moveTo(-len / 2, 0.35); sh.lineTo(-len / 2, -drop); let x = x0; // the side, with the arches cut up into it
  for (let i = 0; i < n; i++) { sh.lineTo(x, -drop); sh.lineTo(x, spring); for (let k = 1; k <= 14; k++) { const a = Math.PI * (1 - k / 14); sh.lineTo(x + span / 2 + Math.cos(a) * span / 2, spring + Math.sin(a) * rise); } sh.lineTo(x + span, -drop); x += span + pier; }
  sh.lineTo(len / 2, -drop); sh.lineTo(len / 2, 0.35); sh.closePath();
  const body = new THREE.ExtrudeGeometry(sh, { depth: 8, bevelEnabled: false }); body.translate(0, 0, -4); body.rotateY(Math.PI / 2); const uv = body.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 3.2, uv.getY(i) / 3.2); g.add(mesh(body, st));
  const deck = bx(7.2, 0.1, len, cobble(), 3); deck.position.y = 0.38; g.add(deck);
  for (const s of [-1, 1]) {
    const rail = bx(0.42, 0.85, len, st, 2.6), cap = bx(0.6, 0.16, len, concrete(), 2.6), band = bx(0.3, 0.3, len, concrete(), 2.6); rail.position.set(s * 3.85, 0.8, 0); cap.position.set(s * 3.85, 1.3, 0); band.position.set(s * 4.08, 0.12, 0); g.add(rail, cap, band);
    for (let i = 0; i < n - 1; i++) { const z = x0 + span * (i + 1) + pier * (i + 0.5), cut = mesh(new THREE.CylinderGeometry(pier * 0.42, pier * 0.62, drop - 1.2, 4), st), top = mesh(new THREE.ConeGeometry(pier * 0.5, 1.0, 4), concrete()); cut.position.set(s * 4.2, -drop + (drop - 1.2) / 2, z); top.position.set(s * 4.2, -0.75, z); g.add(cut, top); }
    for (const q of [-1, 1]) { const post = bx(0.9, 1.9, 0.9, st, 2.2), hat = mesh(new THREE.ConeGeometry(0.78, 0.55, 4).rotateY(Math.PI / 4), concrete()); post.position.set(s * 3.85, 0.95, q * (len / 2 - 0.45)); hat.position.set(s * 3.85, 2.15, q * (len / 2 - 0.45)); g.add(post, hat); }
  }
  mergeChildren(g); return g;
}

// ---------------------------------------------------------------- things to blow up or keep standing
let plateM: THREE.MeshStandardMaterial | null = null;
const plate = () => plateM ??= new THREE.MeshStandardMaterial({ map: tex(rustC, true), color: 0xc8c4b8, roughness: 0.8, metalness: 0.35 });
const flat = new Map<string, THREE.MeshStandardMaterial>();
const paints = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.03 }), metals = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.52, metalness: 0.6 }), flats = new Set<THREE.Material>();
const paint = (c: number, r = 0.85, m = 0.1) => { const k = `${c}|${r}|${m}`; let q = flat.get(k); if (!q) flat.set(k, q = new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m })); flats.add(q); return q; };
class Kit {
  readonly g = new THREE.Group();
  add(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const q = mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); this.g.add(q); return this; }
  box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { const q = bx(w, h, d, m, 2.4); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); this.g.add(q); return this; }
  cyl(r0: number, r1: number, h: number, m: THREE.Material, x: number, y: number, z: number, rx = 0, rz = 0, n = 16) { return this.add(new THREE.CylinderGeometry(r1, r0, h, n), m, x, y, z, rx, 0, rz); }
  /** one drawing for all plain paint and one for all plain metal, the colour kept on the corners */
  done() { for (const o of this.g.children) { const m = o as THREE.Mesh, p = m.material as THREE.MeshStandardMaterial; if (!m.isMesh || !flats.has(p)) continue; const n = m.geometry.getAttribute('position').count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.color.toArray(c, i * 3); m.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); m.material = p.metalness > 0.35 ? metals : paints; } mergeChildren(this.g); return this.g; }
}
/** a fuel dump: two tanks on cradles, a pump, drums, netting over the lot */
export function makeDump(): THREE.Group {
  const k = new Kit(), p = plate(), dk = paint(0x2a2622), wood = paint(0x5a4632, 0.95, 0), drum = paint(0x5c2f1c, 0.7, 0.4);
  for (const s of [-1, 1]) { k.cyl(1.25, 1.25, 6, p, s * 1.7, 1.75, 0, Math.PI / 2, 0, 20); for (const z of [-3, 3]) k.add(new THREE.SphereGeometry(1.25, 18, 8, 0, 6.29, 0, Math.PI / 2).scale(1, 0.35, 1), p, s * 1.7, 1.75, z, z > 0 ? Math.PI / 2 : -Math.PI / 2); for (const z of [-2, 0, 2]) { k.box(2.3, 0.7, 0.3, wood, s * 1.7, 0.35, z); k.add(new THREE.TorusGeometry(1.27, 0.05, 5, 20), dk, s * 1.7, 1.75, z); } k.cyl(0.22, 0.22, 0.5, dk, s * 1.7, 3.1, 0.6); k.cyl(0.06, 0.06, 3.2, dk, s * 0.4, 0.6, 2.4, Math.PI / 2, 0, 6); }
  k.box(1.1, 1.3, 1.1, p, 0, 0.65, 3.6); k.cyl(0.05, 0.05, 1.2, dk, 0, 1.9, 3.6, 0, 0, 6);
  for (const [x, z, l] of [[-3.8, 2, 0], [-4.3, 1.2, 0], [-3.7, 0.9, 0], [3.9, -1.8, 0], [4.4, -1.1, 0], [3.7, -0.7, 1], [-1, -4.2, 1], [1.2, -4.4, 0]]) l ? k.cyl(0.32, 0.32, 0.95, drum, x, 0.34, z, Math.PI / 2, 0.6, 12) : k.cyl(0.32, 0.32, 0.95, drum, x, 0.48, z, 0, 0, 12);
  for (const [x, z] of [[-3.6, -3.6], [3.6, -3.6], [-3.6, 3.6], [3.6, 3.6]]) k.cyl(0.06, 0.08, 4.4, wood, x, 2.1, z, 0, 0, 6);
  const net = new THREE.PlaneGeometry(8.2, 8.2, 10, 10).rotateX(-Math.PI / 2), P = net.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) P.setY(i, 4.2 - (1 - Math.max(Math.abs(P.getX(i)), Math.abs(P.getZ(i))) / 4.1) * 0.7 + Math.sin(P.getX(i) * 3.1 + P.getZ(i) * 2.3) * 0.12); net.computeVertexNormals();
  k.add(net, netting()); return k.done();
}
let netM: THREE.MeshStandardMaterial | null = null;
/** camouflage netting: scraps of cloth tied into holes */
function netting() {
  if (netM) return netM; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; let r = 11; const R = () => { r = (r * 1664525 + 1013904223) >>> 0; return r / 4294967296; };
  x.strokeStyle = 'rgba(60,54,38,1)'; x.lineWidth = 2; for (let i = 0; i < 256; i += 16) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); }
  for (let i = 0; i < 420; i++) { x.fillStyle = ['#4d5130', '#6b6640', '#3a3f28', '#77693f'][Math.floor(R() * 4)]; x.save(); x.translate(R() * 256, R() * 256); x.rotate(R() * 6); x.fillRect(-9, -3, 18 + R() * 8, 5 + R() * 4); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return netM = new THREE.MeshStandardMaterial({ map: t, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 1 });
}
/** Low Lantern: a harbour lamp on a timber tower, with sandbags at its foot; `lamp` is the glass */
export function makeLantern(): { group: THREE.Group; lamp: THREE.MeshStandardMaterial } {
  const k = new Kit(), wood = paint(0x54402c, 0.95, 0), st = stone(), p = plate(), bag = paint(0x8a7c5c, 1, 0);
  k.cyl(3.4, 3, 1.6, st, 0, 0.8, 0, 0, 0, 14); for (const a of [0, 1, 2, 3]) { const c = Math.cos(a * Math.PI / 2 + 0.785), s = Math.sin(a * Math.PI / 2 + 0.785); k.add(new THREE.CylinderGeometry(0.16, 0.2, 11, 8), wood, c * 1.75, 6.8, s * 1.75, -s * 0.1 * 1, 0, c * 0.1); }
  for (const y of [4, 7, 10]) { const w = 3.3 - y * 0.16; for (const [x, z, r] of [[0, w / 2, 0], [0, -w / 2, 0], [w / 2, 0, 1], [-w / 2, 0, 1]]) { k.box(r ? 0.12 : w, 0.16, r ? w : 0.12, wood, x, y, z); k.box(r ? 0.08 : 0.12, 3.5, r ? 0.12 : 0.08, wood, x, y - 1.5, z, r ? 0.7 : 0, 0, r ? 0 : 0.7); } }
  k.cyl(1.9, 1.9, 0.2, wood, 0, 12.2, 0, 0, 0, 14); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; k.cyl(0.035, 0.035, 1, p, Math.cos(a) * 1.8, 12.8, Math.sin(a) * 1.8, 0, 0, 5); if (i % 2) k.cyl(0.05, 0.05, 1.9, p, Math.cos(a) * 0.95, 13.3, Math.sin(a) * 0.95, 0, 0, 5); }
  k.add(new THREE.TorusGeometry(1.8, 0.04, 5, 24).rotateX(Math.PI / 2), p, 0, 13.3, 0).add(new THREE.ConeGeometry(1.35, 1.1, 14), p, 0, 14.8, 0).cyl(1.1, 1.1, 0.16, p, 0, 12.4, 0);
  for (let l = 0; l < 3; l++) for (let i = 0; i < 26; i++) { const a = (i + l * 0.5) / 26 * 6.283; if (Math.abs(Math.sin(a * 2)) > 0.96) continue; k.add(new THREE.SphereGeometry(0.42, 7, 5).scale(1.25, 0.5, 0.7), bag, Math.cos(a) * 4.7, 0.25 + l * 0.36, Math.sin(a) * 4.7, 0, -a + Math.PI / 2); }
  const lamp = new THREE.MeshStandardMaterial({ color: 0xfff0c8, emissive: 0xffc870, emissiveIntensity: 5, roughness: 0.3 }), g = k.done(); const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 1.7, 14), lamp); glass.position.y = 13.3; g.add(glass); return { group: g, lamp };
}
/** a windmill on a village's edge: a stone foot, a limewashed tower leaning in as it rises, a boarded gallery, a shingled cap and four lattice sails (which turn: spin their z) */
export function makeWindmill(): { group: THREE.Group; sails: THREE.Group } {
  const M = materials(), k = new Kit(), st = stone(), wood = paint(0x4e3a28, 0.95, 0), dark = paint(0x17130f, 1, 0), cloth = paint(0xb8ab8c, 1, 0), wrap = (r0: number, r1: number, h: number, tile: number, n = 20, rows = 1) => { const g = new THREE.CylinderGeometry(r1, r0, h, n, rows, true), uv = g.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 6.283 * (r0 + r1)) / 2 / tile, (uv.getY(i) * h) / tile); return tone(g, h); },
    // limewash goes grey and green toward the ground and streaks under the cap; (these materials want a colour on every corner)
    tone = (g: THREE.BufferGeometry, h = 0) => { const p = g.getAttribute('position'), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = h ? p.getY(i) / h + 0.5 : 1, a = Math.sin(p.getX(i) * 5) * 0.04, d = h ? 0.7 + 0.3 * Math.min(1, y * 2.2) - Math.max(0, y - 0.9) * 1.4 + a : 0.92 + a; c.set([d, d, d * 0.97], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; };
  k.add(wrap(3.35, 3.15, 2.6, 2.6), st, 0, 0.7, 0).cyl(3.3, 3.2, 0.16, st, 0, 2.06, 0, 0, 0, 20);
  k.cyl(4.0, 4.0, 0.14, wood, 0, 4.3, 0, 0, 0, 20); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283, c = Math.cos(a), s = Math.sin(a); k.box(0.1, 1.0, 0.1, wood, c * 3.85, 4.85, s * 3.85, 0, -a); if (i % 2) k.add(new THREE.BoxGeometry(0.14, 1.7, 0.14), wood, c * 3.3, 3.55, s * 3.3, 0, -a, -0.62); }
  k.add(new THREE.TorusGeometry(3.85, 0.055, 5, 32).rotateX(Math.PI / 2), wood, 0, 5.36, 0).add(new THREE.TorusGeometry(3.85, 0.04, 5, 32).rotateX(Math.PI / 2), wood, 0, 4.9, 0).cyl(2.2, 2.3, 0.35, wood, 0, 11.7, 0, 0, 0, 20);
  k.box(1.3, 2.2, 0.3, wood, 0, 1.1, 3.22, -0.07); k.box(1.0, 1.95, 0.34, dark, 0, 1.0, 3.24, -0.07); for (const [a, y, r] of [[0, 6.3, 2.72], [2.2, 7.6, 2.58], [4.1, 6.6, 2.68], [0.1, 9.3, 2.4], [3.2, 9.7, 2.36]]) { const s = Math.sin(a), c = Math.cos(a); k.box(0.85, 1.15, 0.2, wood, s * r, y, c * r, -0.1, a); k.box(0.6, 0.9, 0.24, dark, s * r, y, c * r, -0.1, a); }
  const cap = new THREE.LatheGeometry([[2.55, 0], [2.45, 0.35], [2.05, 1.15], [1.3, 1.85], [0.45, 2.3], [0, 2.4]].map(([x, y]) => new THREE.Vector2(x, y)), 20), uv = cap.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 1.1); k.cyl(0.28, 0.28, 2.6, wood, 0, 12.6, 2.2, Math.PI / 2 - 0.1, 0, 10).box(0.24, 0.24, 6.6, wood, 0, 12.2, -1.8, 0.55); k.box(1.6, 0.9, 0.16, wood, 0, 12.45, 2.34);
  const v = new Kit(); v.add(new THREE.SphereGeometry(0.42, 12, 8), wood, 0, 0, 0.1); for (let q = 0; q < 4; q++) { const a = (q * Math.PI) / 2, put = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material = wood) => v.add(new THREE.BoxGeometry(w, h, d), m, x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z, 0, 0, a); put(0.2, 8.4, 0.2, 0, 4.2, 0); for (let i = 0; i < 9; i++) put(1.75, 0.06, 0.06, 0.7, 1.7 + i * 0.8, 0.02); for (const x of [0.55, 1.5]) put(0.06, 6.5, 0.06, x, 4.9, 0.05); if (q !== 2) put(1.35, q === 1 ? 3.6 : 6.3, 0.02, 0.8, q === 1 ? 3.6 : 4.9, 0.09, cloth); }
  const sails = v.done(), group = k.done(); for (const [g, m, y] of [[wrap(3.0, 2.05, 9.6, 3, 20, 8), M.plaster, 6.8], [tone(cap), M.roof, 11.85]] as const) { const q = mesh(g, m); q.position.y = y; group.add(q); } sails.position.set(0, 12.72, 3.55); sails.rotation.x = -0.1; group.add(sails); return { group, sails };
}
export type CarKind = 'engine' | 'flak' | 'gun' | 'freight';
/** the armoured train, a wagon at a time; nose toward +z, standing on the rails; the turret (if it has one) turns */
export function makeCar(kind: CarKind): { group: THREE.Group; turret: THREE.Group | null } {
  const k = new Kit(), p = plate(), dk = paint(0x23201d, 0.8, 0.4), st = paint(0x6a645c, 0.4, 0.8), wood = paint(0x4c3a2a, 0.95, 0), cl = paint(0x6a6248, 1, 0); let turret: THREE.Group | null = null;
  k.box(2.5, 0.35, 9.6, dk, 0, 1.05, 0); for (const z of [-3.6, -2.2, 2.2, 3.6]) for (const s of [-1, 1]) k.cyl(0.46, 0.46, 0.14, st, s * 0.78, 0.46, z, 0, Math.PI / 2, 14); for (const z of [-4.95, 4.95]) for (const s of [-1, 1]) k.cyl(0.17, 0.17, 0.35, dk, s * 0.7, 1.05, z, Math.PI / 2, 0, 10); k.box(0.18, 0.15, 1.2, dk, 0, 0.95, -5.3);
  const skirt = () => { for (const s of [-1, 1]) k.box(0.1, 0.85, 8.6, p, s * 1.38, 0.95, 0, 0, 0, s * 0.08); };
  if (kind === 'engine') {
    k.cyl(1.02, 1.02, 6, p, 0, 2.35, 1.5, Math.PI / 2, 0, 20).cyl(1.06, 1.06, 0.5, dk, 0, 2.35, 4.4, Math.PI / 2, 0, 20).add(new THREE.SphereGeometry(0.9, 16, 8, 0, 6.29, 0, 1.57).scale(1, 0.25, 1), dk, 0, 2.35, 4.64, Math.PI / 2); k.cyl(0.32, 0.42, 1.0, dk, 0, 3.7, 3.9).cyl(0.46, 0.4, 0.2, dk, 0, 4.25, 3.9); for (const z of [2.3, 0.8]) k.add(new THREE.SphereGeometry(0.42, 12, 8), p, 0, 3.4, z);
    k.box(2.7, 2.7, 2.7, p, 0, 2.6, -2.9).box(3.0, 0.14, 3.2, dk, 0, 4.02, -2.9); for (const s of [-1, 1]) { k.box(0.06, 0.5, 0.7, dk, s * 1.37, 3.1, -2.7).box(0.12, 1.5, 5.6, p, s * 1.3, 2.0, 1.5, 0, 0, s * 0.16); k.cyl(0.05, 0.05, 6, st, s * 0.8, 3.1, 1.5, Math.PI / 2, 0, 6).box(0.12, 0.2, 5.2, st, s * 0.95, 0.5, 0); } k.box(2.6, 1.0, 0.12, p, 0, 0.8, 5.2, -0.5); k.add(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), paint(0xffe0a0, 0.3), 0, 3.55, 4.6, Math.PI / 2); skirt();
  } else if (kind === 'freight') {
    k.box(2.5, 0.9, 9.0, wood, 0, 1.65, 0); for (const z of [-4.4, -1.5, 1.5, 4.4]) for (const s of [-1, 1]) k.box(0.1, 1.0, 0.16, dk, s * 1.28, 1.68, z); const g = new THREE.CylinderGeometry(1.2, 1.2, 8.6, 14, 6, false, 0, Math.PI).rotateX(-Math.PI / 2), P = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) * (0.95 + Math.sin(P.getZ(i) * 2.2) * 0.08)); g.computeVertexNormals(); k.add(g, cl, 0, 2.05, 0); for (const z of [-3, 0, 3]) k.add(new THREE.TorusGeometry(1.24, 0.03, 4, 14, Math.PI), dk, 0, 2.05, z);
  } else {
    skirt(); for (const s of [-1, 1]) k.box(0.14, 1.5, 9.0, p, s * 1.2, 1.95, 0, 0, 0, s * 0.12); for (const s of [-1, 1]) k.box(2.4, 1.5, 0.14, p, 0, 1.95, s * 4.5, s * -0.15); k.box(2.25, 0.14, 8.9, p, 0, 2.68, 0); for (const z of [-3.1, 3.1]) k.box(0.8, 0.1, 0.8, dk, 0, 2.78, z); for (const s of [-1, 1]) for (const z of [-3, -1, 1, 3]) k.box(0.05, 0.12, 0.5, dk, s * 1.3, 2.2, z);
    const t = new Kit(); if (kind === 'gun') { t.cyl(1.05, 0.85, 0.85, p, 0, 0.42, 0, 0, 0, 16).cyl(0.09, 0.11, 3.4, dk, 0, 0.45, 2.2, Math.PI / 2, 0, 10).cyl(0.22, 0.22, 0.6, p, 0, 0.45, 0.95, Math.PI / 2, 0, 12).cyl(0.3, 0.3, 0.12, dk, 0.3, 0.9, -0.3); }
    else { t.cyl(0.9, 0.9, 0.2, dk, 0, 0.1, 0).box(1.6, 0.9, 0.08, p, 0, 0.65, 0.5, -0.2); for (const x of [-0.35, -0.12, 0.12, 0.35]) t.cyl(0.035, 0.045, 2.6, dk, x, 1.25, 1.0, 1.0, 0, 8); t.box(1.0, 0.4, 0.8, dk, 0, 0.75, -0.1); }
    turret = t.done(); turret.position.set(0, 2.75, 0);
  }
  const g = k.done(); if (turret) g.add(turret); return { group: g, turret };
}
/** a white flag on a pole (it was somebody's tablecloth) */
export function makeFlag(): THREE.Group { const g = new THREE.Group(), pole = mesh(new THREE.CylinderGeometry(0.035, 0.045, 3.4, 6), paint(0x5a4632)); pole.position.y = 1.7; const f = new THREE.PlaneGeometry(1.7, 1.1, 10, 5), P = f.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + 0.85, P.getY(i) + 2.8 - (P.getX(i) + 0.85) * 0.12, Math.sin(P.getX(i) * 4.2) * 0.12 * (P.getX(i) + 0.85)); f.computeVertexNormals(); g.add(pole, mesh(f, new THREE.MeshStandardMaterial({ color: 0xe8e2d0, roughness: 1, side: THREE.DoubleSide }))); return g; }
