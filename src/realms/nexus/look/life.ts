// What moves in Vey, and what happens when you make it stop (docs/hub-canals.md): the strangers, the queues, the boats that glide the
// canals, falling in, and J. It lives inside the city's own scene (vey/city.ts) and is stepped from nexusPlaza.ts.
import * as THREE from 'three';
import type { DeepAPI } from '../../deep/types';
import type { DiverModel } from '../diverModel';
import type { FollowCam } from '../own/follow';
import { CityWorld, inside, RUN, type Solid, type Walker } from '../own/walk';
import { GROUND } from '../places';
import * as B from './build';
import { WHO, DUCKS } from './cast';
import { Chunks } from './chunks';
import { fate, type End } from './deaths';
import { dab, painted, Q, splash, WATER } from './draw';
import { kind, sin } from './dust';
import { Figure, form, still } from './figure';
import { type Floor, Gore, Loose } from './gore';
import type { Nav, P2 } from './nav';
import { C, css } from './palette';
import { AFTER, CALLS, CLERK, type Clerk, Queue, STAND } from './queue';
import { type Around, Stranger } from './strangers';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Climb = readonly [number, number, number, number];
interface Thing { o: THREE.Mesh; x: number; z: number; r: number; down: number; block: Solid; y: number }
/** somebody you can't hit: a name, a place, and a way of getting out of the way */
export interface Safe { id: string; pos: THREE.Vector3; tall: number; duck?: () => void }
export interface Place { world: CityWorld; ground: (x: number, z: number, bridges?: boolean) => number | null; nav: Nav; climbs: Climb[]; lamps: P2[]; out: P2; queues: [number, number, number, number, number][]; barrels: [number, number, 0 | 1, number?][]; safe: () => Safe[]; stalls: P2[]; hush: () => { x: number; z: number; r: number } | null; diver: () => DiverModel | null }
const G = GROUND, lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** once round the square, by water */
export const COURSE: P2[] = [[17.5, -10], [17.6, -4], [17.55, 1.75], [17.6, 5], [17.5, 8.75], [17.6, 14], [17.6, 20], [17.2, 26], [13.4, 33], [8.6, 41], [1, 45.4], [-7.4, 43.4], [-13.6, 38.6], [-15.4, 32], [-15.8, 27.6], [-15.9, 25.4], [-16, 18.2], [-15.95, 10.5], [-16, 2], [-15.95, -5], [-15.9, -9.9], [-14.4, -13.6], [-10.4, -16.2], [-5, -17], [2, -16.8], [9, -15.8], [14.6, -14.2]];

export class Life {
  /** all of it, so it can be put out of a picture */ readonly root = new THREE.Group(); readonly gore: Gore; readonly bits: Chunks; readonly people: Stranger[] = []; readonly loose: Loose[] = []; readonly things: Thing[] = []; readonly queues: Queue[] = [];
  readonly boats: { o: THREE.Mesh; at: number; x: number; z: number; h: number; v: number; k: number; go: number }[] = []; aboard = -1; private course = new THREE.CatmullRomCurve3(COURSE.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'centripetal'); private long: number;
  swim: { t: number; to: Climb; out: number } | null = null; private flying: P2 | null = null; private drip = 0; punch = -1; private struck = false; /** the moment holds still */ hold = 0; shake = 0; private fist: THREE.Mesh; private T = 0; private spark: { o: THREE.Mesh; t: number; from: THREE.Vector3 }[] = []; dustShown = 0; private lap = 0; private duck = 0; private caught: { t: number; at: THREE.Vector3; say: string; tall: number } | null = null; private lastDuck = '';
  /** what the horns are saying */ call: { s: string; t: number } | null = null; private callIn = 14; private callAt = Math.floor(Math.random() * 10); private after = 0; /** what's on the glass */ private lens: { x: number; y: number; r: number; t: number; v: number }[] = [];
  private A: Around; /** the same city, for a camera that has to go under a bridge */ private eyes: CityWorld; private eye = new THREE.PerspectiveCamera(); private fw = new THREE.Vector3(); me: Walker | null = null; lit = 0; font = '';
  constructor(scene: THREE.Scene, readonly at: Place, private D: DeepAPI, private flags: () => Record<string, unknown>, private save: () => void) {
    const S = this.root as unknown as THREE.Scene, W = at.world; this.root.name = 'life'; scene.add(this.root); this.gore = new Gore(S); this.bits = new Chunks(S, this.gore); this.long = this.course.getLength();
    this.eyes = Object.create(W) as CityWorld; this.eyes.base = (x, z) => { const h = at.ground(x, z, false); return h === null ? null : G + h; };
    this.bits.heard = (p, k) => { const v = this.loud(p.x, p.z, 14) * k; if (v > 0.04) { const a = this.D.audio; a.noise(0.07 + 0.08 * k, 0.09 * v, 380 + Math.random() * 500, 1.3, 'bandpass', 0, -220); a.noise(0.05, 0.04 * v, 1900, 0.9, 'bandpass', 0.01, -900); } };
    this.gore.wall = (x, y, z) => { if (y < G + 0.05) return false; for (const b of W.near(x, z) as (Solid & { thin?: boolean })[]) if (b.tag !== 'barrier' && b.tag !== 'thin' && !b.thin && y > b.y0 && y < b.y1 && inside(b, x, z)) return true; return false; };
    this.A = { D, W, floor: this.floor, gore: this.gore, bits: this.bits, nav: at.nav, scene: S, climbs: at.climbs, loose: this.loose, people: this.people, out: at.out, lamps: at.lamps, jolt: (k) => { this.shake = Math.max(this.shake, k); }, bounce: (e, k, p) => this.thud(e, k, p), bleed: (from, up, k, wide) => this.bleed(from, up, k, wide), sees: (x, z) => this.sees(x, z) };
    for (const w of WHO) this.people.push(new Stranger(w, this.A)); for (const [x, z, dx, dz, n] of at.queues) this.queues.push(new Queue(this.A, x, z, dx, dz, n));
    { // the boats, and the man who sits in the front of each and doesn't turn round
      const f = new Figure(CLERK, STAND); f.pose({ phase: 0, go: 0, t: 2, act: 'form', k: 0 }); for (const i of [7, 9]) f.bones[i].rotation.x = -1.5; for (const i of [8, 10]) f.bones[i].rotation.x = 1.45; f.bones[2].rotation.x = 0.25; const man = still(f, B.mat4(0, 0.43 - CLERK.leg + 0.07, 0.66)), g = mergeGeometries([B.boatShape(), man, form().applyMatrix4(B.mat4(0.05, 1.02, 1.04, -1.1))])!;
      for (let i = 0; i < 4; i++) { const o = new THREE.Mesh(g, painted()); o.name = 'glider'; this.root.add(o); this.boats.push({ o, at: (i + 0.06) / 4, x: 0, z: 0, h: 0, v: 1.4, k: i * 1.9, go: 1.35 + i * 0.03 }); } for (const b of this.boats) this.put(b, 0); }
    const ba = B.barrelShape(), cr = B.crateShape(); for (const [x, z, k, a] of at.barrels) { const f = this.floor(x, z, G + 9); if (f === null || W.blocked(x, z, f)) continue; const o = new THREE.Mesh(k ? cr : ba, painted()), h = k ? 0.3 : 0.42; o.position.set(x, f + h, z); o.rotation.y = a ?? x * 2.1; this.root.add(o); this.things.push({ o, x, z, y: f, r: k ? 0.36 : 0.32, down: 0, block: Object.assign(W.disc(x, z, 0.34, f - 0.1, f + 2 * h, 'thin'), { thin: true }) }); }
    this.fist = new THREE.Mesh(new B.Kit().put(new THREE.SphereGeometry(0.13, 14, 10), Q('gold', C.gold), B.mat4(0, 0, 0, 0, 0, 0, [1, 0.85, 1.1])).put(new THREE.TorusGeometry(0.1, 0.03, 7, 16), Q('gold', C.gold), B.mat4(0, 0, -0.11)).ball(-0.09, 0.02, 0.07, 0.05, Q('gold', C.gold)).ball(0, 0.03, 0.11, 0.052, Q('gold', C.gold)).ball(0.09, 0.02, 0.07, 0.05, Q('gold', C.gold)).ball(-0.12, -0.03, 0, 0.048, Q('gold', C.gold)).done(), painted()); this.fist.visible = false; this.root.add(this.fist);
  }
  /** what the water needn't hold */ get unmirrored(): THREE.Object3D[] { return [this.gore.stains]; }
  readonly floor: Floor = (x, z, y) => this.at.world.groundAt(x, z, y);
  private loud(x: number, z: number, far: number) { const b = this.me; return b ? Math.max(0, 1 - Math.hypot(x - b.x, z - b.z) / far) : 0; }
  private sees(x: number, z: number) { const q = this.at.hush(); if (q && Math.hypot(x - q.x, z - q.z) < q.r) return false; const dx = x - this.eye.position.x, dz = z - this.eye.position.z, d = Math.hypot(dx, dz); return d < 46 && (d < 6 || dx * this.fw.x + dz * this.fw.z > d * 0.25 * Math.hypot(this.fw.x, this.fw.z)); }
  private thud(e: 'bounce' | 'splash', k: number, p: THREE.Vector3) { const v = this.loud(p.x, p.z, 22) * k, a = this.D.audio; if (e === 'splash') { this.gore.wet(p.x, p.z, 16, 2.4); if (v < 0.03) return; a.noise(0.5, 0.13 * v, 900, 0.6, 'lowpass', 0, -500); a.noise(0.35, 0.05 * v, 2600, 0.8, 'highpass', 0.04); } else if (v > 0.03) a.tone(150 + 40 * k, 0.09, 'sine', 0.14 * v, -70); }
  /** for tests: which way the next one goes */ set next(e: End) { fate.next = e; }
  get rainbow() { return !!this.flags().rainbowDust; }

  /** the canals have him: falling in, climbing out, sitting in a boat. True: he isn't walking anywhere just now */
  carry(dt: number, b: Walker, mx: number, mz: number, go: boolean): boolean {
    this.me = b; if (this.aboard >= 0 && Math.hypot(b.x - this.boats[this.aboard].x, b.z - this.boats[this.aboard].z) > 5) this.dry(); if (this.swim && !this.swim.out && b.y > WATER + 0.3) this.swim = null; if (this.swim) { this.paddle(dt, b); return true; }
    if (this.aboard >= 0) { const o = this.boats[this.aboard]; b.x = o.x - Math.sin(o.h) * 0.98; b.z = o.z - Math.cos(o.h) * 0.98; b.y = b.shown = WATER + 0.1; b.heading = o.h; b.vx = b.vz = 0; b.moving = false; b.grounded = true; if (go && !this.under()) this.leap(b, mx, mz); return true; }
    if (this.flying && b.grounded) this.flying = null; return false;
  }
  /** a jump off a boat keeps going the way it went */ get way(): P2 | null { return this.flying; }
  /** he's moved: is he over a boat, or over the side? `e`: he asked for the boat */
  wet(b: Walker, e: boolean) {
    if (this.swim || this.aboard >= 0) return; const i = this.nearest(b); if (i >= 0 && !b.grounded && b.vy < 0 && b.y < WATER + 0.9 && this.over(i, b.x, b.z)) this.board(i); else if (i >= 0 && e) this.board(i); else if (!b.grounded && b.y < WATER - 0.5 && this.floor(b.x, b.z, WATER - 0.2) === null) this.fall(b);
  }
  nearest(b: { x: number; z: number; y: number }): number { let best = -1, bd = 3.2; if (Math.abs(b.y - G) > 1.4 && b.y > G) return -1; this.boats.forEach((o, i) => { const d = Math.hypot(b.x - o.x, b.z - o.z); if (d < bd) { bd = d; best = i; } }); return best; }
  /** put him back on dry land, for a scene or a door */ dry() { this.swim = null; this.aboard = -1; this.flying = null; this.punch = -1; this.duck = 0; this.call = null; this.lens = []; this.fist.visible = false; }
  swing(b: Walker) { if (this.punch >= 0 || this.swim || this.caught) return; this.me = b; this.punch = 0; this.struck = false; this.D.audio.noise(0.16, 0.07, 500, 0.8, 'bandpass', 0, 900); }

  /** everything that goes on whether or not he's looking */
  live(dt: number, b: Walker) {
    this.me = b; this.T += dt; this.shake = Math.max(0, this.shake - dt * 3.2); this.gore.rainbow = this.rainbow; splash.uGoreC.value.set(this.rainbow ? C.dust : C.blood); splash.uGore.value = Math.max(0, splash.uGore.value - dt / 110); if (this.caught && (this.caught.t -= dt) <= 0) this.caught = null;
    for (const o of this.boats) this.put(o, dt); this.fight(dt, b);
    for (const p of this.people) { if (!p.here && this.lit >= p.who.from) p.here = true; p.update(dt, b); if (p.thanked) { p.thanked = false; if (kind(this.flags(), 1)) this.dustShown = 6; this.save(); } } for (const q of this.queues) { q.update(dt, b); for (const c of q.men) if (!c.safe && Math.abs(c.y - b.y) < 1 && b.grounded && this.aboard < 0) { const dx = b.x - c.x, dz = b.z - c.z, d = Math.hypot(dx, dz) || 1; if (d < 0.66) { const x = c.x + (dx / d) * 0.66, z = c.z + (dz / d) * 0.66; if (b.canStand(x, z)) { b.x = x; b.z = z; } } } } this.office(dt);
    for (const l of this.loose) { l.step(dt, this.floor, (x, z, y) => this.at.world.blocked(x, z, y)); if (l.trail && !l.wet && l.v.lengthSq() > 3 && Math.random() < dt * 40) this.gore.burst(l.o.position, 1, 0.8); const dx = l.o.position.x - b.x, dz = l.o.position.z - b.z, d = Math.hypot(dx, dz) || 1; if (d < 0.42 + l.r && b.moving && !l.wet && Math.abs(l.o.position.y - b.y) < 0.8) { l.v.set((dx / d) * b.pace * 1.15, 1.6, (dz / d) * b.pace * 1.15); this.D.audio.tone(170, 0.08, 'sine', 0.09, -60); } }
    this.bits.update(dt, this.floor, b); this.gore.eye.copy(this.eye.position); this.gore.update(dt, this.floor, new THREE.Vector3(b.x, b.y, b.z), () => { splash.uGore.value = Math.min(1, splash.uGore.value + 0.012); if (Math.random() < 0.05 && this.lens.length < 22) this.lens.push({ x: Math.random(), y: Math.random() * 0.9, r: 0.003 + Math.random() ** 4 * 0.034, t: 0, v: 0.02 + Math.random() * 0.05 }); }); for (const l of this.lens) l.t += dt; this.lens = this.lens.filter((l) => l.t < 9);
    for (const q of this.spark) { q.t += dt / 1.1; const h = new THREE.Vector3(b.x, b.shown + 1.62, b.z), k = Math.max(0, Math.min(1, q.t)), e = k * k * (3 - 2 * k); q.o.position.lerpVectors(q.from, h, e); q.o.position.y += Math.sin(k * Math.PI) * 0.9; q.o.position.x += Math.sin(k * 9) * 0.25 * (1 - k); q.o.scale.setScalar(1 - 0.4 * k); if (k >= 1) { this.root.remove(q.o); this.dustShown = 6; const a = this.D.audio; a.tone(a.midi(57), 1.4, 'sine', 0.07, 0, 0); a.tone(a.midi(63), 1.6, 'sine', 0.05, 0, 0.06); } } this.spark = this.spark.filter((q) => q.t < 1); this.dustShown = Math.max(0, this.dustShown - dt);
    if (this.drip > 0) { this.drip -= dt; if (Math.random() < dt * 22) this.gore.burst(new THREE.Vector3(b.x + (Math.random() - 0.5) * 0.5, b.y + 0.4 + Math.random(), b.z + (Math.random() - 0.5) * 0.5), 1, 0.2, C.foam); } if ((this.lap -= dt) < 0) { this.lap = 1.2 + Math.random() * 1.8; this.D.audio.noise(0.7, 0.014, 420, 0.7, 'lowpass', 0, 160); }
  }
  private put(o: Life['boats'][number], dt: number) { let v = o.go; for (const q of this.boats) if (q !== o) { const gap = ((q.at - o.at + 1) % 1) * this.long; if (gap < 9) v = Math.min(v, 0.5); } o.v += (v - o.v) * Math.min(1, dt); o.at = (o.at + (o.v * dt) / this.long) % 1; const p = this.course.getPointAt(o.at), t = this.course.getTangentAt(o.at); o.x = p.x; o.z = p.z; o.h = Math.atan2(t.x, t.z); }
  private over(i: number, x: number, z: number) { const o = this.boats[i], dx = x - o.x, dz = z - o.z, a = dx * Math.sin(o.h) + dz * Math.cos(o.h), c = dx * Math.cos(o.h) - dz * Math.sin(o.h); return Math.abs(a) < 2.5 && Math.abs(c) < 0.95; }
  board(i: number) { const o = this.boats[i], a = this.D.audio; this.aboard = i; this.punch = -1; this.flying = null; o.v = 0.7; a.noise(0.2, 0.12, 200, 0.8, 'lowpass'); a.noise(0.5, 0.05, 800, 0.6, 'lowpass', 0.1); this.gore.wet(o.x + 0.8, o.z, 8, 1.2); }
  private arch(x: number, z: number) { const h = this.at.ground(x, z), w = this.at.ground(x, z, false); return h !== null && w === null; }
  /** beneath a bridge there's nowhere to jump to */ private under() { const b = this.me!, o = this.boats[this.aboard], s = Math.sin(o.h), c = Math.cos(o.h); return [-1.6, 0, 1.6].some((k) => this.arch(b.x + s * k, b.z + c * k)); }
  /** to the side he's asked for, or the side with a bank to land on */
  private leap(b: Walker, mx: number, mz: number) { const o = this.boats[this.aboard]; this.aboard = -1; if (!mx && !mz) { const s = Math.cos(o.h), c = -Math.sin(o.h), dry = (k: number) => { for (let r = 1.2; r < 5; r += 0.4) if (this.at.ground(b.x + s * k * r, b.z + c * k * r, false) !== null) return r; return 9; }, k = dry(1) <= dry(-1) ? 1 : -1; mx = s * k; mz = c * k; } const l = Math.hypot(mx, mz), y = WATER + 0.45; b.place(b.x, b.z, y); b.y = b.shown = y; b.grounded = false; b.vy = 8.2; b.vx = (mx / l) * 7; b.vz = (mz / l) * 7; this.flying = [mx / l, mz / l]; b.heading = Math.atan2(mx, mz); (b as unknown as { at: P2 }).at = [b.x, b.z]; this.D.audio.tone(this.D.audio.midi(62), 0.16, 'triangle', 0.06, 180, 0); }
  private fall(b: Walker) { const far = (c: Climb) => { const d = Math.hypot(c[0] - b.x, c[1] - b.z); for (let k = 0.6; k < d - 1.4; k += 0.5) if (!this.open(b.x + ((c[0] - b.x) * k) / d, b.z + ((c[1] - b.z) * k) / d)) return d * 2.5 + 12; return d; }, to = [...this.at.climbs].map((c) => [far(c), c] as const).sort((p, q) => p[0] - q[0])[0][1]; this.swim = { t: 0, to, out: 0 }; this.flying = null; this.punch = -1; b.vx = b.vz = 0; this.gore.wet(b.x, b.z, 60, 4.2); this.thud('splash', 1.8, new THREE.Vector3(b.x, WATER, b.z)); splash.uGore.value *= 0.3; }
  /** water, all the way down */ private open(x: number, z: number) { const h = this.at.ground(x, z, false); return h === null || h < -0.65; }
  /** he can't swim in lead boots, but he can walk along the bottom, looking patient. Round the islands, not through them */
  private paddle(dt: number, b: Walker) { const w = this.swim!; w.t += dt; let dx = w.to[0] - b.x, dz = w.to[1] - b.z; const d = Math.hypot(dx, dz), deep = WATER - 1.28; b.grounded = true; b.vy = 0; b.moving = true;
    if (w.out > 0 || d < 0.3) { w.out += dt / 1.25; const k = Math.min(1, w.out), [ax, az, bx, bz] = w.to, f = this.floor(bx, bz, G + 1) ?? G; b.x = lerp(ax, bx, k); b.z = lerp(az, bz, k); b.y = b.shown = lerp(deep, f, Math.min(1, k * 1.15)); b.heading = Math.atan2(bx - ax, bz - az); if (k >= 1) { this.swim = null; b.place(bx, bz, f); this.drip = 7; } return; }
    const a0 = Math.atan2(dx, dz); for (const o of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.1, -2.1]) { const a = a0 + o; if (d < 1.4 || this.open(b.x + Math.sin(a) * 0.9, b.z + Math.cos(a) * 0.9)) { dx = Math.sin(a); dz = Math.cos(a); break; } }
    b.y += (deep + Math.sin(w.t * 2.2) * 0.05 - b.y) * (1 - Math.exp(-dt * 5)); b.shown = b.y; const l = Math.hypot(dx, dz), v = Math.min(3, w.t * 3) * (w.t > 14 ? 4 : 1); b.x += (dx / l) * Math.min(v * dt, d); b.z += (dz / l) * Math.min(v * dt, d); b.vx = (dx / l) * 1.4; b.vz = (dz / l) * 1.4; const h = Math.atan2(dx, dz); b.heading += Math.atan2(Math.sin(h - b.heading), Math.cos(h - b.heading)) * (1 - Math.exp(-dt * 6)); if (Math.random() < dt * 6) this.gore.wet(b.x, b.z, 2, 1); if (w.t > 22) { b.x = w.to[0]; b.z = w.to[1]; } }

  // ---------------------------------------------------------------- J
  private fight(dt: number, b: Walker) {
    if (this.punch < 0) return; const was = this.punch; this.punch += dt; const dx = Math.sin(b.heading), dz = Math.cos(b.heading); if (this.punch > 0.09 && this.punch < 0.2 && this.aboard < 0 && b.grounded && b.canStand(b.x + dx * dt * 6, b.z + dz * dt * 6)) { b.vx = Math.max(Math.abs(b.vx), 5) * dx; b.vz = Math.max(Math.abs(b.vz), 5) * dz; }
    if (was < 0.15 && this.punch >= 0.15 && !this.struck) { this.struck = true; const ahead = (x: number, z: number, r: number) => { const ex = x - b.x, ez = z - b.z, d = Math.hypot(ex, ez); return d < r && (d < 0.5 || (ex * dx + ez * dz) / d > 0.45) ? d : Infinity; }; let who: Stranger | Clerk | null = null, best = 1.65; for (const p of [...this.people, ...this.queues.flatMap((q) => q.men)]) if (!p.safe && Math.abs(p.y - b.y) < 1.2) { const d = ahead(p.x, p.z, 1.65); if (d < best) { best = d; who = p; } }
      let safe: Safe | null = null; for (const q of this.at.safe()) if (Math.abs(q.pos.y - b.y) < 1.6) { const d = ahead(q.pos.x, q.pos.z, q.id === 'stall' || q.id === 'r_bess' ? 2.3 : 1.75); if (d < best) { best = d; safe = q; } }
      if (safe) this.miss(safe); else if (who) this.behead(who, dx, dz); for (const t of this.things) if (!t.down && Math.abs(t.y - b.y) < 1 && ahead(t.x, t.z, 1.35 + t.r * 0.6) < 9) this.topple(t, dx, dz); for (const [x, z] of this.at.stalls) if (ahead(x, z, 1.9) < 9) this.spill(x, z, dx, dz); }
    if (this.punch > 0.52) this.punch = -1;
  }
  /** they duck, or they catch it. Then they say something */
  private miss(q: Safe) { const a = this.D.audio, l = (DUCKS[q.id] ?? DUCKS.stall).filter((s) => s !== this.lastDuck), say = l[Math.floor(Math.random() * l.length)] ?? DUCKS.stall[0]; this.lastDuck = say; this.caught = { t: 3.6, at: q.pos, say, tall: q.tall }; if (q.duck) { q.duck(); a.noise(0.2, 0.08, 700, 0.8, 'bandpass', 0, 700); } else { this.hold = 0.12; this.shake = 0.35; a.noise(0.09, 0.2, 300, 0.9, 'lowpass'); a.tone(196, 0.5, 'triangle', 0.09, -8); a.tone(98, 0.3, 'sine', 0.14, -20); } }
  private bleed(from: () => THREE.Vector3, up: () => THREE.Vector3, size = 1, wide = 1) { const a = this.D.audio; this.gore.fountain(from, up, (k) => { const p = from(), v = this.loud(p.x, p.z, 16) * k * Math.min(1, size); if (v < 0.03) return; a.noise(0.42, 0.13 * v, 900, 0.7, 'bandpass', 0, -600); a.noise(0.3, 0.07 * v, 2300, 0.9, 'bandpass', 0.04, -1500); a.tone(62, 0.2, 'sine', 0.2 * v, -22); a.noise(0.5, 0.05 * v, 320, 1.4, 'bandpass', 0.24, 160); }, size, wide); }
  /** the horns: a cough of static, a voice nobody has met, and then what it said */
  private office(dt: number) { if (this.after > 0 && (this.after -= dt) <= 0) this.announce(AFTER[this.callAt++ % AFTER.length]); if (this.call && (this.call.t -= dt) <= 0) this.call = null; if ((this.callIn -= dt) > 0) return; this.callIn = 46 + Math.random() * 40; if (!this.at.hush()) this.announce(CALLS[this.callAt++ % CALLS.length]); }
  private announce(s: string) { this.call = { s, t: 6.5 }; const a = this.D.audio; a.tone(523, 0.5, 'sine', 0.03); a.tone(415, 0.9, 'sine', 0.03, 0, 0.42); let t = 1; for (const w of s.split(' ')) { for (let i = 0; i < Math.ceil(w.length / 3); i++) { a.tone(118 + Math.random() * 26, 0.09, 'sawtooth', 0.014, -8, t, 700); t += 0.105; } t += 0.05; } }
  /** told which step it brought him to */ onStep: ((step: number) => void) | null = null;
  private behead(p: Stranger | Clerk, dx: number, dz: number) {
    const a = this.D.audio; p.hit(dx, dz); this.hold = 0.09; this.shake = 1.5; this.callIn = 40; a.noise(0.07, 0.32, 700, 0.9, 'bandpass'); a.tone(420, 0.13, 'sine', 0.3, -330); a.tone(90, 0.22, 'sine', 0.26, -40); a.noise(0.5, 0.09, 1500, 0.8, 'bandpass', 0.05, -900); a.noise(0.35, 0.06, 1500, 0.8, 'bandpass', 0.55, -900); for (let i = 0; i < 9; i++) this.lens.push({ x: Math.random(), y: Math.random() * 0.85, r: 0.006 + Math.random() ** 3 * 0.05, t: 0, v: 0.02 + Math.random() * 0.06 }); splash.uGore.value = Math.min(1, splash.uGore.value + 0.35); this.after = 4.5;
    for (const o of this.people) if (o !== p && o.here && Math.hypot(o.x - p.x, o.z - p.z) < 13) o.fright(p.x, p.z);
    const step = sin(this.flags()); this.save(); if (step) this.onStep?.(step); const o = new THREE.Mesh(dab(new THREE.IcosahedronGeometry(0.06, 1), Q('stone', C.dust, { glow: 150 })), painted()); const from = p.neck(); o.position.copy(from); this.root.add(o); this.spark.push({ o, t: -0.9, from });
  }
  private topple(t: Thing, dx: number, dz: number) { t.down = 1; t.block.y1 = t.block.y0; this.D.audio.noise(0.2, 0.18, 420, 0.8, 'lowpass'); this.loose.push(new Loose(t.o, t.r * 0.9, [dx * 4.6, 2.6, dz * 4.6], [dz * 9, 0, -dx * 9], (e, k) => this.thud(e, k, t.o.position))); }
  /** a stall is heavier than it looks. What's on it isn't */
  private fruit: Loose[] = []; private fruitG: THREE.BufferGeometry[] = [];
  private spill(x: number, z: number, dx: number, dz: number) { this.D.audio.noise(0.3, 0.2, 260, 0.7, 'lowpass'); this.shake = Math.max(this.shake, 0.4); if (!this.fruitG.length) this.fruitG = [C.ochre, C.red, C.leaf, C.terra].map((c) => dab(new THREE.SphereGeometry(0.085, 9, 7), Q('stone', c))); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(this.fruitG[i % 4], painted()); m.position.set(x + (Math.random() - 0.5) * 1.6, G + 1.2, z + (Math.random() - 0.5) * 0.8); this.root.add(m); const l = new Loose(m, 0.085, [dx * (1 + Math.random() * 3) + Math.random() - 0.5, 2 + Math.random() * 2, dz * (1 + Math.random() * 3) + Math.random() - 0.5], [3, 1, 2], () => 0); this.loose.push(l); this.fruit.push(l); } while (this.fruit.length > 36) { const l = this.fruit.shift()!; this.root.remove(l.o); this.loose.splice(this.loose.indexOf(l), 1); } }

  // ---------------------------------------------------------------- the picture
  /** where the camera stands. On the water it may pass under a bridge, and has to bend its knees to */
  stand(v: FollowCam, dt: number, b: Walker, calm: boolean): { cam: [number, number, number]; look: [number, number, number] } | null {
    const wet = this.aboard >= 0 || !!this.swim, sh = this.shake * this.shake * 0.12 * (calm ? 0.3 : 1), o = this.boats[this.aboard]; let low = 0; if (o) { const s = Math.sin(o.h), c = Math.cos(o.h); for (let k = -7.4; k < 3.6; k += 0.6) if (this.arch(o.x + s * k, o.z + c * k)) low = 1; } this.duck += (low - this.duck) * (1 - Math.exp(-dt * 2.6)); if (!wet && sh < 1e-4 && this.duck < 0.01 && b.shown > WATER) return null;
    const y = wet || b.shown < WATER ? Math.max(b.shown + (o ? 0.15 : 0), WATER - 0.6) : b.shown, p = v.stand(o ? this.eyes : this.at.world, dt, b.x, y, b.z), l = v.lookAt(b.x, y, b.z), t = this.T; return { cam: [p[0] + Math.sin(t * 71) * sh, Math.max(lerp(p[1], WATER + 1, o ? this.duck : 0), WATER + 0.35) + Math.sin(t * 83) * sh, p[2]], look: [l[0], l[1], l[2]] };
  }
  get sitting() { return this.aboard >= 0; }
  /** just before it's drawn: the boats on the water, and where his fist is */
  frame(t: number, cam: THREE.PerspectiveCamera, b: Walker) {
    this.eye.position.copy(cam.position); cam.getWorldDirection(this.fw); this.eye.updateMatrixWorld(); const bob = (k: number) => Math.sin(t * 1.1 + k) * 0.035; this.boats.forEach((o, i) => { o.o.visible = Math.hypot(o.x - cam.position.x, o.z - cam.position.z) < 60; o.o.position.set(o.x, WATER + bob(o.k) - (i === this.aboard ? 0.05 : 0), o.z); o.o.rotation.set(Math.sin(t * 0.8 + o.k) * 0.012, o.h, Math.sin(t * 0.9 + o.k) * 0.03); });
    const d = this.at.diver(); if (d) { const g = d.group; if (this.aboard >= 0) { const o = this.boats[this.aboard]; g.position.set(b.x, b.shown + 0.34 + bob(o.k) - 0.02 - 0.2 * this.duck, b.z); g.rotation.y = o.h; } g.updateMatrixWorld(true); this.reach(g, b); }
  }
  /** aim his right arm at what's in front of him */
  private reach(g: THREE.Object3D, b: Walker) {
    const k = this.punch; this.fist.visible = k >= 0 && g.visible; if (k < 0) return; const e = k < 0.1 ? -k / 0.1 : k < 0.17 ? -1 + (2 * (k - 0.1)) / 0.07 : k < 0.28 ? 1 : 1 - (k - 0.28) / 0.24, h = b.heading, fw = new THREE.Vector3(Math.sin(h), 0, Math.cos(h)), rt = new THREE.Vector3(-fw.z, 0, fw.x), up = g.getObjectByName('upperarm_r'), lo = g.getObjectByName('lowerarm_r'), ha = g.getObjectByName('hand_r'), wp = (o: THREE.Object3D) => { o.updateWorldMatrix(true, false); return new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); };
    if (up && lo && ha) { const aim = (o: THREE.Object3D, to: THREE.Object3D, d: THREE.Vector3) => { const a = wp(o), c = wp(to).sub(a).normalize(), w = o.getWorldQuaternion(new THREE.Quaternion()).premultiply(new THREE.Quaternion().setFromUnitVectors(c, d.normalize())); o.quaternion.copy(o.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w)); }; const s = Math.max(0, e), back = Math.max(0, -e); aim(up, lo, fw.clone().multiplyScalar(s * 1.2 - back * 0.9 + 0.01).addScaledVector(rt, 0.25 * (1 - s)).add(new THREE.Vector3(0, -0.55 * (1 - s) + 0.02, 0))); aim(lo, ha, fw.clone().multiplyScalar(0.4 + s).add(new THREE.Vector3(0, 0.25 * (1 - s), 0))); this.fist.position.copy(wp(ha)).addScaledVector(fw, 0.1 + 0.22 * s); }
    else this.fist.position.set(b.x, b.shown + 1.25, b.z).addScaledVector(fw, 0.4 + 0.5 * Math.max(0, e)); this.fist.rotation.y = h; this.fist.scale.setScalar(1 + 0.75 * Math.max(0, e));
  }
  /** everyone's soft shade on the stones */
  shades() { const l: { x: number; y: number; z: number; r: number }[] = [], add = (x: number, y: number, z: number, r: number) => { if (!this.sees(x, z)) return; const f = this.floor(x, z, y + 0.4); if (f !== null && y - f < 2) l.push({ x, y: f, z, r }); }; for (const p of this.people) if (p.here && p.fig.group.visible) add(p.x, p.y, p.z, 1.1 + p.who.shape.hem * 1.2); for (const q of this.queues) for (const c of q.men) if (Math.hypot(c.x - this.eye.position.x, c.z - this.eye.position.z) < 26) add(c.x, c.y, c.z, 1.3); for (const t of this.things) if (!t.down) add(t.x, t.y, t.z, 1.05); return l; }
  private box: [number, number, number, number][] = [];
  private bubble(s: string, at: THREE.Vector3, a: number) { const D = this.D, V = D.V, c = D.ctx; if (at.distanceTo(this.eye.position) > 16) return; at.project(this.cam!); if (at.z > 1) return; c.font = `500 17px ${this.font}`; const w = Math.min(V.w - 40, c.measureText(s).width + 30), x = Math.max(w / 2 + 14, Math.min(V.w - w / 2 - 14, (at.x * 0.5 + 0.5) * V.w)); let y = Math.max(96, Math.min(V.h - 130, (0.5 - at.y * 0.5) * V.h)); for (const [X, Y, W] of this.box) if (Math.abs(X - x) < (W + w) / 2 && Math.abs(Y - y) < 38) y = Y - 40; this.box.push([x, y, w, 0]); c.globalAlpha = a; c.fillStyle = css(C.skyHigh, 0.8); c.beginPath(); c.roundRect(x - w / 2, y - 18, w, 34, 9); c.fill(); D.ui.txt(s, x, y + 5, 17, css(C.linen), 'center', this.font, 500); c.globalAlpha = 1; }
  private cam: THREE.PerspectiveCamera | null = null;
  /** it gets on the glass: lopsided, and it runs */
  glass() { const V = this.D.V, g = this.D.ctx; for (const l of this.lens) { const R = l.r * V.h * (1 + Math.min(1, l.t * 8) * 0.5), x = l.x * V.w, y = l.y * V.h, a = Math.min(1, (9 - l.t) / 3) * 0.9; g.fillStyle = this.rainbow ? css(C.dust, a * 0.6) : css(C.bloodDark, a); g.beginPath(); for (let i = 0; i <= 44; i++) { const q = (i / 44) * 6.283, r = R * (0.66 + 0.14 * Math.sin(q * 3 + l.x * 40) + 0.11 * Math.sin(q * 5 + l.y * 60) + 0.3 * Math.max(0, Math.sin(q * 7 + l.x * 90)) ** 6); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(q) * r, y + Math.sin(q) * r); } for (let i = 0; i < 5; i++) { const q = l.x * 50 + i * 1.7, d = R * (1.25 + 0.5 * Math.abs(Math.sin(i * 3 + l.y * 30))), w = R * (0.05 + 0.09 * Math.abs(Math.cos(i * 5 + l.x * 20))); g.moveTo(x + Math.cos(q) * d + w, y + Math.sin(q) * d); g.arc(x + Math.cos(q) * d, y + Math.sin(q) * d, w, 0, 7); } g.fill(); if (l.r > 0.008) { const n = 1 + Math.floor(l.r * 90); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * R * 0.5, d = l.v * V.h * 2.4 * (1 - Math.exp(-l.t * (0.4 + ((i * 7) % 5) * 0.12))) * (0.4 + ((i * 3) % 4) * 0.25), w = Math.max(1.2, R * 0.13); g.fillRect(x + o - w / 2, y, w, d); g.beginPath(); g.arc(x + o, y + d, w * 0.85, 0, 7); g.fill(); } } } }
  /** what's said, over whoever's saying it, and the horns */
  words(cam: THREE.PerspectiveCamera): string {
    const D = this.D, V = D.V, v = new THREE.Vector3(); this.cam = cam; this.box = []; if (this.caught) this.bubble(this.caught.say, v.set(this.caught.at.x, this.caught.at.y + this.caught.tall, this.caught.at.z), Math.min(1, this.caught.t * 3)); let n = 0; for (const p of this.people) { if (p.here && p.line && p.mood !== 'gone' && n < 3) { n++; this.bubble(p.line.s, p.mouth(v), Math.min(1, p.line.t * 3)); } if (p.beak > 0 && p.here && !p.line) this.bubble('Ark.', p.beakAt(v), Math.min(1, p.beak * 3)); }
    if (this.call) { const c = D.ctx, k = Math.min(1, this.call.t * 2, (6.5 - this.call.t) * 3); c.font = `500 18px ${this.font}`; const w = Math.min(V.w - 60, c.measureText(this.call.s).width + 56), y = V.h - 118; c.globalAlpha = k; c.fillStyle = css(C.ink, 0.82); c.fillRect(V.w / 2 - w / 2, y - 22, w, 38); D.ui.txt(this.call.s, V.w / 2, y + 3, 18, css(C.linen), 'center', this.font, 500); c.globalAlpha = 1; }
    if (this.dustShown > 0) { D.ctx.globalAlpha = Math.min(1, this.dustShown); D.ui.txt(`Dust: ${Number(this.flags().dust) || 0}`, V.w / 2, 104, 20, css(C.dust), 'center', this.font, 600); D.ctx.globalAlpha = 1; }
    const b = this.me; if (!b || this.swim) return ''; return this.aboard >= 0 ? (this.under() ? '' : 'Space: jump off') : b.grounded && this.nearest(b) >= 0 ? 'E: get in the boat' : '';
  }
}
export { RUN };
