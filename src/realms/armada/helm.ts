// The captain's hands: orders, rudder, eyes and guns by keys and pointer, and the stick of the paper plane. Everything works
// with the keys alone, or with the keys and a pointer that is never dragged.
import * as THREE from 'three';
import type { DeepAPI } from '../deep/types';
import { idle, type Battle, type Cmd } from '../../systems/armada/sim';
import { wrap } from '../../systems/armada/ships';
import { PilotAssist, flyTo } from './own/irontide-war-plane';
import type { SeaView } from './view';

const cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), rad = Math.PI / 180;
export class Helm {
  lock: number | null = null; /** the pointer is doing the aiming (it moved more recently than Tab was pressed) */ pointing = true; private lx = -1; private ly = -1; private wasH: number | null = null; throttle = 0.9; private assist = new PilotAssist(); weapon: 0 | 1 | 2 | 3 = 0; private wasFlying = false; private swing: number | null = null;
  /** no drifting of the view at the edges of the screen: arrows only */ calm = false; flyMouse = false; aimAt: { x: number; z: number } | null = null; used = new Set<string>(); private bombT = 0;
  constructor(private D: DeepAPI, private b: Battle, private v: SeaView) {}
  read(dt: number): Cmd {
    const { D, b, v } = this, I = D.Input, K = I.keys, P = I.pressed, c = idle(), hit = (k: string) => { const q = !!P[k]; if (q) { P[k] = false; this.used.add(k); } return q; }, on = (a: string, z: string) => (K[a] ? 1 : 0) - (K[z] ? 1 : 0);
    if (this.lx < 0) { this.lx = I.mx; this.ly = I.my; } if (Math.hypot(I.mx - this.lx, I.my - this.ly) > 6) { this.pointing = true; this.lx = I.mx; this.ly = I.my; }
    // the view turns with the ship at six tenths of her rate
    const h = b.me.h; if (this.wasH != null && !b.deck.flying) v.yaw = wrap(v.yaw - 0.4 * wrap(h - this.wasH)); this.wasH = h;
    if (b.deck.flying !== this.wasFlying) { this.wasFlying = b.deck.flying; this.throttle = 1; this.assist = new PilotAssist(); }
    if (hit('KeyQ')) c.plane = true; if (hit('KeyE')) c.mend = true; if (hit('KeyH')) c.horn = true; if (hit('KeyT')) c.signal = true;
    if (b.deck.flying) return this.fly(dt, c, hit, on);
    if (hit('KeyW')) c.order = 1; if (hit('KeyS')) c.order = -1; c.rud = on('KeyD', 'KeyA'); if (c.rud) this.used.add('rudder'); if (hit('KeyV')) c.smoke = true;
    for (const n of [1, 2, 3] as const) if (hit('Digit' + n)) this.weapon = this.weapon === n ? 0 : n;
    // looking round
    const tx = on('ArrowLeft', 'ArrowRight'), ty = on('ArrowUp', 'ArrowDown'); if (tx || ty) { v.yaw = wrap(v.yaw + tx * 1.5 * dt); v.pitch = cl(v.pitch - ty * 0.6 * dt, 0.07, 0.75); this.swing = null; if (!this.pointing) this.lock = null; this.used.add('look'); }
    else if (this.pointing && !this.calm && I.mouseMode && !I.touch) { const e = (I.mx / D.V.w) * 2 - 1, k = Math.max(0, Math.abs(e) - 0.72) / 0.28; if (k > 0 && I.my > 90 && I.my < D.V.h - 130) { v.yaw = wrap(v.yaw - Math.sign(e) * k * 1.15 * dt); this.swing = null; } }
    // Tab: the next ship, near to far; the view swings to it and the guns stay on it
    const F = b.foes().filter((s) => s.depth < 0.5 && b.dist(s, b.me) < 1400).sort((p, q) => b.dist(p, b.me) - b.dist(q, b.me)); if (hit('Tab') && F.length) { const i = F.findIndex((s) => s.id === this.lock); this.lock = F[(i + 1) % F.length].id; this.pointing = false; this.lx = I.mx; this.ly = I.my; }
    const L = b.ship(this.lock); if (L && (!L.alive || L.mode === 'struck' || L.depth > 0.5)) this.lock = this.pointing ? null : F[0]?.id ?? null;
    if (!this.pointing && this.lock != null) { const T = b.ship(this.lock)!; this.swing = wrap(Math.atan2(T.x - b.me.x, T.z - b.me.z) - h); } else if (this.pointing) { this.swing = null; this.lock = null; } if (this.swing != null) v.yaw = wrap(v.yaw + cl(wrap(this.swing - v.yaw), -1.6 * dt, 1.6 * dt));
    if (this.pointing) { this.aimAt = v.water2(I.mx / D.V.w, Math.max(0, I.my / D.V.h)); c.aim = this.aimAt; } else c.lock = this.lock; c.weapon = this.weapon;
    c.fire = hit('Space') || (I.clicks.length > 0 && this.pointing); I.clicks.length = 0; if (c.fire) this.used.add('fire'); return c;
  }
  private fly(dt: number, c: Cmd, hit: (k: string) => boolean, on: (a: string, z: string) => number): Cmd {
    const { D, b, v } = this, I = D.Input, K = I.keys, a = b.deck.plane!; if (K['KeyW']) this.throttle = Math.min(1, this.throttle + dt * 0.7); if (K['KeyS']) this.throttle = Math.max(0.15, this.throttle - dt * 0.7);
    const stick = { pitch: on('ArrowUp', 'ArrowDown'), roll: on('ArrowRight', 'ArrowLeft'), yaw: on('KeyD', 'KeyA') }; let ctrl = this.assist.step(dt, { ...stick, free: !!(K['ShiftLeft'] || K['ShiftRight']) }, a, this.throttle);
    if (this.flyMouse && !stick.pitch && !stick.roll) { const n = v.screen(...(a.pos.clone().addScaledVector(a.forward(), 400).toArray() as [number, number, number])), k = Math.tan((v.cam.fov * rad) / 2) * 2; const dx = (I.mx / D.V.w - n.x) * k * v.cam.aspect, dy = (n.y - I.my / D.V.h) * k, w = a.forward().addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(v.cam.quaternion), Math.abs(dx) < 0.03 ? 0 : dx).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(v.cam.quaternion), Math.abs(dy) < 0.03 ? 0 : dy).normalize(); ctrl = { ...flyTo(a, w, this.throttle, undefined, 1.6), yaw: ctrl.yaw }; }
    const tap = hit('KeyB'); this.bombT = K['KeyB'] ? this.bombT + dt : 0; I.clicks.length = 0;
    c.fly = { ctrl: { ...ctrl, throttle: this.throttle }, guns: !!K['Space'] || (this.flyMouse && I.mdown), bomb: tap || this.bombT > 0.4, flare: hit('KeyV') }; return c;
  }
}
/** what the captain should see drawn on the water: her own mark, where theirs will fall, the light, the bomb's place */
export function markWater(b: Battle, v: SeaView) {
  const M = v.water.marks; let i = 0; const put = (x: number, z: number, r: number, kind: number, k: number, fill = 0) => { if (i >= M.length) return; const m = M[i++]; m.a.set(x, z, r, kind); m.b.set(k, fill, 0, 0); };
  if (b.step === 'light') put(b.stat.lx, b.stat.lz, 78, 3, b.stat.dark ? 0.35 : 1);
  if (!b.over) {
    if (b.deck.flying) { const m = b.deck.mark(); if (m && b.deck.plane!.bombs > 0 && b.deck.plane!.pos.y > 14) put(m.x, m.z, 11, 4, 0.9); }
    else { const Z = b.zone; if (Z.weapon === 1 && !Z.far && (Z.bears || Z.target)) put(Z.x, Z.z, Z.r, 1, (Z.bears ? 0.85 : 0.3) * (Z.ready < 1 ? 0.55 : 1), Z.bears ? Z.fill : 0); else if (Z.weapon === 3) put(b.me.x - Math.sin(b.me.h) * 40, b.me.z - Math.cos(b.me.h) * 40, 30, 1, Z.ready < 1 ? 0.25 : 0.7, Z.ready); }
  }
  const S = new Map<number, { x: number; z: number; n: number; u: number; big: number }>(); for (const q of b.shells) if (q.side === 1 && q.t > 0) { const s = S.get(q.salvo) ?? { x: 0, z: 0, n: 0, u: 0, big: 0 }; s.x += q.x; s.z += q.z; s.n++; s.u = Math.max(s.u, q.t / q.T); s.big = Math.max(s.big, q.dmg); S.set(q.salvo, s); }
  for (const s of S.values()) { const x = s.x / s.n, z = s.z / s.n; if (Math.hypot(x - b.me.x, z - b.me.z) < 420) put(x, z, (s.big > 60 ? 30 : 22) * (1.5 - 0.5 * s.u), 2, 0.25 + 0.6 * s.u); }
  for (const q of b.charges) put(q.x, q.z, 8 + (2 - Math.min(2, q.t)) * 7, 4, 0.4); while (i < M.length) M[i++].a.w = 0;
}
