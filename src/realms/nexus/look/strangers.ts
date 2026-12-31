// Three of the strangers (docs/hub-canals.md, "The people"): the tall man who is always late, the woman who sweeps the same slab, and
// the waiter with too many plates. What they do all day, and what they do about you.
import * as THREE from 'three';
import type { DeepAPI } from '../../deep/types';
import type { CityWorld } from '../own/walk';
import { GROUND } from '../places';
import { painted, WATER } from './draw';
import { broom, Figure, form, plate, watch, type Gait, type Pose, type Shape } from './figure';
import type { Chunks } from './chunks';
import { Death, fate } from './deaths';
import { type Floor, type Gore, Loose } from './gore';
import { C } from './palette';

type Mood = 'day' | 'flee' | 'swim' | 'headless' | 'down' | 'gone' | 'back';
interface Who { id: string; shape: Shape; gait: Gait; speed: number; round: [number, number][]; at: number; voice: number; says: string[]; scared: string; back: string; /** what the head says, from wherever it's got to */ last: string }
const G = GROUND;
export const WHO: Who[] = [
  { id: 'late', shape: { leg: 1.12, body: 0.74, top: 0.165, belly: 0.15, hem: 0.2, skirt: 0.42, arm: 0.78, head: 0.125, coat: C.green, legs: C.wood, trim: C.red, hair: C.wood, hat: 'top', hatC: C.green, nose: 0.42, tash: 0.9 }, gait: { cad: 2.7, swing: 0.27, bounce: 0.012, lean: 0.2, arms: 0.1, sway: 0.02 }, speed: 1.55, round: [[12.2, 3.4], [13.3, 1.75], [17.5, 1.75], [22, 1.75], [25.6, 1.7], [28, 2.3], [28, 5.25], [28, 8.3], [25, 8.6], [21.9, 8.75], [17.5, 8.75], [12.8, 8.75], [11.2, 6.2]], at: 0, voice: 230, says: ['Late. Late, late, late.', 'It said nine. It has said nine all week.', 'If I run I shall only be late sooner.'], scared: 'I haven\'t the TIME for this!', last: 'Has it gone nine?', back: 'Form nine. Reattachment, one. I am now extremely late.' },
  { id: 'sweep', shape: { leg: 0.52, body: 0.66, top: 0.25, belly: 0.37, hem: 0.43, skirt: 0.4, arm: 0.6, head: 0.15, coat: C.terra, legs: C.wood, trim: C.linen, hair: C.wood, hat: 'scarf', hatC: C.red, nose: 0.36, apron: true }, gait: { cad: 2.4, swing: 0.42, bounce: 0.03, lean: 0.05, arms: 0.5, sway: 0.13 }, speed: 1.1, round: [[11.7, 5.2]], at: 0, voice: 420, says: ['Nearly done.', 'There. No. There.', 'You\'re standing on it, love.'], scared: 'Not on my SLAB!', last: 'Who\'s going to clean that up. Oh.', back: 'They had me fill it in twice. Look at the state of this slab.' },
  { id: 'waiter', shape: { leg: 0.93, body: 0.6, top: 0.18, belly: 0.165, hem: 0.18, skirt: 0.12, arm: 0.66, head: 0.128, coat: C.red, legs: C.wood, trim: C.linen, hair: C.wood, hat: 'none', nose: 0.34, tash: 0.65, bow: true }, gait: { cad: 1.55, swing: 0.5, bounce: 0.025, lean: -0.07, arms: 0.3, sway: 0.05 }, speed: 1.25, round: [[24.2, 8.9], [21.8, 8.75], [17.5, 8.75], [13, 8.75], [10.8, 7.6], [10.6, 3.2], [13.2, 1.75], [17.5, 1.75], [21.9, 1.75], [22.1, -1.5], [21.9, 1.75], [25, 1.8], [28, 2.3], [28, 5.25], [28, 8.2]], at: 0, voice: 300, says: ['Behind you. In front of you. Mind.', 'Table six is a boat.', 'Please don\'t breathe out.'], scared: 'THE PLATES!', last: 'Would somebody turn me over.', back: 'Stamped, stapled, on. Does it look straight? Don\'t say.' },
];
export interface Around { D: DeepAPI; W: CityWorld; floor: Floor; gore: Gore; bits: Chunks; /** the ground, jumping */ jolt(k: number): void; scene: THREE.Scene; climbs: readonly (readonly [number, number, number, number])[]; loose: Loose[]; bounce(e: 'bounce' | 'splash', k: number, p: THREE.Vector3): void; /** the neck, going */ bleed(from: () => THREE.Vector3, up: () => THREE.Vector3, k?: number, wide?: number): void }
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export class Stranger {
  readonly fig: Figure; x: number; y = G; z: number; h = 0; mood: Mood = 'day'; private t = 0; private way: number; private pose: Pose = { phase: Math.random() * 6, go: 0, t: Math.random() * 9, act: 'swing', k: 0 }; private stop = 0; /** how long they'll remember what you did */ wary = 0; line: { s: string; t: number } | null = null; private quiet = 4 + Math.random() * 6; private vy = 0; private air = false; private held: THREE.Mesh | null = null; private plates: THREE.InstancedMesh | null = null; private paper: THREE.Mesh | null = null; private lost: Loose[] = []; death: Death | null = null; private run: [number, number] = [0, 0]; private climb = 0; formed = false; deaths = 0;
  constructor(readonly who: Who, private A: Around) {
    this.fig = new Figure(who.shape, who.gait); [this.x, this.z] = who.round[who.at]; this.way = (who.at + 1) % who.round.length; A.scene.add(this.fig.group); this.arm(); this.y = A.floor(this.x, this.z, G + 2) ?? G; if (who.id === 'sweep') this.h = -2.2;
  }
  private arm() { const m = painted(), f = this.fig, W = this.who, el = W.shape.arm * 0.5; if (W.id === 'late') { this.held = new THREE.Mesh(watch(), m); this.held.position.set(0, -el, 0.06); f.hand(true).add(this.held); } else if (W.id === 'sweep') { this.held = new THREE.Mesh(broom(), m); f.group.add(this.held); } else { this.plates = new THREE.InstancedMesh(plate(), m, 14); this.plates.frustumCulled = false; f.group.add(this.plates); } }
  get safe() { return this.mood !== 'day' && this.mood !== 'flee' && this.mood !== 'back'; }
  neck(out = new THREE.Vector3()) { this.fig.group.updateMatrixWorld(true); return this.fig.bones[2].getWorldPosition(out); }
  /** where the words come from: wherever his mouth is */ mouth(out = new THREE.Vector3()) { return this.death ? this.death.mouth(out) : this.mood === 'swim' ? out.set(this.x, WATER + 0.7, this.z) : out.set(this.x, this.y + this.fig.tallest + 0.25, this.z); } private last = false;
  say(s: string, t = 3.4) { this.line = { s, t }; }
  private shout(k = 1) { const a = this.A.D.audio, v = this.who.voice; a.tone(v * 2.2, 0.55, 'sawtooth', 0.045 * k, v * 1.1, 0, 1500); a.tone(v * 2.26, 0.6, 'triangle', 0.05 * k, v * 0.7, 0.03); }
  private drop() { const A = this.A, p = this.fig.group.position; if (this.plates?.visible) { this.plates.visible = false; for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(this.plates.geometry, painted()); m.position.set(p.x + (Math.random() - 0.5) * 0.4, p.y + 1.7 + i * 0.04, p.z + (Math.random() - 0.5) * 0.4); this.throw(m, 0.05, [(Math.random() - 0.5) * 3.4, 1 + Math.random() * 2, (Math.random() - 0.5) * 3.4], 9); } for (let i = 0; i < 9; i++) A.D.audio.tone(1900 + Math.random() * 1700, 0.09, 'triangle', 0.035, -300, 0.35 + Math.random() * 0.5); } else if (this.held?.visible) { const h = this.held, m = new THREE.Mesh(h.geometry, painted()); h.getWorldPosition(m.position); h.getWorldQuaternion(m.quaternion); h.visible = false; this.throw(m, 0.07, [Math.random() - 0.5, 2.4, Math.random() - 0.5], 5); } if (this.paper) this.paper.visible = false; }
  private throw(m: THREE.Mesh, r: number, v: [number, number, number], w: number, trail = false) { const A = this.A; m.name ||= 'lost'; A.scene.add(m); const l = new Loose(m, r, v, [(Math.random() - 0.5) * w, (Math.random() - 0.5) * w, (Math.random() - 0.5) * w], (e, k) => A.bounce(e, k, m.position), trail); A.loose.push(l); this.lost.push(l); return l; }
  /** J, landed. (dx,dz) is the way the fist was going */
  hit(dx: number, dz: number) {
    this.drop(); this.deaths++; this.death = new Death(this.fig, fate.draw(), this.A, { x: this.x, y: this.y, z: this.z, h: Math.atan2(-dx, -dz) }, dx, dz); this.h = this.death.h; this.mood = 'headless'; this.t = 0; this.line = null; this.pose.go = 0; this.last = false;
  }
  /** somebody nearby has lost their head */
  fright(x: number, z: number) { if (this.safe) return; const a = Math.atan2(this.x - x, this.z - z); this.run = [Math.sin(a), Math.cos(a)]; this.mood = 'flee'; this.t = 0; this.wary = 90; this.shout(); this.say(this.who.scared, 2.8); this.drop(); }
  private can(x: number, z: number) { const g = this.A.floor(x, z, this.y + 0.6); return g !== null && Math.abs(g - this.y) < 0.6 && !this.A.W.blocked(x, z, g); }
  private go(dt: number, tx: number, tz: number, v: number) { const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz); if (d < 1e-3) return 0; const want = Math.atan2(dx, dz); this.h += turn(want - this.h) * (1 - Math.exp(-dt * 6)); const s = Math.min(d, v * dt); this.x += (dx / d) * s; this.z += (dz / d) * s; this.pose.phase += s * this.who.gait.cad * Math.PI * (v > this.who.speed * 1.4 ? 0.62 : 1); return d; }

  update(dt: number, me: { x: number; y: number; z: number }) {
    const A = this.A, p = this.pose, W = this.who, f = this.fig, g = f.group; this.t += dt; p.t += dt; this.wary = Math.max(0, this.wary - dt); if (this.line && (this.line.t -= dt) <= 0) this.line = null; const dm = Math.hypot(me.x - this.x, me.z - this.z); let go = 0;
    p.act = 'swing'; p.k = 0;
    if (this.mood === 'day' || this.mood === 'back') {
      if ((this.quiet -= dt) < 0 && dm < 6 && !this.line) { this.quiet = 14 + Math.random() * 12; this.say(this.formed && this.wary > 0 ? W.back : W.says[Math.floor(Math.random() * W.says.length)]); }
      // they give you room for a while
      const shy = this.wary > 0 && dm < 4.2, sweep = W.id === 'sweep' && this.mood === 'day', [tx, tz] = this.mood === 'back' ? W.round[W.at] : W.round[this.way];
      if (shy) { const a = Math.atan2(this.x - me.x, this.z - me.z); let ok = false; for (const o of [0, 0.7, -0.7, 1.3, -1.3]) { const nx = Math.sin(a + o), nz = Math.cos(a + o); if (this.can(this.x + nx * 0.5, this.z + nz * 0.5)) { this.go(dt, this.x + nx, this.z + nz, W.speed * 1.5); ok = true; break; } } go = ok ? 1 : 0; if (!ok) { this.h += turn(Math.atan2(me.x - this.x, me.z - this.z) - this.h) * dt * 5; p.act = 'panic'; } }
      else if (sweep && Math.hypot(tx - this.x, tz - this.z) < 0.5) { this.h += turn(-2.2 + Math.sin(p.t * 0.21) * 0.9 - this.h) * (1 - Math.exp(-dt * 2)); p.act = this.held?.visible ? 'sweep' : 'form'; if (Math.sin(p.t * 2.6) > 0.96 && dm < 9 && Math.random() < dt * 9) A.D.audio.noise(0.24, 0.018, 2600, 0.7, 'bandpass'); }
      else if (this.stop > 0) { this.stop -= dt; p.act = 'watch'; p.k = 1; if (this.stop <= 0 && dm < 7 && Math.random() < 0.6) this.say(W.says[0]); }
      else if (!(dm < 1.0 && Math.abs(turn(Math.atan2(me.x - this.x, me.z - this.z) - this.h)) < 0.8)) { const home = this.mood === 'back' ? this.route(tx, tz) : ([tx, tz] as [number, number]); const d = this.go(dt, home[0], home[1], this.mood === 'back' ? Math.max(1.6, W.speed) : W.speed); go = 1; if (d < 0.3 && this.mood === 'day') { this.way = (this.way + 1) % W.round.length; if (W.id === 'late' && Math.random() < 0.35) this.stop = 2.2; } if (this.mood === 'back' && Math.hypot(tx - this.x, tz - this.z) < 0.6) { this.mood = 'day'; this.way = (W.at + 1) % W.round.length; } }
      if (W.id === 'late' && p.act === 'swing') p.act = this.held?.visible ? 'watch' : 'swing'; if (W.id === 'waiter' && this.plates?.visible) p.act = 'tray'; if (this.paper?.visible && p.act !== 'sweep') p.act = 'form';
      const fl = A.floor(this.x, this.z, this.y + 0.7); if (fl !== null) this.y += (fl - this.y) * (1 - Math.exp(-dt * 14));
    } else if (this.mood === 'flee') {
      p.act = 'panic'; go = 1; const v = Math.max(3.2, W.speed * 2.6); if (!this.air) { let ok = false; for (const o of [0, 0.5, -0.5, 1, -1]) { const a = Math.atan2(this.run[0], this.run[1]) + o, nx = Math.sin(a), nz = Math.cos(a); if (this.can(this.x + nx * 0.55, this.z + nz * 0.55)) { if (o) this.run = [Math.sin(a - o * 0.4), Math.cos(a - o * 0.4)]; this.go(dt, this.x + nx, this.z + nz, v); ok = true; break; } }
        const wx = this.x + this.run[0] * 1.3, wz = this.z + this.run[1] * 1.3; if (!ok && A.floor(wx, wz, G + 1) === null && !A.W.blocked(wx, wz, G - 0.6)) { this.air = true; this.vy = 4.6; } else if (!ok) { const a = Math.random() * 6.28; this.run = [Math.sin(a), Math.cos(a)]; } const fl = A.floor(this.x, this.z, this.y + 0.7); if (fl !== null) this.y += (fl - this.y) * (1 - Math.exp(-dt * 14)); if (this.t > 6.5) { this.mood = 'back'; } }
      else { this.vy -= 14 * dt; this.y += this.vy * dt; this.x += this.run[0] * 3.4 * dt; this.z += this.run[1] * 3.4 * dt; const fl = A.floor(this.x, this.z, this.y + 0.4); if (fl !== null && this.y <= fl) { this.y = fl; this.air = false; } else if (this.y < WATER - 0.6) { this.air = false; this.mood = 'swim'; this.t = 0; A.gore.wet(this.x, this.z, 40, 3.6); A.bounce('splash', 1.6, g.position); } }
    } else if (this.mood === 'swim') {
      p.act = 'swim'; p.phase += dt * 5; go = 0.6; const to = [...A.climbs].sort((a, b) => Math.hypot(a[0] - this.x, a[1] - this.z) - Math.hypot(b[0] - this.x, b[1] - this.z))[0]; const deep = WATER - f.neck + 0.12; this.y += (deep + Math.sin(p.t * 2.4) * 0.05 - this.y) * (1 - Math.exp(-dt * 3)); if (this.t > 5) { const d = this.go(dt, to[0], to[1], 1.1); if (d < 0.35) { this.climb += dt; const k = Math.min(1, this.climb / 1.1); this.y = deep + (G - deep) * k; if (k >= 1) { this.x = to[2]; this.z = to[3]; this.climb = 0; this.y = G; this.mood = 'back'; } } } if (Math.random() < dt * 5) A.gore.wet(this.x, this.z, 2, 1.1);
    } else if (this.death && (this.mood === 'headless' || this.mood === 'down')) {
      const q = this.death; q.update(dt, me); this.x = q.x; this.y = q.y; this.z = q.z; if (this.mood === 'headless' && q.down) { this.mood = 'down'; this.t = 0; } else if (this.mood === 'down') { if (!this.last && this.t > 1.1) { this.last = true; this.say(W.last, 4); } if (this.t > 24) { this.mood = 'gone'; this.t = 0; q.hide(); } } return;
    }
    else if (this.mood === 'gone') { if (this.t > 70) this.comeBack(); return; }
    p.go += (go - p.go) * (1 - Math.exp(-dt * 8)); f.pose(p); g.position.set(this.x, this.y, this.z); g.rotation.set(0, this.h, 0);
    if (this.plates?.visible) { g.updateMatrixWorld(true); const h = g.worldToLocal(this.fig.hand(false).localToWorld(new THREE.Vector3(0, -W.shape.arm * 0.5 - 0.03, 0))), m = new THREE.Matrix4(), w = Math.sin(p.t * 2.1), u = Math.cos(p.t * 1.7); for (let i = 0; i < 14; i++) { const k = (i / 13) ** 1.6; this.plates.setMatrixAt(i, m.makeRotationZ(w * 0.1 * k).setPosition(h.x + w * 0.2 * k, h.y + 0.05 + i * 0.036, h.z + u * 0.1 * k)); } this.plates.instanceMatrix.needsUpdate = true; }
    if (W.id === 'sweep' && this.held?.visible) { const w = Math.sin(p.t * 2.6); this.held.position.set(w * 0.16, 1.02, 0.52); this.held.rotation.set(-0.42, 0, w * 0.36); if (p.act !== 'sweep') { this.held.position.set(-0.5, 1.1, 0.1); this.held.rotation.set(0, 0, 0); } }
  }
  /** home the long way round, over a bridge if it takes one */
  private route(tx: number, tz: number): [number, number] { const side = (x: number, z: number) => (x < 14.2 ? 0 : x < 20.8 ? 3 : z < 3.6 ? 1 : 2), a = side(this.x, this.z), b = side(tx, tz); if (a === b) return [tx, tz]; if (a === 3) { return b === 0 ? [13, this.z] : [22, this.z]; } const z = a === 2 || b === 2 ? 8.75 : 1.75, west = a === 0, gx = west ? 13 : 22; if (Math.abs(this.z - z) > 0.35) return [gx, z]; return [west ? 22.2 : 12.8, z]; }
  /** out of the Bureau, stamped, and not quite straight */
  private comeBack() { const f = this.fig; this.death?.clear(); this.death = null; for (const l of this.lost) { l.o.parent?.remove(l.o); const i = this.A.loose.indexOf(l); if (i >= 0) this.A.loose.splice(i, 1); } this.lost = []; f.group.visible = true; f.head.visible = true; f.crooked = 0.3; [this.x, this.z] = [22, -10.6]; this.y = G; this.h = 0; this.mood = 'back'; this.t = 0; this.wary = 150; this.formed = true; this.quiet = 1; if (!this.paper) { this.paper = new THREE.Mesh(form(), painted()); this.paper.position.set(0, -this.who.shape.arm * 0.5, 0.1); this.paper.rotation.x = -0.4; f.hand(true).add(this.paper); } this.paper.visible = true; }
  /** for tests, and for anybody in a hurry */ hurry() { if (this.mood === 'down') this.t = 24; else if (this.mood === 'gone') this.t = 70; }
}
