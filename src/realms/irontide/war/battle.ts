// Iron Tide, rebuilt (Owner Playtest Feedback #1, item 1). The simulation: physics tanks on kilometre-wide terrain,
// ballistic shells with drop and travel time that ricochet off angled armour, mines, flares, missiles, a 3D plane
// with guns, missiles and bombs, AI tanks and fighters, and five missions. Rendering and HUD live in view.ts.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { generate, heightAt, normalAt, mulberry, distToPolyline, HALF, type Terrain } from './terrain';
import { Physics, TankBody, GRAVITY, type TankSpec } from './physics';
import { BattleWorld } from './world3d';
import { makeTank, makeMissile, makePlane, tankSize, tankTracks, type TankKind, type TankModel, type PlaneModel } from './models';
import { Fx } from './fx';
import { Aircraft, aiPilot, steerMissile, bombImpact, leadPoint, type Ctrl, type Missile } from './plane';

export interface Stats { hp: number; armor: [number, number, number, number]; shellV: number; pen: number; dmg: number; reload: number; splash: number; traverse: number; elev: [number, number]; role: 'player' | 'assault' | 'sniper' | 'artillery' | 'flak' | 'boss' | 'convoy'; spec: TankSpec }
const spec = (k: TankKind, mass: number, wheels: number, accel: number, vmax: number, turn: number): TankSpec => { const [len, wid, hgt] = tankSize(k); return { name: k, len, wid, hgt, mass, wheels, accel, vmax, turn }; };
export const STATS: Record<TankKind, Stats> = {
  maus: { hp: 2400, armor: [240, 180, 160, 60], shellV: 430, pen: 270, dmg: 430, reload: 6.0, splash: 5, traverse: 0.55, elev: [-0.14, 0.38], role: 'player', spec: spec('maus', 60000, 6, 2.3, 11, 0.55) },
  minnow: { hp: 520, armor: [60, 40, 30, 20], shellV: 380, pen: 95, dmg: 110, reload: 3.0, splash: 2, traverse: 1.2, elev: [-0.15, 0.35], role: 'assault', spec: spec('minnow', 12000, 4, 3.2, 15, 1.0) },
  crab: { hp: 620, armor: [80, 50, 40, 20], shellV: 390, pen: 115, dmg: 140, reload: 3.6, splash: 2, traverse: 1.0, elev: [-0.15, 0.35], role: 'assault', spec: spec('crab', 18000, 5, 3.0, 14, 0.9) },
  eel: { hp: 950, armor: [200, 60, 40, 20], shellV: 470, pen: 240, dmg: 320, reload: 7.0, splash: 3, traverse: 0.35, elev: [-0.1, 0.25], role: 'sniper', spec: spec('eel', 30000, 6, 2.4, 11, 0.6) },
  octopus: { hp: 700, armor: [40, 30, 30, 15], shellV: 260, pen: 80, dmg: 300, reload: 11, splash: 11, traverse: 0.5, elev: [0.05, 1.25], role: 'artillery', spec: spec('octopus', 26000, 5, 2.2, 10, 0.6) },
  puffer: { hp: 680, armor: [60, 40, 30, 15], shellV: 700, pen: 30, dmg: 24, reload: 0.22, splash: 0, traverse: 1.6, elev: [-0.05, 1.4], role: 'flak', spec: spec('puffer', 22000, 5, 2.6, 12, 0.8) },
  squid: { hp: 1050, armor: [120, 70, 50, 30], shellV: 410, pen: 165, dmg: 220, reload: 5.0, splash: 3, traverse: 0.8, elev: [-0.12, 0.35], role: 'assault', spec: spec('squid', 32000, 6, 2.6, 12, 0.7) },
  gallow: { hp: 2700, armor: [220, 150, 120, 50], shellV: 440, pen: 255, dmg: 380, reload: 6.0, splash: 4, traverse: 0.5, elev: [-0.12, 0.35], role: 'boss', spec: spec('gallow', 52000, 6, 2.2, 10, 0.5) },
};

export interface Unit {
  id: number; team: 0 | 1; kind: TankKind; st: Stats; model: TankModel; body: TankBody;
  hp: number; alive: boolean; reload: number; yaw: number; pitch: number; aim: THREE.Vector3 | null;
  tracks: number; jam: number; player?: boolean; ai: { goal: THREE.Vector3 | null; stuck: number; reverse: number; target: Unit | null; err: number; think: number; hold?: THREE.Vector3; mineT: number };
  wreckT: number; parked?: boolean; mines: number; flares: number; flareCd: number; repairCd: number; truck?: boolean; arrived?: boolean;
}
export interface Shell { pos: THREE.Vector3; vel: THREE.Vector3; team: 0 | 1; dmg: number; pen: number; splash: number; owner: Unit | Aircraft | null; life: number; kind: 'ap' | 'he' | 'bullet' | 'bomb' | 'flak'; bounced: number }
export interface Mine { pos: THREE.Vector3; team: 0 | 1; obj: THREE.Mesh; armed: number }
export interface Flare { pos: THREE.Vector3; vel: THREE.Vector3; team: 0 | 1; life: number }
export interface Ev { kind: 'hit' | 'ricochet' | 'nopen' | 'kill' | 'module' | 'cap' | 'info' | 'mine' | 'flare' | 'planedown'; pos: THREE.Vector3; text: string; t: number; mine?: boolean }
export interface Objective { name: string; pos: THREE.Vector3; r: number; owner: number; cap: number; kind: 'point' | 'battery' | 'site' | 'bridge' | 'destination' }

export interface MissionDef { i: number; name: string; sub: string; kind: 'assault' | 'breakthrough' | 'air' | 'bridge' | 'convoy'; seed: number; brief: string }
export const MISSIONS: MissionDef[] = [
  { i: 0, name: 'Kelpford', sub: 'take the villages', kind: 'assault', seed: 3, brief: 'Capture and hold the three villages. Holding more of them drains the enemy’s reserves. Sergeant Gallow is somewhere north of the river.' },
  { i: 1, name: 'Octopus Ridge', sub: 'silence the guns', kind: 'breakthrough', seed: 11, brief: 'Four artillery batteries are shelling the valley from the northern village. Break through and destroy them all.' },
  { i: 2, name: 'The Flak Orchard', sub: 'own the sky', kind: 'air', seed: 17, brief: 'Flak and fighters own this valley. Destroy the three flak sites and shoot down their fighters. Your plane is ready.' },
  { i: 3, name: 'Eel Crossing', sub: 'hold the bridge', kind: 'bridge', seed: 23, brief: 'Hold the bridge for five minutes. Eel tank destroyers will try to cross. Mines are your friend.' },
  { i: 4, name: 'The Grey Shore', sub: 'see them through', kind: 'convoy', seed: 31, brief: 'Escort four supply carriers along the road to the northern village. At least two must arrive.' },
];
export const MAX_LIVES = 3, PLANE_CD = 30, STEP = 1 / 60;
/** no single hit takes more than this share of your plane: one missile hurts, two leave you limping, three kill */
export const PLANE_MAX_HIT = 0.4;
export type BattleInput = { throttle: number; steer: number; aim: THREE.Vector3 | null; fire: boolean; direct: boolean; flight: Ctrl | null; guns: boolean; bomb: boolean; missile: boolean };
interface Pose { p: THREE.Vector3; q: THREE.Quaternion; yaw: number; pitch: number }

let nextId = 1;
export class Battle3D {
  T: Terrain; P: Physics; W: BattleWorld; fx: Fx; scene: THREE.Scene;
  units: Unit[] = []; shells: Shell[] = []; mines: Mine[] = []; flares: Flare[] = []; missiles: Missile[] = [];
  planes: { a: Aircraft; model: PlaneModel; respawn: number }[] = [];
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
  mods = { armor: 1, reload: 1, speed: 1 };
  constructor(public def: MissionDef, upgrades: Record<string, number>, quality: 'low' | 'medium' | 'high', calm = false) {
    this.R = mulberry(def.seed * 97 + 5);
    this.T = generate(def.seed);
    this.P = new Physics(this.T);
    this.W = new BattleWorld(this.T, this.P, quality, calm);
    this.scene = this.W.scene;
    this.fx = new Fx(this.scene, this.T); this.fx.onCrater = (x, z, r) => this.W.marks.press(x, z, r * 0.9, 1);
    this.mods = { armor: 1 + (upgrades.plates ?? 0) * 0.12, reload: 1 - (upgrades.pump ?? 0) * 0.07, speed: 1 + (upgrades.engine ?? 0) * 0.08 };
    this.setup();
  }

  // ---------------------------------------------------------------- setup
  groundY(x: number, z: number) { return heightAt(this.T, x, z); }
  roadAt(k: number): THREE.Vector3 { const rd = this.T.road, i = Math.max(0, Math.min(rd.length - 1, Math.round(k * (rd.length - 1)))); const [x, z] = rd[i]; return new THREE.Vector3(x, heightAt(this.T, x, z), z); }
  spawn(kind: TankKind, team: 0 | 1, at: THREE.Vector3, heading: number, player = false): Unit {
    const st = STATS[kind], model = makeTank(kind); this.scene.add(model.group);
    const y = heightAt(this.T, at.x, at.z) + st.spec.hgt + 1.2;
    const body = new TankBody(this.P, st.spec, at.x, y, at.z, heading);
    const u: Unit = { id: nextId++, team, kind, st, model, body, hp: st.hp, alive: true, reload: 1 + this.R() * 2, yaw: 0, pitch: 0, aim: null, tracks: 0, jam: 0, player,
      ai: { goal: null, stuck: 0, reverse: 0, target: null, err: 1, think: this.R(), mineT: 20 + this.R() * 40 }, wreckT: 0, mines: player ? 4 : kind === 'crab' ? 2 : 0, flares: player ? 6 : 0, flareCd: 0, repairCd: 0 };
    if (player) { u.hp = st.hp * this.mods.armor; }
    this.units.push(u); this.bodyUnit.set(body.chassis, u);
    return u;
  }
  private setup() {
    const T = this.T, V = T.villages, south = this.roadAt(0.97), north = this.roadAt(0.03);
    this.player = this.spawn('maus', 0, south, Math.PI, true);
    const near = (p: THREE.Vector3, r: number) => new THREE.Vector3(p.x + (this.R() - 0.5) * r, 0, p.z + (this.R() - 0.5) * r);
    for (let i = 0; i < 3; i++) this.spawn('minnow', 0, near(south, 60), Math.PI);
    const K = this.def.kind;
    if (K === 'assault') {
      [V[2], V[1], V[0]].forEach((v, i) => this.objectives.push({ name: 'ABC'[i], pos: new THREE.Vector3(v.x, heightAt(T, v.x, v.z), v.z), r: 45, owner: i === 2 ? 1 : 0, cap: i === 2 ? 1 : 0, kind: 'point' }));
      for (let i = 0; i < 6; i++) this.spawn(i % 3 === 2 ? 'squid' : 'crab', 1, near(north, 80), 0);
    } else if (K === 'breakthrough') {
      const v = V[0];
      for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.28, p = new THREE.Vector3(v.x + Math.cos(a) * 55, 0, v.z + Math.sin(a) * 55); const u = this.spawn('octopus', 1, p, this.R() * 6); u.ai.hold = p.clone(); this.objectives.push({ name: `Battery ${i + 1}`, pos: p, r: 8, owner: 1, cap: 1, kind: 'battery' }); }
      for (let i = 0; i < 5; i++) this.spawn(i % 2 ? 'eel' : 'crab', 1, near(this.roadAt(0.3), 120), 0);
    } else if (K === 'air') {
      [V[0], V[1], V[2]].forEach((v, i) => { const p = new THREE.Vector3(v.x + 30, 0, v.z - 20); const u = this.spawn('puffer', 1, p, 0); u.ai.hold = p.clone(); this.objectives.push({ name: `Flak ${i + 1}`, pos: p, r: 8, owner: 1, cap: 1, kind: 'site' }); });
      for (let i = 0; i < 3; i++) this.spawn('crab', 1, near(this.roadAt(0.25), 100), 0);
      for (let i = 0; i < 4; i++) this.spawnFighter(1);
    } else if (K === 'bridge') {
      const b = T.bridges.reduce((a, c) => (Math.abs(c.z) < Math.abs(a.z) ? c : a));
      this.objectives.push({ name: 'The bridge', pos: new THREE.Vector3(b.x, heightAt(T, b.x, b.z), b.z), r: 40, owner: 0, cap: 0, kind: 'bridge' });
      for (let i = 0; i < 4; i++) this.spawn(i % 2 ? 'eel' : 'crab', 1, near(this.roadAt(0.1), 100), 0);
    } else if (K === 'convoy') {
      for (let i = 0; i < 4; i++) { const u = this.spawn('minnow', 0, this.roadAt(0.95 - i * 0.012), Math.PI); u.truck = true; this.scene.remove(u.model.group); u.model.dispose(); u.model = makeTank('minnow', true); this.scene.add(u.model.group); u.st = { ...u.st, role: 'convoy' }; }
      this.objectives.push({ name: V[0].name, pos: new THREE.Vector3(V[0].x, heightAt(T, V[0].x, V[0].z), V[0].z), r: 50, owner: 0, cap: 0, kind: 'destination' });
      for (const v of [V[2], V[1]]) for (let i = 0; i < 3; i++) { const u = this.spawn(i === 2 ? 'eel' : 'crab', 1, near(new THREE.Vector3(v.x, 0, v.z), 120), 0); u.ai.hold = new THREE.Vector3(v.x, 0, v.z); }
      for (let i = 0; i < 2; i++) this.spawnFighter(1);
    }
    if (this.def.i === 0) this.event('info', this.player.body.chassis.position, 'Sergeant Gallow is north of the river.');
  }
  spawnFighter(team: 0 | 1) {
    const side = team === 1 ? -1 : 1, p = new THREE.Vector3((this.R() - 0.5) * 800, 700 + this.R() * 400, side * (HALF - 200));
    const a = new Aircraft(p, team === 1 ? 0 : Math.PI, 100, team, { hp: 70, missiles: 2 }), model = makePlane(team === 1);
    this.scene.add(model.group); this.planes.push({ a, model, respawn: 0 });
  }
  event(kind: Ev['kind'], pos: THREE.Vector3 | CANNON.Vec3, text: string, mine = false) { this.events.push({ kind, pos: new THREE.Vector3(pos.x, pos.y, pos.z), text, t: 0, mine }); }
  unitPos(u: Unit) { const p = u.body.chassis.position; return new THREE.Vector3(p.x, p.y, p.z); }
  muzzlePos(u: Unit) { u.model.group.updateMatrixWorld(true); return u.model.muzzle.getWorldPosition(new THREE.Vector3()); }
  gunDir(u: Unit) { const q = new THREE.Quaternion(); u.model.muzzle.getWorldQuaternion(q); return new THREE.Vector3(0, 0, 1).applyQuaternion(q); }

  // ---------------------------------------------------------------- aiming and firing
  /** the gun elevation (relative to the horizontal) that lands a shell of speed v on a point dx away and dy above */
  static solve(d: number, dy: number, v: number, high = false): number | null {
    const g = GRAVITY, v2 = v * v, disc = v2 * v2 - g * (g * d * d + 2 * dy * v2);
    if (disc < 0) return null;
    return Math.atan((v2 + (high ? 1 : -1) * Math.sqrt(disc)) / (g * d));
  }
  /** turn the turret toward the aim point and raise the gun to the ballistic solution (or straight at it in the scope) */
  aimAt(u: Unit, target: THREE.Vector3, dt: number, direct = false) {
    const hullQ = u.body.chassis.quaternion, inv = new THREE.Quaternion(hullQ.x, hullQ.y, hullQ.z, hullQ.w).invert();
    const mp = this.muzzlePos(u), to = target.clone().sub(mp), local = to.clone().applyQuaternion(inv);
    const wantYaw = Math.atan2(local.x, local.z), horiz = Math.hypot(to.x, to.z);
    let wantPitch: number;
    if (direct) wantPitch = Math.atan2(to.y, horiz);
    else { const sol = Battle3D.solve(horiz, to.y, u.st.shellV * (this.ammo === 'he' && u.player ? 0.85 : 1), u.st.role === 'artillery'); wantPitch = sol ?? (u.st.role === 'artillery' ? 0.78 : u.st.elev[1]); }
    // the hull's own pitch changes what "level" means for the gun
    const hullPitch = Math.asin(Math.max(-1, Math.min(1, new THREE.Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion(hullQ.x, hullQ.y, hullQ.z, hullQ.w)).y)));
    const trav = u.st.traverse * (u.jam > 0 ? 0.3 : 1) * dt;
    let dy = wantYaw - u.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
    if (u.kind === 'eel') { u.yaw += Math.max(-trav, Math.min(trav, Math.max(-0.2, Math.min(0.2, wantYaw)) - u.yaw)); }
    else u.yaw += Math.max(-trav, Math.min(trav, dy));
    const p = Math.max(u.st.elev[0], Math.min(u.st.elev[1], wantPitch - hullPitch));
    u.pitch += Math.max(-0.5 * dt, Math.min(0.5 * dt, p - u.pitch));
    u.model.turret.rotation.y = u.yaw; u.model.gun.rotation.x = -u.pitch;
    return Math.abs(dy);
  }
  fire(u: Unit) {
    if (!u.alive || u.reload > 0 || u.parked) return false;
    const he = u.player && this.ammo === 'he';
    u.reload = u.st.reload * (u.player ? this.mods.reload : 1) * (he ? 0.8 : 1);
    const mp = this.muzzlePos(u), dir = this.gunDir(u), v = u.st.shellV * (he ? 0.85 : 1);
    // a little dispersion, less for the Maus
    const sp = u.player ? 0.0015 : 0.004 + (u.ai.err * 0.01);
    dir.x += (this.R() - 0.5) * sp; dir.y += (this.R() - 0.5) * sp; dir.z += (this.R() - 0.5) * sp; dir.normalize();
    this.shells.push({ pos: mp.clone(), vel: dir.clone().multiplyScalar(v), team: u.team, dmg: u.st.dmg * (he ? 0.75 : 1), pen: he ? u.st.pen * 0.3 : u.st.pen, splash: he ? u.st.splash * 2.2 : u.st.splash, owner: u, life: 14, kind: u.st.role === 'flak' ? 'flak' : he ? 'he' : 'ap', bounced: 0 });
    const big = u.kind === 'maus' || u.kind === 'gallow' ? 1.6 : u.kind === 'puffer' ? 0.4 : 1;
    this.fx.muzzle(mp, dir, big); u.model.barrel.position.z = -Math.min(0.75, 0.25 + big * 0.2);
    // recoil: the hull rocks back
    const ch = u.body.chassis; ch.applyImpulse(new CANNON.Vec3(-dir.x * ch.mass * 0.6 * big, 0, -dir.z * ch.mass * 0.6 * big), new CANNON.Vec3(0, 1.2, 0));
    this.sound?.('fire', mp, big);
    return true;
  }
  layMine(u: Unit) {
    if (u.mines <= 0 || !u.alive || u.parked) return false;
    u.mines--; const p = this.unitPos(u).sub(new THREE.Vector3(...u.body.forward().toArray()).multiplyScalar(u.st.spec.len * 0.7));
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
    const a = new Aircraft(p.clone().add(new THREE.Vector3(0, 220, 0)), h, 95, 0, { hp: 100, missiles: 4, bombs: 4, flares: 8 });
    const model = makePlane(false); this.scene.add(model.group);
    this.plane = { a, model }; this.flyT = this.straightT = 0; this.turningBack = false; this.threatCd = Math.max(this.threatCd, 6);
    // the rule, stated plainly: while you fly, the Maus is dug in behind a revetment. It cannot be hurt.
    this.player.parked = true;
    this.event('info', p, 'The crew digs the Maus in. It is safe while you fly.', true);
    return true;
  }
  land(reason: 'back' | 'down') {
    if (!this.plane) return;
    this.scene.remove(this.plane.model.group); this.plane = null; this.planeCd = PLANE_CD; this.player.parked = false;
    this.event('info', this.unitPos(this.player), reason === 'down' ? 'Your plane went down. You’re back in the Maus.' : 'Back in the Maus.', true);
  }
  planeGuns(a: Aircraft, spread = 0.002) {
    if (a.gunCd > 0) return; a.gunCd = 0.07;
    const f = a.forward().add(new THREE.Vector3(this.R() - 0.5, this.R() - 0.5, this.R() - 0.5).multiplyScalar(spread * 2)).normalize(), muz = a.pos.clone().addScaledVector(f, 3);
    this.shells.push({ pos: muz, vel: a.vel.clone().addScaledVector(f, 820), team: a.team, dmg: 9, pen: 25, splash: 0, owner: a, life: 2.4, kind: 'bullet', bounced: 0 });
    if (a === this.plane?.a) this.sound?.('mg', a.pos, 0.5);
  }
  planeBomb(a: Aircraft) {
    if (a.bombCd > 0 || a.bombs <= 0) return false; a.bombCd = 0.6; a.bombs--;
    this.shells.push({ pos: a.pos.clone().add(new THREE.Vector3(0, -1.5, 0)), vel: a.vel.clone(), team: a.team, dmg: 900, pen: 120, splash: 16, owner: a, life: 60, kind: 'bomb', bounced: 0 });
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
    for (const u of this.units) if (u.alive && u.team !== a.team) {
      const d = this.unitPos(u).sub(a.pos), c = d.clone().normalize().dot(f);
      if (c > gd && d.length() < 2500) { gd = c; const self = this; best = { get pos() { return self.unitPos(u); } }; }
    }
    return best;
  }
  ccip(): THREE.Vector3 | null { const a = this.plane?.a; return a ? bombImpact(a.pos.clone().add(new THREE.Vector3(0, -1.5, 0)), a.vel, (x, z) => heightAt(this.T, x, z)) : null; }

  // ---------------------------------------------------------------- damage
  /** a shell hit a tank: which plate, at what angle; ricochet, penetration or not */
  hitTank(u: Unit, s: Shell, point: THREE.Vector3, normal: THREE.Vector3) {
    if (!u.alive) return;
    if (u.parked) { this.fx.spark(point, 6); return; }
    const q = u.body.chassis.quaternion, inv = new THREE.Quaternion(q.x, q.y, q.z, q.w).invert(), ln = normal.clone().applyQuaternion(inv);
    const ax = Math.abs(ln.x), ay = Math.abs(ln.y), az = Math.abs(ln.z);
    const plate = ay > ax && ay > az ? 3 : az >= ax ? (ln.z > 0 ? 0 : 2) : 1;
    const dir = s.vel.clone().normalize(), cos = Math.max(0.05, -dir.dot(normal)), ang = Math.acos(Math.min(1, cos));
    let armor = u.st.armor[plate] * (u.player ? this.mods.armor : 1);
    if (s.kind === 'bullet' || s.kind === 'flak') armor *= 1; // small arms: only the thinnest plates care
    const eff = armor / cos, mine = s.owner === this.player || s.owner === this.plane?.a, onMe = u.player;
    const from = point.clone().addScaledVector(dir, -200);
    if (ang > 1.22 && s.kind !== 'he' && s.kind !== 'bomb' && s.bounced < 1) {
      // ricochet: the shell skates off the angled plate
      s.vel.reflect(normal).multiplyScalar(0.55); s.bounced++; s.pos.copy(point).addScaledVector(normal, 0.3);
      this.fx.spark(point, 12); if (onMe) this.struck(from, 0.12); if (mine || onMe) this.event('ricochet', point, 'RICOCHET', true); this.sound?.('ping', point, 1);
      return 'bounce';
    }
    let dmg: number;
    if (s.pen >= eff) { dmg = s.dmg * (0.85 + this.R() * 0.3); if (mine) this.event('hit', point, plate === 2 ? 'Rear hit!' : 'Penetration', true); }
    else { dmg = s.dmg * (s.kind === 'he' || s.kind === 'bomb' ? 0.45 : 0.08); if (mine || onMe) this.event('nopen', point, 'No penetration', true); }
    // modules: side shots near the running gear break tracks; front shots near the turret jam it
    if (s.pen >= eff * 0.7 && plate === 1 && point.y - u.body.chassis.position.y < 0) { u.tracks = 6; if (mine || onMe) this.event('module', point, 'Tracks broken', true); }
    if (s.pen >= eff * 0.7 && plate === 0 && point.y - u.body.chassis.position.y > 0.8) { u.jam = 5; if (mine || onMe) this.event('module', point, 'Turret jammed', true); }
    this.damage(u, dmg, s.owner, from);
    this.fx.spark(point, 10);
  }
  damage(u: Unit, dmg: number, by: Shell['owner'], from?: THREE.Vector3) {
    if (!u.alive || u.parked) return;
    if (u.player && from && !this.plane) this.struck(from, 0.12 + dmg / (u.st.hp * 0.25));
    u.hp -= dmg;
    if (u.hp <= 0) this.kill(u, by);
  }
  kill(u: Unit, by: Shell['owner']) {
    u.alive = false; u.hp = 0; u.wreckT = 0;
    const p = this.unitPos(u); this.fx.explosion(p.clone().add(new THREE.Vector3(0, 1.5, 0)), 2.4, false);
    u.model.burn(1); u.model.turret.rotation.z = 0.15; u.model.turret.position.y += 0.15;
    this.tickets[u.team] -= u.truck ? 0 : 60;
    if (by === this.player || by === this.plane?.a) { this.kills++; this.event('kill', p, u.kind === 'gallow' ? 'Gallow’s crab is out!' : 'Knocked out', true); }
    if (u.kind === 'gallow') this.gallowDown = true;
    if (u.player) { this.lives--; this.livesLost++; this.respawnT = 8; this.event('info', p, this.lives > 0 ? 'The Maus is knocked out! Bailing water…' : 'The Maus is lost.', true); }
    this.sound?.('boom', p, 2);
  }
  explode(at: THREE.Vector3, s: Shell) {
    const big = s.kind === 'bomb' ? 3.5 : s.kind === 'he' ? 1.6 : s.splash > 6 ? 2 : 1;
    this.fx.explosion(at, big, true);
    if (s.splash > 0) for (const u of this.units) {
      if (!u.alive) continue; const d = this.unitPos(u).distanceTo(at);
      if (d < s.splash) this.damage(u, s.dmg * (s.kind === 'bomb' ? 1 : 0.5) * (1 - d / s.splash), s.owner, at);
    }
    if (big >= 1.5) this.W.knockTrees(at.x, at.z, s.splash * 0.6);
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
      this.step(STEP, { ...input, ...H }); H.fire = H.bomb = H.missile = false; this.acc = Math.max(0, this.acc - STEP);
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
  drawnPos(u: Unit) { return u.model.group.position.clone().setY(u.model.group.position.y + u.st.spec.hgt * 0.5 + 0.55); }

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
  sound?: (kind: string, at: THREE.Vector3, size: number) => void;
  step(dt: number, input: BattleInput) {
    if (this.state !== 'play') return;
    this.t += dt; this.planeCd = Math.max(0, this.planeCd - dt);
    const pl = this.player;
    // the player's tank
    if (pl.alive) {
      const tr = pl.tracks > 0 ? 0 : 1;
      if (!pl.parked) { pl.body.drive(input.throttle * tr, input.steer * (pl.tracks > 0 ? 0.25 : 1), dt, { accel: this.mods.speed, vmax: this.mods.speed }); if (input.aim) this.aimAt(pl, input.aim, dt, input.direct); if (input.fire) this.fire(pl); }
      else pl.body.drive(0, 0, dt);
    } else if (this.lives > 0) { this.respawnT -= dt; if (this.respawnT <= 0) this.respawnPlayer(); }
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
      u.reload = Math.max(0, u.reload - dt); u.tracks = Math.max(0, u.tracks - dt); u.jam = Math.max(0, u.jam - dt); u.flareCd = Math.max(0, u.flareCd - dt); u.repairCd = Math.max(0, u.repairCd - dt);
      if (!u.player) this.ai(u, dt);
      // tracks knock trees down; dust behind moving tanks
      const p = u.body.chassis.position, sp = Math.abs(u.body.speed);
      if (sp > 1.2 && this.W.knockTrees(p.x, p.z, u.st.spec.len * 0.45, p.x - u.body.forward().x, p.z - u.body.forward().z) > 0) { u.body.chassis.velocity.scale(0.9, u.body.chassis.velocity); this.sound?.('crack', new THREE.Vector3(p.x, p.y, p.z), 0.6); }
      if (sp > 2) this.fx.dust(new THREE.Vector3(p.x, heightAt(this.T, p.x, p.z) + 0.6, p.z).sub(new THREE.Vector3(...u.body.forward().toArray()).multiplyScalar(u.st.spec.len * 0.5)), Math.min(1, sp / 10) * 0.6);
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
  private respawnPlayer() {
    const old = this.player, base = this.roadAt(0.97);
    old.body.remove(); this.scene.remove(old.model.group); this.units.splice(this.units.indexOf(old), 1);
    this.player = this.spawn('maus', 0, base, Math.PI, true); this.event('info', base, 'The Maus is bailed out and back in the fight.', true);
  }
  private sync() {
    for (const u of this.units) {
      u.model.turret.rotation.y = u.yaw; u.model.gun.rotation.x = -u.pitch;
      const c = u.body.chassis; u.model.group.position.set(c.position.x, c.position.y, c.position.z); u.model.group.quaternion.set(c.quaternion.x, c.quaternion.y, c.quaternion.z, c.quaternion.w);
      u.model.group.position.y -= u.st.spec.hgt * 0.5 + 0.55;
      
    }
    for (const p of this.planes) { p.model.group.position.copy(p.a.pos); p.model.group.quaternion.copy(p.a.q); p.model.prop.rotation.z += 1.2; p.model.group.visible = p.a.alive; }
    if (this.plane) { this.plane.model.group.position.copy(this.plane.a.pos); this.plane.model.group.quaternion.copy(this.plane.a.q); this.plane.model.prop.rotation.z += 0.9 + this.plane.a.throttle; }
  }
  private stepShells(dt: number) {
    const sub = 2, h = dt / sub;
    for (let k = 0; k < sub; k++) for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i]; s.life -= h;
      const prev = s.pos.clone();
      s.vel.y -= GRAVITY * h; s.vel.multiplyScalar(1 - (s.kind === 'bullet' ? 0.25 : 0.01) * h); s.pos.addScaledVector(s.vel, h);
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
    const p = this.planes.find((q) => q.a === pa); if (p) p.respawn = this.def.kind === 'air' && this.planeKills < 6 ? 25 : -1;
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
      const a = p.a;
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
      if (!hit && m.pos.y < heightAt(this.T, m.pos.x, m.pos.z)) { this.fx.explosion(m.pos.clone(), 1.2, true); hit = true; }
      if (hit || m.life <= 0) this.missiles.splice(i, 1);
    }
    // AI flak: puffer flak tanks shoot at any plane in range
    for (const u of this.units) if (u.alive && u.st.role === 'flak' && !u.player) {
      const targets = [...(myPlane && u.team === 1 ? [myPlane] : []), ...this.planes.filter((p) => p.a.alive && p.a.team !== u.team).map((p) => p.a)];
      const tgt = targets.find((pa) => pa.pos.distanceTo(this.unitPos(u)) < 1600); if (!tgt) continue;
      const lp = leadPoint(this.muzzlePos(u), tgt.pos, tgt.vel, u.st.shellV);
      if (tgt === myPlane) {
        // gunners need time to find you, and a plane that keeps turning keeps them guessing: the bursts walk in on a
        // straight course over about seven seconds and scatter again when you turn
        if (this.flyT < 5) continue;
        const miss = Math.min(95, tgt.pos.distanceTo(this.unitPos(u)) * 0.075) * (1.6 - 1.1 * Math.min(1, this.straightT / 7)), w = this.t * 1.7 + u.id * 2.1;
        lp.add(tmp.set(Math.sin(w) * miss, Math.sin(w * 1.31 + 1) * miss * 0.7, Math.cos(w * 0.83) * miss));
      }
      if (this.aimAt(u, lp, dt, true) < 0.08) this.fire(u);
    }
  }
  private stepObjectives(dt: number) {
    const K = this.def.kind;
    const alive = (team: number) => this.units.filter((u) => u.alive && u.team === team);
    if (K === 'assault' || K === 'bridge') {
      for (const o of this.objectives) {
        const near = (team: number) => alive(team).filter((u) => !u.parked && this.unitPos(u).distanceTo(o.pos) < o.r).length;
        const a = near(0), b = near(1), d = (a - b) * dt * 0.06;
        const prev = o.owner; o.cap = Math.max(-1, Math.min(1, o.cap - d));
        if (o.cap <= -1) o.owner = 0; else if (o.cap >= 1) o.owner = 1; else if (Math.abs(o.cap) < 0.05) o.owner = -1;
        if (prev !== o.owner && o.owner >= 0) this.event('cap', o.pos, o.owner === 0 ? `${o.name} captured` : `${o.name} lost`, true);
      }
    }
    if (K === 'assault') {
      const mine = this.objectives.filter((o) => o.owner === 0).length, theirs = this.objectives.filter((o) => o.owner === 1).length;
      if (mine > theirs) this.tickets[1] -= (mine - theirs) * 2.4 * dt; else if (theirs > mine) this.tickets[0] -= (theirs - mine) * 2.4 * dt;
      // reinforcements, and Gallow when they're losing
      this.waveT -= dt; if (this.waveT <= 0 && alive(1).length < 9) { this.waveT = 32; for (let i = 0; i < 3; i++) this.spawn(this.R() < 0.3 ? 'squid' : 'crab', 1, this.roadAt(0.03).add(new THREE.Vector3((this.R() - 0.5) * 80, 0, 0)), 0); }
      if (this.def.i === 0 && this.tickets[1] < 600 && !this.units.some((u) => u.kind === 'gallow')) { this.spawn('gallow', 1, this.roadAt(0.05), 0); this.event('info', this.unitPos(this.player), 'Sergeant Gallow enters the field!', true); }
      if (this.waveT > 31 && alive(0).filter((u) => !u.player).length < 3) for (let i = 0; i < 2; i++) this.spawn('minnow', 0, this.roadAt(0.96), Math.PI);
      if (this.tickets[1] <= 0) this.end(true); if (this.tickets[0] <= 0) this.end(false);
    } else if (K === 'breakthrough' || K === 'air') {
      for (const o of this.objectives) { const u = this.units.find((x) => x.ai.hold && x.ai.hold.distanceTo(o.pos) < 1 && x.st.role !== 'assault'); if (o.owner === 1 && (!u || !u.alive)) { o.owner = 0; this.event('cap', o.pos, `${o.name} destroyed`, true); } }
      const done = this.objectives.every((o) => o.owner === 0) && (K !== 'air' || this.planeKills >= 4);
      if (done) this.end(true);
      if (K === 'breakthrough') { this.waveT -= dt; if (this.waveT <= 0 && alive(1).length < 8) { this.waveT = 40; for (let i = 0; i < 2; i++) this.spawn(this.R() < 0.5 ? 'eel' : 'crab', 1, this.roadAt(0.03), 0); } }
    } else if (K === 'bridge') {
      const o = this.objectives[0];
      if (o.owner === 1) { this.enemyHoldT += dt; if (this.enemyHoldT > 30) this.end(false); } else this.enemyHoldT = Math.max(0, this.enemyHoldT - dt * 0.5);
      this.holdT += dt; if (this.holdT >= 300) this.end(true);
      this.waveT -= dt; if (this.waveT <= 0) { this.waveT = 45 - Math.min(20, this.wave * 3); this.wave++; for (let i = 0; i < 3 + Math.min(3, this.wave); i++) this.spawn(this.R() < 0.4 ? 'eel' : this.R() < 0.5 ? 'squid' : 'crab', 1, this.roadAt(0.04).add(new THREE.Vector3((this.R() - 0.5) * 100, 0, 0)), 0); }
    } else if (K === 'convoy') {
      const trucks = this.units.filter((u) => u.truck), dest = this.objectives[0];
      for (const tr of trucks) if (tr.alive && !tr.arrived && this.unitPos(tr).distanceTo(dest.pos) < dest.r) { tr.arrived = true; this.event('cap', dest.pos, 'A carrier made it through', true); }
      const arrived = trucks.filter((u) => u.arrived).length, lost = trucks.filter((u) => !u.alive).length;
      if (arrived >= 2 && trucks.every((u) => u.arrived || !u.alive)) this.end(true);
      if (lost > 2) this.end(false);
    }
    if (this.lives <= 0 && !this.player.alive) this.end(false);
  }
  end(won: boolean) { if (this.state !== 'play') return; this.state = won ? 'won' : 'lost'; }

  // ---------------------------------------------------------------- AI
  private ai(u: Unit, dt: number) {
    const A = u.ai, me = this.unitPos(u);
    A.think -= dt;
    if (A.think <= 0) {
      A.think = 0.6 + this.R() * 0.4;
      // pick a target: the nearest enemy we can see, within range
      let best: Unit | null = null, bd = u.st.role === 'artillery' ? 1600 : 900;
      for (const e of this.units) if (e.alive && e.team !== u.team && !e.parked) { const d = this.unitPos(e).distanceTo(me); if (d < bd && (u.st.role === 'artillery' || this.los(u, e))) { bd = d; best = e; } }
      if (best !== A.target) { A.target = best; A.err = 1; }
      // where to go
      if (u.truck) { const dest = this.objectives[0]; const k = this.roadProgress(me); A.goal = u.arrived ? dest.pos : this.roadAt(Math.max(0, k - 0.025)); }
      else if (A.hold) A.goal = A.hold.distanceTo(me) > 25 ? A.hold : null;
      else if (u.st.role === 'sniper' && A.target && bd < 750) A.goal = null;
      else {
        const K = this.def.kind;
        if (K === 'assault') { const opts = this.objectives.filter((o) => o.owner !== u.team).sort((a, b) => a.pos.distanceTo(me) - b.pos.distanceTo(me)); A.goal = opts[0]?.pos ?? (A.target ? this.unitPos(A.target) : null); }
        else if (K === 'bridge') A.goal = this.objectives[0].pos;
        else if (K === 'convoy' && u.team === 0) { const tr = this.units.find((x) => x.truck && x.alive && !x.arrived); A.goal = tr ? this.unitPos(tr) : this.objectives[0].pos; }
        else A.goal = A.target ? this.unitPos(A.target) : (u.team === 1 ? this.roadAt(0.6) : this.roadAt(0.3));
        if (A.goal && A.target && bd < 250 && u.st.role !== 'artillery') A.goal = null; // close enough to fight: stand and shoot
      }
      // lay a mine on the road now and then (crab crews)
      A.mineT -= 0.8; if (A.mineT <= 0 && u.mines > 0 && this.roadProgress(me) > 0 && distToPolyline(me.x, me.z, this.T.road).d < 8) { A.mineT = 40 + this.R() * 40; this.layMine(u); }
    }
    // drive toward the goal, steering around trouble
    let throttle = 0, steer = 0;
    if (A.goal && me.distanceTo(A.goal) > 12) {
      const f = u.body.forward(), want = Math.atan2(A.goal.x - me.x, A.goal.z - me.z), cur = Math.atan2(f.x, f.z);
      let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      steer = Math.max(-1, Math.min(1, -d * 2)); throttle = Math.abs(d) > 1.2 ? 0.2 : 1;
      // probe ahead for houses, rocks and cliffs
      const ahead = new CANNON.Vec3(me.x + f.x * 14, me.y + 1, me.z + f.z * 14), r = this.P.ray(new CANNON.Vec3(me.x, me.y + 1, me.z), ahead, u.body.chassis);
      const slope = heightAt(this.T, me.x + f.x * 10, me.z + f.z * 10) - heightAt(this.T, me.x, me.z);
      if ((r.hasHit && r.body !== this.P.ground) || slope > 4.5) steer = steer >= 0 ? 1 : -1;
      if (Math.abs(u.body.speed) < 0.4 && throttle > 0) A.stuck += dt; else A.stuck = Math.max(0, A.stuck - dt);
      if (A.stuck > 2.5) { A.reverse = 2; A.stuck = 0; }
      if (A.reverse > 0) { A.reverse -= dt; throttle = -1; steer = 0.7; }
    }
    u.body.drive(u.tracks > 0 ? 0 : throttle * (u.truck ? 0.75 : 1), steer, dt);
    // aim and shoot
    if (A.target && A.target.alive && u.st.role !== 'flak') {
      const tp = this.unitPos(A.target).add(new THREE.Vector3(0, 1.2, 0)), tv = A.target.body.chassis.velocity;
      const tof = tp.distanceTo(me) / u.st.shellV, lead = tp.clone().add(new THREE.Vector3(tv.x * tof, 0, tv.z * tof));
      lead.x += (this.R() - 0.5) * A.err * 6; lead.z += (this.R() - 0.5) * A.err * 6;
      const off = this.aimAt(u, lead, dt, false);
      if (off < 0.04 && u.reload <= 0 && (u.st.role === 'artillery' || this.los(u, A.target))) { this.fire(u); A.err = Math.max(0.15, A.err * 0.7); }
    }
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
      const tgt = this.units.filter((e) => e.alive && e.team === 1).sort((a, b) => this.unitPos(a).distanceTo(me) - this.unitPos(b).distanceTo(me))[0];
      const goalObj = this.def.kind === 'assault' ? this.objectives.find((o) => o.owner !== 0) : this.def.kind === 'bridge' ? this.objectives[0] : null;
      const goal = goalObj?.pos ?? (tgt ? this.unitPos(tgt) : null);
      if (tgt) aim = this.unitPos(tgt).add(new THREE.Vector3(0, 1.2, 0));
      if (goal && me.distanceTo(goal) > (tgt && this.unitPos(tgt).distanceTo(me) < 300 ? 9999 : 25)) {
        const f = u.body.forward(), want = Math.atan2(goal.x - me.x, goal.z - me.z), cur = Math.atan2(f.x, f.z); let d = want - cur; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
        steer = Math.max(-1, Math.min(1, -d * 2)); throttle = Math.abs(d) > 1.2 ? 0.2 : 1;
      }
    }
    return { throttle, steer, aim, fire: !!aim && u.reload <= 0, direct: false, flight: null, guns: false, bomb: false, missile: false };
  }
  dispose() { this.fx.dispose(); this.W.marks.map.dispose(); this.W.grass.land.dispose(); this.W.road.dispose(); this.scene.environment?.dispose(); for (const u of this.units) u.model.dispose(); this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry?.dispose(); } }); }
}

const tmp = new THREE.Vector3();
function segDist(a: THREE.Vector3, b: THREE.Vector3, p: THREE.Vector3) { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / (ab.lengthSq() || 1))); return a.clone().addScaledVector(ab, t).distanceTo(p); }
void normalAt;
