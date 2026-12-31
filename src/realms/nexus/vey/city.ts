// The new city of Vey (docs/hub-build.md). Nothing in it is taken from the old one: no streets, buildings, landmarks or scenes
// (docs/hub-decisions.md). It shares only the invisible workings of the hub: people, talk, camera, rain and saves.
import * as THREE from 'three';
import * as K from '../kit3d';
import { Plaza, type Spot } from '../plaza';
import { CityWorld } from '../own/walk';
import { GROUND, HERE } from '../places';
import { Folk, person } from './folk';
import { Life } from '../look/life';
import { shy, Whole } from '../look/crumbs';
import { Nav } from '../look/nav';
import { spatter } from '../look/draw';
import type { DeepAPI } from '../../deep/types';
import { FlowerStall, FoldPlate, LongTable, WhatYouDid } from '../after';
import { NoticeBoard } from '../tidings';
import { Grey } from './grey';
import { dinosaur } from './dinosaur';
import { Glow, KIND } from './glow';
import { AT, INN, innFront, innRoom } from './inn';
import * as C from './corners';
import { KIT, rng } from './houses';
import { Ball } from './ball';
import { cabins, FLUME_AT, flume, LIFT, paternoster, Rides, rushPier, WHEEL, wheelParts } from './rides';
import { wakes } from './wakes';
import { dress, dressing } from './dressing';
import { lived } from './hill';
import { quayLife } from './quay';
import { REGULARS, type RegId } from './regulars';
import { SCENES2, square } from './square';
import { keeper, market, STALLS } from './market';
import { bureauDoor, bureauHall } from './office';
import { canalside } from './canalside';
import * as B from '../look/build';
import { carry, moved, to, up, type Shift } from '../own/move';
import { Mason, P } from './mason';
import { reflections } from './night';
import { Heaven, Sound } from '../look/out';
import { whole } from '../look/repaint';
import { C as COL } from '../look/palette';
const HOR = new THREE.Color(COL.mist);
import { rill, streets } from './streets';
import { glass, halo, lit, pictures, U } from './stuff';
import { lighthouse } from './tower';
import { town } from './town';
import { GROUNDS, HOUSES, POSTS, STAIRS, stairAt, steps, placeAt, TERRACE, veyGround, type P2 } from './map';

/** things to knock over: x, z, and whether it's a crate */
const BARRELS: [number, number, 0 | 1][] = [[9.4, 0.1, 0], [10.15, 0.05, 0], [23.95, 2.7, 1], [24.9, 2.85, 1], [23.6, 0.65, 0], [23.4, 9.9, 1], [-12.1, -7.7, 0], [-11.5, -8.2, 0], [12.5, 23, 1], [44.3, -7.4, 0], [34.2, -7.4, 1], [-25.5, 6.8, 0], [-33.7, 10.7, 1], [-30.6, 32.6, 1], [-20.2, 32.6, 0], [-28.6, 32.5, 0], [47, 22.8, 0], [-43, -13, 1], [27.2, -19.4, 1], [-11.6, -26.4, 0]];
const G = GROUND, V = (x: number, y: number, z: number) => new THREE.Vector3(x, G + y, z);
/** where each finished piece went, from where it was first drawn */
const HALL: Shift = { dx: -8, dz: 5 }, OPEN: Shift = { dx: 13.15, dz: 16, q: 1 };
type DoorId = 'tidegate' | 'skystair' | 'irongate' | 'drain' | 'well' | 'rush' | 'pier' | 'observatory' | 'lantern' | 'ledger';
interface Way { glow: THREE.Sprite; pane?: THREE.Mesh; open: (lit: number) => boolean; group: THREE.Group; hidden?: () => boolean }

export class VeyPlaza extends Plaza {
  override readonly world: CityWorld = new CityWorld((x, z) => { const h = veyGround(x, z); return h === null ? null : G + h; });
  private grey!: Grey; private M = new Mason(whole); readonly glow = new Glow(); private ways = new Map<DoorId, Way>(); private beamMat: THREE.ShaderMaterial | null = null; 
  override floorOf(x: number, z: number) { return G + (veyGround(x, z) ?? 0); }
  override plankAt(x: number, y: number, z: number) { const p = placeAt(x, z); return p === 'rushpier' || p === 'pier' || (p === 'inn' && x < -19.4) || y > G + TERRACE + 3; }
  override roomAt(x: number, y: number, z: number) { const p = placeAt(x, z); if (p === 'inn' && x < -19.4) return 0.58; if (p === 'bureau' && z < -20.6) return 0.88; if (y > G + 7) return 1; if (x > 7.3 && x < 14 && z > -7 && z < -1) return 0.62; if (x < -18 && x > -33.4 && z > -8 && z < 8) return 0.78; return ({ market: 0.92, row: 0.95 } as Record<string, number>)[p] ?? 1.05; }
  protected override get pools(): [number, number, number, number][] { return [[1.5, 20, 2.6, 1.6], [-9.4, 22.6, 1.9, 1.2], [11, 13, 2.4, 1.5], [4.6, -10, 2, 1.1], [-11.2, -6, 1.7, 1], [6, 23, 1.8, 1.1], [33, -10.2, 2, 0.9], [41, 1.3, 1.8, 0.7], [-24.6, -3, 1, 1.6], [30, -19.2, 2.4, 0.7], [-27, 11, 2.2, 1]]; }
  /** nobody walks the old rounds: the strangers find their own way (look/strangers.ts) */ protected override get rounds(): { path: P2[]; n: number }[] { return []; }

  /** what the water needn't hold: rain, blurs, shades */ /** too small to see in it */ private tiny: THREE.Object3D[] = []; /** the small parts of people, the panes in far windows, the barrels on somebody else's island: from far enough off they aren't there */
  private parts: { o: THREE.Object3D; at: THREE.Vector3 | null; far: number }[] = []; private partT = 0;
  private trim() {
    if (--this.partT > 0) return; this.partT = 15; const c = this.camera.position, v = new THREE.Vector3(), s = new THREE.Sphere();
    if (!this.parts.length) { for (const p of this.people) p.model.group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return; m.geometry.computeBoundingSphere(); m.getWorldScale(v); if (m.geometry.boundingSphere!.radius * v.x < 0.2) this.parts.push({ o, at: null, far: 15 }); }); this.scene.traverse((o) => { if (o.name === 'glass' && (o as THREE.Mesh).isMesh) { const m = o as THREE.Mesh; m.geometry.computeBoundingSphere(); s.copy(m.geometry.boundingSphere!).applyMatrix4(m.matrixWorld); this.parts.push({ o, at: s.center.clone(), far: 38 + s.radius }); } else if (o.name === 'tied') this.parts.push({ o, at: null, far: 40 }); }); for (const t of this.life?.loosely ?? []) this.parts.push({ o: t, at: null, far: 32 }); }
    for (const p of this.parts) { const q = p.at ?? v.setFromMatrixPosition(p.o.matrixWorld), near = q.distanceToSquared(c) < p.far * p.far; if (near) p.o.layers.enable(0); else p.o.layers.disable(0); }
  }
  private blurs: THREE.Object3D[] = []; private movers: THREE.Object3D[] = []; private blurT = 0;
  private get unmirrored(): THREE.Object3D[] {
    if (--this.blurT < 0) { this.blurT = 90; this.blurs = []; this.movers = []; const look = (o: THREE.Object3D, own: boolean) => { if ((o as THREE.Sprite).isSprite || (o as THREE.Points).isPoints || (o as THREE.LineSegments).isLineSegments || o.name === 'shade' || o.name === 'rain' || o.name === 'glass') { this.blurs.push(o); return; } if (own && (o.name === 'stranger' || o.name === 'tied')) { this.movers.push(o); return; } for (const c of o.children) look(c, own); }; for (const o of this.scene.children) look(o, true); for (const p of this.people) this.movers.push(p.model.group); }
    const c = this.camera.position; return [...this.tiny, ...this.blurs, ...this.movers.filter((o) => { const p = o.position; return (p.x - c.x) ** 2 + (p.z - c.z) ** 2 > (o.name === 'tied' ? 484 : 225); }), ...(this.life?.unmirrored ?? [])];
  }
  protected override air() {
    super.air(); const S = this.scene; this.sky.group.removeFromParent(); this.sea.mesh.removeFromParent();
    const sky = new Heaven(), sea = new Sound(S, [...GROUNDS.filter((g) => !['pier', 'rushpier'].includes(g.id)).map((g) => g.poly), ...STAIRS.map((q): P2[] => [[q.x0, q.z0], [q.x1, q.z0], [q.x1, q.z1], [q.x0, q.z1]])], !!this.calm, () => this.unmirrored); sea.quality = this.quality; this.sky = sky as unknown as typeof this.sky; this.sea = sea as unknown as typeof this.sea; S.add(sky.group, sea.mesh);
    (S.background as THREE.Color).copy(HOR); S.fog = new THREE.FogExp2(HOR.getHex(), 0.0165); S.environment = reflections(this.renderer); S.environmentIntensity = 0.55;
    this.hemi.color.set(0x5f7fae); this.hemi.groundColor.set(0x171310); this.hemi.intensity = 0.62; this.moon.color.set(0x9fbcff); this.moon.intensity = 0.85; this.moon.position.set(-42, 34, -60);
    U.tL.value = this.glow.light; U.tD.value = this.glow.from; const g = glass(); (g.uniforms.fogColor.value as THREE.Color).copy(HOR); g.uniforms.fogDensity.value = 0.0125;
  }
  protected override streets() {
    const S = this.scene, g = (this.grey = new Grey(this.world));
    g.draw = false; // solid here; the masons draw it (streets.ts, town.ts, tower.ts)
    // the land
    const site: B.Site = { M: this.M, glow: this.glow, W: this.world, rnd: rng(11) }; this.site = site;
    GROUNDS.forEach((q, i) => { if (q.id !== 'steps') g.ground(q.poly, q.h, veyGround, 0, i, q.id === 'lane' ? 0.75 : 12); });
    for (let i = 0; i < steps.n + 2; i++) g.box(0, steps.z0 + (i + 0.5) * steps.run, 8, steps.run, -3.4, 3.4 - (i + 1) * steps.rise, 0, { walk: true, ghost: true });
    for (const q of STAIRS) {
      const along = q.up === 'n' || q.up === 's', len = along ? q.z1 - q.z0 : q.x1 - q.x0, r = len / q.n;
      for (let i = 0; i < q.n; i++) { const c = (q.up === 'n' ? q.z1 - (i + 0.5) * r : q.up === 'w' ? q.x1 - (i + 0.5) * r : (along ? q.z0 : q.x0) + (i + 0.5) * r), x = along ? (q.x0 + q.x1) / 2 : c, z = along ? c : (q.z0 + q.z1) / 2, top = stairAt(q, x, z); g.box(x, z, along ? q.x1 - q.x0 : r, along ? r : q.z1 - q.z0, -4, top + 4, 0xa89c88, { walk: true, ghost: true }); }
      const e: P2[] = [[q.x0, q.z0], [q.x1, q.z0], [q.x1, q.z1], [q.x0, q.z1]]; this.edges(e, (x, z) => stairAt(q, x, z));
    }
    // the houses, the bridges and everything along the water
    this.climbs = streets(site); rill(this.M, S); town(site); this.lap = canalside(site, S); B.lagoon(site);
    moved(AT, () => { innFront(this.M, this.glow); innRoom(this.M, this.glow, S, this.world); }, S); { const c = HERE.irongate; for (const e of [-1, 1]) { const a = c.ry + e * 1.95, hx = c.x + Math.cos(c.ry) * e * 1.3, hz = c.z - Math.sin(c.ry) * e * 1.3; this.world.turned(hx - Math.cos(a) * e * 0.72 + Math.sin(c.ry) * 0.35, hz + Math.sin(a) * e * 0.72 + Math.cos(c.ry) * 0.35, 1.5, 0.14, a, G, G + 3.1); } }
    moved(HALL, () => this.bureau(g)); moved(OPEN, () => this.studioBlock(g)); moved({ dx: 4.4, dy: TERRACE - 5, dz: -4.5 }, () => this.roofs(g)); moved({ dx: 1, dy: -0.2, dz: -1 }, () => this.niche(g)); this.harbourThings();
    { const W = this.world, a = HERE.armada; W.turned(a.x, a.z, 5, 0.3, a.ry + Math.PI / 2, G - 1, G + 4, 'barrier'); W.box(-12.25, -26.85, 0.75, 0.75, G - 1, G + 3, 'barrier'); } // nobody gets round behind the pier's door, or into the corner by the Observatory's bridge
    market(this.M, this.glow, this.world); C.studio(this.M, this.glow); C.roofs(this.M); C.niche(this.M, this.glow); C.archive(this.M, this.glow); C.court(this.M, this.glow, this.world); C.lane(this.M, this.glow); C.shrine(this.M, this.glow, this.world); C.bellArch(this.M, this.glow); C.rails(this.M, this.world); C.observatory(this.M, this.glow); B.bureau(site, 14, 48, -38, -20, { x: 30, w: 3.2, h: 6 }); bureauDoor(this.M, this.glow); bureauHall(this.M, this.glow); C.posts(this.M, this.glow); square(this.M, this.glow, this.world, S);
    const bx = (x: number, z: number, w: number, d: number, y: number, h: number, walk = true) => { g.box(x, z, w, d, y, h, 0x9a8a78, { walk }); };
    rushPier(this.M, this.glow, this.world, bx); paternoster(this.M, this.glow, this.world, bx); this.slide = flume(this.M, this.glow, S, this.world); this.woken = wakes(this.M, this.glow, this.world, S); wheelParts(this.moving); cabins(this.moving); dressing(this.moving);
    this.spot('wheel', WHEEL.foot[0], 0, WHEEL.foot[1], 1.5, 'The Wheel'); this.spot('lift_up', LIFT.foot[0], 0, LIFT.foot[1], 1.3, 'The Paternoster: up'); this.spot('lift_down', LIFT.head[0], LIFT.top, LIFT.head[1], 1.2, 'The Paternoster: down'); this.spot('flume', FLUME_AT.top[0], TERRACE, FLUME_AT.top[1], 1.4, 'The Flume'); this.hitBox(LIFT.foot[0], G + 1.2, LIFT.z + 0.4, 2.9, 2.4, 1.4, 'lift_up'); this.hitBox(WHEEL.x, G + 1.5, WHEEL.z, 2.4, 2.4, 2.4, 'wheel');
    this.tower(); this.dinosaur(g); this.gateOut(); this.posts();
    // the arch at the foot of Lantern Lane, with the bell in it
    moved({ dx: -2.9, dz: -0.9 }, () => { for (const z of [9.55, 13.25]) g.box(-15.7, z, 1.15, 0.75, 0, 3.4); g.box(-15.7, 11.4, 1.3, 5.2, 3.4, 0.8, 0x8a8478);
    { const b = new THREE.Group(), m = new THREE.Mesh(new THREE.LatheGeometry([[0.02, 0], [0.2, -0.05], [0.24, -0.4], [0.38, -0.6]].map(([r, y]) => new THREE.Vector2(r, y)), 18), new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide })); b.add(m); b.name = 'bell'; b.position.copy(carry(V(-15.7, 3.35, 11.4))); S.add(b); this.spot('bell', -15.7, 0, 11.4, 1.3, 'The Bell Without a Rope', b); } });
    this.spot('archive', -29, TERRACE, -20, 1.8, 'The Archive'); this.spot('tidewatch', 44, 0, -10, 1.6, 'The Tidewatch');
    const made = g.done(S); this.glow.bake(0); for (const m of made.floors) { m.userData.kind = 'ground'; this.pickables.push(m); }
  }
  private spot(id: string, x: number, y: number, z: number, r: number, label: string, obj?: THREE.Object3D) { this.spots.push({ id, kind: 'lm', pos: carry(V(x, y, z)), r, label, obj } as Spot); }
  protected override hitBox(x: number, y: number, z: number, w: number, h: number, d: number, id: string) { const [a, b] = to(x, z); super.hitBox(a, up(y), b, w, h, d, id); }
  private site!: B.Site; /** the ways up out of the water */ climbs: ReturnType<typeof streets> = []; private lap: ((t: number) => void) | null = null;
  /** a stair's sides, where they stand above what's beside them */
  private edges(poly: P2[], h: (x: number, z: number) => number) {
    const cx = (poly[0][0] + poly[2][0]) / 2, cz = (poly[0][1] + poly[2][1]) / 2;
    for (let i = 0; i < 4; i++) { const a = poly[i], b = poly[(i + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(len / 0.6), nx = Math.sign((a[0] + b[0]) / 2 - cx) * (a[0] === b[0] ? 1 : 0), nz = Math.sign((a[1] + b[1]) / 2 - cz) * (a[1] === b[1] ? 1 : 0);
      for (let k = 0; k < n; k++) { const p: P2 = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n], q: P2 = [a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, out = veyGround(mx + nx * 0.2, mz + nz * 0.2), lo = Math.min(h(p[0] - nx * 0.02, p[1] - nz * 0.02), h(q[0] - nx * 0.02, q[1] - nz * 0.02), h(mx - nx * 0.02, mz - nz * 0.02)); if (out === null || out < lo - 0.3) this.world.poly([p, q, [q[0] - nx * 0.3, q[1] - nz * 0.3], [p[0] - nx * 0.3, p[1] - nz * 0.3]], -4, G + lo - 0.02); } }
  }
  /** the Bureau of Arrivals: too wide, too tall a door, and a hall with seven windows */
  private bureau(g: Grey) {
    const t = 0x7d9488, x0 = 22, x1 = 56, z0 = -43, z1 = -25, T = 0.6, h = 9, W = (x: number, z: number, w: number, d: number, y: number, hh: number) => g.box(x, z, w, d, y, hh, t);
    W(39, z0 + T / 2, 34, T, 0, h); W(x0 + T / 2, -34, T, 18, 0, h); W(x1 - T / 2, -34, T, 18, 0, h); W(29.2, z1 - T / 2, 14.4, T, 0, h); W(47.8, z1 - T / 2, 16.4, T, 0, h); W(38, z1 - T / 2, 3.2, T, 6, h - 6); g.box(39, -34, 34, 18, h, 21.5, t); this.world.box(39, -34, 34, 18, G + h, 90, 'barrier');
    g.box(39, -38.4, 32.6, 0.8, 0, 1.15, 0x6a4a38); g.box(39, -38.4, 32.6, 0.6, 3.3, h - 3.3, 0x6a4a38); this.world.box(39, -40.2, 33, 4.2, G, G + h);
    for (let i = 0; i < 8; i++) g.box(28.5 + i * 3, -38.4, 0.4, 0.7, 1.15, 2.15, 0x5a3c2c, { ghost: true });
    for (const x of [30, 48]) for (const z of [-29.5, -34]) g.round(x, z, 0.5, 0, h, 0x9aa89e); g.box(34, -27.2, 0.7, 0.6, 0, 1.5, 0x9a3a34);
    for (const x of [22.75, 55.25]) g.box(x, -28, 0.3, 1.4, 0, 2.6, 0x7a5a48, { ghost: true });
    this.world.box(42, -32.8, 1.5, 9.6, G, G + 1.9); for (const s of [-1, 1]) g.box(42 + s * 0.7, -32.8, 0.05, 9.4, 0.85, 0.06, 0x7a2430, { ghost: true });
    this.spot('b_ticket', 34, 0, -28.2, 1.1, 'Take a number'); this.spot('b_queue', 42, 0, -27, 1.2, 'The end of the line'); this.spot('b_window', 40.2, 0, -37.2, 1.0, 'Window 11'); this.spot('b_shut', 33, 0, -37.2, 1.2, 'Window 1'); this.spot('b_appeals', 54.4, 0, -28, 1.0, 'Appeals'); this.spot('b_noentry', 23.6, 0, -28, 1.0, 'No Entry'); this.world.box(23.0, -34, 0.8, 5.2, G, G + 1.9); for (const z of [-31.6, -34, -36.4]) this.world.box(53.05, z, 0.62, 1.32, G, G + 0.95); this.spot('b_file', 23.9, 0, -34, 1.1, 'A drawer, slightly open'); this.hitBox(23, G + 0.9, -34, 1, 1.9, 5, 'b_file');
    { const M = this.M, c = P('metal', 0x5f6e68, { m: 0.3, r: 1.2 }), h = P('metal', 0xa89a70, { m: 0.8 }); M.at(23, -34, 'office:file'); for (let i = 0; i < 6; i++) { const z = -36.2 + i * 0.88; M.box(22.95, G, z, 0.62, 1.86, 0.84, c, { b: 0.02 }); for (let k = 0; k < 4; k++) { const out = i === 2 && k === 2 ? 0.13 : 0.012; M.box(23.26 + out / 2, G + 0.09 + k * 0.44, z, out + 0.02, 0.4, 0.76, P('metal', i === 2 && k === 2 ? 0x7c8c84 : 0x687870, { m: 0.3, r: 1.1 }), { b: 0.008 }).box(23.3 + out, G + 0.2 + k * 0.44, z, 0.03, 0.03, 0.24, h).box(23.275 + out, G + 0.33 + k * 0.44, z, 0.012, 0.08, 0.2, P('plaster', 0xe4dcc0, { k: 0.3 })); } } M.box(23.33, G + 1.42, -34.44, 0.1, 0.06, 0.6, P('plaster', 0xe8dfc4, { k: 0.3 })); }
    { const [a, b] = to(42, -39.6), c = person(a, G, b, 0, 11); this.crowd.as(c, 'clerk'); this.crowd.add(c); }
  }
  /** the Painter's house: its whole front stands open to the square, and a porch roof you can climb onto */
  private studioBlock(g: Grey) {
    const t = 0xa8788a; g.box(20, -5.85, 6, 0.3, 0, 7, t); g.box(20, 0.85, 6, 0.3, 0, 7, t); g.box(22.85, -2.5, 0.3, 6.6, 0, 7, t); g.box(20, -2.5, 6, 6.8, 3.2, 3.8, t); this.world.box(20, -2.5, 6, 6.8, G + 3.2, 80, 'barrier');
    g.box(16.3, -2.5, 1.5, 6.4, 2.7, 0.2, 0x7a5a48, { walk: true }); for (const z of [-5.5, 0.5]) g.box(15.7, z, 0.18, 0.18, 0, 2.7, 0x4a3a34); g.box(16.3, -6.35, 0.92, 1, 0, 1.85, 0x8a6a4a, { walk: true }); g.box(15.35, -6.35, 0.92, 1, 0, 0.95, 0x8a6a4a, { walk: true });
    g.box(21, -2.5, 0.12, 1.2, 0.8, 1.5, 0xc9a24a, { ghost: true, ry: 0.15 }); this.world.disc(21, -2.5, 0.6, G, G + 2.2); this.spot('studio', 19.8, 0, -2.5, 1.4, 'The Painter’s Studio'); this.spot('studio', 17.2, 0, -2.5, 1.0, 'The Painter’s Studio');
  }
  /** over the roofs of the Hill: up the side of one house, a plank, a gap that looks worse than it is, and down again */
  private roofs(g: Grey) {
    for (let i = 0; i < 12; i++) g.box(-37.75 - i * 0.5, -23.4, 0.5, 1.2, 4, 1.42 + i * 0.42, 0x8f887a, { walk: true });
    g.box(-37, -28, 3, 0.8, 9.84, 0.2, 0x7a5a3a, { walk: true }); g.round(-26.4, -28, 0.09, 9.6, 2.4, 0xc9a24a);
    g.box(-24.6, -26.6, 1.5, 1.7, 7.2, 0.2, 0xc87a3a, { walk: true }); g.box(-23.2, -26.4, 1.1, 1.1, 5, 1.15, 0x8a6a4a, { walk: true });
  }
  /** boats that ride at their ropes, each hung on its own */
  private afloat: { g: THREE.Object3D; k: number; y: number }[] = []; private floats = new Mason(whole);
  private harbourThings() {
    C.harbour(this.M, this.glow, this.world, this.scene); quayLife(this.M, this.glow, this.world); lived(this.M, this.glow, this.world); this.hoop = [this.world.box(WHEEL.x, WHEEL.z, 3.6, 7.4, G + 2.35, G + 16), this.world.box(WHEEL.x, WHEEL.z, 3.6, 14.4, G + 4.8, G + 16)]; const F = this.floats, at: [number, number, number, number, number, boolean][] = [[-23.6, 37.6, 0.3, 4.6, 0x6e2420, false], [-29, 39.6, -0.25, 6.4, 0x2f4a4a, true], [-43.4, 29.2, 1.4, 5, 0x9a7b3c, true], [-12.4, 35.4, 0.12, 3.8, 0x44546a, false], [38.6, -16.2, 0.06, 3.4, 0x4a3a40, false], [48.4, -3.4, 1.7, 4, 0x2c4f42, false]];
    at.forEach(([x, z, ry, l, c, mast], i) => { F.at(0, 0, 'boat' + i); F.push(new THREE.Matrix4().makeRotationY(ry)); C.boat(F, l, c, undefined, { mast, tarp: i % 2 ? 0x9a5a40 : 0x5a6a70 }); F.pop(); this.afloat.push({ g: new THREE.Group(), k: i * 1.7, y: HERE.sea - 0.16 }); this.afloat[i].g.position.set(x, 0, z); this.scene.add(this.afloat[i].g); });
  }
  /** a gap in the lane houses, easy to miss */
  private niche(g: Grey) { g.box(-30.55, 0.5, 3.1, 3, -1, 2.2, 0x8f887a, { walk: true }); for (const [z, h] of [[-1.2, 0.86], [-1.6, 0.54]]) g.box(-31.4, z, 1.1, 0.4, 0, h, 0x8f887a, { walk: true }); g.box(-30.55, 0.5, 3.1, 3, 3.6, 5, 0xa8786a); }

  /** the Lighthouse, in its real size: fifty-two metres, the tallest thing in Vey */
  private tower() {
    const l = lighthouse(this.M, this.glow, this.scene), door = l.door; this.lh = l; this.beamMat = l.bm; this.world.disc(0, 0, 5.5, -4, G + 52); this.world.box(0, 5.4, 2.9, 0.7, G, G + 4.2);
    door.traverse((o) => { Object.assign(o.userData, { kind: 'lm', id: 'lighthouse' }); this.pickables.push(o); }); this.spot('lighthouse', 0, 0, 6.6, 2.3, 'The Lighthouse', door);
  }
  /** a stand-in for the golden dinosaur: its basin, its bulk and its height */
  private dinosaur(g: Grey) {
    const [x, z] = [-6, 17]; g.round(x, z, 3, 0, 0.62); dinosaur(this.M, this.glow, this.scene, this.quality); this.world.disc(x, z, 1.6, G, G + 5.5);
    this.hitBox(x, G + 2.4, z, 5.6, 4.6, 5.6, 'fountain'); this.spot('fountain', x + 2.6, 0, z + 2.6, 1.7, 'The Golden Fountain');
  }
  /** the Tide Gate: burning in the water at the end of the Steps */
  private gateOut() {
    const S = this.scene, g = new THREE.Group(), z = HERE.gate.z; C.tideGate(this.M, this.glow, z);
    const pane = new THREE.Shape(); pane.moveTo(-2.7, -1.4); pane.lineTo(2.7, -1.4); pane.lineTo(2.7, 5.4); pane.absarc(0, 5.4, 2.7, 0, Math.PI, false); pane.lineTo(-2.7, -1.4); const pg = new THREE.ShapeGeometry(pane, 24), uv = pg.getAttribute('uv') as THREE.BufferAttribute, p = pg.getAttribute('position'); for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 7.6 + 0.5, (p.getY(i) - 3.9) / 9 + 0.5);
    const portal = new THREE.Mesh(pg, Object.assign(C.veil(0x1272a8), { map: new THREE.Texture() })); g.add(portal); const glow = new THREE.Sprite(K.M.glow(0x3fa8e0, 0.2)); glow.scale.set(12, 13, 1); glow.position.y = 4; g.add(glow);
    g.userData.portal = portal; g.position.set(0, 0.2, HERE.gate.z); S.add(g); this.gate = g; this.gateLight = HERE.gate.z - 4; this.spot('tidegate', 0, -0.4, 31, 2.2, 'The Tide Gate — down into the Deep'); g.traverse((o) => { Object.assign(o.userData, { kind: 'lm', id: 'tidegate' }); this.pickables.push(o); });
  }
  /** one post for each lamp. The fourteenth has no glass, and nobody says why */
  private posts() {
    POSTS.forEach(([x, z], i) => {
      const y = this.floorOf(x, z), g = new THREE.Group(), head = new THREE.Group(); head.position.y = 4.38; g.add(head);
      if (i < 13) { const pane = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.165, 0.56, 6, 1, true), new THREE.MeshStandardMaterial({ color: 0x2a2030, emissive: 0, roughness: 0.2, side: THREE.DoubleSide })); head.add(pane); g.userData = { head, glass: pane, glow: null }; this.lampPosts.push(g); }
      g.position.set(x, y, z); this.scene.add(g); this.world.disc(x, z, 0.18, y - 1, y + 5);
    });
  }
  protected override postOn(i: number, lit: number) { return i < Math.floor(lit); }
  protected override runWater() { /* the stand-in is dry */ }

  // ---------------------------------------------------------------- the ways out
  protected override buildPortals() {
    const S = this.scene, arch = (id: DoorId, x: number, y: number, z: number, ry: number, w: number, h: number, col: number, label: string, open: (lit: number) => boolean, r = 1.7, step = 1) => {
      const g = new THREE.Group(), s = Math.sin(ry), c = Math.cos(ry), fy = y, M = this.M, small = id === 'lantern' || id === 'ledger', q = id === 'irongate' ? P('metal', 0x5a5450, { m: 0.5 }) : id === 'rush' ? P('paint', 0x9a3a34) : id === 'observatory' ? P('ashlar', 0x8c8a86) : id === 'pier' ? P('metal', 0x6a7480, { m: 0.5 }) : P('ashlar', 0xa09684); M.at(x, z);
      const spring = h - w * 0.36; M.frame(x, y, z, ry, () => { if (!small) M.box(0, -0.1, 0.1, w + 1.7, 0.16, 1.5, KIT.STONE, { b: 0.04 }); C.archway(M, w, spring, small ? 0.5 : 0.75, q, { thick: small ? 0.24 : 0.46, flat: 0.72, key: id === 'irongate' ? KIT.IRON : id === 'rush' ? KIT.BRASS : undefined }); if (id === 'irongate') { for (const e of [-1, 1]) { M.push(new THREE.Matrix4().makeRotationY(e * 1.95).setPosition(e * (w / 2), 0.05, 0.35)); M.prop('large_iron_gate', e * -0.72, 0, 0, 0, [0.5, 1.05, 1]); M.pop(); M.turn(e * (w / 2 + 0.23), h + 0.1, 0, [[0.3, 0], [0.32, 0.1], [0.1, 0.3], [0.2, 0.5], [0, 0.72]], KIT.IRON, 8); } } });
      for (const e of [-1, 1]) this.world.disc(x + (e * (w + 0.46) * c) / 2, z - (e * (w + 0.46) * s) / 2, 0.3, G + y - 1, G + y + h);
      const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, spring + 0.1); sh.absellipse(0, spring + 0.1, w / 2, (w / 2) * 0.74, 0, Math.PI, false, 0); sh.lineTo(-w / 2, 0); const pg = new THREE.ShapeGeometry(sh, 20), uv = pg.getAttribute('uv') as THREE.BufferAttribute, pp = pg.getAttribute('position'); for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / w + 0.5, pp.getY(i) / h);
      const pane = new THREE.Mesh(pg, C.veil(col)); g.add(pane); const glow = new THREE.Sprite(K.M.glow(col, 0.34)); glow.scale.set(w * 1.9, h * 1.4, 1); glow.position.set(0, h / 2, 0.4); g.add(glow); { let from = 0; while (from < 15 && !open(from)) from++; this.glow.add(x + s * 1.3, y + h * 0.5, z + c * 1.3, col, 1.7, 8, from); } this.world.turned(x, z, w, 0.3, ry, G + y, G + y + h, 'way');
      g.position.copy(V(x, fy, z)); g.rotation.y = ry; S.add(g); g.traverse((o) => { if ((o as THREE.Mesh).isMesh) { Object.assign(o.userData, { kind: 'lm', id }); this.pickables.push(o); } }); this.spot(id, x + s * step, y, z + c * step, r, label, g); const way: Way = { glow, pane, open, group: g }; this.ways.set(id, way); return way;
    };
    const A = HERE;
    arch('irongate', A.irongate.x, 0, A.irongate.z, A.irongate.ry, 2.6, 3.6, 0xff8a4a, 'The Iron Gate', (n) => n >= 3); arch('rush', A.rush.x, 0, A.rush.z, A.rush.ry, 3.2, 3.8, 0xffc050, 'The Rush', (n) => n >= 5, 2, 1.3);
    arch('pier', A.armada.x, 0, A.armada.z, A.armada.ry - Math.PI / 2 + Math.PI, 2.2, 3.2, 0xbcd0ff, 'The Armada Pier', (n) => n >= 8); arch('observatory', A.observatory.x, 0, A.observatory.z - 1.75, 0, 1.6, 2.6, 0x9ad0ff, 'The Observatory', (n) => n >= 10, 1.7, 1.2);
    this.world.disc(A.observatory.x, A.observatory.z - 4.7, 2.8, 0, G + 6);
    const lan = arch('lantern', A.stair.x, 0, A.stair.z, A.stair.ry, 1.1, 2.3, 0xffe2b0, 'The Lantern Stair', () => true, 1.3); lan.hidden = () => !this.stairOpen; const led = arch('ledger', A.ledger.x, 0, A.ledger.z, A.ledger.ry, 0.9, 2, 0xffb870, 'A cupboard', () => true, 1.2); led.hidden = () => !this.ledgerOpen;
    // the Well, the Drain, and the foot of the Sky Stair
    { const g = new THREE.Group(), ring = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, 0.95, 28, 1, true), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })), wa = new THREE.Mesh(new THREE.CircleGeometry(1.0, 28).rotateX(-Math.PI / 2), C.veil(0x2fd0a8)), glow = new THREE.Sprite(K.M.glow(0x7fffe0, 0.6)); ring.position.y = 0.47; wa.position.y = 0.45; glow.scale.set(3.2, 3.2, 1); glow.position.y = 0.9; g.add(ring, wa, glow); g.position.copy(V(A.well.x, 0, A.well.z)); S.add(g); this.world.disc(A.well.x, A.well.z, 1.3, G - 1, G + 0.95); for (const m of [ring, wa]) { Object.assign(m.userData, { kind: 'lm', id: 'well' }); this.pickables.push(m); } this.spot('well', A.well.x, 0, A.well.z, 2.1, 'The Grotto Well', g); this.ways.set('well', { glow, pane: wa, open: (n) => n >= 3, group: g }); }
    { const g = new THREE.Group(), lid = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 24), new THREE.MeshStandardMaterial({ color: 0x3a3e46, metalness: 0.5, roughness: 0.5 })), glow = new THREE.Sprite(K.M.glow(0x49c9b4, 0.7)); lid.position.y = 0.02; glow.scale.set(1.6, 2, 1); glow.position.y = 0.6; g.add(lid, glow); g.position.copy(V(A.drain.x, 0, A.drain.z)); S.add(g); this.spot('drain', A.drain.x, 0, A.drain.z, 1.5, 'The Drain', g); this.ways.set('drain', { glow, open: () => this.drainOpen, group: g }); }
    this.spot('skystair', A.sky.x - 3.2, 0, A.sky.z + 2.2, 1.9, 'The Sky Stair');
    for (const [id, x, z, r, label] of [['fold', A.fold.x, A.fold.z, 1.3, 'The founders’ plate'], ['table', A.table.x, A.table.z, 2.6, 'The long table'], ['stall', A.stall.x + Math.sin(A.stall.face) * 2, A.stall.z + Math.cos(A.stall.face) * 2, 1.4, 'Mr. Gallow, flowers'], ['heron', A.heron.x, A.heron.z, 1.5, 'The old heron'], ['paper', A.paper.x + Math.sin(A.paper.face) * 1.1, A.paper.z + Math.cos(A.paper.face) * 1.1, 1.5, 'The Evening Tide']] as [string, number, number, number, string][]) this.spot(id, x, 0, z, r, label);
  }
  /** a wide spiral you can climb for as long as there are treads */
  protected override placeSkyStair(open: boolean) {
    const { x, z } = HERE.sky, N = 36, turn = 0.4, tread = (i: number): [number, number, number, number] => { const a = 2.6 + i * turn; return [x + Math.cos(a) * 1.7, 0.3 * (i + 1), z + Math.sin(a) * 1.7, -a]; };
    if (!this.skyStair) {
      const g = new THREE.Group(); C.skyStair(this.M, this.glow, tread); const glow = new THREE.Sprite(K.M.glow(0xfff3c0, 0.7)); glow.scale.set(18, 11, 1); glow.position.set(x, G + 27, z); glow.name = 'sky'; g.add(glow); this.skyStair = g; this.scene.add(g);
      this.world.disc(x, z, 0.6, -4, 30); for (let i = 0; i < N; i++) { const [a, y, b, ry] = tread(i); this.world.turned(a, b, 2, 0.86, ry, G + y - 0.16, G + y, 'stair'); } { const [a, y, b, ry] = tread(N); this.world.turned(a, b, 2, 0.86, ry, G + y - 0.16, G + y + 1, 'thin'); } const k = this.pickups.find((p) => p.id === 'k7'); this.stairKey = tread(31); if (k) this.placeStairKey();
    }
    this.skyStair.getObjectByName('sky')!.visible = open;
  }
  private stairKey: [number, number, number, number] = [0, 0, 0, 0];
  protected override placeStairKey() { if (!this.skyStair) { this.placeSkyStair(false); return; } const k = this.pickups.find((p) => p.id === 'k7'); if (!k) return; const [x, y, z] = this.stairKey; k.pos.set(x, G + y, z); k.obj.position.set(x, G + y + 0.9, z); }
  protected override placeKit() { /* nothing from the old kits */ }

  /** the wheel, the lift and the slide */ readonly rides = new Rides(); private moving = new Mason(whole); private slide: THREE.Mesh | null = null; private woken: ReturnType<typeof wakes> | null = null;
  private wheelG = new THREE.Group(); private cars: THREE.InstancedMesh | null = null; private lifts: THREE.Object3D[] = [];
  private hang(l: THREE.Mesh[]) {
    const w = this.wheelG; w.position.set(WHEEL.x, G + WHEEL.y, WHEEL.z); this.scene.add(w);
    for (const m of l) { if (/wheel:/.test(m.name)) { w.add(m); m.castShadow = false; } else if (/:car$/.test(m.name)) { m.removeFromParent(); const c = (this.cars = new THREE.InstancedMesh(m.geometry, m.material, WHEEL.cars)); c.frustumCulled = false; this.scene.add(c); } else if (/cabins/.test(m.name)) { for (const x of [LIFT.up, LIFT.down]) { const c = x === LIFT.up ? m : m.clone(); c.position.set(x, G, LIFT.z); c.castShadow = false; this.scene.add(c); this.lifts.push(c); } } }
  }
  private bodies: THREE.Mesh[] = [];
  private turnings(lit: number, t: number) {
    const r = this.rides, a = lit >= 5 ? r.wheel : 0.2; this.wheelG.rotation.x = a; for (const m of this.wheelG.children) m.visible = !/:(open|shut)$/.test(m.name) || /open$/.test(m.name) === lit >= 5;
    if (this.cars) { const m = new THREE.Matrix4(); for (let i = 0; i < WHEEL.cars; i++) { const b = a + (i / WHEEL.cars) * Math.PI * 2; m.makeRotationX(Math.sin(t * 0.9 + i * 1.7) * 0.05).setPosition(WHEEL.x, G + WHEEL.y + Math.cos(b) * WHEEL.r, WHEEL.z + Math.sin(b) * WHEEL.r); this.cars.setMatrixAt(i, m); } this.cars.instanceMatrix.needsUpdate = true; }
    const c = lit >= 3 ? r.climbed : 0; const seen = Math.hypot(this.camPos.x + 20, this.camPos.z + 13) < 48; this.lifts.forEach((m) => { m.visible = seen; const up = m.position.x < (LIFT.up + LIFT.down) / 2; m.position.y = G - LIFT.gap + (up ? c : (LIFT.top + LIFT.gap - c) % LIFT.gap); });
    if (this.slide) this.slide.visible = lit >= 6; for (const q of this.woken?.list ?? []) q.o.visible = lit >= q.from && (q.until === undefined || lit < q.until); this.woken?.tick(t); const dry = Math.max(0, Math.min(1, lit - 12)); (this.sky as unknown as Heaven).clear(dry); this.rainMat.visible = dry < 0.5;
  }
  protected override buildDistricts() { this.ready = Promise.all([pictures(this.quality), this.M.raise(this.scene).then((l) => { for (const m of l) if (m.name.startsWith('stone:ground')) { m.userData.kind = 'ground'; this.pickables.push(m); } this.byLamp(l); this.nearby(l); }), this.moving.raise(this.scene).then((l) => { this.hang(l); this.bodies = l.filter((m) => /dress:|^signs?/.test(m.name)); for (const m of this.bodies) m.removeFromParent(); }), this.floats.raise(this.scene).then((l) => { for (const m of l) { const i = +(/boat(\d+)/.exec(m.name)?.[1] ?? -1); if (i >= 0) this.afloat[i].g.add(m); } }), ...this.people.map((p) => p.model.loaded), this.diverModel?.loaded]).catch((e) => console.warn(String(e))).then(() => this.finish()); this.peopleOut(); }
  /** stalls and lanterns come in two states; which one shows depends on the lamps */
  private states: { m: THREE.Mesh; from: number; open: boolean }[] = [];
  private byLamp(l: THREE.Mesh[]) { for (const m of l) { const q = /(stall|wires):(\w+):(open|shut)/.exec(m.name) ?? (m.name === 'glass' ? null : null); if (q) this.states.push({ m, open: q[3] === 'open', from: q[1] === 'wires' ? +q[2] : STALLS.find((s) => s.id === q[2])!.from }); } }
  /** small things are only drawn from near enough to see them, and a room only from near its door */
  /** the small things nobody could make out from there: notes, keys, somebody's buttons. They go by layer, because whoever owns them decides if they're visible */
  private specks: { l: THREE.Object3D[]; at: THREE.Vector3; far: number; on: boolean }[] = []; private counted = new Set<string>();
  private far(k: number) {
    if (!this.counted.has('k')) { this.counted.add('k'); for (const q of this.pickups) { const l: THREE.Object3D[] = []; q.obj.traverse((o) => l.push(o)); this.specks.push({ l, at: q.pos, far: 26, on: true }); } for (const n of this.scene.children.filter((q) => /^note\b/.test(q.name))) { const l: THREE.Object3D[] = []; n.traverse((o) => l.push(o)); this.specks.push({ l, at: n.position, far: 26, on: true }); } }
    for (const p of this.people) if (p.model.ready && !this.counted.has(p.id)) { this.counted.add(p.id); const s: THREE.Object3D[] = [], m: THREE.Object3D[] = [], v = new THREE.Vector3(); p.model.group.updateMatrixWorld(true); p.model.group.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh || (q as THREE.SkinnedMesh).isSkinnedMesh || q.userData.kind) return; q.geometry.computeBoundingSphere(); const r = q.geometry.boundingSphere!.radius * q.getWorldScale(v).x; if (r < 0.08) s.push(q); else if (r < 0.17) m.push(q); }); this.specks.push({ l: s, at: p.model.group.position, far: 11, on: true }, { l: m, at: p.model.group.position, far: 20, on: true }); }
    const c = this.camPos; for (const q of this.specks) { const on = Math.hypot(q.at.x - c.x, q.at.y - c.y, q.at.z - c.z) < q.far * k; if (on !== q.on) { q.on = on; for (const o of q.l) if (on) o.layers.enable(0); else o.layers.disable(0); } }
  }
  protected override inView(p: THREE.Vector3, r: number) { return p.distanceTo(this.camera.position) < (this.quality === 'high' ? 60 : 44) && super.inView(p, r); }
  private hoop: { y0: number; y1: number }[] = [];
  private close: { m: THREE.Mesh; x: number; z: number; far: number }[] = [];
  private nearby(l: THREE.Mesh[]) { for (const m of l) { const room = /:(innroom|innup)$/.test(m.name); if (!room && !/^props:/.test(m.name)) continue; m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere!; this.close.push({ m, x: b.center.x, z: b.center.z, far: room ? 19 : b.radius + 30 }); } }
  /** people and things that came with materials of their own take the city's light too */
  private takeLight() { this.scene.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const q of [m].flat()) lit(q); }); }
  protected override finish() {
    const S = this.scene, hit = (o: THREE.Object3D, id: string) => { Object.assign(o.userData, { kind: 'lm', id }); this.pickables.push(o); };
    this.mergeStatics(); this.keepDry(); this.lightSea();
    { const l = S.children.filter((o): o is THREE.Mesh => /^(stone|props):/.test(o.name) && (o as THREE.Mesh).isMesh); if (l.length) { S.add(new Whole(l)); for (const m of l) { m.removeFromParent(); m.geometry.dispose(); if (!this.pickables.includes(m)) m.geometry = new THREE.BufferGeometry(); } } }
    // things that belong to scenes, not to a city: the paper, the table, the flowers, what you left behind
    this.board = new NoticeBoard(S, G); this.foldPlate = new FoldPlate(S, G); hit(this.foldPlate.hit, 'fold'); this.stall = new FlowerStall(S, G); hit(this.stall.hit, 'stall'); this.did = new WhatYouDid(S, this.quality === 'low'); this.table = new LongTable(S, G); hit(this.table.hit, 'table');
    { const b = this.bodies, face = (o: THREE.Object3D) => (o as THREE.Mesh).geometry?.type === 'PlaneGeometry'; const B = this.board.group.children; dress(b, 'board', this.board.group, (o) => o !== B[0]); dress(b, 'plate', this.foldPlate.group, face); dress(b, 'flowers', this.stall.group, () => false); dress(b, 'table', this.table.group, (o) => o !== this.table!.hit); const s = b.find((m) => !m.name.includes('dress:')); if (s) this.stall.group.add(s); }
    this.ripples.visible = this.beamPool.visible = false; for (const m of this.mist) m.visible = false; // the stone itself does all this now
    this.stillShadows(); this.takeLight(); return this.crowd.load(S).then((v) => { this.takeLight(); this.wake(); return v; });
  }
  /** the strangers, the queues, the boats, and J (look/life.ts) */ life: Life | null = null; /** the realm's own things, which a city hasn't got */ deep: { D: DeepAPI; dirty: () => void; step: (n: number) => void; font: string } | null = null;
  private wake() {
    if (this.life || !this.deep) return; const { D, dirty, step, font } = this.deep, W = this.world, nav = new Nav(W, veyGround);
    this.life = new Life(this.scene, { world: W, ground: veyGround, nav, climbs: [...this.climbs, [2.6, 35, 2.6, 32.2], [-2.6, 35, -2.6, 32.2]], lamps: POSTS, out: [30, -19.1], queues: [[11.2, 13.6, 0, 1, 9], [34, -32.1, 0, 1, 9]], stalls: STALLS.map((q) => [q.x, q.z] as P2), barrels: BARRELS, safe: () => this.named(), diver: () => (this.diverModel?.ready ? this.diverModel : null), hush: () => this.crowd.hush }, D, () => this.save?.odyssey.flags ?? {}, dirty, () => this.save?.time.total ?? 0);
    this.scene.traverse((o) => { if ((o as THREE.SkinnedMesh).isSkinnedMesh && o.name !== 'stranger') shy(o as THREE.Mesh, 16); }); for (const p of this.life.people) shy(p.fig.one, 20); { const v = new THREE.Vector3(); this.scene.updateMatrixWorld(true); this.scene.traverse((o) => { const m = o as THREE.Mesh; if ((o as THREE.Sprite).isSprite) { this.tiny.push(o); return; } if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || m.name === 'glider' || m.name === 'whole') return; m.geometry.computeBoundingSphere(); const g = m.geometry.boundingSphere!; if (g.radius * m.getWorldScale(v).x < 0.7 && g.radius > 0) this.tiny.push(m); }); } this.life.onStep = step; this.life.font = font; const L = this.life; this.crowd.more = () => L.shades(); this.crowd.after = () => { if (this.body) L.frame(U.uT.value, this.camera, this.body); };
    // a clean suit: the blotches were a photograph's, and nobody else here has any
    this.diverModel?.group.traverse((o) => { const m = (o as THREE.Mesh).material; if (m) for (const q of [m].flat()) { spatter(q); const c = q as THREE.MeshStandardMaterial; if (c.isMeshStandardMaterial && !c.transparent && c.map && c.metalness < 0.5) { c.map = null; c.color.lerp(new THREE.Color(COL.copper), 0.7).multiplyScalar(0.62); c.needsUpdate = true; } } });
  }
  /** him, wherever the realm has got him to */ body: Parameters<Life['frame']>[2] | null = null;
  /** everybody J doesn't work on */
  private named() {
    const l = this.spots.filter((q) => q.kind === 'npc' && !q.id.startsWith('r_')).filter((q) => q.id !== 'mara' || !!this.save?.odyssey.flags.darkKept).map((q) => ({ id: q.id, pos: q.pos, tall: 2.15 }));
    return [...l, ...this.regs.map(({ s, id }) => ({ id: 'r_' + id, pos: new THREE.Vector3(s.x, s.y, s.z), tall: this.crowd.tall(s) + 0.3, duck: () => this.crowd.duck(s) })), ...this.keepers.filter((s) => this.crowd.souls.includes(s)).map((s) => ({ id: 'stall', pos: new THREE.Vector3(s.x, s.y, s.z), tall: this.crowd.tall(s) + 0.3, duck: () => this.crowd.duck(s) }))];
  }
  private keepers: ReturnType<typeof person>[] = [];
  private regs: { s: ReturnType<typeof person>; v: THREE.Vector3; id: RegId }[] = [];
  private regular(id: RegId, s: ReturnType<typeof person>, r: number) { this.spot('r_' + id, s.x, s.y - G, s.z, r, REGULARS[id].label); const q = this.spots[this.spots.length - 1]; q.kind = 'npc'; return q.pos; }
  /** things in the inn you can put a hand on */
  private inThings() {
    const U1 = INN.up, at = (id: string, x: number, y: number, z: number, r: number, label: string, w = 0.9, h = 1.1, d = 0.9) => { this.hitBox(x, G + y + h / 2, z, w, h, d, id); this.spot(id, x, y, z, r, label); };
    at('dog', -20.9 + AT.dx, 0, 17.6 + AT.dz, 1.3, 'The dog', 1, 0.5, 0.9); at('piano', INN.piano[0], 0, INN.piano[1] - 0.3, 1.2, 'The piano: keys 1 to 8', 1.6, 1.3, 0.7); at('windowseat', INN.seat[0], 0, INN.seat[1], 1, 'The window seat', 0.7, 0.7, 3); at('mirror', INN.mirror[0], U1, INN.mirror[1] + 0.3, 1.1, 'The mirror', 1.2, 2, 0.5); at('deeds', INN.shelf[0], U1, INN.shelf[1], 1.0, 'Your shelf', 0.4, 2.2, 1.9); at('yourbed', INN.bed[0] - 0.3, U1, INN.bed[1] - 0.6, 1.1, 'Your bed', 1.4, 0.8, 2.1); at('upwindow', INN.window[0] - 0.3, U1, INN.window[1] + 0.4, 1, 'Your window', 0.4, 2, 1.5); at('spyglass', SCENES2.glass[0], 0, SCENES2.glass[1], 1.2, 'A telescope', 0.8, 1.6, 0.8);
  }
  protected override talkSpot(them: THREE.Vector3, who: string, px: number, py: number, pz: number) {
    if (this.life) { const r = this.life.root, was = r.visible; r.visible = false; const q = this.shotOf(them, who, px, py, pz); r.visible = was; return q; } return this.shotOf(them, who, px, py, pz);
  }
  private shotOf(them: THREE.Vector3, who: string, px: number, py: number, pz: number) {
    if (who === 'r_bess') return { ...super.talkSpot(them, who, px, py, pz), cam: [-23.0 + AT.dx, G + 1.72, 22.7 + AT.dz] as [number, number, number], look: [-25.4 + AT.dx, G + 1.28, 20.75 + AT.dz] as [number, number, number] };
    return super.talkSpot(them, who, px, py, pz);
  }
  override readonly crowd = new Folk(); private staff: { s: ReturnType<typeof person>; from: number }[] = [];
  protected override peopleOut() {
    this.inThings();
    this.crowd.floor = (x, z) => this.floorOf(x, z);
    // the regulars: always there, always themselves
    const reg = (id: RegId, s: ReturnType<typeof person>, r = 1.7) => { this.crowd.as(s, 'r_' + id); this.crowd.add(s); this.regs.push({ s, id, v: this.regular(id, s, r) }); };
    reg('bess', person(INN.keeper[0], G, INN.keeper[1], Math.PI / 2, 7), 2.1); reg('fathom', person(-24.2, G, 28.6, 0.4, 5));
    reg('nib', { ...person(6.4, G, 6.4, 0, 9, [[6.2, 7], [5.2, 13.4], [2.4, 17.6], [2.2, 23], [-2, 24.8], [-10.6, 22.6], [-11, 10], [-6.2, 9.4], [-1, 11.6]]), size: 0.8 }); reg('tuppence', { ...person(7.6, G, 3.4, -0.4, 21, [[7.6, 4.4], [6.4, 10.4], [1.6, 15.6], [2.4, 22.6], [2.2, 16.2], [6, 11.2], [8.2, 9]]), size: 0.86 });
    const at = (q: (typeof STALLS)[number]): [number, number, number, number] => { const [x, z] = keeper(q); return [x, G, z, q.ry]; }; { const q = STALLS.find((k) => k.id === 'bread')!; reg('oat', person(...at(q), 31), 3); }
    // and somebody behind every stall that's open
    for (const q of STALLS) if (q.id !== 'bread') { const p = person(...at(q), 31 + Math.round(q.x * 3)); this.keepers.push(p); this.staff.push({ s: p, from: q.from }); }
  }
  /** a lamp's ready to be lit: she turns to you, and the lantern's suddenly a good deal brighter */ ready2 = false; private beck = 0; private flare: THREE.Sprite | null = null;
  private beckon(o: Parameters<Plaza['render']>[0]) {
    const w = this.wren.group, k = (this.beck += ((this.ready2 ? 1 : 0) - this.beck) * Math.min(1, o.dt * 2)); this.beckoning = this.ready2 && !this.eve;
    if (!this.flare) { const m = K.M.glow(0xffc060, 1); m.color.multiplyScalar(1.6); this.flare = new THREE.Sprite(m); this.flare.renderOrder = 7; this.scene.add(this.flare); }
    const real = this.people.find((q) => q.id === 'wren')?.model.group, f = this.flare.position; let at: THREE.Object3D | null = null; (real ?? w).traverse((q) => { if (!at && (q as THREE.Sprite).isSprite) at = q; });
    if (at) (at as THREE.Object3D).getWorldPosition(f); else f.set(w.position.x + 0.35, G + 1.1, w.position.z + 0.2);
    f.addScaledVector(new THREE.Vector3().subVectors(this.camera.position, f).setY(0).normalize(), 0.45); // in front of her coat and not in it
    const s = (1.9 + (o.pace === 0 ? 0 : 0.25 * Math.sin(o.t * 2.1))) * k; this.flare.scale.set(s, s, 1); this.flare.visible = k > 0.02 && w.visible && !this.eve;
  }
  protected override setting() { super.setting(); this.world.respawn = [0, 24]; this.world.killY = HERE.sea - 1.1; }
  override render(o: Parameters<Plaza['render']>[0]) { if (this.life) this.trim();
    for (const q of this.regs) q.v.set(q.s.x, q.s.y, q.s.z);
    if (this.glow.bake(o.lit)) this.nearAt = 9; this.light(o);
    const lit = o.doors ?? o.lit; for (const w of this.ways.values()) { const hid = w.hidden?.() ?? false, on = w.open(lit); w.group.visible = !hid; w.glow.visible = on; if (w.pane) (w.pane.material as THREE.ShaderMaterial).uniforms.on.value = on ? 1 : 0; }
    if (this.staff.length) this.staff = this.staff.filter((q) => { if (lit >= q.from) this.crowd.add(q.s); return lit < q.from; });
    { const c = this.camPos, k = this.shadeDue > 0 ? 9 : this.quality === 'low' ? 0.7 : this.quality === 'high' ? 1.6 : 1; for (const q of this.close) q.m.visible = Math.hypot(q.x - c.x, q.z - c.z) < q.far * k; this.far(k); }
    for (const q of this.hoop) q.y1 = this.rides.on === 'wheel' ? q.y0 : G + 16; // the camera keeps out of the wheel, unless you're on it
    if (this.life) this.life.lit = lit; this.turnings(lit, o.t); this.lap?.(o.t); this.beckon(o); for (const q of this.states) q.m.visible = (lit >= q.from) === q.open; for (const a of this.afloat) { a.g.rotation.z = Math.sin(o.t * 0.9 + a.k) * 0.035; a.g.rotation.x = Math.sin(o.t * 0.7 + a.k * 2) * 0.03; a.g.position.y = a.y + this.sea.mesh.position.y - HERE.sea + Math.sin(o.t * 0.8 + a.k) * 0.05; }
    if (this.ball) this.wetBall(this.ball.draw(this.scene)); super.render(o);
  }
  private nearAt = 9;
  private wetBall(m: THREE.Mesh) { lit(m.material as THREE.Material); }
  /** the football; and where it was left */ ball: Ball | null = null; private ballOf: unknown = null;
  /** every step of the game, not only the ones that are drawn */
  play(dt: number, x: number, y: number, z: number) {
    const b = (this.ball ??= new Ball(this.world)), f = this.save?.odyssey.flags; if (f && this.ballOf !== f) { this.ballOf = f; const at = String(f.ballAt ?? '').split(',').map(Number); if (at.length === 2 && at.every(Number.isFinite)) b.place(at[0], at[1]); else b.home(); }
    if (!this.eve) b.update(dt, x, y, z); if (f && b.still) { const k = `${b.x.toFixed(2)},${b.z.toFixed(2)}`; if (f.ballAt !== k) f.ballAt = k; }
  }
  /** once a frame: the beam, the clock, and which lamps lie across the wet stone nearest you */
  private light(o: Parameters<Plaza['render']>[0]) {
    U.uT.value = o.t % 3600; halo().uniforms.uH.value = this.renderer.domElement.height * 0.5; U.uFlash.value = o.flash; U.uLit.value = o.lit; const a = o.t * (Math.PI / 6), on = (1 - this.dark.k) * (o.lit >= 1 ? 1 : Math.sin(o.t * 5.3) * Math.sin(o.t * 1.7 + 1) > -0.2 ? 0.55 : 0.1); U.uBeam.value.set(Math.cos(a), -Math.sin(a), on, Math.min(1, 0.35 + on)); if (this.beamMat) this.beamMat.uniforms.t.value = o.t % 100;
    if ((this.nearAt += o.dt) > 0.25) { this.nearAt = 0; const c = this.camPos, l = this.glow.near(o.px + (o.px - c.x) * 0.9, o.pz + (o.pz - c.z) * 0.9, o.lit, U.uLP.value.length); U.uLP.value.forEach((v, i) => { const q = l[i]; if (q) { v.set(q.x, G + q.y, q.z, 1); U.uLC.value[i].set(q.c.r, q.c.g, q.c.b).multiplyScalar(2.6); } else v.w = 0; }); }
  }
}
