// What you're for, this time (docs/worlds/refraction.md, 8.3): three of the frames are played in the streets of Vey.
//   The Rival's Loop: Cass is always one place ahead. You can't run faster; you can change places.
//   The Long Night: one flame, five cold lamps, and a wind that asks you to stand still.
//   The Quiet One: nobody asks you for anything. You can sit down, anywhere.
// It also gives the crystal's verbs something to do in the city (R).
import * as THREE from 'three';
import type { GameState } from '../../state/gamestate';
import type { DeepAPI } from '../deep/types';
import { CASS_LEFT, SITS, SIT_ANY } from '../../story/facets';
import { VERBS } from '../../refraction/frames';
import * as K from './kit3d';
import { GROUND_Y, type Plaza } from './plaza';
import { CITY, HERE, onCity } from './places';
import type { Body } from '../../engine/thirdPerson';
import { M4, dye, fuse } from './own/rush-fair';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const FIRSTS = 3, SITS_NEED = 5, APART = 9, HANDS = 34, GUST = { every: 11, warn: 2.4, blow: 1.6 };
/** Cass's round of the city, in order */
export const ROUND: { id: string; x: number; z: number; face: number }[] = [
  { id: 'steps', x: -2.4, z: 11.6, face: 0.6 }, { id: 'gate', x: 11.2, z: 5.6, face: -1.8 }, { id: 'stair', x: 8.2, z: -6.4, face: -2.2 }, { id: 'well', x: -27.6, z: 3.4, face: 1.4 }, { id: 'pier', x: -17.4, z: 13.4, face: 1.2 }, { id: 'market', x: 44.6, z: 16.4, face: -1.6 },
];
export const COLD: { id: string; name: string; x: number; z: number }[] = [
  { id: 'steps', name: 'the Salt Steps', x: 3.4, z: 11.4 }, { id: 'gate', name: 'the Iron Gate', x: 10.6, z: 6.4 }, { id: 'pier', name: 'the pier', x: -16.6, z: 12.6 }, { id: 'well', name: 'the Well', x: -27.0, z: 4.2 }, { id: 'market', name: 'the Market', x: 43.6, z: 15.6 },
];
const HOME = HERE.home;
/** the same round, and the same cold lamps, in the new city */
const ROUND2: [number, number, number][] = [[2.6, 28.4, -0.5], [18.4, 22.6, -1.8], [13.6, -9.2, -0.6], [-23.4, -3.6, 0.4], [-39.5, 36.2, 0.4], [31.5, 7, -1.6]], COLD2: [number, number][] = [[-3.9, 29.1], [17.6, 23.6], [-37.4, 32.4], [-24.2, -9.2], [33.4, 8.4]];
const ROUND1 = ROUND.map((q) => [q.x, q.z, q.face]), COLD1 = COLD.map((q) => [q.x, q.z]), SITS1 = SITS.map((q) => [q.x, q.z, q.r]);
const SITS2: Record<string, [number, number, number]> = { fountain: [-6, 17, 6.5], steps: [0, 32.4, 4.5], light: [1.5, 8.5, 4.5], well: [-26, -6, 5], gate: [20, 24, 4.5], stair: [15.5, -10, 4.5], market: [40, 7, 9], pier: [-41, 40, 7], lane: [-23.5, 9, 6], wick: [-3, -11, 6] };
onCity((c) => { const n = c === 'new'; ROUND.forEach((q, i) => { [q.x, q.z, q.face] = n ? ROUND2[i] : ROUND1[i]; }); COLD.forEach((q, i) => { [q.x, q.z] = n ? COLD2[i] : COLD1[i]; }); SITS.forEach((q, i) => { [q.x, q.z, q.r] = n ? SITS2[q.id] : SITS1[i]; }); });

/** how a carried flame burns down: slowest when you stand, quickest in the air; a gust costs you unless you stand still */
export function burn(left: number, dt: number, o: { moving: boolean; air: boolean; blowing: boolean; hushed: boolean }): number {
  if (o.hushed) return left; const still = !o.moving && !o.air; return Math.max(0, left - dt * (o.blowing && !still ? 9 : still ? 0.35 : o.air ? 1.8 : 1));
}
export function gustAt(t: number): 'calm' | 'warn' | 'blow' { const k = t % GUST.every; return k < GUST.every - GUST.warn - GUST.blow ? 'calm' : k < GUST.every - GUST.blow ? 'warn' : 'blow'; }
/** a new place to sit: far enough from the ones you've sat in */
export const newSeat = (seats: [number, number][], x: number, z: number) => seats.every(([a, b]) => Math.hypot(a - x, b - z) >= APART);

/** an iron stand with a glass on it, and a flame if somebody has brought one */
class Stand {
  readonly group = new THREE.Group(); private fire: THREE.Sprite; private halo: THREE.Sprite; private pool: THREE.Mesh; lit = false; k = 0;
  constructor(scene: THREE.Scene, x: number, y: number, z: number) {
    const g = this.group, body = (fuse([dye(new THREE.CylinderGeometry(0.2, 0.26, 0.1, 12), '#2a2a30', M4(0, 0.05, 0)), dye(new THREE.CylinderGeometry(0.035, 0.05, 1.3, 8), '#34343c', M4(0, 0.7, 0)), dye(new THREE.CylinderGeometry(0.16, 0.08, 0.1, 12), '#8a6a34', M4(0, 1.38, 0)), dye(new THREE.ConeGeometry(0.19, 0.16, 12), '#34343c', M4(0, 1.9, 0)), dye(new THREE.SphereGeometry(0.04, 8, 6), '#c8a04a', M4(0, 2.0, 0)), ...[0, 1, 2, 3].map((i) => dye(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 5), '#34343c', M4(Math.cos(i * 1.571 + 0.78) * 0.14, 1.62, Math.sin(i * 1.571 + 0.78) * 0.14)))])); body.castShadow = true; g.add(body);
    this.fire = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.softTex('glow'), color: 0xffd08a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.fire.position.y = 1.62; g.add(this.fire);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.softTex('glow'), color: 0xff9a40, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.halo.position.y = 1.62; g.add(this.halo);
    this.pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: K.softTex('glow'), color: 0xffa050, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.pool.position.y = 0.05; g.add(this.pool); g.position.set(x, y, z); scene.add(g);
  }
  update(dt: number, t: number) { this.k += ((this.lit ? 1 : 0) - this.k) * Math.min(1, dt * 3); const f = this.k * (0.86 + 0.14 * Math.sin(t * 11 + this.group.position.x) * Math.sin(t * 7.1)); this.fire.visible = this.halo.visible = this.pool.visible = this.k > 0.01; this.fire.scale.set(0.3 * f, 0.5 * f, 1); this.halo.scale.setScalar(2.4 * f); (this.halo.material as THREE.SpriteMaterial).opacity = 0.35; (this.pool.material as THREE.MeshBasicMaterial).opacity = 0.4 * f; }
  dispose() { this.group.removeFromParent(); }
}

export interface AimHost { D: DeepAPI; save(): GameState; body(): Body; plaza(): Plaza; scene(id: string): void; say(t: string, col?: string): void; turn(d: number): void; carried(): void; dirty(): void }

export class Aims {
  private t = 0; private cd = 0; private track: [number, number, number, number][] = []; private tick = 0; private stands: Stand[] = []; private lamp: THREE.Group | null = null; private lampFire: THREE.Sprite | null = null;
  /** Rival: where Cass is on the round, and the smoke before the next place */ private at = 0; private gone = 0; private held = 0; private placed = false;
  flame = 0; private hush = 0; private lastBlow = false;
  sat = 0; private seat: string | null = null; private counted = false; private friend: { id: string; home: THREE.Vector3; t: number } | null = null;
  constructor(private h: AimHost) {}
  private get s() { return this.h.save(); } private get rf() { return this.s.refraction; }
  /** which frame is being played, if one is and it isn't over */
  get frame(): string { const r = this.rf; return this.s.loops > 0 && r.recognised === this.s.loops && !r.aim ? r.plan?.frame ?? '' : ''; }
  get verb(): string { return this.s.loops > 0 ? this.rf.plan?.verb ?? '' : ''; }
  get night() { return this.frame === 'night'; } get sitting() { return this.sat > 0; }
  private count(p: string) { return this.rf.told.filter((x) => x.startsWith(p)).length; }
  get firsts() { return this.count('first:'); } get lit() { return this.count('lamp:'); } get sits() { return this.count('sit:'); }
  private seats(): [number, number][] { return this.rf.told.filter((x) => x.startsWith('sit:')).map((x) => x.slice(4).split(',').map(Number) as [number, number]); }

  /** coming into the city */
  enter() {
    this.exit(); const p = this.h.plaza(); this.cd = 0; this.track = []; this.flame = 0; this.sat = 0;
    if (this.s.loops > 0 && this.rf.plan?.frame === 'night') { for (const c of COLD) { const at = this.free(c.x, c.z), st = new Stand(p.scene, at.x, at.y, at.z); st.lit = this.rf.aim || this.rf.told.includes('lamp:' + c.id); st.k = st.lit ? 1 : 0; this.stands.push(st); } const at = this.free(HOME.x, HOME.z), st = new Stand(p.scene, at.x, at.y, at.z); st.lit = true; st.k = 1; this.stands.push(st); }
    if (this.frame === 'rival') { this.at = this.firsts; this.pose(); }
  }
  exit() { for (const q of this.stands) q.dispose(); this.stands = []; this.lamp?.removeFromParent(); this.lamp = null; this.lampFire = null; if (this.friend) this.friendHome(); if (this.placed) { this.placed = false; this.h.plaza().cassius.group.position.set(HERE.cass.x, GROUND_Y, HERE.cass.z); } this.gone = 0; if (this.wrenHome) { this.h.plaza().wren.group.position.copy(this.wrenHome); this.wrenHome = null; } }
  /** it's done: Cass goes home, the flame stays where it was put */
  over() { this.flame = 0; this.sat = 0; this.h.plaza().cassius.group.position.set(HERE.cass.x, GROUND_Y, HERE.cass.z); }
  /** the nearest place somebody could stand */
  private free(x: number, z: number) { const w = this.h.body().world; for (let r = 0; r < 5; r += 0.4) for (let a = 0; a < 12; a++) { const X = x + Math.cos(a * 0.524) * r, Z = z + Math.sin(a * 0.524) * r, f0 = w.base(x, z) ?? GROUND_Y, y = w.groundAt(X, Z, f0 + 0.6); if (y !== null && Math.abs(y - f0) < 0.7 && !w.blocked(X, Z, y) && !w.blocked(X + 0.4, Z, y) && !w.blocked(X - 0.4, Z, y) && !w.blocked(X, Z + 0.4, y) && !w.blocked(X, Z - 0.4, y)) return V(X, y, Z); if (r === 0) break; } return V(x, GROUND_Y, z); }

  // ---------------------------------------------------------------- Cass
  private stop() { return ROUND[this.at % ROUND.length]; }
  private pose() { this.placed = true; const q = this.stop(), at = this.free(q.x, q.z), g = this.h.plaza().cassius.group; g.position.set(at.x, at.y, at.z); g.rotation.y = q.face; g.visible = true; }
  get cassHere() { return this.frame !== 'rival' || this.gone <= 0; }
  private rival(dt: number) {
    const B = this.h.body(), g = this.h.plaza().cassius.group, d = Math.hypot(g.position.x - B.x, g.position.z - B.z);
    if (this.gone > 0) { this.gone -= dt; if (this.gone <= 0) { this.at++; this.held = 0; this.pose(); } return; }
    if (this.held > 0) { this.held -= dt; if (d < 1.9) { this.first(); return; } }
    else if (d < 4.6 && Math.abs(B.y - g.position.y) < 2.4) { this.smoke(g.position); const n = this.at % CASS_LEFT.length; this.h.say(`Cass was here first. “${CASS_LEFT[n]}”`, '#ff9a8a'); this.gone = 1.1; }
  }
  private smoke(p: THREE.Vector3) { const P = this.h.plaza(); for (const y of [0.3, 0.9, 1.5]) P.puff(p.x, p.y + y, p.z, 9); this.h.D.audio.noise(0.45, 0.12, 700, 0.6, 'bandpass'); this.h.D.audio.tone(330, 0.16, 'triangle', 0.05, 160, 0); }
  private first() {
    const n = this.firsts + 1; this.rf.told.push('first:' + this.at); this.h.dirty(); [0, 0.12, 0.26].forEach((d, i) => this.h.D.audio.tone([523, 659, 988][i], 0.4, 'triangle', 0.07, 1, d));
    if (n >= FIRSTS) { this.beside(this.h.plaza().cassius.group); this.h.scene('rival_end'); return; } this.h.say(n === 1 ? 'You were here first. Cass looks at you as if you’d spoken' : 'First again. Once more would settle it', '#ffd890'); this.gone = 1.6; this.smoke(this.h.plaza().cassius.group.position);
  }
  /** change places with Cass, if you can see the red scarf */
  private swap() {
    const B = this.h.body(), P = this.h.plaza(), c = P.cassius.group; const pick = this.frame === 'rival' ? (this.gone <= 0 ? c : null) : [P.wren.group, P.cassius.group, P.painter.group].filter((g) => g.visible).sort((a, b) => a.position.distanceTo(V(B.x, B.y, B.z)) - b.position.distanceTo(V(B.x, B.y, B.z)))[0];
    if (!pick) return false; const d = Math.hypot(pick.position.x - B.x, pick.position.z - B.z); if (d > 24) { this.h.say(this.frame === 'rival' ? 'Too far. You need to be able to see the scarf' : 'There’s nobody near enough to be', '#d8cbb4'); return false; }
    const to = this.free(pick.position.x, pick.position.z), me = this.free(B.x, B.z); P.puff(B.x, B.y, B.z, 10); P.puff(to.x, to.y, to.z, 10); B.place(to.x, to.z, to.y); pick.position.set(me.x, me.y, me.z); this.h.carried(); this.h.D.audio.tone(220, 0.35, 'sine', 0.09, 440, 0); this.h.D.audio.tone(660, 0.35, 'sine', 0.06, -330, 0);
    if (this.frame === 'rival') this.first(); return true;
  }
  /** somebody comes to stand in front of you, on the best bit of floor there is */
  private beside(g: THREE.Object3D) { const B = this.h.body(), w = B.world; for (const da of [0, 0.7, -0.7, 1.4, -1.4, 2.2, -2.2, 3.1]) for (const r of [1.9, 1.5]) { const x = B.x + Math.sin(B.heading + da) * r, z = B.z + Math.cos(B.heading + da) * r, y = w.groundAt(x, z, B.y + 0.4); if (y !== null && Math.abs(y - B.y) < 0.5 && !w.blocked(x, z, y) && !w.blocked(x + 0.35, z, y) && !w.blocked(x - 0.35, z, y)) { g.position.set(x, y, z); g.rotation.y = Math.atan2(B.x - x, B.z - z); this.h.plaza().puff(x, y, z, 6); return; } } }
  private wrenHome: THREE.Vector3 | null = null;
  // ---------------------------------------------------------------- the flame
  private carryLamp(): THREE.Group {
    if (this.lamp) return this.lamp; const g = new THREE.Group(); g.add(fuse([dye(new THREE.CylinderGeometry(0.09, 0.1, 0.04, 10), '#8a6a34', M4(0, 0, 0)), dye(new THREE.ConeGeometry(0.1, 0.08, 10), '#8a6a34', M4(0, 0.27, 0)), dye(new THREE.TorusGeometry(0.06, 0.008, 6, 14), '#8a6a34', M4(0, 0.35, 0)), ...[0, 1, 2, 3].map((i) => dye(new THREE.CylinderGeometry(0.006, 0.006, 0.24, 4), '#8a6a34', M4(Math.cos(i * 1.571) * 0.08, 0.13, Math.sin(i * 1.571) * 0.08)))]));
    this.lampFire = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.softTex('glow'), color: 0xffc070, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.lampFire.position.y = 0.13; g.add(this.lampFire);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(3.4, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: K.softTex('glow'), color: 0xffa050, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); pool.name = 'pool'; g.add(pool); this.h.plaza().scene.add(g); return (this.lamp = g);
  }
  private nearStand(): number { const B = this.h.body(); return this.stands.findIndex((q) => Math.hypot(q.group.position.x - B.x, q.group.position.z - B.z) < 2.1); }
  private nightStep(dt: number) {
    const B = this.h.body(), D = this.h.D, was = this.flame; this.hush = Math.max(0, this.hush - dt); const g = gustAt(this.t), blow = g === 'blow';
    if (blow && !this.lastBlow) D.audio.noise(1.7, this.hush > 0 ? 0.03 : 0.16, 420, 0.7, 'bandpass', 0, 1.7); this.lastBlow = blow;
    const i = this.nearStand(); if (i >= 0) { const q = this.stands[i]; if (q.lit) { if (this.flame < HANDS - 1) { if (this.flame <= 0) this.h.say('You take a light from it', '#ffd890'); this.flame = HANDS; D.audio.noise(0.3, 0.06, 1800, 0.7, 'highpass'); } } else if (this.flame > 0) this.kindle(i); }
    if (this.flame > 0) { this.flame = burn(this.flame, dt, { moving: B.moving, air: !B.grounded, blowing: blow, hushed: this.hush > 0 }); if (this.flame <= 0 && was > 0) { this.h.say('It’s gone out. Any lit lamp will give you another', '#9ab0d8'); D.audio.noise(0.4, 0.08, 900, 0.7, 'highpass'); } }
  }
  private kindle(i: number) { const c = COLD[i], D = this.h.D; this.stands[i].lit = true; this.rf.told.push('lamp:' + c.id); this.flame = HANDS; this.h.dirty(); [0, 0.14, 0.3].forEach((d, k) => D.audio.tone([392, 523, 784][k], 0.7, 'triangle', 0.07, 1, d)); const n = this.lit; if (n >= COLD.length) { const w = this.h.plaza().wren.group; this.wrenHome ??= w.position.clone(); this.beside(w); this.h.scene('night_end'); } else this.h.say(`A lamp at ${c.name}. ${COLD.length - n} still cold`, '#ffd890'); }
  // ---------------------------------------------------------------- sitting down
  /** any key that would move you gets you up again */
  sitStep(dt: number, stir: boolean): boolean {
    if (this.sat <= 0) return false; if (stir) { this.sat = 0; this.seat = null; return false; } this.sat += dt; this.h.turn(dt * 0.045); const B = this.h.body();
    if (this.sat > 3.2 && !this.seat && this.verb === 'sit') { const near = SITS.find((q) => Math.hypot(q.x - B.x, q.z - B.z) < q.r && !this.rf.told.includes('sat:' + q.id)); this.seat = near ? near.t : SIT_ANY[(this.sits * 3 + Math.abs(Math.round(B.x + B.z))) % SIT_ANY.length]; if (near) this.rf.told.push('sat:' + near.id); this.counted = false; }
    if (this.sat > 7 && !this.counted) { this.counted = true; if (this.frame === 'quiet' && newSeat(this.seats(), B.x, B.z)) { this.rf.told.push(`sit:${B.x.toFixed(1)},${B.z.toFixed(1)}`); this.h.dirty(); this.h.D.audio.tone(587, 1.6, 'sine', 0.05, 1); if (this.sits >= SITS_NEED) { this.sat = 0; this.seat = null; this.h.scene('quiet_end'); } } }
    return this.sat > 0;
  }

  // ---------------------------------------------------------------- R
  use() {
    const v = this.verb, B = this.h.body(), D = this.h.D, P = this.h.plaza(); if (this.cd > 0 || !B.grounded) return; if (!v) { if (CITY === 'new') { this.sat = 0.01; this.seat = null; this.counted = true; D.audio.noise(0.15, 0.05, 260, 0.8, 'lowpass'); } return; } const near = v === 'whistle' ? this.best() : null;
    if (v === 'sit') { this.sat = 0.01; this.seat = null; this.counted = false; D.audio.noise(0.15, 0.05, 260, 0.8, 'lowpass'); return; }
    if (v === 'swap') { if (this.swap()) this.cd = 3; return; }
    if (v === 'recall') { const q = this.track[0]; if (!q || this.track.length < 16) return; P.puff(B.x, B.y, B.z, 10); B.place(q[0], q[2], q[1]); B.heading = q[3]; this.track = []; P.puff(B.x, B.y, B.z, 10); this.h.carried(); this.h.say('As it was, eight seconds ago', '#ffd890'); D.audio.tone(880, 0.5, 'sine', 0.07, -440, 0); this.cd = 8; return; }
    if (v === 'whistle') { D.audio.tone(880, 0.18, 'sine', 0.1, 1.3); D.audio.tone(1320, 0.3, 'sine', 0.1, 0.8, 0.2); this.cd = 12; if (!near) { this.h.say('It goes a long way. Somebody, somewhere, looks up', '#ffd890'); return; } const a = B.heading + 0.9, at = this.free(B.x + Math.sin(a) * 2.2, B.z + Math.cos(a) * 2.2); if (this.friend) this.friendHome(); this.friend = { id: near.id, home: near.g.position.clone(), t: 0 }; near.g.position.set(at.x, at.y, at.z); P.puff(at.x, at.y, at.z, 8); this.h.say(`${near.name} must have been just round the corner`, '#ffd890'); return; }
    if (v === 'taunt') { D.audio.tone(392, 0.12, 'square', 0.04, 1); D.audio.tone(311, 0.3, 'square', 0.04, 1, 0.14); this.cd = 9; const c = P.cassius.group, d = Math.hypot(c.position.x - B.x, c.position.z - B.z); if (this.frame === 'rival' && this.gone <= 0 && d < 24) { this.held = 7; this.h.say('Cass stops. Cass was going to ignore that. Go on, quick', '#ff9a8a'); } else this.h.say('The whole street looks at you. It goes on a bit too long', '#d8cbb4'); return; }
    if (v === 'carry') { if (!this.night) { this.flame = HANDS; this.cd = 20; this.h.say('A small light, in both hands', '#ffd890'); return; } if (this.flame > 0) { this.flame = HANDS; this.cd = 45; this.h.say('It stands up again', '#ffd890'); } else { this.flame = HANDS * 0.6; this.cd = 45; this.h.say('There was some left in your hands', '#ffd890'); } return; }
    if (v === 'hush') { this.hush = 10; this.cd = 30; D.audio.noise(0.8, 0.05, 200, 0.7, 'lowpass'); this.h.say('The wind thinks better of it', '#c8d8ff'); }
  }
  /** whoever likes you best, of the people who live in the square */
  private best() { const P = this.h.plaza(), r = this.s.rel, l = ([['wren', 'Wren', P.wren.group], ['cassius', 'Cass', P.cassius.group], ['painter', 'The Painter', P.painter.group]] as const).filter(([id]) => r[id]?.met).sort((a, b) => r[b[0]].aff - r[a[0]].aff)[0]; return l ? { id: l[0], name: l[1], g: l[2] } : null; }
  private friendHome() { const f = this.friend; if (!f) return; const P = this.h.plaza(), g = f.id === 'wren' ? P.wren.group : f.id === 'cassius' ? P.cassius.group : P.painter.group; g.position.copy(f.home); this.friend = null; }

  step(dt: number) {
    this.t += dt; this.cd = Math.max(0, this.cd - dt); const B = this.h.body(), F = this.frame; this.tick += dt; if (this.tick > 0.25) { this.tick = 0; if (B.grounded) { this.track.push([B.x, B.y, B.z, B.heading]); if (this.track.length > 32) this.track.shift(); } }
    if (this.friend) { const P = this.h.plaza(), g = this.friend.id === 'wren' ? P.wren.group : this.friend.id === 'cassius' ? P.cassius.group : P.painter.group; this.friend.t += dt; if (this.friend.t > 20 && Math.hypot(g.position.x - B.x, g.position.z - B.z) > 16) this.friendHome(); }
    if (F === 'rival') { this.rival(dt); } if (F === 'night') this.nightStep(dt); else if (this.flame > 0) this.flame = Math.max(0, this.flame - dt);
    if (this.h.D.Input.pressed['KeyR']) { this.h.D.Input.pressed['KeyR'] = false; this.use(); }
  }
  /** the arrow's target, and what the line on the right says */
  goal(): { text: string; to: THREE.Vector3 | null } | null {
    const F = this.frame; if (F === 'rival') return { text: `Be there before Cass  ${this.firsts} / ${FIRSTS}`, to: this.gone > 0 ? null : this.h.plaza().cassius.group.position };
    if (F === 'night') { const i = COLD.map((c, k) => ({ k, d: Math.hypot(c.x - this.h.body().x, c.z - this.h.body().z), done: this.rf.told.includes('lamp:' + c.id) })).filter((q) => !q.done).sort((a, b) => a.d - b.d)[0]; const lit = this.flame > 0 ? null : this.stands.filter((q) => q.lit).map((q) => q.group.position).sort((a, b) => a.distanceTo(V(this.h.body().x, 0, this.h.body().z)) - b.distanceTo(V(this.h.body().x, 0, this.h.body().z)))[0]; return { text: this.flame > 0 ? `Light the cold lamps  ${this.lit} / ${COLD.length}` : 'Take a light from a lamp', to: this.flame > 0 ? (i ? this.stands[i.k]?.group.position ?? null : null) : lit ?? null }; }
    return null;
  }
  render(dt: number, t: number) {
    for (const q of this.stands) q.update(dt, t); const on = this.flame > 0; if (on || this.lamp) { const g = this.carryLamp(), B = this.h.body(), a = B.heading - 0.62; g.visible = on; g.position.set(B.x + Math.sin(a) * 0.5, B.y + 0.86, B.z + Math.cos(a) * 0.5); const k = (0.55 + 0.45 * Math.min(1, this.flame / 12)) * (0.88 + 0.12 * Math.sin(t * 12) * Math.sin(t * 7.7)) * (gustAt(this.t) === 'blow' && this.hush <= 0 ? 0.6 : 1); this.lampFire!.scale.set(0.34 * k, 0.5 * k, 1); const p = g.getObjectByName('pool')!; p.position.y = -0.8; p.scale.setScalar(k); ((p as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.5 * k; }
  }
  draw(busy: boolean, font: string) {
    const D = this.h.D, V2 = D.V, ctx = D.ctx; if (busy) return; const v = this.verb;
    if (v && !this.sitting) { const n = VERBS[v]?.name ?? v, w = 108 + n.length * 4, x = 16, y = V2.h - 58, cool = this.cd > 0; ctx.globalAlpha = cool ? 0.55 : 1; if (D.ui.button(x, y, w, 40, cool ? `${n}  ${Math.ceil(this.cd)}s` : `R   ${n}`, { size: 15, disabled: cool })) this.use(); ctx.globalAlpha = 1; }
    if (this.night) { const g = gustAt(this.t), w = 190, x = V2.w / 2 - w / 2, y = V2.h - 108; if (this.flame > 0) { D.ui.rr(x, y, w, 9, 4.5); ctx.fillStyle = 'rgba(8,6,14,0.7)'; ctx.fill(); D.ui.rr(x, y, Math.max(6, (w * this.flame) / HANDS), 9, 4.5); ctx.fillStyle = this.flame < 9 ? '#ff8a5a' : '#ffcf7a'; ctx.fill(); } if (g !== 'calm' && this.flame > 0 && this.hush <= 0) D.ui.txt(g === 'warn' ? 'Wind coming. Stand still' : 'Stand still', V2.w / 2, y - 20, 19, '#cfe0ff', 'center', font, 700); }
    if (this.sitting) { const a = this.seat ? Math.min(1, (this.sat - 3.2) * 0.8) : 0; if (this.seat && a > 0) { ctx.globalAlpha = a; const w = Math.min(640, V2.w - 60); ctx.fillStyle = 'rgba(8,6,14,0.55)'; D.ui.rr(V2.w / 2 - w / 2, V2.h - 138, w, 74, 12); ctx.fill(); D.ui.wrap(this.seat, V2.w / 2, V2.h - 108, w - 50, 18, '#f4ead8', 1.4, 'center', 500); ctx.globalAlpha = 1; } }
  }
}
