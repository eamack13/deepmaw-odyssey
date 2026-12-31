// One crew's head, thought through a step at a time: look, choose who to fight, choose where to be, drive there, lay the
// gun and fire. It joins the driver, the senses and the gunner to the battle and holds no drawing.
import { weakSpot } from '../armour';
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { HALF, heightAt, distToPolyline } from '../terrain';
import type { Battle3D, Prop, Unit } from '../battle';
import { drive, newDrive, type Drive, type Other } from './driver';
import { newGun, errorAt, track, type Gun } from './gunner';
import { bestSpot, bare, type Query, type Spot } from './positions';
import { Commander, type Job } from './commander';
import { newContact, noticeTime, whereNow, clear, REMEMBER, type Contact, type Wall } from './senses';

export interface Mind {
  goal: THREE.Vector3 | null; target: Unit | null; mark: Prop | null; think: number; hold?: THREE.Vector3; mineT: number; lane: number; move: THREE.Vector3 | null; shots: number;
  /** where the order was to go, before this crew was given its own place around it */
  raw: THREE.Vector3 | null; mem: Map<number, Contact>; looked: number; drv: Drive; gun: Gun; /** what it is about, in one word */ state: string;
  /** the shell would hit something else: seconds of that; where to go for a clear line; a goal somewhere else after getting stuck */
  masked: number; aside: THREE.Vector3 | null; asideT: number; asideWhy: string; /** a carrier's health when it stopped to wait, and seconds left of pulling back from fire */ held?: number; backT?: number; /** one shot at a place an enemy vanished from */ guessed: number; clearT: number; /** only the top of it shows over the crest: aim there */ high: boolean; canPierce: boolean;
  /** what the commander gave it to do; the place it fights from, and when it took it; it has just fired and is backing into cover */
  /** how long its gun has been on you, and until when you count as warned of this crew */ laid: number; warned: number;
  job: Job; spot: Spot | null; spotT: number; tuck: boolean; /** which way round it is going */ swing: number; /** how long it has stood where it was going with nothing to look at */ idle: number; /** seconds left of a short halt to fire; not another before; how far the gun is off its mark */ haltT: number; haltNext: number; off: number; flankT: number; /** falling back until; not again before; places it was hit at; two shots from one place are enough for some */ backUntil: number; bold: number; sore: { x: number; z: number; t: number }[]; fired: number; /** how this crew is made: 0.8 to 1.2 */ nerve: number; helped: number;
}
export const newMind = (R: () => number): Mind => ({ swing: 0, idle: 0, haltT: 0, haltNext: 0, off: 9, laid: 0, warned: -1, goal: null, target: null, mark: null, think: R() * 0.4, mineT: 20 + R() * 40, lane: 1 + Math.floor(R() * 6), move: null, shots: 0, raw: null, mem: new Map(), looked: 0, drv: newDrive(), gun: newGun(), state: 'wait', masked: 0, aside: null, asideT: 0, asideWhy: '', guessed: -99, clearT: 0, high: false, canPierce: true, job: 'reserve', spot: null, spotT: -99, tuck: false, flankT: -99, backUntil: -99, bold: 0, sore: [], fired: 0, nerve: 0.8 + R() * 0.4, helped: 0 });
/** what a side has been told: who was seen, where, and when the word went out */
export interface Report { pos: THREE.Vector3; vel: THREE.Vector3; t: number; first: number }
/** things all crews share, kept once a step */
export class Minds {
  readonly board: [Map<number, Report>, Map<number, Report>] = [new Map(), new Map()]; walls: Wall[]; others: Other[] = []; readonly boss = [new Commander(0), new Commander(1)] as const; private spotAt = 0;
  /** only one crew a step may weigh up the ground, so it never costs a frame */
  turn(now: number) { if (now < this.spotAt) return false; this.spotAt = now + 0.03; return true; } private refreshAt = 0;
  constructor(private b: Battle3D) { const T = b.T; this.walls = [...b.W.houses.map((h) => ({ x: h.x, z: h.z, w: h.w, d: h.d, h: h.h, rot: h.rot, y: heightAt(T, h.x, h.z), get ruined() { return h.ruined; } })), ...b.W.rocks.map((r) => ({ x: r.x, z: r.z, w: r.r * 2, d: r.r * 2, h: r.r, rot: 0, y: heightAt(T, r.x, r.z) }))]; }
  tick() {
    const b = this.b; this.others = []; for (const u of b.units) { const p = u.body.chassis.position, v = u.body.chassis.velocity; this.others.push({ id: u.id, x: p.x, z: p.z, vx: u.alive ? v.x : 0, vz: u.alive ? v.z : 0, mass: u.st.spec.mass, team: u.team, mate: false, dead: !u.alive }); }
    for (const u of b.units) if (u.alive && u.team === 1 && u.spotted) this.tell(0, u, b.t); // what you can see, your side is told
    for (const c of this.boss) c.tick(b);
    if (b.t > this.refreshAt) { this.refreshAt = b.t + 1.5; b.nav.refresh(b.t, b.units.filter((u) => !u.alive || u.hulk || u.quarter || u.parked).map((u) => { const p = u.body.chassis.position; return { x: p.x, z: p.z, r: 6 }; })); }
  }
  tell(team: 0 | 1, e: Unit, now: number) { const p = e.body.chassis.position, v = e.body.chassis.velocity, B = this.board[team], r = B.get(e.id); if (r) { if (now - r.t > REMEMBER) r.first = now; r.pos.set(p.x, p.y, p.z); r.vel.set(v.x, 0, v.z); r.t = now; } else B.set(e.id, { pos: new THREE.Vector3(p.x, p.y, p.z), vel: new THREE.Vector3(v.x, 0, v.z), t: now, first: now }); }
}

const eyeOf = (b: Battle3D, u: Unit) => { const p = b.unitPos(u); p.y += u.st.spec.hgt * 0.5 + 1.3; return p; };
/** can this crew make that tank out from here: near enough for the light, no ink, and hull, turret or gun in clear air */
export function inView(b: Battle3D, u: Unit, e: Unit, eye = eyeOf(b, u)) {
  const p = b.unitPos(e), d = p.distanceTo(eye), S = b.W.mood.sight; if (d > (e.shown > 0 || b.lit(p) ? 900 : Math.min(900, S * 1.15)) || b.inked(eye, p)) return false; const W = b.minds.walls, h = e.st.spec.hgt;
  return clear(b.T, W, eye, p.clone().setY(p.y + 0.4)) || clear(b.T, W, eye, p.clone().setY(p.y + h * 0.5 + 0.9)) || clear(b.T, W, eye, b.muzzlePos(e));
}
/** where this crew believes that tank is, or null if it has no idea; `vis` when it is looking straight at it */
export function believes(b: Battle3D, u: Unit, e: Unit): { pos: THREE.Vector3; vis: boolean; age: number } | null {
  const c = u.ai.mem.get(e.id); if (c?.vis) return { pos: b.unitPos(e), vis: true, age: 0 }; const own = c && b.t - c.t < REMEMBER ? c : null, r = b.minds.board[u.team].get(e.id), told = r && b.t - r.t < REMEMBER && b.t - r.first > 1.5 ? r : null, k = own && told ? (own.t >= told.t ? own : told) : own ?? told;
  return k ? { pos: whereNow(k, b.t), vis: false, age: b.t - k.t } : null;
}
function look(b: Battle3D, u: Unit) {
  const A = u.ai, dt = Math.min(1, b.t - A.looked), eye = eyeOf(b, u), quick = [0.9, 0.5, 0.3][b.grade(u)]; A.looked = b.t;
  for (const e of b.units) {
    if (e.team === u.team) continue; let c = A.mem.get(e.id); if (!e.alive || e.parked || e.quarter) { if (c) A.mem.delete(e.id); continue; }
    const p = e.body.chassis.position, v = e.body.chassis.velocity, sp = Math.hypot(v.x, v.z), d = Math.hypot(p.x - eye.x, p.z - eye.z), see = d < 900 && inView(b, u, e, eye), hear = !see && d < 55 && sp > 2;
    if (!see && !hear) { if (c) { c.vis = false; c.note = Math.max(0, c.note - dt * 0.4); if (b.t - c.t > REMEMBER * 2) A.mem.delete(e.id); } continue; }
    if (!c) A.mem.set(e.id, (c = newContact())); const T = b.T, wood = T.forest.length ? b.nav.cover(p.x, p.z) : 0;
    c.note = Math.min(1, c.note + dt / Math.max(0.1, noticeTime(d, sp, wood, e.shown > 0) + (e.shown > 0 ? 0.15 : quick))); if (c.note < 1) continue;
    if (b.t - c.t > REMEMBER) c.first = b.t; c.pos.set(p.x, p.y, p.z); c.vel.set(v.x, 0, v.z); c.t = b.t; c.guess = false; c.vis = see; if (see) b.minds.tell(u.team, e, b.t);
  }
}
/** a shell hit this crew: it knows roughly which way it came from */
export function felt(b: Battle3D, u: Unit, by: Unit) {
  const p = b.unitPos(u); b.nav.underFire(u.team, p.x, p.z); u.ai.sore = [...u.ai.sore.filter((s) => b.t - s.t < 25), { x: p.x, z: p.z, t: b.t }].slice(-3); u.ai.spotT = Math.min(u.ai.spotT, b.t - 5); if (u.kind === 'crab' && by.team !== u.team && u.ai.bold < b.t && !u.ai.hold) { u.ai.backUntil = b.t + 6; u.ai.bold = b.t + 18; u.ai.spot = null; b.layMine(u); } if (u.player || by.team === u.team) return; let c = u.ai.mem.get(by.id); if (c?.vis || (c && b.t - c.t < 2)) return; if (!c) u.ai.mem.set(by.id, (c = newContact()));
  const q = b.unitPos(by), k = q.distanceTo(p) * 0.12; c.pos.set(q.x + (b.rnd() - 0.5) * 2 * k, q.y, q.z + (b.rnd() - 0.5) * 2 * k); c.vel.set(0, 0, 0); c.t = b.t; c.guess = true; c.note = Math.max(c.note, 0.6); u.ai.think = Math.min(u.ai.think, 0.25);
}
/** who is worth shooting at: what this gun can hurt, what is hurt already, what is looking at us; not simply the nearest */
function pick(b: Battle3D, u: Unit, me: THREE.Vector3): { e: Unit; d: number; vis: boolean; pos: THREE.Vector3; pierce: boolean } | null {
  const far = u.st.role === 'artillery', reach = far ? 1600 : 900; let best: ReturnType<typeof pick> = null, bv = -Infinity;
  for (const e of b.units) {
    if (!e.alive || e.team === u.team || e.parked || e.quarter) continue; const k = believes(b, u, e); if (!k) continue; const d = k.pos.distanceTo(me); if (d > reach || (far && d < 60)) continue;
    const w = weakSpot(e.model.armour, e.st.armor, b.stance(e), me, b.roundOf(u)), aims = k.vis && e.st.role !== 'flak' && b.gunDir(e).dot(me.clone().sub(k.pos).normalize()) > 0.985;
    const v = -d / 9 + (k.vis ? 50 : 0) + (w.pierce ? 35 : 0) + (1 - e.hp / e.maxHp) * 25 + (aims ? 18 : 0) + (e.truck ? 22 : 0) - (e.player ? (b.minds.boss[u.team].may(u, d) ? -42 : 60) : 0) + (u.team === 0 && e.ai?.target?.player && b.player.hp < b.player.maxHp * 0.45 ? 25 : 0) + (u.ai.target === e ? 14 : 0); if (v > bv) { bv = v; best = { e, d, vis: k.vis, pos: k.pos, pierce: w.pierce }; }
  }
  return best;
}
/** how far off each kind likes to fight */
const RANGE: Record<string, number> = { crab: 120, minnow: 130, squid: 190, eel: 430, gallow: 160 };
/**
 * In touch with the enemy: choose ground, shoot from it, back out of sight to load, come out a little to one side. Round
 * the side when told to; out of it altogether when badly hurt or caught between two guns. Null: nothing to say, carry on.
 */
function fight(b: Battle3D, u: Unit, me: THREE.Vector3, T: NonNullable<ReturnType<typeof pick>>, anchor: THREE.Vector3 | null, leash: number, hold = leash > 0): { goal: THREE.Vector3 | null; state: string } | null {
  const A = u.ai, now = b.t, ally = u.team === 0 && b.player?.alive, at = (x: number, z: number) => new THREE.Vector3(x, heightAt(b.T, x, z), z), boss = u.st.role === 'boss', calm = b.def.kind === 'bridge' || b.def.kind === 'train';
  const guns = b.units.filter((e) => e !== T.e && e.alive && e.team !== u.team && !e.quarter && !e.parked).map((e) => believes(b, u, e)).filter((k) => k && k.age < 6) as { pos: THREE.Vector3; vis: boolean }[];
  // when to get out of it: badly hurt, or a second gun with a line on us; not twice in a row, and never a boss
  if (!boss && !u.ace && !hold && now > A.bold && now > A.backUntil && (u.hp < u.maxHp * 0.35 / A.nerve || (guns.filter((k) => k.vis && k.pos.distanceTo(me) < 300).length >= 2 && T.vis && u.hp < u.maxHp * 0.7))) { A.backUntil = now + 12; A.bold = now + 34; A.spot = null; b.shout(u, ['Falling back!', 'We’re hurt! Backing off!', 'Cover me!'][u.id % 3]); }
  const cower = A.backUntil > now, flank = A.job === 'flank' && !cower && !hold, two = u.kind === 'eel' && A.fired >= 2;
  if (cower && A.spot && Math.hypot(A.spot.x - me.x, A.spot.z - me.z) < 10 && !T.vis) return { goal: null, state: 'mending' };
  // Gallow studies you: sit far off and he closes in, rush him and he gives ground, bows on
  let range = (RANGE[u.kind] ?? 180) * A.nerve; if (boss) { range = T.d > 260 ? 110 : T.d < 110 ? 210 : 160; if (!u.name && u.team === 1 && u.hp < u.maxHp * (A.helped ? 0.3 : 0.6) && A.helped < 2) { A.helped++; for (const s of [-1, 1]) b.spawn('crab', 1, b.near(b.roadAt(Math.max(0.03, b.roadProgress(me) - 0.05)), 40 + s * 5), 0); b.say('gallow', A.helped > 1 ? 'More of you! Do not look at me like that, look at the BUCKET!' : 'Two of you, up here! It is only a bucket. A LARGE bucket.'); } }
  if (flank) range = Math.max(70, range * 0.7); if (calm && u.team === 1) range = Math.min(range, 140);
  // going round: first a wide swing at a distance, on the side with more cover, and only then in; never straight at its bows
  if (flank) { const f = T.e.body.forward(), dx = me.x - T.pos.x, dz = me.z - T.pos.z, d = Math.hypot(dx, dz) || 1, nose = (f.x * dx + f.z * dz) / d / (Math.hypot(f.x, f.z) || 1);
    if (nose > (A.swing ? 0.35 : 0.55) && d < 700) { const a = Math.atan2(dx, dz), R = Math.max(210, Math.min(420, d * 0.96)), go = (s: number, k: number): [number, number] => [T.pos.x + Math.sin(a + s * k) * R, T.pos.z + Math.cos(a + s * k) * R];
      const q = { T: b.T, walls: b.minds.walls, hgt: u.st.spec.hgt } as Query, cost = (s: number) => [0.25, 0.5, 0.8, 1.1].reduce((n, k) => { const [x, z] = go(s, k); return n + (Math.max(Math.abs(x), Math.abs(z)) > HALF * 0.88 || b.nav.shut(x, z) ? 2.5 : bare(q, x, z, T.pos).gun ? 1 : 0); }, 0);
      if (!A.swing) { const l = cost(1), m = cost(-1); A.swing = l === m ? (b.rnd() < 0.5 ? 1 : -1) : l < m ? 1 : -1; } for (const s of [A.swing, -A.swing]) for (const k of [0.6, 0.4, 0.9]) { const [x, z] = go(s, k); if (Math.max(Math.abs(x), Math.abs(z)) < HALF * 0.88 && !b.nav.shut(x, z)) { A.swing = s; A.spot = null; return { goal: at(x, z), state: 'flank' }; } } }
    A.swing = 0; } else A.swing = 0;
  const stale = !A.spot || two || now - A.spotT > (A.spot.shot ? 6.5 : 4) * A.nerve;
  if (stale && b.minds.turn(now)) {
    if (two && A.spot) { A.sore.push({ x: A.spot.x, z: A.spot.z, t: now }); A.fired = 0; } const f = T.e.body.forward(), gd = ally ? b.gunDir(b.player) : null, gp = ally ? b.unitPos(b.player) : null;
    const q: Query = { T: b.T, nav: b.nav, walls: b.minds.walls, me, hgt: u.st.spec.hgt, team: u.team, foe: { pos: T.pos, fx: f.x, fz: f.z }, more: guns.slice(0, 2).map((k) => k.pos), mates: b.units.filter((o) => o !== u && o.alive && o.team === u.team).map((o) => (o.ai?.spot && !o.player ? o.ai.spot : b.unitPos(o))), range, side: flank ? 2.4 : !T.pierce ? 1.8 : u.kind === 'crab' ? 0.9 : 0.35, anchor, leash, sore: A.sore, gun: gd && gp ? { x: gp.x, z: gp.z, dx: gd.x, dz: gd.z } : null, cower, now: cower ? null : A.spot, rnd: () => b.rnd() };
    A.spot = bestSpot(q); A.spotT = now;
  }
  const S = A.spot; if (!S) return null; const away = Math.hypot(S.x - me.x, S.z - me.z);
  if (cower) return { goal: at(S.x, S.z), state: 'fall back' };
  // fired: back out of sight while it loads, and come out a few metres along
  if (A.tuck && S.hide && !(flank && away > 25)) { if (u.reload > 1.4) return { goal: at(...S.hide), state: 'behind cover' }; A.tuck = false; const l = Math.hypot(S.x - T.pos.x, S.z - T.pos.z) || 1, s = (b.rnd() < 0.5 ? -1 : 1) * 8, x = S.x + ((S.z - T.pos.z) / l) * s, z = S.z - ((S.x - T.pos.x) / l) * s; if (!b.nav.shut(x, z) && bare({ T: b.T, walls: b.minds.walls, hgt: u.st.spec.hgt } as Query, x, z, T.pos).gun) { S.x = x; S.z = z; } }
  if (!S.shot && !T.vis && !flank && away < 12) return null; // no use sitting here: go where it was sent, or look for them
  return { goal: away > 9 ? at(S.x, S.z) : null, state: flank ? 'flank' : away > 9 ? 'take position' : 'fight' };
}
/** crews sent to the same place each take their own ground around it */
function place(b: Battle3D, u: Unit, raw: THREE.Vector3): THREE.Vector3 {
  let rank = 0; for (const o of b.units) if (o !== u && o.alive && !o.player && !o.truck && o.team === u.team && o.id < u.id && o.ai.raw && o.ai.raw.distanceTo(raw) < 45) rank++; if (!rank) { const [x, z] = b.nav.openNear(raw.x, raw.z); return raw.clone().setX(x).setZ(z); }
  const a = rank * 2.4 + (raw.x + raw.z) * 0.01, r = 21 * Math.sqrt(rank), [x, z] = b.nav.openNear(raw.x + Math.cos(a) * r, raw.z + Math.sin(a) * r); return new THREE.Vector3(x, heightAt(b.T, x, z), z);
}
const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));
const p2 = (p: Prop) => p.kind === 'lantern';
function decide(b: Battle3D, u: Unit, me: THREE.Vector3) {
  const A = u.ai, far = u.st.role === 'artillery', flak = u.st.role === 'flak'; look(b, u); const T = u.tame ? null : pick(b, u, me), bd = T?.d ?? Infinity; A.target = T?.e ?? null; A.canPierce = T?.pierce ?? true;
  // or something that can be shot at but isn't a tank: the lantern, a wagon
  A.mark = null; if (!flak && !u.tame) { let m: Prop | null = null, md = 460; for (const p of b.props) if (p.alive && p.team !== u.team && (p.kind !== 'dump' || b.objectives.some((o) => o.prop === p && o.kind === 'site')) && (!p.car || p.car.on)) { const d = p.pos.distanceTo(me); if (d < md && (p.kind !== 'lantern' || d < 95)) { md = d; m = p; } } A.mark = m && (!T?.vis || (p2(m) && bd > 150)) ? m : null; }
  // where to be
  let raw: THREE.Vector3 | null, state = 'travel'; const own = (p: THREE.Vector3) => { raw = p; return p; }; raw = null; let goal: THREE.Vector3 | null = null;
  if (u.truck) { const dest = b.objectives[0]; const at = b.roadProgress(me); const line = b.units.filter((o) => o.truck), k = line.indexOf(u), park = b.nav.openNear(dest.pos.x + Math.cos(k * 1.57 + 0.6) * 19, dest.pos.z + Math.sin(k * 1.57 + 0.6) * 19), tight = (way: number) => line.some((o) => { const d = o === u || !o.alive || o.arrived ? -1 : (b.roadProgress(b.unitPos(o)) - at) * way; return d > 0 && d < 0.018; }); goal = own(u.arrived ? new THREE.Vector3(park[0], heightAt(b.T, park[0], park[1]), park[1]) : b.roadAt(Math.max(0, at - 0.025))); if (u.arrived && Math.hypot(park[0] - me.x, park[1] - me.z) < 7) { goal = null; state = 'unloading'; } else if (!u.arrived && tight(-1)) { goal = null; state = 'keep its distance'; } if (!u.arrived && b.player && at < b.roadProgress(b.unitPos(b.player)) + 0.03 && at > 0.08) { goal = null; state = 'wait for escort'; if (u.hp < (A.held ?? u.hp) - 40) A.backT = 9; A.held = u.hp; if ((A.backT ?? 0) > 0) { if (tight(1)) state = 'room behind first'; else { goal = own(b.roadAt(Math.min(0.97, at + 0.045))); state = 'pull back'; } } } else A.held = undefined; } // under fire while it waits, it does not sit there
  // (they keep behind the Maus, never out in front)
  else if (A.asideT > 0 && A.aside) { goal = own(A.aside); state = A.asideWhy; }
  else if (A.hold && !(u.kind === 'octopus' && A.move)) { raw = A.hold; const p = place(b, u, raw); goal = Math.hypot(p.x - me.x, p.z - me.z) > 14 ? p : null; state = goal ? 'take position' : 'hold'; if (T?.vis && A.masked > 1.5 && !far) { goal = T.pos.clone(); state = 'clear the crest'; } if (T && !far && bd < 620 && b.t > 3) { const g = fight(b, u, me, T, A.hold, 50); if (g) { goal = g.goal; state = g.state; } } }
  else if (u.st.role === 'sniper' && T?.vis && T.pierce && bd < 750 && !A.move && A.masked < 1.5) state = 'snipe';
  else if (b.minds.boss[u.team].regroup > b.t && T && bd < 500 && !far && !flak && !u.ace && u.st.role !== 'boss' && !A.move) { if (A.backUntil < b.t) A.spot = null; A.backUntil = Math.max(A.backUntil, b.minds.boss[u.team].regroup); const g = fight(b, u, me, T, null, 0); goal = g?.goal ?? null; state = g?.state ?? 'fall back'; }
  else {
    const g = b.script.goal?.(b, u); raw = g !== undefined ? g : A.move ?? (T ? T.pos : b.roadAt(u.team === 1 ? 0.6 : 0.3)); if (raw) goal = A.move === raw || u.ace ? raw.clone() : place(b, u, raw); if (!raw) state = 'wait';
    if (T && !far && !flak && !A.move && raw) {
      const F = bd < (u.st.role === 'sniper' || A.job === 'flank' ? 720 : 400) ? fight(b, u, me, T, raw, b.minds.boss[u.team].push && A.job !== 'flank' && A.backUntil < b.t && u.kind !== 'eel' && b.objectives.some((o) => o.kind === 'point' && o.owner !== u.team && Math.hypot(o.pos.x - raw!.x, o.pos.z - raw!.z) < 5) && Math.hypot(raw.x - me.x, raw.z - me.z) < 330 ? 38 : 0, false) : null; if (F) { goal = F.goal; state = F.state; }
      else if (!T.vis && g === undefined) { goal = place(b, u, T.pos); state = 'search'; }
    }
    if (goal && !A.move && A.mark && A.mark.pos.distanceTo(me) < 210 && A.masked < 1 && !far) { goal = null; state = 'fight'; }
  }
  // standing in a friend's lap: the younger crew moves off
  if (!goal && !u.truck && !u.tame && !u.ace) for (const o of b.units) if (o !== u && o.alive && o.team === u.team && (o.id < u.id || o.player)) { const p = b.unitPos(o), d = p.distanceTo(me); if (d < 15) { const a = Math.atan2(me.x - p.x, me.z - p.z) + (b.rnd() - 0.5), [x, z] = b.nav.openNear(me.x + Math.sin(a) * 18, me.z + Math.cos(a) * 18); A.aside = new THREE.Vector3(x, heightAt(b.T, x, z), z); A.asideT = 6; goal = A.aside; state = A.asideWhy = 'make room'; break; } }
  A.raw = raw; A.goal = goal; A.state = state; if (A.move && !u.tame && A.move.distanceTo(me) < 16) A.move = null;
  // lay a mine on the road now and then (crab crews); squids ink when someone is looking at them
  A.mineT -= 0.4; if (A.mineT <= 0 && u.mines > 0 && b.roadProgress(me) > 0 && distToPolyline(me.x, me.z, b.T.road).d < 8) { A.mineT = 40 + b.rnd() * 40; b.layMine(u); }
  if (u.kind === 'squid' && u.inkCd <= 0 && T?.vis && bd < 420) { u.inkCd = u.ace ? 24 : b.def.kind === 'works' ? 26 : 50; const f = u.body.forward(); b.ink(me.clone().add(new THREE.Vector3(f.x * 6, 0, f.z * 6)), u.ace ? 20 : 15, b.heroic ? 15 : 11); }
}
/** which way leads off whatever the hull is against */
function touching(b: Battle3D, u: Unit): [number, number] | null {
  const c = u.body.chassis; let x = 0, z = 0; for (const k of b.P.world.contacts) { if (k.bi !== c && k.bj !== c) continue; const o = k.bi === c ? k.bj : k.bi; if (o === b.P.ground) { const s = k.bi === c ? -1 : 1; if (Math.abs(k.ni.y) < 0.75) { x += k.ni.x * s; z += k.ni.z * s; } continue; } x += c.position.x - (k.bi === c ? k.bi.position.x + k.ri.x : k.bj.position.x + k.rj.x); z += c.position.z - (k.bi === c ? k.bi.position.z + k.ri.z : k.bj.position.z + k.rj.z); }
  const l = Math.hypot(x, z); return l > 0.05 ? [x / l, z / l] : null;
}
/** one step for one crew */
export function crewStep(b: Battle3D, u: Unit, dt: number) {
  const A = u.ai, me = b.unitPos(u); if (u.quarter || u.hulk) { A.state = 'out of it'; u.body.drive(0, 0, dt); return; }
  A.asideT -= dt; if (A.backT) A.backT = Math.max(0, A.backT - dt); if ((A.think -= dt) <= 0) { A.think = 0.3 + b.rnd() * 0.2; decide(b, u, me); }
  const f = u.body.forward(), tgt = A.target?.alive && !A.target.quarter && !A.target.parked ? A.target : null, know = tgt ? believes(b, u, tgt) : null; let throttle = 0, steer = 0;
  // a short halt: with a loaded gun nearly on a far target it stops, lets the gun steady, fires, and is off again before it is found
  A.haltT -= dt; const gap = know ? know.pos.distanceTo(me) : 0;
  if (A.haltT <= 0 && b.t > A.haltNext && know?.vis && gap > 180 && gap < 640 && u.reload < 0.5 && A.masked <= 0 && A.off < 0.12 && A.backUntil < b.t && A.asideT <= 0 && !A.tuck && !u.truck && !u.st.lob && u.st.role !== 'flak' && u.kind !== 'eel' && u.tracks <= 0 && (tgt!.player ? b.minds.boss[u.team].may(u, gap) : true)) { A.haltT = 2.6; A.haltNext = b.t + 6; }
  if (A.haltT > 0) A.drv.why = 'short halt'; else if (u.tracks <= 0) {
    const near = b.minds.others.filter((o) => o.id !== u.id && Math.abs(o.x - me.x) < 27 && Math.abs(o.z - me.z) < 27); for (const o of near) o.mate = o.team === u.team;
    const r = drive(A.drv, { id: u.id, x: me.x, y: me.y, z: me.z, fx: f.x, fz: f.z, speed: u.body.speed, mass: u.st.spec.mass, lane: u.truck ? 0 : A.lane, team: u.team, gap: u.truck ? 6 : 0 }, A.goal, b.nav, near, b.t, dt, know?.pos ?? null, () => touching(b, u), u.truck || A.tuck ? 5 : A.move ? 12 : 8);
    throttle = r.throttle; steer = r.steer; if (r.lost && !u.truck) { const a = b.rnd() * 6.283, [x, z] = b.nav.openNear(me.x + Math.cos(a) * 45, me.z + Math.sin(a) * 45); if (Math.max(Math.abs(x), Math.abs(z)) < HALF * 0.9) { A.aside = new THREE.Vector3(x, heightAt(b.T, x, z), z); A.asideT = 7; A.asideWhy = 'try another way'; A.think = 0; } }
    A.idle = A.drv.why === 'there' && !know?.vis && !A.hold && !u.truck && !u.tame && !u.ace && !A.tuck && u.st.role !== 'flak' ? A.idle + dt : 0; if (A.idle > 4) { A.idle = 0; const a = b.rnd() * 6.283, [x, z] = b.nav.openNear(me.x + Math.cos(a) * 38, me.z + Math.sin(a) * 38); if (Math.max(Math.abs(x), Math.abs(z)) < HALF * 0.9) { A.aside = new THREE.Vector3(x, heightAt(b.T, x, z), z); A.asideT = 9; A.asideWhy = 'look round'; A.think = 0; } }
  } else A.drv.why = 'tracks off';
  // standing still with somebody shooting at it, a tank with a turret turns its bows a little off the enemy: the shells glance
  if (u.kind !== 'eel' && know?.vis && A.haltT <= 0 && throttle === 0 && steer === 0 && u.st.role !== 'flak' && !u.st.lob) { let d = Math.atan2(know.pos.x - me.x, know.pos.z - me.z) - Math.atan2(f.x, f.z); d -= Math.round(d / 6.2832) * 6.2832; const w = d - Math.sign(d || 1) * 0.5; if (Math.abs(w) > 0.2) steer = clamp1(-w * 1.6); }
  // an eel has no turret: once it stands still it must turn its whole hull to bear
  if (u.kind === 'eel' && know && throttle === 0 && steer === 0) { let d = Math.atan2(know.pos.x - me.x, know.pos.z - me.z) - Math.atan2(f.x, f.z); d -= Math.round(d / 6.2832) * 6.2832; if (Math.abs(d) > 0.12) steer = Math.max(-1, Math.min(1, -d * 2)); }
  u.body.drive(u.tracks > 0 ? 0 : throttle * (u.truck ? 0.75 : 1) * (u.engine > 0 ? 0.5 : 1), u.tracks > 0 ? 0 : steer, dt);
  if (u.st.role === 'flak' || u.tame) return; gunner(b, u, me, tgt, know, dt);
}
/** what stands between this gun and that point: nothing, something solid, or a friend */
export function lane(b: Battle3D, u: Unit, at: THREE.Vector3, e: Unit | null, prop: Prop | null): 'clear' | 'wall' | 'friend' {
  const mp = b.muzzlePos(u), d = at.clone().sub(mp), L = d.length() || 1; d.divideScalar(L);
  const s = b.shellSpeed(u); for (const o of b.units) if (o !== u && o.alive && o.team === u.team && o !== e) for (const later of [0, 1]) { const v = o.body.chassis.velocity, q = b.unitPos(o).sub(mp), t = later ? q.length() / s : 0; q.x += v.x * t; q.z += v.z * t; const on = q.dot(d); if (on > 0 && on < L + 30 && q.addScaledVector(d, -on).length() < 4 + o.st.spec.wid * 0.5 + on * (o.ai?.job === 'flank' ? 0.016 : 0.008)) return 'friend'; }
  if (u.st.lob) return 'clear'; const t = L / b.shellSpeed(u), mid = new CANNON.Vec3((mp.x + at.x) / 2, (mp.y + at.y) / 2 + 1.2 * t * t, (mp.z + at.z) / 2); // (over the top of the shell's arc, not straight through the hill)
  const r0 = b.P.ray(new CANNON.Vec3(mp.x, mp.y, mp.z), mid, u.body.chassis), r = r0.hasHit ? r0 : b.P.ray(mid, new CANNON.Vec3(at.x, at.y, at.z), u.body.chassis); if (!r.hasHit) return 'clear'; const h = b.unitOf(r.body!); return (e && h === e) || (prop && b.propOf(r.body!) === prop) || Math.hypot(r.hitPointWorld.x - at.x, r.hitPointWorld.z - at.z) < 3 ? 'clear' : h && h.team === u.team ? 'friend' : 'wall';
}
function gunner(b: Battle3D, u: Unit, me: THREE.Vector3, tgt: Unit | null, know: ReturnType<typeof believes>, dt: number) {
  const A = u.ai, g = A.gun, grade = b.grade(u), lob = !!u.st.lob; A.clearT -= dt;
  const mark = A.mark?.alive ? A.mark : null, useMark = mark && (!tgt || !know?.vis || (p2(mark) && know.pos.distanceTo(me) > 150)) ? mark : null; let at: THREE.Vector3, v: { x: number; y: number; z: number }, wide: number;
  if (useMark) { at = useMark.pos.clone(); at.y += useMark.kind === 'lantern' ? 2 : 0.3; v = useMark.car ? useMark.body.velocity : { x: 0, y: 0, z: 0 }; wide = 1.6; track(g, -7, v, dt, 1.6, 0.5, () => b.rnd()); }
  else if (tgt && know) {
    const w = weakSpot(tgt.model.armour, tgt.st.armor, b.stance(tgt), me, b.roundOf(u)), c = tgt.body.chassis.velocity; wide = tgt.st.spec.wid * 0.45; A.canPierce = w.pierce; if (A.high) w.at.y = Math.max(w.at.y, b.unitPos(tgt).y + tgt.st.spec.hgt * 0.5);
    at = know.vis ? w.at.sub(b.unitPos(tgt)).add(know.pos) : know.pos.clone().setY(know.pos.y + 0.6); v = know.vis ? { x: c.x, y: Math.abs(c.y) < 6 ? c.y * 0.8 : 0, z: c.z } : { x: 0, y: 0, z: 0 };
    track(g, tgt.id, v, dt, (tgt.player ? 4.2 : 3.6) * [1.4, 1, 0.8][grade], [2.6, 1.7, 1.1][grade], () => b.rnd()); // (the first shell at you lands close, not on you)
  } else { A.masked = 0; A.high = false; return; }
  const d = at.distanceTo(me), lead = b.leadPos(u, at, v, lob ? 0.7 : 1), e = errorAt(g, d), nx = (at.z - me.z) / (d || 1), nz = -(at.x - me.x) / (d || 1); lead.x += nx * e.across; lead.z += nz * e.across; lead.y += lob ? 0 : e.up;
  // you get a warning: a glint off its sight for 0.6 s, and the first shell of a crew you had not noticed lands beside you
  const you = !!tgt?.player && !useMark && u.team === 1 && !lob, fresh = you && b.t > A.warned; if (fresh) { const k = (Math.sign(e.across) || 1) * (tgt!.st.spec.len * 0.5 + 2.2); lead.x += nx * k; lead.z += nz * k; }
  const off = (A.off = b.aimAt(u, lead, dt)), need = Math.max(0.003, Math.min(0.03, (wide * 0.6) / Math.max(30, d))); g.settle = off < need ? g.settle + dt : 0;
  if (!you) A.laid = 0; else if (off < 0.05 && know!.vis && u.reload < 0.9) { if (A.laid === 0 && b.t > A.warned) b.glint(u); A.laid += dt; } else if (off > 0.2) A.laid = 0;
  if (off < 0.06 && A.clearT <= 0) { A.clearT = 0.35; const l = lane(b, u, at, tgt, useMark); if (l === 'clear') A.masked = 0; else { A.masked += 0.35; if (l === 'wall') A.high = !A.high; if (l === 'friend' && A.asideT <= 0 && !A.goal) { // (on the move the line clears by itself)
    const s = b.rnd() < 0.5 ? 1 : -1, [x, z] = b.nav.openNear(me.x + nx * s * 15, me.z + nz * s * 15); A.aside = new THREE.Vector3(x, heightAt(b.T, x, z), z); A.asideT = 5; A.asideWhy = 'clear a line'; A.think = 0; } } }
  if (d > 760 && u.st.role !== 'sniper' && !lob) return; // too far for a gun like this: close in first
  if (!lob && u.kind !== 'puffer' && Math.tan(u.spread) * d > wide * (A.haltT > 0.4 ? 1.15 : 1.9)) return; // let the gun steady first
  if (u.reload > 0 || g.settle < [0.6, 0.4, 0.25][grade] || A.masked > 0 || u.stop) return;
  if (!useMark && !know!.vis && !lob) { if (know!.age > 3 || d > 450 || b.t - A.guessed < 12) return; A.guessed = b.t; } // one shell into the place it vanished from, now and then
  if (!useMark && !A.canPierce && !lob && A.state === 'flank' && d > 60 && u.st.pen < 130 && b.t - A.guessed < 9) return; // no plinking while it works round
  if (!lob && lane(b, u, at, tgt, useMark) !== 'clear') { A.clearT = 0; return; } // (somebody may have driven in front since)
  if (tgt?.player && !useMark && !b.minds.boss[u.team].may(u, d)) return; // enough guns are on you already
  if (fresh && A.laid < 0.65) return;
  if (b.fire(u)) { A.haltT = 0; if (you) A.warned = b.t + 25; A.fired++; if (u.reload > 2.6 && A.spot?.hide && u.kind !== 'eel') { A.tuck = true; A.think = 0; } if (!A.canPierce) A.guessed = b.t; g.land = Math.min(3, d / Math.max(90, b.shellSpeed(u)) + 0.5); b.afterShot(u, me); }
}
