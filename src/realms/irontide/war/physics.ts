// Iron Tide physics (Owner Playtest Feedback #1, item 1): a real rigid-body engine (cannon-es), not hand-rolled.
// The terrain is a heightfield; houses, rocks and bridges are static boxes; tanks are raycast vehicles with mass and
// suspension that climb, slide on slopes and can tip; shells raycast against all of it.
import { G } from './ballistics';
import * as CANNON from 'cannon-es';
import { N, CELL, HALF, normalAt, going, type Terrain } from './terrain';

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
    // the heightfield, laid so that its own x runs along the world's z: that way it splits every square of ground along the
    // same diagonal as the drawn mesh and heightAt, and a tank stands on exactly what you see
    const data: number[][] = [];
    for (let iz = 0; iz < N; iz++) { const row: number[] = []; for (let ix = 0; ix < N; ix++) row.push(T.h[iz * N + ix]); data.push(row); }
    const hf = new CANNON.Heightfield(data, { elementSize: CELL });
    // cannon looks at only two of a square's four corners when it asks whether a ray can touch it, so a short ray (a wheel, a
    // shell's step) went straight through any slope whose other two corners differ. All four, then.
    hf.getAabbAtIndex = (i: number, j: number, box: CANNON.AABB) => { const D = hf.data as number[][], e = hf.elementSize, a = D[i][j], b = D[i + 1][j], c = D[i][j + 1], d = D[i + 1][j + 1]; box.lowerBound.set(i * e, j * e, Math.min(a, b, c, d) - 0.01); box.upperBound.set((i + 1) * e, (j + 1) * e, Math.max(a, b, c, d) + 0.01); };
    this.ground = new CANNON.Body({ mass: 0, collisionFilterGroup: 1 });
    this.ground.addShape(hf);
    this.ground.quaternion.set(-0.5, -0.5, -0.5, 0.5);
    this.ground.position.set(-HALF, 0, -HALF);
    this.world.addBody(this.ground);
    // the edge of the chart: tanks stop at it (shells and planes go on out)
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) this.box(x * (HALF - 4), 100, z * (HALF - 4), x ? 20 : HALF * 2, 1200, z ? 20 : HALF * 2, 0, 'rail');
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
  /** the same, but only what never moves by itself: ground, houses, rocks, props (tanks have armour.ts) */
  solid(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }) { const r = new CANNON.RaycastResult(); this.world.raycastClosest(new CANNON.Vec3(from.x, from.y, from.z), new CANNON.Vec3(to.x, to.y, to.z), { skipBackfaces: true, collisionFilterMask: ~(RAIL | 2) }, r); return r; }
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

/** how long the springs are with the tank standing on them, metres */
export const SAG = 0.53;
/** how far (radians) a hull may lean from its slope before its own weight brings it back */
const LEAN = 0.3;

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
    // springs: the Maus bobs about 1.2 times a second and settles in two; a light tank rides stiffer, or it would wallow and ground its belly; they sag under the weight to 0.53 m
    const n = spec.wheels * 2, W0 = 2 * Math.PI * Math.min(2.3, 1.2 * Math.pow(60000 / Math.min(60000, spec.mass), 0.36)), stiff = (W0 * W0) / n, damp = (2 * 0.3 * W0) / n; this.stiff = stiff; // (stiffer the further they are squeezed, so a hard landing or a lean does not bottom out)
    const opt = {
      radius: 0.45, directionLocal: new CANNON.Vec3(0, -1, 0), suspensionStiffness: stiff, suspensionRestLength: SAG + GRAVITY / (W0 * W0), frictionSlip: 3.2,
      dampingRelaxation: damp, dampingCompression: damp, maxSuspensionForce: 1e7, rollInfluence: 0.04, axleLocal: new CANNON.Vec3(-1, 0, 0),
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
  /** which way it was last told to go, how long it has waited to change direction, how fast this ground lets it go */
  private stiff: number; private pause = 0; /** seconds it still skids, pushed by something much heavier */ shoved = 0; /** which way the engine is pushing just now */ get pushing() { return this.idle ? 0 : this.told; }
  private told = 0; private turned = false; private idle = true; going = 1; /** speed along the hull before the last step, for what it runs into */ last = 0; /** the moment the driver opened it up from a standstill, for the puff of exhaust */ opened = false;
  /**
   * throttle -1..1 (W/S), steer -1..1 (A/D). Heavy but not sluggish: it answers at once and takes time to change. Off the
   * throttle it rolls on; the other way brakes hard, waits a breath and then backs up.
   */
  /** a bridge gathers you in: a hull about to catch a corner on the end post is eased to the middle and straightened, as its driver would */
  private gather(dir: number, dt: number) {
    if (!dir) return; const c = this.chassis, p = c.position, f = this.forward(), nose = (this.spec.len / 2) * dir, x = p.x + f.x * nose, z = p.z + f.z * nose;
    for (const b of this.P.T.bridges) {
      const s = Math.sin(b.rot), k = Math.cos(b.rot), dx = x - b.x, dz = z - b.z, on = dx * s + dz * k, off = dx * k - dz * s, half = this.spec.wid / 2; if (Math.abs(on) > b.len / 2 + 16 || Math.abs(off) > 3.7 + half + 0.4 || Math.abs(p.y - b.y) > 4) continue;
      const turn = f.x * k - f.z * s, line = f.x * s + f.z * k, mid = (p.x - b.x) * s + (p.z - b.z) * k; if (Math.abs(line) < 0.7 || (Math.abs(mid) > b.len / 2 + 10 && line * dir * mid > 0)) return; // (across it, or gone)
      const over = Math.abs(off) - (3.7 - half - 0.2); if (over > 0) { const d = -Math.sign(off) * Math.min(over, 1.1 * dt); p.x += k * d; p.z -= s * d; }
      if (over > -1.2 && Math.abs(turn) > 0.02) { const q = new CANNON.Quaternion(); q.setFromAxisAngle(this.up(), -Math.sign(turn * line) * Math.min(0.25 * dt, Math.abs(turn))); q.mult(c.quaternion, c.quaternion); } return;
    }
  }
  drive(throttle: number, steer: number, dt: number, mods = { accel: 1, vmax: 1 }) {
    if (this.chassis.velocity.y > 9) this.chassis.velocity.y = 9; // whatever it was caught in, a tank is not thrown over the hills
    const s = this.spec, m = this.chassis.mass, wheels = this.vehicle.wheelInfos.length, c = this.chassis, vel = c.velocity;
    const v = this.speed, fw = this.forward(), climb = fw.y * (v < -0.3 ? -1 : v > 0.3 ? 1 : Math.sign(throttle)), tilt = Math.asin(Math.min(1, Math.abs(fw.y))); this.last = v; this.going += (going(this.P.T, c.position.x, c.position.y, c.position.z) - this.going) * Math.min(1, dt * 4);
    this.opened = throttle !== 0 && this.idle; this.idle = throttle === 0;
    const contact = this.vehicle.wheelInfos.filter((w) => w.isInContact).length / wheels;
    // the ground, the hill and a hard turn all cost top speed; past 25 degrees it labours, past 35 it slides back
    const steep = climb > 0 ? Math.max(0, Math.min(1, (tilt - 0.436) / 0.175)) : 0, vmax = s.vmax * mods.vmax * this.going * (1 - 0.8 * steep) * (1 - 0.25 * Math.min(1, Math.abs(this.yawRate) / s.turn) * Math.min(1, Math.abs(v) / 3));
    // braking: told to go the other way while still rolling (sliding back down a hill is not that: the engine keeps pulling)
    let pull = throttle; if (throttle !== 0 && Math.sign(throttle) !== this.told) { this.told = Math.sign(throttle); this.turned = Math.abs(v) > 0.3 && Math.sign(v) !== this.told; } if (Math.abs(v) < 0.3 || Math.sign(v) === this.told) this.turned = false;
    const braking = throttle !== 0 && this.turned; if (braking) { pull = 0; this.pause = 0.2; } else if (this.pause > 0) { this.pause -= dt; pull = 0; }
    const want = pull * vmax, heavy = m > 45000, x = Math.min(1, Math.abs(v) / Math.max(1, vmax)), kick = Math.abs(v) < 1.2 ? 1.5 : 1, push = Math.sign(want - v) * Math.min(1, Math.abs(want - v) / 0.8) * (1 - (heavy ? 0.6 : 0.4) * x) * kick;
    // an engine with real low-down torque: on a climb it finds the extra force to beat gravity, up to what the tracks can grip
    const grade = pull !== 0 ? -fw.y * GRAVITY : 0, hold = Math.abs(fw.y) < 0.574 ? 1 : 0.55;
    const force = pull !== 0 ? (push * m * s.accel * mods.accel * (Math.abs(want) > Math.abs(v) || Math.sign(want) !== Math.sign(v) ? 1 : 0.6) - m * grade * hold) / wheels : 0;
    const parked = throttle === 0 && Math.abs(v) < 0.25 && contact > 0.5 && this.up().y > 0.8 && tilt < 0.61 && this.shoved <= 0; this.shoved -= dt; const skid = this.shoved > 0 ? 0.25 : 3.2;
    for (let i = 0; i < wheels; i++) { this.vehicle.applyEngineForce(-force, i); const q = this.vehicle.wheelInfos[i]; q.frictionSlip = skid; q.suspensionStiffness = this.stiff * (1 + 12 * Math.max(0, SAG - 0.06 - q.suspensionLength)); } // (never cannon's own wheel brake: every wheel cancels the whole hull's motion, and a dozen of them kick it about)
    const along = (dv: number) => { vel.x += fw.x * dv; vel.y += fw.y * dv; vel.z += fw.z * dv; }; let slow = 0;
    if (parked || (this.pause > 0 && !braking && contact > 0.5)) along(-vel.dot(fw) - fw.y * -GRAVITY * dt); // locked: it stays where it is on any hill it could climb
    else if (pull === 0 && contact > 0.2) { // rolling on (2.2 m/s lost each second) or braking (4.5); on the way down a hill the gears hold it as well
      const down = -fw.y * Math.sign(v) > 0 ? Math.min(0.574, Math.abs(fw.y)) * GRAVITY : 0; slow = (braking ? 4.6 : 2.2) * Math.min(1, contact * 1.4); along(-Math.sign(v) * Math.min(Math.abs(v), (slow + down) * dt));
    }
    // the hull on its springs: nose down as it slows, up as it pulls away, leaning out of a turn
    const inertia = (s.len * s.len + s.hgt * s.hgt) / 12, w = c.angularVelocity, rt = c.quaternion.vmult(new CANNON.Vec3(1, 0, 0)), dip = ((slow * Math.max(-1, Math.min(1, v)) - (pull !== 0 ? push * s.accel * mods.accel * 0.6 : 0)) * 1.7 * contact * dt) / inertia; w.x += rt.x * dip; w.y += rt.y * dip; w.z += rt.z * dip;
    const lean = (this.yawRate * v * 0.45 * contact * dt) / ((s.wid * s.wid + s.hgt * s.hgt) / 12); w.x += fw.x * lean; w.y += fw.y * lean; w.z += fw.z * lean;
    // beached: the belly is on a bank and the wheels hang in the air. Real tracks would still claw at it, so the hull is
    // hauled along (enough to beat the ground's drag on the belly), and it can still turn.
    let grip = contact; if (contact < 0.75 && (throttle !== 0 || steer !== 0) && this.up().y > 0.5 && this.bellied()) { grip = Math.max(contact, 0.6); if (throttle !== 0 && Math.abs(want - v) > 0.3) { const a = Math.sign(want - v) * (s.accel * mods.accel * (1 - contact) + 6 + Math.abs(fw.y) * GRAVITY * 0.7) * dt, q = vel; q.x += fw.x * a; q.z += fw.z * a; q.y += Math.max(0, fw.y * Math.sign(throttle)) * Math.abs(a) + 2.5 * dt; if (Math.abs(v) > 0.8) this.hung = 0; else if ((this.hung += dt) > 0.7) { this.hung = 0.25; q.y = Math.max(q.y, 1.9); q.x += fw.x * Math.sign(throttle) * 1.5; q.z += fw.z * Math.sign(throttle) * 1.5; } /* (hung up for good: the engine heaves her over it) */ } }
    if (Math.abs(steer) < 0.5) this.gather(Math.sign(throttle), dt);
    // Steering. A raycast vehicle's wheels enforce "no sideways slip" as a hard constraint, which a long tank hull
    // can't overcome, so the hull turns by a yaw rate with inertia (it builds up and runs down: weighty), applied to
    // the hull's orientation and carried into its velocity. Everything else (suspension, slopes, collisions,
    // tipping) stays physical. Slower when moving fast; reversed steering when reversing, like a tank.
    const yawWant = -steer * s.turn * (1 - Math.min(0.45, Math.abs(v) / (s.vmax * 2.2))) * (v < -0.5 ? -1 : 1);
    this.yawRate += (yawWant - this.yawRate) * Math.min(1, dt * 2.8);
    if (grip > 0.3 && Math.abs(this.yawRate) > 1e-4) {
      const upv = this.up(), q = new CANNON.Quaternion(); q.setFromAxisAngle(upv, this.yawRate * dt * grip);
      this.chassis.quaternion = q.mult(this.chassis.quaternion); this.chassis.quaternion.normalize();
      vel.copy(q.vmult(vel));
    }
    // no sliding sideways across a gentle hill
    if (this.shoved <= 0 && contact > 0.5 && tilt < 0.44 && this.up().y > 0.88) { const side = vel.dot(rt), k = Math.min(1, dt * 14); vel.x -= rt.x * side * k; vel.z -= rt.z * side * k; }
    this.level(dt);
    // still on its back after all that (wedged against something): the crew rights it (no soft-locks)
    if (this.up().y < 0.45) { this.flippedT += dt; if (this.flippedT > 4) this.right(); } else this.flippedT = 0;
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
