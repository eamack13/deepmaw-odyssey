// The air over the Small World: dogfights round a ball. Everyone flies the same plane as in Iron Tide, eight times smaller, over a
// Frame that slides along the curve (ball.ts). Nobody can see through the planet, and that is the whole tactic here.
import * as THREE from 'three';
import { AIR, Aircraft, flyTo, PilotAssist, type Ctrl } from '../../realms/smallworld/own/irontide-war-plane';
import { mulberry32 } from '../../engine/rng';
import { from, Frame, ground, place, R, SCALE } from './ball';

export type Kind = 'moth' | 'swift' | 'folder' | 'mirror' | 'kite' | 'unsent';
export const KINDS: Record<Kind, { name: string; hearts: number; v: number; cost: number; dust: number; r: number }> = {
  moth: { name: 'Moth', hearts: 1, v: 6, cost: 1, dust: 6, r: 1.15 }, swift: { name: 'Swift', hearts: 2, v: 7.8, cost: 2, dust: 12, r: 1.15 }, folder: { name: 'Folder', hearts: 3, v: 6, cost: 3, dust: 20, r: 1.35 },
  mirror: { name: 'Mirror', hearts: 2, v: 8, cost: 3, dust: 20, r: 1.2 }, kite: { name: 'Kite', hearts: 4, v: 2.8, cost: 4, dust: 20, r: 1.7 }, unsent: { name: 'The Unsent', hearts: 9, v: 7, cost: 0, dust: 120, r: 4.2 },
};
const clampY = (v: number) => Math.max(-0.45, Math.min(0.45, v));
export const SHAPES = ['crane', 'dart', 'boat'] as const; export type Shape = (typeof SHAPES)[number];
export interface Stick { pitch: number; roll: number; yaw: number; boost: boolean; slow: boolean; fire: boolean; follow: boolean; flare: boolean; free: boolean; use: boolean }
export const still = (): Stick => ({ pitch: 0, roll: 0, yaw: 0, boost: false, slow: false, fire: false, follow: false, flare: false, free: false, use: false });
/** anything that flies: its patch of ground, its height, and an Aircraft whose own x and z are always 0 */
export class Flyer {
  f: Frame; a: Aircraft; hearts = 1; t = 0;
  constructor(n: THREE.Vector3, h: number, v: number, toward?: THREE.Vector3) { this.f = new Frame(n, toward); this.a = new Aircraft(new THREE.Vector3(0, h * SCALE, 0), 0, v * SCALE, 0); }
  get h() { return this.a.pos.y / SCALE; }
  get v() { return this.a.speed / SCALE; }
  pos(o = new THREE.Vector3()) { return this.f.pos(this.h, o); }
  /** how it lies in the world */
  q(o = new THREE.Quaternion()) { return o.copy(this.f.q).multiply(this.a.q); }
  /** where something is, seen from here: metres, in this one's own flat frame */
  see(f: Frame, h: number) { return this.f.to(f.up()).setY(h - this.h); }
  move(dt: number, c: Ctrl) {
    const under = Math.max(0, ground(this.f.up())); const r = this.a.step(dt, c, under * SCALE - 1.6); const p = this.a.pos; this.f.glide(p.x / SCALE, p.z / SCALE, this.h); p.x = p.z = 0; this.t += dt;
    if (this.h > 78) this.a.vel.y -= (this.h - 78) * 3 * dt; // the air runs out
    if (r !== 'ok') { this.a.landed = false; this.a.vel.y = Math.max(14, Math.abs(this.a.vel.y) * 0.5); this.a.q.slerp(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(this.a.vel.x, this.a.vel.z)), 0.7); } return r; // paper bounces
  }
}
export interface Raider extends Flyer { id: number; kind: Kind; mode: string; mt: number; cd: number; lit: number; lost: number; last: { f: Frame; h: number } | null; side: number; string: boolean; shape: number; took: boolean; warn: number; gone: boolean }
export interface Shot { f: Frame; h: number; v: THREE.Vector3; left: number; mine: boolean; from: Kind | 'you' }
export interface Wall { f: Frame; h: number; t: number; side: number; done: boolean }
export interface Ev { k: string; n?: THREE.Vector3; h?: number; kind?: Kind; s?: string; i?: number }
export interface Plan { id: string; raiders: Kind[]; /** how many in the air at once */ most: number; goal: 'down' | 'walls' | 'rain' | 'unsent' | 'lap'; need: number; bite: number; hearts: number; level: 'calm' | 'easy' | 'normal' | 'hard' }
const LEVEL = { calm: { bite: 2, aim: 0, cd: 9, take: 9, chase: 0 }, easy: { bite: 1.5, aim: 0.08, cd: 2.2, take: 7, chase: 1 }, normal: { bite: 1.2, aim: 0.045, cd: 1.5, take: 5, chase: 2 }, hard: { bite: 1, aim: 0.02, cd: 1.05, take: 3.5, chase: 2 } };
/** how much warmth the flower has */
export const GLOW = 6;
export const SHOT_V = 100, REACH = 90, FLOWER = place('hill', 0, 0);
/** can two things see each other round the curve? */
export const sees = (a: Frame, ha: number, b: Frame, hb: number) => a.up().angleTo(b.up()) < Math.acos(R / (R + Math.max(0.2, ha))) + Math.acos(R / (R + Math.max(0.2, hb)));

export class Sky {
  me: Flyer; hearts: number; max: number; hurt = 0; crumple = 0; down = 0; raiders: Raider[] = []; shots: Shot[] = []; walls: Wall[] = []; ev: Ev[] = []; glow = GLOW; t = 0; over: '' | 'won' | 'lost' = ''; score = 0; passes = 0; dust = 0; cool = 0; flares = 3; flareT = 0; target: Raider | null = null; shotsFired = 0; hits = 0;
  cloud: { f: Frame; h: number; turn: number; rings: number; was: number; raining: number } | null = null; gates: { f: Frame; h: number }[] = []; gate = 0; lap = 0; readonly L; /** the letter is open: guns do nothing, only a hand will */ open = false;
  private queue: Kind[]; private pilot = new PilotAssist(); private R: () => number; private id = 0; private trail: { f: Frame; h: number }[] = []; private trailT = 0; private spawnT = 1.5; private th = 0.7;
  constructor(public plan: Plan, at: THREE.Vector3, toward?: THREE.Vector3, seed = 1) {
    this.R = mulberry32(seed * 977 + 5); this.L = LEVEL[plan.level]; this.me = new Flyer(at, Math.max(0, ground(at)) + 7, 7.4, toward); this.me.a.vel.y = 9; this.hearts = this.max = plan.hearts; this.queue = plan.raiders.slice();
    if (plan.goal === 'rain') this.cloud = { f: new Frame(place('isles', 4, 14)), h: 17, turn: 0, rings: 0, was: 0, raining: 0 };
    if (plan.goal === 'lap') { const f = this.me.f.clone(); for (let i = 0; i < 8; i++) { for (let k = 0; k < 10; k++) f.glide(0, (Math.PI * 2 * R) / 80); this.gates.push({ f: f.clone(), h: 24 }); } }
  }
  /** what you can still shoot, nearest first by the way there */
  get live() { return this.raiders.filter((r) => r.hearts > 0 && !r.gone); }
  spawn(kind: Kind) {
    const a = this.R() * Math.PI * 2, d = kind === 'kite' ? 120 : kind === 'unsent' ? 70 : 85 + this.R() * 70, f = new Frame(kind === 'mirror' || kind === 'swift' ? this.me.f.up() : FLOWER); for (let i = 0; i < 20; i++) f.glide((Math.sin(a) * d) / 20, (Math.cos(a) * d) / 20);
    const r = Object.assign(new Flyer(f.up(), kind === 'kite' ? 24 : 16 + this.R() * 14, KINDS[kind].v, FLOWER), { id: ++this.id, kind, mode: 'come', mt: 0, cd: 1.5 + this.R(), lit: 0, lost: 0, last: null, side: this.R() < 0.5 ? -1 : 1, string: kind === 'kite', shape: 0, took: false, warn: 0, gone: false }) as Raider; r.hearts = KINDS[kind].hearts; this.raiders.push(r); this.ev.push({ k: 'come', kind, n: r.f.up(), h: r.h }); return r;
  }
  /** where to point so that a shot and the target arrive together (your own flat frame) */
  lead(r: { f: Frame; h: number; a: Aircraft }, me: Flyer = this.me) { const p = me.see(r.f, r.h), v = me.f.hear(r.f, r.a.vel).multiplyScalar(1 / SCALE), own = me.a.vel.clone().multiplyScalar(1 / SCALE); let t = p.length() / SHOT_V; for (let i = 0; i < 3; i++) t = p.clone().addScaledVector(v, t).addScaledVector(own, -t).length() / SHOT_V; return p.addScaledVector(v, t).addScaledVector(own, -t); }
  private fire(w: Flyer, dir: THREE.Vector3, mine: boolean, from: Kind | 'you', speed = SHOT_V) { this.shots.push({ f: w.f.clone(), h: w.h, v: dir.clone().normalize().multiplyScalar(speed).addScaledVector(w.a.vel, 1 / SCALE), left: REACH / speed, mine, from }); }
  private steer(w: Flyer, want: THREE.Vector3, v: number, most = AIR.gMax * 0.7, eager = 1.6) { const under = w.h - Math.max(0, ground(w.f.up())); if (under < 3.2) want.y = Math.max(want.y, Math.hypot(want.x, want.z) * (under < 1.6 ? 0.7 : 0.25)); return flyTo(w.a, want.normalize(), Math.max(0.05, Math.min(1, 0.45 + (v * SCALE - w.a.speed) * 0.06)), most, eager); }

  update(dt: number, k: Stick) {
    if (this.over) return; this.t += dt; const me = this.me; this.hurt = Math.max(0, this.hurt - dt); this.crumple = Math.max(0, this.crumple - dt); this.cool = Math.max(0, this.cool - dt); this.flareT = Math.max(0, this.flareT - dt);
    // you
    if (this.down > 0) { this.down -= dt; if (this.down <= 0) { me.f.set(FLOWER, me.f.pos(0).add(new THREE.Vector3(0, 0, 1).applyQuaternion(me.f.q))); me.a.pos.set(0, 9 * SCALE, 0); me.a.q.identity(); me.a.vel.set(0, 8, 58); this.hearts = this.max; this.hurt = 2.5; this.ev.push({ k: 'back' }); } }
    else {
      const T = (this.target = this.pick()), v = k.boost ? 11.5 : k.slow ? 5.4 : 7.6; this.th += (Math.max(0.04, Math.min(1, (k.boost ? 1 : 0.5) + (v * SCALE - me.a.speed) * 0.05)) - this.th) * Math.min(1, dt * 4);
      let c: Ctrl; const L = T && this.lead(T); if (k.follow && L && !k.roll && !k.pitch) { const flat = L.clone(); if (L.length() < 9) flat.y += 4; c = this.steer(me, flat, k.slow ? 5.4 : k.boost ? 11.5 : Math.min(11, Math.max(5.4, L.length() * 0.22 + T!.v)), AIR.gMax * 0.85, 2); c.throttle = this.th; } else c = this.pilot.step(dt, { pitch: k.pitch, roll: k.roll, yaw: k.yaw, free: k.free }, me.a, this.th);
      if (me.move(dt, c) !== 'ok') this.ev.push({ k: 'bounce', n: me.f.up(), h: me.h });
      if (this.crumple > 0) me.a.vel.multiplyScalar(Math.exp(-dt * 0.5));
      if (k.fire && this.cool <= 0 && this.crumple <= 0 && !this.open) { this.cool = 1 / 6; const fw = me.a.forward(); if (L && L.length() < REACH) { const w = L.clone().normalize(), a = w.angleTo(fw); if (a < 0.13) fw.lerp(w, a < 0.07 ? 0.9 : 0.55).normalize(); } this.fire(me, fw, true, 'you'); this.shotsFired++; this.ev.push({ k: 'shot' }); }
      if (k.fire && this.open && this.cool <= 0) { this.cool = 0.6; this.ev.push({ k: 'dry' }); }
      if (k.flare && this.flares > 0 && this.flareT <= 0) { this.flares--; this.flareT = 1.6; for (const r of this.live) if (r.mode === 'chase' && me.see(r.f, r.h).length() < 60) { r.mode = 'away'; r.mt = 0; } this.shots = this.shots.filter((s) => s.mine || me.see(s.f, s.h).length() > 14); this.ev.push({ k: 'flare', n: me.f.up(), h: me.h }); }
    }
    this.trailT -= dt; if (this.trailT <= 0) { this.trailT = 0.1; this.trail.push({ f: me.f.clone(), h: me.h }); if (this.trail.length > 31) this.trail.shift(); }
    // them
    this.spawnT -= dt; if (this.queue.length && this.live.length < this.plan.most && this.spawnT <= 0) { this.spawnT = 2.2; this.spawn(this.queue.shift()!); }
    let chasing = this.live.filter((r) => r.mode === 'chase').length;
    for (const r of this.raiders) { if (r.gone) continue; if (r.hearts <= 0) { r.lit += dt; if (r.lit > 2.4) r.gone = true; continue; } r.mt += dt; r.cd -= dt; r.warn = Math.max(0, r.warn - dt); if (r.mode !== 'chase' && r.mode !== 'come' && r.mode !== 'away') r.mode = 'come'; chasing = this.think(r, dt, chasing); }
    this.fly(dt); this.goals(dt, k);
  }
  /** the one you are after: whoever is nearest to straight ahead, and near */
  private pick(): Raider | null { let b: Raider | null = null, s = 1e9; const fw = this.me.a.forward(); for (const r of this.live) { const p = this.me.see(r.f, r.h), d = p.length(), q = d * (1.6 - p.dot(fw) / Math.max(1, d)) * (r === this.target ? 0.75 : 1); if (q < s) { s = q; b = r; } } return b; }
  private think(r: Raider, dt: number, chasing: number): number {
    const me = this.me, K = KINDS[r.kind], up = this.down <= 0, see = up && sees(r.f, r.h, me.f, me.h), to = r.see(me.f, me.h), d = to.length(), fw = r.a.forward(), home = r.see(new Frame(FLOWER), ground(FLOWER) + 3); let want = home.clone(), v = K.v, most = AIR.gMax * 0.6;
    if (see) { r.last = { f: me.f.clone(), h: me.h }; r.lost = 0; } else r.lost += dt;
    if (r.kind === 'kite') { // it drifts, and it hums
      const n = Math.hypot(home.x, home.z), u = Math.min(1, n / 6); r.a.vel.set((home.x / Math.max(1, n)) * K.v * SCALE * u, 0, (home.z / Math.max(1, n)) * K.v * SCALE * u); r.f.glide((r.a.vel.x / SCALE) * dt, (r.a.vel.z / SCALE) * dt, r.h); r.a.pos.y += (ground(FLOWER) + 14 + Math.sin(r.t * 0.8) * 1.5 - r.h) * dt * 1.2; r.t += dt; r.a.q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(home.x, home.z));
      if (n < 5 && r.string && r.mt > 4) { r.string = false; this.take(r, 1); } if (n < 5 && !r.string && r.mt > this.L.take * 4) { r.mt = 0; this.take(r, 1); }
      if (r.string && up && this.hurt <= 0) for (let i = 2; i < 9; i++) if (Math.hypot(to.x, to.z) < 0.9 && Math.abs(to.y + i) < 0.7) { this.ouch(r.kind); r.string = false; break; } return chasing;
    }
    if (r.kind === 'unsent') return this.unsent(r, dt, to, d, see), chasing;
    const leave = () => { r.mode = 'away'; r.mt = 0; r.side = -r.side; };
    if (r.kind === 'swift' || r.kind === 'mirror') {
      if (r.mode === 'come') { if (r.last && this.L.chase > chasing && (see || r.lost < 5) && d < 95) { r.mode = 'chase'; r.mt = 0; chasing++; if (r.kind === 'swift') this.ev.push({ k: 'whistle', n: r.f.up(), h: r.h }); } else { want = r.last ? r.see(r.last.f, r.last.h + 8) : to.clone(); if (want.length() < 10) { want.set(Math.sin(r.t * 0.6) * 5, 2, Math.cos(r.t * 0.6) * 5); r.last = null; } } }
      if (r.mode === 'chase') {
        if (r.kind === 'mirror') { const p = this.trail[0] ?? { f: me.f, h: me.h }; want = r.see(p.f, p.h); v = want.length() > 5 ? 9.5 : me.v; if (want.length() < 2.5) want = to.clone(); if (r.mt > 9) leave(); } else { want = this.lead(me, r); v = d < 9 ? me.v * 0.92 : K.v; if (r.mt > 6) leave(); }
        most = AIR.gMax * 0.75; if (r.lost > 2.2) { r.mode = 'come'; r.mt = 0; this.ev.push({ k: 'lost', n: r.f.up(), h: r.h }); }
        const aim = this.lead(me, r).normalize(); if (see && d < 42 && r.cd <= 0 && aim.angleTo(fw) < 0.16 && this.L.aim > 0) { if (r.warn <= 0 && r.lit < 1) { r.warn = 0.45; r.lit = 1; } else if (r.warn <= 0.02) { r.lit = 0; r.cd = this.L.cd; aim.x += (this.R() - 0.5) * this.L.aim * 2; aim.y += (this.R() - 0.5) * this.L.aim * 2; aim.z += (this.R() - 0.5) * this.L.aim * 2; this.fire(r, aim, false, r.kind, 46); this.ev.push({ k: 'theirs', n: r.f.up(), h: r.h }); } }
      } else if (r.mode === 'away') { v = 6.4; want = new THREE.Vector3(fw.z * r.side * 0.8 + fw.x, 0.25, -fw.x * r.side * 0.8 + fw.z); if (r.mt > 4) { r.mode = 'come'; r.mt = 0; } }
    } else {
      // moths and folders come for the flower, and it is the warmth they take
      const n = home.length(); if (r.mode === 'away') { want = new THREE.Vector3(fw.x, 0.35, fw.z); if (r.mt > (r.took ? this.L.take * 4 : 5)) { r.mode = 'come'; r.mt = 0; r.took = false; } }
      else { if (n > 14) { const w = Math.sin(r.t * 1.3 + r.id) * (r.kind === 'moth' ? 0.5 : 0.25) * Math.min(1, n / 30); const x = want.x, z = want.z; want.x += z * w; want.z -= x * w; want.y += Math.min(16, n * 0.28); } if (n < 3.4 && !r.took) { r.took = true; this.take(r, 1); leave(); } else if (n < 9 && r.mt > 30) { leave(); } if (n < 9 && want.dot(fw) < 0 && r.mt > 6) leave(); }
      if (r.kind === 'folder' && up && d < 45 && to.dot(fw) < 0) { const chased = me.see(r.f, r.h).normalize().dot(me.a.forward()) > 0.8; if (chased && r.cd <= 0) { if (r.warn <= 0 && !r.lit) { r.lit = 1; r.warn = 0.8; this.ev.push({ k: 'rustle', n: r.f.up(), h: r.h }); } else if (r.warn <= 0.03) { r.lit = 0; r.cd = 2.4; const f = r.f.clone(); f.q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(fw.x, fw.z))); this.walls.push({ f, h: r.h, t: 0, side: 0, done: false }); this.ev.push({ k: 'wall', n: f.up(), h: r.h }); } } }
    }
    r.move(dt, this.steer(r, want, v, most)); return chasing;
  }
  /** the letter: three shapes, each with one side it cannot fold shut */
  private unsent(r: Raider, dt: number, to: THREE.Vector3, d: number, see: boolean) {
    const s = r.shape, fw = r.a.forward(); let want: THREE.Vector3, v = 6.4;
    if (this.open) { const n = r.see(new Frame(FLOWER), 11); want = n.clone(); if (Math.hypot(n.x, n.z) < 24) want.set(fw.x + fw.z * 0.6, clampY((11 - r.h) * 0.14), fw.z - fw.x * 0.6); r.move(dt, this.steer(r, want, 5.2, 2)); return; }
    if (s === 0) { want = to.clone(); want.y = (12 - r.h) * 0.6; if (d < 25) want.set(fw.x + fw.z * 0.7, clampY((13 - r.h) * 0.14), fw.z - fw.x * 0.7); v = 5.6; if (see && r.cd <= 0 && d < 60) { if (!r.lit) { r.lit = 1; r.warn = 1.2; this.ev.push({ k: 'crease', n: r.f.up(), h: r.h }); } else if (r.warn <= 0.03) { r.lit = 0; r.cd = 4; const a = Math.atan2(to.x, to.z); for (let i = -2; i <= 2; i++) this.fire(r, new THREE.Vector3(Math.sin(a + i * 0.22), to.y / d, Math.cos(a + i * 0.22)), false, 'unsent', 30); this.ev.push({ k: 'theirs', n: r.f.up(), h: r.h }); } } }
    else if (s === 1) { v = 8.6; if (r.mode !== 'away') { want = this.lead(this.me, r); if (d < 16 || r.mt > 9) { r.mode = 'away'; r.mt = 0; } if (d < 34 && d > 20 && !r.lit) { r.lit = 1; r.warn = 1.2; this.ev.push({ k: 'crease', n: r.f.up(), h: r.h }); } } else { r.lit = 0; v = 4.9; want = new THREE.Vector3(fw.x + fw.z * 0.25 * r.side, clampY((20 - r.h) * 0.1), fw.z - fw.x * 0.25 * r.side); if (r.mt > 8) { r.mode = 'come'; r.mt = 0; } } }
    else { want = new THREE.Vector3(fw.x + fw.z * 0.35, clampY((27 - r.h) * 0.14), fw.z - fw.x * 0.35); v = 5; if (see && r.cd <= 0) { if (!r.lit) { r.lit = 1; r.warn = 1.2; this.ev.push({ k: 'crease', n: r.f.up(), h: r.h }); } else if (r.warn <= 0.03) { r.lit = 0; r.cd = 3.6; const w = this.me.f.clone(), p = this.me.a.forward(); w.glide(p.x * 26, p.z * 26); w.q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(p.x, p.z))); this.walls.push({ f: w, h: this.me.h, t: 0, side: 0, done: false }); this.ev.push({ k: 'wall', n: w.up(), h: this.me.h }); } } }
    this.stale += dt; const tired = this.limp; r.move(dt, this.steer(r, want, v * (1 - 0.35 * tired), AIR.gMax * (0.6 - 0.35 * tired))); if (this.down <= 0 && this.hurt <= 0 && d < 3.4) this.ouch('unsent');
  }
  /** the longer nobody finds the open side, the limper the paper: 0 for ten seconds after a hit, then up to 1 twenty seconds later. It slows, and every side opens */
  private stale = 0; get limp() { return Math.max(0, Math.min(1, (this.stale - 10) / 20)); }
  /** does a shot find the open side of the letter? */
  openSide(r: Raider, dir: THREE.Vector3) { const w = this.limp * 1.35; return r.shape === 0 ? dir.y < w - 0.14 : r.shape === 1 ? dir.dot(r.a.forward()) > 0.3 - w : dir.y > 0.1 - w; }
  private take(r: Raider, n: number) { if (this.plan.level === 'calm' && this.glow <= 1) return; this.glow = Math.max(0, this.glow - n); this.ev.push({ k: 'take', n: r.f.up(), h: r.h, i: this.glow }); if (this.glow <= 0) { this.over = 'lost'; this.ev.push({ k: 'dark' }); } }
  private ouch(by: Kind) { if (this.hurt > 0 || this.down > 0) return; this.hearts--; this.hurt = 1.7; this.ev.push({ k: 'ouch', kind: by, n: this.me.f.up(), h: this.me.h }); if (this.hearts <= 0) { this.down = 2.6; this.ev.push({ k: 'down' }); if (this.glow > 1) { this.glow--; this.ev.push({ k: 'take', i: this.glow }); } } }
  private fly(dt: number) {
    const me = this.me, live = this.live;
    for (const s of this.shots) {
      const n = Math.max(1, Math.ceil((s.v.length() * dt) / 0.8)); for (let i = 0; i < n && s.left > 0; i++) {
        const q = dt / n; s.f.glide(s.v.x * q, s.v.z * q, s.h); s.h += s.v.y * q; s.left -= q; if (s.h < Math.max(0, ground(s.f.up()))) { s.left = 0; this.ev.push({ k: 'dirt', n: s.f.up(), h: s.h }); break; }
        if (s.mine) for (const r of live) { if (r.hearts <= 0) continue; const p = r.see(s.f, s.h), d = p.length(); if (r.kind === 'kite' && r.string && Math.hypot(p.x, p.z) < 0.9 && p.y < -0.6 && p.y > -8.5) { r.string = false; s.left = 0; r.hearts = Math.max(0.01, r.hearts - 3); this.hits++; this.ev.push({ k: 'snip', n: r.f.up(), h: r.h - 2 }); break; } if (d < KINDS[r.kind].r) { s.left = 0; this.hit(r, r.f.hear(s.f, s.v).normalize()); break; } }
        else if (this.down <= 0 && this.hurt <= 0 && me.see(s.f, s.h).length() < 0.6) { s.left = 0; this.ouch(s.from as Kind); }
      }
    }
    this.shots = this.shots.filter((s) => s.left > 0);
    for (const w of this.walls) { w.t += dt; if (this.down > 0 || w.done) continue; const p = w.f.to(me.f.up()).setY(me.h - w.h), side = Math.sign(p.z) || 1; if (w.side && side !== w.side && p.length() < 12) { w.done = true; if (Math.abs(p.x) < 2.1 && Math.abs(p.y) < 1.7) { this.crumple = 1.1; me.a.vel.multiplyScalar(0.62); this.ev.push({ k: 'paper', n: me.f.up(), h: me.h }); } else { this.passes++; this.ev.push({ k: 'pass', i: this.passes }); } } w.side = side; }
    this.walls = this.walls.filter((w) => w.t < 5);
  }
  hit(r: Raider, dir: THREE.Vector3) {
    this.hits++; if (r.kind === 'unsent') { if (this.open) return; if (!this.openSide(r, dir)) { this.ev.push({ k: 'shut', n: r.f.up(), h: r.h }); return; } const was = r.shape; this.stale = Math.min(this.stale, 24); if (this.stale <= 10) this.stale = 0; r.hearts -= this.plan.bite * this.L.bite; this.ev.push({ k: 'hit', kind: r.kind, n: r.f.up(), h: r.h }); const now = Math.min(3, Math.floor((9 - r.hearts + 1e-6) / 3)); if (now > was) { this.stale = 0; r.lit = 0; r.cd = 3; r.mode = 'come'; r.mt = 0; if (now === 3) { this.open = true; r.hearts = 1; r.shape = 2; this.walls = []; this.ev.push({ k: 'shape', i: 3 }); this.ev.push({ k: 'open' }); } else { r.shape = now; this.ev.push({ k: 'shape', i: now }); } } return; }
    r.hearts -= this.plan.bite * this.L.bite; if (r.hearts < 0.02) r.hearts = 0; this.ev.push({ k: 'hit', kind: r.kind, n: r.f.up(), h: r.h }); if (r.hearts <= 0) { r.lit = 0; this.score++; this.dust += KINDS[r.kind].dust; this.ev.push({ k: 'letter', kind: r.kind, n: r.f.up(), h: r.h }); if (this.glow < GLOW) { this.glow++; this.ev.push({ k: 'warm', i: this.glow }); } if (this.plan.goal === 'walls' && !this.queue.length) this.queue.push(r.kind); }
  }
  private goals(dt: number, k: Stick) {
    const P = this.plan, C = this.cloud, me = this.me; const win = () => { if (!this.over) { this.over = 'won'; this.ev.push({ k: 'won' }); } };
    if (P.goal === 'down' && this.score >= P.need) win(); if (P.goal === 'walls' && this.passes >= P.need) win();
    if (C) { if (C.raining > 0) { C.raining += dt; if (C.raining > 4) win(); } else { const p = C.f.to(me.f.up()), d = Math.hypot(p.x, p.z), a = Math.atan2(p.x, p.z); if (d < 26 && Math.abs(me.h - C.h) < 14 && C.was) { let x = a - C.was; x = Math.atan2(Math.sin(x), Math.cos(x)); C.turn += x; if (Math.abs(C.turn) > Math.PI * 2) { C.turn = 0; C.rings++; this.ev.push({ k: 'ring', i: C.rings }); } } else if (d > 34) C.turn *= Math.exp(-dt); C.was = a || 1e-6;
      const goal = place('sand', -4, 4), left = C.f.to(goal), far = Math.hypot(left.x, left.z), allow = 62 * (1 - C.rings / 3); if (far > allow + 0.4) { const q = Math.min(4.2 * dt, far - allow); C.f.glide((left.x / far) * q, (left.z / far) * q, C.h); } if (C.rings >= 3 && far < 2) { C.raining = 0.01; this.ev.push({ k: 'rain' }); } } }
    if (P.goal === 'lap') { this.lap += dt; const g = this.gates[this.gate]; if (g) { const p = me.see(g.f, g.h); if (p.length() < 9 || (Math.hypot(p.x, p.z) < 6)) { this.gate++; this.ev.push({ k: 'gate', i: this.gate }); if (this.gate >= this.gates.length) win(); } } }
    if (this.open && k.use) { const r = this.live.find((q) => q.kind === 'unsent'); if (r && me.see(r.f, r.h).length() < 16) { r.hearts = 0; this.dust += KINDS.unsent.dust; this.ev.push({ k: 'unfold', n: r.f.up(), h: r.h }); win(); } }
  }
  /** close enough to open it with your hand? */
  get reach() { const r = this.open && this.live.find((q) => q.kind === 'unsent'); return !!r && this.me.see(r.f, r.h).length() < 16; }
}

/** An ordinary pilot, for tests: follows the target with the assist, fires when roughly on it, and goes round when `sly`. */
export class Ace {
  k = still(); constructor(public sky: Sky, public sly = false) {}
  step(dt: number) {
    const S = this.sky, k = (this.k = still()), T = S.target, me = S.me; let goal: THREE.Vector3 | null = null; void dt;
    if (S.cloud && !S.live.length) { const C = S.cloud, p = me.see(C.f, C.h), d = Math.hypot(p.x, p.z); goal = p.clone(); if (d < 24) { const u = p.clone().setY(0).normalize(); goal = new THREE.Vector3(u.z, 0, -u.x).multiplyScalar(10).addScaledVector(u, (d - 15) * 1.2).setY(p.y); } if (C.raining) goal = null; }
    else if (S.plan.goal === 'lap') goal = me.see(S.gates[Math.min(S.gate, S.gates.length - 1)].f, 24);
    else if (T) { const L = T.kind === 'kite' && T.string ? me.see(T.f, T.h - 3) : S.lead(T), d = L.length(); goal = L; if (T.kind === 'unsent' && !S.open) { const f = me.f.hear(T.f, T.a.forward()), at = me.see(T.f, T.h); const flat = Math.hypot(at.x, at.z); if (S.limp > 0.85) goal = L; else if (T.shape === 0) goal = -at.y > flat * 0.24 ? at.clone() : me.a.forward().multiplyScalar(20).setY((26 - me.h) * 1.2); else if (T.shape === 1) goal = at.clone().addScaledVector(f, at.clone().normalize().dot(f) > 0.4 ? 0 : -16); else if (T.shape === 2) goal = at.y > flat * 0.2 ? at.clone() : at.clone().setY((6 - me.h) * 1.5); }
      if (S.plan.goal === 'walls' && T.kind === 'folder' && d < 16) goal.y += 6; const w = S.walls.map((q) => me.see(q.f, q.h)).find((q) => q.length() < 14 && q.dot(me.a.forward()) > 0); if (w) goal = me.a.forward().multiplyScalar(12).setY(me.a.forward().y * 12 + 7); k.fire = d < 70 && me.a.forward().angleTo(L) < 0.12 && (T.kind !== 'unsent' || S.openSide(T, T.f.hear(me.f, me.a.forward()))); k.use = S.reach; k.slow = d < 12 && !S.open; k.boost = d > 60 || (d > 16 && T.v > 7); if (d < 5 && !S.open) goal = me.a.forward().multiplyScalar(10).setY(6); }
    if (goal) { const c = flyTo(me.a, goal.normalize(), 1, AIR.gMax * 0.8, 1.8); k.roll = Math.max(-1, Math.min(1, c.roll)); k.pitch = Math.max(-1, Math.min(1, (c.g - 1) / 2.6)); k.free = true; }
    return k;
  }
}
void from;
