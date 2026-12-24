// The Nest Defense simulation. Pure logic (no drawing), so a bot can play it in unit tests.
import { ENEMIES, MAPS, TOWERS, parseWave, pathLength, pointAt, starsFor, type EnemyDef, type EnemyId, type MapDef, type SpawnGroup, type TowerId, type TowerLevel } from './defenseData';
import { mulberry32 } from '../../engine/rng';

export type Mode = 'normal' | 'heroic' | 'iron';
export interface Enemy { id: number; def: EnemyDef; hp: number; maxHp: number; path: number; d: number; x: number; y: number; ang: number; slow: number; root: number; stun: number; burn: number; burnT: number; puff: number; shred: number; blocked: boolean; dead: boolean; leaked: boolean; hitT: number }
export type Prio = 'first' | 'strong' | 'close';
export interface Tower { spot: number; type: TowerId; lvl: number; branch: -1 | 0 | 1; cd: number; ang: number; spent: number; aim: number; prio?: Prio }
/** what to snapshot at the start of each wave, so a lost match can be retried from a few waves back */
export interface WaveSnap { wave: number; shells: number; eggs: number; towers: Tower[] }
export interface Shot { kind: 'dart' | 'pearl'; x: number; y: number; tx: number; ty: number; t: number; dur: number; target: number; dmg: number; splash: number; burn: number; magic: boolean; sx: number; sy: number }
export interface Fx { kind: 'zap' | 'boom' | 'text' | 'root' | 'flop' | 'bomb' | 'plane' | 'puff'; x: number; y: number; t: number; dur: number; pts?: { x: number; y: number }[]; r?: number; text?: string; col?: string }
export interface Hero { x: number; y: number; tx: number; ty: number; hp: number; maxHp: number; dmg: number; cd: number; dead: number; face: number; walk: number; flopCd: number; strikeCd: number; target: number | null; hurt: number }

export const FLOP_CD = 14, STRIKE_CD = 24;

export class Defense {
  readonly map: MapDef;
  readonly mode: Mode;
  shells: number;
  eggs: number;
  readonly eggsMax: number;
  wave = 0; // waves started
  readonly waves: SpawnGroup[][];
  enemies: Enemy[] = [];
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
  private spawnQ: { at: number; type: EnemyId; path: number }[] = [];
  private uid = 1;
  private R: () => number;
  readonly pathLens: number[];
  readonly allowed: TowerId[];
  readonly maxTowers: number;
  readonly hpMul: number;

  constructor(mapIndex: number, mode: Mode, opts: { morph: number; towers: TowerId[]; seed?: number }) {
    this.map = MAPS[mapIndex];
    this.mode = mode;
    this.R = mulberry32(opts.seed ?? 1234);
    this.eggsMax = mode === 'normal' ? 20 : 3;
    this.eggs = this.eggsMax;
    this.shells = this.map.shells + (mode === 'iron' ? 200 : 0);
    this.hpMul = mode === 'heroic' ? 1.45 : mode === 'iron' ? 1.25 : 1;
    this.allowed = mode === 'iron' ? opts.towers.slice(0, 3) : opts.towers.slice();
    this.maxTowers = mode === 'iron' ? 5 : 99;
    let ws = this.map.waves.map(parseWave);
    if (mode === 'heroic') ws = [...ws, ws[ws.length - 1].map((g) => ({ ...g, n: Math.ceil(g.n * 1.5), gap: g.gap * 0.8 }))];
    if (mode === 'iron') { // one long, relentless wave: everything at once
      const all: SpawnGroup[] = []; let off = 0;
      ws.forEach((w) => { w.forEach((g) => all.push({ ...g, delay: g.delay + off })); off += 9; });
      ws = [all];
    }
    this.waves = ws;
    this.pathLens = this.map.paths.map(pathLength);
    const m = opts.morph;
    const nest = this.map.nest;
    this.hero = { x: nest[0] - 90, y: nest[1] - 30, tx: nest[0] - 90, ty: nest[1] - 30, hp: 0, maxHp: 140 + 30 * m, dmg: 9 + 3 * m, cd: 0, dead: 0, face: -1, walk: 0, flopCd: 0, strikeCd: 0, target: null, hurt: 0 };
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
    this.towers.push({ spot, type, lvl: 0, branch: -1, cd: 0.3, ang: 0, spent: c, aim: 0, prio: 'first' });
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
  sell(t: Tower) { this.shells += Math.floor(t.spent * 0.6); this.towers = this.towers.filter((x) => x !== t); }
  spotPos(i: number) { const p = this.map.spots[i]; return { x: p[0], y: p[1] }; }
  moveHero(x: number, y: number) { if (this.hero.dead > 0) return; this.hero.tx = Math.max(10, Math.min(990, x)); this.hero.ty = Math.max(10, Math.min(630, y)); this.hero.target = null; }
  /** Belly Flop: a slam around the hero. */
  flop(): boolean {
    const h = this.hero;
    if (h.flopCd > 0 || h.dead > 0) return false;
    h.flopCd = FLOP_CD;
    for (const e of this.enemies) if (!e.dead && Math.hypot(e.x - h.x, e.y - h.y) < 85) { this.damage(e, 70 + h.dmg * 2, false); e.stun = Math.max(e.stun, 1.2); }
    this.fx.push({ kind: 'flop', x: h.x, y: h.y, t: 0, dur: 0.6, r: 85 });
    return true;
  }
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
    for (const g of w) for (let k = 0; k < g.n; k++) this.spawnQ.push({ at: this.t + g.delay + k * g.gap, type: g.type, path: Math.min(g.path, this.map.paths.length - 1) });
    this.spawnQ.sort((a, b) => a.at - b.at);
  }

  // ---------------------------------------------------------------- simulation
  step(dt: number) {
    if (this.state !== 'play') { this.tickFx(dt); return; }
    this.t += dt; this.waveT += dt;
    // spawns
    while (this.spawnQ.length && this.spawnQ[0].at <= this.t) { const q = this.spawnQ.shift()!; this.spawn(q.type, q.path); }
    // next wave timer: starts once this wave has finished spawning
    if (!this.spawnQ.length && this.wave < this.waves.length) {
      // the next wave waits for the player; the window only sets the call-early bonus
      if (this.nextIn < 0) this.nextIn = Defense.NEXT_WINDOW;
      if (this.nextIn > 0) this.nextIn = Math.max(0, this.nextIn - dt);
    }
    this.stepHero(dt);
    this.stepEnemies(dt);
    this.stepTowers(dt);
    this.stepShots(dt);
    this.tickFx(dt);
    this.enemies = this.enemies.filter((e) => !e.dead && !e.leaked);
    if (this.eggs <= 0) { this.eggs = 0; this.state = 'lost'; }
    else if (this.wave >= this.waves.length && !this.spawnQ.length && !this.enemies.length) this.state = 'won';
  }
  get stars() { return this.state === 'won' ? starsFor(this.eggs, this.eggsMax) : 0; }

  private spawn(type: EnemyId, path: number) {
    const def = ENEMIES[type], hp = Math.round(def.hp * this.hpMul * (1 + this.wave * 0.03));
    const p = pointAt(this.map.paths[path], 0);
    this.enemies.push({ id: this.uid++, def, hp, maxHp: hp, path, d: 0, x: p.x, y: p.y, ang: p.ang, slow: 0, root: 0, stun: 0, burn: 0, burnT: 0, puff: 0, shred: 0, blocked: false, dead: false, leaked: false, hitT: 0 });
  }
  private stepEnemies(dt: number) {
    const h = this.hero;
    // kelp slows are recomputed every frame
    for (const e of this.enemies) e.slow = 0;
    for (const t of this.towers) {
      if (t.type !== 'kelp') continue;
      const L = this.level(t), sp = this.spotPos(t.spot);
      for (const e of this.enemies) if (!e.def.float && Math.hypot(e.x - sp.x, e.y - sp.y) < (L.slowR ?? 0)) e.slow = Math.max(e.slow, L.slow ?? 0);
    }
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.hitT = Math.max(0, e.hitT - dt); e.puff = Math.max(0, e.puff - dt); e.shred = Math.max(0, e.shred - dt * 0.2);
      if (e.burnT > 0) { e.burnT -= dt; this.damage(e, e.burn * dt, true, true); }
      if (e.root > 0) e.root -= dt;
      if (e.stun > 0) { e.stun -= dt; continue; }
      // the hero blocks one enemy at a time, like a shield-wall of one very small penguin
      e.blocked = false;
      if (h.dead <= 0 && !e.def.float && Math.hypot(e.x - h.x, e.y - h.y) < 30 + e.def.r) {
        if (h.target === null || h.target === e.id || !this.enemies.some((o) => o.id === h.target && !o.dead)) { h.target = e.id; e.blocked = true; }
      }
      if (e.blocked) { h.hp -= e.def.dps * dt; h.hurt = 0.2; if (h.hp <= 0) { h.dead = 9; h.hp = 0; h.target = null; } continue; }
      if (e.root > 0) continue;
      const spd = e.def.spd * (1 - e.slow);
      e.d += spd * dt;
      const p = pointAt(this.map.paths[e.path], e.d);
      e.x = p.x; e.y = p.y; e.ang = p.ang;
      if (e.d >= this.pathLens[e.path]) { e.leaked = true; this.eggs -= e.def.eggs; this.leaks++; this.leaksBy[e.def.id] = (this.leaksBy[e.def.id] ?? 0) + 1; this.fx.push({ kind: 'text', x: this.map.nest[0], y: this.map.nest[1] - 40, t: 0, dur: 1.2, text: `-${e.def.eggs} egg${e.def.eggs > 1 ? 's' : ''}`, col: '#ff6a6a' }); }
    }
  }
  private stepHero(dt: number) {
    const h = this.hero;
    h.flopCd = Math.max(0, h.flopCd - dt); h.strikeCd = Math.max(0, h.strikeCd - dt); h.hurt = Math.max(0, h.hurt - dt);
    if (h.dead > 0) { h.dead -= dt; if (h.dead <= 0) { h.hp = h.maxHp; h.x = h.tx = this.map.nest[0] - 90; h.y = h.ty = this.map.nest[1] - 30; } return; }
    h.hp = Math.min(h.maxHp, h.hp + dt * 4);
    const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy);
    if (d > 3 && h.target === null) { const sp = 130 * dt; h.x += (dx / d) * Math.min(sp, d); h.y += (dy / d) * Math.min(sp, d); h.face = dx < 0 ? -1 : 1; h.walk += dt * 12; }
    // slap whatever is close
    h.cd -= dt;
    if (h.cd <= 0) {
      let best: Enemy | null = null, bd = 46;
      for (const e of this.enemies) { const dd = Math.hypot(e.x - h.x, e.y - h.y) - e.def.r; if (!e.dead && dd < bd) { bd = dd; best = e; } }
      if (best) { this.damage(best, h.dmg, false); h.cd = 0.7; h.face = best.x < h.x ? -1 : 1; }
    }
  }
  private stepTowers(dt: number) {
    for (const t of this.towers) {
      const L = this.level(t), sp = this.spotPos(t.spot);
      if (t.type === 'beam') { // a turning beam: damage along a line
        t.ang += dt * 1.1;
        const beams = L.beams ?? 1;
        for (let b = 0; b < beams; b++) {
          const a = t.ang + (b * Math.PI * 2) / beams, ux = Math.cos(a), uy = Math.sin(a);
          for (const e of this.enemies) {
            if (e.dead) continue;
            const rx = e.x - sp.x, ry = e.y - sp.y, along = rx * ux + ry * uy;
            if (along < 0 || along > L.range) continue;
            if (Math.abs(rx * uy - ry * ux) < 16 + e.def.r) { this.damage(e, L.dmg * dt, true, true); if (L.shred) e.shred = Math.max(e.shred, L.shred); }
          }
        }
        continue;
      }
      t.cd -= dt;
      if (t.cd > 0) continue;
      const inRange = this.enemies.filter((e) => !e.dead && Math.hypot(e.x - sp.x, e.y - sp.y) < L.range).sort((a, b) => (b.d / this.pathLens[b.path]) - (a.d / this.pathLens[a.path]));
      if (!inRange.length) continue;
      if (t.prio === 'strong') inRange.sort((a, b) => b.hp - a.hp);
      else if (t.prio === 'close') inRange.sort((a, b) => Math.hypot(a.x - sp.x, a.y - sp.y) - Math.hypot(b.x - sp.x, b.y - sp.y));
      const tg = inRange[0];
      t.aim = Math.atan2(tg.y - sp.y, tg.x - sp.x);
      t.cd = L.rate;
      switch (t.type) {
        case 'coral':
          for (const e of inRange.slice(0, L.targets ?? 1)) this.shots.push({ kind: 'dart', x: sp.x, y: sp.y - 20, sx: sp.x, sy: sp.y - 20, tx: e.x, ty: e.y, t: 0, dur: 0.22, target: e.id, dmg: L.dmg, splash: 0, burn: L.burn ?? 0, magic: false });
          break;
        case 'cannon': {
          // lead the target a little
          const lead = pointAt(this.map.paths[tg.path], tg.d + tg.def.spd * (1 - tg.slow) * 0.8 * (tg.root > 0 || tg.stun > 0 || tg.blocked ? 0 : 1));
          this.shots.push({ kind: 'pearl', x: sp.x, y: sp.y - 18, sx: sp.x, sy: sp.y - 18, tx: lead.x, ty: lead.y, t: 0, dur: L.rate < 1 ? 0.45 : 0.8, target: -1, dmg: L.dmg, splash: L.splash ?? 40, burn: 0, magic: false });
          break;
        }
        case 'jelly': {
          const pts = [{ x: sp.x, y: sp.y - 22 }];
          const hit = new Set<number>();
          let cur: Enemy | undefined = tg;
          for (let k = 0; k < (L.chain ?? 1) && cur; k++) {
            hit.add(cur.id); pts.push({ x: cur.x, y: cur.y });
            this.damage(cur, L.dmg * (k === 0 ? 1 : 0.75), true);
            if (L.stun) cur.stun = Math.max(cur.stun, L.stun);
            const from: Enemy = cur;
            cur = this.enemies.filter((e) => !e.dead && !hit.has(e.id) && Math.hypot(e.x - from.x, e.y - from.y) < 90).sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
          }
          this.fx.push({ kind: 'zap', x: sp.x, y: sp.y, t: 0, dur: 0.25, pts });
          break;
        }
        case 'kelp': {
          const cand = inRange.filter((e) => !e.def.float && e.root <= 0 && !e.def.boss);
          if (cand.length) { const e = cand[0]; e.root = L.root ?? 1; this.fx.push({ kind: 'root', x: e.x, y: e.y, t: 0, dur: L.root ?? 1 }); if (L.rootDps) { e.burn = Math.max(e.burn, L.rootDps); e.burnT = Math.max(e.burnT, L.root ?? 1); } }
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
        if (s.kind === 'dart') { if (e) { this.damage(e, s.dmg, false); if (s.burn) { e.burn = s.burn; e.burnT = 3; } } }
        else {
          for (const o of this.enemies) if (!o.dead && !o.def.float && Math.hypot(o.x - s.tx, o.y - s.ty) < s.splash + o.def.r) this.damage(o, s.dmg, false); // pearls burst on the sand: floaters drift over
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
        for (const e of this.enemies) if (!e.dead && Math.hypot(e.x - f.x, e.y - f.y) < (f.r ?? 60) + e.def.r) this.damage(e, 95, false);
      }
    }
    this.fx = this.fx.filter((f) => f.t < f.dur);
  }
  /** A fresh match that starts at the beginning of wave `k`, with the towers, shells and eggs you had then. */
  static retryFrom(src: Defense, k: number, opts: { morph: number; towers: TowerId[]; seed?: number }): Defense {
    const g = new Defense(src.map.i, src.mode, opts), snap = src.snaps.find((x) => x.wave === k) ?? src.snaps[0];
    if (!snap) return g;
    g.shells = snap.shells; g.eggs = snap.eggs; g.towers = snap.towers.map((t) => ({ ...t, cd: 0.3 }));
    g.snaps = src.snaps.filter((x) => x.wave < snap.wave);
    g.wave = snap.wave; g.state = snap.wave > 0 ? 'play' : 'ready'; g.nextIn = snap.wave > 0 ? 0 : -1;
    return g;
  }
  /** Can the next wave be sent now (everything of this wave has spawned)? */
  get canCallNext() { return this.state === 'play' && this.nextIn >= 0 && !this.spawnQ.length && this.wave < this.waves.length; }
  damage(e: Enemy, amt: number, magic: boolean, quiet = false) {
    if (e.dead) return;
    let red = magic ? e.def.mr : Math.max(0, e.def.armor - e.shred);
    if (e.def.id === 'puffer') { if (e.puff > 0 && !magic) red = Math.max(red, 0.6); else if (!quiet && e.puff === 0) { e.puff = 1.4; this.fx.push({ kind: 'puff', x: e.x, y: e.y, t: 0, dur: 0.4 }); } }
    e.hp -= amt * (1 - red);
    if (!quiet) e.hitT = 0.12;
    if (e.hp <= 0) {
      e.dead = true; this.kills++;
      this.shells += e.def.bounty;
      if (this.hero.target === e.id) this.hero.target = null;
      this.fx.push({ kind: 'text', x: e.x, y: e.y - 18, t: 0, dur: 0.9, text: `+${e.def.bounty}`, col: '#ffe27a' });
    }
    void this.R;
  }
}

/** A bot that builds and upgrades sensibly. Used by unit tests and the e2e playthroughs. */
export function botTurn(g: Defense, skill = 1) {
  if (g.state === 'ready') g.startWaves();
  if (g.canCallNext && (g.nextIn <= Defense.NEXT_WINDOW - 14 || (!g.enemies.length && g.nextIn <= Defense.NEXT_WINDOW - 4))) g.callEarly(); // the bot: once the field is clear, or after 14 s (the old timer's pace)
  const h = g.hero;
  // the hero stands near the front enemy that is closest to the nest
  if (skill > 0 && h.dead <= 0) {
    const front = g.enemies.filter((e) => !e.def.float).sort((a, b) => b.d / g.pathLens[b.path] - a.d / g.pathLens[a.path])[0];
    if (front && h.target === null) g.moveHero(front.x, front.y);
  }
  if (h.flopCd <= 0 && g.enemies.filter((e) => Math.hypot(e.x - h.x, e.y - h.y) < 80).length >= 2) g.flop();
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
