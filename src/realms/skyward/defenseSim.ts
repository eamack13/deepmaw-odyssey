// The Nest Defense simulation. Pure logic (no drawing), so a bot can play it in unit tests.
import { ENEMIES, TOWERS, mapOf, parseWave, pathLength, pointAt, starsFor, type EnemyDef, type EnemyId, type MapDef, type SpawnGroup, type TowerId, type TowerLevel } from './defenseData';
import { mulberry32 } from '../../engine/rng';

export type Mode = 'normal' | 'heroic' | 'iron';
export interface Enemy {
  id: number; def: EnemyDef; hp: number; maxHp: number; path: number; d: number; x: number; y: number; ang: number; slow: number; root: number; stun: number; burn: number; burnT: number; puff: number; shred: number; blocked: boolean; dead: boolean; leaked: boolean; hitT: number;
  elite: boolean;
  /** what is left of a Hermit's shell, a Shieldback's hits */ shell: number; shield: number;
  /** a Flounder under the sand, and how long until it changes its mind */ buried: boolean; phase: number;
  /** a Sandshark's run: seconds left; `calm` counts how long nothing has bothered it */ run: number; calm: number;
  /** a boss: seconds to its next trick, and the wind-up before it (0 = not winding up) */ cool: number; wind: number;
  haste: number; heal: number; spin: number; beamHit: number;
}
/** what hit it: the skins care (see damage()) */
export type Hit = 'dart' | 'pearl' | 'sting' | 'beam' | 'burn' | 'slap' | 'flop' | 'bomb';
export type Guard = { x: number; y: number; hx: number; hy: number; hp: number; maxHp: number; t: number; cd: number; target: number | null; face: number; walk: number; hurt: number };
export type Ev = { k: 'clear' | 'seen' | 'boss' | 'wind' | 'power' | 'interrupt' | 'crack' | 'split' | 'rally' | 'kill' | 'bosskill' | 'leak' | 'shot' | 'wave'; x?: number; y?: number; id?: EnemyId; n?: number; tower?: TowerId; big?: boolean };
export type Prio = 'first' | 'strong' | 'close';
export interface Tower { spot: number; type: TowerId; lvl: number; branch: -1 | 0 | 1; cd: number; ang: number; spent: number; aim: number; prio?: Prio; /** seconds of enforced rest */ sleep?: number; /** built before the first wave: sells for all it cost */ fresh?: boolean; shots?: number }
/** what to snapshot at the start of each wave, so a lost match can be retried from a few waves back */
export interface WaveSnap { wave: number; shells: number; eggs: number; towers: Tower[] }
export interface Shot { kind: 'dart' | 'pearl'; x: number; y: number; tx: number; ty: number; t: number; dur: number; target: number; dmg: number; splash: number; burn: number; magic: boolean; stun?: number; sx: number; sy: number }
export interface Fx { kind: 'zap' | 'boom' | 'text' | 'root' | 'flop' | 'bomb' | 'plane' | 'puff' | 'clink' | 'heal' | 'pop' | 'power' | 'serve'; x: number; y: number; t: number; dur: number; pts?: { x: number; y: number }[]; r?: number; text?: string; col?: string }
export interface Hero { x: number; y: number; tx: number; ty: number; hp: number; maxHp: number; dmg: number; cd: number; dead: number; face: number; walk: number; flopCd: number; strikeCd: number; target: number | null; hurt: number; rallyCd: number; slap: number }

export const FLOP_CD = 14, STRIKE_CD = 24, RALLY_CD = 38, FLOP_R = 85, GUARD_T = 14;
/** a boss shows what it is about to do for this long; a stun in that time stops it */
export const WIND = 2.4;
/** creatures get this much tougher with every wave (bosses are set by hand) */
const GROW = 0.05;

export class Defense {
  readonly map: MapDef;
  readonly mode: Mode;
  shells: number;
  eggs: number;
  readonly eggsMax: number;
  wave = 0; // waves started
  readonly waves: SpawnGroup[][];
  enemies: Enemy[] = [];
  guards: Guard[] = [];
  /** things that just happened, for sounds, banners and cards; the view empties it */
  events: Ev[] = [];
  private cleared = 0;
  towers: Tower[] = [];
  shots: Shot[] = [];
  fx: Fx[] = [];
  hero: Hero;
  t = 0;
  waveT = 0; // time since the current wave began
  nextIn = -1; // countdown to the next wave (-1: waiting for the player to start)
  state: 'ready' | 'play' | 'won' | 'lost' = 'ready';
  kills = 0; leaks = 0;
  /** which enemies got through, for the loss summary */
  leaksBy: Partial<Record<EnemyId, number>> = {};
  /** the state at the start of every wave (docs/research/tower-defense.md rule 11: retry from wave N−2) */
  snaps: WaveSnap[] = [];
  /** the bonus window before the next wave; it never sends the wave by itself (rule 5) */
  static readonly NEXT_WINDOW = 20;
  private spawnQ: { at: number; type: EnemyId; elite: boolean; path: number }[] = [];
  private uid = 1;
  private R: () => number;
  readonly pathLens: number[];
  readonly allowed: TowerId[];
  readonly maxTowers: number;
  readonly hpMul: number;

  constructor(mapIndex: number, mode: Mode, opts: { morph: number; towers: TowerId[]; seed?: number }) {
    this.map = mapOf(mapIndex);
    this.mode = mode;
    this.R = mulberry32(opts.seed ?? 1234);
    this.eggsMax = mode === 'normal' ? 20 : 5;
    this.eggs = this.eggsMax;
    this.shells = this.map.shells + (mode === 'iron' ? 200 : 0);
    this.hpMul = mode === 'heroic' ? 1.2 : mode === 'iron' ? 1 : 1;
    this.allowed = mode === 'iron' ? opts.towers.slice(0, 3) : opts.towers.slice();
    this.maxTowers = mode === 'iron' ? 5 : 99;
    let ws = this.map.waves.map(parseWave);
    if (mode === 'heroic') ws = [...ws, ws[ws.length - 1].map((g) => ({ ...g, n: Math.ceil(g.n * 1.5), gap: g.gap * 0.8 }))];
    if (mode === 'iron') { // one long, relentless wave: everything at once
      const all: SpawnGroup[] = []; let off = 0;
      ws.forEach((w) => { w.forEach((g) => all.push({ ...g, delay: g.delay + off })); off += 10.5; });
      ws = [all];
    }
    this.waves = ws;
    this.pathLens = this.map.paths.map(pathLength);
    const m = opts.morph;
    const nest = this.map.nest;
    this.hero = { x: nest[0] - 90, y: nest[1] - 30, tx: nest[0] - 90, ty: nest[1] - 30, hp: 0, maxHp: 140 + 30 * m, dmg: 9 + 3 * m, cd: 0, dead: 0, face: -1, walk: 0, flopCd: 0, strikeCd: 0, target: null, hurt: 0, rallyCd: 0, slap: 0 };
    this.hero.hp = this.hero.maxHp;
  }

  // ---------------------------------------------------------------- player actions
  level(t: Tower): TowerLevel { const d = TOWERS[t.type]; return t.branch === 0 || t.branch === 1 ? d.branches[t.branch] : d.levels[t.lvl === 1 ? 1 : 0]; }
  towerAt(spot: number) { return this.towers.find((t) => t.spot === spot) ?? null; }
  canBuild(type: TowerId) { return this.allowed.includes(type) && this.shells >= TOWERS[type].levels[0].cost && this.towers.length < this.maxTowers; }
  build(spot: number, type: TowerId): boolean {
    if (this.towerAt(spot) || !this.canBuild(type) || this.state === 'won' || this.state === 'lost') return false;
    const c = TOWERS[type].levels[0].cost;
    this.shells -= c;
    this.towers.push({ spot, type, lvl: 0, branch: -1, cd: 0.3, ang: 0, spent: c, aim: 0, prio: 'first', fresh: this.state === 'ready' });
    return true;
  }
  upgradeCost(t: Tower, branch?: 0 | 1): number {
    const d = TOWERS[t.type];
    if (t.branch >= 0) return Infinity;
    if (t.lvl === 0) return d.levels[1].cost;
    return d.branches[branch ?? 0].cost;
  }
  upgrade(t: Tower, branch?: 0 | 1): boolean {
    const c = this.upgradeCost(t, branch);
    if (!isFinite(c) || this.shells < c) return false;
    this.shells -= c; t.spent += c;
    if (t.lvl === 0) t.lvl = 1; else t.branch = branch ?? 0;
    return true;
  }
  refund(t: Tower) { return t.fresh && this.state === 'ready' ? t.spent : Math.floor(t.spent * 0.6); }
  sell(t: Tower) { this.shells += this.refund(t); this.towers = this.towers.filter((x) => x !== t); }
  spotPos(i: number) { const p = this.map.spots[i]; return { x: p[0], y: p[1] }; }
  moveHero(x: number, y: number) { if (this.hero.dead > 0) return; this.hero.tx = Math.max(10, Math.min(990, x)); this.hero.ty = Math.max(10, Math.min(630, y)); this.hero.target = null; }
  /** Belly Flop: a slam around the hero. */
  flop(): boolean {
    const h = this.hero;
    if (h.flopCd > 0 || h.dead > 0) return false;
    h.flopCd = FLOP_CD;
    for (const e of this.enemies) if (!e.dead && Math.hypot(e.x - h.x, e.y - h.y) < FLOP_R + e.def.r * 0.6) { this.surface(e); this.damage(e, 70 + h.dmg * 2, 'flop'); this.stun(e, 1.2); }
    this.fx.push({ kind: 'flop', x: h.x, y: h.y, t: 0, dur: 0.6, r: FLOP_R });
    return true;
  }
  /** Call the Colony: three penguins with buckets come running and hold the path where your hero stands. */
  rally(): boolean {
    const h = this.hero;
    if (h.rallyCd > 0 || h.dead > 0) return false;
    h.rallyCd = RALLY_CD;
    const near = this.map.paths.map((p, i) => { let bd = 1e9, bk = 0; for (let d = 0; d < this.pathLens[i]; d += 10) { const q = pointAt(p, d), dd = Math.hypot(q.x - h.x, q.y - h.y); if (dd < bd) { bd = dd; bk = d; } } return { i, bd, bk }; }).sort((a, b) => a.bd - b.bd)[0];
    const hp = 70 + h.maxHp * 0.25;
    [-38, 0, 38].forEach((o, k) => { const q = pointAt(this.map.paths[near.i], Math.max(0, near.bk + o)); this.guards.push({ x: this.map.nest[0], y: this.map.nest[1] + (k - 1) * 16, hx: q.x, hy: q.y + (k - 1) * 6, hp, maxHp: hp, t: GUARD_T, cd: 0.2 * k, target: null, face: -1, walk: k, hurt: 0 }); });
    this.events.push({ k: 'rally', x: h.x, y: h.y }); return true;
  }
  /** Stuns are short on elites and bosses, but any stun stops a boss's wind-up. */
  private stun(e: Enemy, s: number) {
    if (e.wind > 0) { e.wind = 0; e.cool = e.def.every ?? 12; e.stun = 1.6; this.hurt(e, e.maxHp * 0.05); this.events.push({ k: 'interrupt', x: e.x, y: e.y }); this.fx.push({ kind: 'text', x: e.x, y: e.y - 70, t: 0, dur: 1.4, text: 'Interrupted!', col: '#ffe27a' }); return; }
    e.stun = Math.max(e.stun, s * (e.def.boss ? 0.3 : e.elite ? 0.55 : 1));
  }
  private surface(e: Enemy) { if (e.buried) { e.buried = false; e.phase = 2.8; this.fx.push({ kind: 'pop', x: e.x, y: e.y, t: 0, dur: 0.4 }); } }
  /** The paper plane strike: it crosses the map and drops three bombs around the target. */
  strike(x: number, y: number): boolean {
    const h = this.hero;
    if (h.strikeCd > 0) return false;
    h.strikeCd = STRIKE_CD;
    this.fx.push({ kind: 'plane', x, y, t: 0, dur: 1.6 });
    [-50, 0, 50].forEach((dx, i) => this.fx.push({ kind: 'bomb', x: x + dx, y: y + (i - 1) * 16, t: -0.7 - i * 0.12, dur: 0.5, r: 64 }));
    return true;
  }
  startWaves() { if (this.state === 'ready') { this.state = 'play'; this.launchWave(); } }
  /** Call the next wave early: shells for every second you didn't wait. */
  callEarly(): number {
    if (this.state !== 'play' || this.nextIn < 0 || this.wave >= this.waves.length) return 0;
    if (this.spawnQ.length) return 0;
    const bonus = Math.round(this.nextIn * 2);
    this.shells += bonus;
    this.launchWave();
    return bonus;
  }
  private launchWave() {
    this.snaps.push({ wave: this.wave, shells: this.shells, eggs: this.eggs, towers: this.towers.map((t) => ({ ...t })) });
    const w = this.waves[this.wave++];
    this.waveT = 0; this.nextIn = -1;
    for (const g of w) for (let k = 0; k < g.n; k++) this.spawnQ.push({ at: this.t + g.delay + k * g.gap, type: g.type, elite: g.elite, path: Math.min(g.path, this.map.paths.length - 1) });
    this.events.push({ k: 'wave', n: this.wave });
    this.spawnQ.sort((a, b) => a.at - b.at);
  }

  // ---------------------------------------------------------------- simulation
  step(dt: number) {
    if (this.state !== 'play') { this.tickFx(dt); return; }
    this.t += dt; this.waveT += dt;
    // spawns
    while (this.spawnQ.length && this.spawnQ[0].at <= this.t) { const q = this.spawnQ.shift()!; this.spawn(q.type, q.path, q.elite); }
    // next wave timer: starts once this wave has finished spawning
    if (!this.spawnQ.length && this.wave < this.waves.length) {
      // the next wave waits for the player; the window only sets the call-early bonus
      if (this.nextIn < 0) this.nextIn = Defense.NEXT_WINDOW;
      if (this.nextIn > 0) this.nextIn = Math.max(0, this.nextIn - dt);
    }
    this.stepHero(dt);
    this.stepGuards(dt);
    this.stepEnemies(dt);
    this.stepTowers(dt);
    this.stepShots(dt);
    this.tickFx(dt);
    this.enemies = this.enemies.filter((e) => !e.dead && !e.leaked);
    // the beach is clear: the colony cheers, and the sea leaves a few shells behind
    if (!this.enemies.length && !this.spawnQ.length && this.cleared < this.wave && this.eggs > 0) { this.cleared = this.wave; const n = 10 + this.wave * 2; this.shells += n; this.events.push({ k: 'clear', n }); }
    if (this.eggs <= 0) { this.eggs = 0; this.state = 'lost'; }
    else if (this.wave >= this.waves.length && !this.spawnQ.length && !this.enemies.length) this.state = 'won';
  }
  get stars() { return this.state === 'won' ? starsFor(this.eggs, this.eggsMax) : 0; }

  private spawn(type: EnemyId, path: number, elite = false, at = 0): Enemy {
    const def = ENEMIES[type], mul = this.hpMul * this.map.tough * (def.boss ? 1 : 1 + this.wave * GROW) * (elite ? 3.2 : 1), hp = Math.round(def.hp * mul);
    const p = pointAt(this.map.paths[path], at);
    const e: Enemy = { id: this.uid++, def, hp, maxHp: hp, path, d: at, x: p.x, y: p.y, ang: p.ang, slow: 0, root: 0, stun: 0, burn: 0, burnT: 0, puff: 0, shred: 0, blocked: false, dead: false, leaked: false, hitT: 0,
      elite, shell: Math.round((def.shell ?? 0) * mul), shield: Math.round((def.shield ?? 0) * (elite ? 2 : 1)), buried: false, phase: 1 + this.R() * 1.5, run: 0, calm: 0, cool: (def.every ?? 12) * 0.6, wind: 0, haste: 0, heal: 0, spin: this.R() * 6, beamHit: 0 };
    this.enemies.push(e); this.events.push({ k: def.boss ? 'boss' : 'seen', id: type, x: e.x, y: e.y }); return e;
  }
  /** can a tower aim at it? */
  private seen(e: Enemy) { return !e.dead && !e.buried; }
  /** one blocker holds one walker; a running shark, a floater and a buried flounder go past */
  private holds(b: { x: number; y: number; target: number | null }, e: Enemy) {
    if (e.def.float || e.run > 0 || Math.hypot(e.x - b.x, e.y - b.y) >= 30 + e.def.r) return false;
    if (b.target !== null && b.target !== e.id && this.enemies.some((o) => o.id === b.target && !o.dead)) return false;
    b.target = e.id; return true;
  }
  private bossPower(e: Enemy) {
    this.events.push({ k: 'power', id: e.def.id, x: e.x, y: e.y });
    const near = (r: number) => this.towers.filter((t) => { const q = this.spotPos(t.spot); return Math.hypot(q.x - e.x, q.y - e.y) < r; });
    const join = (type: EnemyId, n: number) => { for (let k = 0; k < n; k++) this.spawn(type, e.path, false, Math.max(0, e.d + 20 - k * 26)); };
    this.fx.push({ kind: 'power', x: e.x, y: e.y, t: 0, dur: 0.9, r: 210, text: e.def.power });
    switch (e.def.power) {
      case 'summons': { const t = near(300).sort((a, b) => b.spent - a.spent)[0]; if (t) { t.sleep = 5; const q = this.spotPos(t.spot); this.fx.push({ kind: 'serve', x: e.x, y: e.y - 40, t: 0, dur: 0.7, pts: [{ x: q.x, y: q.y - 30 }] }); } join('crab', 3); break; }
      case 'gale': for (const o of this.enemies) if (o !== e) o.haste = 4; break;
      case 'spit': join('fishling', 4); break;
      case 'dark': for (const t of near(230)) t.sleep = 4; break;
    }
  }
  private stepEnemies(dt: number) {
    const h = this.hero;
    // kelp slows are recomputed every frame
    for (const e of this.enemies) e.slow = 0;
    for (const t of this.towers) {
      if (t.type !== 'kelp' || (t.sleep ?? 0) > 0) continue;
      const L = this.level(t), sp = this.spotPos(t.spot);
      for (const e of this.enemies) if (!e.def.float && Math.hypot(e.x - sp.x, e.y - sp.y) < (L.slowR ?? 0)) e.slow = Math.max(e.slow, (L.slow ?? 0) * (e.def.boss ? 0.4 : 1));
    }
    const blockers = [...(h.dead <= 0 ? [h] : []), ...this.guards];
    for (const e of this.enemies.slice()) {
      if (e.dead) continue;
      e.hitT = Math.max(0, e.hitT - dt); e.puff = Math.max(0, e.puff - dt); e.shred = Math.max(0, e.shred - dt * 0.2); e.haste = Math.max(0, e.haste - dt);
      if (e.burnT > 0) { e.burnT -= dt; this.damage(e, e.burn * dt, 'burn'); if (e.dead) continue; }
      if (e.def.heals) { e.heal -= dt; if (e.heal <= 0) { e.heal = 1; const hurt = this.enemies.filter((o) => o !== e && !o.dead && !o.def.boss && o.hp < o.maxHp && Math.hypot(o.x - e.x, o.y - e.y) < 95); for (const o of hurt) o.hp = Math.min(o.maxHp, o.hp + e.def.heals * this.hpMul); if (hurt.length) this.fx.push({ kind: 'heal', x: e.x, y: e.y, t: 0, dur: 0.7, pts: hurt.map((o) => ({ x: o.x, y: o.y })) }); } }
      if (e.root > 0) e.root -= dt;
      if (e.stun > 0) { e.stun -= dt; e.calm = 0; e.run = 0; continue; }
      if (e.def.power) { // a boss: walk, stop and wind up where everyone can see it, then do it
        if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { e.wind = 0; e.cool = e.def.every ?? 12; this.bossPower(e); } else continue; }
        else if (e.x > 40 && (e.cool -= dt) <= 0) { e.wind = WIND; this.events.push({ k: 'wind', id: e.def.id, x: e.x, y: e.y }); continue; }
      }
      if (e.def.buries) { e.phase -= dt; if (e.phase <= 0) { e.buried = !e.buried; e.phase = e.buried ? 3 : 2.6; this.fx.push({ kind: 'pop', x: e.x, y: e.y, t: 0, dur: 0.4 }); } }
      e.blocked = false;
      for (const b of blockers) if (this.holds(b, e)) {
        e.blocked = true; this.surface(e);
        b.hp -= e.def.dps * (e.elite ? 1.6 : 1) * dt; b.hurt = 0.2;
        if (b === h && h.hp <= 0) { h.dead = 9; h.hp = 0; h.target = null; }
        break;
      }
      if (e.blocked) { e.calm = 0; continue; }
      if (e.root > 0) { e.calm = 0; continue; }
      if (e.def.charges) {
        if (e.slow > 0.25) { e.calm = 0; e.run = Math.max(0, e.run - dt * 4); } else if (e.run > 0) e.run -= dt; else if ((e.calm += dt) > 3) { e.calm = 0; e.run = 1.7; }
      }
      const spd = e.def.spd * (1 - e.slow) * (e.run > 0 ? 2.7 : 1) * (e.haste > 0 ? 1.7 : 1) * (e.def.shell && e.shell <= 0 ? 2 : 1);
      e.d += spd * dt;
      const p = pointAt(this.map.paths[e.path], e.d);
      e.x = p.x; e.y = p.y; e.ang = p.ang;
      if (e.d >= this.pathLens[e.path]) { const n = e.def.eggs + (e.elite ? 1 : 0); e.leaked = true; this.eggs -= n; this.leaks++; this.leaksBy[e.def.id] = (this.leaksBy[e.def.id] ?? 0) + 1; this.events.push({ k: 'leak', n }); this.fx.push({ kind: 'text', x: this.map.nest[0], y: this.map.nest[1] - 40, t: 0, dur: 1.2, text: `-${n} egg${n > 1 ? 's' : ''}`, col: '#ff6a6a' }); }
    }
  }
  private stepGuards(dt: number) {
    for (const q of this.guards) {
      q.t -= dt; q.cd -= dt; q.hurt = Math.max(0, q.hurt - dt);
      if (q.target !== null && !this.enemies.some((e) => e.id === q.target && !e.dead)) q.target = null;
      const dx = q.hx - q.x, dy = q.hy - q.y, d = Math.hypot(dx, dy);
      if (d > 3 && q.target === null) { const sp = Math.min(d, 210 * dt); q.x += (dx / d) * sp; q.y += (dy / d) * sp; q.face = dx < 0 ? -1 : 1; q.walk += dt * 14; }
      if (q.cd <= 0) { const e = this.enemies.find((o) => this.seen(o) && Math.hypot(o.x - q.x, o.y - q.y) < 44 + o.def.r); if (e) { this.damage(e, 7 + this.hero.dmg * 0.4, 'slap'); q.cd = 0.8; q.face = e.x < q.x ? -1 : 1; } }
    }
    this.guards = this.guards.filter((q) => q.t > 0 && q.hp > 0);
  }
  private stepHero(dt: number) {
    const h = this.hero;
    h.flopCd = Math.max(0, h.flopCd - dt); h.strikeCd = Math.max(0, h.strikeCd - dt); h.rallyCd = Math.max(0, h.rallyCd - dt); h.slap = Math.max(0, h.slap - dt); if (h.target !== null && !this.enemies.some((e) => e.id === h.target && !e.dead)) h.target = null; h.hurt = Math.max(0, h.hurt - dt);
    if (h.dead > 0) { h.dead -= dt; if (h.dead <= 0) { h.hp = h.maxHp; h.x = h.tx = this.map.nest[0] - 90; h.y = h.ty = this.map.nest[1] - 30; } return; }
    h.hp = Math.min(h.maxHp, h.hp + dt * 4);
    const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy);
    if (d > 3 && h.target === null) { const sp = 130 * dt; h.x += (dx / d) * Math.min(sp, d); h.y += (dy / d) * Math.min(sp, d); h.face = dx < 0 ? -1 : 1; h.walk += dt * 12; }
    // slap whatever is close
    h.cd -= dt;
    if (h.cd <= 0) {
      let best: Enemy | null = null, bd = 46;
      for (const e of this.enemies) { const dd = Math.hypot(e.x - h.x, e.y - h.y) - e.def.r; if (this.seen(e) && dd < bd) { bd = dd; best = e; } }
      if (best) { this.damage(best, h.dmg, 'slap'); h.cd = 0.7; h.slap = 0.3; h.face = best.x < h.x ? -1 : 1; }
    }
  }
  private stepTowers(dt: number) {
    for (const t of this.towers) {
      const L = this.level(t), sp = this.spotPos(t.spot);
      if ((t.sleep ?? 0) > 0) { t.sleep! -= dt; continue; }
      if (t.type === 'beam') { // a turning beam: damage along a line
        if (L.track) { // the Searchlight picks one and follows it
          const c = this.enemies.filter((e) => !e.dead && Math.hypot(e.x - sp.x, e.y - sp.y) < L.range).sort((a, b) => (t.prio === 'strong' ? b.hp - a.hp : b.d / this.pathLens[b.path] - a.d / this.pathLens[a.path]))[0];
          if (!c) continue;
          let da = Math.atan2(c.y - sp.y, c.x - sp.x) - (t.ang % 6.28318); while (da > Math.PI) da -= 6.28318; while (da < -Math.PI) da += 6.28318;
          t.ang += Math.max(-2.6 * dt, Math.min(2.6 * dt, da));
        } else t.ang += dt * 1.1;
        const beams = L.beams ?? 1;
        for (let b = 0; b < beams; b++) {
          const a = t.ang + (b * Math.PI * 2) / beams, ux = Math.cos(a), uy = Math.sin(a);
          for (const e of this.enemies) {
            if (e.dead) continue;
            const rx = e.x - sp.x, ry = e.y - sp.y, along = rx * ux + ry * uy;
            if (along < 0 || along > L.range) continue;
            if (Math.abs(rx * uy - ry * ux) < 16 + e.def.r) { this.surface(e); this.damage(e, L.dmg * dt, 'beam'); if (L.shred) e.shred = Math.max(e.shred, L.shred); }
          }
        }
        continue;
      }
      t.cd -= dt;
      if (t.cd > 0) continue;
      const inRange = this.enemies.filter((e) => this.seen(e) && Math.hypot(e.x - sp.x, e.y - sp.y) < L.range).sort((a, b) => (b.d / this.pathLens[b.path]) - (a.d / this.pathLens[a.path]));
      if (!inRange.length) continue;
      if (t.prio === 'strong') inRange.sort((a, b) => b.hp - a.hp);
      else if (t.prio === 'close') inRange.sort((a, b) => Math.hypot(a.x - sp.x, a.y - sp.y) - Math.hypot(b.x - sp.x, b.y - sp.y));
      const tg = inRange[0];
      t.aim = Math.atan2(tg.y - sp.y, tg.x - sp.x);
      t.cd = L.rate; t.shots = (t.shots ?? 0) + 1; if (t.type !== 'kelp') this.events.push({ k: 'shot', tower: t.type, x: sp.x, y: sp.y, big: (L.splash ?? 0) > 70 });
      switch (t.type) {
        case 'coral':
          for (const e of inRange.slice(0, L.targets ?? 1)) this.shots.push({ kind: 'dart', x: sp.x, y: sp.y - 20, sx: sp.x, sy: sp.y - 20, tx: e.x, ty: e.y, t: 0, dur: 0.22, target: e.id, dmg: L.dmg, splash: 0, burn: L.burn ?? 0, magic: false });
          break;
        case 'cannon': {
          // lead the target a little
          const lead = pointAt(this.map.paths[tg.path], tg.d + tg.def.spd * (1 - tg.slow) * 0.8 * (tg.root > 0 || tg.stun > 0 || tg.blocked ? 0 : 1));
          this.shots.push({ kind: 'pearl', x: sp.x, y: sp.y - 18, sx: sp.x, sy: sp.y - 18, tx: lead.x, ty: lead.y, t: 0, dur: L.rate < 1 ? 0.45 : 0.8, target: -1, dmg: L.dmg, splash: L.splash ?? 40, burn: 0, magic: false, stun: L.stun ?? 0 });
          break;
        }
        case 'jelly': {
          const pts = [{ x: sp.x, y: sp.y - 22 }];
          const hit = new Set<number>();
          let cur: Enemy | undefined = tg;
          for (let k = 0; k < (L.chain ?? 1) && cur; k++) {
            hit.add(cur.id); pts.push({ x: cur.x, y: cur.y });
            this.damage(cur, L.dmg * 0.75 ** k, 'sting');
            if (L.stun) this.stun(cur, L.stun);
            const from: Enemy = cur;
            cur = this.enemies.filter((e) => this.seen(e) && !hit.has(e.id) && Math.hypot(e.x - from.x, e.y - from.y) < 90).sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
          }
          this.fx.push({ kind: 'zap', x: sp.x, y: sp.y, t: 0, dur: 0.25, pts });
          break;
        }
        case 'kelp': {
          const cand = this.enemies.filter((e) => !e.dead && Math.hypot(e.x - sp.x, e.y - sp.y) < L.range).sort((a, b) => b.d - a.d).filter((e) => !e.def.float && e.root <= 0 && !e.def.boss);
          if (cand.length) { const e = cand[0]; this.surface(e); e.root = (L.root ?? 1) * (e.elite ? 0.55 : 1); this.fx.push({ kind: 'root', x: e.x, y: e.y, t: 0, dur: e.root, r: e.def.r }); if (L.rootDps) { e.burn = Math.max(e.burn, L.rootDps); e.burnT = Math.max(e.burnT, L.root ?? 1); } }
          else t.cd = 0.3;
          break;
        }
      }
    }
  }
  private stepShots(dt: number) {
    for (const s of this.shots) {
      s.t += dt;
      const e = s.target >= 0 ? this.enemies.find((x) => x.id === s.target && !x.dead) : undefined;
      if (e) { s.tx = e.x; s.ty = e.y; }
      const k = Math.min(1, s.t / s.dur);
      s.x = s.sx + (s.tx - s.sx) * k; s.y = s.sy + (s.ty - s.sy) * k;
      if (k >= 1) {
        if (s.kind === 'dart') { if (e) { this.damage(e, s.dmg, 'dart'); if (s.burn) { e.burn = s.burn; e.burnT = 3; } } }
        else {
          for (const o of this.enemies) if (!o.dead && !o.def.float && Math.hypot(o.x - s.tx, o.y - s.ty) < s.splash + o.def.r) { this.damage(o, s.dmg * (o.buried ? 0.5 : 1), 'pearl'); if (s.stun && !o.dead) this.stun(o, s.stun); } // pearls burst on the sand: floaters drift over
          this.fx.push({ kind: 'boom', x: s.tx, y: s.ty, t: 0, dur: 0.4, r: s.splash });
        }
      }
    }
    this.shots = this.shots.filter((s) => s.t < s.dur);
  }
  private tickFx(dt: number) {
    for (const f of this.fx) {
      const before = f.t; f.t += dt;
      if (f.kind === 'bomb' && before < 0 && f.t >= 0) {
        for (const e of this.enemies) if (!e.dead && Math.hypot(e.x - f.x, e.y - f.y) < (f.r ?? 60) + e.def.r) { this.surface(e); this.damage(e, 95, 'bomb'); }
      }
    }
    this.fx = this.fx.filter((f) => f.t < f.dur);
  }
  /** A fresh match that starts at the beginning of wave `k`, with the towers, shells and eggs you had then. */
  static retryFrom(src: Defense, k: number, opts: { morph: number; towers: TowerId[]; seed?: number }): Defense {
    const g = new Defense(src.map.i, src.mode, opts), snap = src.snaps.find((x) => x.wave === k) ?? src.snaps[0];
    if (!snap) return g;
    g.shells = snap.shells; g.eggs = snap.eggs; g.towers = snap.towers.map((t) => ({ ...t, cd: 0.3 }));
    g.snaps = src.snaps.filter((x) => x.wave < snap.wave); g.cleared = snap.wave;
    g.wave = snap.wave; g.state = snap.wave > 0 ? 'play' : 'ready'; g.nextIn = snap.wave > 0 ? 0 : -1;
    return g;
  }
  /** Can the next wave be sent now (everything of this wave has spawned)? */
  get canCallNext() { return this.state === 'play' && this.nextIn >= 0 && !this.spawnQ.length && this.wave < this.waves.length; }
  damage(e: Enemy, amt: number, hit: Hit) {
    if (e.dead) return;
    const magic = hit === 'sting' || hit === 'beam' || hit === 'burn', quiet = hit === 'beam' || hit === 'burn';
    if (e.shield > 0) { // whole hits, whatever their size; a beam counts five times a second
      if (quiet) { if (hit === 'burn' || (e.beamHit += 1 / 60) < 0.2) return; e.beamHit = 0; }
      e.shield--; e.hitT = 0.08;
      if (e.shield <= 0) { this.fx.push({ kind: 'pop', x: e.x, y: e.y, t: 0, dur: 0.5 }); this.events.push({ k: 'split', x: e.x, y: e.y }); } else this.fx.push({ kind: 'clink', x: e.x, y: e.y - 14, t: 0, dur: 0.25 });
      return;
    }
    if (e.shell > 0) { // a borrowed shell: darts and slaps bounce, everything else cracks it
      const k = hit === 'dart' || hit === 'slap' ? 0.3 : 1; e.shell -= amt * k; if (!quiet) { e.hitT = 0.08; if (k < 1) this.fx.push({ kind: 'clink', x: e.x, y: e.y - 14, t: 0, dur: 0.25 }); }
      if (e.shell <= 0) { this.fx.push({ kind: 'pop', x: e.x, y: e.y, t: 0, dur: 0.5 }); this.events.push({ k: 'crack', x: e.x, y: e.y }); }
      return;
    }
    let red = magic ? e.def.mr : Math.max(0, e.def.armor - e.shred);
    if (e.def.id === 'puffer') { if (e.puff > 0 && !magic) red = Math.max(red, 0.6); else if (!quiet && e.puff === 0) { e.puff = 1.4; this.fx.push({ kind: 'puff', x: e.x, y: e.y, t: 0, dur: 0.4 }); } }
    this.hurt(e, amt * (1 - red));
    if (!quiet) e.hitT = 0.12;
  }
  private hurt(e: Enemy, amt: number) {
    e.hp -= amt;
    if (e.hp > 0 || e.dead) return;
    e.dead = true; this.kills++;
    const b = e.def.bounty * (e.elite ? 4 : 1); this.shells += b;
    if (this.hero.target === e.id) this.hero.target = null;
    this.events.push({ k: e.def.boss ? 'bosskill' : 'kill', id: e.def.id, x: e.x, y: e.y });
    this.fx.push({ kind: 'pop', x: e.x, y: e.y, t: 0, dur: 0.45, r: e.def.r }, { kind: 'text', x: e.x, y: e.y - 18, t: 0, dur: 0.9, text: `+${b}`, col: '#ffe27a' });
    if (e.def.id === 'gulper') for (let k = 0; k < 5; k++) this.spawn('fishling', e.path, false, Math.max(0, e.d + 30 - k * 24)); // everyone it swallowed
  }
}

/** A bot that builds and upgrades sensibly. Used by unit tests and the e2e playthroughs. */
export function botTurn(g: Defense, skill = 1) {
  if (g.state === 'ready') g.startWaves();
  if (g.canCallNext && (g.nextIn <= Defense.NEXT_WINDOW - 14 || (!g.enemies.length && g.nextIn <= Defense.NEXT_WINDOW - 4))) g.callEarly(); // the bot: once the field is clear, or after 14 s (the old timer's pace)
  const h = g.hero, winding = g.enemies.find((e) => e.wind > 0);
  // the hero stands near the front enemy that is closest to the nest
  if (skill > 0 && h.dead <= 0) {
    const front = g.enemies.filter((e) => !e.def.float).sort((a, b) => b.d / g.pathLens[b.path] - a.d / g.pathLens[a.path])[0];
    if (winding && h.flopCd <= 0) { h.target = null; g.moveHero(winding.x + 20, winding.y); } else if (front && h.target === null) g.moveHero(front.x, front.y);
  }
  if (winding && h.flopCd <= 0 && Math.hypot(winding.x - h.x, winding.y - h.y) < FLOP_R) g.flop();
  if (h.rallyCd <= 0 && g.enemies.filter((e) => Math.hypot(e.x - h.x, e.y - h.y) < 130).length >= 4) g.rally();
  if (h.flopCd <= 0 && !g.enemies.some((e) => e.def.boss) && g.enemies.filter((e) => Math.hypot(e.x - h.x, e.y - h.y) < 80).length >= 2) g.flop();
  if (h.strikeCd <= 0 && g.enemies.length >= 5) { const e = g.enemies.slice().sort((a, b) => b.d - a.d)[0]; g.strike(e.x, e.y); }
  // rank empty spots by how much path they cover
  const coverOf = (i: number) => { const sp = g.spotPos(i); let n = 0; for (const p of g.map.paths) for (let d = 0; d < 1400; d += 20) { const q = pointAt(p, d); if (Math.hypot(q.x - sp.x, q.y - sp.y) < 140) n++; } return n; };
  const cache = ((g as unknown as { _cover?: number[] })._cover ??= g.map.spots.map((_, i) => coverOf(i)));
  const cover = (i: number) => cache[i];
  const empty = g.map.spots.map((_, i) => i).filter((i) => !g.towerAt(i)).sort((a, b) => cover(b) - cover(a));
  const want: TowerId[] = [];
  for (const id of g.allowed) want.push(id);
  const counts = (id: TowerId) => g.towers.filter((t) => t.type === id).length;
  // build what counters what is coming: the best damage against this wave and the next, a little spread between types
  const coming = [...(g.waves[g.wave - 1] ?? []), ...(g.waves[g.wave] ?? []), ...(g.waves[g.wave + 1] ?? [])];
  const score = (id: TowerId) => { const L = TOWERS[id].levels[0]; let v = 0; for (const grp of coming) v += grp.n * ENEMIES[grp.type].hp * Math.min(1, dpsAgainst(id, L, ENEMIES[grp.type]) / 20); return v / L.cost / (1 + counts(id) * 0.35) + (id === 'kelp' && counts('kelp') < 1 && coming.some((c) => ENEMIES[c.type].spd > 60) ? 50 : 0); };
  const type = want.filter((id) => id !== 'kelp' || counts('kelp') < 2).sort((a, b) => score(b) - score(a))[0];
  // alternate: build when there's room, otherwise upgrade the cheapest tower
  const up = g.towers.filter((t) => isFinite(g.upgradeCost(t, 0))).sort((a, b) => g.upgradeCost(a, 0) - g.upgradeCost(b, 0))[0];
  if (empty.length && type && g.towers.length < Math.min(g.maxTowers, 4 + g.wave)) { if (g.canBuild(type)) g.build(empty[0], type); return; }
  if (up && g.shells >= g.upgradeCost(up, 0)) { g.upgrade(up, (up.spot % 2) as 0 | 1); return; }
  if (empty.length && type && g.canBuild(type) && g.towers.length < g.maxTowers) g.build(empty[0], type);
}

/** Damage per second one tower level deals to one enemy of a type (rule 1: a number in the shop, before you buy). */
export function dpsAgainst(id: TowerId, L: TowerLevel, e: EnemyDef): number {
  const red = L.magic ? e.mr : e.armor;
  if (id === 'cannon' && e.float) return 0;
  if (id === 'kelp') return e.float || e.boss ? 0 : (L.rootDps ?? 0) * (L.root ?? 1) / Math.max(0.1, L.rate);
  if (id === 'beam') return L.dmg * (1 - red) * 0.35 * (L.beams ?? 1); // the beam crosses a walker about a third of the time
  let per = L.dmg * (1 - red);
  if (e.id === 'puffer' && !L.magic) per *= 0.55; // it puffs up against hard hits
  const burn = L.burn ? L.burn * 3 / Math.max(L.rate, 3) : 0;
  return per / Math.max(0.1, L.rate) + burn;
}
/** What does a tower level hit? (kelp's roots never catch floaters or bosses) */
export function hitsWhat(id: TowerId): string { return id === 'kelp' ? 'slows walkers; floaters drift over' : id === 'cannon' ? 'walkers only: floaters drift over the splash' : 'walkers and floaters'; }
