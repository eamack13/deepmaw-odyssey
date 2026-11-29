// The Nexus districts around the Lighthouse Plaza (docs/nexus-layout.md): the canal and Studio Row, the Market, the
// Harbour piers and the Archive Steps. Buildings are kit-bashed from the Quaternius Medieval Village MegaKit and
// merged per material (engine/kit.ts mergeKit); every building and edge gets a solid collision box, so the sweep bot
// (tests/e2e/scenarios/13-sweep.cjs) finds no stuck spots and no pockets.
// Axes as in plaza.ts: +x east, -z north (toward the Lighthouse), y up.
import * as THREE from 'three';
import type { World, Block } from '../../engine/thirdPerson';
import { mergeKit, at, placeKit, type KitPart } from '../../engine/kit';
import { mulberry32 } from '../../engine/rng';
import * as K from './kit3d';
import { A } from './assets3d';
import type { Spot } from './plaza';
import { broadleaf, instanceTrees } from '../irontide/war/trees';

export interface DistrictCtx {
  scene: THREE.Scene; world: World; Y: number; quality: 'low' | 'medium' | 'high';
  solid: (cx: number, cz: number, w: number, d: number, y0: number, y1: number, mat?: THREE.Material | null, tag?: string) => Block;
  spots: Spot[]; flames: THREE.Sprite[]; lampPosts: THREE.Group[];
}

const STOREY = 3.12;
/**
 * A tall, narrow drowned-gothic townhouse from Quaternius modules (2 m wall pieces, 3.12 m storeys): a brick ground
 * floor with a round door, plaster or half-timbered upper storeys with shuttered round windows, a balcony, ivy, a
 * round-tile gable roof with brick gable ends and a chimney. Local frame: the front faces +z; `n` and `dn` are the
 * width and depth in modules.
 */
export function townhouse(parts: KitPart[], x: number, y: number, z: number, rotY: number, n: number, storeys: number, seed: number, o: { dn?: number; tower?: boolean; door?: boolean; openDoor?: boolean } = {}) {
  const R = mulberry32(seed), dn = o.dn ?? 3, W = n * 2, D = dn * 2;
  const H = at(x, y, z, rotY);
  const put = (pack: string, name: string, lx: number, ly: number, lz: number, r = 0, s = 1) => parts.push({ pack, name, m: H.clone().multiply(at(lx, ly, lz, r, s)) });
  const lowBrick = R() < 0.7, timber = R() < 0.4;
  const door = Math.floor(n / 2);
  for (let st = 0; st < storeys; st++) {
    const ly = st * STOREY, low = st === 0;
    const kind = low ? (lowBrick ? 'UnevenBrick' : 'Plaster') : 'Plaster';
    // front
    for (let j = 0; j < n; j++) {
      const lx = -n + 1 + 2 * j;
      if (low && j === door && o.door !== false) { put('qv', `Wall_${kind}_Door_Round`, lx, ly, D / 2); if (o.openDoor) put('qv', 'DoorFrame_Round_Brick', lx, ly, D / 2); else put('qv', R() < 0.5 ? 'Door_1_Round' : 'Door_2_Round', lx - 0.52, ly, D / 2 - 0.12); continue; }
      if (!low && timber && R() < 0.35) { put('qv', 'Wall_Plaster_WoodGrid', lx, ly, D / 2); continue; }
      const wide = !low && n > 2 && j === door;
      put('qv', `Wall_${kind}_Window_${wide ? 'Wide' : 'Thin'}_Round`, lx, ly, D / 2);
      put('qv', wide ? 'Window_Wide_Round1' : 'Window_Thin_Round1', lx, ly, D / 2);
      const sh = R(); if (sh < 0.55) put('qv', wide ? (sh < 0.3 ? 'WindowShutters_Wide_Round_Open' : 'WindowShutters_Wide_Round_Closed') : 'WindowShutters_Thin_Round_Closed', lx, ly, D / 2);
    }
    // back
    for (let j = 0; j < n; j++) { const lx = -n + 1 + 2 * j; if (R() < 0.5) { put('qv', `Wall_${kind}_Window_Thin_Round`, lx, ly, -D / 2, Math.PI); put('qv', 'Window_Thin_Round1', lx, ly, -D / 2, Math.PI); } else put('qv', `Wall_${kind}_Straight`, lx, ly, -D / 2, Math.PI); }
    // sides
    for (let k = 0; k < dn; k++) {
      const lz = -dn + 1 + 2 * k;
      put('qv', `Wall_${kind}_Straight`, -n, ly, lz, -Math.PI / 2);
      if (!low && k === 1 && R() < 0.6) { put('qv', `Wall_${kind}_Window_Thin_Round`, n, ly, lz, Math.PI / 2); put('qv', 'Window_Thin_Round1', n, ly, lz, Math.PI / 2); }
      else put('qv', `Wall_${kind}_Straight`, n, ly, lz, Math.PI / 2);
    }
    // corners
    for (const [cx, cz, r] of [[-n, D / 2, 0], [n, D / 2, Math.PI / 2], [n, -D / 2, Math.PI], [-n, -D / 2, -Math.PI / 2]] as [number, number, number][]) put('qv', 'Corner_Exterior_Wood', cx, ly, cz, r);
  }
  const top = storeys * STOREY;
  if (o.tower) put('qv', 'Roof_Tower_RoundTiles', 0, top, 0);
  else {
    // the kit's round-tile roofs come as span×length: 4×{4,6,8}, 6×{6,8,10}, 8×{8,10}; turn the roof if only that fits
    const ROOFS: Record<number, number[]> = { 4: [4, 6, 8], 6: [6, 8, 10], 8: [8, 10] };
    if (ROOFS[W]?.includes(D)) {
      put('qv', `Roof_RoundTiles_${W}x${D}`, 0, top, 0);
      put('qv', `Roof_Front_Brick${W}`, 0, top, D / 2 - 0.3); put('qv', `Roof_Front_Brick${W}`, 0, top, -D / 2 + 0.3, Math.PI);
    } else if (ROOFS[D]?.includes(W)) {
      put('qv', `Roof_RoundTiles_${D}x${W}`, 0, top, 0, Math.PI / 2);
      put('qv', `Roof_Front_Brick${D}`, W / 2 - 0.3, top, 0, Math.PI / 2); put('qv', `Roof_Front_Brick${D}`, -W / 2 + 0.3, top, 0, -Math.PI / 2);
    }
    if (R() < 0.8) put('qv', R() < 0.5 ? 'Prop_Chimney' : 'Prop_Chimney2', (R() < 0.5 ? -1 : 1) * (n - 0.8), top + 0.6, -D / 2 + 1.4);
  }
  if (storeys > 1 && R() < 0.7) put('qv', R() < 0.5 ? 'Balcony_Simple_Straight' : 'Balcony_Cross_Straight', -n + 1 + 2 * door, STOREY, D / 2 - 0.85);
  const vines = Math.floor(R() * 3);
  for (let i = 0; i < vines; i++) put('qv', ['Prop_Vine1', 'Prop_Vine2', 'Prop_Vine4'][i % 3], -n + 0.8 + R() * (W - 1.6), 2.4 + R() * (top - 3.5), D / 2 + 0.1);
  return { W, D, top };
}

/** a lantern bracket on a wall, with a flame glow (and, sparingly, a real light) */
function wallLantern(c: DistrictCtx, parts: KitPart[], x: number, y: number, z: number, rotY: number, light = false) {
  parts.push({ pack: 'qp', name: 'Lantern_Wall', m: at(x, y, z, rotY) });
  const f = new THREE.Vector3(0, 0.62, 0.95).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
  const g = new THREE.Sprite(K.M.glow(0xffb050, 0.85)); g.scale.set(0.9, 1.1, 1); g.position.set(x + f.x, y + f.y, z + f.z); c.scene.add(g);
  if (light && c.quality !== 'low') { const L = new THREE.PointLight(0xffa050, 7, 9, 1.8); L.position.copy(g.position); c.scene.add(L); }
}

/** a quay railing of Quaternius ornamental iron, with a solid collision rail */
export function railing(c: DistrictCtx, parts: KitPart[], x0: number, z0: number, x1: number, z1: number) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 2)), ang = Math.atan2(-(z1 - z0), x1 - x0);
  for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; parts.push({ pack: 'qv', name: 'Prop_MetalFence_Ornament', m: at(x0 + (x1 - x0) * k, c.Y, z0 + (z1 - z0) * k, ang, len / n / 2, 0.42, 1) }); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (Math.abs(x1 - x0) > Math.abs(z1 - z0)) c.world.box(cx, cz, len, 0.4, -1, c.Y + 1.3); else c.world.box(cx, cz, 0.4, len, -1, c.Y + 1.3);
}

function lamp(c: DistrictCtx, x: number, z: number, rot = 0) {
  const p = K.lampPost(false); p.position.set(x, c.Y, z); p.rotation.y = rot; c.scene.add(p); c.lampPosts.push(p); c.world.box(x, z, 0.3, 0.3, 0, 9);
}

/** A stone bridge over a canal: a cobbled deck flush with the streets, low parapets, an arch beneath. */
function bridge(c: DistrictCtx, cx: number, cz: number, len: number, alongX: boolean) {
  const stone = K.M.darkStone(), w = 3.2;
  const [dw, dd] = alongX ? [len, w] : [w, len];
  c.solid(cx, cz, dw, dd, c.Y - 0.6, c.Y, A.alleyCobble());
  for (const s of [-1, 1]) {
    const [px, pz] = alongX ? [cx, cz + s * (w / 2 + 0.15)] : [cx + s * (w / 2 + 0.15), cz];
    c.solid(px, pz, alongX ? len - 0.8 : 0.3, alongX ? 0.3 : len - 0.8, c.Y, c.Y + 0.85, stone);
    const arch = K.box(alongX ? len - 1.4 : 0.35, 0.9, alongX ? 0.35 : len - 1.4, stone); arch.position.set(px, c.Y - 1.05, pz); c.scene.add(arch);
  }
}

// ---------------------------------------------------------------- Studio Row (east, across the canal)
export async function studioRow(c: DistrictCtx) {
  const Y = c.Y, parts: KitPart[] = [];
  // the canal bridge from the plaza (between the Studio and the Sky Stair)
  bridge(c, 18.5, -6.9, 8, true);
  // the street: a cobbled quay, open to the water (and the Lighthouse) on its north side
  c.solid(42, -4.5, 40, 13, -1.2, Y, A.plazaCobble());
  // townhouses along the south side, fronts facing the street (north); a passage between the fourth and fifth
  const row: [number, number, number, number][] = [[24, 2, 3, 11], [29, 3, 3, 12], [34, 2, 4, 13], [39, 3, 3, 14], [48, 2, 3, 15], [53, 3, 4, 16]];
  for (const [x, n, st, seed] of row) {
    const h = townhouse(parts, x, Y, -1, Math.PI, n, st, seed);
    c.world.box(x, -1, h.W, h.D, -1, Y + h.top + 0.4); c.world.box(x, -1, h.W, h.D, Y + h.top + 0.4, 60, 'barrier');
    wallLantern(c, parts, x + (n === 2 ? 1.2 : 1.8), Y + 1.7, -4.05, Math.PI);
  }
  // the Tidewatch: a narrow tower closing the street's east end (its landmark)
  townhouse(parts, 59, Y, -8, -Math.PI / 2, 2, 4, 21, { dn: 2, tower: true });
  c.world.box(59, -8, 4, 4, -1, Y + 4 * STOREY + 0.4); c.world.box(59, -8, 4, 4, Y + 4 * STOREY + 0.4, 60, 'barrier');
  c.world.box(61.5, -8.35, 1.1, 5.3, -1, Y + 1.3); // the strip between the tower and the railing: sealed, no pocket
  c.spots.push({ id: 'tidewatch', kind: 'lm', pos: new THREE.Vector3(56.2, Y, -8), r: 1.6, label: 'The Tidewatch' });
  // quay railings: north edge, east end, the west edge either side of the bridge, behind the end house
  railing(c, parts, 22, -11, 62, -11);
  railing(c, parts, 62, -11, 62, 2);
  railing(c, parts, 22, -11, 22, -8.5);
  railing(c, parts, 22, -5.3, 22, -4);
  railing(c, parts, 56, 2, 62, 2);
  for (const x of [27, 37, 51]) lamp(c, x, -10.4, Math.PI / 2);
  // street life against the walls, never in the path
  for (const [pack, name, x, z, r] of [['qp', 'Barrel', 26.6, -4.6, 0], ['qp', 'Crate_Wooden', 31.4, -4.7, 0.3], ['qp', 'Bench', 36, -4.6, Math.PI], ['qp', 'Barrel_Apples', 41.3, -4.6, 0], ['qv', 'Prop_Crate', 50.4, -4.7, 0.2], ['qp', 'Bucket_Wooden_1', 54.8, -4.5, 0], ['qv', 'Prop_Wagon', 60.5, -2.5, 0.1]] as [string, string, number, number, number][]) {
    parts.push({ pack, name, m: at(x, Y, z, r) });
    const s = name === 'Bench' ? [2.8, 0.6] : name === 'Prop_Wagon' ? [2.1, 4.2] : [1.1, 1.1];
    c.world.box(x, name === 'Prop_Wagon' ? z - 1.1 : z, s[0], s[1], 0, Y + (name === 'Prop_Wagon' ? 1.5 : 1.1));
  }
  const g = await mergeKit(parts, 'nexus'); g.name = 'studioRow'; c.scene.add(g);
}

/** a string of festoon lights between two points, sagging; cheap glow sprites */
export function festoon(c: DistrictCtx, a: THREE.Vector3, b: THREE.Vector3, n = 12, sag = 1.2) {
  const mat = K.M.glow(0xffc070, 0.8);
  for (let i = 1; i < n; i++) { const k = i / n, p = a.clone().lerp(b, k); p.y -= Math.sin(k * Math.PI) * sag; const s = new THREE.Sprite(mat); s.scale.setScalar(0.55); s.position.copy(p); c.scene.add(s); }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -sag, 0)), b]), 12, 0.015, 3), K.M.iron()); c.scene.add(wire);
}

// ---------------------------------------------------------------- the Market (south-east, across the branch canal)
export async function market(c: DistrictCtx) {
  const Y = c.Y, parts: KitPart[] = [], R = mulberry32(808);
  // the bridge from Studio Row's passage over the branch canal
  bridge(c, 44, 4.5, 5.4, false);
  c.solid(39, 17, 30, 20, -1.2, Y, A.plazaCobble());
  // a row of houses closes the square's south side, fronts facing the market
  const row: [number, number, number, number][] = [[26, 2, 2, 31], [31, 3, 3, 32], [36, 2, 3, 33], [41, 3, 2, 34], [46, 2, 3, 35], [51, 3, 3, 36]];
  for (const [x, n, st, seed] of row) {
    const h = townhouse(parts, x, Y, 24, Math.PI, n, st, seed);
    c.world.box(x, 24, h.W, h.D, -1, Y + h.top + 0.4); c.world.box(x, 24, h.W, h.D, Y + h.top + 0.4, 60, 'barrier');
    if (R() < 0.7) parts.push({ pack: 'qp', name: R() < 0.5 ? 'Banner_1' : 'Banner_2', m: at(x - (n === 2 ? 1.9 : 2.9), Y + 5.6, 20.85, Math.PI) });
  }
  // railings: the canal side (with the bridge gap), the east quay, the west quay (with the pier stair gap)
  railing(c, parts, 24, 7, 42.4, 7); railing(c, parts, 45.6, 7, 54, 7);
  railing(c, parts, 54, 7, 54, 21);
  railing(c, parts, 24, 7, 24, 13.9); railing(c, parts, 24, 16.1, 24, 21);
  lamp(c, 24.8, 7.8, 0); lamp(c, 53.2, 7.8, Math.PI);
  // the market well at the centre of the square
  placeKit(c.scene, 'town', 'fountain-round-detail', 'nexus', 37, Y, 14.5, 0, 2.4);
  c.world.box(37, 14.5, 4.4, 4.4, 0, Y + 1.15);
  const pool = new THREE.Mesh(new THREE.RingGeometry(1.05, 2.05, 28), new THREE.MeshStandardMaterial({ color: 0x0c1a22, roughness: 0.05, metalness: 0.8 })); pool.rotation.x = -Math.PI / 2; pool.position.set(37, Y + 0.95, 14.5); c.scene.add(pool);
  // stalls: along the house fronts (between the doors) and along the canal railing
  const stall = (pack: string, name: string, x: number, z: number, r: number, w: number, d: number, s = 1) => { parts.push({ pack, name, m: at(x, Y, z, r, s) }); c.world.box(x, z, w, d, 0, Y + 2.6); };
  stall('qp', 'Stall_Empty', 28, 19.6, Math.PI, 2, 1.1);
  stall('qp', 'Stall_Empty', 38, 19.6, Math.PI, 2, 1.1);
  stall('qp', 'Stall_Empty', 48, 19.6, Math.PI, 2, 1.1); // Mother Brine's, shuttered
  stall('qp', 'Stall_Cart_Empty', 29.5, 8.6, 0, 3.2, 1.2);
  stall('qp', 'Stall_Cart_Empty', 35.5, 8.6, 0, 3.2, 1.2);
  placeKit(c.scene, 'town', 'stall-red', 'nexus', 51.6, Y, 11.5, -Math.PI / 2, 2.1); c.world.box(51.6, 11.5, 2.2, 2.2, 0, Y + 2.6);
  placeKit(c.scene, 'town', 'stall-green', 'nexus', 51.6, Y, 15.5, -Math.PI / 2, 2.1); c.world.box(51.6, 15.5, 2.2, 2.2, 0, Y + 2.6);
  // goods, against the stalls and walls
  const goods: [string, number, number, number][] = [
    ['Barrel_Apples', 26.6, 19.9, 0], ['FarmCrate_Apple', 29.4, 19.9, 0.2], ['Crate_Wooden', 33, 20.2, 0.1], ['Barrel', 36.6, 20, 0], ['Bag', 39.5, 20, 0.6],
    ['Vase_2', 43, 20.2, 0], ['Barrel', 52.9, 19.5, 0], ['Crate_Metal', 27.8, 8.2, 0.3], ['Barrel_Apples', 32.0, 8.1, 0], ['Bucket_Wooden_1', 38, 8, 0],
    ['Crate_Wooden', 53, 9, 0.4], ['Chest_Wood', 53.1, 18, -Math.PI / 2],
  ];
  for (const [name, x, z, r] of goods) { parts.push({ pack: 'qp', name, m: at(x, Y, z, r) }); c.world.box(x, z, 1.1, 1.1, 0, Y + 1.1); }
  // a potion seller's table, with candles
  parts.push({ pack: 'qp', name: 'Table_Large', m: at(41.5, Y, 10.2, 0) }); c.world.box(41.5, 10.2, 2.9, 1.2, 0, Y + 0.85);
  for (const [name, dx, dz] of [['Potion_1', -1, 0.1], ['Potion_2', -0.6, -0.15], ['Potion_4', -0.2, 0.15], ['Bottle_1', 0.3, 0], ['SmallBottles_1', 0.7, 0.1], ['CandleStick_Triple', 1.1, -0.2], ['Book_Stack_1', 0.2, -0.3]] as [string, number, number][]) parts.push({ pack: 'qp', name, m: at(41.5 + dx, Y + 0.81, 10.2 + dz, R() * 6) });
  for (const [x, z] of [[33.5, 14.5], [40.5, 14.5]] as [number, number][]) {
    parts.push({ pack: 'qp', name: 'CandleStick_Stand', m: at(x, Y, z, 0) }); c.world.box(x, z, 0.8, 0.8, 0, Y + 1.3);
    const f = new THREE.Sprite(K.M.glow(0xffb050, 0.9)); f.scale.set(0.6, 0.8, 1); f.position.set(x, Y + 1.45, z); c.scene.add(f);
  }
  // festoon lights across the square, and one warm light at its heart
  for (const [ax, az, bx, bz] of [[27, 20.8, 30, 7.3], [36, 20.8, 38, 7.3], [46, 20.8, 47, 7.3], [24.4, 12, 53.6, 17]] as [number, number, number, number][]) festoon(c, new THREE.Vector3(ax, Y + 4.6, az), new THREE.Vector3(bx, Y + 3.6, bz), 14, 1.1);
  if (c.quality !== 'low') { const L = new THREE.PointLight(0xffb060, 16, 22, 1.6); L.position.set(37, Y + 4.5, 14); c.scene.add(L); }
  // Mother Brine's stall: shuttered, a chalk line on the boards
  const shutter = K.box(1.8, 1.05, 0.06, A.planks()); shutter.position.set(48, Y + 1.25, 19.05); c.scene.add(shutter);
  c.spots.push({ id: 'brine', kind: 'lm', pos: new THREE.Vector3(48, Y, 18.2), r: 1.5, label: 'Mother Brine’s stall' });
  const g = await mergeKit(parts, 'nexus'); g.name = 'market'; c.scene.add(g);
}

// ---------------------------------------------------------------- the Harbour (piers either side of the Salt Steps)
/** a plank pier at sea level, on piles, with rope rails (solid) along the given edges */
function pier(c: DistrictCtx, x0: number, x1: number, z0: number, z1: number, rails: [number, number, number, number][]) {
  const DECK = 0.05, wood = A.planks();
  c.solid((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, -0.4, DECK, wood);
  for (let x = x0 + 0.4; x < x1; x += 2.6) for (const z of [z0 + 0.25, z1 - 0.25]) { const p = K.box(0.24, 1.8, 0.24, wood); p.position.set(x, -1.0, z); c.scene.add(p); }
  const rope = K.M.flat(0x7a6a4a);
  for (const [ax, az, bx, bz] of rails) {
    const len = Math.hypot(bx - ax, bz - az), alongX = Math.abs(bx - ax) > Math.abs(bz - az);
    c.world.box((ax + bx) / 2, (az + bz) / 2, alongX ? len : 0.3, alongX ? 0.3 : len, -1, DECK + 1.55); // too tall to jump over
    for (let k = 0; k <= Math.max(1, Math.round(len / 2.6)); k++) { const t = k / Math.max(1, Math.round(len / 2.6)); const post = K.box(0.14, 1.6, 0.14, wood); post.position.set(ax + (bx - ax) * t, DECK + 0.78, az + (bz - az) * t); c.scene.add(post); }
    for (const h of [0.5, 0.98, 1.46]) { const r = K.box(alongX ? len : 0.04, 0.04, alongX ? 0.04 : len, rope); r.position.set((ax + bx) / 2, DECK + h, (az + bz) / 2); c.scene.add(r); }
  }
}
export async function harbour(c: DistrictCtx) {
  const DECK = 0.05;
  // the east pier: from the Salt Steps to the Market's west quay (a loop: plaza → Studio Row → Market → pier → steps)
  pier(c, 3.6, 22.4, 13.9, 16.1, [[4.2, 13.75, 23.8, 13.75], [4.2, 16.25, 23.8, 16.25]]);
  for (let i = 0; i < 3; i++) c.solid(22.4 + 0.267 + i * 0.533, 15, 0.533, 2.2, -0.4, DECK + 0.14 * (i + 1), K.M.darkStone());
  // the west pier: out to a T-head with a harbour cannon, crates, a lamp and moored boats
  pier(c, -17.4, -3.6, 13.9, 16.1, [[-17.4, 13.75, -4.2, 13.75], [-17.4, 16.25, -4.2, 16.25]]);
  pier(c, -21.4, -17.4, 12.3, 17.7, [[-21.55, 12.3, -21.55, 17.7], [-21.4, 12.15, -17.4, 12.15], [-21.4, 17.85, -17.4, 17.85], [-17.25, 12.15, -17.25, 13.75], [-17.25, 16.25, -17.25, 17.85]]);
  placeKit(c.scene, 'qp', 'Chest_Wood', 'nexus', -20.5, DECK, 16.9, Math.PI / 2); c.world.box(-20.5, 16.9, 0.9, 1.4, 0, DECK + 0.75);
  placeKit(c.scene, 'qp', 'Chain_Coil', 'nexus', -18.4, DECK, 17.1, 0.4);
  placeKit(c.scene, 'pirate', 'crate', 'nexus', -20.6, DECK, 13.2, 0.3, 1.1); c.world.box(-20.6, 13.2, 1.1, 1.1, 0, DECK + 1.0);
  placeKit(c.scene, 'pirate', 'barrel', 'nexus', -19.6, DECK, 12.9, 0, 1.1); c.world.box(-19.6, 12.9, 0.9, 0.9, 0, DECK + 1.0);
  placeKit(c.scene, 'pirate', 'crate-bottles', 'nexus', 20.5, DECK, 14.4, 0.2, 0.9); c.world.box(20.5, 14.4, 0.9, 0.9, 0, DECK + 0.8);
  // moored boats and, out in the water, an old wreck (seen from the piers, never reached)
  placeKit(c.scene, 'pirate', 'boat-row-small', 'nexus', 9, -0.28, 17.8, 0.1, 1.4);
  placeKit(c.scene, 'pirate', 'boat-row-large', 'nexus', 16, -0.28, 18.2, -0.15, 1.4);
  placeKit(c.scene, 'pirate', 'boat-row-large', 'nexus', -19.4, -0.28, 20.2, 1.5, 1.4);
  placeKit(c.scene, 'pirate', 'boat-row-small', 'nexus', -11, -0.28, 11.9, 3.0, 1.4);
  placeKit(c.scene, 'pirate', 'ship-wreck', 'nexus', -34, -2.4, 38, 2.4, 1.6, (o) => { o.rotation.z = 0.22; });
  // harbour lamps on piles beside the decks
  for (const [x, z] of [[12, 16.65], [-12, 16.65], [-21.9, 13]] as [number, number][]) { const p = K.lampPost(false); p.position.set(x, DECK, z); c.scene.add(p); c.lampPosts.push(p); c.world.box(x, z, 0.3, 0.3, 0, 9); }
}

// ---------------------------------------------------------------- the Archive Steps (west, at the end of Lantern Lane's axis)
export async function archiveSteps(c: DistrictCtx) {
  const Y = c.Y, parts: KitPart[] = [], stone = K.M.darkStone(), S = c.scene;
  // broad steps up from Lantern Court between its two west houses, to a landing before the Archive's doors
  for (let i = 0; i < 6; i++) c.solid(-37.3 - i * 0.6, -3.5, 0.6, 6.6, -1.2, Y + 0.25 * (i + 1), stone);
  c.solid(-42.1, -3.5, 3.0, 6.6, -1.2, Y + 1.5, A.alleyCobble());
  for (const z of [-6.65, -0.35]) c.solid(-42.85, z, 1.5, 0.3, Y + 1.5, Y + 2.4, stone); // balustrade where the houses end
  // the Archive: a tall brick-and-plaster house facing the lane, its round doors at the top of the steps
  townhouse(parts, -46.6, Y + 1.5, -3.5, Math.PI / 2, 3, 3, 77, { openDoor: true });
  wallLantern(c, parts, -43.55, Y + 3.2, -5.2, Math.PI / 2); wallLantern(c, parts, -43.55, Y + 3.2, -1.8, Math.PI / 2);
  // inside: a candle-lit library (an honest open door: you can walk in)
  const FL = Y + 1.5, X0 = -49.6, X1 = -43.6, Z0 = -6.5, Z1 = -0.5, ZD = -3.5, T = 0.32;
  c.world.box(X1 - T / 2, (Z0 + ZD - 0.75) / 2, T, ZD - 0.75 - Z0, -1, FL + 6.6);
  c.world.box(X1 - T / 2, (ZD + 0.75 + Z1) / 2, T, Z1 - ZD - 0.75, -1, FL + 6.6);
  c.world.box(X1 - T / 2, ZD, T, 1.5, FL + 2.45, FL + 6.6);
  c.world.box(X0 + T / 2, (Z0 + Z1) / 2, T, Z1 - Z0, -1, FL + 6.6);
  c.world.box((X0 + X1) / 2, Z0 + T / 2, X1 - X0, T, -1, FL + 6.6);
  c.world.box((X0 + X1) / 2, Z1 - T / 2, X1 - X0, T, -1, FL + 6.6);
  c.world.box((X0 + X1) / 2, (Z0 + Z1) / 2, X1 - X0, Z1 - Z0, FL + 3.1, 60, 'barrier');
  c.solid((X0 + X1) / 2, (Z0 + Z1) / 2, X1 - X0 - 0.1, Z1 - Z0 - 0.1, -1.2, FL, null);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) parts.push({ pack: 'qv', name: 'Floor_Brick', m: at(X0 + 1 + i * 2, FL + 0.02, Z0 + 1 + k * 2) });
  // bookcases round the walls, a reading table, the lectern where the Archive is kept
  for (const [x, z, r] of [[X0 + 0.58, Z0 + 1.45, Math.PI / 2], [X0 + 0.58, ZD, Math.PI / 2], [X0 + 0.58, Z1 - 1.45, Math.PI / 2], [X0 + 2.0, Z0 + 0.58, 0], [X0 + 3.7, Z0 + 0.58, 0], [X0 + 2.0, Z1 - 0.58, Math.PI], [X0 + 3.7, Z1 - 0.58, Math.PI]] as [number, number, number][]) {
    parts.push({ pack: 'qp', name: 'Bookcase_2', m: at(x, FL + 0.02, z, r) });
    [0.08, 0.6, 1.12, 1.64, 2.12].forEach((h, k) => parts.push({ pack: 'qp', name: k % 2 ? 'BookGroup_Medium_1' : 'BookGroup_Medium_1', m: at(x + (k % 2 ? 0.0 : 0.0), FL + 0.04 + h, z, r) }));
    const along = Math.abs(Math.sin(r)) > 0.5; c.world.box(x, z, along ? 0.5 : 1.5, along ? 1.5 : 0.5, 0, FL + 2.5);
  }
  parts.push({ pack: 'qp', name: 'Table_Large', m: at(X0 + 2.6, FL + 0.02, ZD, Math.PI / 2) }); c.world.box(X0 + 2.6, ZD, 1.1, 2.9, 0, FL + 0.82);
  for (const [name, dx, dz] of [['BookGroup_Medium_1', 0, -0.9], ['Book_Stack_1', 0.2, -0.2], ['Scroll_2', -0.2, 0.3], ['CandleStick_Triple', 0, 0.9], ['BookGroup_Small_2', -0.25, -0.5]] as [string, number, number][]) parts.push({ pack: 'qp', name, m: at(X0 + 2.6 + dx, FL + 0.83, ZD + dz, Math.PI / 2) });
  for (const z of [Z0 + 0.9, Z1 - 0.9]) { parts.push({ pack: 'qp', name: 'CandleStick_Stand', m: at(X1 - 0.8, FL + 0.02, z) }); c.world.box(X1 - 0.8, z, 0.6, 0.6, 0, FL + 1.3); const f = new THREE.Sprite(K.M.glow(0xffb050, 0.9)); f.position.set(X1 - 0.8, FL + 1.45, z); S.add(f); c.flames.push(f); }
  const lect = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x4a3020, roughness: 0.7 });
  const post = K.box(0.18, 1.0, 0.18, wood); post.position.y = 0.5; lect.add(post);
  const desk = K.box(0.6, 0.06, 0.45, wood); desk.position.y = 1.08; desk.rotation.z = 0.35; lect.add(desk);
  const book = K.box(0.48, 0.05, 0.34, new THREE.MeshStandardMaterial({ color: 0xc8b89a, emissive: 0x6a5030, emissiveIntensity: 0.3 })); book.position.set(0.01, 1.13, 0); book.rotation.z = 0.35; lect.add(book);
  lect.position.set(X0 + 0.9 + 3.6, FL, ZD); S.add(lect); c.world.box(X0 + 4.5, ZD, 0.6, 0.6, 0, FL + 1.1);
  c.spots.push({ id: 'archive', kind: 'lm', pos: new THREE.Vector3(X0 + 3.8, FL, ZD), r: 1.1, label: 'The Archive' });
  if (c.quality !== 'low') { const L = new THREE.PointLight(0xffa060, 8, 7, 1.6); L.position.set(X0 + 3, FL + 2.5, ZD); S.add(L); }
  for (const z of [-6.2, -0.8]) { parts.push({ pack: 'qp', name: 'Vase_2', m: at(-41.2, Y + 1.5, z, 0) }); c.world.box(-41.2, z, 0.8, 0.8, 0, Y + 2.1); }
  c.spots.push({ id: 'archive', kind: 'lm', pos: new THREE.Vector3(-42.3, Y + 1.5, -3.5), r: 1.7, label: 'The Archive' });
  const g = await mergeKit(parts, 'nexus'); g.name = 'archive'; c.scene.add(g);
}

// ---------------------------------------------------------------- the Lighthouse Plaza itself (Overhaul #1: "the centre must look the best")
/**
 * The Lighthouse Plaza, composed (Owner Playtest Feedback #3; docs/nexus-layout.md "The plaza"):
 * one avenue on the axis x = 0 from the top of the Salt Steps (where you arrive) to the Lighthouse door; the Golden
 * Fountain on that axis, framed by a raised square dais with four benches flanking the avenue and a tree at each
 * corner; props only in deliberate groups (a dock edge by the south-west parapet, a flower seller by the Iron Gate,
 * pots at every door); the district entrances framed (pillars and lanterns at the canal bridge, the Lantern Lane
 * arch); open stone everywhere else.
 */
export async function plazaCore(c: DistrictCtx, DAIS: number) {
  const Y = c.Y, parts: KitPart[] = [], S = c.scene, FX = 0, FZ = -2.8, H = 6; // the dais: 12 m square round the fountain
  // ---- the west terrace (collision: plaza.ts)
  for (const [z, n, st, seed] of [[-8, 3, 4, 41], [0.6, 3, 3, 42], [5.6, 2, 3, 43]] as [number, number, number, number][]) {
    townhouse(parts, -15.6, Y, z, Math.PI / 2, n, st, seed, { dn: 2 });
    const door = n === 3 ? z : z - 1; // where the builder puts the round door
    wallLantern(c, parts, -13.55, Y + 2.3, door + 1.25, Math.PI / 2);
    for (const dz of [-0.95, 0.95]) { parts.push({ pack: 'qp', name: 'Pot_1', m: at(-13.05, Y, door + dz, 0, 1.5) }); parts.push({ pack: 'nature', name: dz < 0 ? 'flower_redA' : 'flower_purpleA', m: at(-13.05, Y + 0.27, door + dz, 0.6, 2.1) }); c.world.box(-13.05, door + dz, 0.7, 0.7, 0, Y + 0.55); }
  }
  // ---- Lantern Court's two houses (collision: plaza.ts): closed wooden doors, a lantern and pots, like the terrace
  for (const [z, st, seed] of [[-9.5, 3, 31], [2.5, 4, 33]] as [number, number, number][]) {
    townhouse(parts, -39.1, Y, z, Math.PI / 2, 3, st, seed, { dn: 2, tower: st === 4 });
    wallLantern(c, parts, -37.05, Y + 2.3, z + 1.25, Math.PI / 2);
    for (const dz of [-0.95, 0.95]) { parts.push({ pack: 'qp', name: 'Pot_1', m: at(-36.55, Y, z + dz, 0, 1.5) }); parts.push({ pack: 'nature', name: dz < 0 ? 'flower_purpleA' : 'flower_redA', m: at(-36.55, Y + 0.27, z + dz, 0.6, 2.1) }); c.world.box(-36.55, z + dz, 0.7, 0.7, 0, Y + 0.55); }
  }
  // ---- the dais: a raised square of darker stone with a kerb, the fountain at its heart
  const daisMat = A.alleyCobble(); daisMat.color.setHex(0xb0a2bc);
  c.solid(FX, FZ, H * 2, H * 2, Y - 0.3, Y + DAIS, daisMat);
  const kerb = K.M.darkStone();
  for (const [x, z, w, d] of [[FX, FZ - H, H * 2 + 0.3, 0.3], [FX, FZ + H, H * 2 + 0.3, 0.3], [FX - H, FZ, 0.3, H * 2 + 0.3], [FX + H, FZ, 0.3, H * 2 + 0.3]] as [number, number, number, number][]) { const k = K.box(w, DAIS + 0.06, d, kerb); k.position.set(x, Y + (DAIS + 0.06) / 2, z); k.castShadow = k.receiveShadow = true; S.add(k); }
  const top = Y + DAIS;
  // four benches flanking the avenue, facing the fountain; a tree in a stone planter at each corner
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const bx = FX + sx * 3.1, bz = FZ + sz * 4.9;
    parts.push({ pack: 'qp', name: 'Bench', m: at(bx, top, bz, sz < 0 ? 0 : Math.PI) });
    c.world.box(bx, bz, 2.8, 0.6, 0, top + 0.5);
  }
  const trees: THREE.Matrix4[] = [], tree = broadleaf(808);
  (tree.leafMat as THREE.MeshStandardMaterial).color.setHex(0x8a9a86);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = FX + sx * 5.05, z = FZ + sz * 5.05;
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.74, 0.58, 24), kerb); basin.position.set(x, top + 0.29, z); basin.castShadow = basin.receiveShadow = true; S.add(basin);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.07, 6, 24), kerb); lip.rotation.x = Math.PI / 2; lip.position.set(x, top + 0.58, z); S.add(lip);
    const soil = new THREE.Mesh(new THREE.CircleGeometry(0.8, 20), new THREE.MeshStandardMaterial({ color: 0x1e1712, roughness: 1 })); soil.rotation.x = -Math.PI / 2; soil.position.set(x, top + 0.54, z); S.add(soil);
    parts.push({ pack: 'nature', name: 'plant_bushDetailed', m: at(x - sx * 0.3, top + 0.52, z - sz * 0.3, 1, 1.3) });
    trees.push(new THREE.Matrix4().compose(new THREE.Vector3(x, top + 0.52, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), sx * 0.7 + sz), new THREE.Vector3(5.0, 5.4, 5.0)));
    c.world.box(x, z, 1.6, 1.6, 0, top + 0.58); c.world.box(x, z, 0.5, 0.5, top + 0.58, top + 4.5);
  }
  S.add(instanceTrees(tree, trees, 9, c.quality !== 'low'));
  // ---- lamps line the avenue from the Salt Steps (pairs, symmetric)
  for (const sx of [-1, 1]) lamp(c, sx * 2.7, 6.4, sx < 0 ? 0 : Math.PI);
  // ---- vignettes
  // the dock edge: by the south-west parapet, where the quay meets the sea: barrels, a crate of bottles, rope, a capstan-bollard
  const dock: [string, string, number, number, number, number, number, number][] = [
    ['pirate', 'barrel', -9.4, 8.0, 0, 1.3, 0.9, 1.0], ['pirate', 'barrel', -8.55, 8.15, 0.6, 1.3, 0.9, 1.0], ['pirate', 'crate-bottles', -10.4, 7.85, 0.2, 1.2, 1.0, 0.9],
    ['qp', 'Rope_3', -7.6, 8.3, 1.1, 1.3, 0, 0], ['qp', 'Bucket_Wooden_1', -8.9, 7.3, 0, 1.2, 0, 0],
  ];
  // the flower seller: by the Iron Gate, a green-roofed stall with its cart and pots of flowers
  const flowers: [string, string, number, number, number, number, number, number][] = [
    ['town', 'stall-green', 9.2, 7.6, -Math.PI / 2, 2.1, 2.2, 2.6], ['town', 'cart-high', 7.5, 8.4, 0.25, 2.2, 1.4, 1.1],
    ['qp', 'FarmCrate_Apple', 8.0, 6.7, 0.1, 1.3, 0.9, 0.4],
  ];
  for (const [pack, name, x, z, r, sc, bw, h] of [...dock, ...flowers]) { parts.push({ pack, name, m: at(x, Y, z, r, sc) }); if (bw > 0) c.world.box(x, z, bw, bw, 0, Y + h); }
  for (const [x, z, f] of [[8.15, 6.55, 'flower_yellowA'], [7.85, 6.85, 'flower_redA'], [8.3, 6.95, 'flower_purpleA']] as [number, number, string][]) parts.push({ pack: 'nature', name: f, m: at(x, Y + 0.22, z, x * 3, 1.8) });
  // ---- framed entrances: stone pillars with lanterns at the canal bridge to Studio Row
  for (const [z, d] of [[-9.2, 1.2], [-4.85, 0.7]] as [number, number][]) { // the north pillar is deeper: it closes the gap by the Sky Stair
    const pil = K.box(0.7, 3.0, d, kerb); pil.position.set(14.7, Y + 1.5, z); pil.castShadow = pil.receiveShadow = true; S.add(pil);
    const cap = K.box(0.9, 0.18, 0.9, kerb); cap.position.set(14.7, Y + 3.09, z); S.add(cap);
    const g = new THREE.Sprite(K.M.glow(0xffb050, 0.85)); g.scale.set(1.3, 1.5, 1); g.position.set(14.7, Y + 3.5, z); S.add(g);
    parts.push({ pack: 'qp', name: 'Lantern_Wall', m: at(14.7, Y + 2.25, z, -Math.PI / 2) });
    c.world.box(14.7, z, 0.7, d, 0, Y + 3.2);
  }
  // an iron balustrade along the open north shores (no stepping off into the sea by accident)
  railing(c, parts, -14, -9.3, -9.3, -14);
  railing(c, parts, 9.3, -14, 11.2, -12.1);
  const g = await mergeKit(parts, 'nexus'); g.name = 'plazaCore'; S.add(g);
}

// ---------------------------------------------------------------- the drowned skyline: real houses half under water, far off
export async function skyline(c: DistrictCtx) {
  const parts: KitPart[] = [], R = mulberry32(5151);
  const spots: [number, number, number][] = [];
  for (let i = 0; i < 22; i++) {
    const a = -Math.PI * 0.95 + (i / 22) * Math.PI * 1.15 + (R() - 0.5) * 0.08; // north-west round to north-east, behind the Lighthouse
    const r = 70 + R() * 40; spots.push([Math.sin(a) * r, Math.cos(a) * r - 20, a]);
  }
  for (let i = 0; i < 10; i++) { const a = Math.PI * 0.35 + (i / 10) * Math.PI * 0.5; const r = 75 + R() * 30; spots.push([Math.sin(a) * r + 20, Math.cos(a) * r + 10, a]); } // south-east, past the Market
  for (const [x, z] of spots) {
    const n = R() < 0.5 ? 2 : 3, st = 2 + Math.floor(R() * 3), face = Math.atan2(-x, -z - 20);
    townhouse(parts, x, -1.6 - R() * 1.5, z, face, n, st, 900 + Math.floor(R() * 999), { dn: 2, tower: R() < 0.2 });
  }
  const g = await mergeKit(parts, 'nexus', { shadows: false }); g.name = 'skyline'; c.scene.add(g);
}

// ---------------------------------------------------------------- the Painter's Studio: a real room you walk into (Overhaul #1 §2.3)
/**
 * A two-storey studio from the village kit with an open round doorway facing the plaza. Inside: a wooden floor,
 * the Portrait on its easel (lit), canvases against the walls, shelves of paint, a table of jars and brushes,
 * candles, a stool. Collision is four walls with a doorway gap, a ceiling, and the furniture.
 */
export async function studioInterior(c: DistrictCtx, portrait: HTMLCanvasElement | null) {
  const Y = c.Y, S = c.scene, parts: KitPart[] = [], X0 = 10.2, X1 = 16.2, Z0 = -4.5, Z1 = 1.5, ZD = -1.5, T = 0.32;
  townhouse(parts, 13.2, Y, -1.5, -Math.PI / 2, 3, 2, 77, { dn: 3, openDoor: true });
  // collision: walls (front wall split by the doorway), a ceiling, the floor
  c.world.box(X0 + T / 2, (Z0 + ZD - 0.75) / 2, T, ZD - 0.75 - Z0, -1, Y + 6.6);
  c.world.box(X0 + T / 2, (ZD + 0.75 + Z1) / 2, T, Z1 - ZD - 0.75, -1, Y + 6.6);
  c.world.box(X0 + T / 2, ZD, T, 1.5, Y + 2.45, Y + 6.6); // over the door
  c.world.box(X1 - T / 2, (Z0 + Z1) / 2, T, Z1 - Z0, -1, Y + 6.6);
  c.world.box((X0 + X1) / 2, Z0 + T / 2, X1 - X0, T, -1, Y + 6.6);
  c.world.box((X0 + X1) / 2, Z1 - T / 2, X1 - X0, T, -1, Y + 6.6);
  c.world.box((X0 + X1) / 2, (Z0 + Z1) / 2, X1 - X0, Z1 - Z0, Y + 3.1, 60, 'barrier'); // ceiling and everything above
  c.solid((X0 + X1) / 2, (Z0 + Z1) / 2, X1 - X0 - 0.1, Z1 - Z0 - 0.1, Y - 0.3, Y + 0.02, null);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) parts.push({ pack: 'qv', name: 'Floor_WoodDark', m: at(X0 + 1 + i * 2, Y + 0.025, Z0 + 1 + k * 2) });
  // the Portrait on its easel, facing the door, lit from above
  const easel = new THREE.Group(), wood = new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: 0.7 });
  for (const sx of [-0.38, 0.38]) { const leg = K.box(0.05, 2.1, 0.05, wood); leg.position.set(sx, 1.05, 0); leg.rotation.z = -sx * 0.12; easel.add(leg); }
  const back = K.box(0.05, 2.0, 0.05, wood); back.position.set(0, 1.0, -0.42); back.rotation.x = 0.22; easel.add(back);
  const ledge = K.box(0.95, 0.05, 0.12, wood); ledge.position.set(0, 0.86, 0.04); easel.add(ledge);
  const canvasTexture = portrait ? new THREE.CanvasTexture(portrait) : null; if (canvasTexture) canvasTexture.colorSpace = THREE.SRGBColorSpace;
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.12), new THREE.MeshStandardMaterial({ map: canvasTexture, color: canvasTexture ? 0xffffff : 0x3a2a30, roughness: 0.8, emissive: 0x221510, emissiveIntensity: 0.4 }));
  pic.position.set(0, 1.46, 0.08); pic.rotation.x = -0.08; pic.name = 'studioPortrait'; easel.add(pic);
  const frame = K.box(0.96, 1.2, 0.04, new THREE.MeshStandardMaterial({ color: 0xb8913a, metalness: 0.8, roughness: 0.35 })); frame.position.set(0, 1.46, 0.06); frame.rotation.x = -0.08; easel.add(frame);
  easel.position.set(14.9, Y, ZD); easel.rotation.y = -Math.PI / 2; S.add(easel);
  c.world.box(14.9, ZD, 0.9, 1.1, 0, Y + 2.1);
  c.spots.push({ id: 'studio', kind: 'lm', pos: new THREE.Vector3(13.9, Y, ZD), r: 1.3, label: 'The Painter’s Studio', obj: easel });
  c.spots.push({ id: 'studio', kind: 'lm', pos: new THREE.Vector3(9.55, Y, ZD), r: 0.9, label: 'The Painter’s Studio' }); // at the door
  // canvases leaning on the walls: unfinished studies in the Portrait's colours
  const study = (seed: number) => { const t = new THREE.CanvasTexture((() => { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 80; const g = cv.getContext('2d')!; let r = seed; const R = () => ((r = (r * 1664525 + 1013904223) >>> 0) / 4294967296); g.fillStyle = `hsl(${250 + R() * 60},30%,${18 + R() * 12}%)`; g.fillRect(0, 0, 64, 80); for (let i = 0; i < 14; i++) { g.fillStyle = `hsla(${[30, 190, 320, 45][i % 4] + R() * 20},60%,${40 + R() * 30}%,0.6)`; g.beginPath(); g.ellipse(R() * 64, R() * 80, 4 + R() * 14, 3 + R() * 10, R() * 3, 0, 6.3); g.fill(); } return cv; })()); t.colorSpace = THREE.SRGBColorSpace; return t; };
  for (const [x, z, r, w, h, sd] of [[X1 - 0.45, Z0 + 0.9, -Math.PI / 2, 0.7, 0.9, 3], [X1 - 0.5, Z1 - 1.1, -Math.PI / 2, 0.9, 1.1, 5], [X0 + 2.2, Z0 + 0.42, 0, 0.6, 0.8, 7], [X0 + 3.4, Z1 - 0.42, Math.PI, 1.0, 0.7, 9]] as [number, number, number, number, number, number][]) {
    const cv = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.04), [wood, wood, wood, wood, new THREE.MeshStandardMaterial({ map: study(sd), roughness: 0.9 }), wood]);
    cv.position.set(x, Y + h / 2 + 0.02, z); cv.rotation.set(-0.12, r, 0); cv.castShadow = true; S.add(cv);
  }
  // furniture: shelves of paint, a table of jars and brushes, a stool, candles
  const furn: [string, number, number, number, number, number, number][] = [
    ['Bookcase_2', X0 + 4.9, Z0 + 0.32, 0, 1.5, 0.45, 2.5], ['Shelf_Small_Bottles', X0 + 1.4, Z0 + 0.2, 0, 0, 0, 0],
    ['Table_Large', X0 + 3.6, Z1 - 0.75, Math.PI, 2.9, 1.1, 0.82], ['Stool', X0 + 3.1, Z1 - 1.6, 0.4, 0.5, 0.5, 0.6],
    ['CandleStick_Stand', X1 - 0.75, ZD + 1.2, 0, 0.6, 0.6, 1.3], ['CandleStick_Stand', X1 - 0.75, ZD - 1.2, 0, 0.6, 0.6, 1.3],
  ];
  for (const [name, x, z, r, bw, bd, h] of furn) { parts.push({ pack: 'qp', name, m: at(x, Y + 0.02, z, r) }); if (bw > 0) c.world.box(x, z, bw, bd, 0, Y + h); }
  parts.push({ pack: 'qp', name: 'Shelf_Small_Bottles', m: at(X0 + 1.4, Y + 1.6, Z0 + 0.2, 0) });
  for (const [name, dx, dz] of [['Potion_2', -1.0, 0.1], ['Bottle_1', -0.7, -0.1], ['Vase_4', -0.2, 0.15], ['CandleStick_Triple', 0.4, 0], ['Scroll_1', 0.9, 0.1], ['Mug', 1.1, -0.15]] as [string, number, number][]) parts.push({ pack: 'qp', name, m: at(X0 + 3.6 + dx, Y + 0.83, Z1 - 0.75 + dz, 0.4) });
  for (const z of [ZD + 1.2, ZD - 1.2]) { const f = new THREE.Sprite(K.M.glow(0xffb050, 0.9)); f.scale.set(0.5, 0.7, 1); f.position.set(X1 - 0.75, Y + 1.45, z); S.add(f); c.flames.push(f); }
  if (c.quality !== 'low') { const L = new THREE.PointLight(0xffa060, 9, 7, 1.6); L.position.set(13.6, Y + 2.6, ZD); S.add(L); }
  // the door: shut (and solid) until you've met the Painter, then it swings open into the room
  const block = c.world.box(X0 + 0.16, ZD, 0.25, 1.5, 0, Y + 2.45, 'studioDoor');
  const leaf = await placeKit(S, 'qv', 'Door_1_Round', 'nexus', 10.32, Y, -2.02, -Math.PI / 2);
  let openK = 0;
  const g = await mergeKit(parts, 'nexus'); g.name = 'studioInterior'; S.add(g);
  return {
    /** call every frame: the door eases open or shut, and its collision follows */
    setOpen(open: boolean, dt: number) {
      openK += ((open ? 1 : 0) - openK) * Math.min(1, dt * 3);
      if (leaf) leaf.rotation.y = -Math.PI / 2 + openK * 1.75;
      block.y0 = open ? -20 : 0; block.y1 = open ? -19 : Y + 2.45;
    },
  };
}
