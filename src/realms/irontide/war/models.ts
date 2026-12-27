// Iron Tide's authored models (Owner Playtest Feedback #1, item 1): aircraft and bridges, built in code
// and dressed in the graded CC0 photo textures (docs/assets.md), for a grounded War Thunder / World of Tanks look.
// No insignia anywhere, ever (docs/core-canon.md): every mark is painted out.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import stoneC from '../../../assets/textures/iron/stone_color.jpg?url';
import stoneN from '../../../assets/textures/iron/stone_normal.jpg?url';
import gravelC from '../../../assets/textures/iron/gravel_color.jpg?url';
import gravelN from '../../../assets/textures/iron/gravel_normal.jpg?url';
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

export { makeTank, tankSize, tankTracks, type TankKind, type TankModel } from './tankModel';
/** merge a group's direct mesh children by material (skipping the given child groups) */
function mergeChildren(g: THREE.Object3D, ...keep: THREE.Object3D[]) {
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>(), drop: THREE.Object3D[] = [];
  for (const c of g.children) {
    const m = c as THREE.Mesh; if (!m.isMesh || keep.includes(c)) continue;
    c.updateMatrix(); const geo = m.geometry.clone().applyMatrix4(c.matrix);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    const ng = geo.index ? geo.toNonIndexed() : geo;
    const mat = m.material as THREE.Material; if (!by.has(mat)) by.set(mat, []); by.get(mat)!.push(ng); drop.push(c);
  }
  for (const c of drop) g.remove(c);
  for (const [mat, list] of by) { const merged = mergeGeometries(list, false); if (merged) g.add(mesh(merged, mat)); }
}

// ---------------------------------------------------------------- aircraft
export interface PlaneModel { group: THREE.Group; prop: THREE.Object3D; muzzles: THREE.Object3D[] }
/** your plane is a canvas biplane (the paper plane's 3D self); the enemy flies dark-red triplanes */
export function makePlane(enemy: boolean): PlaneModel {
  const group = new THREE.Group();
  const canvas = new THREE.MeshStandardMaterial({ color: enemy ? 0x6a1e1c : 0xe8dcc4, roughness: 0.85 });
  const wood = new THREE.MeshStandardMaterial({ color: enemy ? 0x2a1a16 : 0x6a4a30, roughness: 0.7 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x3a3836, roughness: 0.4, metalness: 0.8 });
  const fus = mesh(new THREE.LatheGeometry([[0.05, -3.2], [0.35, -2.6], [0.55, -0.8], [0.6, 0.6], [0.5, 1.6], [0.42, 2.0]].map(([r, y]) => new THREE.Vector2(r, y)), 12), canvas);
  fus.rotation.x = Math.PI / 2; group.add(fus); // nose toward +z
  const wings = enemy ? [0.9, 0.2, -0.5] : [0.75, -0.35];
  for (const y of wings) { const w = bx(enemy ? 6.4 : 7.6, 0.1, 1.3, canvas, 2); w.position.set(0, y, 0.6); group.add(w); }
  for (const x of [-2.6, 2.6]) for (const z of [0.2, 1.0]) { const st = bx(0.06, wings[0] - wings[wings.length - 1], 0.06, wood, 1); st.position.set(x, (wings[0] + wings[wings.length - 1]) / 2, z); group.add(st); }
  const tail = bx(2.6, 0.08, 0.9, canvas, 2); tail.position.set(0, 0.2, -2.9); group.add(tail);
  const fin = bx(0.08, 1.0, 0.9, canvas, 2); fin.position.set(0, 0.65, -2.95); group.add(fin);
  const prop = new THREE.Group(); prop.position.set(0, 0, 2.15);
  const blade = bx(2.2, 0.16, 0.06, wood, 1); prop.add(blade); const blade2 = blade.clone(); blade2.rotation.z = Math.PI / 2; prop.add(blade2);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), new THREE.MeshBasicMaterial({ color: 0x8a7a6a, transparent: true, opacity: 0.18, depthWrite: false })); prop.add(disc);
  group.add(prop);
  const cockpit = mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 12), wood); cockpit.rotation.x = Math.PI / 2; cockpit.position.set(0, 0.55, -0.6); group.add(cockpit);
  for (const x of [-1.2, 1.2]) { const wh = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 12), metal); wh.rotation.z = Math.PI / 2; wh.position.set(x * 0.6, -1.25, 1.0); group.add(wh); }
  const muzzles = [-0.25, 0.25].map((x) => { const m = new THREE.Object3D(); m.position.set(x, 0.55, 2.0); group.add(m); return m; });
  for (const m of muzzles) { const g = mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.2, 6), metal); g.rotation.x = Math.PI / 2; g.position.set(m.position.x, m.position.y, 1.4); group.add(g); }
  return { group, prop, muzzles };
}

/** an air-to-air missile, nose toward +z */
export function makeMissile(): THREE.Group {
  const g = new THREE.Group(), body = new THREE.MeshStandardMaterial({ color: 0xd8d0c0, roughness: 0.5, metalness: 0.3 }), red = new THREE.MeshStandardMaterial({ color: 0xb03a2a, roughness: 0.6 });
  const tube = mesh(new THREE.CylinderGeometry(0.14, 0.14, 2, 10), body); tube.rotation.x = Math.PI / 2; g.add(tube);
  const nose = mesh(new THREE.ConeGeometry(0.14, 0.5, 10), red); nose.rotation.x = Math.PI / 2; nose.position.z = 1.25; g.add(nose);
  for (let i = 0; i < 4; i++) { const f = bx(0.55, 0.04, 0.5, red, 1), h = new THREE.Group(); f.position.set(0.3, 0, -0.8); h.rotation.z = (i / 4) * Math.PI * 2 + Math.PI / 4; h.add(f); g.add(h); }
  return g;
}

// ---------------------------------------------------------------- buildings
let concMat: THREE.MeshStandardMaterial | null = null;
let stoneM: THREE.MeshStandardMaterial | null = null, cobM: THREE.MeshStandardMaterial | null = null;
const stone = () => stoneM ??= new THREE.MeshStandardMaterial({ map: tex(stoneC, true), normalMap: tex(stoneN, false), color: 0xe4dcc8, roughness: 0.93 }), cobble = () => cobM ??= new THREE.MeshStandardMaterial({ map: tex(gravelC, true), normalMap: tex(gravelN, false), color: 0xffffff, roughness: 0.95 });
export function concrete() { return concMat ??= new THREE.MeshStandardMaterial({ map: tex(concreteC, true), normalMap: tex(concreteN, false), color: 0xb4aa98, roughness: 0.9 }); }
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
