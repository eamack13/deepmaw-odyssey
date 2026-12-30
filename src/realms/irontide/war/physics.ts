// Iron Tide physics (Owner Playtest Feedback #1, item 1): a real rigid-body engine (cannon-es), not hand-rolled.
// The terrain is a heightfield; houses, rocks and bridges are static boxes; tanks are raycast vehicles with mass and
// suspension that climb, slide on slopes and can tip; shells raycast against all of it.
import { G } from './ballistics';
import * as CANNON from 'cannon-es';
import { N, CELL, HALF, normalAt, type Terrain } from './terrain';

export const GRAVITY = G;

/** bridge railings hold a tank on the bridge, but a shell goes through them as if they were not there */
const RAIL = 4;
export class Physics {
  world = new CANNON.World({ gravity: new CANNON.Vec3(0, -GRAVITY, 0) });
  ground: CANNON.Body;
  /** collision groups: 1 terrain/static, 2 tanks */
  constructor(public T: Terrain) {
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = false;
    (this.world.solver as CANNON.GSSolver).iterations = 8;
    this.world.defaultContactMaterial.friction = 0.5;
    // the heightfield (see the note in the file header of terrain.ts for axes): data[ix][N-1-iz]
    const data: number[][] = [];
    for (let ix = 0; ix < N; ix++) { const col: number[] = []; for (let j = 0; j < N; j++) col.push(T.h[(N - 1 - j) * N + ix]); data.push(col); }
    const hf = new CANNON.Heightfield(data, { elementSize: CELL });
    this.ground = new CANNON.Body({ mass: 0, collisionFilterGroup: 1 });
    this.ground.addShape(hf);
    this.ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    this.ground.position.set(-HALF, 0, HALF);
    this.world.addBody(this.ground);
  }
  /** a static box: houses, walls, rocks, bridge decks */
  box(x: number, y: number, z: number, w: number, h: number, d: number, rotY = 0, tag = 'static') {
    const b = new CANNON.Body({ mass: 0, collisionFilterGroup: tag === 'rail' ? RAIL : 1 });
    b.addShape(new CANNON.Box(new CANNON.Vec3(w / 2, h / 2, d / 2)));
    b.position.set(x, y, z); b.quaternion.setFromEuler(0, rotY, 0);
    (b as CANNON.Body & { tag?: string }).tag = tag;
    this.world.addBody(b); return b;
  }
  remove(b: CANNON.Body) { this.world.removeBody(b); }
  step(dt: number) { this.world.step(1 / 60, dt, 4); }
  /** the first thing a segment hits (terrain, statics, tanks) */
  ray(from: CANNON.Vec3, to: CANNON.Vec3, skip?: CANNON.Body) {
    const r = new CANNON.RaycastResult();
    this.world.raycastClosest(from, to, { skipBackfaces: true, collisionFilterMask: ~RAIL }, r);
    if (r.hasHit && skip && r.body === skip) {
      // step past our own body
      const dir = to.vsub(from); dir.normalize();
      const f2 = r.hitPointWorld.vadd(dir.scale(0.05)); const r2 = new CANNON.RaycastResult();
      this.world.raycastClosest(f2, to, { skipBackfaces: true, collisionFilterMask: ~RAIL }, r2); return r2;
    }
    return r;
  }
}

export interface TankSpec {
  name: string;
  len: number; wid: number; hgt: number; // hull box, metres
  mass: number; // kg (gameplay-scaled)
  wheels: number; // per side
  accel: number; // m/s² on the flat
  vmax: number; // m/s
  turn: number; // rad/s at a standstill
}

/** how far (radians) a hull may lean from its slope before its own weight brings it back */
const LEAN = 0.42;

/** A tank on the ground: a raycast vehicle with suspension on every road wheel, skid-steered. */
export class TankBody {
  vehicle: CANNON.RaycastVehicle;
  chassis: CANNON.Body;
  flippedT = 0; private hung = 0;
  yawRate = 0;
  constructor(public P: Physics, public spec: TankSpec, x: number, y: number, z: number, heading: number) {
    const { len, wid, hgt, mass } = spec;
    this.chassis = new CANNON.Body({ mass, collisionFilterGroup: 2, angularDamping: 0.45, linearDamping: 0.05 });
    this.chassis.addShape(new CANNON.Box(new CANNON.Vec3(wid / 2, hgt / 2, len / 2)), new CANNON.Vec3(0, 0.2, 0));
    this.chassis.position.set(x, y, z); this.chassis.quaternion.setFromEuler(0, heading, 0);
    this.vehicle = new CANNON.RaycastVehicle({ chassisBody: this.chassis, indexRightAxis: 0, indexUpAxis: 1, indexForwardAxis: 2 });
    const opt = {
      radius: 0.45, directionLocal: new CANNON.Vec3(0, -1, 0), suspensionStiffness: 34, suspensionRestLength: 0.55, frictionSlip: 3.2,
      dampingRelaxation: 2.6, dampingCompression: 4.6, maxSuspensionForce: 1e7, rollInfluence: 0.04, axleLocal: new CANNON.Vec3(-1, 0, 0),
      chassisConnectionPointLocal: new CANNON.Vec3(), maxSuspensionTravel: 0.4, customSlidingRotationalSpeed: -30, useCustomSlidingRotationalSpeed: true,
    };
    for (const side of [-1, 1]) for (let i = 0; i < spec.wheels; i++) {
      const zz = -len / 2 + 0.6 + (i / (spec.wheels - 1)) * (len - 1.2);
      opt.chassisConnectionPointLocal = new CANNON.Vec3(side * (wid / 2 - 0.35), -hgt / 2 + 0.2, zz);
      this.vehicle.addWheel(opt);
    }
    this.vehicle.addToWorld(P.world);
  }
  get speed() { const v = this.chassis.velocity, f = this.forward(); return v.x * f.x + v.y * f.y + v.z * f.z; }
  forward() { return this.chassis.quaternion.vmult(new CANNON.Vec3(0, 0, 1)); }
  up() { return this.chassis.quaternion.vmult(new CANNON.Vec3(0, 1, 0)); }
  get heading() { const f = this.forward(); return Math.atan2(f.x, f.z); }
  grounded() { return this.vehicle.wheelInfos.some((w) => w.isInContact); }
  /**
   * throttle -1..1 (W/S), steer -1..1 (A/D). Weighty: the engine pushes through the tracks with real momentum;
   * braking when you let go; turning is a yaw that builds and decays, slower when moving fast.
   */
  drive(throttle: number, steer: number, dt: number, mods = { accel: 1, vmax: 1 }) {
    const s = this.spec, m = this.chassis.mass, wheels = this.vehicle.wheelInfos.length;
    const v = this.speed, vmax = s.vmax * mods.vmax;
    const want = throttle * vmax, push = Math.sign(want - v) * Math.min(1, Math.abs(want - v) / 2);
    const contact = this.vehicle.wheelInfos.filter((w) => w.isInContact).length / wheels;
    // an engine with real low-down torque: on a climb it finds the extra force to beat gravity (up to ~35°),
    // so the Maus is weighty on the flat but never stalls on a hillside
    const fw = this.forward(), climbing = (throttle > 0 && fw.y > 0) || (throttle < 0 && fw.y < 0);
    const grade = climbing ? GRAVITY * Math.min(0.6, Math.abs(fw.y)) * Math.sign(throttle) : 0;
    const force = throttle !== 0 ? (push * m * s.accel * mods.accel + m * grade) / wheels : 0;
    for (let i = 0; i < wheels; i++) {
      this.vehicle.applyEngineForce(-force, i);
      this.vehicle.setBrake(throttle === 0 && steer === 0 ? m * 0.9 / wheels : 0, i);
    }
    // beached: the belly is on a bank and the wheels hang in the air. Real tracks would still claw at it, so the hull is
    // hauled along (enough to beat the ground's drag on the belly), and it can still turn.
    let grip = contact; if (contact < 0.75 && (throttle !== 0 || steer !== 0) && this.up().y > 0.5 && this.bellied()) { grip = Math.max(contact, 0.6); if (throttle !== 0 && Math.abs(want - v) > 0.3) { const a = Math.sign(want - v) * (s.accel * mods.accel * (1 - contact) + 6 + Math.abs(fw.y) * GRAVITY * 0.7) * dt, q = this.chassis.velocity; q.x += fw.x * a; q.z += fw.z * a; q.y += Math.max(0, fw.y * Math.sign(throttle)) * Math.abs(a) + 2.5 * dt; if (Math.abs(v) > 0.8) this.hung = 0; else if ((this.hung += dt) > 0.7) { this.hung = 0.25; q.y = Math.max(q.y, 1.9); q.x += fw.x * Math.sign(throttle) * 1.5; q.z += fw.z * Math.sign(throttle) * 1.5; } /* (hung up for good: the engine heaves her over it) */ } }
    // Steering. A raycast vehicle's wheels enforce "no sideways slip" as a hard constraint, which a long tank hull
    // can't overcome, so the hull turns by a yaw rate with inertia (it builds up and runs down: weighty), applied to
    // the hull's orientation and carried into its velocity. Everything else (suspension, slopes, collisions,
    // tipping) stays physical. Slower when moving fast; reversed steering when reversing, like a tank.
    const yawWant = -steer * s.turn * (1 - Math.min(0.45, Math.abs(v) / (vmax * 2.2))) * (v < -0.5 ? -1 : 1);
    this.yawRate += (yawWant - this.yawRate) * Math.min(1, dt * 2.8);
    if (grip > 0.3 && Math.abs(this.yawRate) > 1e-4) {
      const upv = this.up(), q = new CANNON.Quaternion(); q.setFromAxisAngle(upv, this.yawRate * dt * grip);
      this.chassis.quaternion = q.mult(this.chassis.quaternion); this.chassis.quaternion.normalize();
      const vel = this.chassis.velocity, rv = q.vmult(vel); vel.copy(rv);
    }
    // the parking brake: off the throttle, the tracks hold the tank where it is on any slope it could climb
    if (throttle === 0 && contact > 0.5 && this.up().y > 0.8) {
      const vel = this.chassis.velocity, f2 = this.forward(), along = vel.dot(f2), k = 1;
      vel.x -= f2.x * along * k; vel.y -= f2.y * along * k; vel.z -= f2.z * along * k;
    }
    this.level(dt);
    // still on its back after all that (wedged against something): the crew rights it (no soft-locks)
    if (this.up().y < 0.2) { this.flippedT += dt; if (this.flippedT > 4) this.right(); } else this.flippedT = 0;
  }
  /**
   * Tanks are bottom-heavy: a real one digs in long before it goes over. Leaning past what the slope under it asks for,
   * the hull is turned back, harder the further it leans, so a boulder or a shove rocks it but does not leave it on its nose.
   */
  private level(dt: number) {
    const p = this.chassis.position, w = this.chassis.angularVelocity, up = this.up(), g = normalAt(this.P.T, p.x, p.z), n = new CANNON.Vec3(g[0], g[1] + 0.6, g[2]); n.normalize();
    const lean = Math.acos(Math.max(-1, Math.min(1, up.dot(n)))); if (lean < LEAN) return;
    let ax = up.cross(n); if (ax.length() < 0.05) ax = this.forward(); ax.normalize(); // flat on its back: roll, don't somersault
    const spin = w.dot(ax), want = Math.min(1.9, (lean - LEAN) * 3.2 + 0.25), add = Math.max(0, Math.min((want - spin) * 8, 22)) * dt; // a steady roll back, never a snap
    w.x += ax.x * add; w.y += ax.y * add; w.z += ax.z * add;
  }
  /** is the hull itself lying on the ground? */
  private bellied() { for (const c of this.P.world.contacts) if ((c.bi === this.chassis && c.bj === this.P.ground) || (c.bj === this.chassis && c.bi === this.P.ground)) return true; return false; }
  right() {
    const h = this.heading, p = this.chassis.position;
    this.chassis.quaternion.setFromEuler(0, h, 0); this.chassis.position.set(p.x, p.y + 2.5, p.z);
    this.chassis.velocity.setZero(); this.chassis.angularVelocity.setZero(); this.flippedT = 0;
  }
  remove() { this.vehicle.removeFromWorld(this.P.world); }
}
