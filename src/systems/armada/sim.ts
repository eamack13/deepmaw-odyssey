// The Grey Armada's battle, as rules without a picture: steering by orders, salvos that land seconds later, torpedoes you
// can see coming, fires that need hands, and enemies who put on a good show. The view reads it; bots play it in the tests.

import { mulberry32 } from '../../engine/rng';
import { ARC, SHIPS, rad, wrap, type ShipDef, type ShipType } from './ships';
import { seaY } from './sea';
import { Deck } from './deck';

export type Mode = 'approach' | 'broadside' | 'extend' | 'repair' | 'struck' | 'script';
export interface Ship {
  id: number; type: ShipType; def: ShipDef; side: 0 | 1 | 2; x: number; z: number; h: number; v: number; /** -1 astern, 0 stop, 1 half, 2 full */ order: number; rud: number; /** the rudder as it stands, after easing */ helm: number;
  hull: number; max: number; alive: boolean; /** seconds since it started to go down */ sinkT: number; gunT: number; torpT: number; /** counting down to a salvo that has been given away */ tell: number;
  mode: Mode; modeT: number; nerve: number; mended: boolean; attack: number; /** 0 on the surface .. 1 under */ depth: number; air: number; turn: 1 | -1; name: string; seen: boolean; goal: { x: number; z: number; v?: number } | null; blind: number; turrets: number[]; heat: number;
}
export interface Shell { x0: number; z0: number; x: number; z: number; t: number; T: number; dmg: number; from: number; side: 0 | 1 | 2; salvo: number }
export interface Torpedo { x: number; z: number; h: number; v: number; left: number; dmg: number; side: 0 | 1; salvo: number; from: number }
export interface Charge { x: number; z: number; t: number }
export interface Smoke { x: number; z: number; t: number }
export interface Trouble { kind: 'fire' | 'leak'; /** along the hull, -1..1 */ at: number; hands: boolean; left: number }
export interface Prop { kind: string; x: number; z: number; h: number; t: number; r?: number }
export type Ev =
  | { k: 'salvo'; ship: number; n: number; x: number; z: number } | { k: 'splash'; x: number; z: number; big: boolean } | { k: 'hit'; ship: number; x: number; z: number; dmg: number; close: boolean } | { k: 'sink'; ship: number } | { k: 'strike'; ship: number }
  | { k: 'torps'; ship: number } | { k: 'boom'; x: number; z: number; r: number } | { k: 'charges' } | { k: 'fire' } | { k: 'leak' } | { k: 'mended' } | { k: 'smoke' } | { k: 'horn' } | { k: 'cant'; why: 'bear' | 'load'; turn: 1 | -1 } | { k: 'tell'; ship: number }
  | { k: 'call'; text: string; who?: string } | { k: 'scene'; id: string } | { k: 'goal'; text: string } | { k: 'launch' } | { k: 'landed' } | { k: 'folded' } | { k: 'around' } | { k: 'bomb'; x: number; z: number } | { k: 'flak'; x: number; y: number; z: number } | { k: 'turret'; ship: number; i: number } | { k: 'bell' } | { k: 'won' } | { k: 'lost' };
export interface Cmd {
  order?: 1 | -1; /** right is +1 */ rud: number; /** where the pointer rests on the water */ aim: { x: number; z: number } | null; /** guns follow this ship whatever the pointer does */ lock: number | null;
  fire: boolean; /** 0 by bearing; 1 guns, 2 torpedoes, 3 charges */ weapon: 0 | 1 | 2 | 3; mend: boolean; smoke: boolean; horn: boolean; plane: boolean; signal: boolean;
  fly?: { ctrl: { g: number; roll: number; yaw: number; throttle: number }; guns: boolean; bomb: boolean; flare: boolean };
}
export const idle = (): Cmd => ({ rud: 0, aim: null, lock: null, fire: false, weapon: 0, mend: false, smoke: false, horn: false, plane: false, signal: false });
export type Level = 'calm' | 'easy' | 'normal' | 'hard';
/** difficulty changes how well they aim, how many press at once and how long they think: never hull or damage */
export const LEVELS: Record<Level, { spread: number; attackers: number; every: number; lead: number }> = {
  calm: { spread: 3.2, attackers: 1, every: 1.7, lead: 0.4 }, easy: { spread: 2.4, attackers: 1, every: 1.35, lead: 0.7 }, normal: { spread: 1.7, attackers: 2, every: 1.1, lead: 0.95 }, hard: { spread: 1.25, attackers: 2, every: 0.95, lead: 1 },
};
export const SHELL_V = 130, EDGE = 1150, CLOSE = 400;
export interface Zone { x: number; z: number; /** half width */ r: number; fill: number; T: number; target: number | null; bears: boolean; weapon: 1 | 2 | 3; /** which way to turn to bring it to bear */ turn: 1 | -1; ready: number; far: boolean }
export interface MissionDef { id: string; n: number; name: string; blurb: string; kind: string; mark: string; night?: boolean; fog?: number; swell?: number; setup(b: Battle): void; tick(b: Battle, dt: number): void; marked(b: Battle): boolean; news: string[]; land: Prop[]; plane?: boolean }

export class Battle {
  t = 0; ships: Ship[] = []; me: Ship; shells: Shell[] = []; torps: Torpedo[] = []; charges: Charge[] = []; smokes: Smoke[] = []; troubles: Trouble[] = []; props: Prop[] = []; ev: Ev[] = []; R: () => number;
  over: 'won' | 'lost' | null = null; overT = 0; /** hands not mending */ smokeCd = 0; chargeT = 0; torpT = 0; zone: Zone = { x: 0, z: 0, r: 20, fill: 0, T: 2, target: null, bears: false, weapon: 1, turn: 1, ready: 0, far: false };
  /** the ship can't be sunk below this share of its hull (the first mission) */ floor = 0; hits = 0; shots = 0; taken = 0; sunk = 0; mercies = 0; names: string[] = []; stat: Record<string, number> = {}; step = ''; stepT = 0; goal = ''; private salvo = 1; private hurtBy = new Map<number, number>();
  newsT = 0; newsLog: number[] = []; private newsI = 0; attackers = new Set<number>(); private tokenT = 0; holdFire = false; signal: 'follow' | 'hold' | 'turn' = 'follow'; deck: Deck; fired = false; quiet = 0; fogNow = 0; held = false; lowest = 1; brg = 0;
  constructor(readonly def: MissionDef, readonly level: Level, readonly up: Record<string, number> = {}, seed = 1, readonly bonus: { hands?: number; ink?: number; mend?: number } = {}) {
    this.R = mulberry32(seed * 7919 + def.n * 101); this.me = this.add('bell', 0, 0, -500, 0); this.me.order = 0; this.deck = new Deck(this); this.props.push(...def.land.map((p) => ({ ...p }))); def.setup(this);
  }
  get L() { return LEVELS[this.level]; }
  get crew() { return 12 + (this.bonus.hands ?? 0) - this.troubles.filter((q) => q.hands).length * 3; }
  /** hands away from the guns slow them, a third at most */
  get slow() { return 1 + Math.min(3, this.troubles.filter((q) => q.hands).length) * 0.1; }
  get gunRange() { return SHIPS.bell.guns!.range * (1 + 0.1 * (this.up.barrels ?? 0)); }
  say(text: string, who = 'lookout') { this.ev.push({ k: 'call', text, who }); this.news(); }
  news() { this.newsLog.push(this.t - this.newsT); this.newsT = this.t; }
  go(step: string, goal?: string) { this.step = step; this.stepT = 0; if (goal !== undefined && goal !== this.goal) { this.goal = goal; this.ev.push({ k: 'goal', text: goal }); } }
  add(type: ShipType, side: 0 | 1 | 2, x: number, z: number, h: number, o: Partial<Ship> = {}): Ship {
    const def = SHIPS[type], s: Ship = { id: this.ships.length + 1, type, def, side, x, z, h, v: 0, order: 1, rud: 0, helm: 0, hull: def.hull, max: def.hull, alive: true, sinkT: 0, gunT: 3 + this.R() * 3, torpT: 5 + this.R() * 4, tell: 0, mode: side === 1 ? 'approach' : 'script', modeT: 0, nerve: Math.max(0, Math.min(1, def.nerve + (this.R() - 0.5) * 0.3)), mended: false, attack: 0, depth: type === 'diver' ? 1 : 0, air: 40, turn: this.R() < 0.5 ? 1 : -1, name: def.name, seen: side !== 1, goal: null, blind: 0, turrets: type === 'battleship' ? [200, 200] : [], heat: 0, ...o };
    s.v = s.order === 2 ? def.v : s.order === 1 ? def.v * 0.58 : 0; this.ships.push(s); return s;
  }
  foes() { return this.ships.filter((s) => s.side === 1 && s.alive && s.mode !== 'struck'); }
  ship(id: number | null) { return id == null ? undefined : this.ships.find((s) => s.id === id); }
  dist(a: { x: number; z: number }, b: { x: number; z: number }) { return Math.hypot(a.x - b.x, a.z - b.z); }
  /** degrees off the bow: right is positive */
  bearing(from: Ship, to: { x: number; z: number }) { return -wrap(Math.atan2(to.x - from.x, to.z - from.z) - from.h) * (180 / Math.PI); }
  /** what a lookout would shout */
  shout(p: { x: number; z: number }) { const b = this.bearing(this.me, p), a = Math.round(Math.abs(b) / 10) * 10, W = ['dead ahead', 'ten', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety', 'one hundred', 'one ten', 'one twenty', 'one thirty', 'one forty', 'one fifty', 'one sixty', 'one seventy', 'dead astern'][a / 10]; return a === 0 || a === 180 ? W : `${b > 0 ? 'green' : 'red'} ${W}`; }

  // ---------------------------------------------------------------- the ship under way
  private sail(s: Ship, dt: number) {
    const D = s.def, want = [-4 / 19, 0, 0.58, 1][s.order + 1] * D.v * (s === this.me ? 1 - this.troubles.filter((q) => q.kind === 'leak').length * 0.05 : 1) * (s.goal?.v ?? 1), a = (D.v / D.up) * dt; s.v += Math.max(-a * 1.4, Math.min(a, want - s.v));
    s.helm += (s.rud - s.helm) * (1 - Math.exp(-dt / 0.35)); const f = Math.max(0, Math.min(1, Math.abs(s.v) / (D.v * 0.4))), fast = Math.max(0, (s.v / D.v - 0.58) / 0.42), rate = (Math.PI / (D.turn - (s === this.me ? (this.up.rudder ?? 0) * 0.7 : 0))) * (0.2 + 0.8 * f) * (1 - fast * 0.18) * (s.v < -0.5 ? -0.6 : 1);
    s.h = wrap(s.h - s.helm * rate * dt); s.x += Math.sin(s.h) * s.v * dt; s.z += Math.cos(s.h) * s.v * dt; s.heat = Math.max(0, s.heat - dt);
  }
  private steer(s: Ship, h: number, hard = 2.2) { s.rud = Math.max(-1, Math.min(1, -wrap(h - s.h) * hard)); }
  steerTo(s: Ship, x: number, z: number) { this.steer(s, Math.atan2(x - s.x, z - s.z)); }

  // ---------------------------------------------------------------- the player's aim: the game does the sum, the captain picks the moment
  /** which weapon a bearing means */
  weaponFor(b: number): 1 | 2 | 3 { const a = Math.abs(b); return a < ARC.guns[0] ? 2 : a > ARC.guns[1] ? 3 : 1; }
  private aim(c: Cmd, dt: number) {
    const me = this.me, Z = this.zone, foes = this.foes().filter((s) => s.depth < 0.5 && (s.seen || this.dist(s, me) < 1300)); let T = this.ship(c.lock); if (T && (!T.alive || T.side !== 1 || T.mode === 'struck' || T.depth > 0.5)) T = undefined;
    const pt = c.aim ?? (T ? { x: T.x, z: T.z } : { x: me.x + Math.sin(me.h - Math.PI / 2) * 500, z: me.z + Math.cos(me.h - Math.PI / 2) * 500 });
    if (!T && c.aim) { let best = 9; const pb = this.bearing(me, pt), pd = this.dist(me, pt); for (const s of foes) { const sd = this.dist(me, s), wide = Math.max(5, (Math.atan2(s.def.len * 0.6, sd) * 180) / Math.PI), d = Math.abs(wrap(rad(this.bearing(me, s) - pb))) * (180 / Math.PI); if (d < wide + 3 && d + Math.abs(sd - pd) / 400 < best) { best = d + Math.abs(sd - pd) / 400; T = s; } } }
    let x = pt.x, z = pt.z, time = Math.max(2, this.dist(me, pt) / SHELL_V); const b0 = this.bearing(me, T ?? pt), w = c.weapon || this.weaponFor(b0);
    if (T) for (let i = 0; i < 4; i++) { const vt = w === 2 ? this.torpV : SHELL_V; x = T.x + Math.sin(T.h) * T.v * time; z = T.z + Math.cos(T.h) * T.v * time; time = Math.max(w === 2 ? 0 : 2, this.dist(me, { x, z }) / vt); }
    const b = this.bearing(me, { x, z }), a = Math.abs(b), arc = w === 1 ? ARC.guns : w === 2 ? ARC.torps : ARC.charges, d = this.dist(me, { x, z }), far = d > (w === 1 ? this.gunRange : w === 2 ? SHIPS.bell.torps!.range : 1e9);
    const bears = w === 3 ? true : a >= arc[0] && a <= arc[1], steady = bears && !far && Z.weapon === w && Z.target === (T?.id ?? null) && (T || Math.hypot(Z.x - x, Z.z - z) < 30 * dt * 60 * 0.4);
    Z.fill = steady ? Math.min(1, Z.fill + dt / 1.2) : bears && !far ? Math.max(0, Z.fill * 0.5) : 0; Z.x = x; Z.z = z; Z.T = time; Z.target = T?.id ?? null; Z.weapon = w; Z.bears = bears; Z.far = far;
    Z.turn = w === 1 ? (a < arc[0] ? (b >= 0 ? -1 : 1) : b >= 0 ? 1 : -1) : b >= 0 ? 1 : -1; Z.r = zoneR(d) * (1.8 - 0.8 * Z.fill);
    Z.ready = w === 1 ? 1 - Math.max(0, me.gunT) / (SHIPS.bell.guns!.every * this.slow) : w === 2 ? 1 - Math.max(0, this.torpT) / SHIPS.bell.torps!.every : 1 - Math.max(0, this.chargeT) / 10;
  }
  get torpV() { return 32 + 5 * (this.up.tubes ?? 0); }
  private shoot() {
    const Z = this.zone, me = this.me; if (Z.weapon !== 3 && (!Z.bears || Z.far)) { this.ev.push({ k: 'cant', why: 'bear', turn: Z.turn }); return; } if (Z.ready < 1) { this.ev.push({ k: 'cant', why: 'load', turn: 1 }); return; }
    this.fired = true; this.quiet = 0; if (Z.weapon === 1) { me.gunT = SHIPS.bell.guns!.every * this.slow; this.salvoAt(me, Z.x, Z.z, Z.r, SHIPS.bell.guns!.n, SHIPS.bell.guns!.dmg, Z.T); Z.fill = 0.35; }
    else if (Z.weapon === 2) { this.torpT = SHIPS.bell.torps!.every; this.fan(me, Math.atan2(Z.x - me.x, Z.z - me.z), 4, rad(2.6), SHIPS.bell.torps!.dmg, this.torpV, SHIPS.bell.torps!.range); }
    else { this.chargeT = 10; for (let i = 0; i < 3; i++) { const a = me.h + Math.PI + (i - 1) * 0.6; this.charges.push({ x: me.x + Math.sin(a) * (34 + i % 2 * 8), z: me.z + Math.cos(a) * (34 + i % 2 * 8), t: 2 + i * 0.25 }); } this.ev.push({ k: 'charges' }); }
  }
  private salvoAt(s: Ship, x: number, z: number, r: number, n: number, dmg: number, T: number) {
    const id = this.salvo++, a0 = Math.atan2(x - s.x, z - s.z); for (let i = 0; i < n; i++) { const a = this.R() * 6.283, q = Math.sqrt(this.R()), u = Math.cos(a) * q * r * 1.15, w = Math.sin(a) * q * r * 0.85, along = ((i % 3) - 1) * s.def.len * 0.28; this.shells.push({ x0: s.x + Math.sin(s.h) * along, z0: s.z + Math.cos(s.h) * along, x: x + Math.sin(a0) * u + Math.cos(a0) * w, z: z + Math.cos(a0) * u - Math.sin(a0) * w, t: -i * 0.07, T, dmg, from: s.id, side: s.side, salvo: id }); }
    this.ev.push({ k: 'salvo', ship: s.id, n, x, z }); if (s === this.me) this.shots += n;
  }
  private fan(s: Ship, h: number, n: number, gap: number, dmg: number, v: number, range: number) { const id = this.salvo++; for (let i = 0; i < n; i++) { const a = h + (i - (n - 1) / 2) * gap; this.torps.push({ x: s.x + Math.sin(a) * (s.def.len / 2 + 4), z: s.z + Math.cos(a) * (s.def.len / 2 + 4), h: a, v, left: range, dmg, side: s.side === 0 ? 0 : 1, salvo: id, from: s.id }); } this.ev.push({ k: 'torps', ship: s.id }); }

  // ---------------------------------------------------------------- harm
  /** is this point on the hull (plus a margin)? */
  private on(s: Ship, x: number, z: number, m: number) { const dx = x - s.x, dz = z - s.z, a = dx * Math.sin(s.h) + dz * Math.cos(s.h), b = dx * Math.cos(s.h) - dz * Math.sin(s.h); return Math.abs(a) < s.def.len / 2 + m * 0.4 && Math.abs(b) < s.def.beam / 2 + m; }
  harm(s: Ship, dmg: number, x: number, z: number, salvo: number, by: number) {
    if (!s.alive || s.type === 'ghost') return; if (s === this.me) { // no single salvo takes more than 35% of her hull
      const had = this.hurtBy.get(salvo) ?? 0; dmg = Math.min(dmg, Math.max(0, s.max * 0.34 - had)); this.hurtBy.set(salvo, had + dmg); if (s.hull - dmg < s.max * this.floor) dmg = Math.max(0, s.hull - s.max * this.floor); this.taken += dmg;
      if (dmg > 0 && this.troubles.length < 3 && this.R() < 0.09 + dmg / 1100) { const kind = this.R() < 0.55 ? 'fire' : 'leak'; this.troubles.push({ kind, at: this.R() * 1.6 - 0.8, hands: false, left: 8 * (1 - 0.15 * (this.up.hands ?? 0)) * (1 - (this.bonus.mend ?? 0)) }); this.ev.push({ k: kind }); this.stat[kind] = (this.stat[kind] ?? 0) + 1; }
    }
    s.hull -= dmg; s.heat = 1.2; if (s === this.me) this.lowest = Math.min(this.lowest, s.hull / s.max); const from = this.ship(by); if (dmg > 0) this.ev.push({ k: 'hit', ship: s.id, x, z, dmg, close: !!from && this.dist(from, s) < CLOSE });
    if (s.hull <= 0) { if (s === this.me) { s.hull = 0; s.alive = false; this.over = 'lost'; this.ev.push({ k: 'lost' }); return; } if (s.type === 'flagship') { s.hull = 1; return; } s.hull = 0; s.alive = false; s.sinkT = 0; this.ev.push({ k: 'sink', ship: s.id }); this.news(); if (s.side === 1 && s.type !== 'hulk') { this.sunk++; } this.attackers.delete(s.id); }
    else if (s.side === 1 && s.type !== 'hulk' && s.type !== 'flagship' && s.hull < s.max * 0.25 && s.nerve < 0.4 && s.mode !== 'struck') { s.mode = 'struck'; s.modeT = 0; this.attackers.delete(s.id); this.ev.push({ k: 'strike', ship: s.id }); this.say('They’ve struck their pennant. They’re done, Captain.'); }
  }
  private shot(dt: number) {
    for (const q of this.shells) { q.t += dt; if (q.t < q.T) continue; let hit = false; for (const s of this.ships) if (s.alive && s.side !== q.side && s.side !== 2 && s.depth < 0.6 && (s.mode !== 'struck' || q.from === this.me.id) && this.on(s, q.x, q.z, 5.5)) { const from = this.ship(q.from), near = !!from && Math.hypot(q.x0 - q.x, q.z0 - q.z) < CLOSE; if (q.from === this.me.id) { this.hits++; if (s.mode === 'struck') this.stat.cruel = 1; } this.harm(s, q.dmg * (near && q.from === this.me.id ? 1.5 : 1), q.x, q.z, q.salvo, q.from); hit = true; break; } if (!hit) this.ev.push({ k: 'splash', x: q.x, z: q.z, big: q.dmg > 60 }); }
    this.shells = this.shells.filter((q) => q.t < q.T);
    for (const q of this.torps) { const d = q.v * dt; q.x += Math.sin(q.h) * d; q.z += Math.cos(q.h) * d; q.left -= d; for (const s of this.ships) if (s.alive && s.side !== 2 && s.depth < 0.6 && (q.side === 1 ? s.side === 0 : s.side === 1) && this.on(s, q.x, q.z, 1.5)) { q.left = -1; this.ev.push({ k: 'boom', x: q.x, z: q.z, r: 12 }); if (s !== this.me || !this.hurtBy.get(q.salvo)) this.harm(s, q.dmg * (s.type === 'supply' ? 0.5 : 1), q.x, q.z, q.salvo, q.from); break; } for (const p of this.props) if (p.kind === 'mine' && p.t >= 0 && this.dist(p, q) < 6) { this.pop(p); q.left = -1; } }
    this.torps = this.torps.filter((q) => q.left > 0);
    for (const q of this.charges) { q.t -= dt; if (q.t <= 0) { this.ev.push({ k: 'boom', x: q.x, z: q.z, r: 22 }); for (const s of this.ships) if (s.alive && s.side === 1) { const d = this.dist(s, q); if (d < 22 + s.def.len * 0.25) this.harm(s, 300 * (s.depth > 0.5 ? 1 : 0.5), s.x, s.z, 0, this.me.id); if (s.type === 'diver' && s.depth > 0.5 && d < 90) s.air -= 9; } } } this.charges = this.charges.filter((q) => q.t > 0);
    for (const p of this.props) if (p.kind === 'mine' && p.t >= 0) for (const s of this.ships) if (s.alive && s.side !== 2 && this.on(s, p.x, p.z, 3)) { this.pop(p); this.harm(s, 120, p.x, p.z, this.salvo++, 0); break; }
  }
  private pop(p: Prop) { p.t = -1; this.ev.push({ k: 'boom', x: p.x, z: p.z, r: 14 }); }

  // ---------------------------------------------------------------- the enemy: a good show, not a perfect gunner
  private think(s: Ship, dt: number) {
    const D = s.def; s.modeT += dt; s.gunT -= dt; s.torpT -= dt; s.blind = Math.max(0, s.blind - dt); if (s.mode === 'struck') { s.order = s.modeT > 6 ? 1 : 0; this.steer(s, Math.atan2(s.x - this.me.x, s.z - this.me.z), 1); if (s.modeT > 45 || (s.modeT > 12 && this.dist(s, this.me) > 1000)) { s.alive = false; s.sinkT = -1; this.mercies++; } return; }
    if (s.mode === 'script') { if (s.goal) { const d = this.dist(s, s.goal); this.steerTo(s, s.goal.x, s.goal.z); s.order = d < 20 ? 0 : 2; } return; }
    const T = this.prey(s), d = this.dist(s, T), go = (m: Mode) => { if (s.mode !== m) { s.mode = m; s.modeT = 0; if (m === 'broadside') s.turn = wrap(Math.atan2(s.x - T.x, s.z - T.z) - T.h) > 0 ? 1 : -1; } }, may = this.attackers.has(s.id) || T !== this.me, st = D.station * (may ? 1 : 1.45);
    if (s.hull < s.max * 0.4 && !s.mended && s.type !== 'flagship' && s.mode !== 'repair' && s.nerve < 0.75) go('repair');
    let h = s.h; s.order = 2;
    if (s.mode === 'repair') { h = Math.atan2(s.x - T.x, s.z - T.z); if (s.modeT > 16) { s.hull = Math.min(s.max, s.hull + s.max * 0.15); s.mended = true; go('approach'); } }
    else if (s.mode === 'approach') { h = Math.atan2(T.x + Math.sin(T.h) * T.v * 6 - s.x, T.z + Math.cos(T.h) * T.v * 6 - s.z); if (d < st * 1.15) go('broadside'); }
    else if (s.mode === 'broadside') { // sail alongside: hold the range, keep pace, look good doing it
      const out = Math.atan2(s.x - T.x, s.z - T.z), along = Math.abs(wrap(out + Math.PI / 2 - T.h)) < Math.PI / 2 ? out + Math.PI / 2 : out - Math.PI / 2, err = Math.max(-1, Math.min(1, (d - st) / (st * 0.45))); h = along - wrap(along - out) * err * 0.62; if (err > 0) h = along + wrap(out + Math.PI - along) * err * 0.62;
      s.order = Math.abs(d - st) < 60 && T.v < D.v * 0.7 ? 1 : 2; if (D.torps && s.torpT > D.torps.every - 2) go('extend'); if (d > st * 1.8) go('approach'); if (s.modeT > 26 && D.guns && s.type !== 'flagship') go('extend');
    } else { h = Math.atan2(s.x - T.x, s.z - T.z) + s.turn * 0.7; if (s.modeT > 9 || d > st * 1.7) go('approach'); }
    for (const o of this.ships) if (o !== s && o.alive) { const q = this.dist(o, s), lim = (o.def.len + D.len) * 0.75 + 12; if (q < lim) h = Math.atan2(s.x - o.x, s.z - o.z) + 0.5 * s.turn; } // give way
    if (Math.hypot(s.x, s.z) > EDGE * 1.1) h = Math.atan2(-s.x, -s.z); this.steer(s, h);
    if (s.type === 'diver') { s.depth += ((s.air > 0 ? 1 : 0) - s.depth) * Math.min(1, dt * 0.6); if (s.air > 0) { s.air -= dt; if (s.air <= 0) { this.say(`Submarine surfacing, ${this.shout(s)}!`); s.modeT = 0; } } else { s.air -= dt; if (s.air < -15 && this.dist(s, this.me) > 60) s.air = 40; } s.order = s.depth > 0.5 ? 2 : 1; }
    if (!may) { s.tell = 0; return; } const hid = this.smokes.some((q) => this.dist(q, T) < 75) || this.smokes.some((q) => this.dist(q, s) < 75) ? 3 : 1;
    if (D.guns && s.blind <= 0) { const b = Math.abs(this.bearing(s, T)), alive = s.turrets.length ? s.turrets.filter((q) => q > 0).length / s.turrets.length : 1;
      if (s.tell > 0) { s.tell -= dt; if (s.tell <= 0 && alive > 0) { const time = Math.max(1.6, d / SHELL_V), k = this.L.lead, x = T.x + Math.sin(T.h) * T.v * time * k, z = T.z + Math.cos(T.h) * T.v * time * k, far = 1 + Math.max(0, d - CLOSE) / 500, wide = T === this.me ? 1 : 1.9; this.salvoAt(s, x, z, zoneR(d) * this.L.spread * far * hid * wide * (1 + Math.max(0, 14 - this.t) * 0.12), Math.max(1, Math.round(D.guns.n * alive)), D.guns.dmg, time); s.gunT = D.guns.every * this.L.every * (0.9 + this.R() * 0.25); } }
      else if (s.gunT <= 0 && d < D.guns.range && b > 25 && b < 155) { s.tell = D.guns.tell; this.ev.push({ k: 'tell', ship: s.id }); if (s.type === 'battleship' || s.type === 'flagship') this.say('Her turrets are turning!'); } }
    if (D.torps && s.torpT <= 0 && s.depth < 1.1 && d < 640 && d > 175 && (s.type !== 'diver' || Math.abs(this.bearing(s, T)) < 60)) { const v = 32, time = d / v, a = Math.atan2(T.x + Math.sin(T.h) * T.v * time * this.L.lead - s.x, T.z + Math.cos(T.h) * T.v * time * this.L.lead - s.z); this.fan(s, a, D.torps.n, Math.max(rad(7), 74 / d), D.torps.dmg, v, D.torps.range); s.torpT = D.torps.every * this.L.every * (0.9 + this.R() * 0.3); if (T === this.me) this.say(`Torpedoes, ${this.shout(s)}! Turn toward them!`); }
  }
  /** whom an enemy goes for: supply boats first if it was sent for them, else whoever is nearest, a little fonder of you */
  private prey(s: Ship): Ship { let best = this.me, bd = this.dist(s, this.me) * (this.stat.convoy ? 1.5 : 0.8); for (const o of this.ships) if (o.side === 0 && o !== this.me && o.alive && (o.type === 'supply' || o.type === 'ally')) { const d = this.dist(s, o); if (d < bd) { bd = d; best = o; } } return best; }
  private ally(s: Ship, dt: number) {
    s.gunT -= dt; const me = this.me, i = this.ships.filter((o) => o.type === 'ally').indexOf(s); if (this.signal === 'hold') s.order = 0; else if (this.signal === 'turn') { this.steer(s, me.h + Math.PI / 2 * (this.stat.turnTo ?? 1)); s.order = 1; }
    else { const k = (i + 1) * 95, x = me.x - Math.sin(me.h) * k, z = me.z - Math.cos(me.h) * k, d = this.dist(s, { x, z }); if (d > 45) this.steerTo(s, x + Math.sin(me.h) * 60, z + Math.cos(me.h) * 60); else this.steer(s, me.h); s.order = d > 60 ? 2 : me.order > 1 ? 2 : Math.max(0, me.order); }
    for (const o of this.ships) if (o !== s && o.alive && this.dist(o, s) < (o.def.len + s.def.len) * 0.62) this.steer(s, Math.atan2(s.x - o.x, s.z - o.z)); // give way
    if (s.gunT > 0) return; let T: Ship | null = null, bd = s.def.guns!.range; for (const o of this.foes()) { const d = this.dist(s, o), b = Math.abs(this.bearing(s, o)); if (d < bd && b > 30 && b < 150 && o.depth < 0.5) { bd = d; T = o; } } if (!T) return; const time = Math.max(2, bd / SHELL_V); this.salvoAt(s, T.x + Math.sin(T.h) * T.v * time, T.z + Math.cos(T.h) * T.v * time, zoneR(bd) * 1.7, s.def.guns!.n, s.def.guns!.dmg, time); s.gunT = s.def.guns!.every;
  }
  /** at most two press the attack at once; the rest circle and wait their turn */
  private turns(dt: number) {
    this.tokenT -= dt; if (this.tokenT > 0) return; this.tokenT = 1; const F = this.foes().filter((s) => s.mode !== 'script'); for (const id of [...this.attackers]) { const s = this.ship(id); if (!s || !s.alive || s.mode === 'struck' || s.mode === 'repair') { this.attackers.delete(id); continue; } s.attack++; if (s.attack > 24 && F.length > this.L.attackers && s.tell <= 0) { s.attack = -10; this.attackers.delete(id); } }
    for (const s of F) if (!this.attackers.has(s.id) && s.attack < 0) s.attack++; const want = F.filter((s) => !this.attackers.has(s.id) && s.attack >= 0 && s.mode !== 'repair').sort((a, b) => this.dist(a, this.me) - this.dist(b, this.me)); while (this.attackers.size < this.L.attackers && want.length) { const s = want.shift()!; s.attack = 0; this.attackers.add(s.id); }
  }

  // ---------------------------------------------------------------- one step
  update(dt: number, c: Cmd) {
    this.t += dt; this.stepT += dt; if (this.over) this.overT += dt; const me = this.me; this.quiet += dt; me.gunT -= dt; this.torpT -= dt; this.chargeT -= dt; this.smokeCd -= dt;
    const flying = this.deck.flying; if (me.alive && !this.held) { if (c.order) me.order = Math.max(-1, Math.min(2, me.order + c.order)); me.rud = flying ? this.autopilot() : c.rud; } if (!me.alive) { me.order = 0; me.rud *= 0.98; me.sinkT += dt; }
    if (me.alive && Math.hypot(me.x, me.z) > EDGE) { const back = Math.atan2(-me.x, -me.z), off = wrap(back - me.h); if (Math.abs(off) > 0.7) { me.rud = Math.max(-1, Math.min(1, me.rud * 0.3 - Math.sign(off) * 0.85)); if (!this.stat.edge || this.t - this.stat.edge > 25) { this.stat.edge = this.t; this.say('Not that way, helmsman. The current is against us.', 'ilse'); } } }
    for (const s of this.ships) { if (!s.alive) { if (s !== me && s.sinkT >= 0) s.sinkT += dt; continue; } if (s.side === 1 && !this.over) this.think(s, dt); else if (s.type === 'ally' && !this.over) this.ally(s, dt); else if (s !== me && s.goal) { this.steerTo(s, s.goal.x, s.goal.z); s.order = this.dist(s, s.goal) < 14 ? 0 : 2; } this.sail(s, dt); }
    for (let i = 0; i < this.ships.length; i++) for (let j = i + 1; j < this.ships.length; j++) { const a = this.ships[i], b = this.ships[j]; if (!a.alive || !b.alive || a.type === 'ghost' || b.type === 'ghost' || Math.abs(a.depth - b.depth) > 0.6) continue; const d = this.dist(a, b), lim = (a.def.len + b.def.len) * 0.24 + (a.def.beam + b.def.beam) * 0.4; if (d < lim && d > 0.1) { const p = (lim - d) * 0.5, x = (a.x - b.x) / d, z = (a.z - b.z) / d, ma = b.max / (a.max + b.max); a.x += x * p * 2 * ma; a.z += z * p * 2 * ma; b.x -= x * p * 2 * (1 - ma); b.z -= z * p * 2 * (1 - ma); a.v *= 0.99; b.v *= 0.99; } }
    if (me.alive && !this.over) {
      if (!flying) { this.aim(c, dt); if (c.fire && !this.held) this.shoot(); } else this.gunnery(dt);
      if (c.mend) { const q = this.troubles.find((p) => !p.hands); if (q) q.hands = true; } for (const q of this.troubles) { me.hull -= (me.hull > me.max * Math.max(0.12, this.floor) ? (q.kind === 'fire' ? 4 : 3) : 0) * dt; if (q.hands) { q.left -= dt; if (q.left <= 0) this.ev.push({ k: 'mended' }); } } this.troubles = this.troubles.filter((q) => q.left > 0);
      if (c.smoke && this.smokeCd <= 0) { this.smokeCd = 60; for (let i = 0; i < 4; i++) this.smokes.push({ x: me.x - Math.sin(me.h) * i * 26, z: me.z - Math.cos(me.h) * i * 26, t: 0 }); this.ev.push({ k: 'smoke' }); } if (c.horn) this.ev.push({ k: 'horn' });
      if (c.signal) { this.signal = this.signal === 'follow' ? 'turn' : this.signal === 'turn' ? 'hold' : 'follow'; if (this.signal === 'turn') { const F = this.foes()[0]; this.stat.turnTo = F && this.bearing(me, F) > 0 ? 1 : -1; } }
    }
    for (const q of this.smokes) q.t += dt; this.smokes = this.smokes.filter((q) => q.t < 24); this.shot(dt); this.turns(dt); this.deck.update(dt, c);
    for (const s of this.foes()) if (!s.seen && s.depth < 0.5 && this.dist(s, me) < 1500) { s.seen = true; this.say(`${s.type === 'battleship' ? 'Battleship' : s.type === 'flagship' ? 'Captain. Look' : 'Smoke'}, ${this.shout(s)}!`); }
    for (const p of this.props) if (p.t >= 0) p.t += dt; if (!this.over) { this.def.tick(this, dt); if (this.t - this.newsT > 40) this.nextNews(); }
  }
  /** something comes over the horizon before anyone can be bored */
  private nextNews() { const L = this.def.news, k = L[this.newsI++ % L.length], me = this.me, a = me.h + (this.R() - 0.5) * 1.1, d = 230 + this.R() * 120; const p: Prop = { kind: k, x: me.x + Math.sin(a) * d, z: me.z + Math.cos(a) * d, h: this.R() * 6.28, t: 0 }; this.props.push(p); this.say(NEWS[k] ? `${NEWS[k]}, ${this.shout(p)}.` : `Something, ${this.shout(p)}.`); }
  /** the ship while you fly: a slow circle around where you left her, guns at half pace */
  private autopilot() { const me = this.me, F = this.foes().sort((a, b) => this.dist(a, me) - this.dist(b, me))[0]; me.order = 1; if (this.deck.landing) return 0; if (Math.hypot(me.x, me.z) > EDGE * 0.85) return Math.max(-1, Math.min(1, -wrap(Math.atan2(-me.x, -me.z) - me.h) * 2)); if (!F) return 0; const b = this.bearing(me, F); return Math.abs(b) < 60 ? -Math.sign(b) * 0.5 : Math.abs(b) > 120 ? Math.sign(b) * 0.5 : 0; }
  private gunnery(_dt: number) { const me = this.me; if (me.gunT > 0 || this.holdFire) return; let T: Ship | null = null, bd = 800; for (const s of this.foes()) { const d = this.dist(s, me), b = Math.abs(this.bearing(me, s)); if (d < bd && b > 35 && b < 145 && s.depth < 0.5 && s.type !== 'battleship') { bd = d; T = s; } } if (!T) return; const time = Math.max(2, bd / SHELL_V); this.salvoAt(me, T.x + Math.sin(T.h) * T.v * time, T.z + Math.cos(T.h) * T.v * time, zoneR(bd) * 1.5, 6, 40, time); me.gunT = 12; }
  win() { if (this.over) return; this.over = 'won'; this.ev.push({ k: 'won' }); }
  height(x: number, z: number) { return seaY(x, z, this.t, this.def.swell ?? 1); }
}
/** half the width of the splash zone at this distance: 26 m across at 300 m, 60 m at 1,200 */
export const zoneR = (d: number) => 13 + (17 * Math.max(0, Math.min(1, (d - 300) / 900)));
const NEWS: Record<string, string> = { sail: 'A sail', whale: 'A whale’s back', bellbuoy: 'Bell buoy', piano: 'There’s a… there’s a piano', chairs: 'Chairs. Forty-one of them, floating', gulls: 'Gulls, and nothing under them', door: 'A door, standing up in the water', boat: 'An empty rowing boat' };
