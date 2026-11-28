import { describe, it, expect } from 'vitest';
import { DefenseSim, distToPath } from '../../src/realms/skyward/defense/sim';
import { MAPS, TOWERS, ENEMIES, allowedTowers, wavesFor, type Mode, type Pt, type TowerId } from '../../src/realms/skyward/defense/data';

const ALL = ['coral', 'pearl', 'jelly', 'kelp', 'beam'];

function pathLen(pts: Pt[]): number { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); return L; }
function pointAt(pts: Pt[], f: number): Pt {
  let d = pathLen(pts) * f;
  for (let i = 1; i < pts.length; i++) {
    const s = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (d <= s) { const k = d / s; return { x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k, y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k }; }
    d -= s;
  }
  return pts[pts.length - 1];
}

/** Greedy autoplayer: builds on the spots nearest the path midpoint, upgrades the lowest tier, never calls early. */
function autoplay(mapId: string, mode: Mode, unlocked: string[], seed: number, o: { towers?: boolean; hero?: boolean } = {}) {
  const sim = new DefenseSim(mapId, mode, unlocked, seed, 5);
  const mids = sim.map.paths.map((p) => pointAt(p, 0.5));
  const order = sim.map.spots.map((s, i) => ({ i, d: Math.min(...mids.map((m) => Math.hypot(m.x - s.x, m.y - s.y))) })).sort((a, b) => a.d - b.d).map((x) => x.i);
  const pattern = (['coral', 'pearl', 'coral', 'jelly', 'kelp', 'pearl', 'beam', 'coral', 'jelly', 'beam', 'pearl', 'coral'] as TowerId[]).filter((t) => sim.allowed.includes(t));
  const plan = pattern.length >= 2 ? pattern : sim.allowed;
  if (o.hero !== false) { const h = pointAt(sim.map.paths[0], 0.7); sim.moveHero(h.x, h.y); }
  sim.callNextWave();
  let guard = 0;
  while (sim.state === 'running' && guard++ < 6000) {
    if (o.towers !== false) for (let k = 0; k < 20; k++) {
      const built = sim.towers.filter(Boolean).length;
      if (built < Math.min(order.length, 2 + sim.wave)) {
        const type = plan[built % plan.length];
        if (sim.build(order[built], type)) continue;
        if (sim.shells < TOWERS[type].cost) break;
      }
      let best = -1, bt = 9;
      for (const i of order) { const t = sim.towers[i]; if (t && t.tier < 3 && t.tier < bt) { bt = t.tier; best = i; } }
      if (best < 0 || !sim.upgrade(best, best % 2 ? 'b' : 'a')) break;
    }
    sim.step(0.5);
  }
  return { state: sim.state, lives: sim.lives, stars: sim.stars, wave: sim.wave, shells: sim.shells, time: sim.time, kills: sim.kills, towers: sim.towers.map((t) => (t ? t.id + t.tier + t.branch : '-')).join(',') };
}

/** A running sim with no wave traffic near the action (wave 1 spawns at the far end of the path). */
function runningSim(mapId = 'nest-1', unlocked = ALL): DefenseSim {
  const sim = new DefenseSim(mapId, 'normal', unlocked, 1, 5);
  sim.callNextWave();
  sim.enemies.length = 0;
  return sim;
}

describe('skyward defense', () => {
  it('is deterministic for the same seed and build script', () => {
    const a = autoplay('nest-1', 'normal', ALL, 7), b = autoplay('nest-1', 'normal', ALL, 7);
    expect(a).toEqual(b);
  });

  it('a greedy autoplayer wins Puffin Point with at least 2 stars (coral + pearl only, and with everything)', () => {
    for (const seed of [1, 2, 3]) {
      const r = autoplay('nest-1', 'normal', ['coral', 'pearl'], seed);
      expect(r.state).toBe('won');
      expect(r.stars).toBeGreaterThanOrEqual(2);
    }
    const r = autoplay('nest-1', 'normal', ALL, 4);
    expect(r.state).toBe('won');
    expect(r.stars).toBeGreaterThanOrEqual(2);
  });

  it('a greedy autoplayer wins The Twin Coves', () => {
    for (const seed of [1, 2]) expect(autoplay('nest-2', 'normal', ALL, seed).state).toBe('won');
  });

  it('towers matter: no towers and an idle hero loses Puffin Point', () => {
    const r = autoplay('nest-1', 'normal', ALL, 1, { towers: false, hero: false });
    expect(r.state).toBe('lost');
    expect(r.lives).toBe(0);
  });

  it('iron mode has 1 life and only the two cheapest towers; heroic has more waves', () => {
    const iron = new DefenseSim('nest-1', 'iron', ALL, 1, 5);
    expect(iron.lives).toBe(1);
    expect(iron.allowed.length).toBe(2);
    expect(iron.allowed.sort()).toEqual(['coral', 'kelp']);
    expect(iron.build(0, 'pearl')).toBe(false);
    expect(allowedTowers(['pearl', 'jelly', 'beam'], 'iron').sort()).toEqual(['jelly', 'pearl']);
    for (const m of MAPS) {
      const n = new DefenseSim(m.id, 'normal', ALL, 1, 5), h = new DefenseSim(m.id, 'heroic', ALL, 1, 5);
      expect(h.totalWaves).toBe(n.totalWaves + 2);
      expect(n.lives).toBe(20);
      expect(wavesFor(m, 'heroic').at(-1)).toEqual(m.waves.at(-1));
    }
  });

  it('maps are well formed: build spots off the path, paths with >= 2 points, 10-15 waves', () => {
    expect(MAPS.map((m) => m.id)).toEqual(['nest-1', 'nest-2', 'nest-3']);
    for (const m of MAPS) {
      expect(m.spots.length).toBeGreaterThanOrEqual(8);
      expect(m.spots.length).toBeLessThanOrEqual(12);
      expect(m.waves.length).toBeGreaterThanOrEqual(10);
      expect(m.waves.length).toBeLessThanOrEqual(15);
      expect(m.lives).toBe(20);
      for (const p of m.paths) expect(p.length).toBeGreaterThanOrEqual(2);
      m.spots.forEach((s, i) => {
        expect(s.x).toBeGreaterThan(20); expect(s.x).toBeLessThan(m.w - 20);
        expect(s.y).toBeGreaterThan(20); expect(s.y).toBeLessThan(m.h - 20);
        for (const p of m.paths) expect(distToPath(s.x, s.y, p), `${m.id} spot ${i}`).toBeGreaterThanOrEqual(44);
        m.spots.forEach((o, j) => { if (j !== i) expect(Math.hypot(o.x - s.x, o.y - s.y)).toBeGreaterThanOrEqual(56); });
      });
      for (const w of m.waves) for (const [id, n, sp, path] of w) {
        expect(ENEMIES[id]).toBeDefined(); expect(n).toBeGreaterThan(0); expect(sp).toBeGreaterThan(0);
        expect(path).toBeLessThan(m.paths.length);
      }
    }
    expect(MAPS[2].waves.at(-1)!.some(([id]) => id === 'gulleater')).toBe(true);
  });

  it('splitting enemies split, armor reduces damage, puffers are immune while puffed', () => {
    const sim = runningSim();
    const u = sim.spawn('urchin', 0, 300);
    sim.hurt(u, 10000);
    expect(u.alive).toBe(false);
    expect(sim.enemies.filter((e) => e.alive && e.id === 'urchinlet').length).toBe(2);
    const crab = sim.spawn('crab', 0, 300), sprat = sim.spawn('sprat', 0, 300);
    expect(sim.hurt(crab, 10)).toBeCloseTo(10 * (1 - ENEMIES.crab.armor));
    expect(sim.hurt(sprat, 10)).toBeCloseTo(10);
    expect(sim.hurt(crab, 10, true)).toBeCloseTo(10);
    const p = sim.spawn('puffer', 0, 300); p.inflateT = 1;
    expect(sim.hurt(p, 50)).toBe(0);
  });

  it('jellies float over Kelp Snare: immune to its slow, while a crab is snared', () => {
    const sim = runningSim();
    expect(sim.snare(sim.spawn('jelly', 0, 200), 0.5, 2, 1)).toBe(false);
    sim.enemies.length = 0;
    // put a kelp on the spot closest to the path, and creatures at the nearest point of the path
    const path = sim.map.paths[0];
    let best = { spot: 0, f: 0, d: Infinity };
    sim.map.spots.forEach((s, i) => { for (let f = 0.02; f < 0.98; f += 0.005) { const q = pointAt(path, f), d = Math.hypot(q.x - s.x, q.y - s.y); if (d < best.d) best = { spot: i, f, d }; } });
    sim.shells = 1000;
    expect(sim.build(best.spot, 'kelp')).toBe(true);
    const d = best.f * pathLen(path);
    const jelly = sim.spawn('jelly', 0, d), crab = sim.spawn('crab', 0, d + 4);
    jelly.d = crab.d = d; // keep them together
    let crabSnared = false, jellySnared = false;
    for (let i = 0; i < 120; i++) { sim.step(1 / 60); if (crab.slowT > 0 || crab.rootT > 0) crabSnared = true; if (jelly.slowT > 0 || jelly.rootT > 0) jellySnared = true; }
    expect(crabSnared).toBe(true);
    expect(jellySnared).toBe(false);
  });

  it('upgrades go base -> +1 -> +2 -> branch, and selling refunds 60%', () => {
    const sim = runningSim();
    sim.shells = 5000;
    expect(sim.build(0, 'coral')).toBe(true);
    expect(sim.upgrade(0)).toBe(true);
    expect(sim.upgrade(0)).toBe(true);
    expect(sim.upgradeCost(0)).toBeNull(); // needs a branch now
    expect(sim.upgrade(0, 'b')).toBe(true);
    const t = sim.towers[0]!;
    expect(t.tier).toBe(3); expect(t.branch).toBe('b'); expect(t.st.pierce).toBe(4);
    expect(sim.upgrade(0, 'a')).toBe(false);
    const spent = t.spent, before = sim.shells;
    sim.sell(0);
    expect(sim.towers[0]).toBeNull();
    expect(sim.shells - before).toBe(Math.floor(spent * 0.6));
  });

  it('calling the next wave early pays a bonus; the hero blocks, falls and respawns', () => {
    const sim = new DefenseSim('nest-1', 'normal', ALL, 3, 5);
    sim.callNextWave();
    expect(sim.state).toBe('running');
    while (sim.nextIn === null) sim.step(0.5);
    const s0 = sim.shells, bonus = sim.earlyBonus();
    expect(bonus).toBeGreaterThan(0);
    sim.callNextWave();
    expect(sim.wave).toBe(2);
    expect(sim.shells).toBe(s0 + bonus);
    // the hero stops a crab and fights it
    const h = sim.hero;
    sim.enemies.length = 0;
    const crab = sim.spawn('crab', 0, 500, 50);
    h.x = h.tx = crab.x + 10; h.y = h.ty = crab.y;
    for (let i = 0; i < 60 && !crab.blocked; i++) sim.step(1 / 60);
    expect(crab.blocked).toBe(true);
    const d0 = crab.d;
    for (let i = 0; i < 1200 && h.alive; i++) sim.step(1 / 60);
    expect(crab.d).toBeCloseTo(d0, 0);
    expect(h.alive).toBe(false);
    sim.enemies.length = 0;
    for (let i = 0; i < 60 * 9; i++) sim.step(1 / 60);
    expect(h.alive).toBe(true);
    // belly slide knocks creatures back along the path
    const sp = sim.spawn('sprat', 0, 400, 20);
    sim.hero.x = sp.x - 60; sim.hero.y = sp.y;
    expect(sim.heroAbility(sp.x + 40, sp.y)).toBe(true);
    for (let i = 0; i < 40; i++) sim.step(1 / 60);
    expect(sp.d).toBeLessThan(400);
    expect(sim.heroAbility(0, 0)).toBe(false); // cooling down
  });
});
