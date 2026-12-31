// The first Nexus vertical slice: the Lighthouse Plaza of Vey, and the streets around it. Built only from the
// kits in kit3d.ts. Laid out for wandering (docs/design.md §12, exploration rules): a west alley into Lantern
// Court, an outside stair and rooftops you reach by jumping, a plank bridge, a hidden niche, a stilt walkway
// behind the Lighthouse that loops back to the plaza, a climbable Sky Stair, and seven Returned Keys.
// Axes: +x east, -z north (toward the Lighthouse), y up. Plaza surface at y = 0.6.
import { common } from '../../engine/pace';
import { RUSH_DOOR, RushDoor } from './rushDoor';
import { awning } from './own/rush-fair';
import { WaitingRoom } from './waitingRoom';
import { DrownedStreet } from './drownedStreet';
import { Drain } from './drain';
import type { StageDef } from './eveningStage';
import type { Who } from '../../story/evenings';
import { ARMADA_PIER, ArmadaPier } from './armadaPier';
import { OBSERVATORY, Observatory } from './observatory';
import { LedgerDoor } from './ledger';
import { FlowerStall, HERON, STALL, LongTable, STAIR, StairDoor, TABLE, WhatYouDid, FOLD, FoldPlate } from './after';
import { NoticeBoard, PAPER } from './tidings';
import type { GameState as Save } from '../../state/gamestate';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { DeepAPI } from '../deep/types';
import type { GameState } from '../../state/gamestate';
import { getGL, greyPass, showGL, sizeGL } from '../../engine/gl';
import { mulberry32 } from '../../engine/rng';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { World, type Block } from '../../engine/thirdPerson';
import { CityWorld } from './own/walk';
import { FOV } from './own/follow';
import { meltAll, meltFor } from './own/fade';
import { twoShot, type Shot } from './own/twoshot';
import { indexed, placeKit, seenTo, stoneMat, texBox } from '../../engine/kit';
import * as K from './kit3d';
import { A, placeCastle, castleLoads } from './assets3d';
import { goldenDinoFountain, animateFountain, type Fountain } from './landmarks';
import { DiverModel, diverLook } from './diverModel';
import { HORIZON, Sea, Sky, type SeaLight } from './sky';
import { bureau } from './bureau';
import { Crowd, soul } from './crowd';
import { PersonModel, LOOKS } from './personModel';
import { portraitCanvas } from '../../portrait/portrait';
import { studioRow, market, harbour, archiveSteps, plazaCore, skyline, studioInterior, lanternCourt, saltSteps, archway, type DistrictCtx } from './districts';

export { GROUND as GROUND_Y } from './places';
import { GROUND as GROUND_Y, CITY, HERE, onCity } from './places';
import { KEYS2, NOTES2 } from './vey/map';
/** the fountain's raised stone dais (Feedback #3: a framed centrepiece) */
export const DAIS = 0.14;
/** where the rain stands: x, z, half-width, half-depth */
const POOLS: [number, number, number, number][] = [[-4, 5.2, 3.2, 2], [-8.5, -4, 2, 1.4], [2, 7.9, 1.8, 1.2], [9, 4.4, 2.6, 1.5], [-1.5, -10.6, 2, 1.1], [-24, -3.7, 1.6, 0.8], [-32, 1, 2.2, 1.4], [-35.2, 2.6, 0.9, 0.7], [-34.6, -10.4, 1, 0.7], [28, -7.2, 2.6, 1.3], [47, -8.2, 3, 1.4], [40.8, 12.2, 2.4, 1.3]];
/** materials that look identical merge together even when they were created separately (kit3d makes one per call) */
function matSig(m: THREE.Material) {
  const a = m as THREE.MeshStandardMaterial & { flatShading?: boolean };
  return [m.type, a.color?.getHexString(), a.emissive?.getHexString(), a.emissiveIntensity, a.roughness, a.metalness, a.map?.uuid, a.normalMap?.uuid, a.roughnessMap?.uuid, a.flatShading, m.side, m.vertexColors, m.customProgramCacheKey?.() ?? '', a.envMapIntensity, m.opacity].join('/');
}
const ISLAND: [number, number][] = [[-14, -9], [-9, -14], [-5, -12.5], [5, -12.5], [9, -14], [15, -9], [16, 2], [12, 9], [3.6, 11], [3.6, 17.8], [-3.6, 17.8], [-3.6, 11], [-12, 9], [-14.2, 2], [-14.2, -9]];
export interface Spot { id: string; kind: 'npc' | 'lm'; pos: THREE.Vector3; r: number; label: string; obj?: THREE.Object3D }
export interface Pickup { id: string; kind: 'key'; pos: THREE.Vector3; obj: THREE.Object3D; hint: string }

function inPoly(x: number, z: number, poly: [number, number][]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, zi] = poly[i], [xj, zj] = poly[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; }
  return c;
}
/** Base ground: the plaza is flat; the Salt Steps descend toward the Tide Gate. Null over open water. */
export function baseGround(x: number, z: number): number | null {
  // the Salt Steps: exactly the visible step tops (step k spans z 11.025 + 0.85k … 11.975 + 0.85k, top GROUND_Y - 0.16k)
  if (z > 11.975 && Math.abs(x) < 3.6 && z < 17.93) { const k = Math.min(7, Math.ceil((z - 11.975) / 0.85)); return GROUND_Y - k * 0.16; }
  return inPoly(x, z, ISLAND) ? GROUND_Y : null;
}
export function groundY(x: number, z: number) { return baseGround(x, z) ?? GROUND_Y; }

/** Lore notes hidden around the district (lore ids in src/lore/entries.ts). */
export const NOTES: { id: string; lore: string; pos: [number, number, number]; label: string }[] = [
  { id: 'note:lane', lore: 'LANE-1', pos: [-33.2, GROUND_Y, -6.0], label: 'A note under glass at the lantern shrine' },
  { id: 'note:roof', lore: 'ROOF-1', pos: [-34, GROUND_Y + 5.6, -15.2], label: 'A note on the roof garden' },
  { id: 'note:niche', lore: 'NICHE-1', pos: [-20.8, GROUND_Y, -0.9], label: 'A note in the niche' },
  { id: 'note:wick', lore: 'WICK-1', pos: [-1.6, 0.5, -29.2], label: 'A note under the Wick Hall window' },
  { id: 'note:market', lore: 'MARKET-1', pos: [49.4, GROUND_Y, 18.3], label: 'A note chalked on a shutter' },
  { id: 'note:harbour', lore: 'HARBOUR-1', pos: [-18.6, 0.05, 15], label: 'A note nailed to the pier' },
  { id: 'note:sketch', lore: 'SKETCH-1', pos: [9.7, 3.0, -0.8], label: 'A sketch, weighted under a stone' },
];
export const KEYS: { id: string; pos: [number, number, number]; hint: string }[] = [
  { id: 'k1', pos: [-31, GROUND_Y + 5.6, -18.5], hint: 'on the roof garden above Lantern Court' },
  { id: 'k2', pos: [-27, GROUND_Y + 5.6, -7.5], hint: 'on the roof across the plank bridge' },
  { id: 'k3', pos: [-20.2, GROUND_Y, -1.2], hint: 'in the hidden niche off the alley' },
  { id: 'k4', pos: [3.2, 0.5, -29.2], hint: 'on the walkway behind the Lighthouse' },
  { id: 'k5', pos: [9.8, 3.0, 0.6], hint: 'on the Studio’s porch roof' },
  { id: 'k6', pos: [2.4, GROUND_Y - 6 * 0.16, 15.9], hint: 'at the waterline on the Salt Steps' },
  { id: 'k7', pos: [0, 0, 0], hint: 'high on the Sky Stair' }, // placed on the stair below
];

const NOTES1 = NOTES.map((n) => n.pos), KEYS1 = KEYS.map((k) => ({ at: k.pos, hint: k.hint }));
onCity((c) => { const up = ([x, y, z]: [number, number, number]): [number, number, number] => [x, y + GROUND_Y, z]; NOTES.forEach((n, i) => { n.pos = c === 'new' ? up(NOTES2[n.id]) : NOTES1[i]; }); KEYS.forEach((k, i) => { k.pos = c === 'new' ? up(KEYS2[k.id].at) : KEYS1[i].at; k.hint = c === 'new' ? KEYS2[k.id].hint : KEYS1[i].hint; }); });
/** the small door in the Lighthouse wall */
const LEDGER = HERE.ledger;
export class Plaza {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(FOV, 1, 0.12, 700);
  readonly renderer: THREE.WebGLRenderer;
  readonly world: CityWorld = new CityWorld(baseGround);
  /** the floor under somebody who stands at x, z */ floorOf(_x: number, _z: number): number { return GROUND_Y; }
  /** where the rain stands */ protected get pools() { return POOLS; }
  protected get rounds(): { path: [number, number][]; n: number }[] { return Plaza.ROUNDS.map((path, r) => ({ path, n: [7, 4, 5, 6, 3][r] })); }
  protected D: DeepAPI;
  lh!: K.LighthouseParts;
  protected camFor = new THREE.Vector3();
  /** Wren has something to say, and turns to you wherever you are */ protected beckoning = false;
  wren!: K.Figure; painter!: K.Figure; cassius!: K.Figure; brine!: K.Figure;
  diver!: ReturnType<typeof K.diver>;
  /** the rigged, animated Diver (diverModel.ts); the simple one stands in until it has loaded */
  diverModel: DiverModel | null = null;
  /** the Portrait as painted now (shown on the easel in the Studio) */
  portrait: HTMLCanvasElement | null = null;
  studioDoor: { setOpen(open: boolean, dt: number): void } | null = null;
  /** the rebuilt people (personModel.ts); the old figures stay as invisible stand-ins for clicks and facing */
  people: { model: PersonModel; fig: () => K.Figure; id: 'wren' | 'cassius' | 'painter' | 'brine' }[] = [];
  protected lastP = new THREE.Vector3(); protected speed = 0;
  studio!: ReturnType<typeof K.studio>;
  gate!: THREE.Group;
  spots: Spot[] = [];
  pickups: Pickup[] = [];
  protected pickables: THREE.Object3D[] = [];
  protected signs: THREE.Object3D[] = [];
  protected flames: THREE.Sprite[] = [];
  protected mist: THREE.Mesh[] = [];
  protected ripples!: THREE.InstancedMesh;
  protected rippleState: { x: number; z: number; t: number }[] = [];
  protected swayT = { value: 0 };
  protected sky!: Sky; protected sea!: Sea;
  protected rainMat!: THREE.ShaderMaterial;
  protected hemi!: THREE.HemisphereLight; protected moon!: THREE.DirectionalLight;
  protected lampPosts: THREE.Group[] = [];
  protected beamPool!: THREE.Mesh;
  fountain!: Fountain;
  protected skyStairOpen = false; protected skyStair: THREE.Group | null = null;
  protected lampsShown = -1;
  protected dust: { s: THREE.Sprite; v: THREE.Vector3; t: number }[] = [];
  protected camPos = new THREE.Vector3(); protected camLook = new THREE.Vector3();
  quality: 'low' | 'medium' | 'high' = 'medium';
  protected built = false;
  protected cobbleMat!: THREE.MeshStandardMaterial;
  protected stairSteps: Block[] = [];
  /** how far each model's lowest point sits below its origin: lifted so feet stand ON the ground */
  protected feet = new Map<THREE.Object3D, number>();
  protected feetOf(o: THREE.Object3D) { let f = this.feet.get(o); if (f === undefined) { const p = o.position.clone(), r = o.rotation.clone(); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.updateMatrixWorld(true); f = Math.max(0, -new THREE.Box3().setFromObject(o).min.y); o.position.copy(p); o.rotation.copy(r); this.feet.set(o, f); } return f; }
  /** dark windows that light up as lamps are kindled: the city visibly comes back (docs/design.md §2.2) */
  protected dimPanes: { pane: THREE.Mesh; at: number; seed: number; on: boolean }[] = [];

  constructor(D: DeepAPI) { this.D = D; this.renderer = getGL().renderer; }
  show(on: boolean) { showGL(on); }

  /** a Quaternius prop sized to an exact footprint and height (its collision is added by the caller) */
  protected prop(name: string, x: number, y: number, z: number, rot: number, w: number, h: number) {
    const size: Record<string, [number, number]> = { Crate_Wooden: [1.1, 1.2], Barrel: [0.7, 0.9] }, [bw, bh] = size[name] ?? [1, 1];
    void placeKit(this.scene, 'qp', name, 'nexus', x, y, z, rot, 1, (o) => o.scale.set(w / bw, h / bh, w / bw));
  }
  /** an invisible box that clicks resolve to (so the landmark's own meshes can be merged) */
  protected hitBox(x: number, y: number, z: number, w: number, h: number, d: number, id: string) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
    m.position.set(x, y, z); Object.assign(m.userData, { kind: 'lm', id }); this.scene.add(m); this.pickables.push(m);
  }
  /** solid collision + (optionally) a visible, walkable surface */
  protected solid(cx: number, cz: number, w: number, d: number, y0: number, y1: number, mat?: THREE.Material | null, tag?: string): Block {
    const b = this.world.box(cx, cz, w, d, y0, y1, tag);
    if (mat) { const m = K.box(w, y1 - y0, d, mat, mat === this.cobbleMat ? 2.6 : 2); m.position.set(cx, (y0 + y1) / 2, cz); m.userData.kind = 'ground'; this.scene.add(m); this.pickables.push(m); }
    return b;
  }

  build(s: GameState) {
    if (this.built) return;
    this.built = true;
    this.air(); this.streets(); this.finds(); this.folk(s); this.weather(); this.placeKit(); this.buildPortals(); try { this.portrait = portraitCanvas(s); } catch { this.portrait = null; } this.buildDistricts(); this.setting();
  }
  protected air() {
    const S = this.scene;
    // ---------- sky and fog: a dark night sky that the distance fog fades into (no flat walls, no noise)
    S.background = new THREE.Color(HORIZON);
    S.fog = new THREE.FogExp2(HORIZON, 0.017);
    const pm = new THREE.PMREMGenerator(this.renderer);
    S.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    S.environmentIntensity = 0.3;
    this.hemi = new THREE.HemisphereLight(0x6a5a9a, 0x0c0814, 0.95); S.add(this.hemi);
    this.moon = new THREE.DirectionalLight(0xa0a8ff, 0.6); this.moon.position.set(-30, 50, 20);
    if (this.quality !== 'low') { this.moon.castShadow = true; this.moon.shadow.mapSize.set(1024, 1024); const c = this.moon.shadow.camera; c.left = -70; c.right = 70; c.top = 55; c.bottom = -55; c.far = 180; this.moon.shadow.mapSize.set(2048, 2048); this.renderer.shadowMap.enabled = true;
      // soft, never black (Owner Playtest Feedback #4): filtered edges, and moonlight shadows only dim what they fall on
      this.renderer.shadowMap.type = THREE.PCFShadowMap; this.moon.shadow.radius = 3.5; this.moon.shadow.intensity = 0.55; this.moon.shadow.bias = -0.0004; this.moon.shadow.normalBias = 0.03; }
    S.add(this.moon);
    this.sky = new Sky(); S.add(this.sky.group); this.sea = new Sea(this.quality === 'low' ? 10 : 28); S.add(this.sea.mesh);
  }
  protected streets() {
    const S = this.scene, R = mulberry32(1414);
    // ---------- the plaza island, the Salt Steps, puddles, seaweed
    this.cobbleMat = A.alleyCobble();
    const shape = new THREE.Shape(); ISLAND.filter(([, z]) => z < 17).forEach(/* the ground ends at the top of the Salt Steps: it used to run on over them, and you waded down through it */ ([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)));
    const slabG = new THREE.ExtrudeGeometry(shape, { depth: 2.4, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.2, bevelSegments: 1 });
    { const u = slabG.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 1.8, u.getY(i) / 1.8); } // brick at its real size (Feedback #4: no flat walls)
    const slab = new THREE.Mesh(slabG, stoneMat('Brick', 0xb8b0c4));
    slab.rotation.x = -Math.PI / 2; slab.position.y = GROUND_Y - 2.62; /* the bevel adds 0.2 above the depth: the slab's top stays just under the cobbles */ slab.receiveShadow = true; S.add(slab);
    const topG = new THREE.ShapeGeometry(shape); const uv = topG.getAttribute('uv') as THREE.BufferAttribute, pp = topG.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / 4.2, pp.getY(i) / 4.2);
    const ground = new THREE.Mesh(topG, A.plazaCobble());
    ground.rotation.x = -Math.PI / 2; ground.position.y = GROUND_Y + 0.01; ground.receiveShadow = true; ground.userData.kind = 'ground';
    S.add(ground); this.pickables.push(ground);
    for (let k = 0; k < 8; k++) { const st = texBox(7.2, 0.5, 0.95, stoneMat('RockTrim', 0xb8b0c8), { per: 1.6, band: [0.34, 0.57] }); st.position.set(0, GROUND_Y - 0.25 - k * 0.16, 11.5 + k * 0.85); st.receiveShadow = true; st.userData.kind = 'ground'; S.add(st); this.pickables.push(st); }
    // the Salt Steps' side walls, with a gap each side where the harbour piers meet the steps
    for (const x of [-3.9, 3.9]) for (const [z0, z1] of [[10.35, 13.9], [16.1, 18.85]]) { const wall = texBox(0.6, 1.1, z1 - z0, stoneMat('Brick', 0xd0c8dc), { per: 1.6 }); wall.position.set(x, GROUND_Y - 0.3, (z0 + z1) / 2); S.add(wall);
      const cope = texBox(0.75, 0.12, z1 - z0, stoneMat('RockTrim', 0xd0c8dc), { per: 1.5, band: [0.34, 0.57] }); cope.position.set(x, GROUND_Y + 0.31, (z0 + z1) / 2); S.add(cope); this.world.box(x, (z0 + z1) / 2, 0.75, z1 - z0, -1, GROUND_Y + 0.37); }
    // standing rain: ragged pools that hold the sky and the lamps (they were glossy ten-sided discs)
    S.add(this.sea.puddles(POOLS, GROUND_Y + 0.022));
    S.add(K.seaweedRim(Array.from({ length: 18 }, (_, i) => { const [x, z] = ISLAND[i % ISLAND.length]; return [x * 0.98, GROUND_Y - 0.2, z * 0.98] as [number, number, number]; }), this.swayT));

    // ---------- the Golden Fountain: the plaza's signature landmark (docs/design.md, Landmarks)
    this.fountain = goldenDinoFountain(); this.fountain.group.position.set(0, GROUND_Y + DAIS, -2.8); S.add(this.fountain.group); // on the plaza's axis, raised on its dais (districts.ts plazaCore)
    for (const [cx, cz, w, d] of [[0, -0.2, 5.4, 0.5], [0, -5.4, 5.4, 0.5], [-2.6, -2.8, 0.5, 5.4], [2.6, -2.8, 0.5, 5.4]] as [number, number, number, number][]) this.world.box(cx, cz, w, d, 0, GROUND_Y + DAIS + 0.72, 'rim');
    this.world.box(0, -2.8, 2.0, 2.0, 0, GROUND_Y + DAIS + 1.14); this.world.box(0, -2.75, 1.4, 3.4, GROUND_Y + DAIS + 1.14, GROUND_Y + DAIS + 3.6);
    this.hitBox(0, GROUND_Y + 2, -2.8, 6, 4.5, 6, 'fountain'); // one invisible hit-box: the fountain's meshes can then merge
    this.spots.push({ id: 'fountain', kind: 'lm', pos: new THREE.Vector3(0, GROUND_Y + DAIS, 0.2), r: 1.6, label: 'The Golden Fountain', obj: this.fountain.group });

    // ---------- the Lighthouse of Vey
    this.lh = K.lighthouse(); this.lh.group.position.set(0, GROUND_Y - 2.1, -19.5); S.add(this.lh.group);
    this.world.box(0, -19.5, 10.6, 10.6, -1, 32);
    this.lh.door.traverse((o: THREE.Object3D) => { Object.assign(o.userData, { kind: 'lm', id: 'lighthouse' }); this.pickables.push(o); });
    const lhSign = K.hangingSign('keeper'); lhSign.position.set(2.2, GROUND_Y + 3.9, -14.3); S.add(lhSign); this.signs.push(lhSign);
    const c1 = K.candles(5, 3); c1.position.set(-2.1, GROUND_Y + 0.02, -14.2); S.add(c1); this.flames.push(...c1.userData.flames);
    this.spots.push({ id: 'lighthouse', kind: 'lm', pos: new THREE.Vector3(0, GROUND_Y, -13), r: 2.6, label: 'The Lighthouse', obj: this.lh.door });
    const wick = K.lancetWindow(1.2, 2.2, true, 6); wick.position.set(0, GROUND_Y + 0.6, -25.6); wick.rotation.y = Math.PI; S.add(wick);

    // ---------- the Painter's Studio, with a porch roof you reach by jumping (crate → barrel → porch)
    // (the Studio itself, an enterable room, is built in districts.ts studioInterior)
    const stSign = K.hangingSign('studio'); stSign.position.set(10, GROUND_Y + 4.2, -4.2); stSign.rotation.y = -Math.PI / 2; S.add(stSign); this.signs.push(stSign);
    this.solid(9.8, -1.5, 1.2, 6.4, 2.75, 3.0, A.planks());
    for (const z of [-4.5, 1.5]) { const post = K.box(0.15, 2.3, 0.15, K.M.iron()); post.position.set(9.3, GROUND_Y + 1.1, z); S.add(post); this.world.box(9.3, z, 0.2, 0.2, 0, 2.75); }
    this.prop('Crate_Wooden', 7.9, GROUND_Y, -3.9, 0, 0.8, 0.8); this.solid(7.9, -3.9, 0.8, 0.8, 0, GROUND_Y + 0.8, null);
    this.prop('Barrel', 8.7, GROUND_Y, -3.9, 0.4, 0.9, 1.6); this.solid(8.7, -3.9, 0.9, 0.9, 0, GROUND_Y + 1.6, null);

    // ---------- the west terrace, with an alley between its houses
    const terrace: [number, number, number, K.FacadeOpts][] = [
      [-16.2, -7.85, 5.3, { w: 5.3, d: 5, storeys: 3, roof: 'gable', seed: 1, lit: 0, door: 0, balcony: true, tilt: 0.02 }],
      [-16.2, 0.2, 4.8, { w: 4.8, d: 5, storeys: 4, roof: 'spire', seed: 2, lit: 0, tilt: -0.025 }],
      [-16.2, 5.4, 5, { w: 5, d: 5, storeys: 2, roof: 'gable', seed: 3, lit: 0, door: 1 }],
    ];
    void terrace; // the terrace's visuals are now Quaternius houses (districts.ts plazaCore); collision matches them
    for (const [z, w, top] of [[-8, 6, 13.4], [0.6, 6, 10.3], [5.6, 4, 10.3]] as [number, number, number][]) { this.world.box(-16.2, z, 5.2, w, -1, GROUND_Y + top); this.world.box(-16.2, z, 5.2, w, GROUND_Y + top, 60, 'barrier'); }
    // Lantern Lane: the alley west from the plaza
    this.solid(-20.25, -3.7, 14.5, 2.6, -1.2, GROUND_Y, this.cobbleMat);
    const laneLamp = K.lampPost(true); laneLamp.position.set(-25.4, GROUND_Y, -4.75); S.add(laneLamp); this.world.box(-25.4, -4.75, 0.3, 0.3, 0, 9);
    // the hidden niche: a lean-to room off the alley's south side, dark but for its candles
    this.solid(-20.75, -1.4, 3.1, 2.4, -1.2, GROUND_Y, this.cobbleMat);
    const nicheMat = stoneMat('Brick', 0xc0b8cc);
    for (const [cx, cz, w, d] of [[-22.15, -1.45, 0.3, 1.9], [-19.35, -1.45, 0.3, 1.9], [-20.75, -0.35, 3.1, 0.3], [-21.85, -2.55, 0.9, 0.3], [-19.65, -2.55, 0.9, 0.3]] as [number, number, number, number][]) this.solid(cx, cz, w, d, GROUND_Y, GROUND_Y + 2.5, nicheMat);
    this.solid(-20.75, -1.45, 3.4, 2.7, GROUND_Y + 2.5, GROUND_Y + 2.8, K.M.slate());
    const c3 = K.candles(4, 11); c3.position.set(-21.6, GROUND_Y, -0.8); S.add(c3); this.flames.push(...c3.userData.flames);
    // Lantern Court: a hidden square with a lantern shrine "for someone missing"
    this.solid(-32, -4, 10, 18, -1.2, GROUND_Y, this.cobbleMat);
    // the shrine itself is carved stone from kit pieces (districts.ts lanternCourt, Owner Playtest Feedback #4)
    const shrineLight = new THREE.PointLight(0xffb060, 10, 12, 1.6); shrineLight.position.set(-33.2, GROUND_Y + 2.4, -6.4); S.add(shrineLight);
    for (let i = 0; i < 3; i++) { const tilt = (R() - 0.5) * 0.04; if (i === 1) continue; // the middle one gave way to the Archive Steps (districts.ts)
      void tilt; // the houses themselves are Quaternius townhouses now (districts.ts plazaCore): closed doors, no dark doorways
      this.world.box(-39.6, -9.5 + i * 6, 5, 6, -1, 14); this.world.box(-39.6, -9.5 + i * 6, 5, 6, 14, 60, 'barrier'); }
    // House D (north of the court): a roof garden, reached by an outside stair, a balcony and a crate
    // houses D and E: their walls are Quaternius modules (districts.ts lanternCourt); only the walkable roofs live here
    const roofOnly = (h: { group: THREE.Group; roofTop: THREE.Mesh }) => { for (const ch of [...h.group.children]) if (ch !== h.roofTop) h.group.remove(ch); };
    const houseD = K.flatRoofHouse(8, 8, 5.6, 41); roofOnly(houseD); houseD.group.position.set(-32, GROUND_Y, -17); S.add(houseD.group); this.world.box(-32, -17, 8, 8, -1, GROUND_Y + 5.6); houseD.roofTop.userData.kind = 'ground'; this.pickables.push(houseD.roofTop);
    for (let i = 0; i < 7; i++) this.solid(-29.4 - i * 0.75, -12.4, 0.75, 1.2, GROUND_Y - 0.05, GROUND_Y + 0.45 + i * 0.45, stoneMat('Brick', 0xc0b8cc)); // solid masonry: nothing to crawl under
    this.solid(-35, -12.3, 2.6, 1.5, GROUND_Y + 3.05, GROUND_Y + 3.3, stoneMat('RockTrim', 0xc8c0d4));
    const patina = A.patina();
    for (let k = 0; k < 6; k++) { const rail = K.box(0.05, 0.8, 0.05, patina); rail.position.set(-36.2 + k * 0.48, GROUND_Y + 3.7, -11.6); S.add(rail); }
    this.prop('Crate_Wooden', -35.9, GROUND_Y + 3.3, -12.6, 0, 0.8, 1.12); this.solid(-35.9, -12.6, 0.8, 0.8, GROUND_Y + 3.3, GROUND_Y + 4.42, null);
    // House E (east of the court, behind the terrace): reached by a plank bridge from D's roof
    const houseE = K.flatRoofHouse(6, 5.3, 5.6, 43); roofOnly(houseE); houseE.group.position.set(-27, GROUND_Y, -8.85); houseE.group.rotation.y = Math.PI / 2; S.add(houseE.group); this.world.box(-27, -8.85, 5.3, 6, -1, GROUND_Y + 5.6); houseE.roofTop.userData.kind = 'ground'; this.pickables.push(houseE.roofTop);
    this.solid(-29, -12.4, 0.9, 1.9, GROUND_Y + 5.35, GROUND_Y + 5.6, A.planks());
    // ...and back down: an awning, then a tall crate, into Lantern Lane (a loop)
    this.solid(-23.6, -5.6, 1.6, 1.0, GROUND_Y + 2.65, GROUND_Y + 2.9, A.planks());
    { const roof = awning(2.3, 1.35, 0.55, '#c89a3a', '#f0e2c0', 7); roof.position.set(-23.6, GROUND_Y + 2.2, -5.1); S.add(roof); const cheese = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 24, 1, false, 0.5, 5.4), new THREE.MeshStandardMaterial({ color: 0xe8b83a, roughness: 0.6, side: THREE.DoubleSide })); cheese.rotation.x = Math.PI / 2; cheese.position.set(-22.5, GROUND_Y + 2.0, -4.5); S.add(cheese); } // it was put up for one cheese
    this.prop('Crate_Wooden', -22.4, GROUND_Y, -4.6, 0.2, 0.8, 1.28); this.solid(-22.4, -4.6, 0.8, 0.8, 0, GROUND_Y + 1.28, null);

    // ---------- the stilt walkway behind the Lighthouse: Lantern Court round to the Sky Stair (a loop)
    const wood = A.planks();
    this.solid(-27, -20.6, 2, 15.2, -0.2, 0.5, wood);
    this.solid(-8.5, -29.1, 39, 1.8, -0.2, 0.5, wood);
    this.solid(9.6, -20.4, 1.8, 15.6, -0.2, 0.5, wood); this.solid(-14, -33.7, 5.5, 7.3, -0.2, 0.5, wood); this.world.box(-14, -35.2, 5.6, 4.4, 0, 5); // and the Observatory's own boards
    for (let i = 0; i < 24; i++) { const [px, pz] = i < 8 ? [-27.9, -14 - i * 2] : i < 20 ? [-26 + (i - 8) * 3, -30.1] : [10.5, -28 + (i - 20) * 4]; const p = K.box(0.22, 1.8, 0.22, wood); p.position.set(px, -0.6, pz); S.add(p); }
    for (const [x, z, w, d] of [[-22.35, -30.05, 11.3, 0.06], [-0.15, -30.05, 22.3, 0.06], [-16.72, -33.6, 0.06, 7.1], [-11.28, -33.6, 0.06, 7.1], [10.55, -21.3, 0.06, 17.4]] as [number, number, number, number][]) { const rope = K.box(w, 0.05, d, K.M.flat(0x7a6a4a)); rope.position.set(x, 1.3, z); S.add(rope); this.world.box(x, z, w, d, 0, 1.4); }

    // ---------- the far drowned city: glimpses of districts not yet reachable
    for (let i = 0; i < 4; i++) { R(); } // (the old block-house skyline is replaced by real houses: districts.ts skyline)
    S.add(K.distantCity(this.quality === 'low' ? 26 : 48, 62, 175, 7));

    // ---------- the Tide Gate
    this.gate = K.tideGate(); this.gate.position.set(0, -0.4, 21.6); S.add(this.gate);
    this.spots.push({ id: 'tidegate', kind: 'lm', pos: new THREE.Vector3(0, GROUND_Y, 16.8), r: 2.2, label: 'The Tide Gate — down into the Deep' });
    this.gate.traverse((o: THREE.Object3D) => { Object.assign(o.userData, { kind: 'lm', id: 'tidegate' }); this.pickables.push(o); });

    // ---------- the Sky Stair: its first turns are climbable
    this.placeSkyStair(false);
    this.spots.push({ id: 'skystair', kind: 'lm', pos: new THREE.Vector3(10.4, GROUND_Y, -8.6), r: 2.0, label: 'The Sky Stair' });

    // ---------- street kit, notes and keys
    for (const [x, z, rot] of [[-6.5, -10.5, 0], [6.5, -10.5, Math.PI], [-11, 4, 0.5], [7, 9.5, Math.PI + 0.4], [-3.9, 10.6, -0.3], [3.9, 10.6, Math.PI + 0.3]] as [number, number, number][]) {
      const p = K.lampPost(false); p.position.set(x, GROUND_Y, z); p.rotation.y = rot; S.add(p); this.lampPosts.push(p); this.world.box(x, z, 0.3, 0.3, 0, 9);
    }
    for (const [x, z] of [[-12, 7.5], [11.5, 7.4]] as [number, number][]) { const b = K.bollard(); b.position.set(x, GROUND_Y, z); S.add(b); this.world.box(x, z, 0.4, 0.4, 0, GROUND_Y + 1); }
    this.prop('Crate_Wooden', -11.4, GROUND_Y, 5.6, 0.3, 0.85, 0.8); this.solid(-11.4, 5.6, 0.85, 0.85, 0, GROUND_Y + 0.8, null);
    const rc = K.ropeCoil(); rc.scale.setScalar(0.72); rc.rotation.y = 1.25; rc.position.set(2.6, GROUND_Y - 0.48, 13.98); S.add(rc);
  }
  /** notes and keys, wherever this city hides them */
  protected finds() {
    const S = this.scene, sn = HERE.stone;
    const note = K.stoneNote(); note.position.set(sn.x, GROUND_Y, sn.z); note.name = 'note'; S.add(note);
    this.spots.push({ id: 'note', kind: 'lm', pos: new THREE.Vector3(sn.x, GROUND_Y, sn.z), r: 1.4, label: 'A note under a stone', obj: note });
    for (const n of NOTES) { const o = n.id === 'note:lane' ? K.noteGlow(0xc8b8ff) : K.stoneNote(0xc8b8ff); if (n.id === 'note:lane' && CITY === 'new') o.position.set(n.pos[0], n.pos[1] + 1.1, n.pos[2] - 0.63); else if (n.id === 'note:lane') o.position.set(n.pos[0] - 0.05, n.pos[1] + 1.25, n.pos[2] - 1.1); else o.position.set(n.pos[0], n.pos[1], n.pos[2]); o.name = n.id; S.add(o); this.spots.push({ id: n.id, kind: 'lm', pos: new THREE.Vector3(...n.pos), r: 1.2, label: n.label, obj: o }); }
    for (const k of KEYS) { const o = K.returnedKey(); o.position.set(k.pos[0], k.pos[1] + 0.9, k.pos[2]); S.add(o); this.pickups.push({ id: k.id, kind: 'key', pos: new THREE.Vector3(...k.pos), obj: o, hint: k.hint }); }
    this.placeStairKey();
  }
  protected folk(s: GameState) {
    const S = this.scene;
    this.wren = K.figure({ coat: 0x1e1a2a, skin: 0xe9ddd2, hair: 0x100c14, accent: 0xffb35a, height: 1.62, coatShape: 'long', hairStyle: 'bob', cape: true, lantern: true });
    this.wren.group.position.set(HERE.wren.x, GROUND_Y, HERE.wren.z); this.wren.group.rotation.y = HERE.wren.face; S.add(this.wren.group);
    this.spots.push({ id: 'wren', kind: 'npc', pos: this.wren.group.position, r: 1.6, label: 'Wren Vane', obj: this.wren.group });
    const wl = new THREE.PointLight(0xffb35a, this.quality === 'low' ? 0 : 6, 8, 1.8); this.wren.parts.lantern!.add(wl);
    this.painter = K.figure({ coat: 0x2a1420, skin: 0xd0c0d0, hair: 0x0a0608, accent: 0xe86aa0, height: 1.92, coatShape: 'robe', hairStyle: 'none', hat: 'wide', brush: true, smudge: true });
    this.painter.group.position.set(HERE.painter.x, GROUND_Y, HERE.painter.z); this.painter.group.rotation.y = HERE.painter.face; S.add(this.painter.group);
    this.spots.push({ id: 'painter', kind: 'npc', pos: this.painter.group.position, r: 1.5, label: 'The Painter', obj: this.painter.group });
    this.cassius = K.figure({ coat: 0x22262e, skin: 0xd8c8b8, hair: 0x3a342e, accent: 0x9fb4ff, height: 1.86, coatShape: 'suit', hairStyle: 'swept', scarf: 0x7a1f2a, helmetUnderArm: true });
    this.cassius.group.position.set(HERE.cass.x, GROUND_Y, HERE.cass.z); this.cassius.group.rotation.y = HERE.cass.face; S.add(this.cassius.group);
    this.spots.push({ id: 'cassius', kind: 'npc', pos: this.cassius.group.position, r: 1.5, label: 'Cass Thorne', obj: this.cassius.group });
    this.brine = K.figure({ coat: 0x3a4a3a, skin: 0xc8a888, hair: 0xd8d0c0, accent: 0xff8a5c, height: 1.55, coatShape: 'robe', hairStyle: 'bob' });
    this.brine.group.position.set(HERE.brine.x, GROUND_Y, HERE.brine.z); this.brine.group.rotation.y = HERE.brine.face; S.add(this.brine.group); // behind her counter, facing the square
    this.spots.push({ id: 'brine', kind: 'npc', pos: new THREE.Vector3(HERE.counter.x, GROUND_Y, HERE.counter.z), r: 1.6, label: 'Mother Brine', obj: this.brine.group });
    for (const [f, id] of [[this.brine, 'brine'], [this.wren, 'wren'], [this.painter, 'painter'], [this.cassius, 'cassius']] as [K.Figure, string][]) f.group.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) { Object.assign(o.userData, { kind: 'npc', id }); this.pickables.push(o); } });
    this.diver = K.diver(); S.add(this.diver.group);
    const dm = new DiverModel(diverLook(s)); this.diverModel = dm; dm.group.visible = false; S.add(dm.group);
    dm.loaded.then(() => { dm.group.visible = true; this.diver.group.visible = false; }).catch((e) => { console.warn('diver model', String(e)); this.diverModel = null; });
    for (const f of [this.wren, this.painter, this.cassius, this.brine]) f.group.position.y = GROUND_Y + this.feetOf(f.group);
    for (const [id, look, fig] of [['wren', LOOKS.wren, () => this.wren], ['cassius', LOOKS.cass, () => this.cassius], ['painter', LOOKS.painter, () => this.painter], ['brine', LOOKS.brine, () => this.brine]] as ['wren' | 'cassius' | 'painter' | 'brine', typeof LOOKS.cass, () => K.Figure][]) {
      const pm = new PersonModel(look, id); pm.group.visible = false; S.add(pm.group); this.people.push({ model: pm, fig, id });
      pm.loaded.then(() => { pm.group.visible = true; meltAll(pm.group); fig().group.traverse((m: THREE.Object3D) => { if ((m as THREE.Mesh).isMesh || (m as THREE.Sprite).isSprite) m.visible = false; }); const hb = pm.hitBox; if (hb) this.pickables.push(hb); }).catch((e) => console.warn('person model', String(e)));
    }
    this.feetOf(this.diver.group);

  }
  protected weather() {
    const S = this.scene, R = mulberry32(77);
    // ---------- weather: rain, puddle ripples, low horizontal ground mist
    this.buildRain();
    const ripMat = new THREE.MeshBasicMaterial({ map: K.softTex('ripple'), transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xb0a8d8 });
    this.ripples = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), ripMat, 40); this.ripples.frustumCulled = false; S.add(this.ripples);
    for (let i = 0; i < 40; i++) this.rippleState.push({ x: 0, z: 0, t: R() });
    const mistTex = K.softTex('mist').clone(); mistTex.wrapS = mistTex.wrapT = THREE.RepeatWrapping; mistTex.repeat.set(6, 6); mistTex.needsUpdate = true;
    for (let i = 0; i < (this.quality === 'low' ? 1 : 2); i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshBasicMaterial({ map: mistTex, color: 0x6a6088, transparent: true, opacity: 0.16, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(-10, 0.4 + i * 0.7, -6); m.userData.speed = 0.004 + i * 0.003; this.mist.push(m); S.add(m); }
    this.beamPool = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ map: K.softTex('glow'), color: 0xfff1c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.beamPool.rotation.x = -Math.PI / 2; this.beamPool.position.y = GROUND_Y + 0.04; S.add(this.beamPool);
  }
  /** once everything stands: which windows are still dark, where the sea gives you back */
  protected setting() {
    const S = this.scene;
    // lamp posts glow (sprites + emissive glass) but own no real lights: six point lights is the Nexus budget
    // (docs/research/threejs-art-performance.md); the Lighthouse, the fountain, the shrine, Wren's lantern, the Market and the Archive
    const RW = mulberry32(2024);
    S.traverse((o: THREE.Object3D) => { const pane = o.userData.pane as THREE.Mesh | undefined; if (pane && !((pane.material as THREE.MeshStandardMaterial).emissiveIntensity > 0)) this.dimPanes.push({ pane, at: 1 + Math.floor(RW() * 6), seed: 1 + Math.floor(RW() * 9), on: false }); });
    this.world.respawn = [0, 6];
    this.world.killY = -1.3; // the sea: a jump off the island is caught and returned to the last safe spot
  }

  /**
   * Merge every static, opaque, non-interactive mesh into one mesh per material (docs/research/threejs-art-performance.md:
   * draw calls are the first budget). Anything that animates, swaps material, is clicked or is transparent stays as is.
   */
  protected mergeStatics() {
    const keep = new Set<THREE.Object3D>();
    const keepTree = (o: THREE.Object3D | null | undefined) => o?.traverse((c) => keep.add(c));
    // only what moves or is clicked stays separate; material *property* changes (lamps kindling) survive merging
    [...this.people.map((p) => p.model.group), this.lh.beam, this.lh.group.getObjectByName('vane'), ...(this.fountain?.splashes ?? []), this.gate, this.skyStair, this.wren.group, this.painter.group, this.cassius.group, this.brine.group, this.diver.group, this.diverModel?.group, this.beamPool, this.ripples, ...this.signs, ...this.mist, ...this.pickups.map((p) => p.obj)].forEach(keepTree);
    const click = new Set(this.pickables); this.pickables.forEach((o) => { if (o.userData.kind !== 'ground') keep.add(o); }); // floors merge like anything else: the click still finds the original, which is no longer drawn
    // meshes whose own material changes individually (lamp glass, the Lighthouse's lamp row and lantern)
    for (const p of this.lampPosts) keepTree(p.userData.glass as THREE.Object3D);
    this.lh.lamps.forEach(keepTree); keepTree(this.lh.lantern);
    for (const d of this.dimPanes) keep.add(d.pane);
    ['water', 'sky', 'bell', 'note'].forEach((n) => keepTree(this.scene.getObjectByName(n)));
    this.scene.traverse((o) => { if (o.name.startsWith('note:')) keepTree(o); const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m) && (m.userData.vey || (m as THREE.ShaderMaterial).isShaderMaterial)) keep.add(o); }); // the new city's own pieces are merged already
    this.scene.updateMatrixWorld(true);
    const buckets = new Map<string, { small: number; mat: THREE.Material; cast: boolean; geos: THREE.BufferGeometry[]; meshes: THREE.Mesh[] }>();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || keep.has(m) || m.children.length > 0 /* removing it would take its children too */ || (m as THREE.InstancedMesh).isInstancedMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || Array.isArray(m.material)) return;
      const mat = m.material as THREE.Material; if (mat.transparent || !m.visible) return;
      let anc: THREE.Object3D | null = m.parent; let hidden = false; while (anc) { if (!anc.visible) hidden = true; anc = anc.parent; } if (hidden) return;
      const g = indexed(m.geometry.clone());
      for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(a)) g.deleteAttribute(a);
      g.clearGroups(); g.morphAttributes = {}; g.applyMatrix4(m.matrixWorld);
      g.computeBoundingBox(); const wide = g.boundingBox!.getSize(new THREE.Vector3()).length(), small = (m.userData.small as number | undefined) ?? seenTo(wide, g.index!.count / 3);
      const key = small + '|' + matSig(mat) + '|' + Object.keys(g.attributes).sort().join(',') + '|' + m.castShadow;
      let b = buckets.get(key); if (!b) { b = { small, mat, cast: m.castShadow, geos: [], meshes: [] }; buckets.set(key, b); }
      b.geos.push(g); b.meshes.push(m);
    });
    let before = 0, after = 0;
    for (const b of buckets.values()) {
      if (b.meshes.length < 2) continue;
      before += b.meshes.length;
      for (const m of b.meshes) if (click.has(m)) m.visible = false; else m.parent?.remove(m);
      // the heavy ones by the square, twenty-two metres to a side: what is behind you is not drawn, and what is near is drawn first
      const tris = b.geos.reduce((a, g) => a + g.index!.count / 3, 0), cell = (g: THREE.BufferGeometry) => { g.computeBoundingBox(); const q = g.boundingBox!; return `${Math.round((q.min.x + q.max.x) / 44)},${Math.round((q.min.z + q.max.z) / 44)}`; };
      let sets = [b.geos]; if (tris > 14000 || b.small) { const by = new Map<string, THREE.BufferGeometry[]>(); for (const g of b.geos) { const k = cell(g); if (!by.has(k)) by.set(k, []); by.get(k)!.push(g); } const small: THREE.BufferGeometry[] = []; sets = [...by.values()].filter((l) => l.reduce((a, g) => a + g.index!.count / 3, 0) > (b.small ? 700 : 2500) || (small.push(...l), false)); if (small.length) sets.push(small); }
      for (const set of sets) { if (!set.length) continue; const geo = mergeGeometries(set, false); if (!geo) continue; after++;
        const merged = new THREE.Mesh(geo, b.mat); merged.castShadow = b.cast; merged.receiveShadow = true; merged.name = 'merged'; this.scene.add(merged); if (b.small) { geo.computeBoundingSphere(); const q = geo.boundingSphere!; if (q.radius < 40) this.smalls.push({ m: merged, c: q.center, far: b.small + q.radius }); } }
    }
    this.mergedStats = { before, after };
  }
  mergedStats = { before: 0, after: 0 }; protected smalls: { m: THREE.Mesh; c: THREE.Vector3; far: number }[] = [];

  /** the districts around the plaza (docs/nexus-layout.md); the kit pieces stream in, the collision is there at once */
  ready: Promise<unknown> = Promise.resolve();
  /** everyone else in Vey (crowd.ts) */
  readonly crowd = new Crowd(64);
  /** the rounds they walk: petitioners to and from the Bureau, people along the quay, round the plaza and through the Market */
  static readonly ROUNDS: [number, number][][] = [
    [[24.5, -8.6], [40.5, -8.6], [40.8, -16], [40.6, -21], [38, -25], [38, -35.5], [41.5, -35.5], [42.4, -21], [43, -16], [43, -8], [55, -8], [55, -6.4], [24.5, -6.4]],
    [[54, -9.2], [26, -9.2], [26, -7.4], [54, -7.4]],
    [[-7.5, 5], [-7.5, -9.8], [7.3, -9.8], [7.3, 5]],
    [[32, 11.9], [47, 11.9], [47, 18], [32, 18]],
    [[43.2, -7], [43.2, 7.6], [44.9, 7.6], [44.9, -7]],
  ];
  /** every lamp that stands by the water lays its light across it */
  protected lightSea() {
    const wet = (x: number, z: number) => { for (let i = 0; i < 16; i++) for (const r of [4, 7.5]) { const a = (i / 16) * Math.PI * 2; if (this.world.groundAt(x + Math.cos(a) * r, z + Math.sin(a) * r, 40) === null) return true; } return false; };
    const l: SeaLight[] = [{ p: new THREE.Vector3(HERE.light.x, HERE.light.y - 0.2, HERE.light.z), c: new THREE.Color(3.4, 2.7, 1.7), on: () => Math.min(1, this.lh.light.intensity / 200) }];
    for (const x of [39.95, 44.05]) l.push({ p: new THREE.Vector3(x, GROUND_Y + 3.7, -16.2), c: new THREE.Color(1.5, 0.9, 0.42), on: () => 1 });
    const near: { d: number; q: SeaLight }[] = [];
    for (const p of this.lampPosts) { const v = (p.userData.head as THREE.Object3D).getWorldPosition(new THREE.Vector3()); const q: SeaLight = { p: v, c: new THREE.Color(1.5, 0.86, 0.4), on: () => (((p.userData.glass as THREE.Mesh).material as THREE.MeshStandardMaterial).emissiveIntensity > 0 ? 1 : 0) }; if (wet(v.x, v.z)) l.push(q); near.push({ d: Math.min(...this.pools.map((o) => Math.hypot(o[0] - v.x, o[1] - v.z))), q }); }
    this.sea.setLights(l); this.sea.setPoolLights([l[0], ...near.sort((a, b) => a.d - b.d).map((n) => n.q)]);
  }
  /** nobody who moves is in the kept shadows */
  /** boards underfoot? */ plankAt(_x: number, y: number, z: number) { return y < 0.45 || z < -12.6 || (y > 3 && y < 4); }
  /** how much space the camera takes here */ roomAt(_x: number, _y: number, _z: number) { return 1; }
  protected runWater(t: number) { animateFountain(this.fountain, t); }
  /** which posts are lit */ protected postOn(i: number, lit: number) { return i < 1 + Math.floor(lit) * 2; }
  private upThere = '';
  protected stillShadows() { for (const g of [...this.people.map((p) => p.model.group), this.diverModel?.group, this.wren.group, this.painter.group, this.cassius.group, this.brine.group, this.diver.group, ...this.signs, ...this.pickups.map((p) => p.obj)]) g?.traverse((o) => { o.castShadow = false; }); this.shadeDue = 2; }
  /** the rain stops at every roof (the 'barrier' columns mark them) */
  protected keepDry() {
    const roofs = this.world.blocks.filter((b) => b.tag === 'barrier'); if (roofs.length > 40) console.warn(`rain: ${roofs.length} roofs, 40 kept dry`);
    roofs.sort((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0)).slice(0, 40).forEach((b, i) => (this.rainMat.uniforms.uRoof.value as THREE.Vector4[])[i].set(b.x0, b.x1, b.z0, b.z1));
  }
  protected peopleOut() {
    this.rounds.forEach(({ path, n }, r) => { for (let i = 0; i < n; i++) { const at = Math.floor((i / n) * path.length), a = path[(at + path.length - 1) % path.length], b = path[at], k = (i * 0.37) % 1; this.crowd.add({ ...soul(a[0] + (b[0] - a[0]) * k, GROUND_Y, a[1] + (b[1] - a[1]) * k, 0, 100 + r * 20 + i, path), at }); } });
    this.crowd.add(soul(31.7, GROUND_Y, -25.2, 1.2, 77), soul(52.6, GROUND_Y, -29.6, -1.2, 78), soul(39.6, GROUND_Y, -36.8, 3.0, 79), soul(-9.2, GROUND_Y, 1.4, 1.9, 80), soul(37, GROUND_Y, 9.4, 2.6, 81), soul(38, GROUND_Y, 9.0, -1.2, 82));
  }
  protected buildDistricts() {
    const c: DistrictCtx = { scene: this.scene, world: this.world, Y: GROUND_Y, quality: this.quality, spots: this.spots, flames: this.flames, lampPosts: this.lampPosts,
      solid: (cx, cz, w, d, y0, y1, mat, tag) => this.solid(cx, cz, w, d, y0, y1, mat, tag) };
    this.ready = Promise.all([...this.people.map((p) => p.model.loaded), plazaCore(c, DAIS), skyline(c), studioInterior(c, this.portrait).then((d) => { this.studioDoor = d; }), studioRow(c), bureau(c, this.crowd), market(c), harbour(c), archiveSteps(c), lanternCourt(c), saltSteps(c), Promise.resolve(archway(c, -12.4, -3.7, 3.2, 0.75, 1.21, 3.2)), this.diverModel?.loaded]).catch((e) => console.warn(String(e)))
      .then(() => this.finish());
    this.peopleOut();
  }
  /** when every model has come: join them up, and put in what moves */
  protected finish() {
    return Promise.all(castleLoads).then(() => { this.mergeStatics(); this.keepDry(); this.lightSea(); this.rushDoor = new RushDoor(this.scene, GROUND_Y, this.quality); this.armadaPier = new ArmadaPier(this.scene, this.quality); this.drain = new Drain(this.scene, GROUND_Y, K.M.iron()); this.observatory = new Observatory(this.scene, this.quality); Object.assign(this.observatory.hit.userData, { kind: 'lm', id: 'observatory' }); this.pickables.push(this.observatory.hit); this.ledgerDoor = new LedgerDoor(this.scene, LEDGER.x, GROUND_Y, LEDGER.z, LEDGER.ry); Object.assign(this.ledgerDoor.hit.userData, { kind: 'lm', id: 'ledger' }); this.pickables.push(this.ledgerDoor.hit); this.stairDoor = new StairDoor(this.scene, GROUND_Y); Object.assign(this.stairDoor.hit.userData, { kind: 'lm', id: 'lantern' }); this.pickables.push(this.stairDoor.hit); this.board = new NoticeBoard(this.scene, GROUND_Y); this.foldPlate = new FoldPlate(this.scene, GROUND_Y); Object.assign(this.foldPlate.hit.userData, { kind: 'lm', id: 'fold' }); this.pickables.push(this.foldPlate.hit); this.stall = new FlowerStall(this.scene, GROUND_Y); Object.assign(this.stall.hit.userData, { kind: 'lm', id: 'stall' }); this.pickables.push(this.stall.hit); this.did = new WhatYouDid(this.scene, this.quality === 'low'); this.table = new LongTable(this.scene, GROUND_Y); Object.assign(this.table.hit.userData, { kind: 'lm', id: 'table' }); this.pickables.push(this.table.hit); Object.assign(this.rushDoor.hit.userData, { kind: 'lm', id: 'rush' }); this.pickables.push(this.rushDoor.hit); this.stillShadows(); return this.crowd.load(this.scene); });
  }

  /** Kenney Castle Kit geometry (recoloured), kit-bashed into the district: arches, a harbour parapet, rocks, banners. */
  protected placeKit() {
    const S = this.scene, Y = GROUND_Y;
    // the arch over the mouth of Lantern Lane (opening ±0.25 of its width)
    // (a brick archway: districts.ts archway, Owner Playtest Feedback #4)
    for (const dz of [-1.21, 1.21]) this.world.box(-12.4, -3.7 + dz, 3.2, 0.75, 0, Y + 3.2);
    // the Bell Without a Rope hangs in the arch; it rings before every Seam crossing (docs/core-canon.md)
    const bell = new THREE.Group(); bell.position.set(-12.4, Y + 3.55, -3.7);
    const brass = K.M.brass();
    const body = new THREE.Mesh(new THREE.LatheGeometry([[0.02, 0], [0.16, -0.02], [0.2, -0.18], [0.24, -0.42], [0.34, -0.56], [0.36, -0.6]].map(([r, y]) => new THREE.Vector2(r, y)), 12), brass);
    body.material.side = THREE.DoubleSide; bell.add(body);
    const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), K.M.iron()); clapper.position.y = -0.5; bell.add(clapper);
    bell.name = 'bell'; S.add(bell);
    this.spots.push({ id: 'bell', kind: 'lm', pos: new THREE.Vector3(-12.4, Y, -3.7), r: 1.3, label: 'The Bell Without a Rope', obj: bell });
    // a ruined doorway where the lane opens into Lantern Court (opening ±0.18 of its width)
    // (the archway itself: districts.ts lanternCourt)
    for (const dz of [-1.2, 1.2]) this.world.box(-27.5, -3.7 + dz, 1.8, 1.15, 0, Y + 4.2);
    // a low crenellated harbour parapet along the south quay, either side of the Salt Steps
    const quay: [number, number, number, number][] = [[-12, 9, -3.6, 11], [3.6, 11, 12, 9]];
    for (const [x0, z0, x1, z1] of quay) {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 1.6), ang = Math.atan2(-(z1 - z0), x1 - x0);
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n, x = x0 + (x1 - x0) * k, z = z0 + (z1 - z0) * k;
        // brick with a dressed coping, every third bay a little lower (Feedback #4: real masonry, not flat kit walls)
        const hh = i % 3 === 2 ? 0.55 : 0.75, seg = texBox(len / n + 0.02, hh, 0.55, stoneMat('Brick', 0xc0b8cc), { per: 1.6 }); seg.position.set(x, Y - 0.05 + hh / 2, z - 0.35); seg.rotation.y = ang; S.add(seg);
        const cope = texBox(len / n + 0.04, 0.1, 0.68, stoneMat('RockTrim', 0xd0c8dc), { per: 1.5, band: [0.34, 0.57] }); cope.position.set(x, Y - 0.05 + hh + 0.05, z - 0.35); cope.rotation.y = ang; S.add(cope);
        this.world.box(x, z - 0.35, 1.2, 1.2, 0, Y + 0.8);
      }
    }
    for (const [x, z] of [[-12, 9], [-3.6, 11], [3.6, 11], [12, 9]] as [number, number][]) { const pb = texBox(0.8, 1.15, 0.8, stoneMat('Brick', 0xc0b8cc), { per: 1.4 }); pb.position.set(x, Y - 0.05 + 0.575, z - 0.35); S.add(pb); const pc = texBox(0.95, 0.12, 0.95, stoneMat('RockTrim', 0xd0c8dc), { per: 1, band: [0.34, 0.57] }); pc.position.set(x, Y + 1.16, z - 0.35); S.add(pc); const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), stoneMat('RockTrim', 0xd0c8dc)); ball.position.set(x, Y + 1.42, z - 0.35); ball.castShadow = true; S.add(ball); this.world.box(x, z - 0.35, 0.7, 0.7, 0, Y + 1.1); }
    // tumbled rocks at the waterline
    const R = mulberry32(77);
    for (let i = 0; i < ISLAND.length; i++) { const [x, z] = ISLAND[i]; if (Math.abs(x) < 4 && z > 10) continue; placeCastle(S, 'rocks-large', x * 1.04, -0.55, z * 1.04, R() * 6.28, 1.8 + R() * 1.6, 1 + R() * 0.8); }
    // mourning banners on the terrace facing the plaza, and in Lantern Court
    for (const [x, z, r] of [[-13.5, -6.6, 0], [-13.5, 1.6, 0], [-13.5, 4.4, 0], [-37, -8.2, 0], [-37, 1.2, 0]] as [number, number, number][]) placeCastle(S, 'flag-banner-long', x, Y + 2.6, z, r, 1.2, 1.2, 1.2, (o) => o.traverse((m: THREE.Object3D) => { const mm = m as THREE.Mesh; if (mm.isMesh) { const c = (mm.material as THREE.MeshStandardMaterial).clone(); c.color.setHex(0xc0384a); mm.material = c; } }));
    // a half-open iron gate at the niche, and a gate across the walkway's end at the Sky Stair
    placeCastle(S, 'metal-gate', -21.0, Y, -2.75, 0.9, 1.5, 1.6, 1.5);
    placeCastle(S, 'metal-gate', 9.6, 0.5, -12.4, Math.PI / 2 + 1.1, 1.6, 1.8, 1.6);
  }

  /** Portals to worlds that wake with Lamp III: the Grotto Well (in Lantern Court) and the Iron Gate (east quay). */
  protected portalGlows: { id: string; s: THREE.Sprite; col: number }[] = [];
  /** false in the first release: the Well and the Gate stay dark, locked doors */
  futureOpen = false;
  protected buildPortals() {
    const S = this.scene, Y = GROUND_Y;
    // the Grotto Well
    const well = new THREE.Group();
    const ringG = new THREE.CylinderGeometry(1.05, 1.15, 0.9, 16, 1, true); { const u = ringG.getAttribute('uv') as THREE.BufferAttribute; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 3.6, u.getY(i) * 0.55); }
    const ring = new THREE.Mesh(ringG, stoneMat('Brick', 0xc8c0d0)); ring.position.y = 0.45; ring.material.side = THREE.DoubleSide; well.add(ring);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.13, 6, 24), stoneMat('RockTrim', 0xc8c0d4)); lip.rotation.x = Math.PI / 2; lip.position.y = 0.9; well.add(lip);
    const water = new THREE.Mesh(new THREE.CircleGeometry(1, 16), new THREE.MeshStandardMaterial({ color: 0x0a2a2a, emissive: 0x2fbfa0, emissiveIntensity: 0, roughness: 0.1 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.2; water.name = 'wellWater'; well.add(water);
    const planks = A.planks();
    for (const sx of [-1, 1]) { const post = K.box(0.14, 1.9, 0.14, planks); post.position.set(sx * 1.05, 1.0, 0); well.add(post); }
    const beam = K.box(2.3, 0.14, 0.14, planks); beam.position.y = 1.95; well.add(beam);
    const rope = K.box(0.03, 1.2, 0.03, K.M.flat(0x7a6a4a)); rope.position.set(0, 1.35, 0); well.add(rope);
    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 8), planks); bucket.position.set(0, 0.72, 0); well.add(bucket);
    well.position.set(HERE.well.x, Y, HERE.well.z); S.add(well); this.world.disc(HERE.well.x, HERE.well.z, 1.2, 0, Y + 0.9);
    const wg = new THREE.Sprite(K.M.glow(0x7fffe0, 0)); wg.scale.set(3.6, 3.6, 1); wg.position.set(HERE.well.x, Y + 0.6, HERE.well.z); S.add(wg); this.portalGlows.push({ id: 'well', s: wg, col: 0x7fffe0 });
    well.traverse((o: THREE.Object3D) => { if ((o as THREE.Mesh).isMesh) { Object.assign(o.userData, { kind: 'lm', id: 'well' }); this.pickables.push(o); } });
    this.spots.push({ id: 'well', kind: 'lm', pos: new THREE.Vector3(HERE.well.x, Y, HERE.well.z), r: 1.9, label: 'The Grotto Well', obj: well });
    // the Iron Gate: Kenney pillars and an iron gate, scaled up and rusted
    const gate = new THREE.Group(); const ig0 = HERE.irongate; gate.position.set(ig0.x, Y, ig0.z); gate.rotation.y = ig0.ry; S.add(gate);
    const rust = (o: THREE.Object3D) => o.traverse((m: THREE.Object3D) => { const mm = m as THREE.Mesh; if (mm.isMesh) { const c = (mm.material as THREE.MeshStandardMaterial).clone(); c.color.setHex(0xd09070); c.metalness = 0.5; mm.material = c; Object.assign(mm.userData, { kind: 'lm', id: 'irongate' }); this.pickables.push(mm); } });
    for (const sx of [-1.6, 1.6]) placeCastle(gate, 'wall-pillar', sx, 0, 0, 0, 0.9, 2.6, 0.9, rust);
    placeCastle(gate, 'metal-gate', 0, 0, 0, Math.PI / 2, 4.4, 4.0, 4.4, rust);
    const ig = new THREE.Sprite(K.M.glow(0xff8a4a, 0)); ig.scale.set(5, 5, 1); ig.position.set(0, 1.6, -0.6); gate.add(ig); this.portalGlows.push({ id: 'irongate', s: ig, col: 0xff8a4a });
    for (const sx of [-1.6, 1.6]) { const w = new THREE.Vector3(sx, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), ig0.ry); this.world.box(ig0.x + w.x, ig0.z + w.z, 1, 1, 0, Y + 3.4); }
    this.spots.push({ id: 'rush', kind: 'lm', pos: new THREE.Vector3(RUSH_DOOR.x + Math.sin(RUSH_DOOR.ry) * 1.3, RUSH_DOOR.y, RUSH_DOOR.z + Math.cos(RUSH_DOOR.ry) * 1.3), r: 2, label: 'The Rush' });
    this.spots.push({ id: 'observatory', kind: 'lm', pos: new THREE.Vector3(OBSERVATORY.x + 1.2, OBSERVATORY.y, OBSERVATORY.z + 0.2), r: 1.7, label: 'The Observatory' }); this.spots.push({ id: 'ledger', kind: 'lm', pos: new THREE.Vector3(LEDGER.x + Math.sin(LEDGER.ry), Y, LEDGER.z + Math.cos(LEDGER.ry)), r: 1.2, label: 'A cupboard' }); this.spots.push({ id: 'lantern', kind: 'lm', pos: new THREE.Vector3(STAIR.x + Math.sin(STAIR.ry), Y, STAIR.z + Math.cos(STAIR.ry)), r: 1.3, label: 'The Lantern Stair' }); this.spots.push({ id: 'table', kind: 'lm', pos: new THREE.Vector3(TABLE.x, Y, TABLE.z), r: 2.6, label: 'The long table' });
    this.spots.push({ id: 'stall', kind: 'lm', pos: new THREE.Vector3(STALL.x + Math.sin(STALL.face) * 2, Y, STALL.z + Math.cos(STALL.face) * 2), r: 1.4, label: 'Mr. Gallow, flowers' }); this.spots.push({ id: 'heron', kind: 'lm', pos: new THREE.Vector3(HERON.x, Y, HERON.z), r: 1.5, label: 'The old heron' });
    this.spots.push({ id: 'fold', kind: 'lm', pos: new THREE.Vector3(FOLD.x, Y, FOLD.z), r: 1.3, label: 'The founders’ plate' });
    this.spots.push({ id: 'paper', kind: 'lm', pos: new THREE.Vector3(PAPER.x + Math.sin(PAPER.face) * 1.1, Y, PAPER.z + Math.cos(PAPER.face) * 1.1), r: 1.5, label: 'The Evening Tide' });
    this.spots.push({ id: 'drain', kind: 'lm', pos: new THREE.Vector3(HERE.drain.x + 0.6, Y, HERE.drain.z), r: 1.6, label: 'The Drain' });
    this.spots.push({ id: 'pier', kind: 'lm', pos: new THREE.Vector3(ARMADA_PIER.x + Math.cos(ARMADA_PIER.ry) * 0.5, ARMADA_PIER.y, ARMADA_PIER.z - Math.sin(ARMADA_PIER.ry) * 0.5), r: 1.7, label: 'The Armada Pier' });
    this.spots.push({ id: 'irongate', kind: 'lm', pos: new THREE.Vector3(ig0.sx, Y, ig0.sz), r: 1.8, label: 'The Iron Gate' });
  }
  protected board: NoticeBoard | null = null; protected stall: FlowerStall | null = null; protected stallBox = false; protected rushDoor: RushDoor | null = null; protected armadaPier: ArmadaPier | null = null; protected drain: Drain | null = null; protected observatory: Observatory | null = null; protected ledgerDoor: LedgerDoor | null = null; protected stairDoor: StairDoor | null = null; protected did: WhatYouDid | null = null; protected foldPlate: FoldPlate | null = null; table: LongTable | null = null; stairOpen = false; save: Save | null = null; supper = false; protected home = new Map<string, THREE.Vector3>(); protected tableBox: Block[] = []; protected tableOut = false;
  /** the long table is out: something to walk round */
  setTable(on: boolean) { this.tableOut = on; if (!this.tableBox.length) this.tableBox = [this.world.box(TABLE.x, TABLE.z, 6.7, 2.4, -90, -89), this.world.box(TABLE.x, TABLE.z, 7.9, 0.6, -90, -89)]; for (const b of this.tableBox) { b.y0 = on ? GROUND_Y : -90; b.y1 = on ? GROUND_Y + 0.95 : -89; } }
  /** everybody sits down, or goes home again */
  /** an evening with somebody (eveningStage.ts): they stand or sit where it says, and nowhere else */
  eve: { who: string; def: StageDef; cam: [number, number, number]; look: [number, number, number] } | null = null;
  /** the Dark Hour: how far out the light is, how far out the sea is, and how long since it went */
  dark = { out: false, away: false, k: 0, sea: 0, since: 0 }; street: DrownedStreet | null = null; protected lampAt = new THREE.Vector3();
  darkStart() { if (this.street) return; this.street = new DrownedStreet((k, c) => stoneMat(k as 'Brick', c)); this.street.group.position.z = HERE.gate.z - 21.6; this.scene.add(this.street.group); this.lampAt.copy(this.lh.light.position); }
  /** once it's a minute every night: Mara, up to her ankles on the seventh step, waiting for nine */
  protected maraHere: PersonModel | null = null;
  protected maraWaits(dt: number, talking: boolean, px: number, pz: number) {
    if (!this.maraHere) { if (!this.save?.odyssey.flags.darkKept) return; const m = this.maraHere = new PersonModel(LOOKS.mara, 'mara'); m.group.position.set(HERE.mara.x, HERE.mara.y, HERE.mara.z); this.scene.add(m.group); this.spots.push({ id: 'mara', kind: 'npc', pos: m.group.position, r: 1.6, label: 'Mara Vey', obj: m.group }); m.loaded.then(() => { m.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) Object.assign(o.userData, { kind: 'npc', id: 'mara' }); }); if (m.hitBox) this.pickables.push(m.hitBox); }).catch(() => { /* she's under */ }); }
    const m = this.maraHere, d = Math.hypot(px - m.group.position.x, pz - m.group.position.z); m.group.visible = m.ready && !this.eve; const w = d < 6 ? Math.atan2(px - m.group.position.x, pz - m.group.position.z) : 0.15; m.group.rotation.y += Math.atan2(Math.sin(w - m.group.rotation.y), Math.cos(w - m.group.rotation.y)) * Math.min(1, dt * 3); if (m.group.visible) m.update(dt, talking);
  }
  /** the room behind the shelves: there while you're in it */
  waiting: WaitingRoom | null = null; protected inRoom = false; somebody = true;
  waitStart() { if (!this.waiting) { this.waiting = new WaitingRoom(); this.scene.add(this.waiting.group); this.lampAt.copy(this.lh.light.position); } this.waiting.group.visible = this.inRoom = this.somebody = true; }
  waitEnd() { if (!this.inRoom) return; this.inRoom = false; this.waiting!.group.visible = false; this.lh.light.position.copy(this.lampAt); }
  darkEnd() { Object.assign(this.dark, { out: false, away: false, k: 0, sea: 0, since: 0 }); if (this.street) { this.street.group.visible = false; this.lh.light.position.copy(this.lampAt); } }
  evening(e: { who: Who; def: StageDef } | null) {
    const f = { wren: this.wren, cassius: this.cassius }, U = this.rainMat.uniforms.uRoof.value as THREE.Vector4[];
    this.crowd.hush = e ? { x: e.def.me[0], z: e.def.me[2], r: 15 } : null;
    if (!e) { if (this.eve) { const h = this.home.get('eve'); if (h) f[this.eve.who as Who].group.position.copy(h); this.home.delete('eve'); if (this.eveRoof) U[39].copy(this.eveRoof); this.eveRoof = null; } this.eve = null; return; }
    const g = f[e.who].group; this.home.set('eve', g.position.clone()); g.position.set(e.def.them[0], GROUND_Y, e.def.them[2]); if (e.def.dry) { this.eveRoof = U[39].clone(); U[39].set(...e.def.dry); }
    this.eve = { ...e, cam: e.def.cam, look: e.def.look };
  }
  evePlace() { const e = this.eve; if (!e) return; (e.who === 'wren' ? this.wren : this.cassius).group.position.set(e.def.them[0], GROUND_Y, e.def.them[2]); }
  protected eveRoof: THREE.Vector4 | null = null;
  seat(on: boolean, who: string[]) { this.supper = on; if (this.table) this.table.full = on; for (const [f, id] of [[this.wren, 'wren'], [this.cassius, 'cassius'], [this.painter, 'painter'], [this.brine, 'brine']] as [K.Figure, string][]) { const p = f.group.position; if (!on) { const h = this.home.get(id); if (h) p.copy(h); continue; } if (!who.includes(id)) continue; if (!this.home.has(id)) this.home.set(id, p.clone()); const [x, z] = LongTable.SEATS[id]; p.set(TABLE.x + x, GROUND_Y, TABLE.z + z); } if (!on) this.home.clear(); } ledgerOpen = false; drainOpen = false; calm = false;
  /** portals glow once their lamp is lit */
  protected portalsOpen(lit: number, t: number) {
    const open = lit >= 3 && this.futureOpen;
    for (const g of this.portalGlows) (g.s.material as THREE.SpriteMaterial).opacity = open ? 0.55 + 0.2 * Math.sin(t * 1.3 + (g.id === 'well' ? 0 : 2)) : 0;
    const w = this.scene.getObjectByName('wellWater') as THREE.Mesh | undefined; if (w) (w.material as THREE.MeshStandardMaterial).emissiveIntensity = open ? 0.8 + 0.3 * Math.sin(t * 0.9) : 0.05;
  }

  protected placeSkyStair(open: boolean) {
    if (this.skyStair) this.scene.remove(this.skyStair);
    this.skyStair = K.skyStair(open); this.skyStair.position.set(HERE.sky.x, GROUND_Y, HERE.sky.z); this.scene.add(this.skyStair);
    if (!this.stairSteps.length) {
      this.world.box(HERE.sky.x, HERE.sky.z, 0.9, 0.9, 0, 26);
      for (let i = 0; i < 34; i++) { const a = i * 0.42, top = GROUND_Y + 0.3 + i * 0.36 + 0.11; this.stairSteps.push(this.world.box(HERE.sky.x + Math.cos(a) * 1.3, HERE.sky.z + Math.sin(a) * 1.3, 0.85, 0.85, top - 0.22, top, 'stair')); }
    }
  }
  protected placeStairKey() {
    const i = 30, a = i * 0.42, top = GROUND_Y + 0.3 + i * 0.36 + 0.11;
    const k = this.pickups.find((p) => p.id === 'k7')!;
    k.pos.set(HERE.sky.x + Math.cos(a) * 1.3, top, HERE.sky.z + Math.sin(a) * 1.3); k.obj.position.set(k.pos.x, top + 0.9, k.pos.z);
  }

  protected buildRain() {
    const n = this.quality === 'low' ? 700 : this.quality === 'high' ? 2400 : 1400;
    const pos = new Float32Array(n * 6), R = mulberry32(99);
    for (let i = 0; i < n; i++) { const x = (R() - 0.5) * 50, y = R() * 30, z = (R() - 0.5) * 50; pos.set([x, y, z, x - 0.05, y - 0.8, z + 0.02], i * 6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rainMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uT: { value: 0 }, uC: { value: new THREE.Vector3() }, uRoof: { value: Array.from({ length: 40 }, () => new THREE.Vector4(0, 0, 0, 0)) } },
      vertexShader: `uniform float uT; uniform vec3 uC; uniform vec4 uRoof[40]; varying float vA;
        void main(){ vec3 p = position; p.y = mod(p.y - uT * 24.0, 30.0) - 4.0; p.x = mod(p.x - uC.x + 25.0, 50.0) - 25.0 + uC.x; p.z = mod(p.z - uC.z + 25.0, 50.0) - 25.0 + uC.z;
        float d = length(p.xz - uC.xz); vA = clamp(1.0 - d / 22.0, 0.0, 1.0) * clamp(d / 1.5, 0.0, 1.0);
        for (int i = 0; i < 40; i++) { vec4 r = uRoof[i]; if (p.x > r.x && p.x < r.y && p.z > r.z && p.z < r.w) vA = 0.0; } // no rain under a roof
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
      fragmentShader: `varying float vA; void main(){ gl_FragColor = vec4(0.7, 0.7, 0.88, 0.24 * vA); }`,
    });
    const rain = new THREE.LineSegments(g, this.rainMat); rain.frustumCulled = false; this.scene.add(rain);
  }

  setLamps(lit: number) {
    if (this.lampsShown === lit) return;
    this.shadeDue = 2;
    this.lampsShown = lit;
    this.lh.lampMat.forEach((m, i) => { m.emissiveIntensity = i < Math.floor(lit) ? 2.4 : i === 13 ? 0.15 : 0; m.emissive.setHex(i === 13 ? 0xff5a6a : 0xfff1c8); });
    this.lampPosts.forEach((p, i) => {
      const on = this.postOn(i, lit);
      const gm = (p.userData.glass as THREE.Mesh).material as THREE.MeshStandardMaterial;
      gm.emissive.setHex(on ? 0xffb060 : 0x000000); gm.emissiveIntensity = on ? 1.6 : 0; gm.color.setHex(on ? 0xffe0a0 : 0x2a2030);
      let gl = p.userData.glow as THREE.Sprite | null; if (on && !gl) { gl = new THREE.Sprite(K.M.glow(0xffb060, 0.75)); gl.scale.set(2.4, 2.4, 1); gl.position.copy((p.userData.head as THREE.Object3D).position); p.add(gl); p.userData.glow = gl; }
      if (gl) gl.visible = on;
      const L = p.userData.light as THREE.PointLight | undefined; if (L) L.intensity = on ? 10 : 0; // created at build: adding lights at runtime recompiles every shader (docs/research/threejs-art-performance.md)
    });
    this.hemi.color.setHex(lit >= 1 ? 0x7a6aa8 : 0x6a5a9a);
    for (const d of this.dimPanes) { const on = Math.floor(lit) >= d.at; if (on !== d.on) { d.on = on; d.pane.material = K.M.glass(on, d.seed); } }
    const open = lit >= 1;
    if (open !== this.skyStairOpen) { this.skyStairOpen = open; this.placeSkyStair(open); }
  }

  pick(cx: number, cy: number): { kind: 'npc' | 'lm' | 'ground'; id?: string; point?: THREE.Vector3 } | null {
    const v = new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
    const rc = new THREE.Raycaster(); rc.setFromCamera(v, this.camera);
    for (const h of rc.intersectObjects(this.pickables, false)) {
      if (h.distance < 1.5) continue; // whatever the camera is practically inside (a gate behind you) can't be what you meant
      const u = h.object.userData as { kind?: string; id?: string };
      if (u.kind === 'npc' || u.kind === 'lm') return { kind: u.kind, id: u.id };
      if (u.kind === 'ground') return { kind: 'ground', point: h.point };
    }
    return null;
  }
  project(p: THREE.Vector3): { x: number; y: number; vis: boolean } {
    const q = p.clone().project(this.camera), V = this.D.V;
    return { x: (q.x * 0.5 + 0.5) * V.w, y: (-q.y * 0.5 + 0.5) * V.h, vis: q.z < 1 && q.z > -1 };
  }
  /** landing dust: soft puffs at the Diver's feet */
  puff(x: number, y: number, z: number, n: number) {
    for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.softTex('glow'), color: 0xb8b0c8, transparent: true, opacity: 0.5, depthWrite: false })); s.scale.setScalar(0.3); s.position.set(x, y + 0.08, z); const a = (i / n) * Math.PI * 2; this.scene.add(s); this.dust.push({ s, v: new THREE.Vector3(Math.cos(a) * 1.6, 0.4, Math.sin(a) * 1.6), t: 0.6 }); }
  }
  /** a night that hasn't got light yet; and whether the Diver is sitting down */ nightK = 1; sitting = false;
  protected bellSwing = 0;
  ringBell() { this.bellSwing = 1; }
  hidePickup(id: string) { const p = this.pickups.find((q) => q.id === id); if (p) p.obj.visible = false; }

  render(o: { pace?: number; doors?: number; grey?: boolean; camMode?: 'talk' | 'kindle' | 'lamp' | 'wardrobe' | 'supper'; talkWho?: string; t: number; dt: number; lit: number; px: number; py: number; pz: number; heading: number; walk: number; moving: boolean; air: boolean; look: THREE.Vector3 | null; camHigh: number; cam: [number, number, number]; camLook?: [number, number, number]; flash: number; noteRead: boolean; readNotes: Set<string>; npcs: { wren: boolean; painter: boolean; cassius: boolean } }) {
    const aspect = sizeGL(this.quality);
    if (this.camera.aspect !== aspect) { this.camera.aspect = aspect; this.camera.updateProjectionMatrix(); }
    const t = o.t, dt = o.dt;
    const dk = this.dark; if (this.street) { dk.k = Math.max(0, Math.min(1, dk.k + (dk.out ? dt * 1.6 : -dt * 0.9))); dk.sea = Math.max(0, Math.min(1, dk.sea + (dk.away ? dt / 9 : -dt / 5))); dk.since = dk.sea > 0.55 ? dk.since + dt : 0; } this.setLamps(dk.k > 0.5 ? 0 : o.lit);
    const doors = o.doors ?? o.lit; this.portalsOpen(doors, o.t); this.rushDoor?.update(o.t, dt, doors >= 5, this.renderer.domElement.height, this.calm); this.armadaPier?.update(o.t, doors >= 8, this.calm); this.observatory?.update(dt, o.t, doors >= 10, this.calm); this.ledgerDoor?.update(o.t, this.ledgerOpen, this.calm); this.stairDoor?.update(o.t, this.stairOpen, this.calm, !!this.save?.odyssey.flags.keeperHat); this.board?.update((this.save?.loops ?? 0) > 0, () => this.world.box(PAPER.x, PAPER.z, 1.6, 0.6, 0, GROUND_Y + 2.2)); if (this.foldPlate) this.foldPlate.group.visible = (this.save?.loops ?? 0) > 0; if (this.stall && this.save) { const on = !!this.save.odyssey.flags.gallowHome; this.stall.update(on, o.t, this.calm, o.talkWho === 'gallow'); if (on && !this.stallBox) { this.stallBox = true; this.world.box(STALL.x, STALL.z, 2.5, 2.5, 0, GROUND_Y + 2.2); } } if (this.did && this.save) { this.did.set(this.save.refraction.eras.festival ?? ''); this.did.update(o.t, this.calm); } if (this.table && this.save) { this.table.on = this.tableOut; this.table.update(dt, o.t, this.save, this.calm, o.talkWho); } if (this.drain) { this.drain.open = this.drainOpen; this.drain.update(dt, this.calm ? 0 : o.t); }
    const steady = o.lit >= 1 ? 1 : (Math.sin(t * 5.3) * Math.sin(t * 1.7 + 1) > -0.2 ? 1 : 0.2);
    this.lh.beam.rotation.y = t * (Math.PI * 2 / 12);
    ((this.lh.beam.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (0.16 + Math.min(1, o.lit / 6) * 0.24) * steady;
    this.lh.light.intensity = (90 + o.lit * 50) * steady;
    (this.lh.lantern.material as THREE.MeshStandardMaterial).emissiveIntensity = (0.45 + o.lit * 0.18) * steady;
    const lamp = 1 - dk.k; this.lh.beam.visible = lamp > 0.02; if (dk.k > 0) { ((this.lh.beam.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity *= lamp; this.lh.light.intensity *= lamp; (this.lh.lantern.material as THREE.MeshStandardMaterial).emissiveIntensity *= lamp; }
    if (this.street) { if (dk.sea > 0 && dk.k > 0.5) this.street.update(dk.sea, dk.since, dt, o.talkWho ?? '', this.lh.light, this.lh.group.position); else { this.street.group.visible = dk.sea > 0; this.lh.light.position.copy(this.lampAt); } }
    if (this.inRoom) this.waiting!.update(t, this.lh.light, this.lh.group.position, this.somebody);
    const halo = this.lh.group.getObjectByName('halo') as THREE.Sprite; (halo.material as THREE.SpriteMaterial).opacity = (0.55 + Math.min(0.4, o.lit * 0.1)) * steady * lamp;
    if (o.camMode === 'lamp') { this.lh.light.intensity *= 0.05; const g = this.lh.lantern.material as THREE.MeshStandardMaterial; g.emissiveIntensity = Math.min(g.emissiveIntensity, 0.35); this.lh.beam.visible = false; (halo.material as THREE.SpriteMaterial).opacity *= 0.22; } // close to, it isn't a glare: it's a room with fourteen lamps in it
    const vane = this.lh.group.getObjectByName('vane'); if (vane) vane.rotation.y = Math.sin(t * 0.3) * 0.8;
    const ba = this.lh.beam.rotation.y, bd = 9 + Math.abs(Math.sin(t * 0.21)) * 6;
    this.beamPool.position.set(HERE.light.x + Math.cos(ba) * bd, GROUND_Y + 0.04, HERE.light.z + Math.abs(Math.sin(ba)) * bd); this.beamPool.scale.setScalar(4.5);
    (this.beamPool.material as THREE.MeshBasicMaterial).opacity = 0.18 * lamp * steady * (0.5 + Math.min(1, o.lit / 4) * 0.5);
    this.hemi.intensity = 0.95 * this.nightK + o.flash * 2.5; this.moon.intensity = 0.6 * this.nightK + o.flash * 1.6;
    this.signs.forEach((sg, i) => { const sw = sg.userData.swing as THREE.Object3D; sw.rotation.x = Math.sin(t * 1.3 + i) * 0.12 + Math.sin(t * 3.1 + i) * 0.03; });
    this.flames.forEach((f, i) => { const k = 0.75 + 0.25 * Math.sin(t * 11 + i * 2.3) * Math.sin(t * 7.3 + i); f.scale.set(0.22 * k, 0.36 * k, 1); (f.material as THREE.SpriteMaterial).opacity = 0.7 + 0.3 * k; });
    this.swayT.value = t;
    this.mist.forEach((m) => { const mp = (m.material as THREE.MeshBasicMaterial).map!; mp.offset.x += (m.userData.speed as number) * dt; });
    const portal = this.gate.userData.portal as THREE.Mesh, ptex = (portal.material as THREE.MeshBasicMaterial).map!; ptex.center.set(0.5, 0.5); ptex.rotation = t * 0.2; portal.visible = dk.k < 0.5;
    this.sea.mesh.position.y = HERE.sea + Math.sin(t * 0.6) * 0.05 - THREE.MathUtils.smoothstep(dk.sea, 0, 1) * 13.4; this.sea.update(t, o.flash); this.sky.update(t, o.flash, this.camPos);
    const ng = this.scene.getObjectByName('note')!.getObjectByName('glow') as THREE.Sprite; ng.visible = !o.noteRead; (ng.material as THREE.SpriteMaterial).opacity = 0.35 + 0.25 * Math.sin(t * 3);
    for (const n of NOTES) { const g = this.scene.getObjectByName(n.id)?.getObjectByName('glow'); if (g) g.visible = !o.readNotes.has(n.id); }
    this.runWater(t);
    const bell = this.scene.getObjectByName('bell'); if (bell) { this.bellSwing = Math.max(0, this.bellSwing - dt * 0.25); bell.rotation.z = Math.sin(t * 5.5) * 0.5 * this.bellSwing + Math.sin(t * 0.7) * 0.02; }
    for (const p of this.pickups) if (p.obj.visible) { for (const c of p.obj.children) c.visible = Math.hypot(p.pos.x - o.px, p.pos.z - o.pz) < 45 && !this.eve; p.obj.rotation.y = t * 1.6; p.obj.position.y = p.pos.y + 0.9 + Math.sin(t * 2 + p.pos.x) * 0.08; }
    const m4 = new THREE.Matrix4();
    this.rippleState.forEach((r, i) => {
      r.t += dt * 1.4;
      if (r.t > 1) { r.t = 0; const p = this.pools[i % this.pools.length]; const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * 0.85; r.x = p[0] + Math.cos(a) * d * p[2] * 0.7; r.z = p[1] + Math.sin(a) * d * p[3] * 0.7; }
      const sc = 0.1 + r.t * 0.7; m4.makeScale(sc, 1, sc).setPosition(r.x, GROUND_Y + 0.05, r.z); this.ripples.setMatrixAt(i, m4);
    });
    this.ripples.instanceMatrix.needsUpdate = true;
    for (const d of this.dust) { d.t -= dt; d.s.position.addScaledVector(d.v, dt); d.v.multiplyScalar(1 - dt * 3); d.s.scale.setScalar(0.3 + (0.6 - d.t) * 1.2); (d.s.material as THREE.SpriteMaterial).opacity = Math.max(0, d.t) * 0.8; if (d.t <= 0) this.scene.remove(d.s); }
    this.dust = this.dust.filter((d) => d.t > 0);
    const me = new THREE.Vector3(o.px, o.py, o.pz);
    const lookAt = (f: K.Figure, base: number) => { const p = f.group.position; if (this.supper) { const id = f === this.wren ? 'wren' : f === this.cassius ? 'cassius' : f === this.painter ? 'painter' : 'brine'; f.group.rotation.y = LongTable.SEATS[id][2]; return; } const d = Math.hypot(me.x - p.x, me.z - p.z); const id = f === this.wren ? 'wren' : f === this.cassius ? 'cassius' : f === this.painter ? 'painter' : 'brine', want = d < 2.8 || (f === this.wren && this.beckoning) || (o.camMode === 'talk' && o.talkWho === id) ? Math.atan2(me.x - p.x, me.z - p.z) : base; f.group.rotation.y += (((want - f.group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 3); };
    for (const [f, base, i] of [[this.wren, HERE.wren.face, 0], [this.painter, HERE.painter.face, 1], [this.cassius, HERE.cass.face, 2], [this.brine, HERE.brine.face, 3]] as [K.Figure, number, number][]) { f.parts.coat.scale.y = 1 + Math.sin(t * 1.4 + i) * 0.012; f.parts.head.rotation.z = Math.sin(t * 0.7 + i) * 0.05; f.parts.armL.rotation.x = Math.sin(t * 1.1 + i) * 0.05; lookAt(f, base); }
    this.wren.group.visible = o.npcs.wren; this.painter.group.visible = o.npcs.painter; this.cassius.group.visible = o.npcs.cassius;
    this.maraWaits(dt, o.talkWho === 'mara', o.px, o.pz);
    for (const p of this.people) { const f = p.fig().group, g = p.model.group; if (!p.model.ready) continue; g.visible = f.visible && (o.camMode === 'talk' || o.camMode === 'supper' || this.eve?.who === p.id || this.inView(f.position, 1.6)); const ev = this.eve?.who === p.id ? this.eve.def : null; g.position.set(f.position.x, ev ? ev.them[1] - (ev.sit ? 0.52 : 0) : this.floorOf(f.position.x, f.position.z) - (this.supper ? 0.46 : 0), f.position.z); g.rotation.y = ev ? ev.them[3] : f.rotation.y; if (g.visible) p.model.update(dt, (o.camMode === 'talk' || o.camMode === 'supper' || !!this.eve) && o.talkWho === p.id); }
    if (this.wren.parts.lantern) { this.wren.parts.lantern.rotation.z = Math.sin(t * 1.6) * 0.12; const k = 0.8 + 0.2 * Math.sin(t * 13) * Math.sin(t * 7); this.wren.parts.flame!.scale.set(0.9 * k, 0.9 * k, 1); }
    const dv = this.diver;
    dv.group.position.set(o.px, o.py + this.feetOf(dv.group), o.pz); dv.group.rotation.y = o.heading;
    const sp = Math.hypot(o.px - this.lastP.x, o.pz - this.lastP.z) / Math.max(1e-3, dt); this.lastP.set(o.px, o.py, o.pz);
    this.speed += (Math.min(8, sp) - this.speed) * Math.min(1, dt * 8);
    if (this.diverModel?.ready) { const g = this.diverModel.group; g.position.set(o.px, o.py, o.pz); g.rotation.y = o.heading; this.diverModel.update(dt, { moving: o.moving && !o.air, speed: o.moving ? o.pace ?? Math.max(this.speed, 1.2) : 0, air: o.air, talking: o.camMode === 'talk', sitting: this.sitting }); }
    const sw = o.moving && !o.air ? Math.sin(o.walk) * 0.6 : 0;
    dv.parts.legL.rotation.x = o.air ? -0.5 : sw; dv.parts.legR.rotation.x = o.air ? 0.3 : -sw; dv.parts.armL.rotation.x = o.air ? -1.1 : -sw * 0.7; dv.parts.armR.rotation.x = o.air ? -1.1 : sw * 0.7;
    dv.parts.body.position.y = o.moving && !o.air ? Math.abs(Math.cos(o.walk)) * 0.05 : Math.sin(t * 1.6) * 0.01;
    dv.parts.fish.position.set(Math.sin(t * 0.9) * 0.05, Math.sin(t * 1.7) * 0.03 + (o.air ? 0.05 : 0), 0); dv.parts.fish.rotation.y = Math.PI / 2 + Math.sin(t * 0.9) * 0.4;
    // camera: the player's orbit camera, unless a scene frames the shot; pulled in so walls never hide you
    let want = new THREE.Vector3(...o.cam);
    const look = o.look ? o.look.clone() : o.camLook ? new THREE.Vector3(...o.camLook) : new THREE.Vector3(o.px, o.py + 1.5, o.pz);
    if (o.camHigh > 0) { want.lerp(new THREE.Vector3(o.px * 0.5, 22, o.pz + 34), o.camHigh); look.lerp(new THREE.Vector3(...HERE.high), o.camHigh); }
    if (o.camMode === 'talk' && o.look) { const q = this.talkSpot(o.look, o.talkWho ?? '', o.px, o.py, o.pz); want.set(...q.cam); look.set(...q.look); }
    // the Wardrobe: face to face with the Diver, who stands left of the card; walls pull the camera in
    if (o.camMode === 'wardrobe') {
      const f = new THREE.Vector3(Math.sin(o.heading), 0, Math.cos(o.heading)), side = new THREE.Vector3(f.z, 0, -f.x); let d = 3.6;
      for (let k = 1.2; k < 3.6; k += 0.2) if (this.world.blocked(o.px + f.x * k, o.pz + f.z * k, o.py + 0.3, undefined, 'barrier')) { d = Math.max(1.4, k - 0.4); break; }
      want = new THREE.Vector3(o.px + f.x * d, o.py + 1.35, o.pz + f.z * d); look.set(o.px, o.py + 1.0, o.pz).addScaledVector(side, 0.27 * d);
    }
    if (o.camMode === 'supper') { const a = this.calm ? 0 : Math.sin(t * 0.09) * 0.7; want = new THREE.Vector3(TABLE.x + 0.3 + a, GROUND_Y + 2.3, TABLE.z + 4.6); look.set(TABLE.x + 0.1, GROUND_Y + 0.5, TABLE.z - 0.3); }
    if (this.eve) { want = new THREE.Vector3(...this.eve.cam); look.set(...this.eve.look); }
    if (o.camMode === 'kindle') want = new THREE.Vector3(...HERE.kindle);
    if (o.camMode === 'lamp') { const a = 2.2 + t * 0.05; const L = HERE.light; want = new THREE.Vector3(L.x + Math.sin(a) * 9.5, L.y + 2.3, L.z + Math.cos(a) * 9.5); look.set(L.x - 1.5 + Math.cos(a) * 2, L.y, L.z - Math.sin(a) * 2); }
    if (o.camMode !== 'talk') { this.talkFor = ''; this.crowd.talk = null; }
    const mine = !o.camMode && !this.eve && o.camHigh <= 0; // the player's own camera: already kept out of the walls (own/follow.ts)
    // never inside the Tide Gate's light, when you stand on the Salt Steps with your back to it
    if (mine && this.gateLight && o.pz < this.gateLight - 0.4 && want.z > this.gateLight && Math.abs(want.x) < 5) want.lerp(new THREE.Vector3(o.px, o.py + 1.5, o.pz), Math.min(1, (want.z - this.gateLight) / (want.z - o.pz)));
    this.mineFor = mine ? this.mineFor + dt : 0;
    const up = o.camMode === 'lamp' ? 'lamp' : ''; if (up !== this.upThere) { this.upThere = up; this.camPos.set(0, 0, 0); } // up the tower and down again: cut, don't fly through the stairs
    if (this.camPos.lengthSq() === 0 || (o.camHigh <= 0 && Math.hypot(o.px - this.camFor.x, o.pz - this.camFor.z) > 6)) { // the first frame, or the Diver was carried far away: cut, don't fly through the walls
      this.camPos.copy(want); this.camLook.copy(look); this.mineFor = mine ? 9 : 0; }
    this.camFor.set(o.px, o.py, o.pz);
    if (mine && this.mineFor > 0.6) { this.camPos.copy(want); this.camLook.copy(look); } // no lag: the smoothing is all in how he moves
    else { const kp = mine ? 6 + this.mineFor * 30 : o.camMode === 'talk' ? 6 : 3; this.camPos.lerp(want, 1 - Math.exp(-dt * kp)); this.camLook.lerp(look, 1 - Math.exp(-dt * (kp + 1))); }
    const fov = o.camMode === 'talk' ? 44 : FOV; if (Math.abs(this.camera.fov - fov) > 0.05) { this.camera.fov += (fov - this.camera.fov) * (1 - Math.exp(-dt * 6)); this.camera.updateProjectionMatrix(); }
    this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook); meltFor(this.camera, o.px, o.py + 1.1, o.pz, mine);
    // never look out from inside the Diver: when walls pull the camera right in, the Diver steps out of the shot
    if (this.diverModel?.ready) this.diverModel.group.visible = this.camPos.distanceTo(new THREE.Vector3(o.px, o.py + 1.5, o.pz)) > (o.camMode ? 0.6 : 0.8);
    this.crowd.update(dt, o.px, o.pz, this.camera, (x, z) => { const y = this.floorOf(x, z); return !this.world.blocked(x, z, y) && this.world.groundAt(x, z, y + 0.3) !== null; }, this.footShade(o.px, o.py, o.pz));
    this.rainMat.uniforms.uT.value = t; this.rainMat.uniforms.uC.value.copy(this.camPos);
    const sm = this.renderer.shadowMap; sm.autoUpdate = false; { const k = this.shadeDue > 0 ? 99 : [1, 0.75, 0.5][common.ease] * (this.quality === 'high' ? 1.5 : this.quality === 'low' ? 0.8 : 1); for (const q of this.smalls) q.m.visible = q.c.distanceTo(this.camPos) < q.far * k; } if (this.shadeDue > 0) { this.shadeDue--; sm.needsUpdate = true; }
    this.renderer.render(this.scene, this.camera); if (o.grey) greyPass(this.scene, this.camera, [...this.people.map((p) => p.model.group), this.diverModel?.group, this.lh.beam]); sm.autoUpdate = true; // (the renderer is shared: the other worlds redraw theirs)
  }
  /** the city's shadows are drawn once and kept (nothing in it moves); whoever walks has a soft shade underfoot instead */
  protected shadeDue = 0;
  protected footShade(x: number, y: number, z: number) {
    const l = this.people.filter((p) => p.model.ready && p.model.group.visible).map((p) => ({ x: p.model.group.position.x, y: p.model.group.position.y, z: p.model.group.position.z, r: 1.3 })), g = this.world.groundAt(x, z, y + 0.1);
    if (g !== null && y - g < 6) l.push({ x, y: g, z, r: 1.35 / (1 + (y - g) * 0.5) }); return l;
  }
  /** near enough and in front of the camera (last frame's): people outside it are neither posed nor drawn */
  protected inView(p: THREE.Vector3, r: number) { const c = this.camera, d = p.clone().sub(c.position), k = d.length(); if (k < 5) return true; if (k > 70) return false; c.getWorldDirection(this.fwd); return d.dot(this.fwd) > k * 0.45 - r; }
  protected fwd = new THREE.Vector3(); protected mineFor = 0; /** how far south the Tide Gate's light begins */ protected gateLight = 17.4;
  protected talkFor = ''; protected talkAt!: Shot;
  /** where a conversation is filmed from (own/twoshot.ts), chosen once per talk; whoever's in the way of it leaves */
  protected talkSpot(them: THREE.Vector3, who: string, px: number, py: number, pz: number): Shot {
    const key = `${who}|${px.toFixed(1)}|${pz.toFixed(1)}`; if (this.talkFor === key) return this.talkAt; this.talkFor = key;
    const skip = new Set<THREE.Object3D>(); for (const g of [...this.people.map((p) => p.model.group), this.wren.group, this.painter.group, this.cassius.group, this.brine.group, this.diver.group, this.diverModel?.group, this.crowd.mesh, this.crowd.far, this.crowd.dots]) g?.traverse((c) => skip.add(c));
    const solid: THREE.Object3D[] = []; this.scene.traverseVisible((c) => { const m = c as THREE.Mesh; if (m.isMesh && !skip.has(c) && !(m.material as THREE.Material).transparent && (m.material as THREE.Material).visible !== false) solid.push(c); });
    const rc = new THREE.Raycaster(), a = new THREE.Vector3(), d = new THREE.Vector3(), seen = (p: [number, number, number], q: [number, number, number]) => { a.set(...p); d.set(...q).sub(a); const l = d.length(); rc.set(a, d.normalize()); rc.near = 0; rc.far = l - 0.3; return rc.intersectObjects(solid, false).length === 0; };
    const tall = LOOKS[who === 'cassius' ? 'cass' : who]?.scale; this.talkAt = twoShot(this.world, [px, py, pz], [them.x, them.y, them.z], 1.66 * (tall ?? 1), seen);
    this.crowd.talk = { cam: this.talkAt.cam, me: [px, py, pz], them: [them.x, them.y, them.z] }; return this.talkAt;
  }
  /** the direction nearest `h` with three and a half clear, level metres in front: where the Wardrobe's camera can stand */
  clearHeading(px: number, py: number, pz: number, h: number): number {
    for (let i = 0; i < 24; i++) {
      const a = h + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12); let ok = true;
      for (let k = 0.6; k <= 3.9 && ok; k += 0.3) { const x = px + Math.sin(a) * k, z = pz + Math.cos(a) * k, g = this.world.groundAt(x, z, py + 1.2); ok = g !== null && g - py < 0.12 && !this.world.blocked(x, z, py + 0.3, undefined, 'barrier'); }
      if (ok) return a;
    }
    return h;
  }
  /** the suit follows the Portrait */
  refreshDiver(s: GameState) { this.diverModel?.setLook(diverLook(s)); }
  snapCamera() { this.shadeDue = 2; this.camPos.set(0, 0, 0); this.mineFor = 9; }
}
