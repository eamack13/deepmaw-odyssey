// The new city of Vey (docs/hub-build.md). Nothing in it is taken from the old one: no streets, buildings, landmarks or scenes
// (docs/hub-decisions.md). It shares only the invisible workings of the hub: people, talk, camera, rain and saves.
import * as THREE from 'three';
import * as K from '../kit3d';
import { Plaza, type Spot } from '../plaza';
import { CityWorld } from '../own/walk';
import { GROUND, HERE } from '../places';
import { soul } from '../crowd';
import { FlowerStall, FoldPlate, LongTable, WhatYouDid } from '../after';
import { NoticeBoard } from '../tidings';
import { Grey } from './grey';
import { GROUNDS, HOUSES, POSTS, STAIRS, stairAt, steps, placeAt, street, veyGround, type P2 } from './map';

const G = GROUND, V = (x: number, y: number, z: number) => new THREE.Vector3(x, G + y, z);
const TINT: Record<string, number> = { steps: 0xb8b4a4, square: 0xa69e8e, inn: 0xa69e8e, market: 0xc79a55, rushpier: 0xb8586a, quay: 0xc48f8a, passage: 0xc48f8a, studio: 0xa69e8e, bridge: 0x8f887a, bureau: 0x8aa394, terrace: 0xa07650, lane: 0xb98258, observatory: 0x6c93b8, walk: 0x8f887a, harbour: 0x5d9a8c, pier: 0x5d9a8c };
type DoorId = 'tidegate' | 'skystair' | 'irongate' | 'drain' | 'well' | 'rush' | 'pier' | 'observatory' | 'lantern' | 'ledger';
interface Way { glow: THREE.Sprite; pane?: THREE.Mesh; open: (lit: number) => boolean; group: THREE.Group; hidden?: () => boolean }

export class VeyPlaza extends Plaza {
  override readonly world: CityWorld = new CityWorld((x, z) => { const h = veyGround(x, z); return h === null ? null : G + h; });
  private grey!: Grey; private ways = new Map<DoorId, Way>(); private treads: THREE.Mesh | null = null;
  override floorOf(x: number, z: number) { return G + (veyGround(x, z) ?? 0); }
  override plankAt(x: number, y: number, z: number) { const p = placeAt(x, z); return p === 'rushpier' || p === 'walk' || p === 'pier' || p === 'observatory' || (p === 'inn' && x < -15.4) || (p === 'harbour' && z > 33) || y > G + 9; }
  override roomAt(x: number, y: number, z: number) { const p = placeAt(x, z); if (p === 'inn' && x < -15.4) return 0.58; if (p === 'bureau') return z < -25 ? 0.85 : 0.95; return y > G + 7 ? 1 : ({ studio: 0.62, market: 0.82, lane: 0.8, quay: 0.88, passage: 0.6 } as Record<string, number>)[p] ?? 1.05; }
  protected override get pools(): [number, number, number, number][] { return [[1.5, 20, 2.6, 1.6], [-9, 24.6, 1.9, 1.2], [11, 13, 2.4, 1.5], [9, -8, 2, 1.2], [-11.5, -6, 1.7, 1], [6, 24, 1.8, 1.1], [31, -11.4, 2, 0.9], [50, -11.6, 2.2, 0.9], [-23, -8.6, 1.4, 0.8]]; }
  protected override get rounds(): { path: P2[]; n: number }[] {
    const m = (x: number, d: number): P2 => [x, street(x) + d];
    return [
      { path: [[-11, 10.4], [-11.6, 22.4], [-7, 25.8], [4, 25], [9.4, 17], [9, 9], [2, 11.4]], n: 7 }, { path: [[-3, -9.6], [9, -9.4], [11.4, 0], [10.8, 9.6], [7.6, 1.6], [6.8, -7.4]], n: 4 },
      { path: [m(22, 0.8), m(28, 0.9), m(36, 1), m(44, 0.9), m(52, 0.8), m(56, -0.6), m(48, -1), m(40, -0.9), m(32, -1), m(22, -0.9)], n: 9 },
      { path: [[22, -10.2], [34, -10.2], [46, -10.3], [59, -10.4], [59.4, -12], [46, -11.9], [30, -11.6], [22, -11.8]], n: 5 }, { path: [[37, -12], [37, -20], [37, -23.4], [31, -23.4], [31, -22.4], [39, -22.6], [39, -20], [39, -12]], n: 4 },
    ];
  }

  protected override streets() {
    const S = this.scene, g = (this.grey = new Grey(this.world));
    this.hemi.intensity = 1.5;
    // the land
    GROUNDS.forEach((q, i) => { if (q.id === 'steps' || q.id === 'bridge') return; const rolling = ['lane', 'rushpier', 'harbour', 'walk'].includes(q.id); g.ground(q.poly, q.h, veyGround, TINT[q.id], i, rolling ? 0.75 : 12); });
    { const q = GROUNDS.find((v) => v.id === 'bridge')!; g.ground(q.poly, q.h, veyGround, TINT.bridge, 0, 0.5, false); for (const x of [35.6, 40.4]) g.box(x, -17.3, 0.4, 7.4, -1.6, 2.9, 0x8f887a); }
    for (let i = 0; i < steps.n + 2; i++) g.box(0, steps.z0 + (i + 0.5) * steps.run, 8, steps.run, -3.4, 3.4 - (i + 1) * steps.rise, TINT.steps, { walk: true, ghost: true });
    for (const q of STAIRS) {
      const along = q.up === 'n' || q.up === 's', len = along ? q.z1 - q.z0 : q.x1 - q.x0, r = len / q.n;
      for (let i = 0; i < q.n; i++) { const c = (q.up === 'n' ? q.z1 - (i + 0.5) * r : q.up === 'w' ? q.x1 - (i + 0.5) * r : (along ? q.z0 : q.x0) + (i + 0.5) * r), x = along ? (q.x0 + q.x1) / 2 : c, z = along ? c : (q.z0 + q.z1) / 2, top = stairAt(q, x, z); g.box(x, z, along ? q.x1 - q.x0 : r, along ? r : q.z1 - q.z0, -4, top + 4, 0xa89c88, { walk: true, ghost: true }); }
      const e: P2[] = [[q.x0, q.z0], [q.x1, q.z0], [q.x1, q.z1], [q.x0, q.z1]]; this.edges(e, (x, z) => stairAt(q, x, z));
    }
    // the houses
    for (const h of HOUSES) { if (h.id === 'inn') continue; g.house(h.x0, h.x1, h.z0, h.z1, h.y, h.h, h.tint, h.id.startsWith('roof')); }
    this.inn(g); this.bureau(g); this.studioBlock(g); this.roofs(g); this.stalls(g); this.niche(g);
    this.tower(); this.dinosaur(g); this.gateOut(); this.posts();
    // the arch at the foot of Lantern Lane, with the bell in it
    for (const z of [9.35, 13.45]) g.box(-15.7, z, 1.3, 1.1, 0, 3.4, 0x8a8478); g.box(-15.7, 11.4, 1.3, 5.2, 3.4, 0.8, 0x8a8478);
    { const b = new THREE.Group(), m = new THREE.Mesh(new THREE.LatheGeometry([[0.02, 0], [0.2, -0.05], [0.24, -0.4], [0.38, -0.6]].map(([r, y]) => new THREE.Vector2(r, y)), 18), new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide })); b.add(m); b.name = 'bell'; b.position.copy(V(-15.7, 3.35, 11.4)); S.add(b); this.spot('bell', -15.7, 0, 11.4, 1.3, 'The Bell Without a Rope', b); }
    this.spot('archive', -45, 5, -20, 1.8, 'The Archive'); g.box(-45.9, -20, 0.4, 2.2, 5, 3.4, 0x3a3228, { ghost: true }); g.shape(new THREE.CircleGeometry(2, 32).rotateY(Math.PI / 2).translate(-45.94, G + 5 + 12.4, -20), 0xffd9a0);
    this.spot('tidewatch', 61, 0, -11.4, 1.6, 'The Tidewatch');
    const made = g.done(S); for (const m of made.floors) { m.userData.kind = 'ground'; this.pickables.push(m); }
  }
  private spot(id: string, x: number, y: number, z: number, r: number, label: string, obj?: THREE.Object3D) { this.spots.push({ id, kind: 'lm', pos: V(x, y, z), r, label, obj } as Spot); }
  /** a stair's sides, where they stand above what's beside them */
  private edges(poly: P2[], h: (x: number, z: number) => number) {
    const cx = (poly[0][0] + poly[2][0]) / 2, cz = (poly[0][1] + poly[2][1]) / 2;
    for (let i = 0; i < 4; i++) { const a = poly[i], b = poly[(i + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(len / 0.6), nx = Math.sign((a[0] + b[0]) / 2 - cx) * (a[0] === b[0] ? 1 : 0), nz = Math.sign((a[1] + b[1]) / 2 - cz) * (a[1] === b[1] ? 1 : 0);
      for (let k = 0; k < n; k++) { const p: P2 = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], q: P2 = [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, out = veyGround(mx + nx * 0.2, mz + nz * 0.2), lo = Math.min(h(p[0] - nx * 0.02, p[1] - nz * 0.02), h(q[0] - nx * 0.02, q[1] - nz * 0.02), h(mx - nx * 0.02, mz - nz * 0.02)); if (out === null || out < lo - 0.3) this.world.poly([p, q, [q[0] - nx * 0.3, q[1] - nz * 0.3], [p[0] - nx * 0.3, p[1] - nz * 0.3]], -4, G + lo - 0.02); } }
  }
  /** the Eighth Step: a low room you walk straight into */
  private inn(g: Grey) {
    const h = HOUSES.find((q) => q.id === 'inn')!, t = h.tint, T = 0.4, top = 3.2;
    for (const [x, z, w, d] of [[(h.x0 + h.x1) / 2, h.z0 + T / 2, h.x1 - h.x0, T], [(h.x0 + h.x1) / 2, h.z1 - T / 2, h.x1 - h.x0, T], [h.x0 + T / 2, 20.5, T, 10.6], [h.x1 - T / 2, 17.1, T, 3.8], [h.x1 - T / 2, 23.4, T, 4.8]] as [number, number, number, number][]) g.box(x, z, w, d, 0, top, t);
    g.box(h.x1 - T / 2, 20, T, 2, 2.5, top - 2.5, t); g.box((h.x0 + h.x1) / 2, 20.5, h.x1 - h.x0 + 0.6, 11.2, top, h.h - top, t); this.world.box((h.x0 + h.x1) / 2, 20.5, h.x1 - h.x0, 10.6, G + top, 80, 'barrier');
    g.box(-25.6, 21.4, 1, 4.6, 0, 1.15, 0x7a5638); g.box(-21, 16.1, 3.4, 0.9, 0, 1.6, 0x5a4a44); g.box(-20.6, 24.6, 1.6, 0.9, 0, 1.2, 0x4a3a34); for (const [x, z] of [[-22.4, 19], [-18.6, 22.8], [-18.4, 17.6]]) g.round(x, z, 0.55, 0, 0.75, 0x8a6444);
    for (const z of [16.6, 23.6]) g.round(-13.2, z, 0.55, 0, 0.75, 0x8a6444);
  }
  /** the Bureau of Arrivals: too wide, too tall a door, and a hall with seven windows */
  private bureau(g: Grey) {
    const t = 0x7d9488, x0 = 22, x1 = 56, z0 = -43, z1 = -25, T = 0.6, h = 9, W = (x: number, z: number, w: number, d: number, y: number, hh: number) => g.box(x, z, w, d, y, hh, t);
    W(39, z0 + T / 2, 34, T, 0, h); W(x0 + T / 2, -34, T, 18, 0, h); W(x1 - T / 2, -34, T, 18, 0, h); W(29.2, z1 - T / 2, 14.4, T, 0, h); W(47.8, z1 - T / 2, 16.4, T, 0, h); W(38, z1 - T / 2, 3.2, T, 6, h - 6); g.box(39, -34, 34, 18, h, 25, t); this.world.box(39, -34, 34, 18, G + h, 90, 'barrier');
    g.box(39, -38.4, 32.6, 0.8, 0, 1.15, 0x6a4a38); g.box(39, -38.4, 32.6, 0.6, 3.3, h - 3.3, 0x6a4a38); this.world.box(39, -40.4, 33, 3.6, G, G + h);
    for (let i = 0; i < 8; i++) g.box(28.5 + i * 3, -38.4, 0.4, 0.7, 1.15, 2.15, 0x5a3c2c, { ghost: true });
    for (const x of [30, 48]) for (const z of [-29.5, -34]) g.round(x, z, 0.5, 0, h, 0x9aa89e); g.box(34, -27.2, 0.7, 0.6, 0, 1.5, 0x9a3a34);
    for (const x of [22.75, 55.25]) g.box(x, -28, 0.3, 1.4, 0, 2.6, 0x7a5a48, { ghost: true });
    this.world.box(42, -32.8, 1.5, 9.6, G, G + 1.9); for (const s of [-1, 1]) g.box(42 + s * 0.7, -32.8, 0.05, 9.4, 0.85, 0.06, 0x7a2430, { ghost: true });
    this.spot('b_ticket', 34, 0, -28.2, 1.1, 'Take a number'); this.spot('b_queue', 42, 0, -27, 1.2, 'The end of the line'); this.spot('b_window', 40.2, 0, -37.2, 1.0, 'Window 11'); this.spot('b_shut', 33, 0, -37.2, 1.2, 'Window 1'); this.spot('b_appeals', 54.4, 0, -28, 1.0, 'Appeals'); this.spot('b_noentry', 23.6, 0, -28, 1.0, 'No Entry');
    this.crowd.add({ ...soul(42, G, -39.6, 0, 11), size: 1.02 }); for (let k = 0; k < 9; k++) this.crowd.add(soul(42 + Math.sin(k * 9) * 0.08, G, -37.1 + k * 1.05, Math.PI, 40 + k));
  }
  /** the Painter's house: its whole front stands open to the square, and a porch roof you can climb onto */
  private studioBlock(g: Grey) {
    const t = 0xa8788a; g.box(20, -5.85, 6, 0.3, 0, 7, t); g.box(20, 0.85, 6, 0.3, 0, 7, t); g.box(22.85, -2.5, 0.3, 6.6, 0, 7, t); g.box(20, -2.5, 6, 6.8, 3.2, 3.8, t); this.world.box(20, -2.5, 6, 6.8, G + 3.2, 80, 'barrier');
    g.box(16.3, -2.5, 1.5, 6.4, 2.7, 0.2, 0x7a5a48, { walk: true }); for (const z of [-5.5, 0.5]) g.box(15.7, z, 0.18, 0.18, 0, 2.7, 0x4a3a34); g.box(16.4, 1.35, 1, 0.9, 0, 1.85, 0x8a6a4a, { walk: true }); g.box(16.4, 2.3, 1, 0.9, 0, 0.95, 0x8a6a4a, { walk: true });
    g.box(21, -2.5, 0.12, 1.2, 0.8, 1.5, 0xc9a24a, { ghost: true, ry: 0.15 }); this.world.disc(21, -2.5, 0.6, G, G + 2.2); this.spot('studio', 19.8, 0, -2.5, 1.4, 'The Painter’s Studio'); this.spot('studio', 17.2, 0, -2.5, 1.0, 'The Painter’s Studio');
  }
  /** over the roofs of the Hill: up the side of one house, a plank, a gap that looks worse than it is, and down again */
  private roofs(g: Grey) {
    for (let i = 0; i < 12; i++) g.box(-37.75 - i * 0.5, -23.4, 0.5, 1.2, 4, 1.42 + i * 0.42, 0x8f887a, { walk: true });
    g.box(-37, -28, 3, 0.8, 9.84, 0.2, 0x7a5a3a, { walk: true }); g.round(-26.4, -28, 0.09, 9.6, 2.4, 0xc9a24a);
    g.box(-24.6, -26.6, 1.5, 1.7, 7.2, 0.2, 0xc87a3a, { walk: true }); g.box(-23.2, -26.4, 1.1, 1.1, 5, 1.15, 0x8a6a4a, { walk: true });
  }
  private stalls(g: Grey) {
    [27.6, 34.4, 45.6, 51.4].forEach((x, i) => g.box(x, street(x) - 3, 2, 0.9, 0, 2.5, [0xc85a4a, 0x5a8a6a, 0xd8a84a, 0x5a7aa8][i])); [31.4, 37, 43.4, 49.6].forEach((x, i) => g.box(x, street(x) + 3, 2, 0.9, 0, 2.5, [0x9a6aa8, 0xd8784a, 0x4a9a9a, 0xb8a05a][i]));
    g.box(25.7, 10.3, 2.4, 0.8, 0, 1.05, 0xc85a4a, { ry: -2.36 + Math.PI / 2 + Math.PI / 2 }); for (const [x, z] of [[25.2, 9], [26.9, 10.7]]) g.box(x, z, 0.12, 0.12, 0, 2.4, 0x5a3a2a, { ghost: true });
    for (let x = 25; x < 55; x += 2.5) g.box(x + 1.25, street(x + 1.25), 0.2, 7.4, 5.4, 0.18, 0x5a6a72, { ghost: true }); // the roof's ribs
    g.round(41.4, street(41.4) + 2.2, 0.8, 0, 1.3, 0xb8b4a4, 1.05);
  }
  /** a gap in the lane houses, easy to miss */
  private niche(g: Grey) { g.box(-30.55, 0.5, 3.1, 3, -1, 2.2, 0x8f887a, { walk: true }); g.box(-30.55, 0.5, 3.1, 3, 3.6, 5, 0xa8786a); }

  /** the Lighthouse, in its real size: fifty-two metres, the tallest thing in Vey */
  private tower() {
    const S = this.scene, g = new THREE.Group(), stone = new THREE.MeshStandardMaterial({ color: 0xc8c2b4, roughness: 0.9 }), iron = new THREE.MeshStandardMaterial({ color: 0x3a3e46, metalness: 0.5, roughness: 0.5 });
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, y: number) => { const q = new THREE.Mesh(geo, m); q.position.y = y; g.add(q); return q; };
    add(new THREE.LatheGeometry([[5.5, -3], [5.5, 1.6], [5.0, 3], [4.6, 9], [4.1, 20], [3.6, 32], [3.35, 40.4], [4.3, 41.4], [5.3, 42.0], [5.3, 42.1], [0, 42.1]].map(([r, y]) => new THREE.Vector2(r, y)), 40), stone, 0);
    const rail = add(new THREE.TorusGeometry(5.1, 0.05, 6, 48).rotateX(Math.PI / 2), iron, 43.2); rail.castShadow = false;
    const lantern = add(new THREE.CylinderGeometry(2.7, 2.7, 3.8, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xfff1c8, emissive: 0xffd89a, emissiveIntensity: 0.6, transparent: true, opacity: 0.5, roughness: 0.1, side: THREE.DoubleSide }), 44);
    add(new THREE.LatheGeometry([[3.1, 0], [3, 0.6], [2.2, 2.2], [0.9, 3.3], [0.12, 3.7], [0.05, 6.1], [0, 6.1]].map(([r, y]) => new THREE.Vector2(r, y)), 32), new THREE.MeshStandardMaterial({ color: 0x5f8f80, metalness: 0.4, roughness: 0.55 }), 45.9);
    const lamps: THREE.Mesh[] = [], lampMat: THREE.MeshStandardMaterial[] = []; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, m = new THREE.MeshStandardMaterial({ color: 0x2a2030, emissive: 0xfff1c8, emissiveIntensity: 0 }), l = add(new THREE.SphereGeometry(0.26, 14, 10), m, 43.4 + (i % 2) * 1.1); l.position.x = Math.cos(a) * 1.5; l.position.z = Math.sin(a) * 1.5; lamps.push(l); lampMat.push(m); }
    const beam = new THREE.Group(); beam.position.y = 44; const bm = new THREE.MeshBasicMaterial({ map: K.softTex('beam'), color: 0xfff1c8, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }); for (const d of [1, -1]) { const c = new THREE.Mesh(new THREE.ConeGeometry(12, 160, 24, 1, true).translate(0, -80, 0), bm); c.rotation.z = (d * Math.PI) / 2 - d * 0.1; beam.add(c); } g.add(beam);
    const light = new THREE.PointLight(0xffe0a8, 120, 140, 1.4); light.position.y = 44; g.add(light);
    const halo = new THREE.Sprite(K.M.glow(0xffe6b0, 0.9)); halo.scale.set(14, 14, 1); halo.position.y = 44; halo.name = 'halo'; g.add(halo);
    const door = new THREE.Group(); door.position.set(0, 0, 5.35); const frame = new THREE.Mesh(new THREE.BoxGeometry(2.9, 4.2, 0.6), stone), leaf = new THREE.Mesh(new THREE.BoxGeometry(2, 3.4, 0.2), new THREE.MeshStandardMaterial({ color: 0x5a3a26, roughness: 0.7 })); frame.position.y = 2.1; leaf.position.set(0, 1.7, 0.28); door.add(frame, leaf); g.add(door);
    const windows: THREE.Mesh[] = []; for (let i = 0; i < 11; i++) { const y = 6 + i * 3.1, a = i * 0.95 + 0.6, r = 4.95 - (y / 42) * 1.6, w = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 1.2), new THREE.MeshBasicMaterial({ color: 0xffc070 })); w.position.set(Math.sin(a) * r, y, Math.cos(a) * r); w.rotation.y = a; g.add(w); windows.push(w); }
    g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m.material as THREE.Material).transparent) m.castShadow = m.receiveShadow = true; });
    g.position.set(0, G, 0); S.add(g); this.lh = { group: g, lamps, lampMat, beam, lantern, windows, door, light }; this.world.disc(0, 0, 5.5, -4, G + 52); this.world.box(0, 5.4, 2.9, 0.7, G, G + 4.2);
    door.traverse((o) => { Object.assign(o.userData, { kind: 'lm', id: 'lighthouse' }); this.pickables.push(o); }); this.spot('lighthouse', 0, 0, 6.6, 2.3, 'The Lighthouse', door);
  }
  /** a stand-in for the golden dinosaur: its basin, its bulk and its height */
  private dinosaur(g: Grey) {
    const [x, z] = [-6, 17]; g.round(x, z, 3, 0, 0.7, 0xb8b4a4); const gold = 0xd8a030; const body = new THREE.SphereGeometry(1, 24, 16).scale(1.5, 1.05, 0.95).translate(x, G + 1.9, z), neck = new THREE.CylinderGeometry(0.28, 0.6, 3.4, 16).rotateZ(-0.35).translate(x + 1.7, G + 3.7, z), head = new THREE.SphereGeometry(0.42, 16, 12).scale(1.4, 0.85, 0.85).translate(x + 2.35, G + 5.35, z), tail = new THREE.ConeGeometry(0.42, 2, 14).rotateZ(1.9).translate(x - 1.8, G + 1.3, z); for (const q of [body, neck, head, tail]) g.shape(q, gold); for (const [a, b] of [[-0.8, -0.5], [-0.8, 0.5], [0.8, -0.5], [0.8, 0.5]]) g.shape(new THREE.CylinderGeometry(0.28, 0.32, 1.3, 12).translate(x + a, G + 1.1, z + b), gold); this.world.disc(x, z, 1.6, G, G + 5.5);
    this.hitBox(x, G + 2.4, z, 5.6, 4.6, 5.6, 'fountain'); this.spot('fountain', x + 2.6, 0, z + 2.6, 1.7, 'The Golden Fountain');
  }
  /** the Tide Gate: burning in the water at the end of the Steps */
  private gateOut() {
    const S = this.scene, g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: 0x9a958a, roughness: 0.9 }), top = new THREE.TorusGeometry(3.1, 0.55, 10, 40, Math.PI); for (const x of [-3.1, 3.1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.8, 9, 16), st); p.position.set(x, 2, 0); g.add(p); } const a = new THREE.Mesh(top, st); a.position.y = 6.4; g.add(a);
    const pane = new THREE.Shape(); pane.moveTo(-2.6, -2.4); pane.lineTo(2.6, -2.4); pane.lineTo(2.6, 6.4); pane.absarc(0, 6.4, 2.6, 0, Math.PI, false); pane.lineTo(-2.6, -2.4); const pg = new THREE.ShapeGeometry(pane, 24), uv = pg.getAttribute('uv') as THREE.BufferAttribute, p = pg.getAttribute('position'); for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 9 + 0.5, (p.getY(i) - 3) / 12 + 0.5);
    const portal = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({ map: K.portalTex(), transparent: true, opacity: 0.88, side: THREE.DoubleSide })); g.add(portal); const glow = new THREE.Sprite(K.M.glow(0x7fe3ff, 0.55)); glow.scale.set(11, 12, 1); glow.position.y = 4; g.add(glow);
    g.userData.portal = portal; g.position.set(0, 0.2, HERE.gate.z); S.add(g); this.gate = g; this.gateLight = HERE.gate.z - 4; this.spot('tidegate', 0, -0.75, 34.4, 2.2, 'The Tide Gate — down into the Deep'); g.traverse((o) => { Object.assign(o.userData, { kind: 'lm', id: 'tidegate' }); this.pickables.push(o); });
  }
  /** one post for each lamp. The fourteenth has no glass, and nobody says why */
  private posts() {
    const iron = new THREE.MeshStandardMaterial({ color: 0x2c3038, metalness: 0.5, roughness: 0.55 });
    POSTS.forEach(([x, z], i) => {
      const y = this.floorOf(x, z), g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 4.2, 12), iron), foot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.4, 12), iron); pole.position.y = 2.1; foot.position.y = 0.2; pole.castShadow = true; g.add(pole, foot); const head = new THREE.Group(); head.position.y = 4.5; g.add(head);
      const cage = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.3, 6), iron); cage.position.y = 0.45; head.add(cage); for (let k = 0; k < 6; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.6, 5), iron); b.position.set(Math.cos(k * 1.047) * 0.24, 0.02, Math.sin(k * 1.047) * 0.24); head.add(b); }
      if (i < 13) { const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.54, 12), new THREE.MeshStandardMaterial({ color: 0x2a2030, emissive: 0, roughness: 0.2 })); head.add(glass); g.userData = { head, glass, glow: null }; this.lampPosts.push(g); }
      g.position.set(x, y, z); this.scene.add(g); this.world.disc(x, z, 0.18, y - 1, y + 5);
    });
  }
  protected override postOn(i: number, lit: number) { return i < Math.floor(lit); }
  protected override runWater() { /* the stand-in is dry */ }

  // ---------------------------------------------------------------- the ways out
  protected override buildPortals() {
    const S = this.scene, st = new THREE.MeshStandardMaterial({ color: 0x8a8790, roughness: 0.85 }), arch = (id: DoorId, x: number, y: number, z: number, ry: number, w: number, h: number, col: number, label: string, open: (lit: number) => boolean, r = 1.7, step = 1) => {
      const g = new THREE.Group(), s = Math.sin(ry), c = Math.cos(ry), fy = y; for (const e of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, h, 0.5), st); p.position.set((e * (w + 0.4)) / 2, h / 2, 0); g.add(p); this.world.disc(x + (e * (w + 0.4) * c) / 2, z - (e * (w + 0.4) * s) / 2, 0.3, G + y - 1, G + y + h); } const l = new THREE.Mesh(new THREE.BoxGeometry(w + 1, 0.45, 0.6), st); l.position.y = h + 0.2; g.add(l);
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })); pane.position.y = h / 2; g.add(pane); const glow = new THREE.Sprite(K.M.glow(col, 0.6)); glow.scale.set(w * 2, h * 1.6, 1); glow.position.set(0, h / 2, 0.4); g.add(glow); this.world.turned(x, z, w, 0.3, ry, G + y, G + y + h, 'way');
      g.position.copy(V(x, fy, z)); g.rotation.y = ry; S.add(g); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { Object.assign(o.userData, { kind: 'lm', id }); this.pickables.push(o); } }); this.spot(id, x + s * step, y, z + c * step, r, label, g); const way: Way = { glow, pane, open, group: g }; this.ways.set(id, way); return way;
    };
    const A = HERE;
    arch('irongate', A.irongate.x, 0, A.irongate.z, A.irongate.ry, 2.6, 3.6, 0xff8a4a, 'The Iron Gate', (n) => n >= 3); arch('rush', A.rush.x, 0.3, A.rush.z, A.rush.ry, 3.2, 3.8, 0xffc050, 'The Rush', (n) => n >= 5, 2, 1.3);
    arch('pier', A.armada.x, -0.6, A.armada.z, A.armada.ry - Math.PI / 2 + Math.PI, 2.2, 3.2, 0xbcd0ff, 'The Armada Pier', (n) => n >= 8); arch('observatory', A.observatory.x, 0.3, A.observatory.z - 2.2, 0, 1.6, 2.6, 0x9ad0ff, 'The Observatory', (n) => n >= 10, 1.7, 1.2);
    const obs = new THREE.Mesh(new THREE.SphereGeometry(2.7, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5f8f80, roughness: 0.6 })), drum = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.8, 3.2, 28), st); drum.position.copy(V(A.observatory.x, 1.9, A.observatory.z - 4.7)); obs.position.copy(V(A.observatory.x, 3.5, A.observatory.z - 4.7)); S.add(drum, obs); this.world.disc(A.observatory.x, A.observatory.z - 4.7, 2.8, 0, G + 6);
    const lan = arch('lantern', A.stair.x, 0, A.stair.z, A.stair.ry, 1.1, 2.3, 0xffe2b0, 'The Lantern Stair', () => true, 1.3); lan.hidden = () => !this.stairOpen; const led = arch('ledger', A.ledger.x, 0, A.ledger.z, A.ledger.ry, 0.9, 2, 0xffb870, 'A cupboard', () => true, 1.2); led.hidden = () => !this.ledgerOpen;
    // the Well, the Drain, and the foot of the Sky Stair
    { const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, 0.95, 28, 1, true), new THREE.MeshStandardMaterial({ color: 0x8a8790, roughness: 0.9, side: THREE.DoubleSide })), wa = new THREE.Mesh(new THREE.CircleGeometry(1.18, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2fbfa0 })), glow = new THREE.Sprite(K.M.glow(0x7fffe0, 0.6)); ring.position.y = 0.47; wa.position.y = 0.45; glow.scale.set(4, 4, 1); glow.position.y = 0.9; g.add(ring, wa, glow); g.position.copy(V(A.well.x, 0, A.well.z)); S.add(g); this.world.disc(A.well.x, A.well.z, 1.3, G - 1, G + 0.95); for (const m of [ring, wa]) { Object.assign(m.userData, { kind: 'lm', id: 'well' }); this.pickables.push(m); } this.spot('well', A.well.x, 0, A.well.z, 2.1, 'The Grotto Well', g); this.ways.set('well', { glow, pane: wa, open: (n) => n >= 3, group: g }); }
    { const g = new THREE.Group(), lid = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 24), new THREE.MeshStandardMaterial({ color: 0x3a3e46, metalness: 0.5, roughness: 0.5 })), glow = new THREE.Sprite(K.M.glow(0x49c9b4, 0.7)); lid.position.y = 0.02; glow.scale.set(1.6, 2, 1); glow.position.y = 0.6; g.add(lid, glow); g.position.copy(V(A.drain.x, 0, A.drain.z)); S.add(g); this.spot('drain', A.drain.x, 0, A.drain.z, 1.5, 'The Drain', g); this.ways.set('drain', { glow, open: () => this.drainOpen, group: g }); }
    this.spot('skystair', A.sky.x - 3.2, 0, A.sky.z + 2.2, 1.9, 'The Sky Stair');
    for (const [id, x, z, r, label] of [['fold', A.fold.x, A.fold.z, 1.3, 'The founders’ plate'], ['table', A.table.x, A.table.z, 2.6, 'The long table'], ['stall', A.stall.x + Math.sin(A.stall.face) * 2, A.stall.z + Math.cos(A.stall.face) * 2, 1.4, 'Mr. Gallow, flowers'], ['heron', A.heron.x, A.heron.z, 1.5, 'The old heron'], ['paper', A.paper.x + Math.sin(A.paper.face) * 1.1, A.paper.z + Math.cos(A.paper.face) * 1.1, 1.5, 'The Evening Tide']] as [string, number, number, number, string][]) this.spot(id, x, 0, z, r, label);
  }
  /** a wide spiral you can climb for as long as there are treads */
  protected override placeSkyStair(open: boolean) {
    const { x, z } = HERE.sky, N = 36, turn = 0.4, tread = (i: number): [number, number, number, number] => { const a = 2.6 + i * turn; return [x + Math.cos(a) * 1.7, 0.3 * (i + 1), z + Math.sin(a) * 1.7, -a]; };
    if (!this.skyStair) {
      const g = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 30, 20), new THREE.MeshStandardMaterial({ color: 0xc8c4ba, roughness: 0.8 })); pole.position.set(x, G + 14, z); g.add(pole); this.treads = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: 0xb8b4aa, roughness: 0.85 }));
      const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(2, 0.16, 0.86), this.treads.material as THREE.Material, 84), m = new THREE.Matrix4(); for (let i = 0; i < 84; i++) { const [a, y, b, ry] = tread(i); m.makeRotationY(ry).setPosition(a, G + y - 0.08, b); inst.setMatrixAt(i, m); } g.add(inst); const glow = new THREE.Sprite(K.M.glow(0xfff3c0, 0.7)); glow.scale.set(18, 11, 1); glow.position.set(x, G + 27, z); glow.name = 'sky'; g.add(glow); this.skyStair = g; this.scene.add(g);
      this.world.disc(x, z, 0.6, -4, 30); for (let i = 0; i < N; i++) { const [a, y, b, ry] = tread(i); this.world.turned(a, b, 2, 0.86, ry, G + y - 0.16, G + y, 'stair'); } const k = this.pickups.find((p) => p.id === 'k7'); this.stairKey = tread(31); if (k) this.placeStairKey();
    }
    this.skyStair.getObjectByName('sky')!.visible = open;
  }
  private stairKey: [number, number, number, number] = [0, 0, 0, 0];
  protected override placeStairKey() { if (!this.skyStair) { this.placeSkyStair(false); return; } const k = this.pickups.find((p) => p.id === 'k7'); if (!k) return; const [x, y, z] = this.stairKey; k.pos.set(x, G + y, z); k.obj.position.set(x, G + y + 0.9, z); }
  protected override placeKit() { /* nothing from the old kits */ }

  protected override buildDistricts() { this.ready = Promise.all([...this.people.map((p) => p.model.loaded), this.diverModel?.loaded]).catch((e) => console.warn(String(e))).then(() => this.finish()); this.peopleOut(); }
  protected override finish() {
    const S = this.scene, hit = (o: THREE.Object3D, id: string) => { Object.assign(o.userData, { kind: 'lm', id }); this.pickables.push(o); };
    this.mergeStatics(); this.keepDry(); this.lightSea();
    // things that belong to scenes, not to a city: the paper, the table, the flowers, what you left behind
    this.board = new NoticeBoard(S, G); this.foldPlate = new FoldPlate(S, G); hit(this.foldPlate.hit, 'fold'); this.stall = new FlowerStall(S, G); hit(this.stall.hit, 'stall'); this.did = new WhatYouDid(S, this.quality === 'low'); this.table = new LongTable(S, G); hit(this.table.hit, 'table');
    this.stillShadows(); return this.crowd.load(S);
  }
  protected override peopleOut() {
    this.rounds.forEach(({ path, n }, r) => { for (let i = 0; i < n; i++) { const at = Math.floor((i / n) * path.length), a = path[(at + path.length - 1) % path.length], b = path[at], k = (i * 0.37) % 1; this.crowd.add({ ...soul(a[0] + (b[0] - a[0]) * k, G, a[1] + (b[1] - a[1]) * k, 0, 100 + r * 20 + i, path), at }); } });
    for (const [x, z, h, n] of [[-13.6, 21.4, 1.4, 81], [-13.4, 18.4, 1.9, 82], [-24.2, 21, -1.6, 83], [-20.8, 17.4, 3, 84], [29, 9, 0.4, 85], [40.2, 6.6, 2.4, 86]]) this.crowd.add(soul(x, G, z, h, n));
  }
  protected override setting() { super.setting(); this.world.respawn = [0, 27]; this.world.killY = HERE.sea - 1.1; }
  override render(o: Parameters<Plaza['render']>[0]) {
    const lit = o.doors ?? o.lit; for (const w of this.ways.values()) { const hid = w.hidden?.() ?? false, on = w.open(lit); w.group.visible = !hid; w.glow.visible = on; if (w.pane) { const m = w.pane.material as THREE.MeshBasicMaterial; m.userData.col ??= m.color.clone(); m.color.copy(m.userData.col as THREE.Color).multiplyScalar(on ? 0.9 : 0.12); } }
    super.render(o);
  }
}
