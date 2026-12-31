// The strangers of Vey, going about it (who they are is in cast.ts): what each of them does all evening, and what they do about you.
import * as THREE from 'three';
import type { DeepAPI } from '../../deep/types';
import type { CityWorld } from '../own/walk';
import { GROUND } from '../places';
import { painted, WATER } from './draw';
import { broom, dog, door, Figure, form, gull, ladder, lighter, pad, plate, suitcase, umbrella, watch, type Pose } from './figure';
import type { Chunks } from './chunks';
import { Death, fate } from './deaths';
import { type Floor, type Gore, Loose } from './gore';
import type { Nav, P2 } from './nav';
import { C } from './palette';
import type { Who } from './cast';

type Mood = 'day' | 'flee' | 'swim' | 'headless' | 'down' | 'gone';
export interface Around {
  D: DeepAPI; W: CityWorld; floor: Floor; gore: Gore; bits: Chunks; nav: Nav; scene: THREE.Scene; climbs: readonly (readonly [number, number, number, number])[]; loose: Loose[]; people: Stranger[];
  /** the ground, jumping */ jolt(k: number): void; bounce(e: 'bounce' | 'splash', k: number, p: THREE.Vector3): void; /** the neck, going */ bleed(from: () => THREE.Vector3, up: () => THREE.Vector3, k?: number, wide?: number): void;
  /** near enough, and in front of the camera */ sees(x: number, z: number): boolean; /** where the Bureau lets them out */ out: P2; /** their hands, when they're lighting something */ lamps: P2[];
}
interface Me { x: number; y: number; z: number; heading: number; moving: boolean }
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), G = GROUND;
/** somebody, or something, on its way round */
class Legs { path: P2[] = []; way = 0; constructor(public x: number, public z: number, private round: P2[], private nav: Nav) {}
  /** how far to the next corner; 0 when they've got to where they were going */
  next(): [P2, number] | null { const to = this.round[this.way]; if (!this.path.length) { if (Math.hypot(to[0] - this.x, to[1] - this.z) < 0.45) return null; this.path = [...this.nav.route([this.x, this.z], to)]; if (!this.path.length) return null; } const p = this.path[0], d = Math.hypot(p[0] - this.x, p[1] - this.z); if (d < 0.22) { this.path.shift(); return this.path.length ? this.next() : null; } return [p, d]; }
  on() { this.way = (this.way + 1) % this.round.length; this.path = []; }
  go(v: number): number { const n = this.next(); if (!n) return -1; const [p, d] = n, s = Math.min(d, v); this.x += ((p[0] - this.x) / d) * s; this.z += ((p[1] - this.z) / d) * s; return s; } }

export class Stranger {
  readonly fig: Figure; x: number; y = G; z: number; h = 0; mood: Mood = 'day'; private t = 0; readonly legs: Legs; private pose: Pose = { phase: Math.random() * 6, go: 0, t: Math.random() * 9, act: 'swing', k: 0 }; private stop = 0; /** how long they'll remember what you did */ wary = 0; line: { s: string; t: number } | null = null; private quiet = 2 + Math.random() * 6; private vy = 0; private air = false; private paper: THREE.Mesh | null = null; private lost: Loose[] = []; death: Death | null = null; private run: P2 = [0, 0]; private climb = 0; formed = false; deaths = 0; /** the lamps have brought them out */ here = false;
  /** what they're holding, by name; and things of theirs that stand on the ground by themselves */ private gear = new Map<string, THREE.Object3D>(); private stuff: THREE.Object3D[] = []; private hat: { l: Legs; y: number; vy: number; v: number; spin: number; /** on his head, for once */ on: number } | null = null; /** somebody did him a kindness */ thanked = false; private trail: P2[] = []; private leashes: THREE.LineSegments | null = null; private sees = true;
  constructor(readonly who: Who, private A: Around) {
    this.fig = new Figure(who.shape, who.gait); [this.x, this.z] = who.round[0]; this.legs = new Legs(this.x, this.z, who.round, A.nav); this.legs.way = Math.min(1, who.round.length - 1); A.scene.add(this.fig.group); this.arm(); if (who.id === 'ladder2') this.x -= 3.2; this.y = A.floor(this.x, this.z, G + 9) ?? G; this.h = who.id === 'sweep' ? -2.2 : who.id === 'sleep' ? 2.4 : who.id === 'gull' ? 1.2 : 0; this.fig.group.visible = false;
  }
  private put(name: string, g: THREE.BufferGeometry, to: THREE.Object3D | null, x = 0, y = 0, z = 0, r: [number, number, number] = [0, 0, 0]) { const m = new THREE.Mesh(g, painted()); m.position.set(x, y, z); m.rotation.set(...r); (to ?? this.A.scene).add(m); if (to) this.gear.set(name, m); else this.stuff.push(m); return m; }
  private arm() {
    const f = this.fig, el = -this.who.shape.arm * 0.5, L = f.hand(true), R = f.hand(false), chest = f.bones[1], S = this.who.shape;
    switch (this.who.id) {
      case 'late': this.put('watch', watch(), L, 0, el, 0.06); break; case 'sweep': this.put('broom', broom(), f.group); break; case 'back': this.put('case', suitcase(), R, 0, el, 0); break; case 'sleep': this.put('brolly', umbrella(), R, 0, el, 0, [2.35, 0, 0]); break;
      case 'notes': this.put('pad', pad(), L, 0.02, el - 0.02, 0.03, [1.45, 0, 0]); break; case 'stilts': this.put('pole', lighter(), R, 0, el, 0, [1.7, 0, 0]); break;
      case 'waiter': { const m = new THREE.InstancedMesh(plate(), painted(), 14); m.frustumCulled = false; f.group.add(m); this.gear.set('plates', m); break; }
      case 'door': this.put('door', door(), chest, 0, -0.86, -S.belly * 0.8 - 0.12, [0.1, 0, 0]); this.put('door', door(), null).visible = false; break;
      case 'ladder': this.put('ladder', ladder(), null); break; case 'gull': this.put('gull', gull(), null); break;
      case 'hat': { const K = new Figure({ ...S, hat: 'bowl', hatC: C.wood }, this.who.gait).hat!; const g = K.geometry.clone(); g.computeBoundingBox(); g.translate(0, -g.boundingBox!.min.y, 0); this.put('hat', g, null); const l = new Legs(this.x + 1.5, this.z, this.who.round, this.A.nav); l.way = 1; this.hat = { l, y: 0, vy: 0, v: 2, spin: 0, on: 0 }; break; }
      case 'dogs': { [C.linen, C.terra, C.wood].forEach((c, i) => { const m = this.put('dog', dog(c), null, this.x + 1.5, 0, this.z + i * 0.4); m.scale.setScalar(0.92 + i * 0.12); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3)); this.leashes = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: C.red })); this.leashes.name = 'leads'; this.leashes.frustumCulled = false; this.A.scene.add(this.leashes); break; }
    }
  }
  /** can't be hit: already has been, or is swimming, or isn't out */
  get safe() { return !this.here || (this.mood !== 'day' && this.mood !== 'flee'); }
  private mate(id: string) { return this.A.people.find((p) => p.who.id === id); }
  neck(out = new THREE.Vector3()) { this.fig.group.updateMatrixWorld(true); return this.fig.bones[2].getWorldPosition(out); }
  /** where the words come from: wherever his mouth is */ mouth(out = new THREE.Vector3()) { return this.death ? this.death.mouth(out) : this.mood === 'swim' ? out.set(this.x, WATER + 0.7, this.z) : out.set(this.x, this.y + this.fig.tallest + 0.25, this.z); } private last = false;
  say(s: string, t = 3.4) { this.line = { s, t }; }
  private shout(k = 1) { const a = this.A.D.audio, v = this.who.voice; a.tone(v * 2.2, 0.55, 'sawtooth', 0.045 * k, v * 1.1, 0, 1500); a.tone(v * 2.26, 0.6, 'triangle', 0.05 * k, v * 0.7, 0.03); }
  private held(n: string) { return !!this.gear.get(n)?.visible; }
  private drop() {
    const A = this.A, p = this.fig.group.position;
    for (const [n, o] of this.gear) { if (!o.visible) continue; o.visible = false; if (n === 'plates') { const g = (o as THREE.InstancedMesh).geometry; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(g, painted()); m.position.set(p.x + (Math.random() - 0.5) * 0.4, p.y + 1.7 + i * 0.04, p.z + (Math.random() - 0.5) * 0.4); this.throw(m, 0.05, [(Math.random() - 0.5) * 3.4, 1 + Math.random() * 2, (Math.random() - 0.5) * 3.4], 9); } for (let i = 0; i < 9; i++) A.D.audio.tone(1900 + Math.random() * 1700, 0.09, 'triangle', 0.035, -300, 0.35 + Math.random() * 0.5); }
      else { const m = new THREE.Mesh((o as THREE.Mesh).geometry, painted()); o.updateWorldMatrix(true, false); o.getWorldPosition(m.position); o.getWorldQuaternion(m.quaternion); this.throw(m, n === 'door' ? 0.12 : 0.07, [Math.random() - 0.5, 2.4, Math.random() - 0.5], n === 'door' ? 2.5 : 5); if (n === 'door') { A.D.audio.noise(0.4, 0.2, 240, 0.7, 'lowpass', 0.35); A.jolt(0.3); } } }
    const l = this.who.id === 'ladder' ? this : this.who.id === 'ladder2' ? this.mate('ladder') : null; if (l && l.stuff[0].visible) { const o = l.stuff[0]; o.visible = false; const m = new THREE.Mesh((o as THREE.Mesh).geometry, painted()); m.position.copy(o.position); m.quaternion.copy(o.quaternion); this.throw(m, 0.06, [Math.random() - 0.5, 0.6, Math.random() - 0.5], 0.8); A.D.audio.noise(0.3, 0.16, 500, 0.8, 'bandpass', 0.35); }
    if (this.paper) this.paper.visible = false;
  }
  private throw(m: THREE.Mesh, r: number, v: [number, number, number], w: number, trail = false) { const A = this.A; m.name ||= 'lost'; A.scene.add(m); const l = new Loose(m, r, v, [(Math.random() - 0.5) * w, (Math.random() - 0.5) * w, (Math.random() - 0.5) * w], (e, k) => A.bounce(e, k, m.position), trail); A.loose.push(l); this.lost.push(l); return l; }
  /** pick it all up again */
  private tidy() { for (const l of this.lost) { l.o.parent?.remove(l.o); const i = this.A.loose.indexOf(l); if (i >= 0) this.A.loose.splice(i, 1); } this.lost = []; for (const o of this.gear.values()) o.visible = true; if (this.who.id === 'ladder' || this.who.id === 'gull') this.stuff[0].visible = true; }
  /** J, landed. (dx,dz) is the way the fist was going */
  hit(dx: number, dz: number) { this.drop(); this.deaths++; this.show(true); this.death = new Death(this.fig, fate.draw(), this.A, { x: this.x, y: this.y, z: this.z, h: Math.atan2(-dx, -dz) }, dx, dz); this.h = this.death.h; this.mood = 'headless'; this.t = 0; this.line = null; this.pose.go = 0; this.last = false; }
  /** somebody nearby has lost their head */
  fright(x: number, z: number) { if (this.safe) return; const a = Math.atan2(this.x - x, this.z - z); this.run = [Math.sin(a), Math.cos(a)]; this.mood = 'flee'; this.t = 0; this.wary = 90; this.shout(); this.say(this.who.scared, 2.8); this.drop(); }
  private can(x: number, z: number) { const g = this.A.floor(x, z, this.y + 0.6); return g !== null && Math.abs(g - this.y) < 0.6 && !this.A.W.blocked(x, z, g); }
  private stride(s: number, v: number) { this.pose.phase += s * this.who.gait.cad * Math.PI * (v > this.who.speed * 1.4 ? 0.62 : 1); }
  private face(a: number, dt: number, k = 6) { this.h += turn(a - this.h) * (1 - Math.exp(-dt * k)); }
  private go(dt: number, tx: number, tz: number, v: number) { const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz); if (d < 1e-3) return 0; this.face(Math.atan2(dx, dz), dt); const s = Math.min(d, v * dt); this.x += (dx / d) * s; this.z += (dz / d) * s; this.stride(s, v); return d; }
  /** along their round. True: they're where they were going */
  private walk(dt: number, v = this.who.speed, back = false): boolean { const l = this.legs; l.x = this.x; l.z = this.z; const n = l.next(); if (!n) return true; const s = l.go(v * dt); if (s > 0) { this.face(Math.atan2(n[0][0] - this.x, n[0][1] - this.z) + (back ? Math.PI : 0), dt, 5); this.stride(back ? -s : s, v); this.x = l.x; this.z = l.z; } return false; }
  show(on: boolean) { this.fig.group.visible = on; }

  // ---------------------------------------------------------------- what each of them does all evening
  private evening(dt: number, me: Me, dm: number): number {
    const A = this.A, p = this.pose, W = this.who, l = this.legs, t = p.t, ahead = dm < 1.05 && Math.abs(turn(Math.atan2(me.x - this.x, me.z - this.z) - this.h)) < 0.8, next = () => l.on();
    switch (W.id) {
      case 'late': p.act = this.held('watch') ? 'watch' : 'swing'; if (this.stop > 0) { this.stop -= dt; p.k = 1; if (this.stop <= 0 && dm < 7 && Math.random() < 0.6) this.say(W.says[0]); return 0; } if (ahead) return 0; if (this.walk(dt)) { next(); if (Math.random() < 0.6) this.stop = 2.2; } return 1;
      case 'sweep': if (!this.walk(dt)) return 1; this.face(-2.2 + Math.sin(t * 0.21) * 0.9, dt, 2); if (this.held('broom')) { p.act = 'sweep'; if (Math.sin(t * 2.6) > 0.96 && dm < 9 && Math.random() < dt * 9) A.D.audio.noise(0.24, 0.018, 2600, 0.7, 'bandpass'); } return 0;
      case 'sleep': p.act = 'brolly'; if (!this.walk(dt)) return 1; p.act = 'sleep'; this.face(2.4, dt, 1); if (dm < 8 && Math.sin(t * 0.75) > 0.998 && Math.random() < dt * 14) A.D.audio.noise(1.1, 0.02, 190, 1.2, 'bandpass', 0, 60); return 0;
      case 'gull': { if (!this.walk(dt)) return 1; const g = this.stuff[0].position; this.face(Math.atan2(g.x - this.x, g.z - this.z), dt, 4); p.act = 'argue'; return 0; }
      case 'tiptoe': if (this.stop > 0) { this.stop -= dt; p.act = 'tiptoe'; return 0; } p.act = 'tiptoe'; if (Math.sin(t * 1.7) > 0.72) return 0; if (this.walk(dt)) { next(); this.stop = 3 + Math.random() * 3; } return 1;
      case 'waiter': if (this.held('plates')) p.act = 'tray'; if (ahead) return 0; if (this.walk(dt)) next(); return 1;
      case 'dogs': { p.act = 'leash'; if (this.stop > 0) { this.stop -= dt; return 0; } if (this.walk(dt, W.speed * (0.65 + 0.5 * Math.max(0, Math.sin(t * 0.7) + Math.sin(t * 1.9) * 0.5)))) { next(); if (Math.random() < 0.4) this.stop = 1.6; } return 1; }
      case 'hat': { const h = this.hat!; if (h.on > 0) { if (dm < 3) { this.face(Math.atan2(me.x - this.x, me.z - this.z), dt, 4); return 0; } if (this.walk(dt, 1.1)) next(); return 1; } const d = Math.hypot(h.l.x - this.x, h.l.z - this.z); p.act = 'reach'; if (d > 9) { l.path = []; l.x = this.x; l.z = this.z; const r = A.nav.route([this.x, this.z], [h.l.x, h.l.z]); if (r.length) { this.go(dt, r[0][0], r[0][1], W.speed); return 1; } } if (d > 0.9) this.go(dt, h.l.x, h.l.z, Math.min(W.speed, d * 2)); return d > 0.9 ? 1 : 0; }
      case 'ladder': case 'ladder2': return this.carryLadder(dt, ahead);
      case 'back': if (this.walk(dt, W.speed, true)) next(); return 1;
      case 'waltz': case 'waltz2': { const o = this.mate(W.id === 'waltz' ? 'waltz2' : 'waltz'), [cx, cz] = W.round[0], r = 0.24, a = t * 1.05; if (Math.hypot(cx - this.x, cz - this.z) > 0.6 && !this.walk(dt)) return 1; const on = o && o.here && o.mood === 'day' && Math.hypot(o.x - cx, o.z - cz) < 1; if (on) p.t = W.id === 'waltz2' ? o!.pose.t : p.t; const b = (on && W.id === 'waltz2' ? p.t * 1.05 + Math.PI : a), k = 1 - Math.exp(-dt * 4), cr = cx + Math.sin(t * 0.13) * 0.5; this.x += (cr + Math.sin(b) * r - this.x) * k; this.z += (cz + Math.cos(b) * r - this.z) * k; this.h = b + Math.PI; p.act = 'waltz'; p.phase = p.t * 3.1; return 0.45; }
      case 'stilts': p.act = 'pole'; if (this.stop > 0) { this.stop -= dt; p.k = Math.min(1, Math.min(this.stop, 3.4 - this.stop) * 1.6); const [lx, lz] = A.lamps.reduce((q, w) => (Math.hypot(w[0] - this.x, w[1] - this.z) < Math.hypot(q[0] - this.x, q[1] - this.z) ? w : q)); this.face(Math.atan2(lx - this.x, lz - this.z), dt, 3); return 0; } if (this.walk(dt)) { next(); this.stop = 3.4; } return 1;
      case 'door': return this.carryDoor(dt, ahead, dm);
      case 'notes': return this.follow(dt, me, dm);
    }
    return 0;
  }
  /** him in front; and him behind, who goes exactly where the first one went, three and a half metres later */
  private carryLadder(dt: number, ahead: boolean): number {
    const p = this.pose, first = this.who.id === 'ladder', o = this.mate(first ? 'ladder2' : 'ladder')!, both = o.here && o.mood === 'day', lead = first ? this : o; if (both && lead.stuff[0].visible) p.act = 'shoulder';
    if (first) { if (this.stop > 0) { this.stop -= dt; return 0; } if (ahead || (both && Math.hypot(o.x - this.x, o.z - this.z) > 4.6)) return 0; if (this.walk(dt)) { this.legs.on(); this.stop = 2.6; if (Math.random() < 0.5) this.say(this.who.says[0]); } const q = this.trail, e = q[q.length - 1]; if (!e || Math.hypot(e[0] - this.x, e[1] - this.z) > 0.2) { q.push([this.x, this.z]); if (q.length > 60) q.shift(); } return 1; }
    if (!both) { p.act = 'swing'; return 0; } const q = o.trail; if (Math.hypot(o.x - this.x, o.z - this.z) > 8) { const r = this.A.nav.route([this.x, this.z], [o.x, o.z]); if (r.length) this.go(dt, r[0][0], r[0][1], 1.8); return 1; }
    let left = 3.4, x = o.x, z = o.z, i = q.length - 1; for (; i >= 0; i--) { const d = Math.hypot(q[i][0] - x, q[i][1] - z); if (d >= left) { x += ((q[i][0] - x) / d) * left; z += ((q[i][1] - z) / d) * left; break; } left -= d; [x, z] = q[i]; } if (Math.hypot(x - this.x, z - this.z) < 0.05 || i < 0) return 0; this.go(dt, x, z, 1.5); return 1;
  }
  private carryDoor(dt: number, ahead: boolean, dm: number): number {
    const p = this.pose, d = this.stuff[0], a = this.A.D.audio; if (this.stop > 0) { const was = this.stop; this.stop -= dt; p.act = this.stop > 2.6 ? 'knock' : 'swing'; p.k = 1; if (this.stop > 2.6 && Math.floor(was * 2.4) !== Math.floor(this.stop * 2.4) && dm < 14) a.noise(0.06, 0.09, 320, 1.4, 'bandpass'); if (was > 2.4 && this.stop <= 2.4 && dm < 9) this.say(this.who.says[0], 2.2);
      const open = Math.min(1, Math.max(0, 2.2 - this.stop)); d.rotation.y = d.userData.h - open * 1.5; if (this.stop <= 0) { d.visible = false; this.gear.get('door')!.visible = true; } return 0; }
    if (ahead) return 0; if (this.walk(dt)) { this.legs.on(); if (this.held('door')) { this.stop = 4.4; this.gear.get('door')!.visible = false; const s = Math.sin(this.h), c = Math.cos(this.h); d.visible = true; d.position.set(this.x + s * 0.75, this.y, this.z + c * 0.75); d.rotation.set(0, (d.userData.h = this.h), 0); if (dm < 14) a.noise(0.2, 0.12, 200, 0.7, 'lowpass'); } } return 1;
  }
  /** six metres behind you, writing. If you go up to him he finds something interesting on a wall */
  private seen: P2[] = []; private think = 0;
  private follow(dt: number, me: Me, dm: number): number {
    const p = this.pose, l = this.seen, e = l[l.length - 1]; p.act = 'note'; if (!e || Math.hypot(e[0] - me.x, e[1] - me.z) > 0.6) { if (this.A.nav.free(me.x, me.z)) l.push([me.x, me.z]); if (l.length > 24) l.shift(); } const to = l[Math.max(0, l.length - 11)];
    if (dm < 3) { this.face(Math.atan2(this.x - me.x, this.z - me.z), dt, 4); return 0; } if (dm < 6.4 || !to) { if (!me.moving) p.k = Math.max(0, Math.sin(p.t * 0.8)); this.face(Math.atan2(me.x - this.x, me.z - this.z), dt, 3); return 0; }
    if ((this.think -= dt) < 0) { this.think = dm > 30 ? 3 : 0.9; this.legs.path = [...this.A.nav.route([this.x, this.z], to)]; } const q = this.legs.path; while (q.length && Math.hypot(q[0][0] - this.x, q[0][1] - this.z) < 0.25) q.shift(); if (!q.length) return 0; this.go(dt, q[0][0], q[0][1], dm > 12 ? this.who.speed * 1.5 : this.who.speed); return 1;
  }
  /** the dogs, the gull, the hat and the ladder have evenings of their own */
  private things(dt: number, me: Me) {
    const A = this.A, id = this.who.id, S = this.stuff; if (!S.length) return; const near = A.sees(this.x, this.z), t = this.pose.t, day = this.mood === 'day' && this.here, f = (x: number, z: number, y = this.y) => A.floor(x, z, y + 0.9) ?? this.y;
    if (id === 'ladder') { const o = this.mate('ladder2'), l = S[0]; if (day && o?.mood === 'day' && !l.visible && !this.lost.length && Math.hypot(o.x - this.x, o.z - this.z) < 4.4) l.visible = true; if (!o || !l.visible) return; if (Math.hypot(o.x - this.x, o.z - this.z) > 5) { l.visible = false; return; } const ya = this.y + this.fig.neck - 0.02, yb = o.y + o.fig.neck - 0.02, w = 0.21, sx = -Math.cos(this.h) * -w, sz = Math.sin(this.h) * -w; l.position.set((this.x + o.x) / 2 + sx, (ya + yb) / 2, (this.z + o.z) / 2 + sz); l.lookAt(this.x + sx, ya, this.z + sz); return; }
    if (id === 'gull') { const g = S[0], u = g.userData as { x?: number; z?: number; y?: number; h: number; up: number }; u.x ??= this.who.round[0][0] + 1.35; u.z ??= this.who.round[0][1] + 0.4; u.up = Math.max(0, (u.up ?? 0) - dt); const d = Math.hypot(me.x - u.x, me.z - u.z); if (d < 1.1 && !u.up) { u.up = 1.5; A.D.audio.tone(1250, 0.18, 'sawtooth', 0.03, -420, 0, 2600); A.D.audio.tone(1180, 0.22, 'sawtooth', 0.03, -480, 0.22, 2600); } const k = Math.sin((u.up / 1.5) * Math.PI); g.visible = this.here; g.position.set(u.x, f(u.x, u.z) + k * 1.5, u.z); g.rotation.set(-k * 0.4, Math.atan2(this.x - u.x, this.z - u.z) + Math.round(Math.sin(t * 0.6)) * 0.7, k * Math.sin(t * 34) * 0.4); if (day && !u.up && near && Math.random() < dt * 0.09) { A.D.audio.tone(980, 0.13, 'sawtooth', 0.022, -200, 0, 2400); this.beak = 1.4; } this.beak = Math.max(0, this.beak - dt); return; }
    if (id === 'hat') { const h = this.hat!, o = S[0]; o.visible = this.here; if (h.on > 0) { h.on -= dt; if (!day) h.on = 0; h.l.x = this.x + Math.sin(this.h) * 0.6; h.l.z = this.z + Math.cos(this.h) * 0.6; h.y = this.fig.tallest; h.l.path = []; h.l.way = this.legs.way; this.fig.group.updateMatrixWorld(true); this.fig.bones[2].getWorldPosition(o.position); o.position.y += this.who.shape.head * 1.72; o.rotation.set(-0.06, this.h, 0); if (h.on <= 0 && day) { h.vy = 2.4; h.v = 4.6; this.say(this.who.says[3]); } return; } if (day && this.wary <= 0 && h.y < 0.5 && Math.hypot(me.x - h.l.x, me.z - h.l.z) < 0.75 && Math.abs(me.y - this.y) < 1) { h.on = 45; this.thanked = true; this.say('You CAUGHT it. Nobody’s ever caught it. …What do I do now?', 6); A.D.audio.tone(660, 0.2, 'triangle', 0.05, 0, 0); A.D.audio.tone(880, 0.4, 'triangle', 0.05, 0, 0.12); return; } const d = Math.hypot(h.l.x - this.x, h.l.z - this.z); if (day) { if (d < 1.25) h.v = 4.6; h.v += ((d > 3.4 ? 0.1 : 1.9 + Math.sin(t * 2.3)) - h.v) * (1 - Math.exp(-dt * 1.6)); if (h.l.go(h.v * dt) < 0) h.l.on(); if (h.y <= 0 && h.v > 1.2) { h.vy = 1.1 + Math.random() * 1.6; h.y = 0.001; } } h.y = Math.max(0, h.y + h.vy * dt); h.vy = h.y > 0 ? h.vy - 9 * dt : 0; h.spin += dt * h.v * 2.4 * (h.y > 0 ? 1 : 0.2); o.position.set(h.l.x, f(h.l.x, h.l.z) + h.y + 0.02, h.l.z); o.rotation.set(Math.min(1.2, h.y * 3) * Math.sin(h.spin), h.spin * 0.6, 0); return; }
    if (id === 'dogs') { const lead = this.gone() ? 0 : 1, P = this.leashes!.geometry.getAttribute('position') as THREE.BufferAttribute, hand = new THREE.Vector3(); this.leashes!.visible = this.here && near && this.mood === 'day'; if (this.leashes!.visible) this.fig.hand(true).localToWorld(hand.set(0, -this.who.shape.arm * 0.5, 0.05));
      S.forEach((d, i) => { d.visible = this.here && (near || this.gone()); const u = d.userData as { x: number; z: number; h: number; p: number }; u.x ??= this.x; u.z ??= this.z; u.h ??= 0; u.p ??= i * 2; const a = lead ? this.h + (i - 1) * 0.42 + Math.sin(t * (1.1 + i * 0.3) + i * 2) * 0.28 : t * 0.12 + i * 2.1, r = lead ? 1.75 + 0.35 * Math.sin(t * 1.7 + i * 3) : 0.95, tx = this.x + Math.sin(a) * r, tz = this.z + Math.cos(a) * r, dx = tx - u.x, dz = tz - u.z, q = Math.hypot(dx, dz), v = Math.min(q * 5, 5.2); if (q > 6) { u.x = tx; u.z = tz; } else if (q > 0.06) { const nx = u.x + (dx / q) * v * dt, nz = u.z + (dz / q) * v * dt; if (A.floor(nx, nz, this.y + 0.9) !== null) { u.x = nx; u.z = nz; } } u.p += dt * (6 + v * 7); u.h += turn((lead ? this.h : Math.atan2(this.x - u.x, this.z - u.z)) + Math.sin(t * 3 + i) * 0.12 - u.h) * (1 - Math.exp(-dt * 8)); d.position.set(u.x, f(u.x, u.z) + Math.abs(Math.sin(u.p)) * 0.05 * Math.min(1, v), u.z); d.rotation.set(Math.sin(u.p) * 0.12 * Math.min(1, v) + (lead ? 0 : 0.35 + Math.sin(t * 9 + i) * 0.1), u.h, 0, 'YXZ'); P.setXYZ(i * 2, hand.x, hand.y, hand.z); P.setXYZ(i * 2 + 1, u.x + Math.sin(u.h) * 0.2, d.position.y + 0.33, u.z + Math.cos(u.h) * 0.2); }); P.needsUpdate = true; if (day && near && Math.random() < dt * 0.22) { const n = 700 + Math.random() * 300; A.D.audio.tone(n, 0.07, 'sawtooth', 0.022, -260, 0, 1500); if (Math.random() < 0.6) A.D.audio.tone(n * 1.05, 0.07, 'sawtooth', 0.022, -260, 0.16, 1500); } }
  }
  private gone() { return !!this.death; } /** the gull is making a point */ beak = 0;
  /** where a small remark goes, that isn't his */ beakAt(out: THREE.Vector3) { return out.copy(this.stuff[0].position).setY(this.stuff[0].position.y + 0.7); }

  update(dt: number, me: Me) {
    const A = this.A, p = this.pose, W = this.who, f = this.fig, g = f.group; if (!this.here) return; this.t += dt; p.t += dt; this.wary = Math.max(0, this.wary - dt); if (this.line && (this.line.t -= dt) <= 0) this.line = null; const dm = Math.hypot(me.x - this.x, me.z - this.z, (me.y - this.y) * 2); let go = 0; this.sees = A.sees(this.x, this.z);
    p.act = 'swing'; p.k = 0;
    if (this.mood === 'day') {
      if ((this.quiet -= dt) < 0 && dm < 6 && !this.line) { this.quiet = 13 + Math.random() * 14; this.say(this.formed && this.wary > 0 ? W.back : W.says[Math.floor(Math.random() * W.says.length)], W.says.length ? 4 : 3); }
      // they cross the street when they see you, for a while
      if (this.wary > 0 && dm < 4.6) { const a = Math.atan2(this.x - me.x, this.z - me.z); let ok = false; for (const o of [0, 0.7, -0.7, 1.3, -1.3]) { const nx = Math.sin(a + o), nz = Math.cos(a + o); if (this.can(this.x + nx * 0.5, this.z + nz * 0.5)) { this.go(dt, this.x + nx, this.z + nz, Math.max(1.9, W.speed * 1.4)); this.legs.path = []; ok = true; break; } } go = ok ? 1 : 0; if (!ok) { this.face(Math.atan2(me.x - this.x, me.z - this.z), dt, 5); p.act = 'panic'; } }
      else { // walked into: they step aside
        if (dm < 0.7) { const a = Math.atan2(this.x - me.x, this.z - me.z); for (const o of [0, 0.8, -0.8, 1.5, -1.5]) { const nx = this.x + Math.sin(a + o) * 3 * dt, nz = this.z + Math.cos(a + o) * 3 * dt; if (this.can(nx, nz)) { this.x = nx; this.z = nz; this.legs.path = this.legs.path.length > 1 ? this.legs.path : []; break; } } }
        go = this.evening(dt, me, dm); }
      if (this.paper?.visible && (p.act as Pose['act']) === 'swing') p.act = 'form'; const fl = A.floor(this.x, this.z, this.y + 0.7); if (fl !== null) this.y += (fl - this.y) * (1 - Math.exp(-dt * 14));
    } else if (this.mood === 'flee') {
      p.act = 'panic'; go = 1; const v = Math.max(3.2, Math.min(4.4, W.speed * 2.6)); if (!this.air) { let ok = false; for (const o of [0, 0.5, -0.5, 1, -1]) { const a = Math.atan2(this.run[0], this.run[1]) + o, nx = Math.sin(a), nz = Math.cos(a); if (this.can(this.x + nx * 0.55, this.z + nz * 0.55)) { if (o) this.run = [Math.sin(a - o * 0.4), Math.cos(a - o * 0.4)]; this.go(dt, this.x + nx, this.z + nz, v); ok = true; break; } }
        const wx = this.x + this.run[0] * 1.3, wz = this.z + this.run[1] * 1.3; if (!ok && this.y < G + 1.6 && A.floor(wx, wz, this.y + 1) === null && !A.W.blocked(wx, wz, G - 0.6)) { this.air = true; this.vy = 4.6; } else if (!ok) { const a = Math.random() * 6.28; this.run = [Math.sin(a), Math.cos(a)]; } const fl = A.floor(this.x, this.z, this.y + 0.7); if (fl !== null) this.y += (fl - this.y) * (1 - Math.exp(-dt * 14)); if (this.t > 6.5) this.calm(); }
      else { this.vy -= 14 * dt; this.y += this.vy * dt; this.x += this.run[0] * 3.4 * dt; this.z += this.run[1] * 3.4 * dt; const fl = A.floor(this.x, this.z, this.y + 0.4); if (fl !== null && this.y <= fl) { this.y = fl; this.air = false; } else if (this.y < WATER - 0.6) { this.air = false; this.mood = 'swim'; this.t = 0; A.gore.wet(this.x, this.z, 40, 3.6); A.bounce('splash', 1.6, g.position); } }
    } else if (this.mood === 'swim') {
      p.act = 'swim'; p.phase += dt * 5; go = 0.6; const to = [...A.climbs].sort((a, b) => Math.hypot(a[0] - this.x, a[1] - this.z) - Math.hypot(b[0] - this.x, b[1] - this.z))[0]; const deep = WATER - f.neck + 0.12; if (!this.climb) this.y += (deep + Math.sin(p.t * 2.4) * 0.05 - this.y) * (1 - Math.exp(-dt * 3)); if (this.t > 3) { const d = Math.hypot(to[0] - this.x, to[1] - this.z); if (d > 0.35 && !this.climb) this.go(dt, to[0], to[1], 1.3); else { this.climb += dt / 1.3; const k = Math.min(1, this.climb); this.x = to[0] + (to[2] - to[0]) * k; this.z = to[1] + (to[3] - to[1]) * k; this.face(Math.atan2(to[2] - to[0], to[3] - to[1]), dt); this.y = deep + (G - deep) * k; if (k >= 1) { this.climb = 0; this.y = G; this.calm(); } } } if (Math.random() < dt * 5) A.gore.wet(this.x, this.z, 2, 1.1);
    } else if (this.death && (this.mood === 'headless' || this.mood === 'down')) {
      const q = this.death; q.update(dt, me); this.x = q.x; this.y = q.y; this.z = q.z; this.things(dt, me); if (this.mood === 'headless' && q.down) { this.mood = 'down'; this.t = 0; } else if (this.mood === 'down') { if (!this.last && this.t > 1.1) { this.last = true; this.say(W.last, 4); } if (this.t > 24) { this.mood = 'gone'; this.t = 0; q.hide(); } } return;
    }
    else if (this.mood === 'gone') { this.things(dt, me); if (this.t > 70) this.comeBack(); return; }
    this.things(dt, me); this.show(this.sees); if (!this.sees) return;
    p.go += (go - p.go) * (1 - Math.exp(-dt * 8)); f.pose(p); g.position.set(this.x, this.y, this.z); g.rotation.set(0, this.h, 0);
    const pl = this.gear.get('plates') as THREE.InstancedMesh | undefined; if (pl?.visible) { g.updateMatrixWorld(true); const h = g.worldToLocal(f.hand(false).localToWorld(new THREE.Vector3(0, -W.shape.arm * 0.5 - 0.03, 0))), m = new THREE.Matrix4(), w = Math.sin(p.t * 2.1), u = Math.cos(p.t * 1.7); for (let i = 0; i < 14; i++) { const k = (i / 13) ** 1.6; pl.setMatrixAt(i, m.makeRotationZ(w * 0.1 * k).setPosition(h.x + w * 0.2 * k, h.y + 0.05 + i * 0.036, h.z + u * 0.1 * k)); } pl.instanceMatrix.needsUpdate = true; }
    const br = this.gear.get('broom'); if (br?.visible) { const w = Math.sin(p.t * 2.6); if ((p.act as Pose['act']) === 'sweep') { br.position.set(w * 0.16, 1.02, 0.52); br.rotation.set(-0.42, 0, w * 0.36); } else { br.position.set(-0.5, 1.1, 0.1); br.rotation.set(0, 0, 0); } }
  }
  /** over it, or near enough: they pick everything up and get on */
  private calm() { this.mood = 'day'; this.t = 0; this.legs.path = []; this.trail = []; this.tidy(); if (this.paper) this.paper.visible = false; }
  /** out of the Bureau, stamped, and not quite straight */
  private comeBack() { const f = this.fig; this.death?.clear(); this.death = null; this.tidy(); this.show(true); f.crooked = 0.3; [this.x, this.z] = this.A.out; this.x += (Math.random() - 0.5) * 1.2; this.y = G; this.h = 0; this.mood = 'day'; this.t = 0; this.wary = 150; this.formed = true; this.quiet = 1; this.legs.path = []; this.trail = []; this.stop = 0; if (!this.paper) { this.paper = new THREE.Mesh(form(), painted()); this.paper.position.set(0, -this.who.shape.arm * 0.5, 0.1); this.paper.rotation.x = -0.4; f.hand(true).add(this.paper); } this.paper.visible = true; }
  /** for tests, and for anybody in a hurry */ hurry() { if (this.mood === 'down') this.t = 24; else if (this.mood === 'gone') this.t = 70; }
}
