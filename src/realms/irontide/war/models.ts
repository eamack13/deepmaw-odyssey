// Iron Tide's authored models (Owner Playtest Feedback #1, item 1): aircraft, houses and bridges, built in code
// and dressed in the graded CC0 photo textures (docs/assets.md), for a grounded War Thunder / World of Tanks look.
// No insignia anywhere, ever (docs/core-canon.md): every mark is painted out.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import plasterC from '../../../assets/textures/iron/plaster_color.jpg?url';
import plasterN from '../../../assets/textures/iron/plaster_normal.jpg?url';
import bricksC from '../../../assets/textures/iron/bricks_color.jpg?url';
import bricksN from '../../../assets/textures/iron/bricks_normal.jpg?url';
import sidingC from '../../../assets/textures/iron/siding_color.jpg?url';
import sidingN from '../../../assets/textures/iron/siding_normal.jpg?url';
import roofC from '../../../assets/textures/iron/roof_color.jpg?url';
import roofN from '../../../assets/textures/iron/roof_normal.jpg?url';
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
const WALLS = () => [
  new THREE.MeshStandardMaterial({ map: tex(plasterC, true), normalMap: tex(plasterN, false), roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ map: tex(bricksC, true), normalMap: tex(bricksN, false), roughness: 0.9 }),
  new THREE.MeshStandardMaterial({ map: tex(sidingC, true), normalMap: tex(sidingN, false), roughness: 0.85 }),
  new THREE.MeshStandardMaterial({ map: tex(plasterC, true), normalMap: tex(plasterN, false), color: 0xd8c8b0, roughness: 0.95 }),
];
let wallMats: THREE.MeshStandardMaterial[] | null = null, roofMat: THREE.MeshStandardMaterial | null = null, glassMat: THREE.MeshStandardMaterial | null = null, concMat: THREE.MeshStandardMaterial | null = null;
export function concrete() { return concMat ??= new THREE.MeshStandardMaterial({ map: tex(concreteC, true), normalMap: tex(concreteN, false), roughness: 0.9 }); }
const timber = new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.9 });
export function makeHouse(w: number, d: number, h: number, kind: number, ruined: boolean): THREE.Group {
  wallMats ??= WALLS(); roofMat ??= new THREE.MeshStandardMaterial({ map: tex(roofC, true), normalMap: tex(roofN, false), roughness: 0.8 });
  glassMat ??= new THREE.MeshStandardMaterial({ color: 0x1a1e22, roughness: 0.15, metalness: 0.6 });
  const g = new THREE.Group(), wall = wallMats[kind % wallMats.length];
  const hw = ruined ? h * 0.7 : h;
  const body = bx(w, hw, d, wall, kind === 1 ? 2.2 : 3); body.position.y = hw / 2; g.add(body);
  if (ruined) {
    // a shelled ruin: broken gable stubs, rubble, a bare beam
    for (const s of [-1, 1]) { const stub = bx(w * 0.4, h * 0.35, 0.4, wall, 3); stub.position.set(s * w * 0.28, hw + h * 0.17, s * d * 0.3); stub.rotation.z = s * 0.15; g.add(stub); }
    for (let i = 0; i < 6; i++) { const rb = bx(0.6 + i * 0.1, 0.4, 0.5, wall, 1.5); rb.position.set((i - 3) * w * 0.12, 0.2, d / 2 + 0.6 + (i % 2) * 0.4); rb.rotation.y = i; g.add(rb); }
    const beam = bx(0.25, 0.25, d * 1.1, timber, 1); beam.position.set(0, hw + 0.3, 0); beam.rotation.z = 0.3; g.add(beam);
  } else {
    // a gable roof with overhanging eaves
    const rh = Math.min(w, d) * 0.45, ov = 0.4, rw = w + ov * 2, rd = d / 2 + ov;
    const geo = new THREE.BufferGeometry();
    const v = [-rw / 2, 0, -rd, rw / 2, 0, -rd, rw / 2, rh, 0, -rw / 2, rh, 0, -rw / 2, 0, rd, rw / 2, 0, rd, rw / 2, rh, 0, -rw / 2, rh, 0];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    const sl = Math.hypot(rd, rh) / 2.5, ww = rw / 2.5;
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, ww, 0, ww, sl, 0, sl, 0, 0, ww, 0, ww, sl, 0, sl], 2));
    geo.setIndex([0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7]); geo.computeVertexNormals();
    const roof = mesh(geo, roofMat); roof.material = roofMat; (roof.material as THREE.Material).side = THREE.DoubleSide; roof.position.y = hw; g.add(roof);
    // gable ends
    for (const s of [-1, 1]) { const tri = new THREE.Shape(); tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, rh); tri.closePath(); const gm = mesh(new THREE.ShapeGeometry(tri), wall); gm.rotation.y = s * Math.PI / 2; gm.position.set(s * w / 2, hw, 0); g.add(gm); }
    const ch = bx(0.7, rh + 1.2, 0.7, wallMats[1], 2); ch.position.set(w * 0.25, hw + (rh + 1.2) / 2, -d * 0.15); g.add(ch);
  }
  // windows and a door on the long sides
  const nWin = Math.max(1, Math.floor(w / 2.6));
  for (const s of [-1, 1]) for (let i = 0; i < nWin; i++) {
    const x = -w / 2 + (i + 0.5) * (w / nWin);
    if (s === 1 && i === Math.floor(nWin / 2)) { const door = bx(1.0, 2.0, 0.08, timber, 1); door.position.set(x, 1.0, s * (d / 2 + 0.03)); g.add(door); continue; }
    for (const yy of hw > 5 ? [1.6, hw - 1.4] : [1.6]) { const win = bx(0.9, 1.2, 0.06, glassMat, 1); win.position.set(x, yy, s * (d / 2 + 0.03)); g.add(win); }
  }
  return mergeChildren(g), g; // one mesh a material: a village is a few dozen draws, not a thousand
}

export function makeBridge(len: number): THREE.Group {
  const g = new THREE.Group(), c = concrete();
  const deck = bx(8, 0.8, len, c, 3); deck.position.y = 0; g.add(deck);
  for (const s of [-1, 1]) { const rail = bx(0.4, 1.0, len, c, 2); rail.position.set(s * 3.9, 0.9, 0); g.add(rail); }
  for (const z of [-len / 3, len / 3]) { const pier = bx(3, 12, 3, c, 3); pier.position.set(0, -6.4, z); g.add(pier); }
  return g;
}
