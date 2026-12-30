// Iron Tide's aircraft (Owner Playtest Feedback #1, item 1): full 3D flight with pitch, roll and yaw, climbing miles up
// and diving back down; guns, homing missiles and bombs that keep the plane's speed and fall in an arc, with a
// bomb-impact predictor; AI pilots who dogfight. Pure maths on THREE vectors, so it runs in Node tests.
import * as THREE from 'three';
import { G, PROJ, intercept } from './ballistics';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
/** g: how many g to pull (1 holds level); roll -1..1; yaw -1..1 (rudder); throttle 0..1 */
export interface Ctrl { g: number; roll: number; yaw: number; throttle: number }
export const density = (alt: number) => Math.exp(-Math.max(0, alt) / 8500), G0 = G;
/** the plane in numbers (section 7's table): lift, how fast lift grows with angle, the most a wing gives, drag, what a hard turn costs, engine, roll */
export const AIR = { kL: 0.0054, slope: 5.4, clMax: 1.4, drag0: 0.0004, induced: 0.11, thrustMax: 6.5, power: 480, rollRate: 1.7, gMax: 4.5, gFree: 5.5 };
const cl = (v: number, m: number) => Math.max(-m, Math.min(m, v)), bankOf = (a: Aircraft) => Math.atan2(-a.right().y, a.up().y);

export class Aircraft {
  pos: THREE.Vector3; vel: THREE.Vector3; q = new THREE.Quaternion(); throttle = 0.85;
  hp: number; maxHp: number; alive = true; team: 0 | 1;
  gunCd = 0; missiles: number; bombs: number; flares: number; missileCd = 0; bombCd = 0; flareCd = 0;
  stall = false; landed = false;
  constructor(pos: THREE.Vector3, heading: number, speed: number, team: 0 | 1, o: { hp?: number; missiles?: number; bombs?: number; flares?: number } = {}) {
    this.pos = pos.clone(); this.q.setFromAxisAngle(Y, heading); this.vel = this.forward().multiplyScalar(speed); this.team = team;
    this.hp = this.maxHp = o.hp ?? 100; this.missiles = o.missiles ?? 4; this.bombs = o.bombs ?? 4; this.flares = o.flares ?? 8;
  }
  forward() { return Z.clone().applyQuaternion(this.q); }
  up() { return Y.clone().applyQuaternion(this.q); }
  right() { return X.clone().applyQuaternion(this.q).negate(); }
  get speed() { return this.vel.length(); }
  /** turning rates (nose up, to the left, rolling right), radians a second */ w = { x: 0, y: 0, z: 0 };
  /** 0..1: how near the wing is to letting go: it shakes from about 0.1 and lets go at 0.5 */ buffet = 0;
  /** what the pilot feels, in g */ g = 1;
  /** 1 whole .. 0 gone: a hurt engine pulls less, a hurt wing drags you to its side and turns worse, a hurt tail answers slowly */ parts = { engine: 1, left: 1, right: 1, tail: 1 };
  /** wheels held (it has come in to be rearmed) */ brake = false;
  /** damage done at a point: the part nearest to it takes it */
  hurt(dmg: number, at?: THREE.Vector3) { const l = at ? at.clone().sub(this.pos).applyQuaternion(this.q.clone().invert()) : new THREE.Vector3(0, 0, 1), k = Math.abs(l.x) > 1.2 ? (l.x > 0 ? 'left' : 'right') : l.z < -1 ? 'tail' : 'engine'; this.parts[k] = Math.max(0, this.parts[k] - (dmg / this.maxHp) * 1.3); return k; }
  /** out when it is coming in to land: it slows, without gaining speed down the slope */ flaps = 0;
  mend() { this.parts = { engine: 1, left: 1, right: 1, tail: 1 }; }
  /** rolling on its wheels: level, steered by the tail, off again when it is fast enough and told to climb */
  private taxi(dt: number, c: Ctrl, groundY: number) {
    const f = this.forward().setY(0).normalize(), V0 = Math.hypot(this.vel.x, this.vel.z), hold = this.brake || c.throttle < 0.15, V = Math.max(0, V0 + ((this.brake ? 0 : this.throttle * AIR.thrustMax * (0.3 + 0.7 * this.parts.engine)) - 0.4 - (hold ? 11 : 0) - 0.0004 * V0 * V0) * dt);
    this.throttle += (Math.max(0, Math.min(1, c.throttle)) - this.throttle) * Math.min(1, dt * 1.5);
    const h = Math.atan2(f.x, f.z) - cl(c.roll + c.yaw, 1) * 0.7 * Math.min(1, V / 6) * dt, lift = V > 41 && c.g > 1.15; this.q.slerp(new THREE.Quaternion().setFromAxisAngle(Y, h), 1 - Math.exp(-dt * 8)); this.w.x = this.w.y = this.w.z = 0; this.g = 1; this.buffet = 0; this.stall = false;
    this.vel.set(Math.sin(h) * V, 0, Math.cos(h) * V); this.pos.addScaledVector(this.vel, dt); this.pos.y = groundY + 1.6; if (lift) { this.landed = false; this.vel.y = 2.5; this.q.multiply(new THREE.Quaternion().setFromAxisAngle(X, -0.16)); this.pos.y += 0.3; }
    return 'landed' as const;
  }
  /**
   * One flight step; returns 'crash' if it hit the ground hard, 'landed' if it touched down gently. The wing makes lift from
   * its angle to the air, lift bends the path, and pulling hard costs speed. "So many g" is turned into a wing angle, and
   * never more than the wing has.
   */
  step(dt: number, c: Ctrl, groundY: number, strip = false): 'ok' | 'crash' | 'landed' {
    if (this.landed) return this.taxi(dt, c, groundY);
    const B = this.parts, wing = Math.min(B.left, B.right);
    const A = AIR, V = Math.max(1, this.speed), rho = density(this.pos.y), qd = rho * V * V, aS = A.clMax / A.slope, w = this.w;
    this.throttle += (Math.max(0, Math.min(1, c.throttle)) - this.throttle) * Math.min(1, dt * 1.5);
    const vb = this.vel.clone().applyQuaternion(this.q.clone().invert()), alpha = Math.atan2(-vb.y, vb.z), slip = Math.atan2(vb.x, vb.z), over = Math.abs(alpha) - aS;
    const lifts = over <= 0 ? A.slope * alpha : Math.sign(alpha) * A.clMax * Math.max(0.35, 1 - 2.2 * over), lift = A.kL * qd * lifts;
    this.buffet = Math.max(0, Math.min(1, (Math.abs(alpha) - aS * 0.85) / (aS * 0.3))); this.stall = this.buffet >= 0.5; this.g = lift / G;
    const drag = this.flaps * 0.0014 * qd + A.drag0 * qd * (1 + 6 * Math.max(0, (V - 115) / 50) ** 2) + A.kL * qd * A.induced * lifts * lifts, thrust = this.throttle * Math.min(A.thrustMax, A.power / V) * rho ** 0.8 * B.engine;
    const f = this.forward(), side = X.clone().applyQuaternion(this.q), vd = this.vel.clone().divideScalar(V), up = vd.clone().cross(side).normalize();
    const acc = f.multiplyScalar(thrust).addScaledVector(vd, -drag).addScaledVector(up, lift).addScaledVector(side, -A.kL * qd * 1.2 * cl(slip, 0.6)); acc.y -= G;
    const g = Math.max(-1.5, Math.min(A.gFree * (0.45 + 0.55 * wing), c.g)), want = Math.max(-0.12, Math.min(aS * 0.9, (g * G) / (A.kL * qd * A.slope)));
    const pitch = cl((lift - G * up.y) / V + (1.6 + 1.6 * B.tail) * (want - alpha), 2.5), roll = (cl(c.roll, 1) * (0.55 + 0.45 * wing) + (B.left - B.right) * 0.3) * A.rollRate * Math.min(1, qd / 3025), yaw = cl(2.2 * slip - cl(c.yaw, 1) * 0.3, 2);
    w.x += (pitch - w.x) * (1 - Math.exp(-dt / 0.28)); w.z += (roll - w.z) * (1 - Math.exp(-dt / 0.3)); w.y += (yaw - w.y) * (1 - Math.exp(-dt / 0.3));
    const th = Math.hypot(w.x, w.y, w.z); if (th > 1e-6) this.q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(-w.x, w.y, w.z).divideScalar(th), th * dt)).normalize();
    this.vel.addScaledVector(acc, dt); this.pos.addScaledVector(this.vel, dt);
    this.gunCd = Math.max(0, this.gunCd - dt); this.missileCd = Math.max(0, this.missileCd - dt); this.bombCd = Math.max(0, this.bombCd - dt); this.flareCd = Math.max(0, this.flareCd - dt);
    if (this.pos.y < groundY + 1.6) {
      const gentle = V < (strip ? 75 : 52) && this.up().y > (strip ? 0.8 : 0.9) && this.vel.y > (strip ? -9 : -4.5); // a mown strip forgives more than a field
      this.pos.y = groundY + 1.6;
      if (gentle) { this.vel.y = 0; this.landed = true; this.flaps = 0; return 'landed'; }
      return 'crash';
    }
    this.landed = false;
    return 'ok';
  }
}

/** the g that keeps the plane on the path it is on, whatever its bank, and the climb angle it is on */
const holding = (a: Aircraft) => { const V = Math.max(1, a.speed), climb = Math.asin(cl(a.vel.y / V, 1)), b = bankOf(a); return { climb, b, g: Math.abs(b) < 1.4 ? Math.cos(climb) / Math.cos(b) : Math.max(0, a.up().y) }; };

/**
 * What the player's keys do. The stick eases in and out. Left and right ask for a bank (up to 70 degrees) and the plane adds
 * the pull that holds the turn; let go and it levels within a second and a half. Up and down ask for g. Hold `free` (Shift)
 * for unassisted rolls and a harder pull. A dive you set up is held, so bombing runs stay steady.
 */
export class PilotAssist {
  private p = 0; private r = 0; private y = 0;
  step(dt: number, k: { pitch: number; roll: number; yaw: number; free: boolean }, a: Aircraft, throttle: number): Ctrl {
    const ease = (v: number, to: number) => v + (to - v) * (1 - Math.exp(-dt * (to === 0 ? 7 : 4.5)));
    this.p = ease(this.p, k.pitch); this.r = ease(this.r, k.roll); this.y = ease(this.y, k.yaw);
    const H = holding(a), most = k.free ? AIR.gFree : AIR.gMax, per = Math.max(1, a.speed) / G; let roll = this.r, g = H.g;
    const looping = Math.abs(k.pitch) > 0 && Math.abs(H.b) > 1.7; // over the top of a loop: leave the wings alone
    if (!k.free && !looping) {
      const steep = Math.max(0, Math.min(1, (0.97 - Math.abs(a.forward().y)) / 0.15)); // near vertical, "level" means nothing
      roll = cl((this.r * 1.22 - H.b) * 2.6 - a.w.z * 0.42, 1) * steep + this.r * (1 - steep);
      if (k.pitch === 0 && Math.abs(H.b) < 1.4) { if (Math.abs(H.climb) < 0.3) g -= (H.climb * 0.7 * per) / Math.cos(H.b); else if (H.climb > 0.45) g -= (H.climb - 0.45) * 1.6 * per; } // settle to level; too steep to last eases over
    }
    g = this.p >= 0 ? g + (most - g) * this.p : g + this.p * (g + 1.5);
    return { g: Math.max(-1.5, Math.min(most, g)), roll: cl(roll, 1), yaw: cl(this.y, 1), throttle };
  }
}

/**
 * Flying to a direction, for the pointer and for every bot: work out which way the path must bend, add what holds it up
 * against gravity, roll so the wing's lift points that way, and pull. Small corrections come out nearly wings level.
 */
export function flyTo(a: Aircraft, want: THREE.Vector3, throttle: number, most = AIR.gMax, eager = 1.1): Ctrl {
  const V = Math.max(1, a.speed), vd = a.vel.clone().divideScalar(V), side = want.clone().addScaledVector(vd, -want.dot(vd)), s = side.length(), ang = Math.atan2(s, want.dot(vd));
  if (s < 1e-4) side.copy(a.up()); else side.divideScalar(s);
  const L = side.multiplyScalar(V * Math.min(1.2, ang * eager)).add(Y.clone().multiplyScalar(G)); L.addScaledVector(vd, -L.dot(vd)); const l = L.clone().applyQuaternion(a.q.clone().invert()), err = Math.atan2(-l.x, l.y);
  const g = (L.length() / G) * Math.max(0, Math.cos(err)); return { g: Math.max(0, Math.min(most, g)), roll: cl(err * 2.4 - a.w.z * 0.4, 1), yaw: 0, throttle };
}

export interface Missile { pos: THREE.Vector3; vel: THREE.Vector3; team: 0 | 1; target: { pos: THREE.Vector3 } | null; life: number; decoy: boolean; dmg: number }
/** proportional navigation; flares in range may pull it off (once) */
export function steerMissile(m: Missile, dt: number, flares: { pos: THREE.Vector3; team: 0 | 1 }[]) {
  m.life -= dt;
  if (!m.decoy) for (const f of flares) if (f.team !== m.team && f.pos.distanceTo(m.pos) < 450 && Math.random() < dt * 3.5) { m.target = f; m.decoy = true; break; }
  const sp = 240;
  if (m.target) {
    const to = m.target.pos.clone().sub(m.pos).normalize(), cur = m.vel.clone().normalize();
    const turn = Math.min(1, 2.2 * dt / Math.max(0.001, cur.angleTo(to)));
    m.vel.copy(cur.lerp(to, turn).normalize().multiplyScalar(sp));
  }
  m.vel.y -= G * 0.15 * dt;
  m.pos.addScaledVector(m.vel, dt);
}

// ------------------------------------------------------------------ fighters
/** climb: get above; dive: come down on the target; away: past it, up and out; evade: someone is behind; orbit: nothing to do */
export type FighterMode = 'climb' | 'dive' | 'away' | 'evade' | 'orbit';
export interface Fighter { mode: FighterMode; t: number; burst: number; rest: number; side: number; /** 0..1: how low it dares to pull out */ nerve: number }
export const newFighter = (nerve: number): Fighter => ({ mode: 'climb', t: 0, burst: 0, rest: 0, side: 1, nerve });
/** the height a pull-out from this dive takes */
export const pullOut = (a: Aircraft, g = AIR.gMax * 0.85) => { const V = a.speed, s = Math.max(0, -a.vel.y / Math.max(1, V)); return (V * V * (1 - Math.sqrt(1 - s * s))) / ((g - 0.6) * G) + V * s * 0.7; };

/**
 * A fighter flies the same plane as you. Height is speed and speed is turning, so it climbs above, dives, fires for under a
 * second, and goes up and away. With someone behind it: down for speed if there is height, else hard across them, or over its
 * own flak. `lead` false: its partner has the attack, so it stays high and waits.
 */
export function fighter(F: Fighter, me: Aircraft, target: { pos: THREE.Vector3; vel: THREE.Vector3 } | null, threat: Aircraft | null, groundY: number, t: number, dt: number, o: { lead: boolean; flak: THREE.Vector3 | null }): { c: Ctrl; fire: boolean } {
  const alt = me.pos.y - groundY, V = me.speed, fwd = me.vel.clone().normalize(), level = fwd.clone().setY(0).normalize(), go = (m: FighterMode) => { if (F.mode !== m) { F.mode = m; F.t = 0; } }; F.t += dt; F.rest -= dt;
  const to = target ? target.pos.clone().sub(me.pos) : null, d = to ? to.length() : 0, low = !target || target.pos.y - groundY < 60;
  const back = threat ? threat.pos.clone().sub(me.pos) : null, tailed = !!threat && !!back && back.length() < 650 && back.dot(fwd) < 0 && threat.forward().dot(back.clone().normalize()) < -0.93;
  if (tailed && F.mode !== 'evade') { go('evade'); const r = back!.dot(me.right()); F.side = Math.abs(r) > 5 ? Math.sign(r) : t % 2 < 1 ? 1 : -1; }
  if (F.mode === 'evade' && !tailed && F.t > 2.5) go('climb'); if (!target && F.mode !== 'evade') go('orbit'); else if (F.mode === 'orbit') go('climb');
  if (F.mode === 'climb' && to && o.lead && (low ? alt > 260 && d > 500 : me.pos.y > target!.pos.y + 130 && d < 500 + (me.pos.y - target!.pos.y) * 2 + Math.max(0, -to.dot(target!.vel) / d) * 9) && d < 1900) go('dive');
  if (F.mode === 'climb' && to && o.lead && !low && d < 1900 && (((F.t > 14 || alt > 850) && V > 70) || (to.dot(target!.vel) < -d * 40 && to.dot(fwd) > d * 0.85 && d > 500))) go('dive'); // it cannot get above you, or you are coming straight at it: it comes as it is
  if (F.mode === 'dive' && (d < (low ? 330 : 170) || F.t > (V > target!.vel.length() + 4 ? 32 : 16) || (!low && F.t > 7 && me.pos.y < target!.pos.y + 15 && (d > 600 || F.t > 13)) || !o.lead || (F.t > 2 && to!.dot(fwd) < 0) || F.burst > 0.85)) { go('away'); F.burst = 0; F.side = t % 2 < 1 ? 1 : -1; }
  if (F.mode === 'away' && F.t > 4) go('climb');
  let want: THREE.Vector3, most = AIR.gMax * 0.85, eager = 1.1, fire = false, c: Ctrl; const rise = V < 52 ? -0.1 : V < 66 ? 0.12 : 0.36;
  if (F.mode === 'dive') {
    const L = intercept(me.pos, me.vel, target!.pos, target!.vel, PROJ.bullet.speed, PROJ.bullet.drag); want = L ? L.dir.clone() : to!.clone().normalize(); const off = me.forward().angleTo(want); eager = d < 900 ? 3.2 : 1.8;
    want.add(fwd).sub(me.forward()).normalize(); // it is the nose that must point there, not the path
    if (d < 620 && off < 0.035 && F.rest <= 0) { fire = true; F.burst += dt; } else if (F.burst > 0.45) { F.rest = 0.8; F.burst = 0; }
  } else if (F.mode === 'evade') {
    if (o.flak && alt < 700) want = o.flak.clone().sub(me.pos).setY(0).normalize().setY(-0.05); else if (alt > 420 && V < 95 && F.t < 3) want = level.clone().addScaledVector(me.right().setY(0).normalize(), F.side * 0.7).setY(-0.65);
    else want = level.clone().multiplyScalar(0.15).add(new THREE.Vector3(-level.z, 0, level.x).multiplyScalar(F.side)).setY(alt < 200 ? 0.15 : -0.08);
    most = AIR.gMax; eager = 2;
  } else if (F.mode === 'away') want = level.clone().addScaledVector(new THREE.Vector3(-level.z, 0, level.x), F.side * 0.25).setY(rise);
  else if (F.mode === 'climb' && to) { const flat = to.clone().setY(0), n = flat.length(), h = (low ? 420 : target!.pos.y - me.pos.y + 300 + (o.lead ? 0 : 150)) - (low ? alt : 0); flat.divideScalar(Math.max(1, n)); if (n < 700) flat.addScaledVector(new THREE.Vector3(-flat.z, 0, flat.x), F.side * 1.6).normalize(); want = flat.setY(h > 0 && alt < 950 ? rise : -0.05); }
  else want = new THREE.Vector3(Math.sin(t * 0.1), Math.max(-0.2, Math.min(rise, (600 - alt) / 500)), Math.cos(t * 0.1));
  // the ground comes first: it pulls out when it has to, and a bold one leaves it late
  if (alt < pullOut(me) + 75 - F.nerve * 35 || alt < 70) { want = level.clone().setY(V < 50 ? 0.12 : 0.45); most = AIR.gFree; eager = 3; fire = false; }
  c = flyTo(me, want.normalize(), 1, most, eager); return { c, fire };
}
