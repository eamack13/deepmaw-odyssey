// Skyward tower defense: the pure simulation. No DOM, no canvas, no Math.random.
// Fixed 1/60 s steps; the renderer reads the public arrays and drains `events`.
import { mulberry32 } from '../../../engine/rng';
import {
  ENEMIES, TOWERS, getMap, towerStats, wavesFor, allowedTowers, MODES,
  type EnemyDef, type EnemyId, type MapDef, type Mode, type Pt, type TowerDef, type TowerId, type TowerStats, type WaveGroup,
} from './data';

export const DT = 1 / 60;
export const WAVE_GAP = 16;          // seconds between a wave finishing spawning and the next auto-starting
export const EARLY_BONUS_PER_SEC = 1.25;
export const SELL_REFUND = 0.6;
export const HERO = { speed: 140, range: 40, dmg: 12, rate: 0.6, hp: 120, regen: 10, regenDelay: 2.5, respawn: 8, radius: 13, slideCd: 18, slideSpeed: 440, slideMax: 280, slideDmg: 45, knock: 45 };

export type SimState = 'ready' | 'running' | 'won' | 'lost';

export interface Enemy {
  uid: number; id: EnemyId; def: EnemyDef; path: number; d: number; off: number;
  x: number; y: number; ang: number; hp: number; maxHp: number; armor: number;
  slowT: number; slowMul: number; rootT: number; rootDps: number; stunT: number; stunResist: number;
  inflateT: number; inflateCd: number; burstT: number; burstCd: number; blindCd: number;
  blocked: boolean; flash: number; t: number; alive: boolean; seed: number;
}
export interface Tower {
  spot: number; id: TowerId; def: TowerDef; tier: number; branch: '' | 'a' | 'b'; st: TowerStats;
  x: number; y: number; cd: number; blindT: number; aim: number; fireT: number; spent: number; targeting: 'first' | 'strong';
}
export interface Projectile {
  kind: 'spike' | 'pearl' | 'bomblet'; x: number; y: number; vx: number; vy: number;
  sx: number; sy: number; tx: number; ty: number; t: number; dur: number; target: number;
  dmg: number; splash: number; pierce: number; shred: number; cluster: number; hit: number[]; alive: boolean;
}
export type Fx =
  | { kind: 'zap'; pts: number[]; t: number; life: number }
  | { kind: 'beam'; x1: number; y1: number; x2: number; y2: number; w: number; t: number; life: number }
  | { kind: 'boom'; x: number; y: number; r: number; t: number; life: number }
  | { kind: 'ink'; x: number; y: number; r: number; t: number; life: number; lamp: boolean }
  | { kind: 'kelp'; x: number; y: number; r: number; t: number; life: number }
  | { kind: 'slide'; x: number; y: number; t: number; life: number };
export type SimEvent =
  | { kind: 'hit'; x: number; y: number; dmg: number; immune?: boolean }
  | { kind: 'kill'; x: number; y: number; bounty: number; id: EnemyId }
  | { kind: 'leak'; lives: number }
  | { kind: 'fire'; tower: TowerId; x: number; y: number }
  | { kind: 'boom'; x: number; y: number }
  | { kind: 'wave'; n: number }
  | { kind: 'bonus'; shells: number }
  | { kind: 'blind'; x: number; y: number; lamp: boolean }
  | { kind: 'heroDown' } | { kind: 'heroUp' } | { kind: 'peck'; x: number; y: number } | { kind: 'slide' }
  | { kind: 'won' } | { kind: 'lost' };

export interface Hero {
  x: number; y: number; tx: number; ty: number; hp: number; maxHp: number; dmg: number; alive: boolean;
  respawnT: number; atkCd: number; block: number; calm: number; face: 1 | -1; abilityCd: number;
  slide: { dx: number; dy: number; left: number; hit: number[] } | null; peckT: number; moving: boolean;
}

interface PathGeom { pts: Pt[]; cum: number[]; len: number }
interface Spawner { groups: WaveGroup[]; gi: number; left: number; timer: number; hpMul: number }

function buildPath(pts: Pt[]): PathGeom {
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { pts, cum, len: cum[cum.length - 1] };
}
export function distToSeg(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy;
  const k = L > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0;
  return Math.hypot(px - ax - dx * k, py - ay - dy * k);
}
export function distToPath(px: number, py: number, pts: Pt[]): number {
  let m = Infinity;
  for (let i = 1; i < pts.length; i++) m = Math.min(m, distToSeg(px, py, pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y));
  return m;
}

export class DefenseSim {
  readonly map: MapDef;
  readonly mode: Mode;
  readonly allowed: TowerId[];
  readonly totalWaves: number;
  readonly maxLives: number;
  state: SimState = 'ready';
  lives: number;
  shells: number;
  /** number of waves started so far (the HUD shows wave X of totalWaves) */
  wave = 0;
  /** seconds until the next wave auto-starts (null while a wave is still spawning or none is left) */
  nextIn: number | null = null;
  time = 0;
  kills = 0;
  enemies: Enemy[] = [];
  towers: (Tower | null)[];
  projectiles: Projectile[] = [];
  fx: Fx[] = [];
  events: SimEvent[] = [];
  hero: Hero;
  private waves: WaveGroup[][];
  private geo: PathGeom[];
  private spawners: Spawner[] = [];
  private acc = 0;
  private uid = 1;
  private R: () => number;

  constructor(mapId: string, mode: Mode, unlocked: string[], seed: number, heroStage: number) {
    this.map = getMap(mapId);
    this.mode = mode;
    this.allowed = allowedTowers(unlocked, mode);
    this.waves = wavesFor(this.map, mode);
    this.totalWaves = this.waves.length;
    this.maxLives = MODES[mode].lives ?? this.map.lives;
    this.lives = this.maxLives;
    this.shells = this.map.shells;
    this.towers = this.map.spots.map(() => null);
    this.geo = this.map.paths.map(buildPath);
    this.R = mulberry32(seed ^ 0x5eed);
    const k = 0.8 + 0.04 * Math.max(0, Math.min(5, heroStage));
    const h = this.map.hero;
    this.hero = { x: h.x, y: h.y, tx: h.x, ty: h.y, hp: HERO.hp * k, maxHp: HERO.hp * k, dmg: HERO.dmg * k, alive: true, respawnT: 0, atkCd: 0, block: 0, calm: 99, face: -1, abilityCd: 0, slide: null, peckT: 0, moving: false };
  }

  get stars(): number {
    if (this.state !== 'won') return 0;
    const f = this.lives / this.maxLives;
    return f >= 0.9 ? 3 : f >= 0.5 ? 2 : 1;
  }
  get wavesCleared(): number { return this.state === 'won' ? this.totalWaves : Math.max(0, this.wave - (this.spawners.length || this.enemies.length ? 1 : 0)); }
  /** Shells you would get for calling the next wave right now. */
  earlyBonus(): number { return this.nextIn !== null && this.state === 'running' ? Math.round(this.nextIn * EARLY_BONUS_PER_SEC) : 0; }
  canCallWave(): boolean { return this.state === 'ready' || (this.state === 'running' && this.nextIn !== null); }
  /** The groups of the wave that would start next (for telegraphs). */
  nextWaveGroups(): WaveGroup[] { return this.waves[this.wave] ?? []; }
  /** The groups of wave i (0-based). */
  waveGroups(i: number): WaveGroup[] { return this.waves[i] ?? []; }
  pathLen(i: number): number { return this.geo[i].len; }

  // ---------------------------------------------------------------- commands
  build(spotIndex: number, towerId: string): boolean {
    if (this.state === 'won' || this.state === 'lost') return false;
    const def = TOWERS[towerId as TowerId], sp = this.map.spots[spotIndex];
    if (!def || !sp || this.towers[spotIndex] || !this.allowed.includes(def.id) || this.shells < def.cost) return false;
    this.shells -= def.cost;
    this.towers[spotIndex] = { spot: spotIndex, id: def.id, def, tier: 0, branch: '', st: towerStats(def, 0, ''), x: sp.x, y: sp.y, cd: 0.2, blindT: 0, aim: -Math.PI / 2, fireT: 0, spent: def.cost, targeting: 'first' };
    return true;
  }
  upgradeCost(spotIndex: number, branch?: 'a' | 'b'): number | null {
    const t = this.towers[spotIndex];
    if (!t || t.tier >= 3) return null;
    if (t.tier < 2) return t.def.ups[t.tier].cost;
    return branch ? t.def.branches[branch === 'a' ? 0 : 1].cost : null;
  }
  upgrade(spotIndex: number, branch?: 'a' | 'b'): boolean {
    if (this.state === 'won' || this.state === 'lost') return false;
    const t = this.towers[spotIndex], c = this.upgradeCost(spotIndex, branch);
    if (!t || c === null || this.shells < c) return false;
    this.shells -= c; t.spent += c; t.tier++;
    if (t.tier === 3) t.branch = branch ?? 'a';
    t.st = towerStats(t.def, t.tier, t.branch);
    return true;
  }
  sellValue(spotIndex: number): number { const t = this.towers[spotIndex]; return t ? Math.floor(t.spent * SELL_REFUND) : 0; }
  sell(spotIndex: number): void {
    const t = this.towers[spotIndex];
    if (!t || this.state === 'won' || this.state === 'lost') return;
    this.shells += this.sellValue(spotIndex); this.towers[spotIndex] = null;
  }
  setTargeting(spotIndex: number, mode: 'first' | 'strong'): void { const t = this.towers[spotIndex]; if (t) t.targeting = mode; }
  moveHero(x: number, y: number): void {
    const h = this.hero; if (!h.alive || h.slide) return;
    h.tx = Math.max(10, Math.min(this.map.w - 10, x)); h.ty = Math.max(10, Math.min(this.map.h - 10, y));
    this.releaseBlock();
  }
  heroAbility(x: number, y: number): boolean {
    const h = this.hero; if (!h.alive || h.abilityCd > 0 || h.slide || this.state === 'won' || this.state === 'lost') return false;
    const dx = x - h.x, dy = y - h.y, L = Math.hypot(dx, dy);
    if (L < 1) return false;
    this.releaseBlock();
    h.slide = { dx: dx / L, dy: dy / L, left: Math.min(HERO.slideMax, Math.max(90, L)), hit: [] };
    h.abilityCd = HERO.slideCd; h.face = dx >= 0 ? 1 : -1;
    this.events.push({ kind: 'slide' });
    return true;
  }
  callNextWave(): void {
    if (this.state === 'ready') { this.state = 'running'; this.startWave(); return; }
    if (!this.canCallWave()) return;
    const b = this.earlyBonus();
    if (b > 0) { this.shells += b; this.events.push({ kind: 'bonus', shells: b }); }
    this.startWave();
  }

  /** Test/debug: put an enemy on a path at distance d. */
  spawn(id: EnemyId, pathIndex = 0, d = 0, hpMul = 1): Enemy {
    const def = ENEMIES[id], hp = def.hp * hpMul;
    const e: Enemy = {
      uid: this.uid++, id, def, path: Math.min(pathIndex, this.geo.length - 1), d, off: (this.R() * 2 - 1) * (def.boss ? 0 : 9), x: 0, y: 0, ang: 0,
      hp, maxHp: hp, armor: def.armor, slowT: 0, slowMul: 1, rootT: 0, rootDps: 0, stunT: 0, stunResist: 0,
      inflateT: 0, inflateCd: def.inflate ? def.inflate.every * (0.5 + this.R()) : 0, burstT: 0, burstCd: def.burst ? def.burst.every * (0.4 + this.R() * 0.6) : 0,
      blindCd: def.blind ? def.blind.every * (0.4 + this.R() * 0.5) : 0, blocked: false, flash: 0, t: this.R() * 10, alive: true, seed: Math.floor(this.R() * 1000),
    };
    this.place(e); this.enemies.push(e);
    return e;
  }
  /** Deal damage to an enemy (armor and puffing applied). Returns damage dealt. */
  hurt(e: Enemy, amount: number, ignoreArmor = false, quiet = false): number {
    if (!e.alive) return 0;
    if (e.inflateT > 0) { if (!quiet) this.ev({ kind: 'hit', x: e.x, y: e.y - e.def.r, dmg: 0, immune: true }); return 0; }
    const dmg = amount * (1 - (ignoreArmor ? 0 : Math.max(0, e.armor)));
    e.hp -= dmg;
    if (!quiet) { e.flash = 1; this.ev({ kind: 'hit', x: e.x, y: e.y - e.def.r, dmg }); }
    if (e.hp <= 0) this.kill(e);
    return dmg;
  }
  /** Slow/root an enemy as Kelp does. Returns false if it is immune. */
  snare(e: Enemy, slow: number, slowTime: number, root: number, rootDps = 0): boolean {
    if (!e.alive || e.def.slowImmune) return false;
    if (e.def.boss) { slow = 1 - (1 - slow) * 0.5; root = 0; rootDps *= 0.5; }
    e.slowMul = Math.min(e.slowT > 0 ? e.slowMul : 1, slow); e.slowT = Math.max(e.slowT, slowTime);
    if (root > 0 && e.rootT <= 0) { e.rootT = root; e.rootDps = rootDps; }
    return true;
  }

  // ---------------------------------------------------------------- stepping
  step(dt: number): void {
    this.acc += Math.min(dt, 0.25);
    while (this.acc >= DT) { this.acc -= DT; this.tick(); }
  }

  private ev(e: SimEvent): void { if (this.events.length > 600) this.events.splice(0, 200); this.events.push(e); }

  private startWave(): void {
    if (this.wave >= this.totalWaves) return;
    const hpMul = this.map.hpScale * MODES[this.mode].hpMul * (1 + this.map.hpRamp * this.wave);
    this.spawners.push({ groups: this.waves[this.wave], gi: 0, left: this.waves[this.wave][0]?.[1] ?? 0, timer: 0, hpMul });
    this.wave++; this.nextIn = null;
    this.ev({ kind: 'wave', n: this.wave });
  }

  private place(e: Enemy): void {
    const g = this.geo[e.path], d = Math.max(0, Math.min(g.len, e.d));
    let i = 1; while (i < g.pts.length - 1 && g.cum[i] < d) i++;
    const a = g.pts[i - 1], b = g.pts[i], seg = g.cum[i] - g.cum[i - 1], k = seg > 0 ? (d - g.cum[i - 1]) / seg : 0;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    e.ang = ang; e.x = a.x + (b.x - a.x) * k - Math.sin(ang) * e.off; e.y = a.y + (b.y - a.y) * k + Math.cos(ang) * e.off;
  }

  private releaseBlock(): void {
    const h = this.hero;
    if (h.block) { const e = this.byUid(h.block); if (e) e.blocked = false; h.block = 0; }
  }
  private byUid(u: number): Enemy | undefined { for (const e of this.enemies) if (e.uid === u && e.alive) return e; return undefined; }

  private kill(e: Enemy): void {
    e.alive = false; e.blocked = false;
    this.shells += e.def.bounty; this.kills++;
    this.ev({ kind: 'kill', x: e.x, y: e.y, bounty: e.def.bounty, id: e.id });
    if (e.def.split) for (let i = 0; i < e.def.split.n; i++) {
      const c = this.spawn(e.def.split.into, e.path, Math.max(0, e.d + (i - (e.def.split.n - 1) / 2) * 14), e.maxHp / e.def.hp);
      c.stunT = 0.25;
    }
    if (this.hero.block === e.uid) this.hero.block = 0;
  }

  private tick(): void {
    if (this.state !== 'running') { if (this.state === 'ready') this.heroTick(); this.ageFx(); return; }
    this.time += DT;
    this.spawnTick();
    this.enemyTick();
    this.heroTick();
    for (const t of this.towers) if (t) this.towerTick(t);
    this.projTick();
    this.ageFx();
    this.enemies = this.enemies.filter((e) => e.alive);
    this.projectiles = this.projectiles.filter((p) => p.alive);
    if (this.lives <= 0) { this.lives = 0; this.state = 'lost'; this.ev({ kind: 'lost' }); return; }
    if (this.wave >= this.totalWaves && !this.spawners.length && !this.enemies.length) { this.state = 'won'; this.nextIn = null; this.ev({ kind: 'won' }); }
  }

  private spawnTick(): void {
    for (const s of this.spawners) {
      s.timer -= DT;
      while (s.timer <= 0 && s.gi < s.groups.length) {
        const [id, , spacing, path] = s.groups[s.gi];
        this.spawn(id, path, 0, s.hpMul);
        s.left--; s.timer += spacing;
        if (s.left <= 0) { s.gi++; if (s.gi < s.groups.length) { s.left = s.groups[s.gi][1]; s.timer += 0.8; } }
      }
    }
    const before = this.spawners.length;
    this.spawners = this.spawners.filter((s) => s.gi < s.groups.length);
    if (before && !this.spawners.length && this.wave < this.totalWaves) this.nextIn = WAVE_GAP;
    if (this.nextIn !== null) { this.nextIn -= DT; if (this.nextIn <= 0) { this.nextIn = null; this.startWave(); } }
  }

  private enemyTick(): void {
    const h = this.hero;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const def = e.def;
      e.t += DT; e.flash = Math.max(0, e.flash - DT * 5);
      e.stunResist = Math.max(0, e.stunResist - DT);
      if (e.slowT > 0) { e.slowT -= DT; if (e.slowT <= 0) e.slowMul = 1; }
      if (def.inflate) {
        if (e.inflateT > 0) e.inflateT -= DT;
        else if ((e.inflateCd -= DT) <= 0) { e.inflateT = def.inflate.dur; e.inflateCd = def.inflate.every; }
      }
      if (def.burst) {
        if (e.burstT > 0) e.burstT -= DT;
        else if ((e.burstCd -= DT) <= 0) { e.burstT = def.burst.dur; e.burstCd = def.burst.every; }
      }
      if (def.blind && e.d > 40) {
        e.blindCd -= DT;
        if (e.blindCd <= 0) {
          const r = def.blind.radius; let any = false;
          for (const t of this.towers) if (t && Math.hypot(t.x - e.x, t.y - e.y) < r) { t.blindT = Math.max(t.blindT, def.blind.dur); any = true; }
          if (any || def.boss) {
            e.blindCd = def.blind.every;
            this.fx.push({ kind: 'ink', x: e.x, y: e.y, r, t: 0, life: 0.9, lamp: !!def.boss });
            this.ev({ kind: 'blind', x: e.x, y: e.y, lamp: !!def.boss });
          } else e.blindCd = 0.5;
        }
      }
      if (e.rootT > 0) { e.rootT -= DT; if (e.rootDps > 0) this.hurt(e, e.rootDps * DT, false, true); if (!e.alive) continue; }
      if (e.stunT > 0) { e.stunT -= DT; continue; }
      if (e.blocked) {
        if (h.alive && h.block === e.uid) {
          h.hp -= def.atk * DT; h.calm = 0;
          if (h.hp <= 0) this.heroDown();
        } else e.blocked = false;
        continue;
      }
      if (e.rootT > 0) continue;
      let sp = def.speed * (e.slowT > 0 ? e.slowMul : 1);
      if (e.burstT > 0 && def.burst) sp *= def.burst.mult;
      if (e.inflateT > 0) sp *= 0.6;
      e.d += sp * DT;
      if (e.d >= this.geo[e.path].len) {
        e.alive = false; const L = def.lives ?? 1;
        this.lives -= L; this.ev({ kind: 'leak', lives: L });
        if (h.block === e.uid) h.block = 0;
        continue;
      }
      this.place(e);
    }
  }

  private heroDown(): void {
    const h = this.hero;
    this.releaseBlock(); h.alive = false; h.hp = 0; h.respawnT = HERO.respawn; h.slide = null;
    this.ev({ kind: 'heroDown' });
  }

  private heroTick(): void {
    const h = this.hero;
    h.abilityCd = Math.max(0, h.abilityCd - DT); h.peckT = Math.max(0, h.peckT - DT); h.atkCd = Math.max(0, h.atkCd - DT);
    if (!h.alive) {
      h.respawnT -= DT;
      if (h.respawnT <= 0) { h.alive = true; h.hp = h.maxHp; h.x = h.tx = this.map.hero.x; h.y = h.ty = this.map.hero.y; this.ev({ kind: 'heroUp' }); }
      return;
    }
    if (h.slide) {
      const s = h.slide, step = Math.min(s.left, HERO.slideSpeed * DT);
      h.x = Math.max(10, Math.min(this.map.w - 10, h.x + s.dx * step)); h.y = Math.max(10, Math.min(this.map.h - 10, h.y + s.dy * step)); s.left -= step;
      if (Math.floor(s.left / 30) !== Math.floor((s.left + step) / 30)) this.fx.push({ kind: 'slide', x: h.x, y: h.y, t: 0, life: 0.6 });
      for (const e of this.enemies) {
        if (!e.alive || s.hit.includes(e.uid) || Math.hypot(e.x - h.x, e.y - h.y) > e.def.r + 18) continue;
        s.hit.push(e.uid);
        this.hurt(e, HERO.slideDmg * (h.dmg / HERO.dmg));
        if (e.alive) { e.d = Math.max(0, e.d - HERO.knock * (e.def.boss ? 0.25 : 1)); e.stunT = Math.max(e.stunT, e.def.boss ? 0.1 : 0.5); this.place(e); }
      }
      if (s.left <= 0) { h.slide = null; h.tx = h.x; h.ty = h.y; }
      return;
    }
    const dx = h.tx - h.x, dy = h.ty - h.y, L = Math.hypot(dx, dy);
    h.moving = L > 2;
    if (h.moving) {
      const st = Math.min(L, HERO.speed * DT); h.x += dx / L * st; h.y += dy / L * st;
      if (Math.abs(dx) > 1) h.face = dx > 0 ? 1 : -1;
      h.calm += DT;
    } else {
      let blk = h.block ? this.byUid(h.block) : undefined;
      if (!blk) {
        h.block = 0; let best = Infinity;
        for (const e of this.enemies) {
          if (!e.alive || e.blocked || e.def.unblockable) continue;
          const dd = Math.hypot(e.x - h.x, e.y - h.y);
          if (dd < HERO.radius + e.def.r + 6 && dd < best) { best = dd; blk = e; }
        }
        if (blk) { blk.blocked = true; h.block = blk.uid; }
      }
      let tgt: Enemy | undefined = blk;
      if (!tgt) {
        let best = HERO.range;
        for (const e of this.enemies) { if (!e.alive) continue; const dd = Math.hypot(e.x - h.x, e.y - h.y) - e.def.r; if (dd < best) { best = dd; tgt = e; } }
      }
      if (tgt) {
        h.calm = 0; h.face = tgt.x >= h.x ? 1 : -1;
        if (h.atkCd <= 0) { h.atkCd = HERO.rate; h.peckT = 0.18; this.hurt(tgt, h.dmg); this.ev({ kind: 'peck', x: tgt.x, y: tgt.y }); }
      } else h.calm += DT;
    }
    if (h.calm > HERO.regenDelay) h.hp = Math.min(h.maxHp, h.hp + HERO.regen * DT);
  }

  private inRange(t: Tower, extra = 0): Enemy[] {
    const out: Enemy[] = [], R = t.st.range + extra;
    for (const e of this.enemies) if (e.alive && Math.hypot(e.x - t.x, e.y - t.y) <= R + e.def.r * 0.5) out.push(e);
    return out;
  }
  private pick(t: Tower, list: Enemy[]): Enemy | undefined {
    let best: Enemy | undefined, bv = -Infinity;
    for (const e of list) {
      const v = t.targeting === 'strong' ? e.hp + (e.inflateT > 0 ? -1e6 : 0) : e.d - this.geo[e.path].len + (e.inflateT > 0 ? -1e4 : 0);
      if (v > bv) { bv = v; best = e; }
    }
    return best;
  }

  private towerTick(t: Tower): void {
    t.fireT = Math.max(0, t.fireT - DT);
    if (t.blindT > 0) { t.blindT -= DT; return; }
    t.cd -= DT;
    if (t.cd > 0) return;
    const st = t.st;
    if (t.id === 'kelp') {
      const cands = this.inRange(t).filter((e) => !e.def.slowImmune && e.rootT <= 0);
      const tgt = this.pick(t, cands); if (!tgt) return;
      const area = st.area ?? 45, near = cands.filter((e) => Math.hypot(e.x - tgt.x, e.y - tgt.y) <= area).sort((a, b) => Math.hypot(a.x - tgt.x, a.y - tgt.y) - Math.hypot(b.x - tgt.x, b.y - tgt.y)).slice(0, st.targets ?? 4);
      for (const e of near) { this.snare(e, st.slow ?? 0.5, st.slowTime ?? 1.8, st.root ?? 0, st.dps ?? 0); this.hurt(e, st.dmg); }
      this.fx.push({ kind: 'kelp', x: tgt.x, y: tgt.y, r: area, t: 0, life: Math.max(0.6, st.root ?? 0.6) });
      this.fire(t, tgt);
      return;
    }
    const list = this.inRange(t), tgt = this.pick(t, list);
    if (!tgt) return;
    this.fire(t, tgt);
    if (t.id === 'coral') {
      const sp = 900, eta = Math.hypot(tgt.x - t.x, tgt.y - t.y) / sp;
      const fut = { ...tgt }; fut.d = tgt.d + this.speedOf(tgt) * eta; this.place(fut);
      const a = Math.atan2(fut.y - t.y, fut.x - t.x); t.aim = a;
      this.projectiles.push({ kind: 'spike', x: t.x + Math.cos(a) * 14, y: t.y - 14 + Math.sin(a) * 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, sx: 0, sy: 0, tx: 0, ty: 0, t: 0, dur: (st.range * 1.35) / sp, target: tgt.uid, dmg: st.dmg, splash: 0, pierce: st.pierce ?? 1, shred: st.shred ?? 0, cluster: 0, hit: [], alive: true });
    } else if (t.id === 'pearl') {
      t.aim = Math.atan2(tgt.y - t.y, tgt.x - t.x);
      this.projectiles.push({ kind: 'pearl', x: t.x, y: t.y - 16, vx: 0, vy: 0, sx: t.x, sy: t.y - 16, tx: tgt.x, ty: tgt.y, t: 0, dur: 0.5 + Math.hypot(tgt.x - t.x, tgt.y - t.y) / 900, target: tgt.uid, dmg: st.dmg, splash: st.splash ?? 50, pierce: 0, shred: 0, cluster: st.cluster ?? 0, hit: [], alive: true });
    } else if (t.id === 'jelly') {
      const hit: Enemy[] = [tgt]; let cur = tgt, dmg = st.dmg;
      const pts = [t.x, t.y - 22, tgt.x, tgt.y];
      while (hit.length < (st.chains ?? 3)) {
        let nx: Enemy | undefined, bd = st.chainRange ?? 75;
        for (const e of this.enemies) { if (!e.alive || hit.includes(e)) continue; const d = Math.hypot(e.x - cur.x, e.y - cur.y); if (d < bd) { bd = d; nx = e; } }
        if (!nx) break;
        hit.push(nx); pts.push(nx.x, nx.y); cur = nx;
      }
      for (const e of hit) {
        this.hurt(e, dmg); dmg *= 0.85;
        if (e.alive && (st.stun ?? 0) > 0 && e.stunResist <= 0) { const s = (st.stun ?? 0) * (e.def.boss ? 0.2 : 1); e.stunT = Math.max(e.stunT, s); e.stunResist = s + 0.6; }
      }
      this.fx.push({ kind: 'zap', pts, t: 0, life: 0.22 });
      t.aim = Math.atan2(tgt.y - t.y, tgt.x - t.x);
    } else if (t.id === 'beam') {
      const a = Math.atan2(tgt.y - (t.y - 30), tgt.x - t.x); t.aim = a;
      const x1 = t.x, y1 = t.y - 30, L = st.range + 60, x2 = x1 + Math.cos(a) * L, y2 = y1 + Math.sin(a) * L, w = st.width ?? 16;
      for (const e of this.enemies) {
        if (!e.alive || distToSeg(e.x, e.y, x1, y1, x2, y2) > w / 2 + e.def.r) continue;
        this.hurt(e, st.dmg, !!st.ignoreArmor);
        if (e.alive && st.dazzle && !e.def.boss) { e.slowMul = Math.min(e.slowT > 0 ? e.slowMul : 1, 0.6); e.slowT = Math.max(e.slowT, st.dazzle); }
      }
      this.fx.push({ kind: 'beam', x1, y1, x2, y2, w, t: 0, life: 0.35 });
    }
  }
  private fire(t: Tower, tgt: Enemy): void {
    t.cd = t.st.rate; t.fireT = 0.2;
    this.ev({ kind: 'fire', tower: t.id, x: tgt.x, y: tgt.y });
  }
  private speedOf(e: Enemy): number {
    if (e.stunT > 0 || e.rootT > 0 || e.blocked) return 0;
    let s = e.def.speed * (e.slowT > 0 ? e.slowMul : 1);
    if (e.burstT > 0 && e.def.burst) s *= e.def.burst.mult;
    return s;
  }

  private projTick(): void {
    const add: Projectile[] = [];
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      p.t += DT;
      if (p.kind === 'spike') {
        p.x += p.vx * DT; p.y += p.vy * DT;
        for (const e of this.enemies) {
          if (!e.alive || p.hit.includes(e.uid) || Math.hypot(e.x - p.x, e.y - p.y) > e.def.r + 6) continue;
          p.hit.push(e.uid);
          this.hurt(e, p.dmg);
          if (p.shred && e.alive) e.armor = Math.max(0, e.armor - p.shred);
          if (p.hit.length >= p.pierce) { p.alive = false; break; }
        }
        if (p.t >= p.dur) p.alive = false;
      } else {
        const tg = p.kind === 'pearl' ? this.byUid(p.target) : undefined;
        if (tg) { p.tx = tg.x; p.ty = tg.y; }
        const k = Math.min(1, p.t / p.dur);
        p.x = p.sx + (p.tx - p.sx) * k; p.y = p.sy + (p.ty - p.sy) * k - Math.sin(k * Math.PI) * (p.kind === 'pearl' ? 70 : 25);
        if (k >= 1) {
          p.alive = false;
          for (const e of this.enemies) if (e.alive && Math.hypot(e.x - p.tx, e.y - p.ty) <= p.splash + e.def.r * 0.5) this.hurt(e, p.dmg);
          this.fx.push({ kind: 'boom', x: p.tx, y: p.ty, r: p.splash, t: 0, life: 0.35 });
          this.ev({ kind: 'boom', x: p.tx, y: p.ty });
          for (let i = 0; i < p.cluster; i++) {
            const a = (i / p.cluster) * Math.PI * 2 + this.R(), r = 30 + this.R() * 25;
            add.push({ kind: 'bomblet', x: p.tx, y: p.ty, vx: 0, vy: 0, sx: p.tx, sy: p.ty, tx: p.tx + Math.cos(a) * r, ty: p.ty + Math.sin(a) * r, t: 0, dur: 0.3 + this.R() * 0.15, target: 0, dmg: p.dmg * 0.45, splash: 32, pierce: 0, shred: 0, cluster: 0, hit: [], alive: true });
          }
        }
      }
    }
    for (const p of add) this.projectiles.push(p);
  }

  private ageFx(): void {
    for (const f of this.fx) f.t += DT;
    if (this.fx.length) this.fx = this.fx.filter((f) => f.t < f.life);
  }
}
