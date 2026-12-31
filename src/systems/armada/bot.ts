// A plain captain: turns the guns to bear, fires when the mark is full, combs torpedoes, mends, flies badly but honestly.
// Used by the tests to prove every mission can be won by somebody who isn't clever.
import * as THREE from 'three';
import { flyTo } from '../../realms/armada/own/irontide-war-plane';
import { homeward } from './deck';
import { idle, type Battle, type Cmd, type Ship } from './sim';
import { wrap } from './ships';

export class Bot {
  private wait = 0; private want = 1; private side = 1; flyT = 0;
  constructor(readonly style: { range: number; wobble?: number } = { range: 380 }) {}
  step(b: Battle, dt: number): Cmd {
    const c = idle(), me = b.me; this.wait -= dt; const order = (n: number) => { if (me.order !== n && this.wait <= 0) { c.order = me.order < n ? 1 : -1; this.wait = 0.4; } }, to = (x: number, z: number) => { c.rud = Math.max(-1, Math.min(1, -wrap(Math.atan2(x - me.x, z - me.z) - me.h) * 2)); };
    if (b.troubles.some((q) => !q.hands)) c.mend = true; if (b.deck.flying) return this.fly(b, c, dt);
    const inc = b.torps.filter((q) => q.side === 1 && b.dist(q, me) < 420 && Math.abs(wrap(Math.atan2(me.x - q.x, me.z - q.z) - q.h)) < 0.35).sort((p, q) => b.dist(p, me) - b.dist(q, me))[0]; if (inc && b.smokeCd <= 0) c.smoke = true;
    if (b.def.id === 'first_watch' && (b.step === 'ahead' || b.step === 'gap')) { order(1); to(60, b.me.z > -300 ? 200 : -258); return c; }
    if (b.def.plane && (b.step === 'fly' || b.step === 'bomb')) { c.plane = b.deck.cd <= 0 && b.deck.ink > 45 && b.t > 3; }
    if (b.def.id === 'lanterns' && (b.step === 'join' || b.step === 'keep')) { const a = b.stat.a - 3 * 0.19 + (b.stat.d > 150 ? 0.32 : 0.09), d = b.stat.d; order(d > 45 ? 2 : 1); to(Math.sin(a) * 620, Math.cos(a) * 620); return c; }
    if (b.step === 'course') { const L = b.props.filter((p) => p.kind === 'lampbuoy')[b.stat.at ?? 0]; order(2); if (L) to(L.x, L.z); }
    if (b.step === 'light') { const d = Math.hypot(b.stat.lx - me.x, b.stat.lz - me.z); order(d > 130 ? 2 : d > 24 ? 1 : 0); to(b.stat.lx, b.stat.lz); return c; }
    const F = b.foes().filter((s) => s.type !== 'hulk' || true), T: Ship | undefined = F.filter((s) => s.depth < 0.5).sort((p, q) => b.dist(p, me) - b.dist(q, me))[0] ?? F[0];
    if (inc) { order(2); to(inc.x, inc.z); if (T) this.shoot(b, c, T); return c; }
    if (!T) { if (b.stat.convoy) { const L = b.ships.filter((s) => s.type === 'supply' && s.alive)[0]; if (L) { order(1); to(L.x + 90, L.z + 60); } } else if (b.step !== 'course') { order(b.step === 'hold' ? 0 : 1); to(0, 0); } return c; }
    const d = b.dist(T, me); if (T.depth > 0.5) { order(2); to(T.x + Math.sin(T.h) * T.v * 3, T.z + Math.cos(T.h) * T.v * 3); if (d < 52) { c.weapon = 3; c.fire = b.chargeT <= 0; } return c; }
    if (b.step === 'course') { this.shoot(b, c, T); return c; }
    // hold the range with the target abeam
    const br = b.bearing(me, T); if (Math.abs(br) > 15) this.side = Math.sign(br); const R = T.type === 'flagship' ? this.style.range * 0.9 : this.style.range, off = d > R * 2.2 ? 0.35 : d > R * 1.25 ? 0.95 : d < R * 0.7 ? 2.0 : 1.5; this.want = d > R * 1.3 ? 2 : 1; order(this.want);
    c.rud = Math.max(-1, Math.min(1, -wrap(Math.atan2(T.x - me.x, T.z - me.z) + this.side * off - me.h) * 2)); this.shoot(b, c, T); return c;
  }
  private shoot(b: Battle, c: Cmd, T: Ship) { c.lock = T.id; const a = Math.abs(b.bearing(b.me, T)); if (a < 35 && b.dist(b.me, T) > 620) c.weapon = 1; const Z = b.zone; if (Z.target === T.id && Z.bears && !Z.far && Z.ready >= 1 && (Z.weapon === 3 ? b.dist(b.me, T) < 60 : Z.fill >= 0.99)) c.fire = true; }
  private fly(b: Battle, c: Cmd, dt: number): Cmd {
    const a = b.deck.plane!; this.flyT += dt; const T = b.ships.find((s) => s.type === 'battleship' && s.alive && s.turrets.some((h) => h > 0) && s.side === 1); if (!T || a.bombs === 0 || b.step === 'land' || b.deck.ink < 14) { c.fly = { ctrl: homeward(b, a, this.style.wobble ?? 0, b.t), guns: false, bomb: false, flare: false }; return c; }
    const i = T.turrets.findIndex((h) => h > 0), al = [0.27, -0.27][i] * T.def.len, tx = T.x + Math.sin(T.h) * al, tz = T.z + Math.cos(T.h) * al, m = b.deck.mark()!, x = tx + Math.sin(T.h) * T.v * m.t, z = tz + Math.cos(T.h) * T.v * m.t, d = Math.hypot(x - a.pos.x, z - a.pos.z), miss = Math.hypot(m.x - x, m.z - z), dir = Math.atan2(x - a.pos.x, z - a.pos.z), on = Math.abs(wrap(dir - Math.atan2(a.vel.x, a.vel.z)));
    const past = d < 260 && on > 0.5, want = new THREE.Vector3(Math.sin(dir), (130 - a.pos.y) / 220, Math.cos(dir)); if (past || this.out > 0) { this.out = past ? 3.2 : this.out - dt; want.copy(a.vel).normalize().setY((140 - a.pos.y) / 200); }
    c.fly = { ctrl: flyTo(a, want.normalize(), 0.85, 3.8), guns: false, bomb: miss < 9, flare: false }; return c;
  }
  private out = 0;
}
/** play a whole mission; what happened, and how long it took */
export function playOut(b: Battle, bot: Bot, most = 600) { const dt = 1 / 30; while (!b.over && b.t < most) { b.update(dt, bot.step(b, dt)); b.ev.length = 0; } return { over: b.over, t: Math.round(b.t), hull: Math.round(b.me.hull), hits: b.hits, shots: b.shots, sunk: b.sunk, step: b.step }; }
