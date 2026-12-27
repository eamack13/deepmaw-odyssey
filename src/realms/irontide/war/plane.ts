// Iron Tide's aircraft (Owner Playtest Feedback #1, item 1): full 3D flight with pitch, roll and yaw, climbing miles up
// and diving back down; guns, homing missiles and bombs that keep the plane's speed and fall in an arc, with a
// bomb-impact predictor; AI pilots who dogfight. Pure maths on THREE vectors, so it runs in Node tests.
import * as THREE from 'three';

export const G = 9.82;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
export interface Ctrl { pitch: number; roll: number; yaw: number; throttle: number }
export const density = (alt: number) => Math.exp(-Math.max(0, alt) / 8500);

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
  /** one flight step; returns 'crash' if it hit the ground hard, 'landed' if it touched down gently */
  step(dt: number, c: Ctrl, groundY: number): 'ok' | 'crash' | 'landed' {
    const V = this.speed, rho = density(this.pos.y);
    this.throttle += (Math.max(0, Math.min(1, c.throttle)) - this.throttle) * Math.min(1, dt * 1.5);
    // control authority: needs airflow; thin air at altitude softens everything
    const k = Math.max(0.12, Math.min(1, (V - 22) / 55)) * (0.4 + 0.6 * Math.pow(rho, 0.4));
    const dq = new THREE.Quaternion();
    dq.setFromAxisAngle(X, -c.pitch * 1.55 * k * dt); this.q.multiply(dq);
    dq.setFromAxisAngle(Z, c.roll * 2.8 * k * dt); this.q.multiply(dq);
    dq.setFromAxisAngle(Y, -c.yaw * 0.55 * k * dt); this.q.multiply(dq);
    this.q.normalize();
    // stall: too slow, the nose falls through
    this.stall = V < 36;
    if (this.stall) { const f = this.forward(), axis = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, -1, 0)); if (axis.lengthSq() > 1e-6) { dq.setFromAxisAngle(axis.normalize(), (1 - V / 36) * 0.9 * dt); this.q.premultiply(dq); } }
    const f = this.forward();
    // thrust, drag, gravity
    this.vel.addScaledVector(f, this.throttle * 10 * Math.pow(rho, 1.5) * dt); // the engine breathes thinner air: a ceiling around 8 km
    this.vel.addScaledVector(this.vel, -V * 0.0008 * (0.3 + 0.7 * rho) * dt);
    this.vel.y -= G * dt;
    // lift: the airflow bends the velocity toward where the nose points (stronger the faster you fly)
    const align = Math.min(1, V * V * rho * 0.00012 * dt * 60) * (this.stall ? 0.25 : 1);
    const vdir = this.vel.clone().normalize(), want = vdir.clone().lerp(f, align).normalize();
    this.vel.copy(want.multiplyScalar(this.vel.length()));
    // a little lift against gravity in level flight, proportional to airspeed
    this.vel.y += Math.min(G * 0.92, V * V * rho * 0.0011) * Math.max(0, this.up().y) * dt;
    this.pos.addScaledVector(this.vel, dt);
    this.gunCd = Math.max(0, this.gunCd - dt); this.missileCd = Math.max(0, this.missileCd - dt); this.bombCd = Math.max(0, this.bombCd - dt); this.flareCd = Math.max(0, this.flareCd - dt);
    if (this.pos.y < groundY + 1.6) {
      const gentle = V < 48 && this.up().y > 0.9 && this.vel.y > -4;
      this.pos.y = groundY + 1.6;
      if (gentle) { this.vel.y = 0; this.vel.multiplyScalar(1 - dt * 0.6); this.landed = true; return 'landed'; }
      return 'crash';
    }
    this.landed = false;
    return 'ok';
  }
}

/**
 * What the player's keys do. Raw keys are all or nothing, which made the plane twitchy, so the stick eases in and out
 * and the plane helps: left and right bank it (up to about 65 degrees) and it turns with the bank; let go and it levels
 * itself. Hold `free` (Shift) for unassisted rolls. A dive you set up is held, so bombing runs stay steady.
 */
export class PilotAssist {
  private p = 0; private r = 0; private y = 0;
  step(dt: number, k: { pitch: number; roll: number; yaw: number; free: boolean }, a: Aircraft, throttle: number): Ctrl {
    const ease = (v: number, to: number) => v + (to - v) * (1 - Math.exp(-dt * (to === 0 ? 7 : 4.5)));
    this.p = ease(this.p, k.pitch); this.r = ease(this.r, k.roll); this.y = ease(this.y, k.yaw);
    const f = a.forward(), bank = Math.atan2(-a.right().y, a.up().y), cl = (v: number, m: number) => Math.max(-m, Math.min(m, v));
    let roll = this.r * 0.85, pitch = this.p * 0.72, yaw = this.y;
    const looping = k.pitch !== 0 && Math.abs(bank) > 1.7; // over the top of a loop: leave the wings alone
    if (!k.free && !looping) {
      const steep = Math.max(0, Math.min(1, (0.94 - Math.abs(f.y)) / 0.2)); // near vertical, "level" means nothing
      roll = cl((this.r * 1.13 - bank) * 1.25, 0.6) * steep + this.r * 0.85 * (1 - steep);
      // the turn that goes with the bank, a little tighter than real, and the nose held up through it
      const w = steep * Math.min(0.5, (G * 1.9 * Math.abs(Math.tan(cl(bank, 1.2)))) / Math.max(45, a.speed));
      if (Math.abs(bank) < 1.5) { pitch += (w * Math.abs(Math.sin(bank))) / 1.55; yaw += (Math.sign(bank) * w * Math.cos(bank)) / 0.55; }
      if (k.pitch === 0 && Math.abs(f.y) < 0.3) pitch -= f.y * 0.5 * Math.cos(bank); // near level, settle to level
    }
    if (!k.free && k.pitch === 0 && f.y > 0.5) { // too steep to last: ease the nose down before it stalls
      pitch -= Math.min(0.6, (f.y - 0.5) * 1.6) * (Math.abs(bank) < Math.PI / 2 ? 1 : -1);
    }
    return { pitch: cl(pitch, 1), roll: cl(roll, 1), yaw: cl(yaw, 1), throttle };
  }
}

/**
 * Flying by pointing: which way to push the stick to bring the nose round to `want` (a direction in the world). The plane
 * banks toward it, pulls through the turn and eases off as it arrives; PilotAssist still smooths it like a key press.
 */
export function pointFly(a: Aircraft, want: THREE.Vector3): { pitch: number; roll: number; yaw: number } {
  const f = a.forward(), l = want.clone().applyQuaternion(a.q.clone().invert()), cl = (v: number) => Math.max(-1, Math.min(1, v));
  let side = Math.atan2(f.x, f.z) - Math.atan2(want.x, want.z); side -= Math.round(side / (Math.PI * 2)) * Math.PI * 2; // positive: it is to the right
  const flat = Math.hypot(want.x, want.z) > 0.25 && Math.hypot(f.x, f.z) > 0.25 ? side : Math.atan2(-l.x, l.z), up = Math.atan2(l.y, Math.max(0.2, l.z));
  return { pitch: Math.abs(up) < 0.01 ? 0 : cl(up * 2.6), roll: cl(flat * 2.4), yaw: cl((-l.x / Math.max(0.3, l.z)) * 1.6) };
}

/** where a bomb released now would land (CCIP): simulate its fall against the ground */
export function bombImpact(pos: THREE.Vector3, vel: THREE.Vector3, groundAt: (x: number, z: number) => number): THREE.Vector3 | null {
  const p = pos.clone(), v = vel.clone(); const dt = 0.05;
  for (let i = 0; i < 1200; i++) { v.y -= G * dt; v.multiplyScalar(1 - 0.004 * dt); p.addScaledVector(v, dt); const gy = groundAt(p.x, p.z); if (p.y <= gy) { p.y = gy; return p; } }
  return null;
}

/** where to aim guns so bullets (speed s) meet a target moving at tv: the lead point */
export function leadPoint(shooter: THREE.Vector3, target: THREE.Vector3, tv: THREE.Vector3, s: number) {
  let t = shooter.distanceTo(target) / s;
  for (let i = 0; i < 3; i++) { const p = target.clone().addScaledVector(tv, t); t = shooter.distanceTo(p) / s; }
  const p = target.clone().addScaledVector(tv, t); p.y += 0.5 * G * t * t; // the bullets will drop: aim a little high
  return p;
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

/**
 * An AI pilot: pursue the target with lead, break hard when someone is on its tail, never fly into the ground.
 * Returns the controls and whether the guns bear.
 */
export function aiPilot(me: Aircraft, target: { pos: THREE.Vector3; vel: THREE.Vector3 } | null, threat: Aircraft | null, groundY: number, t: number): { c: Ctrl; fire: boolean } {
  const c: Ctrl = { pitch: 0, roll: 0, yaw: 0, throttle: 1 };
  const alt = me.pos.y - groundY;
  let goal: THREE.Vector3;
  if (alt < 180 || me.vel.y < -40 && alt < 500) goal = me.pos.clone().add(me.forward().setY(0).normalize().multiplyScalar(200)).setY(me.pos.y + 300);
  else if (threat && threat.pos.distanceTo(me.pos) < 500 && threat.forward().dot(me.pos.clone().sub(threat.pos).normalize()) > 0.9) {
    // someone on my tail: a break turn and a weave
    goal = me.pos.clone().add(me.right().multiplyScalar(Math.sin(t * 0.7) > 0 ? 400 : -400)).add(new THREE.Vector3(0, -60, 0));
  } else if (target) goal = leadPoint(me.pos, target.pos, target.vel, 820);
  else goal = new THREE.Vector3(Math.sin(t * 0.1) * 600, 900, Math.cos(t * 0.1) * 600);
  const local = goal.clone().sub(me.pos).applyQuaternion(me.q.clone().invert()); // x left?, y up, z forward
  const ang = Math.atan2(-local.x, local.y);
  c.roll = Math.max(-1, Math.min(1, ang * 1.8));
  c.pitch = Math.max(-1, Math.min(1, (local.y / Math.max(1, Math.hypot(local.x, local.y, local.z))) * 6 + (Math.abs(ang) < 1.2 ? 0.4 : 0)));
  c.yaw = Math.max(-1, Math.min(1, -local.x / Math.max(1, local.z) * 2));
  const fire = !!target && local.z > 0 && local.z < 650 && Math.hypot(local.x, local.y) < local.z * 0.07;
  return { c, fire };
}
