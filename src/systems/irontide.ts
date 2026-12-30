// Iron Tide's rules (spec 2.8): tanks, armour angles and ricochets, module damage, shells that take time to arrive,
// lanes and capture points, tickets, the paper-plane strike, the campaign and the Workshop. Pure logic on an x/z
// plane (metres), so a bot can play it in unit tests; battleView.ts draws it in 3D.
import { perk } from './account';
import type { GameState } from '../state/gamestate';
import { mulberry32 } from '../engine/rng';

export interface IronState { won: boolean[]; ace: boolean[]; best: number[]; up: Record<string, number>; battles: number; gallow: '' | 'spared' | 'sunk'; arrived: boolean }
export function freshIron(): IronState { return { won: [false, false, false, false, false], ace: [false, false, false, false, false], best: [0, 0, 0, 0, 0], up: { plates: 0, pump: 0, engine: 0 }, battles: 0, gallow: '', arrived: false }; }

export type Kind = 'maus' | 'minnow' | 'crab' | 'eel' | 'octopus' | 'puffer' | 'squid' | 'gallow';
export interface KindDef { name: string; hp: number; spd: number; turn: number; tRate: number; armor: [number, number, number]; dmg: number; range: number; reload: number; shell: number; arc?: boolean; splash?: number; r: number; flak?: number; smoke?: boolean }
/** armour: [front, side, rear] damage reduction */
export const KINDS: Record<Kind, KindDef> = {
  maus: { name: 'the Maus', hp: 1400, spd: 8, turn: 0.8, tRate: 1.0, armor: [0.7, 0.45, 0.25], dmg: 150, range: 160, reload: 2.6, shell: 130, r: 4.2 },
  minnow: { name: 'Minnow tankette', hp: 240, spd: 10, turn: 1.6, tRate: 2, armor: [0.2, 0.1, 0.05], dmg: 35, range: 70, reload: 1.8, shell: 100, r: 2.2 },
  crab: { name: 'Crab light tank', hp: 280, spd: 12, turn: 1.8, tRate: 2.2, armor: [0.25, 0.1, 0.05], dmg: 42, range: 75, reload: 1.6, shell: 95, r: 2.4 },
  gallow: { name: 'Sergeant Gallow’s crab', hp: 900, spd: 10, turn: 1.4, tRate: 1.8, armor: [0.45, 0.25, 0.1], dmg: 70, range: 85, reload: 1.8, shell: 100, r: 3.2 },
  eel: { name: 'Eel tank-destroyer', hp: 430, spd: 7, turn: 0.9, tRate: 0, armor: [0.6, 0.2, 0.1], dmg: 165, range: 150, reload: 4.2, shell: 170, r: 2.8 },
  octopus: { name: 'Octopus artillery', hp: 320, spd: 5, turn: 1, tRate: 1.2, armor: [0.2, 0.15, 0.1], dmg: 130, range: 210, reload: 6, shell: 55, arc: true, splash: 11, r: 2.8 },
  puffer: { name: 'Pufferfish flak', hp: 400, spd: 7, turn: 1.2, tRate: 2.5, armor: [0.35, 0.3, 0.15], dmg: 28, range: 60, reload: 0.9, shell: 110, flak: 110, r: 2.6 },
  squid: { name: 'Squid smoke tank', hp: 300, spd: 9, turn: 1.4, tRate: 1.6, armor: [0.2, 0.15, 0.1], dmg: 40, range: 70, reload: 2, shell: 95, smoke: true, r: 2.5 },
};

export interface BattleDef { i: number; name: string; sub: string; enemies: Kind[]; reinforce: Kind[]; tickets: number; boss?: Kind }
export const BATTLES: BattleDef[] = [
  { i: 0, name: 'The Mud at Kelpford', sub: 'a crab column, and its sergeant', enemies: ['crab', 'crab', 'crab', 'gallow'], reinforce: ['crab', 'crab', 'crab'], tickets: 640, boss: 'gallow' },
  { i: 1, name: 'The Eel Ditch', sub: 'long guns in low places', enemies: ['crab', 'crab', 'eel', 'eel'], reinforce: ['crab', 'eel', 'crab'], tickets: 700 },
  { i: 2, name: 'Octopus Ridge', sub: 'shells from over the hill', enemies: ['crab', 'eel', 'octopus', 'octopus', 'crab'], reinforce: ['crab', 'octopus', 'eel'], tickets: 760 },
  { i: 3, name: 'The Flak Orchard', sub: 'mind your plane', enemies: ['puffer', 'puffer', 'crab', 'eel', 'octopus'], reinforce: ['puffer', 'crab', 'eel'], tickets: 820 },
  { i: 4, name: 'Smoke over Rustwater', sub: 'everything, in the smoke', enemies: ['squid', 'squid', 'eel', 'octopus', 'puffer', 'crab'], reinforce: ['squid', 'crab', 'eel', 'octopus'], tickets: 880 },
];
export const POINTS: [number, number][] = [[-70, 0], [0, 0], [70, 0]];
export const FIELD = 130; // half-size of the battlefield

// ---------------------------------------------------------------- the Workshop
export const WORKSHOP = [
  { id: 'plates', name: 'Riveted Plates', desc: '+8% armour on every face.', max: 5, base: 40 },
  { id: 'pump', name: 'A Bigger Pump', desc: 'Reload 9% faster.', max: 5, base: 50 },
  { id: 'engine', name: 'The Old Engine, Rebuilt', desc: '+10% speed and turning.', max: 5, base: 45 },
];
export function workshopCost(id: string, lvl: number) { const w = WORKSHOP.find((x) => x.id === id)!; return lvl >= w.max ? Infinity : Math.round(w.base * Math.pow(1.7, lvl)); }

// ---------------------------------------------------------------- the simulation
export interface Tank { id: number; team: 0 | 1; kind: Kind; def: KindDef; x: number; z: number; a: number; ta: number; hp: number; maxHp: number; cd: number; lane: number; alive: boolean; tracks: number; jam: number; smokeCd: number; hitT: number; respawn: number; player?: boolean; fire?: { x: number; z: number } }
export interface Shell { x: number; z: number; y: number; vx: number; vz: number; vy: number; team: 0 | 1; dmg: number; arc: boolean; splash: number; t: number; from: number; top?: boolean; flak?: boolean }
export interface Smoke { x: number; z: number; r: number; t: number }
export interface Ev { kind: 'hit' | 'ricochet' | 'kill' | 'boom' | 'fire' | 'module' | 'cap' | 'plane-hit' | 'plane-down'; x: number; z: number; text?: string; team?: number; t: number }

export interface Plane { x: number; z: number; a: number; hp: number; t: number; bombs: number; bombCd: number }
export const PLANE_TIME = 14, PLANE_CD = 40;

export class Battle {
  readonly def: BattleDef;
  tanks: Tank[] = [];
  shells: Shell[] = [];
  smokes: Smoke[] = [];
  events: Ev[] = [];
  caps = [0, 0, 0]; // -1 (ours) .. 1 (theirs)
  tickets: [number, number];
  t = 0;
  state: 'play' | 'won' | 'lost' = 'play';
  lives = 3;
  plane: Plane | null = null;
  planeCd = 0;
  pearlCd = 0; pumpCd = 0; steamT = 0; steamCd = 0;
  kills = 0; livesLost = 0; damageTaken = 0;
  gallowDown = false;
  private uid = 1;
  private R: () => number;
  private reinforceT = 30;
  readonly mods: { armor: number; reload: number; speed: number };

  constructor(i: number, up: Record<string, number> = {}, seed = 1) {
    this.def = BATTLES[i];
    this.R = mulberry32(seed + i * 977);
    this.tickets = [this.def.tickets, this.def.tickets];
    this.mods = { armor: 1 + 0.08 * (up.plates || 0), reload: 1 - 0.09 * (up.pump || 0), speed: 1 + 0.1 * (up.engine || 0) };
    this.spawn('maus', 0, 1, true);
    ['minnow', 'minnow', 'minnow'].forEach((k, j) => this.spawn(k as Kind, 0, j));
    this.def.enemies.forEach((k, j) => this.spawn(k, 1, j % 3));
  }
  get player() { return this.tanks.find((t) => t.player)!; }

  private spawn(kind: Kind, team: 0 | 1, lane: number, player = false): Tank {
    const def = KINDS[kind], z = team === 0 ? -FIELD + 18 : FIELD - 18, x = POINTS[lane][0] + (this.R() - 0.5) * 24;
    const t: Tank = { id: this.uid++, team, kind, def, x: player ? 0 : x, z: player ? z - 4 : z + (this.R() - 0.5) * 10, a: team === 0 ? Math.PI / 2 : -Math.PI / 2, ta: team === 0 ? Math.PI / 2 : -Math.PI / 2, hp: def.hp, maxHp: def.hp, cd: player ? 0 : 1 + this.R() * 2, lane, alive: true, tracks: 0, jam: 0, smokeCd: 4, hitT: 0, respawn: 0, player };
    this.tanks.push(t);
    return t;
  }

  // ---------------- player controls ----------------
  /** drive: -1..1 forward/back; steer: -1..1; aim: world point the turret should face */
  control(drive: number, steer: number, aim: { x: number; z: number } | null, dt: number) {
    const p = this.player;
    if (!p.alive || this.plane) return;
    const d = p.def, sp = d.spd * this.mods.speed * (this.steamT > 0 ? 1.8 : 1) * (p.tracks > 0 ? 0.4 : 1);
    p.a += steer * d.turn * this.mods.speed * dt;
    p.x += Math.cos(p.a) * drive * sp * dt; p.z += Math.sin(p.a) * drive * sp * dt;
    this.keepIn(p);
    if (aim) this.turnTurret(p, Math.atan2(aim.z - p.z, aim.x - p.x), dt);
  }
  /** fire the main gun (a pressurised water blast) at the turret's heading */
  fire(): boolean {
    const p = this.player;
    if (!p.alive || this.plane || p.cd > 0) return false;
    p.cd = p.def.reload * this.mods.reload;
    this.shoot(p, p.ta, p.def.dmg, p.def.shell, false, 0);
    return true;
  }
  /** 1: a pearl shell (slow, arcing, heavy, lands where you aim) */
  pearlShell(aim: { x: number; z: number }): boolean {
    const p = this.player;
    if (!p.alive || this.plane || this.pearlCd > 0) return false;
    this.pearlCd = 9;
    this.lob(p, aim.x, aim.z, 340, 60, 9);
    return true;
  }
  /** 2: the bilge pump: repair a quarter, clear module damage */
  pump(): boolean { const p = this.player; if (!p.alive || this.pumpCd > 0) return false; this.pumpCd = 30; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.25); p.tracks = 0; p.jam = 0; return true; }
  /** 3: steam burst: a few seconds of speed */
  steam(): boolean { if (this.steamCd > 0 || !this.player.alive) return false; this.steamCd = 18; this.steamT = 4; return true; }
  /** Q: switch to the paper plane */
  launchPlane(): boolean {
    const p = this.player;
    if (this.plane || this.planeCd > 0 || !p.alive) return false;
    this.plane = { x: p.x, z: p.z, a: p.ta, hp: 3, t: PLANE_TIME, bombs: 4, bombCd: 0 };
    return true;
  }
  steerPlane(target: { x: number; z: number } | null, dt: number) {
    const pl = this.plane; if (!pl) return;
    if (target) { let d = Math.atan2(target.z - pl.z, target.x - pl.x) - pl.a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; pl.a += Math.max(-2.2 * dt, Math.min(2.2 * dt, d)); }
  }
  bomb(): boolean {
    const pl = this.plane; if (!pl || pl.bombs <= 0 || pl.bombCd > 0) return false;
    pl.bombs--; pl.bombCd = 0.6;
    this.shells.push({ x: pl.x, z: pl.z, y: 30, vx: Math.cos(pl.a) * 30, vz: Math.sin(pl.a) * 30, vy: 0, team: 0, dmg: 320, arc: true, splash: 10, t: 0, from: this.player.id, top: true });
    return true;
  }

  // ---------------- simulation ----------------
  step(dt: number) {
    if (this.state !== 'play') return;
    this.t += dt;
    for (const e of this.events) e.t += dt;
    this.events = this.events.filter((e) => e.t < 1.6);
    this.pearlCd = Math.max(0, this.pearlCd - dt); this.pumpCd = Math.max(0, this.pumpCd - dt); this.steamCd = Math.max(0, this.steamCd - dt); this.steamT = Math.max(0, this.steamT - dt); this.planeCd = Math.max(0, this.planeCd - dt);
    for (const s of this.smokes) s.t -= dt;
    this.smokes = this.smokes.filter((s) => s.t > 0);
    // the plane
    const pl = this.plane;
    if (pl) {
      pl.t -= dt; pl.bombCd = Math.max(0, pl.bombCd - dt);
      pl.x += Math.cos(pl.a) * 40 * dt; pl.z += Math.sin(pl.a) * 40 * dt;
      if (Math.abs(pl.x) > FIELD + 30 || Math.abs(pl.z) > FIELD + 30) { pl.a += Math.PI * 0.9 * dt * 3; }
      if (pl.t <= 0 || pl.hp <= 0) { if (pl.hp <= 0) this.events.push({ kind: 'plane-down', x: pl.x, z: pl.z, t: 0 }); this.plane = null; this.planeCd = PLANE_CD; }
    }
    for (const t of this.tanks) {
      t.hitT = Math.max(0, t.hitT - dt);
      if (!t.alive) { if (t.respawn > 0) { t.respawn -= dt; if (t.respawn <= 0) this.revive(t); } continue; }
      t.cd = Math.max(0, t.cd - dt); t.tracks = Math.max(0, t.tracks - dt); t.jam = Math.max(0, t.jam - dt);
      if (!t.player) this.ai(t, dt);
    }
    this.stepShells(dt);
    this.stepCaps(dt);
    // reinforcements while they still have tickets
    this.reinforceT -= dt;
    if (this.reinforceT <= 0 && this.tickets[1] > 0) { this.reinforceT = 26; for (const k of this.def.reinforce) this.spawn(k, 1, Math.floor(this.R() * 3)); }
    const enemiesLeft = this.tanks.some((t) => t.team === 1 && t.alive);
    if (!enemiesLeft) this.reinforceT = Math.min(this.reinforceT, 4); // the next column is already on its way
    if (this.tickets[1] <= 0) { this.tickets[1] = 0; this.state = 'won'; }
    if (this.tickets[0] <= 0 || (this.lives <= 0 && !this.player.alive && this.player.respawn <= 0)) this.state = 'lost';
  }
  private revive(t: Tank) {
    t.alive = true; t.hp = t.maxHp; t.tracks = 0; t.jam = 0;
    t.x = t.player ? 0 : POINTS[t.lane][0]; t.z = -FIELD + 14; t.a = Math.PI / 2; t.ta = t.a;
  }
  private keepIn(t: Tank) { t.x = Math.max(-FIELD, Math.min(FIELD, t.x)); t.z = Math.max(-FIELD, Math.min(FIELD, t.z)); }
  private turnTurret(t: Tank, want: number, dt: number) {
    const rate = (t.def.tRate || 0) * (t.jam > 0 ? 0.3 : 1);
    if (rate <= 0) { t.ta = t.a; return; } // the eel has no turret: it aims with its whole body
    let d = want - t.ta; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
    t.ta += Math.max(-rate * dt, Math.min(rate * dt, d));
  }
  private inSmoke(x: number, z: number) { return this.smokes.some((s) => Math.hypot(s.x - x, s.z - z) < s.r); }
  private ai(t: Tank, dt: number) {
    const d = t.def;
    // pick the nearest visible enemy
    let best: Tank | null = null, bd = Infinity;
    for (const o of this.tanks) { if (!o.alive || o.team === t.team) continue; if (o.team === 0 && this.inSmoke(o.x, o.z) && !this.inSmoke(t.x, t.z)) continue; const dd = Math.hypot(o.x - t.x, o.z - t.z); if (dd < bd) { bd = dd; best = o; } }
    // flak: shoot the plane if it's close
    if (d.flak && this.plane && Math.hypot(this.plane.x - t.x, this.plane.z - t.z) < d.flak && t.cd <= 0) {
      t.cd = d.reload; this.shells.push({ x: t.x, z: t.z, y: 2, vx: 0, vz: 0, vy: 0, team: t.team, dmg: 1, arc: false, splash: 0, t: 0, from: t.id, flak: true });
      if (this.R() < 0.3) { this.plane.hp--; this.events.push({ kind: 'plane-hit', x: this.plane.x, z: this.plane.z, t: 0 }); }
    }
    // squid: smoke around itself and its friends
    if (d.smoke) { t.smokeCd -= dt; if (t.smokeCd <= 0 && best && bd < 120) { t.smokeCd = 14; this.smokes.push({ x: t.x + Math.cos(t.a) * 10, z: t.z + Math.sin(t.a) * 10, r: 16, t: 10 }); } }
    // where to go: the lane's capture point, unless an enemy is in range
    const goal = POINTS[t.lane];
    let tx = goal[0], tz = goal[1];
    const engaged = best && bd < d.range;
    if (best && !engaged && bd < d.range * 1.6) { tx = best.x; tz = best.z; }
    const want = Math.atan2(tz - t.z, tx - t.x);
    const distGoal = Math.hypot(tx - t.x, tz - t.z);
    let da = want - t.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    const mustFaceTarget = engaged && d.tRate <= 0; // turretless: turn the hull toward the target
    if (mustFaceTarget) { let db = Math.atan2(best!.z - t.z, best!.x - t.x) - t.a; while (db > Math.PI) db -= Math.PI * 2; while (db < -Math.PI) db += Math.PI * 2; t.a += Math.max(-d.turn * dt, Math.min(d.turn * dt, db)); }
    else if (!engaged || d.arc) { t.a += Math.max(-d.turn * dt, Math.min(d.turn * dt, da)); }
    const move = engaged ? (d.arc ? 0 : 0.15) : distGoal > 8 ? 1 : 0;
    const sp = d.spd * (t.tracks > 0 ? 0.4 : 1) * move;
    t.x += Math.cos(t.a) * sp * dt; t.z += Math.sin(t.a) * sp * dt;
    this.keepIn(t);
    if (best) {
      // lead the target by its speed (shells take time to arrive)
      const tt = bd / d.shell, lx = best.x, lz = best.z;
      this.turnTurret(t, Math.atan2(lz - t.z, lx - t.x), dt);
      void tt;
      if (engaged && t.cd <= 0) {
        let off = Math.atan2(lz - t.z, lx - t.x) - t.ta; while (off > Math.PI) off -= Math.PI * 2; while (off < -Math.PI) off += Math.PI * 2;
        if (Math.abs(off) < 0.12 || d.arc) {
          t.cd = d.reload * (0.85 + this.R() * 0.3);
          const spread = (this.R() - 0.5) * 0.06;
          if (d.arc) this.lob(t, best.x + (this.R() - 0.5) * 10, best.z + (this.R() - 0.5) * 10, d.dmg * (t.team === 1 ? 1.3 : 1), d.shell, d.splash ?? 8);
          else this.shoot(t, t.ta + spread, d.dmg * (t.team === 1 ? 1.4 : 1), d.shell, false, 0);
        }
      }
    }
  }
  private shoot(t: Tank, a: number, dmg: number, speed: number, arc: boolean, splash: number) {
    const mx = t.x + Math.cos(a) * (t.def.r + 2), mz = t.z + Math.sin(a) * (t.def.r + 2);
    this.shells.push({ x: mx, z: mz, y: 2, vx: Math.cos(a) * speed, vz: Math.sin(a) * speed, vy: 0, team: t.team, dmg, arc, splash, t: 0, from: t.id });
    this.events.push({ kind: 'fire', x: mx, z: mz, team: t.team, t: 0 });
  }
  private lob(t: Tank, x: number, z: number, dmg: number, speed: number, splash: number) {
    const dx = x - t.x, dz = z - t.z, dist = Math.hypot(dx, dz), time = Math.max(0.8, dist / speed);
    this.shells.push({ x: t.x, z: t.z, y: 3, vx: dx / time, vz: dz / time, vy: 9.8 * time / 2 - 3 / time, team: t.team, dmg, arc: true, splash, t: 0, from: t.id });
    this.events.push({ kind: 'fire', x: t.x, z: t.z, team: t.team, t: 0 });
  }
  private stepShells(dt: number) {
    for (const s of this.shells) {
      s.t += dt;
      if (s.flak) { s.t = 99; continue; }
      s.x += s.vx * dt; s.z += s.vz * dt;
      if (s.arc) { s.vy -= 9.8 * dt; s.y += s.vy * dt; if (s.y <= 0) { this.explode(s); s.t = 99; } continue; }
      for (const t of this.tanks) {
        if (!t.alive || t.team === s.team) continue;
        if (Math.hypot(t.x - s.x, t.z - s.z) < t.def.r) { this.impact(t, s); s.t = 99; break; }
      }
      if (s.t > 3 || Math.abs(s.x) > FIELD + 40 || Math.abs(s.z) > FIELD + 40) s.t = 99;
    }
    this.shells = this.shells.filter((s) => s.t < 99);
  }
  private explode(s: Shell) {
    this.events.push({ kind: 'boom', x: s.x, z: s.z, t: 0 });
    for (const t of this.tanks) {
      if (!t.alive || t.team === s.team) continue;
      const d = Math.hypot(t.x - s.x, t.z - s.z);
      if (d < s.splash + t.def.r) this.damage(t, s.dmg * (1 - (d / (s.splash + t.def.r)) * 0.5) * (s.top ? 1 : 1 - t.def.armor[1] * 0.5), s.from);
    }
  }
  /** Armour angles: which plate was hit, at what angle; steep hits ricochet. */
  impact(t: Tank, s: Shell) {
    const r = hitResult(t.a, s.vx, s.vz);
    if (r.ricochet) { this.events.push({ kind: 'ricochet', x: s.x, z: s.z, text: 'RICOCHET', t: 0 }); return; }
    const armor = Math.min(0.9, t.def.armor[r.plate] * (t.team === 0 && t.player ? this.mods.armor : 1));
    const dmg = s.dmg * (1 - armor) * (0.9 + this.R() * 0.2);
    // modules: side hits can break tracks, front hits can jam the turret
    if (r.plate === 1 && this.R() < 0.25) { t.tracks = 5; this.events.push({ kind: 'module', x: t.x, z: t.z, text: 'TRACKS', t: 0 }); }
    if (r.plate === 0 && this.R() < 0.15) { t.jam = 4; this.events.push({ kind: 'module', x: t.x, z: t.z, text: 'TURRET JAMMED', t: 0 }); }
    this.events.push({ kind: 'hit', x: s.x, z: s.z, text: ['front', 'side', 'rear'][r.plate], t: 0 });
    this.damage(t, dmg, s.from);
  }
  private damage(t: Tank, dmg: number, from: number) {
    t.hp -= dmg; t.hitT = 0.15;
    if (t.player) this.damageTaken += dmg;
    if (t.hp > 0) return;
    t.alive = false; t.hp = 0;
    this.events.push({ kind: 'kill', x: t.x, z: t.z, team: t.team, t: 0 });
    this.tickets[t.team] -= 25;
    if (t.team === 1 && this.tanks.find((x) => x.id === from)?.player) this.kills++;
    if (t.kind === 'gallow') this.gallowDown = true;
    if (t.player) { this.lives--; this.livesLost++; if (this.lives > 0) t.respawn = 5; }
    else if (t.team === 0) t.respawn = 12;
  }
  private stepCaps(dt: number) {
    let ours = 0, theirs = 0;
    POINTS.forEach(([px, pz], i) => {
      let a = 0, b = 0;
      for (const t of this.tanks) if (t.alive && Math.hypot(t.x - px, t.z - pz) < 16) { if (t.team === 0) a++; else b++; }
      const before = Math.round(this.caps[i]);
      if (a !== b) this.caps[i] = Math.max(-1, Math.min(1, this.caps[i] + (b > a ? 1 : -1) * dt * 0.12 * Math.min(3, Math.abs(a - b))));
      const after = this.caps[i] >= 0.99 ? 1 : this.caps[i] <= -0.99 ? -1 : 0;
      if (after !== 0 && after !== before) this.events.push({ kind: 'cap', x: px, z: pz, text: after < 0 ? `${'ABC'[i]} captured` : `${'ABC'[i]} lost`, t: 0 });
      if (this.caps[i] <= -0.99) ours++; else if (this.caps[i] >= 0.99) theirs++;
    });
    if (ours > theirs) this.tickets[1] -= (ours - theirs) * 1.6 * dt;
    if (theirs > ours) this.tickets[0] -= (theirs - ours) * 1.6 * dt;
  }
}

/** Which plate a shell travelling (vx, vz) hits on a hull facing `a`, and whether it bounces off. */
export function hitResult(a: number, vx: number, vz: number): { plate: 0 | 1 | 2; incidence: number; ricochet: boolean } {
  const inA = Math.atan2(-vz, -vx); // direction from the tank toward where the shell came from
  let rel = inA - a; while (rel > Math.PI) rel -= Math.PI * 2; while (rel < -Math.PI) rel += Math.PI * 2;
  const ab = Math.abs(rel), deg = (ab * 180) / Math.PI;
  // the sloped front plate faces anything within 65° of the nose; the rear anything past 130°
  const plate: 0 | 1 | 2 = deg < 65 ? 0 : deg > 130 ? 2 : 1;
  const incidence = plate === 0 ? deg : plate === 1 ? Math.abs(deg - 90) : Math.abs(180 - deg);
  // angle the hull 52–72° to the enemy and shells skate off (War Thunder's oldest trick)
  const ricochet = (plate === 0 && deg > 52) || (plate === 1 && deg < 72);
  return { plate, incidence, ricochet };
}

// ---------------------------------------------------------------- results and Light
/** Light: 2 per battle won, ½ per ace (won without losing a life). Max 12.5 for the first campaign. */
export function ironLight(s: IronState): number { let L = 0; for (let i = 0; i < BATTLES.length; i++) { if (s.won[i]) L += 2; if (s.ace[i]) L += 0.5; } return L; }
export function recordBattle(gs: GameState, i: number, b: { state: string; livesLost: number; kills: number }): { scrap: number; pearls: number; first: boolean } {
  const s = gs.iron, won = b.state === 'won';
  s.battles++;
  const first = won && !s.won[i];
  if (won) { s.won[i] = true; if (b.livesLost === 0) s.ace[i] = true; }
  s.best[i] = Math.max(s.best[i], b.kills);
  const scrap = Math.round(perk(gs, 'gunnery', (won ? 40 + 15 * i : 10) + b.kills * 4));
  const pearls = first ? 60 + 20 * i : 0;
  gs.wallet.mats.scrap = (gs.wallet.mats.scrap || 0) + scrap;
  gs.deep.pearls += pearls;
  gs.odyssey.flags.light_irontide = ironLight(s);
  return { scrap, pearls, first };
}

/** A bot pilot for the Maus (tests and demos): drive to the middle point, fight whatever's nearest. */
export function botPilot(b: Battle, dt: number) {
  const p = b.player;
  if (!p.alive) return;
  const foes = b.tanks.filter((t) => t.team === 1 && t.alive).sort((x, y) => Math.hypot(x.x - p.x, x.z - p.z) - Math.hypot(y.x - p.x, y.z - p.z));
  const f = foes[0];
  const goal = f && Math.hypot(f.x - p.x, f.z - p.z) < 140 ? { x: f.x, z: f.z } : { x: 0, z: 0 };
  const dist = Math.hypot(goal.x - p.x, goal.z - p.z);
  let da = Math.atan2(goal.z - p.z, goal.x - p.x) - p.a; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
  b.control(dist > 60 ? 1 : 0, Math.max(-1, Math.min(1, da * 2)), f ? { x: f.x, z: f.z } : null, dt);
  if (f && Math.hypot(f.x - p.x, f.z - p.z) < p.def.range) {
    let off = Math.atan2(f.z - p.z, f.x - p.x) - p.ta; while (off > Math.PI) off -= Math.PI * 2; while (off < -Math.PI) off += Math.PI * 2;
    if (Math.abs(off) < 0.05) b.fire();
    if (b.pearlCd <= 0) b.pearlShell({ x: f.x, z: f.z });
  }
  if (p.hp < p.maxHp * 0.5) b.pump();
}
