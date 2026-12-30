// Iron Tide, rebuilt (Owner Playtest Feedback #1, item 1). The simulation: physics tanks on kilometre-wide terrain,
// ballistic shells with drop and travel time that ricochet off angled armour, mines, flares, missiles, a 3D plane
// with guns, missiles and bombs, AI tanks and fighters, and the crew's tricks. What each mission asks is in missions.ts;
// rendering and HUD live in view.ts.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { RANGE_SCRIPT, levelRange } from './range';
import { generate, heightAt, normalAt, mulberry, distToPolyline, forestAt, HALF, type Terrain } from './terrain';
import { Physics, TankBody, GRAVITY, type TankSpec } from './physics';
import { BattleWorld } from './world3d';
import { makeTank, makeMissile, makePlane, tankSize, tankTracks, type TankKind, type TankModel, type PlaneModel } from './models';
import { Fx } from './fx';
import { Nav } from './nav';
import { MOODS } from './moods';
import { BARKS, SCRIPTS, cutLine, type MissionDef, type Script } from './missions';
import { PROJ, alongPath, fallTo, gunAngles, intercept, layOn, plateOf, solveCharge, solveElevation, stepBallistic, strike, toward, PLATES } from './ballistics';
import type { CarKind } from './models';
import { CREW, tankDef, type PlayDef, type Skill } from '../../../systems/irontide';
import { Aircraft, aiPilot, steerMissile, type Ctrl, type Missile } from './plane';

export interface Stats { hp: number; armor: [number, number, number, number]; shellV: number; pen: number; dmg: number; reload: number; splash: number; traverse: number; elev: [number, number]; lob?: number; role: 'player' | 'assault' | 'sniper' | 'artillery' | 'flak' | 'boss' | 'convoy'; spec: TankSpec }
const spec = (k: TankKind, mass: number, wheels: number, accel: number, vmax: number, turn: number): TankSpec => { const [len, wid, hgt] = tankSize(k); return { name: k, len, wid, hgt, mass, wheels, accel, vmax, turn }; };
export const STATS: Record<TankKind, Stats> = {
  maus: { hp: 2400, armor: [240, 180, 160, 60], shellV: 430, pen: 270, dmg: 430, reload: 6.0, splash: 5, traverse: 0.55, elev: [-0.14, 0.38], role: 'player', spec: spec('maus', 60000, 6, 2.3, 11, 0.55) },
  minnow: { hp: 520, armor: [60, 40, 30, 20], shellV: 380, pen: 95, dmg: 110, reload: 3.0, splash: 2, traverse: 1.2, elev: [-0.15, 0.35], role: 'assault', spec: spec('minnow', 12000, 4, 3.2, 15, 1.0) },
  crab: { hp: 620, armor: [80, 50, 40, 20], shellV: 390, pen: 115, dmg: 140, reload: 3.6, splash: 2, traverse: 1.0, elev: [-0.15, 0.35], role: 'assault', spec: spec('crab', 18000, 5, 3.0, 14, 0.9) },
  eel: { hp: 950, armor: [200, 60, 40, 20], shellV: 470, pen: 240, dmg: 320, reload: 7.0, splash: 3, traverse: 0.35, elev: [-0.1, 0.25], role: 'sniper', spec: spec('eel', 30000, 6, 2.4, 11, 0.6) },
  octopus: { hp: 700, armor: [40, 30, 30, 15], shellV: 260, pen: 80, dmg: 300, reload: 11, splash: 11, traverse: 0.5, elev: [-0.05, 1.25], lob: 0.87, role: 'artillery', spec: spec('octopus', 26000, 5, 2.2, 10, 0.6) },
  puffer: { hp: 680, armor: [60, 40, 30, 15], shellV: 700, pen: 30, dmg: 24, reload: 0.22, splash: 0, traverse: 1.6, elev: [-0.05, 1.4], role: 'flak', spec: spec('puffer', 22000, 5, 2.6, 12, 0.8) },
  squid: { hp: 1050, armor: [120, 70, 50, 30], shellV: 410, pen: 165, dmg: 220, reload: 5.0, splash: 3, traverse: 0.8, elev: [-0.12, 0.35], role: 'assault', spec: spec('squid', 32000, 6, 2.6, 12, 0.7) },
  gallow: { hp: 2700, armor: [220, 150, 120, 50], shellV: 440, pen: 255, dmg: 380, reload: 6.0, splash: 4, traverse: 0.5, elev: [-0.12, 0.35], role: 'boss', spec: spec('gallow', 52000, 6, 2.2, 10, 0.5) },
};

export interface Unit {
  id: number; team: 0 | 1; kind: TankKind; st: Stats; model: TankModel; body: TankBody; maxHp: number; name?: string; ace?: boolean;
  hp: number; alive: boolean; reload: number; yaw: number; pitch: number; aim: THREE.Vector3 | null;
  /** seconds left of each thing broken: running gear, turret ring, engine, breech */
  tracks: number; jam: number; engine: number; breech: number;
  /** seconds since it gave itself away are counted down here: firing shows it to everyone; `spotted` is refreshed as your crews look */
  shown: number; spotted: boolean; lobV: number;
  /** the gun has run into its own limit: the slope keeps it from going low (or high) enough */
  stop: 'low' | 'high' | null;
  /** it has struck its flag (nobody but you shoots at it); it is a hulk that neither drives nor fires; its hull cannot go below this */
  quarter?: boolean; hulk?: boolean; floor: number; /** drives but never shoots (the range) */ tame?: boolean;
  player?: boolean; ai: { goal: THREE.Vector3 | null; stuck: number; reverse: number; target: Unit | null; mark: Prop | null; err: number; think: number; hold?: THREE.Vector3; mineT: number; lane: number; path: [number, number][]; to: THREE.Vector3 | null; move: THREE.Vector3 | null; shots: number };
  wreckT: number; parked?: boolean; mines: number; flares: number; flareCd: number; repairCd: number; inkCd: number; truck?: boolean; arrived?: boolean;
}
/** something on the field that is not a tank but can be shot at: a fuel dump, the lantern, a wagon */
export interface Prop { name: string; kind: 'dump' | 'lantern' | 'car' | 'board'; pos: THREE.Vector3; r: number; hp: number; maxHp: number; armor: number; team: 0 | 1; body: CANNON.Body; obj: THREE.Group; alive: boolean; burnT: number; lamp?: THREE.MeshStandardMaterial; car?: { kind: CarKind; turret: THREE.Group | null; cd: number; on: boolean } }
export interface Shell { pos: THREE.Vector3; vel: THREE.Vector3; team: 0 | 1; dmg: number; pen: number; splash: number; owner: Unit | Aircraft | null; life: number; kind: 'ap' | 'he' | 'bullet' | 'bomb' | 'flak'; bounced: number }
export interface Mine { pos: THREE.Vector3; team: 0 | 1; obj: THREE.Mesh; armed: number }
export interface Flare { pos: THREE.Vector3; vel: THREE.Vector3; team: 0 | 1; life: number }
export interface Ev { kind: 'hit' | 'ricochet' | 'nopen' | 'kill' | 'module' | 'cap' | 'info' | 'mine' | 'flare' | 'planedown'; pos: THREE.Vector3; text: string; t: number; mine?: boolean }
export interface Objective { name: string; pos: THREE.Vector3; r: number; owner: number; cap: number; kind: 'point' | 'battery' | 'site' | 'bridge' | 'destination' | 'search' | 'ace'; unit?: Unit; prop?: Prop }

export { MISSIONS, type MissionDef } from './missions';
/** what you bring to a battle: the tank, its modules, the crew's ranks, and whether it is the heroic version */
export interface Loadout { up: Record<string, number>; tank: string; crew: Record<string, number>; heroic: boolean; assist?: boolean; fate?: string }
export const MAX_LIVES = 3, PLANE_CD = 30, STEP = 1 / 60;
/** no single hit takes more than this share of your plane: one missile hurts, two leave you limping, three kill */
export const PLANE_MAX_HIT = 0.4;
export type BattleInput = { throttle: number; steer: number; aim: THREE.Vector3 | null; fire: boolean; flight: Ctrl | null; guns: boolean; bomb: boolean; missile: boolean };
interface Pose { p: THREE.Vector3; q: THREE.Quaternion; yaw: number; pitch: number }

let nextId = 1;
export class Battle3D {
  T: Terrain; P: Physics; W: BattleWorld; fx: Fx; scene: THREE.Scene;
  units: Unit[] = []; shells: Shell[] = []; mines: Mine[] = []; flares: Flare[] = []; missiles: Missile[] = [];
  planes: { a: Aircraft; model: PlaneModel; respawn: number; /** on the range: flies this circle, whatever happens */ ring?: { x: number; z: number; r: number; alt: number; v: number } }[] = [];
  objectives: Objective[] = [];
  events: Ev[] = [];
  /** blows the player has just taken: where from, how hard (0..1), how long ago */
  hurts: { from: THREE.Vector3; amt: number; t: number; felt: boolean }[] = [];
  /** the player was hit; blows from one side in one moment (a burst of flak) make one mark, not a pile of them */
  struck(from: THREE.Vector3, amt: number) {
    const me = this.plane ? this.plane.a.pos : this.unitPos(this.player), dir = (p: THREE.Vector3) => p.clone().sub(me).setY(0).normalize(), d = dir(from), h = this.hurts.find((q) => q.t < 0.5 && dir(q.from).dot(d) > 0.94);
    if (h) { h.amt = Math.min(1, h.amt + amt); h.t = 0; h.felt = false; } else { this.hurts.push({ from: from.clone(), amt: Math.min(1, amt), t: 0, felt: false }); if (this.hurts.length > 6) this.hurts.shift(); }
  }
  state: 'play' | 'won' | 'lost' = 'play';
  player!: Unit; lives = MAX_LIVES; livesLost = 0; kills = 0; gallowDown = false;
  tickets: [number, number] = [1000, 1000];
  t = 0; ammo: 'ap' | 'he' = 'ap'; scope = false;
  plane: { a: Aircraft; model: PlaneModel } | null = null; planeCd = 0; planeKills = 0;
  respawnT = 0; holdT = 0; enemyHoldT = 0; wave = 0; waveT = 25;
  private bodyUnit = new Map<CANNON.Body, Unit>();
  private R: () => number;
  mods = { armor: 1, reload: 1, speed: 1, pen: 1, side: 1, turn: 1, traverse: 1 };
  readonly def: MissionDef; readonly script: Script; readonly play: PlayDef; readonly heroic: boolean; readonly nav: Nav; crew: Record<string, number>; private up: Record<string, number>; assist: boolean;
  props: Prop[] = []; private bodyProp = new Map<CANNON.Body, Prop>();
  /** ink and smoke nobody can see through; starshells hanging over the field */
  clouds: { pos: THREE.Vector3; r: number; life: number }[] = []; stars: { pos: THREE.Vector3; life: number }[] = [];
  /** the mission scripts' own counters */
  need = 0; clock = 0; phase = 0; sarge: Unit | null = null; mercy: '' | 'spared' | 'lost' | 'sunk' = ''; fate = ''; told = false;
  cars: Prop[] = []; line: [number, number, number, number][] = []; trainS = 0; trainV = 0; trainWait = 0; halts: number[] = []; cuts: { s: number; done: boolean }[] = [];
  /** the radio: one voice at a time, the rest wait their turn */
  radio: { who: string; text: string; t: number }[] = []; private barkCd = 0;
  /** the crew's tricks: seconds until each is ready again, and what is running now */
  cds: Record<string, number> = {}; now = { boost: 0, fast: 1.5, brace: 0, puff: 0, steady: 0, rack: 0, charge: false }; private falling: { at: THREE.Vector3; t: number }[] = [];
  constructor(def: MissionDef, L: Loadout, quality: 'low' | 'medium' | 'high', calm = false) {
    this.def = def; this.script = def.kind === 'range' ? RANGE_SCRIPT : SCRIPTS[def.kind]; this.play = tankDef(L.tank); this.heroic = L.heroic; this.crew = L.crew; this.up = L.up; this.assist = L.assist ?? true; this.fate = L.fate ?? '';
    this.R = mulberry(def.seed * 97 + 5 + (L.heroic ? 1 : 0));
    this.T = generate(def.seed, def.rail); if (def.kind === 'range') levelRange(this.T); this.nav = new Nav(this.T);
    this.P = new Physics(this.T);
    this.W = new BattleWorld(this.T, this.P, quality, calm, MOODS[def.mood]);
    this.scene = this.W.scene;
    this.fx = new Fx(this.scene, this.T); this.fx.onCrater = (x, z, r) => this.W.marks.press(x, z, r * 0.9, 1);
    const u = L.up, c = L.crew;
    this.mods = { armor: 1 + (u.plates ?? 0) * 0.12, reload: (1 - (u.pump ?? 0) * 0.07) * (c.loader >= 2 ? 0.94 : 1), speed: 1 + (u.engine ?? 0) * 0.08, pen: 1 + (u.caps ?? 0) * 0.07, side: 1 + (u.coral ?? 0) * 0.3, turn: c.driver >= 2 ? 1.12 : 1, traverse: c.gunner >= 2 ? 1.2 : 1 };
    if (L.heroic) this.lives = 1;
    this.setup();
  }

  // ---------------------------------------------------------------- setup
  groundY(x: number, z: number) { return heightAt(this.T, x, z); }
  roadAt(k: number): THREE.Vector3 { const rd = this.T.road, i = Math.max(0, Math.min(rd.length - 1, Math.round(k * (rd.length - 1)))); const [x, z] = rd[i]; return new THREE.Vector3(x, heightAt(this.T, x, z), z); }
  rnd() { return this.R(); }
  near(p: THREE.Vector3, r: number) { return new THREE.Vector3(p.x + (this.R() - 0.5) * r, 0, p.z + (this.R() - 0.5) * r); }
  /** is there room for something r metres across here: dry, fairly level, clear of houses, trees and the road? */
  open(x: number, z: number, r: number) { const T = this.T, h = heightAt(T, x, z); return Math.max(Math.abs(x), Math.abs(z)) < HALF * 0.82 && h > T.waterY + 1.5 && normalAt(T, x, z)[1] > 0.95 && Math.max(...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([a, b]) => Math.abs(heightAt(T, x + a, z + b) - h))) < r * 0.28 && forestAt(T, x, z) < 0.2 && distToPolyline(x, z, T.road).d > r + 6 && !T.villages.some((v) => v.houses.some((q) => Math.hypot(q.x - x, q.z - z) < r + 8)); }
  /** a place d metres from c in direction a, pulled in until a tank can stand there */
  edge(c: THREE.Vector3, a: number, d: number) { for (let k = d; k > 90; k -= 12) for (const o of [0, 0.15, -0.15, 0.3, -0.3]) { const x = c.x + Math.sin(a + o) * k, z = c.z + Math.cos(a + o) * k; if (Math.max(Math.abs(x), Math.abs(z)) < HALF * 0.8 && heightAt(this.T, x, z) > this.T.waterY + 1 && normalAt(this.T, x, z)[1] > 0.88) return new THREE.Vector3(x, 0, z); } return c.clone(); }
  /** the player's own version of a tank: tougher and quicker than the same hull with a common crew */
  private playerStats(): Stats { const d = this.play, s = STATS[d.id]; return { ...s, hp: d.hp * this.mods.armor, reload: d.reload * this.mods.reload, dmg: d.dmg, pen: d.pen * this.mods.pen, traverse: Math.max(0.55, s.traverse) * this.mods.traverse, lob: d.id === 'octopus' ? 0.52 : undefined, elev: d.id === 'eel' ? [-0.12, 0.32] : s.elev, armor: s.armor.map((a, i) => a * this.mods.armor * (i === 1 ? this.mods.side : 1)) as Stats['armor'], role: 'player', spec: { ...s.spec, vmax: d.vmax * this.mods.speed, accel: s.spec.accel * 1.12 * this.mods.speed, turn: s.spec.turn * this.mods.turn } }; }
  spawn(kind: TankKind, team: 0 | 1, at: THREE.Vector3, heading: number, o: { player?: boolean; truck?: boolean; name?: string; hp?: number; ace?: boolean } = {}): Unit {
    const player = !!o.player, vet = this.heroic && team === 1; let st: Stats = player ? this.playerStats() : STATS[kind]; if (o.truck) st = { ...st, role: 'convoy', hp: 800 }; if (vet) st = { ...st, hp: st.hp * 1.3, reload: st.reload * 0.85 }; if (o.hp) st = { ...st, hp: o.hp * (vet ? 1.2 : 1) }; if (o.ace) st = { ...st, reload: st.reload * 0.8, spec: { ...st.spec, vmax: st.spec.vmax * 1.2 } };
    const model = makeTank(kind, o.truck); this.scene.add(model.group);
    const y = heightAt(this.T, at.x, at.z) + st.spec.hgt + 1.2;
    const body = new TankBody(this.P, st.spec, at.x, y, at.z, heading);
    const u: Unit = { id: nextId++, team, kind, st, model, body, hp: st.hp, maxHp: st.hp, name: o.name, ace: o.ace, truck: o.truck, alive: true, reload: 1 + this.R() * 2, yaw: 0, pitch: 0, aim: null, tracks: 0, jam: 0, engine: 0, breech: 0, shown: 0, spotted: false, lobV: 0, stop: null, floor: 0, player,
      ai: { goal: null, stuck: 0, reverse: 0, target: null, mark: null, err: 1, think: this.R(), mineT: 20 + this.R() * 40, lane: 1 + Math.floor(this.R() * 6), path: [], to: null, move: null, shots: 0 }, wreckT: 0, mines: player ? 4 : kind === 'crab' ? 2 : 0, flares: player ? 6 : 0, flareCd: 0, repairCd: 0, inkCd: 6 + this.R() * 10 };
    this.units.push(u); this.bodyUnit.set(body.chassis, u);
    return u;
  }
  /** something that can be shot at but isn't a tank, standing on the ground (or on the rails) at x, z */
  addProp(o: { name: string; kind: Prop['kind']; x: number; z: number; size: [number, number, number]; hp: number; armor: number; team: 0 | 1; obj: THREE.Group; rot: number }): Prop {
    const y = heightAt(this.T, o.x, o.z), [w, h, d] = o.size, body = this.P.box(o.x, y + h / 2, o.z, w, h, d, o.rot, 'prop'); if (o.kind === 'car') body.type = CANNON.Body.KINEMATIC;
    o.obj.position.set(o.x, y, o.z); o.obj.rotation.y = o.rot; this.scene.add(o.obj); this.W.marks.floor(o.x, o.z, w, d, o.rot);
    const p: Prop = { name: o.name, kind: o.kind, pos: new THREE.Vector3(o.x, y + Math.min(2, h / 2), o.z), r: Math.max(w, d) / 2, hp: o.hp, maxHp: o.hp, armor: o.armor, team: o.team, body, obj: o.obj, alive: true, burnT: 0 };
    this.props.push(p); this.bodyProp.set(body, p); return p;
  }
  private setup() {
    const south = this.roadAt(0.97); this.player = this.spawn(this.play.id, 0, south, Math.PI, { player: true });
    if (this.def.kind === 'range') { const st = this.player.st; st.spec = this.player.body.spec = { ...st.spec }; this.script.setup(this); this.sync(); return; }
    for (let i = 0; i < this.friends; i++) this.spawn('minnow', 0, this.near(south, 60), Math.PI);
    this.script.setup(this); this.sync();
    // the ground has been fought over before
    for (let i = 0; i < 34; i++) { const p = this.near(this.roadAt(0.15 + this.R() * 0.75), 90); if (heightAt(this.T, p.x, p.z) > this.T.waterY + 1 && distToPolyline(p.x, p.z, this.T.road).d > 7) this.fx.crater(p.x, p.z, 1.4 + this.R() * 1.8); }
  }
  private get friends() { return 3 + (this.crew.radio >= 2 ? 2 : 0); }
  /** fresh tankettes come up the road when there are few left */
  reinforce(least: number) { if (this.units.filter((u) => u.alive && u.team === 0 && !u.player && !u.truck).length < least) for (let i = 0; i < 2; i++) this.spawn('minnow', 0, this.near(this.roadAt(0.96), 30), Math.PI); }
  spawnFighter(team: 0 | 1) {
    const side = team === 1 ? -1 : 1, p = new THREE.Vector3((this.R() - 0.5) * 800, 700 + this.R() * 400, side * (HALF - 200));
    const a = new Aircraft(p, team === 1 ? 0 : Math.PI, 100, team, { hp: 70, missiles: 2 }), model = makePlane(team === 1);
    this.scene.add(model.group); this.planes.push({ a, model, respawn: 0 });
  }
  event(kind: Ev['kind'], pos: THREE.Vector3 | CANNON.Vec3, text: string, mine = false) { this.events.push({ kind, pos: new THREE.Vector3(pos.x, pos.y, pos.z), text, t: 0, mine }); }
  unitPos(u: Unit) { const p = u.body.chassis.position; return new THREE.Vector3(p.x, p.y, p.z); }
  muzzlePos(u: Unit) { u.model.group.updateMatrixWorld(true); return u.model.muzzle.getWorldPosition(new THREE.Vector3()); }
  gunDir(u: Unit) { const q = new THREE.Quaternion(); u.model.muzzle.getWorldQuaternion(q); return new THREE.Vector3(0, 0, 1).applyQuaternion(q); }

  // ---------------------------------------------------------------- what is known, and what is said
  say(who: string, text: string) { this.radio.push({ who, text, t: 0 }); if (this.radio.length > 5) this.radio.splice(1, 1); }
  /** the crew remarks on something, if nobody has spoken for a while */
  bark(k: keyof typeof BARKS) { if (this.barkCd > 0 || this.radio.length) return; this.barkCd = 9; const [w, t] = BARKS[k][Math.floor(Math.random() * BARKS[k].length)]; this.say(w, t); }
  /** where the player is looking from: the plane, or the tank */
  scoutPos() { return this.plane ? this.plane.a.pos : this.unitPos(this.player); }
  scoutTank() { return this.unitPos(this.player); }
  /** is this lit up by a starshell? */
  lit(p: THREE.Vector3) { return this.stars.some((s) => Math.hypot(s.pos.x - p.x, s.pos.z - p.z) < 290); }
  /** is there ink or smoke across the line between two points? */
  inked(a: THREE.Vector3, b: THREE.Vector3) { return this.clouds.some((c) => segDist(a, b, c.pos) < c.r); }
  private lookT = 0;
  /** can your side make this one out? near enough (or lit, or it has just fired) and not behind ink */
  private look(dt: number) {
    if ((this.lookT -= dt) > 0) return; this.lookT = 0.25; const eye = this.scoutPos(), far = this.W.mood.sight * (this.plane ? 2 : 1.5) * (1 + (this.up.glass ?? 0) * 0.2), mates = this.units.filter((u) => u.alive && u.team === 0 && !u.parked).map((u) => this.unitPos(u));
    for (const u of this.units) if (u.team === 1) { const p = this.unitPos(u); u.spotted = u.shown > 0 || (this.def.kind === 'aces' && u.ace ? p.distanceTo(eye) < 210 && !this.inked(eye, p) : ((p.distanceTo(eye) < far * (this.lit(p) ? 4 : 1) && !this.inked(eye, p)) || mates.some((m) => m.distanceTo(p) < this.W.mood.sight * 0.5 && !this.inked(m, p)))); }
  }
  ink(p: THREE.Vector3, r = 17, life = 14) { this.clouds.push({ pos: p.clone().setY(p.y + 3), r, life }); }
  starshell(p: THREE.Vector3) { this.stars.push({ pos: p.clone().setY(heightAt(this.T, p.x, p.z) + 105), life: 17 }); if (this.stars.length > 2) this.stars.shift(); this.sound?.('flare', p, 1); }

  unitOf(b: CANNON.Body | null) { return b ? this.bodyUnit.get(b) : undefined; }
  /** F: flares that pull missiles off; in the dark, a starshell over the aim point */
  popFlare(at: THREE.Vector3 | null) {
    const u = this.player; if (u.flares <= 0 || u.flareCd > 0 || !u.alive) return false; u.flares--; const me = this.unitPos(u);
    if (this.def.kind === 'night') { u.flareCd = 3; const to = at && at.distanceTo(me) < 700 ? at : me.clone().add((at ?? me).clone().sub(me).setLength(260)); this.starshell(to); } else { u.flareCd = 6; this.launchFlares(0, me); }
    return true;
  }

  // ---------------------------------------------------------------- the crew's tricks
  /** what the ability keys do; false when it isn't ready (or not learned) */
  trick(id: Skill | 'special', at: THREE.Vector3 | null): boolean {
    const u = this.player, N = this.now; if (!u.alive || this.plane || (this.cds[id] ?? 0) > 0 || (id !== 'special' && !this.crew[id])) return false;
    if (id !== 'special') {
      const c = CREW.find((x) => x.id === id)!; if (id === 'radio' && !at) return false; this.cds[id] = c.cd * (id === 'loader' && this.crew.loader >= 3 ? 0.67 : 1);
      if (id === 'loader') { u.reload = 0; u.breech = 0; this.sound?.('clank', this.unitPos(u), 1); }
      if (id === 'driver') { u.tracks = u.engine = 0; N.boost = Math.max(N.boost, 5); N.fast = 1.5; this.steam(u); }
      if (id === 'gunner') N.steady = 6;
      if (id === 'radio') { const n = this.crew.radio >= 3 ? 7 : 4; for (let i = 0; i < n; i++) this.falling.push({ at: this.near(at!, i ? 30 : 6), t: 2.4 + i * 0.45 }); this.event('info', this.unitPos(u), 'Strike called: four seconds', true); }
      this.event('info', this.unitPos(u), c.ability, true); return true;
    }
    if (this.play.special === 'barrage' && !at) return false; this.cds.special = this.play.cd; const p = this.unitPos(u);
    switch (this.play.special) {
      case 'brace': N.brace = 7; break;
      case 'sprint': N.boost = 6; N.fast = 2; this.steam(u); break;
      case 'autoload': N.rack = 3; u.reload = Math.min(u.reload, 0.7); break;
      case 'ink': this.ink(p, 20, 14); break;
      case 'charge': N.charge = true; u.reload = Math.min(u.reload, 1); break;
      case 'barrage': { const d = at!.clone().sub(p).setY(0).normalize(), s = new THREE.Vector3(-d.z, 0, d.x); for (let i = 0; i < 5; i++) this.falling.push({ at: at!.clone().addScaledVector(s, (i - 2) * 11), t: 1.6 + i * 0.35 }); break; }
      case 'inflate': N.puff = 8; for (const e of this.units) { const q = this.unitPos(e), d = q.distanceTo(p); if (e !== u && e.alive && d < 17) { const k = (1 - d / 17) * 11 + 3, v = e.body.chassis.velocity, n = q.sub(p).setY(0).normalize(); v.x += n.x * k; v.z += n.z * k; v.y += 2.5; } } this.fx.explosion(p, 0.7, false); break;
      case 'salute': for (const s of [-1, 1]) this.spawn('crab', 0, this.near(this.roadAt(Math.min(0.97, this.roadProgress(p) + 0.05)), 40 + s), Math.PI); this.say('gallow', '(over the radio) Two of my best. BEST, I said. Do not lend them on.'); break;
    }
    this.event('info', p, this.play.key, true); return true;
  }
  private steam(u: Unit) { const p = this.unitPos(u), f = u.body.forward(); for (let i = 0; i < 9; i++) this.fx.smoke(p.clone().add(new THREE.Vector3(-f.x * 4 + (this.R() - 0.5) * 3, this.R() * 2, -f.z * 4 + (this.R() - 0.5) * 3)), false, 1.1); this.sound?.('steam', p, 1); }
  private stepTricks(dt: number) {
    for (const k of Object.keys(this.cds)) this.cds[k] = Math.max(0, this.cds[k] - dt); const N = this.now; N.boost = Math.max(0, N.boost - dt); N.brace = Math.max(0, N.brace - dt); N.steady = Math.max(0, N.steady - dt); N.puff = Math.max(0, N.puff - dt);
    if (this.play.special === 'inflate') { const k = 1 + 0.42 * Math.min(1, N.puff, (8 - N.puff) * 5 * +(N.puff > 0)); this.player.model.turret.scale.setScalar(k); }
    for (const f of this.falling) { f.t -= dt; if (f.t <= 0) { const y = heightAt(this.T, f.at.x, f.at.z); this.shells.push({ pos: new THREE.Vector3(f.at.x, y + 130, f.at.z), vel: new THREE.Vector3(6, -95, 4), team: 0, dmg: 420, pen: 130, splash: 9, owner: this.player, life: 6, kind: 'he', bounced: 0 }); this.sound?.('whistle', f.at, 1); } } this.falling = this.falling.filter((f) => f.t > 0);
    for (const c of this.clouds) { c.life -= dt; if (Math.random() < dt * 22) this.fx.ink(c.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * c.r * 1.5, Math.random() * 5 - 2.5, (Math.random() - 0.5) * c.r * 1.5)), c.r * 0.42); } this.clouds = this.clouds.filter((c) => c.life > 0);
    for (const s of this.stars) { s.life -= dt; s.pos.y -= dt * 3.2; if (Math.random() < 0.5) this.fx.flare(s.pos.clone(), tmp.set(0, -2, 0).clone()); } this.stars = this.stars.filter((s) => s.life > 0); this.W.starlight(this.stars);
    this.barkCd = Math.max(0, this.barkCd - dt); const q = this.radio[0]; if (q) { q.t += dt; if (q.t > 2.2 + q.text.length * 0.055) this.radio.shift(); }
  }

  // ---------------------------------------------------------------- aiming and firing
  /** the drag on what this gun fires */
  shellDrag(u: Unit) { return PROJ[u.kind === 'puffer' ? 'flak' : u.player ? this.ammo : 'ap'].drag; }
  hullQuat(u: Unit) { const q = u.body.chassis.quaternion; return new THREE.Quaternion(q.x, q.y, q.z, q.w); }
  /**
   * Turn the turret and raise the gun so the next shell lands on `target`. Returns how far (radians) the gun still is from
   * where it should point; `u.stop` says whether a slope is keeping it from getting there.
   */
  aimAt(u: Unit, target: THREE.Vector3, dt: number) {
    const mp = this.muzzlePos(u), dx = target.x - mp.x, dz = target.z - mp.z, dy = target.y - mp.y, R = Math.hypot(dx, dz); let e: number;
    if (u.st.lob) { e = u.st.lob; u.lobV = solveCharge(R, dy, e, this.shellDrag(u)).v; }
    else e = solveElevation(R, dy, this.shellSpeed(u), this.shellDrag(u)) ?? Math.atan2(dy, R) + 0.5;
    const want = gunAngles(toward(dx, dz, e), this.hullQuat(u)), trav = u.st.traverse * (u.jam > 0 ? 0.3 : 1) * dt;
    let yaw = want.yaw - u.yaw; yaw -= Math.round(yaw / (Math.PI * 2)) * Math.PI * 2; if (u.kind === 'eel') yaw = Math.max(-0.2, Math.min(0.2, want.yaw)) - u.yaw;
    u.yaw += Math.max(-trav, Math.min(trav, yaw));
    const p = Math.max(u.st.elev[0], Math.min(u.st.elev[1], want.pitch)); u.pitch += Math.max(-0.5 * dt, Math.min(0.5 * dt, p - u.pitch)); u.stop = want.pitch < p - 0.002 ? 'low' : want.pitch > p + 0.002 ? 'high' : null;
    u.model.turret.rotation.y = u.yaw; u.model.gun.rotation.x = -u.pitch;
    let off = want.yaw - u.yaw; off -= Math.round(off / (Math.PI * 2)) * Math.PI * 2; return Math.max(Math.abs(off), Math.abs(want.pitch - u.pitch));
  }
  /** how fast this crew's next shell leaves the gun */
  shellSpeed(u: Unit) { return u.st.lob ? u.lobV || 90 : u.st.shellV * (u.player && this.ammo === 'he' ? 0.85 : 1); }
  /** where something moving at `v` will be when a shell fired now gets there */
  leadPos(u: Unit, at: THREE.Vector3, v: { x: number; y: number; z: number }, share = 1): THREE.Vector3 {
    const mp = this.muzzlePos(u), drag = this.shellDrag(u), vel = tmp2.set(v.x, v.y, v.z); let t: number;
    if (u.st.lob) { t = 0; for (let i = 0; i < 3; i++) t = solveCharge(Math.hypot(at.x + vel.x * t - mp.x, at.z + vel.z * t - mp.z), at.y - mp.y, u.st.lob, drag).t; }
    else t = intercept(mp, ZERO, at, vel, this.shellSpeed(u), drag)?.t ?? 0;
    return at.clone().addScaledVector(vel, t * share);
  }
  /** where the gunner's eye is: at the sight on the turret front, straight above the gun however the hull leans, so shots never drift sideways of it */
  sightEye(u: Unit) { u.model.group.updateMatrixWorld(true); const e = u.model.gun.getWorldPosition(new THREE.Vector3()).addScaledVector(this.gunDir(u).setY(0).normalize(), 0.8); e.y += 0.9; return e; }
  /** where the gun really points: where its shell would be `dist` metres from `eye`, or where it meets the ground first */
  gunMark(u: Unit, dist: number, eye?: THREE.Vector3) { const T = this.T; return alongPath(this.muzzlePos(u), this.gunDir(u), this.shellSpeed(u), this.shellDrag(u), dist, eye, eye ? undefined : (x, z) => heightAt(T, x, z)); }
  /** the lead circle: the point, 400 m off along the line the nose must take, for bullets fired now to meet that plane (null: out of reach) */
  leadOn(a: { pos: THREE.Vector3; vel: THREE.Vector3 }, t: { pos: THREE.Vector3; vel: THREE.Vector3 }) { const L = intercept(a.pos, a.vel, t.pos, t.vel, PROJ.bullet.speed, PROJ.bullet.drag); return L && a.pos.clone().addScaledVector(L.dir, 400); }
  fire(u: Unit) {
    if (!u.alive || u.reload > 0 || u.parked || u.quarter || u.hulk) return false;
    const he = u.player && this.ammo === 'he';
    const N = this.now; u.reload = u.st.reload * (he ? 0.8 : 1) * (u.breech > 0 ? 1.5 : 1); if (u.player && N.rack > 0) { N.rack--; u.reload = 0.7; } u.shown = 4;
    const mp = this.muzzlePos(u), dir = this.gunDir(u), v = this.shellSpeed(u), charge = !!u.player && N.charge; if (charge) N.charge = false;
    // a little dispersion, less for the Maus
    const sp = u.player ? (N.steady > 0 ? 0 : 0.0015) : 0.004 + (u.ai.err * 0.01);
    dir.x += (this.R() - 0.5) * sp; dir.y += (this.R() - 0.5) * sp; dir.z += (this.R() - 0.5) * sp; dir.normalize();
    this.shells.push({ pos: mp.clone(), vel: dir.clone().multiplyScalar(v), team: u.team, dmg: u.st.dmg * (he ? 0.75 : 1) * (charge ? 2 : 1), pen: charge ? 999 : (he ? u.st.pen * 0.3 : u.st.pen) * (u.player && N.steady > 0 ? 1.33 : 1), splash: he ? u.st.splash * 2.2 : u.st.splash, owner: u, life: u.st.lob ? 30 : 14, kind: u.kind === 'puffer' ? 'flak' : he ? 'he' : 'ap', bounced: 0 }); this.onShot?.(this.shells[this.shells.length - 1]);
    const big = u.kind === 'maus' || u.kind === 'gallow' ? 1.6 : u.kind === 'puffer' ? 0.4 : 1;
    this.fx.muzzle(mp, dir, big); u.model.barrel.position.z = -Math.min(0.75, 0.25 + big * 0.2);
    // recoil: the hull rocks back
    const ch = u.body.chassis; ch.applyImpulse(new CANNON.Vec3(-dir.x * ch.mass * 0.6 * big, 0, -dir.z * ch.mass * 0.6 * big), new CANNON.Vec3(0, 1.2, 0));
    this.sound?.('fire', mp, big);
    return true;
  }
  layMine(u: Unit) {
    if (u.mines <= 0 || !u.alive || u.parked) return false;
    u.mines--; const f = u.body.forward(), p = this.unitPos(u).sub(new THREE.Vector3(f.x, f.y, f.z).multiplyScalar(u.st.spec.len * 0.7));
    p.y = heightAt(this.T, p.x, p.z) + 0.05;
    const obj = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.16, 12), new THREE.MeshStandardMaterial({ color: u.team === 0 ? 0x4a4a3a : 0x5a5244, roughness: 0.8, metalness: 0.4 }));
    obj.position.copy(p); obj.visible = u.team === 0; this.scene.add(obj);
    this.mines.push({ pos: p, team: u.team, obj, armed: 2 });
    if (u.player) this.event('mine', p, 'Mine laid', true);
    return true;
  }
  launchFlares(team: 0 | 1, from: THREE.Vector3, v = new THREE.Vector3()) {
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28; this.flares.push({ pos: from.clone().add(new THREE.Vector3(0, 2, 0)), vel: new THREE.Vector3(Math.cos(a) * 14 + v.x * 0.6, (v.lengthSq() ? 4 : 18) + this.R() * 6, Math.sin(a) * 14 + v.z * 0.6), team, life: 3.2 }); }
    this.sound?.('flare', from, 1);
  }

  // ---------------------------------------------------------------- the plane
  takeOff() {
    if (this.plane || this.planeCd > 0 || !this.player.alive) return false;
    const p = this.unitPos(this.player), h = this.player.body.heading;
    const a = new Aircraft(p.clone().add(new THREE.Vector3(0, 220, 0)), h, 95, 0, { hp: 100, missiles: 4 + (this.up.racks ?? 0), bombs: 4 + (this.up.racks ?? 0), flares: 8 }); this.bark('fly');
    const model = makePlane(false); this.scene.add(model.group);
    this.plane = { a, model }; this.flyT = this.straightT = 0; this.turningBack = false; this.threatCd = Math.max(this.threatCd, 6);
    // the rule, stated plainly: while you fly, the Maus is dug in behind a revetment. It cannot be hurt.
    this.player.parked = true;
    this.event('info', p, 'The crew digs the tank in. It is safe while you fly.', true);
    return true;
  }
  land(reason: 'back' | 'down') {
    if (!this.plane) return;
    this.scene.remove(this.plane.model.group); this.plane = null; this.planeCd = PLANE_CD; this.player.parked = false;
    this.event('info', this.unitPos(this.player), reason === 'down' ? 'Your plane went down. You’re back in the tank.' : 'Back in the tank.', true);
  }
  planeGuns(a: Aircraft, spread = 0.002) {
    if (a.gunCd > 0) return; a.gunCd = 0.07;
    // the light hand on your stick: a burst fired close to where it should go is nudged the last degree
    const nose = a.forward(); if (this.assist && a === this.plane?.a) { let b = Math.cos(0.045), to: THREE.Vector3 | null = null; for (const p of this.planes) if (p.a.alive && p.a.pos.distanceTo(a.pos) < 900) { const d = this.leadOn(a, p.a)?.sub(a.pos).normalize(), c = d ? d.dot(nose) : 0; if (d && c > b) { b = c; to = d; } } if (to) nose.lerp(to, 0.7).normalize(); }
    const f = nose.add(new THREE.Vector3(this.R() - 0.5, this.R() - 0.5, this.R() - 0.5).multiplyScalar(spread * 2)).normalize(), muz = a.pos.clone().addScaledVector(f, 3);
    this.shells.push({ pos: muz, vel: a.vel.clone().addScaledVector(f, PROJ.bullet.speed), team: a.team, dmg: 9, pen: 25, splash: 0, owner: a, life: 2.4, kind: 'bullet', bounced: 0 });
    if (a === this.plane?.a) this.sound?.('mg', a.pos, 0.5);
  }
  planeBomb(a: Aircraft) {
    if (a.bombCd > 0 || a.bombs <= 0) return false; a.bombCd = 0.6; a.bombs--;
    this.shells.push({ pos: a.pos.clone().add(new THREE.Vector3(0, -1.5, 0)), vel: a.vel.clone(), team: a.team, dmg: 900, pen: 120, splash: 16, owner: a, life: 60, kind: 'bomb', bounced: 0 }); this.onShot?.(this.shells[this.shells.length - 1]);
    return true;
  }
  planeMissile(a: Aircraft, target: { pos: THREE.Vector3 } | null) {
    if (a.missileCd > 0 || a.missiles <= 0) return false; a.missileCd = 1; a.missiles--;
    this.missiles.push({ pos: a.pos.clone().addScaledVector(a.forward(), 4), vel: a.vel.clone().addScaledVector(a.forward(), 60), team: a.team, target, life: 9, decoy: false, dmg: 520 });
    return true;
  }
  /** what the player's plane would lock: an enemy plane in a 12° cone, else the ground target nearest the nose */
  lockTarget(): { pos: THREE.Vector3; vel?: THREE.Vector3 } | null {
    const a = this.plane?.a; if (!a) return null; const f = a.forward(); let best: { pos: THREE.Vector3 } | null = null, bd = 0.97;
    for (const p of this.planes) if (p.a.alive && p.a.team !== a.team) { const d = p.a.pos.clone().sub(a.pos); const c = d.clone().normalize().dot(f); if (c > bd && d.length() < 3000) { bd = c; best = p.a; } }
    if (best) return best;
    let gd = 0.985;
    for (const p of this.props) if (p.alive && p.team !== a.team && (p.kind !== 'dump' || this.objectives.some((o) => o.prop === p && o.kind === 'site'))) { const d = p.pos.clone().sub(a.pos), c = d.clone().normalize().dot(f); if (c > gd && d.length() < 2500) { gd = c; best = p; } }
    for (const u of this.units) if (u.alive && u.team !== a.team && u.spotted && !u.quarter) {
      const d = this.unitPos(u).sub(a.pos), c = d.clone().normalize().dot(f);
      if (c > gd && d.length() < 2500) { gd = c; const self = this; best = { get pos() { return self.unitPos(u); } }; }
    }
    return best;
  }
  ccip(): THREE.Vector3 | null { const a = this.plane?.a; return a ? fallTo(a.pos.clone().add(new THREE.Vector3(0, -1.5, 0)), a.vel, PROJ.bomb.drag, (x, z) => heightAt(this.T, x, z)) : null; }

  /** what shells are tested against, for the range's armour view: thick plates red, thin ones green */
  armourShape(u: Unit) {
    const { len, wid, hgt } = u.st.spec, a = u.st.armor, tint = (mm: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(0.36 * (1 - Math.min(1, mm / 240)), 0.9, 0.5), transparent: true, opacity: 0.45, depthWrite: false, toneMapped: false }), side = tint(a[1]), g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(wid, hgt, len), [side, side, tint(a[3]), tint(a[3]), tint(a[0]), tint(a[2])]); m.position.y = 0.2; g.add(m); return g;
  }
  // ---------------------------------------------------------------- damage
  /** what a shell coming along `dir` would do to this tank at a surface facing `normal`: the crosshair shows it, hitTank does it */
  judge(u: Unit, dir: THREE.Vector3, normal: THREE.Vector3, pen: number, burst = false) {
    const q = u.body.chassis.quaternion, plate = plateOf(normal.clone().applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w).invert())), ang = Math.acos(Math.min(1, Math.max(0.05, -dir.dot(normal)))), armor = u.st.armor[plate];
    return { plate, ang, armor, ...strike(armor, ang, pen, burst) };
  }
  /** a shell hit a tank: which plate, at what angle; ricochet, penetration or not */
  hitTank(u: Unit, s: Shell, point: THREE.Vector3, normal: THREE.Vector3) {
    if (!u.alive) return;
    if (u.parked) { this.fx.spark(point, 6); return; }
    const dir = s.vel.clone().normalize(), burst = s.kind === 'he' || s.kind === 'bomb', small = s.kind === 'flak' || s.kind === 'bullet', J = this.judge(u, dir, normal, s.pen, burst), mine = s.owner === this.player || s.owner === this.plane?.a, onMe = !!u.player, hot = (mine || onMe) && !small;
    const from = point.clone().addScaledVector(dir, -200);
    if (((J.what === 'bounce' && s.pen < 900) || (onMe && this.now.puff > 0)) && !burst && s.bounced < 1) {
      // ricochet: the shell skates off the angled plate
      s.vel.reflect(normal).multiplyScalar(0.55); s.bounced++; s.pos.copy(point).addScaledVector(normal, 0.3);
      this.fx.spark(point, small ? 3 : 12); if (onMe) this.struck(from, 0.12); if (hot) { this.event('ricochet', point, 'RICOCHET', true); this.bark(onMe ? 'saved' : 'bounce'); } this.sound?.('ping', point, small ? 0.3 : 1);
      return 'bounce';
    }
    const last = this.crew.gunner >= 3 && mine ? 1.5 : 1, through = s.pen >= J.eff, name = PLATES[J.plate], low = point.y - u.body.chassis.position.y, tell = (t: string, k: keyof typeof BARKS) => { if (hot) this.event('module', point, t, true); if (onMe) this.bark(k); };
    const dmg = through ? s.dmg * (0.85 + this.R() * 0.3) * (J.plate === 2 ? 1.25 : 1) : s.dmg * (burst ? 0.45 : 0.08);
    if (through) { if (mine && !small) this.event('hit', point, `${name[0].toUpperCase() + name.slice(1)} pierced  −${Math.round(dmg)}`, true); } else if (hot) { this.event('nopen', point, `Stopped: ${Math.round(J.eff)} mm`, true); if (mine) this.bark('bounce'); }
    // modules: low on the side is the running gear, high on the front the turret ring or the gun; the engine is at the back
    if (s.pen >= J.eff * 0.7 && !small) {
      if (J.plate === 1 && low < 0) { u.tracks = Math.max(u.tracks, (onMe && this.crew.driver >= 3 ? 3 : 6) * last); tell('Tracks broken', 'tracks'); }
      if (J.plate === 0 && low > 0.8) { if (this.R() < 0.6) { u.jam = Math.max(u.jam, 5 * last); tell('Turret jammed', 'jam'); } else { u.breech = 10 * last; tell('Breech hit', 'breech'); } }
      if (through && (J.plate === 2 || (J.plate === 1 && low >= 0 && this.R() < 0.35))) { u.engine = 9 * last; tell('Engine hit', 'engine'); }
    }
    if ((mine || onMe) && through && s.dmg > 200) this.jolt = Math.max(this.jolt, 0.045);
    this.damage(u, dmg, s.owner, from);
    this.fx.spark(point, small ? 3 : 10); if (!small) this.sound?.(through ? 'pierce' : 'clank', point, 1);
  }
  /** a heavy blow the player should feel: the picture holds for this long (view.ts); set here, spent there */
  jolt = 0;
  /** a shell hits a dump, the lantern or a wagon */
  hitProp(p: Prop, s: Shell, point: THREE.Vector3, normal: THREE.Vector3) {
    if (!p.alive) return; const J = strike(p.armor, Math.acos(Math.min(1, Math.max(0.05, -s.vel.clone().normalize().dot(normal)))), s.pen, true), mine = s.owner === this.player || s.owner === this.plane?.a, dmg = s.dmg * (s.pen >= J.eff ? 1 : 0.2);
    if (mine && s.kind !== 'bullet' && s.kind !== 'flak') this.event(s.pen >= J.eff ? 'hit' : 'nopen', point, s.pen >= J.eff ? `${p.name}  −${Math.round(dmg)}` : 'Too thick', true); this.fx.spark(point, 5); this.hurtProp(p, dmg, s.owner);
  }
  hurtProp(p: Prop, dmg: number, by: Shell['owner']) {
    if (!p.alive || (by && 'team' in by && by.team === p.team)) return; p.hp -= dmg; if (p.hp > 0) return;
    p.alive = false; p.hp = 0; p.burnT = 40; const at = p.pos.clone(); this.fx.explosion(at, p.kind === 'dump' ? 5 : 3, true); for (let i = 0; i < 4; i++) this.fx.explosion(at.clone().add(new THREE.Vector3((this.R() - 0.5) * 8, this.R() * 4, (this.R() - 0.5) * 8)), 2, false); this.sound?.('boom', at, 3); this.jolt = Math.max(this.jolt, 0.05);
    if (p.kind === 'dump') { for (const u of this.units) if (u.alive && this.unitPos(u).distanceTo(at) < 20) this.damage(u, 500, by, at); this.W.knockTrees(at.x, at.z, 18); }
    if (by === this.player || by === this.plane?.a) this.event('kill', at, p.kind === 'car' ? 'Wrecked' : 'Burning', true);
    p.obj.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.material = CHAR; }); if (p.kind !== 'car') { p.obj.scale.y = 0.55; p.obj.rotation.z = 0.08; }
  }
  damage(u: Unit, dmg: number, by: Shell['owner'], from?: THREE.Vector3) {
    if (!u.alive || u.parked) return;
    if (u.quarter) { if (by !== this.player && by !== this.plane?.a) return; dmg = u.hp; } // a crew under a white flag is safe from everyone but you
    if (u.player) { if (this.now.brace > 0) dmg *= 0.4; if (u.hp > u.maxHp * 0.4 && u.hp - dmg < u.maxHp * 0.4) this.bark('hurt'); }
    if (u.player && from && !this.plane) this.struck(from, 0.12 + dmg / (u.maxHp * 0.25));
    u.hp = Math.max(u.hp - dmg, u.floor);
    if (u.hp <= 0) this.kill(u, by);
  }
  kill(u: Unit, by: Shell['owner']) {
    u.alive = false; u.hp = 0; u.wreckT = 0;
    const p = this.unitPos(u); this.fx.explosion(p.clone().add(new THREE.Vector3(0, 1.5, 0)), 2.4, false);
    u.model.burn(1); u.model.turret.rotation.z = 0.15; u.model.turret.position.y += 0.15;
    this.tickets[u.team] -= u.truck ? 0 : 60;
    if (by === this.player || by === this.plane?.a) { this.kills++; this.event('kill', p, u.name ? `${u.name} is out!` : u.kind === 'gallow' ? 'Gallow’s crab is out!' : 'Knocked out', true); this.bark('kill'); this.jolt = Math.max(this.jolt, 0.06); }
    if (u.kind === 'gallow') this.gallowDown = true;
    if (u.player) { this.lives--; this.livesLost++; this.respawnT = 8; this.event('info', p, this.lives > 0 ? 'Knocked out! Bailing water…' : `${this.play.name} is lost.`, true); }
    this.sound?.('boom', p, 2);
  }
  explode(at: THREE.Vector3, s: Shell) {
    const big = s.kind === 'bomb' ? 3.5 : s.kind === 'he' ? 1.6 : s.splash > 6 ? 2 : 1;
    this.fx.explosion(at, big, true);
    if (s.splash > 0) for (const u of this.units) {
      if (!u.alive) continue; const d = this.unitPos(u).distanceTo(at);
      if (d < s.splash) this.damage(u, s.dmg * (s.kind === 'bomb' ? 1 : 0.5) * (1 - d / s.splash), s.owner, at);
    }
    if (s.splash > 0) for (const p of this.props) if (p.alive) { const d = Math.max(0, p.pos.distanceTo(at) - p.r); if (d < s.splash) this.hurtProp(p, s.dmg * (s.kind === 'bomb' ? 1.2 : 0.4) * (1 - d / s.splash), s.owner); }
    if (s.kind === 'bomb' || s.dmg > 700) cutLine(this, at.x, at.z, 7);
    if (big >= 1.5) { this.W.knockTrees(at.x, at.z, s.splash * 0.6); this.W.dressing.crush(at.x, at.z, s.splash * 0.5); }
    // houses: the blow takes out the wall it lands on; enough blows, or enough wall gone, and the rest comes down
    for (const h of this.W.houses) if (!h.ruined && Math.hypot(h.x - at.x, h.z - at.z) < Math.hypot(h.w, h.d) / 2 + 1 + s.splash * 0.4) {
      h.hp -= s.dmg * (s.kind === 'bomb' ? 2 : 0.6); const p = h.obj.group.worldToLocal(at.clone()), n = h.obj.hit(p, s.kind === 'bomb' ? 4 : 0.9 + Math.min(1.5, s.dmg / 260) + s.splash * 0.06, big);
      if (n) for (let i = 0; i < 3; i++) this.fx.smoke(at.clone().add(new THREE.Vector3((this.R() - 0.5) * 3, this.R() * 2, (this.R() - 0.5) * 3)), false, 1.3);
      if (h.hp <= 0 || h.obj.standing < 0.5) this.collapse(h, p);
    }
    this.sound?.('boom', at, big);
  }
  collapse(h: BattleWorld['houses'][number], from = new THREE.Vector3(0, h.h * 0.4, 0)) {
    h.ruined = true; h.obj.collapse(from, 0.8); const y = heightAt(this.T, h.x, h.z);
    for (let i = 0; i < 9; i++) this.fx.smoke(new THREE.Vector3(h.x + (this.R() - 0.5) * h.w * 1.3, y + 0.8 + this.R() * h.h * 0.6, h.z + (this.R() - 0.5) * h.d * 1.3), false, 2.2);
    this.sound?.('boom', new THREE.Vector3(h.x, y, h.z), 1.4); this.W.marks.press(h.x, h.z, Math.max(h.w, h.d) * 0.85, 0.94);
    this.P.remove(h.body); h.body = this.P.box(h.x, y + h.h * 0.09, h.z, h.w * 0.9, h.h * 0.18, h.d * 0.9, h.rot, 'house'); // the rubble stays: low cover, too steep to drive over at speed
  }

  // ---------------------------------------------------------------- frames and steps
  private acc = 0; private held = { fire: false, bomb: false, missile: false }; private poses = new WeakMap<object, Pose>();
  private missileMeshes: THREE.Group[] = [];
  /** where the camera was last frame: links and wheels only turn on tanks close enough to see */
  readonly eye = new THREE.Vector3();
  /** one drawn frame: the war runs in fixed 1/60 s steps whatever the screen's refresh rate, and what is drawn sits
   *  between the last two steps, so motion is smooth at 120 Hz and the same battle at 30. A press waits for the next step. */
  advance(dt: number, input: BattleInput) {
    const H = this.held; H.fire ||= input.fire; H.bomb ||= input.bomb; H.missile ||= input.missile;
    this.acc = Math.min(this.acc + dt, STEP * 4);
    while (this.acc >= STEP - 1e-6) {
      this.sync(); this.remember();
      this.step(STEP, { ...input, ...H }); this.after?.(STEP); H.fire = H.bomb = H.missile = false; this.acc = Math.max(0, this.acc - STEP);
    }
    this.pose(this.acc / STEP);
  }
  private poseOf(o: object, p: { x: number; y: number; z: number }, q: { x: number; y: number; z: number; w: number } | null, yaw = 0, pitch = 0) {
    let s = this.poses.get(o); if (!s) { s = { p: new THREE.Vector3(), q: new THREE.Quaternion(), yaw: 0, pitch: 0 }; this.poses.set(o, s); }
    s.p.set(p.x, p.y, p.z); if (q) s.q.set(q.x, q.y, q.z, q.w); s.yaw = yaw; s.pitch = pitch;
  }
  private remember() {
    for (const u of this.units) this.poseOf(u, u.model.group.position, u.model.group.quaternion, u.yaw, u.pitch);
    for (const p of this.planes) this.poseOf(p.a, p.a.pos, p.a.q); if (this.plane) this.poseOf(this.plane.a, this.plane.a.pos, this.plane.a.q);
    for (const m of this.missiles) this.poseOf(m, m.pos, null);
  }
  /** set the models k of the way from the last step's start to its end */
  private pose(k: number) {
    this.sync();
    const back = (o: object, g: THREE.Object3D) => { const s = this.poses.get(o); if (!s || s.p.distanceToSquared(g.position) > 400) return null; g.position.lerpVectors(s.p, g.position, k); return s; }; // (a jump, like a respawn, is not smeared)
    const q = new THREE.Quaternion(), turn = (g: THREE.Object3D, s: Pose | null) => { if (s) { q.copy(g.quaternion); g.quaternion.slerpQuaternions(s.q, q, k); } };
    for (const u of this.units) { const s = back(u, u.model.group); turn(u.model.group, s); if (s) { let d = u.yaw - s.yaw; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2; u.model.turret.rotation.y = s.yaw + d * k; u.model.gun.rotation.x = -(s.pitch + (u.pitch - s.pitch) * k); } }
    for (const u of this.units) { const d = u.model.group.position.distanceTo(this.eye), f = d > 140; u.model.far(d); if (!f) u.model.roll(); }
    for (const p of this.planes) turn(p.model.group, back(p.a, p.model.group)); if (this.plane) turn(this.plane.model.group, back(this.plane.a, this.plane.model.group));
    this.missiles.forEach((m, i) => { const g = this.missileMeshes[i] ??= (() => { const n = makeMissile(); this.scene.add(n); return n; })(); g.visible = true; g.position.copy(m.pos); back(m, g); g.lookAt(tmp.copy(g.position).add(m.vel)); });
    for (let i = this.missiles.length; i < this.missileMeshes.length; i++) this.missileMeshes[i].visible = false;
  }
  /** where a tank is drawn this frame (its hull centre): cameras follow this, not the raw physics */
  drawnPos(u: Unit) { return u.model.group.position.clone().addScaledVector(tmp.set(0, 1, 0).applyQuaternion(u.model.group.quaternion), rideOf(u)); }

  /** the enemy missile closest to hitting you (in the air or in the Maus), if any is really coming */
  incoming(): { pos: THREE.Vector3; dist: number; eta: number } | null {
    const me = this.plane ? this.plane.a.pos : this.player.alive ? this.unitPos(this.player) : null; if (!me) return null;
    let best: { pos: THREE.Vector3; dist: number; eta: number } | null = null;
    for (const m of this.missiles) {
      if (m.team === 0 || m.decoy || !m.target || (this.plane ? m.target !== this.plane.a : m.target.pos.distanceTo(me) > 14)) continue;
      const to = me.clone().sub(m.pos), dist = to.length(), eta = dist / Math.max(30, m.vel.dot(to) / Math.max(1, dist)); if (!best || eta < best.eta) best = { pos: m.pos, dist, eta };
    }
    return best;
  }
  private flyT = 0; private straightT = 0; turningBack = false;
  /** the mountains round the valley are the edge of the battle: near it the pilot banks round for home and climbs clear,
   *  instead of letting you fly off the map or into the rim */
  private edgeTurn(a: Aircraft, c: Ctrl, dt: number): Ctrl {
    const f = a.forward(), out = Math.max(Math.abs(a.pos.x), Math.abs(a.pos.z)), home = Math.atan2(-a.pos.x, -a.pos.z), h = Math.atan2(f.x, f.z);
    let d = home - h; d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
    if (this.turningBack ? Math.abs(d) < 0.7 && out < HALF - 200 : !(Math.abs(d) > 1.2 && (out > HALF - 240 || (out > HALF - 620 && this.rimAhead(a))))) { this.turningBack = false; return c; }
    if (!this.turningBack) { this.turningBack = true; this.event('info', a.pos, 'Edge of the battle: turning back', true); }
    // turning left (d > 0) is a left bank; the extra turn about the vertical keeps the circle inside the map
    const side = d > 0 ? -1 : 1, bank = Math.atan2(-a.right().y, a.up().y), clear = a.pos.y - Math.max(heightAt(this.T, a.pos.x, a.pos.z), heightAt(this.T, a.pos.x + f.x * 160, a.pos.z + f.z * 160));
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -side * 0.75 * dt); a.q.premultiply(q); a.vel.applyQuaternion(q);
    return { ...c, roll: Math.max(-0.7, Math.min(0.7, (side * 0.9 - bank) * 1.3)), pitch: Math.max(-0.4, Math.min(0.8, (clear < 120 ? 0.45 : 0.05) * 2 - f.y * 1.5)), yaw: 0 };
  }
  /** is there a mountainside higher than the plane within the next few seconds of flight? */
  private rimAhead(a: Aircraft) { for (let t = 1; t <= 4; t += 0.5) if (heightAt(this.T, a.pos.x + a.vel.x * t, a.pos.z + a.vel.z * t) > a.pos.y + a.vel.y * t - 25) return true; return false; }
  /** seconds until the plane meets the ground on its present course, if that is soon */
  groundWarning() { const a = this.plane?.a; if (!a || a.landed) return null; for (let t = 0.3; t <= 2.6; t += 0.3) if (a.pos.y + a.vel.y * t < heightAt(this.T, a.pos.x + a.vel.x * t, a.pos.z + a.vel.z * t) + 6) return t; return null; }
  /** damage to an aircraft; yours never loses more than PLANE_MAX_HIT of its strength to one hit */
  private hurtPlane(pa: Aircraft, dmg: number) { pa.hp -= pa === this.plane?.a ? Math.min(dmg, pa.maxHp * PLANE_MAX_HIT) : dmg; }
  planeFlares(a: Aircraft) { if (a.flares <= 0 || a.flareCd > 0) return false; a.flares--; a.flareCd = 1.5; this.launchFlares(a.team, a.pos, a.vel); return true; }

  // ---------------------------------------------------------------- the simulation step
  /** the range watches each shot leave */
  onShot?: (s: Shell) => void; after?: (dt: number) => void;
  sound?: (kind: string, at: THREE.Vector3, size: number) => void;
  step(dt: number, input: BattleInput) {
    if (this.state !== 'play') return;
    this.t += dt; this.planeCd = Math.max(0, this.planeCd - dt);
    const pl = this.player;
    // the player's tank
    if (pl.alive) {
      const tr = pl.tracks > 0 ? 0 : 1, N = this.now, push = N.boost > 0 ? N.fast : 1, lame = pl.engine > 0 && N.boost <= 0 ? 0.5 : 1, st = N.brace > 0 ? 0 : 1;
      if (!pl.parked) { pl.body.drive(input.throttle * tr * st, input.steer * (pl.tracks > 0 ? 0.25 : 1) * st, dt, { accel: push * lame * (push > 1 ? 1.5 : 1), vmax: push * lame }); if (input.aim) this.aimAt(pl, input.aim, dt); if (input.fire) this.fire(pl); }
      else pl.body.drive(0, 0, dt);
    } else if (this.lives > 0) { this.respawnT -= dt; if (this.respawnT <= 0) this.respawnPlayer(); }
    this.stepTricks(dt); this.look(dt);
    // the plane
    if (this.plane && input.flight) {
      const a = this.plane.a, was = a.forward(); this.flyT += dt;
      const r = a.step(dt, this.edgeTurn(a, input.flight, dt), heightAt(this.T, a.pos.x, a.pos.z));
      this.straightT = was.angleTo(a.forward()) / dt < 0.12 ? this.straightT + dt : Math.max(0, this.straightT - dt * 5);
      if (input.guns) this.planeGuns(a);
      if (input.bomb) this.planeBomb(a);
      if (input.missile) this.planeMissile(a, this.lockTarget());
      if (r === 'crash' || !a.alive) { this.fx.explosion(a.pos.clone(), 2, true); this.land('down'); }
    }
    for (const u of this.units) {
      if (!u.alive) { u.wreckT += dt; if (u.wreckT < 30 && Math.random() < dt * 4) this.fx.smoke(this.unitPos(u).add(new THREE.Vector3(0, 2, 0)), true, 1.4); if (u.wreckT < 8 && Math.random() < dt * 10) this.fx.fire(this.unitPos(u).add(new THREE.Vector3(0, 1.5, 0))); u.body.drive(0, 0, dt); continue; }
      u.reload = Math.max(0, u.reload - dt); u.tracks = Math.max(0, u.tracks - dt); u.jam = Math.max(0, u.jam - dt); u.flareCd = Math.max(0, u.flareCd - dt); u.repairCd = Math.max(0, u.repairCd - dt); u.engine = Math.max(0, u.engine - dt); u.breech = Math.max(0, u.breech - dt); u.shown = Math.max(0, u.shown - dt); u.inkCd = Math.max(0, u.inkCd - dt);
      if (u.engine > 0 && Math.random() < dt * 5) this.fx.smoke(this.unitPos(u).add(new THREE.Vector3(-u.body.forward().x * 2, 1.6, -u.body.forward().z * 2)), true, 0.6);
      if (!u.player) this.ai(u, dt);
      // tracks knock trees down; dust behind moving tanks
      const p = u.body.chassis.position, sp = Math.abs(u.body.speed);
      if (sp > 1.2 && this.W.knockTrees(p.x, p.z, u.st.spec.len * 0.45, p.x - u.body.forward().x, p.z - u.body.forward().z) > 0) { u.body.chassis.velocity.scale(0.9, u.body.chassis.velocity); this.sound?.('crack', new THREE.Vector3(p.x, p.y, p.z), 0.6); }
      if (sp > 1 && this.W.dressing.crush(p.x, p.z, u.st.spec.wid * 0.7, u.body.forward().x, u.body.forward().z)) this.sound?.('crack', new THREE.Vector3(p.x, p.y, p.z), 0.35);
      if (sp > 2) this.fx.dust(new THREE.Vector3(p.x - u.body.forward().x * u.st.spec.len * 0.5, heightAt(this.T, p.x, p.z) + 0.6, p.z - u.body.forward().z * u.st.spec.len * 0.5), Math.min(1, sp / 10) * 0.6);
      // fell in deep water or out of the map: drown out
      if (p.y < this.T.waterY - 3) this.kill(u, null);
    }
    this.P.step(dt);
    for (const u of this.units) { const v = u.body.speed, t = u.body.yawRate * u.st.spec.wid * 0.4, R = u.model.run; R[0] += (v + t) * dt; R[1] += (v - t) * dt; u.model.barrel.position.z *= Math.exp(-dt * 4.5);
      const c = u.body.chassis.position, f = u.body.forward(); if (!u.alive || u.parked || c.y - heightAt(this.T, c.x, c.z) > u.st.spec.hgt + 0.9) continue;
      const [tx, tw] = tankTracks(u.kind), fl = Math.hypot(f.x, f.z) || 1, dx = f.x / fl, dz = f.z / fl, b = -u.st.spec.len * 0.3; for (const s of [-1, 1]) this.W.marks.roll(u.id + (s < 0 ? 'l' : 'r'), c.x + dx * b + dz * s * tx, c.z + dz * b - dx * s * tx, dx, dz, tw); } // each track runs at its own speed, so a turn on the spot counter-rotates them
    this.sync();
    this.stepShells(dt);
    this.stepMines(dt);
    this.stepAir(dt);
    this.stepObjectives(dt);
    this.fx.update(dt);
    for (const e of this.events) e.t += dt;
    for (const h of this.hurts) h.t += dt; if (this.hurts.length) this.hurts = this.hurts.filter((h) => h.t < 2.4);
    this.events = this.events.filter((e) => e.t < 2.5);
  }
  /** where you come back, when the battle has a place of its own for it */
  base: THREE.Vector3 | null = null;
  private respawnPlayer() {
    // back on the road a little way behind where she was lost, not at the far end of the valley
    const old = this.player, base = this.base ?? this.roadAt(Math.min(0.97, this.roadProgress(this.unitPos(old)) + 0.16));
    old.body.remove(); this.scene.remove(old.model.group); this.units.splice(this.units.indexOf(old), 1); this.bodyUnit.delete(old.body.chassis);
    this.player = this.spawn(this.play.id, 0, base, Math.PI, { player: true }); this.event('info', base, `${this.play.name} is bailed out and back in the fight.`, true);
  }
  private sync() {
    for (const u of this.units) {
      u.model.turret.rotation.y = u.yaw; u.model.gun.rotation.x = -u.pitch;
      const c = u.body.chassis; u.model.group.position.set(c.position.x, c.position.y, c.position.z); u.model.group.quaternion.set(c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w);
      u.model.group.position.addScaledVector(tmp.set(0, 1, 0).applyQuaternion(u.model.group.quaternion), -rideOf(u)); // down the hull's own height, so the tracks meet the ground on any slope
    }
    for (const p of this.planes) { p.model.group.position.copy(p.a.pos); p.model.group.quaternion.copy(p.a.q); p.model.prop.rotation.z += 1.2; p.model.group.visible = p.a.alive; }
    if (this.plane) { this.plane.model.group.position.copy(this.plane.a.pos); this.plane.model.group.quaternion.copy(this.plane.a.q); this.plane.model.prop.rotation.z += 0.9 + this.plane.a.throttle; }
  }
  private stepShells(dt: number) {
    const sub = 2, h = dt / sub;
    for (let k = 0; k < sub; k++) for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i]; s.life -= h;
      const prev = s.pos.clone();
      stepBallistic(s.pos, s.vel, PROJ[s.kind].drag, h);
      let done = s.life <= 0 || Math.abs(s.pos.x) > HALF || Math.abs(s.pos.z) > HALF;
      // planes are spheres
      if (!done && (s.kind === 'bullet' || s.kind === 'flak')) {
        for (const pa of [...this.planes.map((p) => p.a), ...(this.plane ? [this.plane.a] : [])]) if (pa.alive && pa.team !== s.team && segDist(prev, s.pos, pa.pos) < (s.kind === 'flak' ? 9 : 4)) {
          if (pa === this.plane?.a) this.struck(s.pos.clone().addScaledVector(s.vel, -0.5), 0.3); this.hurtPlane(pa, pa === this.plane?.a ? s.dmg * (s.kind === 'flak' ? 0.22 : 0.3) : s.dmg); this.fx.spark(pa.pos.clone(), 4); if (s.kind === 'flak') this.fx.smoke(s.pos.clone(), true, 0.6);
          if (pa.hp <= 0 && pa.alive) this.planeDown(pa, s.owner);
          done = true; break;
        }
        if (s.kind === 'flak' && !done && s.life < 11.2 && this.plane && s.pos.distanceTo(this.plane.a.pos) < 30) { this.fx.smoke(s.pos.clone(), true, 0.8); this.plane.a.hp -= 1.5; this.struck(s.pos, 0.1); done = true; if (this.plane.a.hp <= 0) this.planeDown(this.plane.a, s.owner); }
      }
      if (!done) {
        const r = this.P.ray(new CANNON.Vec3(prev.x, prev.y, prev.z), new CANNON.Vec3(s.pos.x, s.pos.y, s.pos.z), s.owner && 'body' in s.owner ? s.owner.body.chassis : undefined);
        if (r.hasHit) {
          const pt = new THREE.Vector3(r.hitPointWorld.x, r.hitPointWorld.y, r.hitPointWorld.z), n = new THREE.Vector3(r.hitNormalWorld.x, r.hitNormalWorld.y, r.hitNormalWorld.z);
          const u = r.body ? this.bodyUnit.get(r.body) : undefined;
          if (u) { const res = this.hitTank(u, s, pt, n); if (res === 'bounce') continue; if (s.kind === 'he' || s.kind === 'bomb') this.explode(pt, s); }
          else if (r.body && this.bodyProp.has(r.body)) { const p = this.bodyProp.get(r.body)!; this.hitProp(p, s, pt, n); if (s.kind === 'he' || s.kind === 'bomb') this.explode(pt, s); }
          else if (s.kind === 'bullet' || s.kind === 'flak') { this.fx.dust(pt, 1); }
          else if (s.kind === 'ap' && s.bounced < 1 && Math.acos(Math.min(1, -s.vel.clone().normalize().dot(n))) > 1.3) { s.vel.reflect(n).multiplyScalar(0.5); s.bounced++; s.pos.copy(pt).addScaledVector(n, 0.4); this.fx.dust(pt, 1); continue; }
          else this.explode(pt, s);
          done = true;
        } else if (s.pos.y < heightAt(this.T, s.pos.x, s.pos.z) - 0.5) { this.explode(s.pos.clone().setY(heightAt(this.T, s.pos.x, s.pos.z)), s); done = true; }
      }
      if (done) this.shells.splice(i, 1);
      else if ((s.kind === 'ap' || s.kind === 'he') && Math.random() < 0.6) this.fx.tracer(prev, s.pos, s.team === 0 ? 0xffe0a0 : 0xffb080);
      else if (s.kind === 'bullet' && Math.random() < 0.35) this.fx.tracer(prev, s.pos, 0xfff0c0);
    }
  }
  private stepMines(dt: number) {
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const m = this.mines[i]; m.armed -= dt; if (m.armed > 0) continue;
      const car = this.cars.find((c) => c.alive && c.car!.on && m.team !== c.team && Math.hypot(c.pos.x - m.pos.x, c.pos.z - m.pos.z) < 5.5);
      if (car) { this.fx.explosion(m.pos.clone(), 2.2, true); this.hurtProp(car, 900, this.player); this.trainWait = Math.max(this.trainWait, 14); this.event('mine', m.pos, 'Mine! The train has stopped', true); this.scene.remove(m.obj); this.mines.splice(i, 1); this.sound?.('boom', m.pos, 2); continue; }
      for (const u of this.units) if (u.alive && u.team !== m.team && !u.parked && this.unitPos(u).distanceTo(m.pos) < u.st.spec.len * 0.55) {
        this.fx.explosion(m.pos.clone(), 1.8, true); this.damage(u, 480, m.team === 0 ? this.player : null, m.pos); u.tracks = 10;
        this.event('mine', m.pos, u.player ? 'You hit a mine!' : 'Mine!', true); this.scene.remove(m.obj); this.mines.splice(i, 1); this.sound?.('boom', m.pos, 1.5); break;
      }
    }
  }
  planeDown(pa: Aircraft, by: Shell['owner']) {
    pa.alive = false; this.fx.explosion(pa.pos.clone(), 1.8, false);
    if (pa === this.plane?.a) { this.land('down'); return; }
    if (by === this.plane?.a || by === this.player) { this.kills++; this.planeKills++; this.event('planedown', pa.pos, 'Fighter down!', true); }
    const p = this.planes.find((q) => q.a === pa); if (p) p.respawn = this.def.kind === 'air' && this.planeKills < this.need ? 25 : -1;
  }
  private threatCd = 6; // the fighters take turns: at least 10 s between missiles at your plane
  private stepAir(dt: number) {
    this.threatCd = Math.max(0, this.threatCd - dt);
    // flares
    for (const f of this.flares) { f.life -= dt; f.vel.y -= 6 * dt; f.pos.addScaledVector(f.vel, dt); if (Math.random() < 0.6) this.fx.flare(f.pos.clone(), new THREE.Vector3(0, -1, 0)); }
    this.flares = this.flares.filter((f) => f.life > 0);
    // enemy (and friendly) fighters
    const myPlane = this.plane?.a ?? null;
    for (const p of this.planes) {
      const a = p.a; if (p.ring) { if (a.alive) fly(a, p.ring, this.t, heightAt(this.T, p.ring.x, p.ring.z)); continue; }
      if (!a.alive) { if (p.respawn > 0) { p.respawn -= dt; if (p.respawn <= 0) { this.scene.remove(p.model.group); this.planes.splice(this.planes.indexOf(p), 1); this.spawnFighter(1); break; } } continue; }
      // targets: your plane if you're flying, else your tankettes (the Maus is dug in or under fire from above)
      let target: { pos: THREE.Vector3; vel: THREE.Vector3 } | null = null;
      if (myPlane && a.team !== 0) target = myPlane;
      else { const g = this.units.filter((u) => u.alive && u.team !== a.team && !u.parked).sort((x, y) => this.unitPos(x).distanceTo(a.pos) - this.unitPos(y).distanceTo(a.pos))[0]; if (g) target = { pos: this.unitPos(g).add(new THREE.Vector3(0, 2, 0)), vel: new THREE.Vector3(g.body.chassis.velocity.x, 0, g.body.chassis.velocity.z) }; }
      const { c, fire } = aiPilot(a, target, myPlane && a.team !== 0 ? myPlane : null, heightAt(this.T, a.pos.x, a.pos.z), this.t + a.pos.x);
      const r = a.step(dt, c, heightAt(this.T, a.pos.x, a.pos.z));
      if (r === 'crash') { this.planeDown(a, null); continue; }
      // one fighter presses the attack on you at a time (the nearest); the others circle for their turn
      const turn = target !== myPlane || !this.planes.some((o) => o !== p && o.a.alive && o.a.team === a.team && o.a.pos.distanceToSquared(target!.pos) < a.pos.distanceToSquared(target!.pos));
      if (fire && turn && Math.sin(this.t * 2.4 + this.planes.indexOf(p) * 2.1) > 0.2) this.planeGuns(a, 0.022); // short bursts, not a hose
      if (target && a.missiles > 0 && a.missileCd <= 0 && target.pos.distanceTo(a.pos) < 1400 && (target !== myPlane || this.threatCd <= 0) && this.R() < dt * 0.15) { if (target === myPlane) this.threatCd = 10; this.planeMissile(a, target === myPlane ? myPlane : { pos: target.pos.clone() }); if (target === myPlane || this.player.alive) this.event('info', a.pos, 'Missile launch!', true); }
    }
    // missiles
    const allFlares = this.flares.map((f) => ({ pos: f.pos, team: f.team }));
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i]; steerMissile(m, dt, allFlares); this.fx.trail(m.pos);
      let hit = false;
      for (const pa of [...this.planes.map((p) => p.a), ...(this.plane ? [this.plane.a] : [])]) if (pa.alive && pa.team !== m.team && pa.pos.distanceTo(m.pos) < 8) { if (pa === this.plane?.a) this.struck(pa.pos.clone().addScaledVector(m.vel, -1), 0.9); this.hurtPlane(pa, m.dmg); if (pa === this.plane?.a && pa.hp > 0) this.event('info', pa.pos, 'Hit! The plane is badly holed.', true); if (pa.hp <= 0) this.planeDown(pa, m.team === 0 ? this.plane?.a ?? this.player : null); hit = true; this.fx.explosion(m.pos.clone(), 1.2, false); break; }
      if (!hit) for (const u of this.units) if (u.alive && u.team !== m.team && this.unitPos(u).distanceTo(m.pos) < u.st.spec.len * 0.6) { this.hitTank(u, { pos: m.pos, vel: m.vel, team: m.team, dmg: m.dmg, pen: 220, splash: 6, owner: m.team === 0 ? this.plane?.a ?? null : null, life: 1, kind: 'he', bounced: 1 }, m.pos.clone(), m.vel.clone().normalize().negate()); this.fx.explosion(m.pos.clone(), 1.4, true); hit = true; break; }
      if (!hit) for (const p of this.props) if (p.alive && p.team !== m.team && p.pos.distanceTo(m.pos) < p.r + 1.5) { this.hurtProp(p, m.dmg, m.team === 0 ? this.plane?.a ?? this.player : null); this.fx.explosion(m.pos.clone(), 1.4, true); hit = true; break; }
      if (!hit && m.pos.y < heightAt(this.T, m.pos.x, m.pos.z)) { this.fx.explosion(m.pos.clone(), 1.2, true); hit = true; }
      if (hit || m.life <= 0) this.missiles.splice(i, 1);
    }
    // AI flak: puffer flak tanks shoot at any plane in range
    for (const u of this.units) if (u.alive && u.st.role === 'flak' && !u.player && !u.tame) {
      const targets = [...(myPlane && u.team === 1 ? [myPlane] : []), ...this.planes.filter((p) => p.a.alive && p.a.team !== u.team).map((p) => p.a)];
      const tgt = targets.find((pa) => pa.pos.distanceTo(this.unitPos(u)) < 1600); if (!tgt) continue;
      const lp = this.leadPos(u, tgt.pos, tgt.vel);
      if (tgt === myPlane) {
        // gunners need time to find you, and a plane that keeps turning keeps them guessing: the bursts walk in on a
        // straight course over about seven seconds and scatter again when you turn
        if (this.flyT < 5) continue;
        const miss = Math.min(95, tgt.pos.distanceTo(this.unitPos(u)) * 0.075) * (1.6 - 1.1 * Math.min(1, this.straightT / 7)), w = this.t * 1.7 + u.id * 2.1;
        lp.add(tmp.set(Math.sin(w) * miss, Math.sin(w * 1.31 + 1) * miss * 0.7, Math.cos(w * 0.83) * miss));
      }
      if (this.aimAt(u, lp, dt) < 0.08) this.fire(u);
    }
  }
  private stepObjectives(dt: number) {
    this.script.step(this, dt);
    for (const p of this.props) if (!p.alive && p.burnT > 0) { p.burnT -= dt; if (Math.random() < dt * 9) this.fx.smoke(p.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * p.r, 1, (Math.random() - 0.5) * p.r)), true, 2.2); if (p.burnT > 12 && Math.random() < dt * 12) this.fx.fire(p.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * p.r, 0, (Math.random() - 0.5) * p.r))); }
    // wrecks of older battles still smoulder on the skyline
    for (const w of this.W.dressing.wrecks) if (w.smokes && Math.random() < dt * 1.1) this.fx.column(w.pos);
    if (this.lives <= 0 && !this.player.alive) this.end(false);
  }
  /** rings on the ground change hands by who stands in them */
  capture(dt: number) {
    for (const o of this.objectives) {
      const near = (team: number) => this.units.filter((u) => u.alive && u.team === team && !u.parked && this.unitPos(u).distanceTo(o.pos) < o.r).length;
      const a = near(0), b = near(1), d = Math.max(-4, Math.min(4, a - b)) * dt * 0.06, prev = o.owner; o.cap = Math.max(-1, Math.min(1, o.cap - d));
      if (o.cap <= -1) o.owner = 0; else if (o.cap >= 1) o.owner = 1; else if (Math.abs(o.cap) < 0.05) o.owner = -1;
      if (prev !== o.owner && o.owner >= 0) this.event('cap', o.pos, o.owner === 0 ? `${o.name} captured` : `${o.name} lost`, true);
    }
  }
  /** objectives that are something to destroy are done when it is gone */
  tickOff() { for (const o of this.objectives) if (o.owner === 1 && ((o.unit && !o.unit.alive) || (o.prop && !o.prop.alive))) { o.owner = 0; this.event('cap', o.pos, `${o.name} ${o.kind === 'ace' ? 'beaten' : 'destroyed'}`, true); } }
  /** a wagon's gun: the flak looks up first, the gun wagon shoots at tanks */
  carGun(c: Prop, heading: number, dt: number) {
    const K = c.car!, t = K.turret!, from = c.pos.clone().setY(c.pos.y + 1.9), flak = K.kind === 'flak', a = this.plane?.a;
    let to: THREE.Vector3 | null = null, d = 0; if (flak && a && a.pos.distanceTo(from) < 1300 && this.flyT > 5) { d = a.pos.distanceTo(from); const m = Math.min(80, d * 0.07) * (1.6 - 1.1 * Math.min(1, this.straightT / 7)), w = this.t * 1.7; const L = intercept(from, ZERO, a.pos, a.vel, 700, PROJ.flak.drag); to = a.pos.clone().addScaledVector(a.vel, L ? L.t : 0).add(tmp.set(Math.sin(w) * m, Math.sin(w * 1.31 + 1) * m * 0.7, Math.cos(w * 0.83) * m)); }
    else { let bd = flak ? 420 : 620; for (const u of this.units) if (u.alive && u.team === 0 && !u.parked) { const q = this.unitPos(u), k = q.distanceTo(from); if (k < bd && !this.inked(from, q)) { bd = d = k; const v = u.body.chassis.velocity, f = k / (flak ? 700 : 400); to = q.add(new THREE.Vector3(v.x * f, 0.8, v.z * f)); } } }
    if (!to) return; const want = Math.atan2(to.x - from.x, to.z - from.z) - heading; let dy = want - t.rotation.y; dy -= Math.round(dy / 6.2832) * 6.2832; t.rotation.y += Math.max(-dt * 0.8, Math.min(dt * 0.8, dy)); if (K.cd > 0 || Math.abs(dy) > 0.08) return;
    const dir = layOn(from, to, flak ? 700 : 400, PROJ[flak ? 'flak' : 'ap'].drag); if (!dir) return; const sp = flak ? 0.01 : 0.014; dir.x += (this.R() - 0.5) * sp; dir.y += (this.R() - 0.5) * sp * 0.6; dir.z += (this.R() - 0.5) * sp; dir.normalize(); const mz = from.clone().addScaledVector(dir, 4.2);
    if (!flak) { const r = this.P.ray(new CANNON.Vec3(mz.x, mz.y, mz.z), new CANNON.Vec3(to.x, to.y, to.z)); if (r.hasHit && !this.bodyUnit.has(r.body!)) { K.cd = 0.5; return; } }
    K.cd = flak ? 0.28 : 5.5 * (this.heroic ? 0.8 : 1); this.shells.push({ pos: mz.clone(), vel: dir.multiplyScalar(flak ? 700 : 400), team: 1, dmg: flak ? 22 : 230, pen: flak ? 35 : 185, splash: flak ? 0 : 3, owner: null, life: 14, kind: flak ? 'flak' : 'ap', bounced: 0 }); this.fx.muzzle(mz, dir.clone().normalize(), flak ? 0.4 : 1.1); this.sound?.('fire', mz, flak ? 0.4 : 1);
  }
  end(won: boolean) { if (this.state !== 'play') return; this.state = won ? 'won' : 'lost'; }

  // ---------------------------------------------------------------- AI
  private pathCd = 0;
  /** how far this crew can make out that one: haze, dark, a starshell overhead, or a muzzle flash */
  private sees(u: Unit, e: Unit, me: THREE.Vector3, p: THREE.Vector3) { const d = p.distanceTo(me), S = this.W.mood.sight, far = e.shown > 0 || this.lit(p) ? 900 : Math.min(900, S * 1.15); return d < far && !this.inked(me, p) && this.los(u, e); }
  private ai(u: Unit, dt: number) {
    const A = u.ai, me = this.unitPos(u); if (u.tame) { A.target = null; A.mark = null; } if (u.quarter || u.hulk) { u.body.drive(0, 0, dt); return; }
    A.think -= dt;
    if (A.think <= 0) {
      A.think = 0.6 + this.R() * 0.4; const far = u.st.role === 'artillery';
      // pick a target: the nearest enemy this crew can see, within range
      let best: Unit | null = null, bd = far ? 1600 : 900;
      for (const e of this.units) if (e.alive && e.team !== u.team && !e.parked && !e.quarter) { const p = this.unitPos(e), d = p.distanceTo(me); if (d < bd && d > (far ? 60 : 0) && (far ? !this.inked(me, p) : this.sees(u, e, me, p))) { bd = d; best = e; } }
      if (best !== A.target) { A.target = best; A.err = this.heroic && u.team === 1 ? 0.7 : 1; }
      // or something that can be shot at but isn't a tank: the lantern, a wagon
      if (u.st.role !== 'flak') { let m: Prop | null = null, md = 460; for (const p of this.props) if (p.alive && p.team !== u.team && (p.kind !== 'dump' || this.objectives.some((o) => o.prop === p && o.kind === 'site')) && (!p.car || p.car.on)) { const d = p.pos.distanceTo(me); if (d < md) { md = d; m = p; } } A.mark = m && (!best || (p2(m) && bd > 150)) ? m : null; }
      // where to go
      if (u.truck) { const dest = this.objectives[0]; const k = this.roadProgress(me); A.goal = u.arrived ? dest.pos : this.roadAt(Math.max(0, k - 0.025)); }
      else if (A.hold && !(u.kind === 'octopus' && A.move)) A.goal = A.hold.distanceTo(me) > 25 ? A.hold : null;
      else if (u.st.role === 'sniper' && A.target && bd < 750 && !A.move) A.goal = null;
      else {
        const g = this.script.goal?.(this, u); A.goal = g !== undefined ? g : A.move ?? (A.target ? this.unitPos(A.target) : this.roadAt(u.team === 1 ? 0.6 : 0.3));
        if (A.goal && !A.move && ((A.target && bd < 250) || (A.mark && A.mark.pos.distanceTo(me) < 210)) && !far) A.goal = null; // close enough to fight: stand and shoot
      }
      if (A.move && !u.tame && A.move.distanceTo(me) < 16) A.move = null;
      // lay a mine on the road now and then (crab crews); squids ink when someone is looking at them
      A.mineT -= 0.8; if (A.mineT <= 0 && u.mines > 0 && this.roadProgress(me) > 0 && distToPolyline(me.x, me.z, this.T.road).d < 8) { A.mineT = 40 + this.R() * 40; this.layMine(u); }
      if (u.kind === 'squid' && u.inkCd <= 0 && best && bd < 420) { u.inkCd = u.ace ? 24 : this.def.kind === 'works' ? 26 : 50; const f = u.body.forward(); this.ink(me.clone().add(new THREE.Vector3(f.x * 6, 0, f.z * 6)), u.ace ? 20 : 15, this.heroic ? 15 : 11); }
    }
    // drive toward the goal: by the map when it is far, straight when it is near, steering around trouble
    let throttle = 0, steer = 0; const far = A.goal ? me.distanceTo(A.goal) : 0;
    if (A.goal && far > 12) {
      let to: { x: number; z: number } = A.goal;
      if (!u.truck && far > 90) {
        if ((!A.path.length || !A.to || A.to.distanceTo(A.goal) > 70) && this.t >= this.pathCd) { this.pathCd = this.t + 0.12; A.to = A.goal.clone(); A.path = this.nav.path(me.x, me.z, A.goal.x, A.goal.z, A.lane); }
        while (A.path.length > 1 && Math.hypot(A.path[0][0] - me.x, A.path[0][1] - me.z) < 20) A.path.shift(); if (A.path.length) to = { x: A.path[0][0], z: A.path[0][1] };
      } else A.path.length = 0;
      const f = u.body.forward(), want = Math.atan2(to.x - me.x, to.z - me.z), cur = Math.atan2(f.x, f.z);
      let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      steer = Math.max(-1, Math.min(1, -d * 2)); throttle = Math.abs(d) > 1.2 ? 0.2 : 1;
      // probe ahead for houses, rocks and cliffs
      const ahead = new CANNON.Vec3(me.x + f.x * 14, me.y + 1, me.z + f.z * 14), r = this.P.ray(new CANNON.Vec3(me.x, me.y + 1, me.z), ahead, u.body.chassis);
      const slope = heightAt(this.T, me.x + f.x * 10, me.z + f.z * 10) - heightAt(this.T, me.x, me.z);
      if ((r.hasHit && r.body !== this.P.ground) || slope > 4.5) steer = steer >= 0 ? 1 : -1;
      if (Math.abs(u.body.speed) < 0.4 && throttle > 0 && u.tracks <= 0) A.stuck += dt; else A.stuck = Math.max(0, A.stuck - dt);
      if (A.stuck > 2.5) { A.reverse = 2; A.stuck = 0; A.path.length = 0; }
      if (A.reverse > 0) { A.reverse -= dt; throttle = -1; steer = 0.7; }
    }
    // an eel has no turret: once it stands still it must turn its whole hull to bear
    if (u.kind === 'eel' && A.target && throttle === 0) { const f = u.body.forward(), p = this.unitPos(A.target); let d = Math.atan2(p.x - me.x, p.z - me.z) - Math.atan2(f.x, f.z); d -= Math.round(d / 6.2832) * 6.2832; if (Math.abs(d) > 0.12) steer = Math.max(-1, Math.min(1, -d * 2)); }
    u.body.drive(u.tracks > 0 ? 0 : throttle * (u.truck ? 0.75 : 1) * (u.engine > 0 ? 0.5 : 1), u.tracks > 0 ? 0 : steer, dt);
    // aim and shoot
    if (u.st.role === 'flak' || u.tame) return;
    const tgt = A.target?.alive && !A.target.quarter && !A.target.parked ? A.target : null;
    if (tgt && !(A.mark && p2(A.mark) && this.unitPos(tgt).distanceTo(me) > 150)) {
      const tp = this.unitPos(tgt).add(new THREE.Vector3(0, 1.2, 0)), v = tgt.body.chassis.velocity, lead = this.leadPos(u, tp, { x: v.x, y: 0, z: v.z }, u.st.lob ? 0.7 : 1);
      lead.x += (this.R() - 0.5) * A.err * 6; lead.z += (this.R() - 0.5) * A.err * 6;
      const off = this.aimAt(u, lead, dt);
      if (off < 0.04 && u.reload <= 0 && (u.st.role === 'artillery' || (this.los(u, tgt) && !this.inked(me, tp)))) { if (this.fire(u)) { A.err = Math.max(this.heroic && u.team === 1 ? 0.08 : 0.15, A.err * 0.7); this.afterShot(u, me); } }
    } else if (A.mark?.alive) {
      const p = A.mark, at = p.car ? this.leadPos(u, p.pos, p.body.velocity) : p.pos.clone(); at.x += (this.R() - 0.5) * 2; at.y += p.kind === 'lantern' ? 2 : 0.3;
      const mp = this.muzzlePos(u); if (this.aimAt(u, at, dt) < 0.03 && u.reload <= 0) { const r = this.P.ray(new CANNON.Vec3(mp.x, mp.y, mp.z), new CANNON.Vec3(p.pos.x, p.pos.y, p.pos.z), u.body.chassis); if (u.st.lob || !r.hasHit || this.bodyProp.get(r.body!) === p) this.fire(u); else A.goal ??= p.pos; }
    }
  }
  /** a named crew never fires twice from one place; common guns move after a few */
  private afterShot(u: Unit, me: THREE.Vector3) {
    if (!u.ace || (u.kind !== 'eel' && u.kind !== 'octopus')) return; u.ai.shots++; if (u.kind === 'octopus' && u.ai.shots % 3) return;
    for (let k = 0; k < 14; k++) { const a = this.R() * 6.283, d = 70 + this.R() * 90, x = me.x + Math.cos(a) * d, z = me.z + Math.sin(a) * d; if (this.open(x, z, 4)) { u.ai.move = new THREE.Vector3(x, heightAt(this.T, x, z), z); u.ai.path.length = 0; return; } }
  }
  roadProgress(p: THREE.Vector3) { const r = distToPolyline(p.x, p.z, this.T.road); return r.t / (this.T.road.length - 1); }
  los(a: Unit, b: Unit) {
    const p = this.muzzlePos(a), q = this.unitPos(b).add(new THREE.Vector3(0, 1.4, 0));
    const r = this.P.ray(new CANNON.Vec3(p.x, p.y, p.z), new CANNON.Vec3(q.x, q.y, q.z), a.body.chassis);
    return !r.hasHit || this.bodyUnit.get(r.body!) === b;
  }

  /** the bot pilot (tests and the demo): drive the Maus like an ally, aim at what it would aim at, keep firing */
  botInput(): BattleInput {
    const u = this.player; let aim: THREE.Vector3 | null = null, throttle = 0, steer = 0;
    if (u.alive) {
      const me = this.unitPos(u);
      const tgt = this.units.filter((e) => e.alive && e.team === 1 && !e.quarter).sort((a, b) => this.unitPos(a).distanceTo(me) - this.unitPos(b).distanceTo(me))[0];
      const near = tgt ? this.unitPos(tgt).distanceTo(me) : 1e9, prop = this.props.filter((p) => p.alive && p.team === 1 && (!p.car || p.car.on)).sort((a, b) => a.pos.distanceTo(me) - b.pos.distanceTo(me))[0];
      const goalObj = this.def.kind === 'assault' ? this.objectives.find((o) => o.owner !== 0) : this.def.kind === 'bridge' || this.def.kind === 'night' ? this.objectives[0] : this.objectives.find((o) => o.owner === 1 && o.kind !== 'destination');
      const goal = (goalObj?.kind === 'search' ? goalObj.prop?.pos : goalObj?.pos) ?? (tgt ? this.unitPos(tgt) : null);
      if (tgt && near < 700) aim = this.unitPos(tgt).add(new THREE.Vector3(0, 1.2, 0)); if (prop && prop.pos.distanceTo(me) < Math.min(260, near)) aim = prop.pos.clone();
      if (goal && me.distanceTo(goal) > (tgt && this.unitPos(tgt).distanceTo(me) < 300 ? 9999 : 25)) {
        const f = u.body.forward(), want = Math.atan2(goal.x - me.x, goal.z - me.z), cur = Math.atan2(f.x, f.z); let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        steer = Math.max(-1, Math.min(1, -d * 2)); throttle = Math.abs(d) > 1.2 ? 0.2 : 1;
      }
    }
    return { throttle, steer, aim, fire: !!aim && u.reload <= 0, flight: null, guns: false, bomb: false, missile: false };
  }
  dispose() { this.fx.dispose(); this.W.dressing.dispose(); this.W.marks.map.dispose(); this.W.grass.land.dispose(); this.W.road.dispose(); this.scene.environment?.dispose(); for (const u of this.units) u.model.dispose(); this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry?.dispose(); } }); }
}

const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), ZERO = new THREE.Vector3();
/** the lantern is worth shooting at even with tanks about */
/** from a hull's middle to the bottom of its tracks: axles 0.2 above the belly, springs settled at 0.53, wheels of 0.45, a little sunk in */
const rideOf = (u: Unit) => u.st.spec.hgt / 2 - 0.2 + 0.53 + 0.45 + u.model.low;
const fly = (a: Aircraft, o: { x: number; z: number; r: number; alt: number; v: number }, t: number, y: number) => { const w = (t * o.v) / o.r, s = Math.sin(w), c = Math.cos(w); a.pos.set(o.x + s * o.r, y + o.alt, o.z + c * o.r); a.vel.set(c * o.v, 0, -s * o.v); a.q.setFromEuler(new THREE.Euler(0, Math.atan2(c, -s), Math.atan((o.v * o.v) / (o.r * 9.82)), 'YXZ')); };
const p2 = (p: Prop) => p.kind === 'lantern', CHAR = new THREE.MeshStandardMaterial({ color: 0x1b1714, roughness: 1 });
function segDist(a: THREE.Vector3, b: THREE.Vector3, p: THREE.Vector3) { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / (ab.lengthSq() || 1))); return a.clone().addScaledVector(ab, t).distanceTo(p); }
