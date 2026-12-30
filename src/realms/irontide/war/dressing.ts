// What a war leaves standing in a valley people farmed: hedged and walled fields, telegraph poles with their wires, burnt
// tanks from the last time, tank traps, crows, and a railway where there is one. All instanced: a dozen draw calls for the lot.
// Hedges, fences, walls and poles go down under a tank.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HALF, distToPolyline, mulberry, type Terrain } from './terrain';
import { groundAt } from './ground';
import { hedge, hedgeFar, stateOf } from './trees';
import { Eye, Herd } from './herd';
import { stone } from './models';
import { makeTank, tankSize, type TankKind, type TankModel } from './tankModel';
import type { Physics } from './physics';
import woodC from '../../../assets/textures/iron/timber_color.jpg?url';
import gravelC from '../../../assets/textures/iron/gravel_color.jpg?url';

interface Piece { x: number; z: number; rot: number; y: number; pitch: number; s: number; down: number; set: number; i: number; dir: number }
const V3 = THREE.Vector3, Y = new V3(0, 1, 0);
const strip = (g: THREE.BufferGeometry) => { const n = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k); return n; };
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => strip(new THREE.BoxGeometry(w, h, d).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z)));

/** three metres of dry-stone wall: courses of uneven stones, with a rough coping on top */
function wallPiece(seed: number) {
  const R = mulberry(seed), g: THREE.BufferGeometry[] = [];
  for (let c = 0; c < 4; c++) for (let x = -1.5; x < 1.5;) { const w = Math.min(1.55 - x, 0.5 + R() * 0.5), b = new THREE.BoxGeometry(w * 0.97, 0.24, 0.5 - c * 0.05, 1, 1, 1), P = b.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const k = Math.sin(P.getX(i) * 91 + P.getY(i) * 57 + P.getZ(i) * 33 + x * 17 + c) * 0.03; P.setXYZ(i, P.getX(i) + k, P.getY(i) + k * 0.6, P.getZ(i) + k); } b.translate(x + w / 2, 0.1 + c * 0.235, (R() - 0.5) * 0.06); g.push(strip(b)); x += w; }
  for (let x = -1.4; x < 1.5; x += 0.36) g.push(box(0.24, 0.26, 0.42, x, 1.08, 0, 0, 0, (R() - 0.5) * 0.4)); const m = mergeGeometries(g)!, U = m.getAttribute('uv') as THREE.BufferAttribute, P = m.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < U.count; i++) U.setXY(i, (P.getX(i) + P.getZ(i)) / 1.6 + 0.3, P.getY(i) / 1.6); m.computeVertexNormals(); return m;
}
function fencePiece() { return mergeGeometries([box(0.13, 1.35, 0.13, -1.5, 0.6, 0, 0, 0, 0.04), box(3.05, 0.1, 0.05, 0, 1.0, 0.08, 0, 0, 0.012), box(3.05, 0.1, 0.05, 0, 0.62, 0.08, 0, 0, -0.015), box(0.09, 1.0, 0.07, 0, 0.55, 0.1)])!; }
function polePiece() { const c = strip(new THREE.CylinderGeometry(0.09, 0.14, 7.6, 7).translate(0, 3.5, 0)); return mergeGeometries([c, box(1.7, 0.11, 0.1, 0, 6.8, 0.1), box(1.2, 0.1, 0.1, 0, 6.25, 0.1), ...[-0.75, -0.25, 0.25, 0.75].map((x) => strip(new THREE.CylinderGeometry(0.04, 0.055, 0.16, 6).translate(x, 6.93, 0.1)))])!; }
/** what's in a yard: a haystack round its pole, a cord of split logs, a cart with its shafts down */
function stackPiece() { const L = strip(new THREE.LatheGeometry([[0, 2.75], [0.28, 2.6], [0.8, 2.05], [1.25, 1.35], [1.42, 0.7], [1.3, 0.2], [1.2, -0.2]].reverse().map(([x, y]) => new THREE.Vector2(x, y)), 18)), P = L.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), k = 1 + 0.05 * Math.sin(a * 5 + y * 4) + 0.035 * Math.sin(a * 11 - y * 9); P.setXYZ(i, x * k, y, z * k); } L.computeVertexNormals(); return mergeGeometries([L, strip(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 6).translate(0, 2.95, 0))])!; }
function logsPiece() { const g: THREE.BufferGeometry[] = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 9 - (r % 2); i++) g.push(strip(new THREE.CylinderGeometry(0.13, 0.13, 0.85 + ((i * 7 + r * 3) % 5) * 0.03, 7).rotateX(Math.PI / 2).translate(-1.12 + i * 0.28 + (r % 2) * 0.14, 0.13 + r * 0.235, 0))); g.push(box(0.09, 1.25, 0.09, -1.36, 0.55, 0.2), box(0.09, 1.25, 0.09, 1.36, 0.55, 0.2), box(0.09, 1.25, 0.09, -1.36, 0.55, -0.2), box(0.09, 1.25, 0.09, 1.36, 0.55, -0.2)); return mergeGeometries(g)!; }
function cartPiece() { const wheel = (x: number) => [strip(new THREE.TorusGeometry(0.62, 0.05, 6, 20).rotateY(Math.PI / 2).translate(x, 0.62, 0)), ...[0, 1, 2, 3].map((k) => box(0.045, 1.2, 0.05, x, 0.62, 0, (k * Math.PI) / 4)), strip(new THREE.CylinderGeometry(0.1, 0.1, 0.18, 8).rotateZ(Math.PI / 2).translate(x, 0.62, 0))], tilt = new THREE.Matrix4().makeRotationX(0.2); return mergeGeometries([...wheel(-0.78), ...wheel(0.78), ...[box(1.3, 0.07, 2.3, 0, 0.8, 0), box(0.05, 0.36, 2.3, -0.64, 1.0, 0), box(0.05, 0.36, 2.3, 0.64, 1.0, 0), box(1.3, 0.36, 0.05, 0, 1.0, -1.13), box(0.07, 0.07, 2.0, -0.5, 0.76, 2.0), box(0.07, 0.07, 2.0, 0.5, 0.76, 2.0)].map((g) => g.applyMatrix4(tilt)), box(1.6, 0.07, 0.07, 0, 0.62, 0)])!; }
/** a tank trap: three beams bolted through each other */
function trapPiece() { const b = (rx: number, ry: number, rz: number) => [box(0.16, 1.9, 0.05, 0, 0, 0.07, 0, 0, 0), box(0.16, 1.9, 0.05, 0, 0, -0.07), box(0.05, 1.9, 0.14)].map((g) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)))); return mergeGeometries([...b(0.95, 0, 0), ...b(-0.5, 0.4, 0.95), ...b(-0.5, -0.4, -0.95)])!.translate(0, 0.62, 0); }

export class Dressing {
  readonly group = new THREE.Group(); readonly pieces: Piece[] = []; private grid = new Map<number, Piece[]>(); private sets: Herd[] = []; private falling = new Set<Piece>();
  readonly wrecks: { m: TankModel; pos: THREE.Vector3; smokes: boolean }[] = []; private wires: THREE.LineSegments | null = null; private wireOf = new Map<Piece, [number, number][]>(); private birds = { value: 0 };
  constructor(private T: Terrain, P: Physics, private quality: 'low' | 'medium' | 'high') {
    this.group.name = 'dressing'; const R = mulberry(T.seed * 211 + 3), L = new THREE.TextureLoader(), wood = L.load(woodC); wood.colorSpace = THREE.SRGBColorSpace; wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
    const timber = new THREE.MeshStandardMaterial({ map: wood, color: 0xb0a490, roughness: 0.95 }), steel = new THREE.MeshStandardMaterial({ color: 0x5a3c2a, roughness: 0.8, metalness: 0.55 }), H = hedge(9);
    const kinds: [THREE.BufferGeometry, THREE.Material][][] = [[[H.geo, H.mat]], [[wallPiece(5), stone()]], [[fencePiece(), timber]], [[polePiece(), timber]], [[trapPiece(), steel]], [[stackPiece(), new THREE.MeshStandardMaterial({ color: 0xb08c42, roughness: 1 })]], [[logsPiece(), timber]], [[cartPiece(), timber]]];
    const lists: Piece[][] = kinds.map(() => []), put = (set: number, x: number, z: number, rot: number, s = 1, pitch = 0) => { const p: Piece = { x, z, rot, y: groundAt(T, x, z), pitch, s, down: 0, set, i: lists[set].length, dir: 1 }; lists[set].push(p); this.pieces.push(p); const k = this.key(x, z); if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k)!.push(p); return p; };
    // the edges of the fields, three metres at a time, with a gap for the gate and gaps the war made
    for (const f of T.plots) { const set = f.edge === 'hedge' ? 0 : f.edge === 'wall' ? 1 : 2, c = Math.cos(f.rot), s = Math.sin(f.rot), gate = Math.floor(R() * 4);
      [[f.w, 0, 1], [f.w, Math.PI, 1], [f.d, Math.PI / 2, 0], [f.d, -Math.PI / 2, 0]].forEach(([half, turn, wide], side) => { const off = wide ? f.d : f.w, n = Math.floor(half * 2 / 3); for (let i = 0; i < n; i++) {
        if ((side === gate && Math.abs(i - n / 2) < 1.6) || R() < 0.05) continue; const t = -half + 1.5 + i * 3, lx = Math.cos(turn) * t + Math.sin(turn) * off, lz = -Math.sin(turn) * t + Math.cos(turn) * off, x = f.x + lx * c + lz * s, z = f.z - lx * s + lz * c, a = f.rot + turn, e = 1.5;
        put(set, x, z, a, 0.92 + R() * 0.16, Math.atan2(groundAt(T, x + Math.cos(a) * e, z - Math.sin(a) * e) - groundAt(T, x - Math.cos(a) * e, z + Math.sin(a) * e), e * 2)); } }); }
    // telegraph poles follow the road from base to base, four wires between each pair
    const poles: (Piece | null)[] = []; let run = 0; for (const [x0, z0, dx, dz] of walk(T.road, 1)) { run += 1; if (run < 44) continue; run = 0; const x = x0 + dz * 11, z = z0 - dx * 11; if (groundAt(T, x, z) < T.waterY + 1.2 || T.villages.some((v) => v.houses.some((h) => Math.hypot(h.x - x, h.z - z) < 8))) { poles.push(null); continue; } poles.push(put(3, x, z, Math.atan2(dx, dz) + (R() - 0.5) * 0.1, 0.96 + R() * 0.1, (R() - 0.5) * 0.09)); }
    this.hang(poles);
    // tank traps in rows by the village entrances
    for (const v of T.villages) { const near = T.road.map((q, i) => [Math.abs(Math.hypot(q[0] - v.x, q[1] - v.z) - v.r - 12), i]).sort((a, b) => a[0] - b[0]).slice(0, 2); for (const [, i] of near) { const [x, z] = T.road[i], q = T.road[Math.min(T.road.length - 1, i + 1)], a = Math.atan2(q[0] - x, q[1] - z); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const o = 11 + k * 3.4, j = (R() - 0.5) * 3, px = x + Math.cos(a) * s * o + Math.sin(a) * j, pz = z - Math.sin(a) * s * o + Math.cos(a) * j; if (groundAt(T, px, pz) > T.waterY + 1) put(4, px, pz, R() * 6.28, 0.9 + R() * 0.3); } } }
    // yards: every house that's still a home has a fence round its back, and something in it
    const Y2 = mulberry(T.seed * 71 + 5); for (const v of T.villages) for (const h of v.houses) {
      const c = Math.cos(h.rot), s = Math.sin(h.rot), far = (z: number) => Math.hypot(h.x + z * s - v.x, h.z + z * c - v.z), out = far(9) > far(-9) ? 1 : -1, W = h.w / 2 + 2.6, D = 6 + Math.floor(Y2() * 2) * 3, z0 = h.d / 2 + 0.4, turnE = Y2() < 0.4 ? 1 : 2, gate = Math.floor(Y2() * 4);
      const add = (set: number, lx: number, lz: number, turn: number, k = 1) => { const x = h.x + lx * c + lz * out * s, z = h.z - lx * s + lz * out * c; if (groundAt(T, x, z) < T.waterY + 1.2 || distToPolyline(x, z, T.road).d < 8.5 || (T.rail.length && distToPolyline(x, z, T.rail).d < 9) || v.houses.some((q) => q !== h && Math.hypot(q.x - x, q.z - z) < Math.hypot(q.w, q.d) / 2 + 1.5)) return; const a = h.rot + turn, e = 1.5; put(set, x, z, a, k, set > 4 ? 0 : Math.atan2(groundAt(T, x + Math.cos(a) * e, z - Math.sin(a) * e) - groundAt(T, x - Math.cos(a) * e, z + Math.sin(a) * e), e * 2)); };
      const n = Math.floor((W * 2) / 3); for (let i = 0; i < n; i++) if (i !== gate && Y2() > (h.ruined ? 0.4 : 0.06)) add(turnE, (i - (n - 1) / 2) * 3, z0 + D, 0); for (const q of [-1, 1]) for (let i = 0; i < D / 3; i++) if (Y2() > (h.ruined ? 0.4 : 0.06)) add(turnE, q * (n * 1.5), z0 + 1.5 + i * 3, Math.PI / 2);
      if (Y2() < 0.55) add(5, (Y2() - 0.5) * W, z0 + D * 0.6, Y2() * 6, 0.8 + Y2() * 0.4); if (Y2() < 0.6) add(6, (Y2() < 0.5 ? -1 : 1) * (h.w / 2 - 1.4), z0 + 0.75, 0); if (Y2() < 0.4) add(7, -(W + 2.2), Y2() * 3, Y2() * 0.6 - 0.3);
    }
    // from a hundred metres a wall is one long stone and a hay stack is a cone; a cart or a cord of logs is not seen past three hundred
    const slab = box(3.02, 1.16, 0.44, 0, 0.56, 0), stand: (THREE.BufferGeometry | null)[] = [hedgeFar(9), slab, null, null, null, strip(new THREE.ConeGeometry(1.45, 2.8, 7).translate(0, 1.4, 0)), box(2.7, 1.0, 0.85, 0, 0.5, 0), box(1.5, 0.5, 2.4, 0, 0.85, 0)], split = [70, 80, 1, 1, 1, 90, 45, 60], reach = [1300, 1300, 420, 900, 420, 700, 260, 300];
    kinds.forEach((parts, k) => { const full = (parts.map(([g, m]) => { const im = new THREE.InstancedMesh(g, m, Math.max(1, lists[k].length)); im.count = lists[k].length; if (k === 0) g.setAttribute('state', stateOf(Math.max(1, lists[k].length))); lists[k].forEach((p) => { im.setMatrixAt(p.i, this.place(p)); const q = 0.78 + R() * 0.3; im.setColorAt(p.i, new THREE.Color(q, q * (0.97 + R() * 0.05), q * 0.95)); }); im.castShadow = quality !== 'low'; im.receiveShadow = true; im.frustumCulled = false; this.group.add(im); return im; })); let far: THREE.InstancedMesh | null = null; const g = stand[k]; if (g) { const n = Math.max(1, lists[k].length); if (k === 0) g.setAttribute('state', stateOf(n)); far = new THREE.InstancedMesh(g, parts[0][1], n); far.receiveShadow = true; this.group.add(far); } this.sets.push(new Herd(full, far, split[k] * (quality === 'high' ? 1.6 : quality === 'low' ? 0.6 : 1), reach[k])); });
    // the last battle's dead, by the road and out in the fields
    const kindsW: TankKind[] = ['crab', 'minnow', 'squid', 'crab', 'eel'];
    for (let i = 0, tries = 0; i < (quality === 'low' ? 3 : 5) && tries < 80; tries++) {
      const [x0, z0] = T.road[4 + Math.floor(R() * (T.road.length - 8))], a = R() * 6.28, d = 16 + R() * 34, x = x0 + Math.cos(a) * d, z = z0 + Math.sin(a) * d, y = groundAt(T, x, z);
      if (y < T.waterY + 1.5 || distToPolyline(x, z, T.road).d < 13 || this.wrecks.some((w) => Math.hypot(w.pos.x - x, w.pos.z - z) < 120) || T.villages.some((v) => v.houses.some((h) => Math.hypot(h.x - x, h.z - z) < 13)) || (T.rail.length && distToPolyline(x, z, T.rail).d < 12)) continue;
      const m = makeTank(kindsW[i]), sl = [groundAt(T, x + 2, z) - groundAt(T, x - 2, z), groundAt(T, x, z + 2) - groundAt(T, x, z - 2)]; m.group.position.set(x, y - 0.18, z); m.group.quaternion.setFromUnitVectors(Y, new V3(-sl[0], 4, -sl[1]).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(Y, R() * 6.28)).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), (R() - 0.5) * 0.25));
      m.burn(1); m.turret.rotation.y = R() * 6; m.gun.rotation.x = 0.12; if (R() < 0.4) { m.turret.position.x += 1.2; m.turret.position.y -= 0.35; m.turret.rotation.z = 0.35; } this.group.add(m.group); const [len, wid, hgt] = tankSize(kindsW[i]); P.box(x, y + hgt * 0.5, z, wid, hgt, len, m.group.rotation.y, 'wreck');
      this.wrecks.push({ m, pos: new V3(x, y, z), smokes: i % 2 === 0 }); i++;
    }
    if (T.rail.length) this.track(wood); this.crows(R);
  }
  private key(x: number, z: number) { return Math.floor(x / 12) * 100003 + Math.floor(z / 12); }
  private place(p: Piece) {
    const soft = p.set < 2 || p.set > 4, d = p.down * (soft ? 0 : 1.45), m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromAxisAngle(Y, p.rot).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(d * p.dir, 0, p.pitch)));
    return m.compose(new V3(p.x, p.y - 0.08, p.z), q, new V3(p.s, p.s * (soft ? 1 - p.down * (p.set ? 0.72 : 0.8) : 1), p.s * (soft ? 1 + p.down * 0.7 : 1)));
  }
  /** a tank drives through (or a shell lands): what stands within r goes down, away from where it came; returns how many */
  crush(x: number, z: number, r: number, fx = x, fz = z) {
    let n = 0; const c = Math.ceil(r / 12); for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) for (const p of this.grid.get(this.key(x + i * 12, z + j * 12)) ?? []) if (!p.down && p.set !== 4 && Math.hypot(p.x - x, p.z - z) < r + (p.set < 3 ? 1.2 : 0)) { p.down = 0.01; p.dir = Math.sin(p.rot) * (p.x - fx) + Math.cos(p.rot) * (p.z - fz) >= 0 ? 1 : -1; this.falling.add(p); n++; const w = this.wireOf.get(p); if (w && this.wires) { const A = this.wires.geometry.getAttribute('position') as THREE.BufferAttribute; for (const [a, b] of w) for (let k = a; k < b; k++) A.setXYZ(k, 0, -999, 0); A.needsUpdate = true; } }
    return n;
  }
  /** wires sag between the poles; a pole that falls takes its own down with it */
  private hang(poles: (Piece | null)[]) {
    const P: number[] = []; for (let i = 1; i < poles.length; i++) { const a = poles[i - 1], b = poles[i]; if (!a || !b || Math.hypot(a.x - b.x, a.z - b.z) > 75) continue; const from = P.length / 3;
      for (const o of [-0.75, -0.25, 0.25, 0.75]) for (let k = 0; k < 9; k++) for (const t of [k / 9, (k + 1) / 9]) { const e = (p: Piece, y: number) => new V3(p.x + Math.cos(p.rot) * o * p.s, p.y + 6.95 * p.s + y, p.z - Math.sin(p.rot) * o * p.s), q = e(a, 0).lerp(e(b, 0), t); P.push(q.x, q.y - Math.sin(t * Math.PI) * (1.1 + Math.abs(o) * 0.3), q.z); }
      for (const p of [a, b]) { if (!this.wireOf.has(p)) this.wireOf.set(p, []); this.wireOf.get(p)!.push([from, P.length / 3]); } }
    if (!P.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); this.wires = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x24221f, transparent: true, opacity: 0.55 })); this.wires.frustumCulled = false; this.group.add(this.wires);
  }
  /** ballast, sleepers and two rails */
  private track(wood: THREE.Texture) {
    const T = this.T, pts = [...walk(T.rail, 1)], gt = new THREE.TextureLoader().load(gravelC); gt.colorSpace = THREE.SRGBColorSpace; gt.wrapS = gt.wrapT = THREE.RepeatWrapping;
    const ribbon = (cross: [number, number][], step: number, mat: THREE.Material) => { const P: number[] = [], U: number[] = [], I: number[] = [], m = cross.length; pts.filter((_, i) => i % step === 0).forEach(([x, z, dx, dz], i) => { const y = railY(T, x, z); cross.forEach(([o, h], k) => { P.push(x + dz * o, y + h, z - dx * o); U.push(k * 0.9, i * step / 2.2); if (i && k < m - 1) { const a = (i - 1) * m + k; I.push(a, a + m, a + 1, a + 1, a + m, a + m + 1); } }); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const q = new THREE.Mesh(g, mat); q.receiveShadow = true; this.group.add(q); };
    ribbon([[-3.4, -1.2], [-1.9, 0.12], [1.9, 0.12], [3.4, -1.2]], 4, new THREE.MeshStandardMaterial({ map: gt, color: 0xb0a698, roughness: 0.97, side: THREE.DoubleSide }));
    const steel = new THREE.MeshStandardMaterial({ color: 0x8a7a70, roughness: 0.4, metalness: 0.85, side: THREE.DoubleSide }); for (const s of [-0.78, 0.78]) ribbon([[s - 0.05, 0.2], [s - 0.045, 0.42], [s + 0.045, 0.42], [s + 0.05, 0.2]], 4, steel);
    const sl = pts, im = new THREE.InstancedMesh(new THREE.BoxGeometry(2.5, 0.16, 0.26), new THREE.MeshStandardMaterial({ map: wood, color: 0x6a5a4c, roughness: 1 }), sl.length), m = new THREE.Matrix4(); sl.forEach(([x, z, dx, dz], i) => { m.makeRotationY(Math.atan2(dx, dz)).setPosition(x, railY(T, x, z) + 0.17, z); im.setMatrixAt(i, m); }); im.receiveShadow = true; im.frustumCulled = false; this.group.add(im);
  }
  /** crows wheel over the villages, the whole flock in one draw; the graphics card flaps them */
  private crows(R: () => number) {
    const g = new THREE.InstancedBufferGeometry(), P = [0, 0, 0.35, 0, 0, -0.45, -0.75, 0, -0.1, 0, 0, 0.35, 0.75, 0, -0.1, 0, 0, -0.45]; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const n = this.quality === 'low' ? 12 : 36, A = new Float32Array(n * 4), B = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { const v = this.T.villages[i % 4]; A.set([v.x + (R() - 0.5) * 120, groundAt(this.T, v.x, v.z) + 22 + R() * 30, v.z + (R() - 0.5) * 120, 14 + R() * 38], i * 4); B.set([R() * 6.28, (0.16 + R() * 0.16) * (i % 3 ? 1 : -1), 7 + R() * 5, 0.8 + R() * 0.5], i * 4); }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = n;
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), vertexShader: `attribute vec4 aA; attribute vec4 aB; uniform float uT;
#include <fog_pars_vertex>
void main(){ float a = aB.x + uT * aB.y, glide = smoothstep(0.2, 0.6, sin(uT * 0.7 + aB.x * 5.0)), up = sin(uT * aB.z) * (1.0 - glide) * 0.55 + 0.12; vec3 p = position * aB.w; p.y += abs(p.x) * up; float h = a + (aB.y > 0.0 ? 0.0 : 3.14159); // it flies along its circle
float c = cos(h), s = sin(h); p = vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z) + aA.xyz + vec3(cos(a), sin(uT * 0.31 + aB.x) * 0.12, sin(a)) * aA.w; vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`, fragmentShader: `#include <fog_pars_fragment>
void main(){ gl_FragColor = vec4(0.018, 0.018, 0.022, 1.0);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
    m.uniforms.uT = this.birds; const q = new THREE.Mesh(g, m); q.frustumCulled = false; this.group.add(q);
  }
  private eye = new Eye();
  update(dt: number, cam: THREE.Camera, ease = 1) {
    const eye = cam.position; this.birds.value += dt;
    for (const w of this.wrecks) w.m.far(w.pos.distanceTo(eye));
    if (this.falling.size) { for (const p of this.falling) { p.down = Math.min(1, p.down + dt * (1 + p.down * 4)); this.sets[p.set].set(p.i, this.place(p)); if (p.down >= 1) this.falling.delete(p); } }
    const moved = this.eye.look(cam, ease); for (const h of this.sets) h.update(this.eye, moved);
  }
  dispose() { for (const w of this.wrecks) w.m.dispose(); }
}
/** the rails lie on a bank that smooths the ground under them */
export function railY(T: Terrain, x: number, z: number) { let s = 0; for (const [a, b] of [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]]) s += groundAt(T, x + a, z + b); return s / 5 + 0.55; }
/** a line walked a step at a time: x, z and the way it is going */
export function* walk(line: [number, number][], step: number): Generator<[number, number, number, number]> {
  let left = 0; for (let i = 1; i < line.length; i++) { const [ax, az] = line[i - 1], [bx, bz] = line[i], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L; let d = left; for (; d < L; d += step) { const x = ax + dx * d, z = az + dz * d; if (Math.max(Math.abs(x), Math.abs(z)) < HALF - 8) yield [x, z, dx, dz]; } left = d - L; }
}
