// The paper plane at sea: off the catapult, sixty seconds of ink, bombs, flak you can see coming, and home onto a moving deck.
// It is Iron Tide's aircraft, flown the same way. It can't be lost: out of ink, it folds itself and comes back.
import * as THREE from 'three';
import { Aircraft, flyTo } from '../../realms/armada/own/irontide-war-plane';
import type { Battle, Cmd, Ship } from './sim';
import { rad, wrap } from './ships';

export interface Bomb { p: THREE.Vector3; v: THREE.Vector3 }
export interface Flak { p: THREE.Vector3; t: number; r: number }
export interface Gull { p: THREE.Vector3; v: THREE.Vector3; hp: number; t: number; mode: 'come' | 'dive' | 'away'; bomb: boolean; seed: number }
export const DECK_Y = 5, CATCH = { w: 9, up: 5, len: 26, min: 25, max: 62, off: 25 }, TURRET_AT = [0.27, -0.27];
export class Deck {
  plane: Aircraft | null = null; ink = 60; bombs: Bomb[] = []; flak: Flak[] = []; gulls: Gull[] = []; cd = 0; landing = false; landings = 0; tries = 0; launches = 0; perfect = false; private flakT = 2; private missed = false; tracers: { a: THREE.Vector3; b: THREE.Vector3; t: number }[] = []; private gun = 0; hurtT = 0;
  constructor(private b: Battle) { this.ink = this.full; }
  get flying() { return !!this.plane; }
  get full() { return 60 + 10 * (this.b.up.paper ?? 0) + (this.b.bonus.ink ?? 0); }
  /** the deck, in the plane's terms: where its stern is, and how the plane stands to it */
  rel(p: THREE.Vector3) { const m = this.b.me, dx = p.x - m.x, dz = p.z - m.z; return { along: dx * Math.sin(m.h) + dz * Math.cos(m.h), side: dx * Math.cos(m.h) - dz * Math.sin(m.h), up: p.y - DECK_Y - this.b.height(m.x, m.z) * 0.7 }; }
  launch() {
    const m = this.b.me; if (this.plane || this.cd > 0 || this.ink < 15) return false; const f = new THREE.Vector3(Math.sin(m.h), 0, Math.cos(m.h)); this.plane = new Aircraft(new THREE.Vector3(m.x, DECK_Y + 5, m.z).addScaledVector(f, m.def.len * 0.4), m.h, 58, 0, { bombs: 4, missiles: 0 });
    this.plane.vel.y = 5; this.plane.throttle = 1; this.landing = false; this.missed = false; this.tries = 0; this.launches++; this.b.ev.push({ k: 'launch' }); return true;
  }
  /** back on deck without a landing: called home, or out of ink */
  fold(why: 'home' | 'ink') { if (!this.plane) return; this.plane = null; this.landing = false; this.cd = why === 'ink' ? 14 : 8; if (why === 'ink') this.ink = Math.min(this.ink, 0); this.b.ev.push({ k: 'folded' }); }
  /** where a bomb let go now would fall */
  mark(): { x: number; z: number; t: number } | null { const a = this.plane; if (!a) return null; const v = a.vel, h = a.pos.y - 3, t = (v.y + Math.sqrt(Math.max(0, v.y * v.y + 2 * 9.81 * h))) / 9.81; return { x: a.pos.x + v.x * t, z: a.pos.z + v.z * t, t }; }
  /** the lantern man on the stern: what he shows you */
  lantern(): 'high' | 'low' | 'left' | 'right' | 'fast' | 'good' { const a = this.plane!; const r = this.rel(a.pos), back = Math.max(0, -r.along - this.b.me.def.len * 0.3), want = 2.5 + back * 0.075; if (Math.abs(r.side) > 6 + back * 0.09) return r.side > 0 ? 'left' : 'right'; if (r.up > want + 5 + back * 0.045) return 'high'; if (r.up < want - 3 - back * 0.035) return 'low'; if (a.speed > 60) return 'fast'; return 'good'; }
  update(dt: number, c: Cmd) {
    const B = this.b, a = this.plane, m = B.me; this.cd = Math.max(0, this.cd - dt); this.hurtT = Math.max(0, this.hurtT - dt); if (c.plane && !B.over && !B.held) { if (a) this.fold('home'); else this.launch(); }
    for (const q of this.tracers) q.t -= dt; this.tracers = this.tracers.filter((q) => q.t > 0); this.air(dt); this.fall(dt);
    if (!a) { if (this.cd <= 0) this.ink = Math.min(this.full, Math.max(0, this.ink) + dt * 4); return; } if (B.over === 'lost') { this.fold('home'); return; }
    this.ink -= dt; const f = c.fly ?? { ctrl: { g: 1, roll: 0, yaw: 0, throttle: 0.8 }, guns: false, bomb: false, flare: false }, ctrl = { ...f.ctrl }, r0 = this.rel(a.pos);
    // coming home: within 320 m of the stern the lantern man helps, more and more, the nearer you are
    this.landing = r0.along < -10 && r0.along > -420 && Math.abs(r0.side) < 130 && r0.up < 110 && Math.abs(wrap(Math.atan2(a.vel.x, a.vel.z) - m.h)) < rad(50) && a.vel.x * Math.sin(m.h) + a.vel.z * Math.cos(m.h) > 0; a.flaps = this.landing && a.speed > 50 ? 0.7 : 0;
    if (this.landing && r0.along > -320) { const T = new THREE.Vector3(m.x, 0, m.z).addScaledVector(new THREE.Vector3(Math.sin(m.h), 0, Math.cos(m.h)), -m.def.len * 0.24 + m.v * 0.6), back = Math.max(20, -r0.along); T.y = DECK_Y + B.height(m.x, m.z) * 0.7 + 2.4; const w = T.sub(a.pos).normalize(), h = flyTo(a, w, ctrl.throttle, 3), k = 0.35 + 0.4 * Math.max(0, Math.min(1, (260 - back) / 200)); ctrl.throttle = Math.min(ctrl.throttle, a.speed > 50 ? 0.1 : a.speed > 43 ? 0.45 : 0.9); // the last of it is flown with you, and slower than you'd like
      ctrl.g += (h.g - ctrl.g) * k; ctrl.roll += (h.roll - ctrl.roll) * k; }
    const st = a.step(dt, ctrl, B.height(a.pos.x, a.pos.z) - 1); a.landed = false; const r = this.rel(a.pos), L = m.def.len;
    if (Math.abs(r.side) < CATCH.w / 2 + 0.5 && r.up > -0.5 && r.up < CATCH.up && r.along > -L * 0.5 - 2 && r.along < -L * 0.5 - 2 + CATCH.len) {
      const off = Math.abs(wrap(Math.atan2(a.vel.x, a.vel.z) - m.h)); if (off < rad(CATCH.off) && a.speed > CATCH.min && a.speed < CATCH.max) { this.plane = null; this.landing = false; this.cd = 5; this.landings++; this.perfect = this.tries === 0; B.ev.push({ k: 'landed' }); B.news(); return; }
    }
    if (r.along > 0 && r.along < 60 && r0.along <= 0 && Math.abs(r.side) < 40 && r.up < 30) { if (!this.missed) { this.tries++; this.missed = true; B.ev.push({ k: 'around' }); if (this.tries >= 3) { this.fold('home'); return; } } } else if (r.along < -150) this.missed = false;
    if (st !== 'ok' || this.ink <= 0) { this.fold('ink'); return; }
    if (Math.hypot(a.pos.x, a.pos.z) > 2600) { this.fold('home'); return; }
    if (f.bomb && a.bombs > 0 && a.bombCd <= 0) { a.bombs--; a.bombCd = 0.35; this.bombs.push({ p: a.pos.clone().add(new THREE.Vector3(0, -1.2, 0)), v: a.vel.clone() }); }
    this.gun -= dt; if (f.guns && this.gun <= 0 && !a.hot) { this.gun = 0.09; a.heat += 0.035; if (a.heat >= 1) a.hot = true; a.gunCd = 0.1; this.strafe(a); }
    // flak: a puff opens where you will be, and a second later it hurts
    this.flakT -= dt; if (this.flakT <= 0) { this.flakT = 1.5 * B.L.every; const S = B.foes().filter((s) => (s.type === 'frigate' || s.type === 'battleship' || s.type === 'flagship') && s.blind <= 0 && Math.hypot(s.x - a.pos.x, s.z - a.pos.z) < 850); if (S.length) { const p = a.pos.clone().addScaledVector(a.vel, 1.05).add(new THREE.Vector3((B.R() - 0.5) * 40, (B.R() - 0.5) * 26, (B.R() - 0.5) * 40)); this.flak.push({ p, t: 1, r: 24 }); B.ev.push({ k: 'flak', x: p.x, y: p.y, z: p.z }); } }
    for (const q of this.flak) { q.t -= dt; if (q.t <= 0 && q.t > -9 && a.pos.distanceTo(q.p) < q.r) { this.ink -= 6; this.hurtT = 0.6; q.t = -10; } } this.flak = this.flak.filter((q) => q.t > -0.4);
  }
  private strafe(a: Aircraft) {
    const f = a.forward(), from = a.pos.clone().addScaledVector(f, 3); let end = 480; const S = this.b;
    for (const g of this.gulls) { const d = g.p.clone().sub(from), t = d.dot(f); if (t > 0 && t < end && d.addScaledVector(f, -t).length() < 5 + t * 0.012) { g.hp -= 12; end = t; break; } }
    if (end === 480 && f.y < 0) { const t = -(from.y - 3) / f.y; if (t < 480) { end = t; const x = from.x + f.x * t, z = from.z + f.z * t; for (const s of S.foes()) if (s.depth < 0.5) { const dx = x - s.x, dz = z - s.z, al = dx * Math.sin(s.h) + dz * Math.cos(s.h), si = dx * Math.cos(s.h) - dz * Math.sin(s.h); if (Math.abs(al) < s.def.len / 2 + 3 && Math.abs(si) < s.def.beam / 2 + 4) { S.harm(s, 7, x, z, 0, 0); if (s.type === 'battleship' || s.type === 'frigate') s.blind = Math.max(s.blind, s.type === 'frigate' ? 6 : 10); break; } } } }
    this.tracers.push({ a: from, b: from.clone().addScaledVector(f, end), t: 0.08 });
  }
  private fall(dt: number) {
    for (const q of this.bombs) { q.v.y -= 9.81 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < 4) this.burst(q); } this.bombs = this.bombs.filter((q) => q.p.y >= 4);
  }
  private burst(q: Bomb) {
    const B = this.b, { x, z } = q.p; B.ev.push({ k: 'bomb', x, z }); for (const s of B.foes()) { const al = (x - s.x) * Math.sin(s.h) + (z - s.z) * Math.cos(s.h), si = (x - s.x) * Math.cos(s.h) - (z - s.z) * Math.sin(s.h), out = Math.max(0, Math.abs(al) - s.def.len / 2) + Math.max(0, Math.abs(si) - s.def.beam / 2); if (out > 14 || s.depth > 0.6) continue;
      B.harm(s, 220 * (1 - out / 20), x, z, 0, B.me.id); s.turrets.forEach((hp, i) => { if (hp > 0 && Math.abs(al - TURRET_AT[i] * s.def.len) < 15 && Math.abs(si) < 15) { s.turrets[i] = Math.max(0, hp - 220); if (!s.turrets[i]) { B.ev.push({ k: 'turret', ship: s.id, i }); B.say(s.turrets.some((h) => h > 0) ? 'One of her turrets is gone!' : 'Both turrets! She’s got nothing left!'); } } }); }
  }
  /** gulls: small aircraft that come for the ship, one at a time, screaming all the way */
  addGull() { const a = this.b.R() * 6.283, m = this.b.me; this.gulls.push({ p: new THREE.Vector3(m.x + Math.sin(a) * 1100, 240, m.z + Math.cos(a) * 1100), v: new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)).multiplyScalar(70), hp: 60, t: 0, mode: 'come', bomb: true, seed: this.b.R() * 10 }); }
  private air(dt: number) {
    const m = this.b.me; for (const g of this.gulls) { g.t += dt; const to = new THREE.Vector3(m.x + Math.sin(m.h) * m.v * 2, 0, m.z + Math.cos(m.h) * m.v * 2).sub(g.p), flat = Math.hypot(to.x, to.z), want = new THREE.Vector3(); const first = this.gulls.find((q) => q.bomb) === g;
      if (g.mode === 'come') { const k = first ? 0 : 1.1; want.set(to.x, 0, to.z).normalize(); if (flat < 420 || !first) want.applyAxisAngle(new THREE.Vector3(0, 1, 0), k); want.y = (240 - g.p.y) / 200; if (first && flat < 330) { g.mode = 'dive'; this.b.say('Aircraft, diving!'); } }
      else if (g.mode === 'dive') { want.copy(to).normalize(); if (g.p.y < 95) { g.mode = 'away'; g.t = 0; if (g.bomb) { g.bomb = false; this.b.shells.push({ x0: g.p.x, z0: g.p.z, x: m.x + (this.b.R() - 0.5) * 30 * this.b.L.spread, z: m.z + (this.b.R() - 0.5) * 30 * this.b.L.spread, t: 0, T: 2, dmg: 160, from: 0, side: 1, salvo: -Math.floor(g.seed * 1e6) }); } } }
      else { want.copy(g.v).normalize(); want.y = 0.4; if (g.t > 9) { g.mode = 'come'; g.t = 0; g.bomb = true; } }
      g.v.lerp(want.normalize().multiplyScalar(70), 1 - Math.exp(-dt * 1.6)); g.p.addScaledVector(g.v, dt); if (g.p.y < 15) g.p.y = 15;
      const d = Math.hypot(g.p.x - m.x, g.p.z - m.z, g.p.y); if (d < 380 && m.alive) g.hp -= dt * 5; // her own small guns
      if (g.hp <= 0) this.b.ev.push({ k: 'boom', x: g.p.x, z: g.p.z, r: 5 }); }
    this.gulls = this.gulls.filter((g) => g.hp > 0);
  }
}
/** what a pilot who knows the way does: used by the lantern man's tests and by the plane when it is called home */
export function homeward(b: Battle, a: Aircraft, wobble = 0, t = 0) {
  const m = b.me, f = new THREE.Vector3(Math.sin(m.h), 0, Math.cos(m.h)), r = b.deck.rel(a.pos), right = new THREE.Vector3(-f.z, 0, f.x), lined = r.along < -60 && Math.abs(r.side) < 60 + -r.along * 0.25 && a.vel.dot(f) > 0; let T: THREE.Vector3, low = false;
  if (lined || (r.along < -10 && Math.abs(r.side) < 20)) { const back = Math.max(0, -r.along - m.def.len * 0.36), ahead = Math.max(0, back - 90); T = new THREE.Vector3(m.x, 0, m.z).addScaledVector(f, -m.def.len * 0.36 - ahead + m.v * 1.2); T.y = DECK_Y + 2.4 + ahead * 0.075; if (back < 60) T.addScaledVector(f, 60); }
  else { // a circuit: out to one side, back past the stern, then turn in
    const s = r.side >= 0 ? 1 : -1, far = r.along < -430; T = new THREE.Vector3(m.x, 60, m.z).addScaledVector(f, far ? -360 : -640).addScaledVector(right, far ? 0 : -s * 230); low = true; }
  T.x += Math.sin(t * 1.3) * wobble; T.y += Math.sin(t * 0.9 + 1) * wobble * 0.35; T.z += Math.cos(t * 1.1) * wobble; const back = -r.along; T.sub(a.pos).normalize(); if (low || back > 180) { const h = Math.atan2(a.vel.x, a.vel.z), w = h + Math.max(-0.6, Math.min(0.6, wrap(Math.atan2(T.x, T.z) - h))); T.set(Math.sin(w), low ? Math.max(-0.1, Math.min(0.3, (60 - a.pos.y) / 120)) : Math.max(a.pos.y < 30 ? 0.02 : -0.16, Math.min(0.3, T.y)), Math.cos(w)); } return flyTo(a, T.normalize(), lined && back < 420 ? (a.speed > 50 ? 0.05 : 0.6) : 0.7, 3.5, 1.4);
}
export type { Ship };
