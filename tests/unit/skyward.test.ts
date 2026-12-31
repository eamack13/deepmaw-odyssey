import { describe, it, expect } from 'vitest';
import { freshSky, freshState } from '../../src/state/gamestate';
import { migrate } from '../../src/state/save';
import {
  planeStats, simulateGlide, SKY_UPGRADES, upCost, morphStage, craftTier, totalUpLevels, MAX_UP_LEVELS, ZONES, zoneOpen, towerUnlocked, mapScouted,
  skyLight, payout, recordRun, recordDefense, launchPlane, stepPlane, waterContact, CALM, type UpId,
} from '../../src/systems/skyward';
import { worldLight, canKindle } from '../../src/systems/light';
import { Defense, botTurn } from '../../src/realms/skyward/defenseSim';
import { MAPS, parseWave, distToPath, starsFor, ENEMIES } from '../../src/realms/skyward/defenseData';

/** Buy the cheapest upgrade, n times: roughly what a player does. */
function progressed(n: number) {
  const s = freshSky();
  for (let k = 0; k < n; k++) {
    let best: UpId | null = null, bc = Infinity;
    for (const u of SKY_UPGRADES) { const c = upCost(u.id, s.up[u.id]); if (c < bc) { bc = c; best = u.id; } }
    if (best) s.up[best]++;
  }
  return s;
}

describe('Skyward flight physics', () => {
  it('upgrades make flights longer, overall', () => {
    const d = [0, 6, 12, 18, 24].map((n) => simulateGlide(planeStats(progressed(n))).dist);
    for (let i = 1; i < d.length; i++) expect(d[i]).toBeGreaterThan(d[i - 1]);
  });
  it('a fresh plane flies a short way; the first buoy needs a few upgrades', () => {
    const d0 = simulateGlide(planeStats(freshSky())).dist;
    expect(d0).toBeGreaterThan(40); expect(d0).toBeLessThan(ZONES[0].goal);
    expect(simulateGlide(planeStats(progressed(8))).dist).toBeGreaterThan(ZONES[0].goal);
  });
  it('every buoy is reachable before the plane is maxed', () => {
    for (const z of ZONES) expect(simulateGlide(planeStats(progressed(26))).dist).toBeGreaterThan(z.goal);
  });
  it('is deterministic and never produces NaN', () => {
    const st = planeStats(progressed(20));
    const a = simulateGlide(st), b = simulateGlide(st);
    expect(a).toEqual(b);
    const p = launchPlane(st);
    for (let i = 0; i < 4000; i++) { stepPlane(p, st, (i % 300) / 50 - 3, i % 7 === 0, CALM, 1 / 60); expect(Number.isFinite(p.x + p.y + p.vx + p.vy)).toBe(true); }
  });
  it('a shallow fast touch skips like a stone; a steep one splashes', () => {
    const st = planeStats(freshSky());
    const p = launchPlane(st); p.y = 0; p.vx = 30; p.vy = -2;
    expect(waterContact(p)).toBe('skip');
    const q = launchPlane(st); q.y = 0; q.vx = 10; q.vy = -12;
    expect(waterContact(q)).toBe('splash');
  });
});

describe('Skyward economy and the metamorphosis', () => {
  it('upgrade costs rise and stop at max', () => {
    for (const u of SKY_UPGRADES) { for (let l = 1; l < u.max; l++) expect(upCost(u.id, l)).toBeGreaterThan(upCost(u.id, l - 1)); expect(upCost(u.id, u.max)).toBe(Infinity); }
  });
  it('the metamorphosis runs fish → penguin as upgrades climb', () => {
    expect(morphStage(freshSky())).toBe(0);
    expect(morphStage(progressed(MAX_UP_LEVELS))).toBe(5);
    let last = 0;
    for (let n = 0; n <= MAX_UP_LEVELS; n++) { const m = morphStage(progressed(n)); expect(m).toBeGreaterThanOrEqual(last); last = m; }
    expect(craftTier(progressed(MAX_UP_LEVELS))).toBe(4);
    expect(totalUpLevels(progressed(10))).toBe(10);
  });
  it('payouts grow with distance and with the zone', () => {
    const base = { dist: 300, maxH: 40, topSpeed: 30, style: 10, pickups: 6, pearls: 3, zone: 0 };
    expect(payout({ ...base, dist: 600 }).paper).toBeGreaterThan(payout(base).paper);
    expect(payout({ ...base, zone: 3 }).paper).toBeGreaterThan(payout(base).paper);
  });
  it('recording runs opens launch sites, tower parts and scouted maps', () => {
    const s = freshState(0, 1);
    expect(zoneOpen(s.sky, 1)).toBe(false);
    const r = recordRun(s, { dist: 230, maxH: 30, topSpeed: 30, style: 0, pickups: 0, pearls: 2, zone: 0 });
    expect(r.goal).toBe(true); expect(zoneOpen(s.sky, 1)).toBe(true); expect(mapScouted(s.sky, 0)).toBe(true);
    expect(s.wallet.mats.paper).toBeGreaterThan(0); expect(s.deep.pearls).toBe(2);
    recordRun(s, { dist: 430, maxH: 30, topSpeed: 30, style: 0, pickups: 0, pearls: 0, zone: 1 });
    expect(towerUnlocked(s.sky, 'jelly')).toBe(true);
    expect(zoneOpen(s.sky, 2)).toBe(false); // the kelp needs the first defense won
    recordDefense(s, 0, 'normal', 2);
    expect(zoneOpen(s.sky, 2)).toBe(true);
  });
  it('Light: buoys, far marks, stars and badges; Lamp II and III are reachable', () => {
    const s = freshState(0, 1);
    s.odyssey.lampsLit = 1;
    expect(skyLight(s.sky)).toBe(0);
    s.sky.goal = [true, true, true, false, false, false]; s.sky.td.stars[0] = 3;
    expect(skyLight(s.sky)).toBe(7.5);
    s.sky.far[0] = true;
    expect(worldLight(s, 'skyward')).toBe(8);
    expect(canKindle(s)).toBe(true);
    s.sky.goal = s.sky.goal.map(() => true); s.sky.far = s.sky.far.map(() => true); s.sky.td = { stars: [3, 3, 3, 3], heroic: [true, true, true, true], iron: [true, true, true, true] };
    expect(skyLight(s.sky)).toBe(28);
  });
  it('defense records keep the best stars and badges', () => {
    const s = freshState(0, 1);
    expect(recordDefense(s, 0, 'normal', 2).newStars).toBe(2);
    expect(recordDefense(s, 0, 'normal', 1).newStars).toBe(0);
    expect(s.sky.td.stars[0]).toBe(2);
    expect(recordDefense(s, 0, 'heroic', 3).badge).toBe(true);
    expect(recordDefense(s, 0, 'heroic', 3).badge).toBe(false);
  });
  it('a v1 save migrates to v2 with an empty Skyward', () => {
    const v1 = JSON.parse(JSON.stringify(freshState(0, 5))); v1.v = 1; delete v1.sky;
    const m = migrate(v1);
    expect(m.v).toBeGreaterThanOrEqual(2); expect(m.sky.best).toEqual([0, 0, 0, 0, 0, 0]); expect(m.rel.fennimore).toBeTruthy();
  });
});

describe('the Nest Defense', () => {
  it('every map parses, and every stone sits beside the path, not on it', () => {
    for (const m of MAPS) {
      for (const w of m.waves) expect(parseWave(w).length).toBeGreaterThan(0);
      for (const [x, y] of m.spots) { const d = Math.min(...m.paths.map((p) => distToPath(p, x, y))); expect(d).toBeGreaterThan(44); expect(d).toBeLessThan(120); }
      for (const w of m.waves) for (const g of parseWave(w)) expect(ENEMIES[g.type]).toBeTruthy();
    }
  });
  it('stars follow eggs lost', () => {
    expect(starsFor(20, 20)).toBe(3); expect(starsFor(15, 20)).toBe(2); expect(starsFor(3, 20)).toBe(1); expect(starsFor(0, 20)).toBe(0); expect(starsFor(1, 3)).toBe(3);
  });
  const sets = [['coral', 'cannon'], ['coral', 'cannon', 'jelly'], ['coral', 'cannon', 'jelly', 'kelp'], ['coral', 'cannon', 'jelly', 'kelp', 'beam']] as const;
  const play = (mi: number, mode: 'normal' | 'heroic' | 'iron', morph: number) => {
    const g = new Defense(mi, mode, { morph, towers: [...sets[mi]] });
    let t = 0; while ((g.state === 'play' || g.state === 'ready') && t < 1500) { botTurn(g); g.step(1 / 30); t += 1 / 30; }
    return g;
  };
  it('a sensible player wins the first map cleanly, and the next two with some eggs lost', () => {
    for (const mi of [0, 1, 2]) { const g = play(mi, 'normal', mi + 1); expect(g.state).toBe('won'); expect(g.stars).toBeGreaterThanOrEqual(mi ? 2 : 3); }
  });
  it('the Last Nest is hard, and can be won', () => {
    const g = play(3, 'normal', 4); expect(g.state).toBe('won'); expect(g.leaks).toBeGreaterThan(0);
  }, 20000);
  it('Heroic and Iron are winnable on the first map', () => {
    expect(play(0, 'heroic', 2).state).toBe('won');
    expect(play(0, 'iron', 2).state).toBe('won');
  });
  /** a board with one creature on it, held in place, and nothing else going on */
  const lab = async (id: string, towers = ['coral', 'cannon', 'jelly', 'kelp', 'beam']) => {
    const g = new Defense(0, 'normal', { morph: 1, towers: towers as never }); g.state = 'play'; g.wave = 1; g.shells = 9999;
    const e = (g as unknown as { spawn(t: string, p: number, el: boolean, at: number): import('../../src/realms/skyward/defenseSim').Enemy }).spawn(id, 0, false, 150); return { g, e };
  };
  it('each skin has its answer: a shell cracks to pearls, a back stops nine hits of any size, a flounder is out of reach', async () => {
    const a = (await lab('hermit')).e, { g } = await lab('hermit'), full = a.shell; g.damage(a, 30, 'dart'); const dart = full - a.shell; g.damage(a, 30, 'pearl'); expect(full - a.shell - dart).toBeGreaterThan(dart * 2);
    const b = await lab('shieldback'); for (let i = 0; i < 9; i++) b.g.damage(b.e, 500, 'pearl'); expect(b.e.hp).toBe(b.e.maxHp); b.g.damage(b.e, 10, 'dart'); expect(b.e.hp).toBeLessThan(b.e.maxHp);
    const c = await lab('flounder'); c.g.build(0, 'coral'); c.e.buried = true; c.e.phase = 99; for (let i = 0; i < 90; i++) c.g.step(1 / 60); expect(c.g.shots.length).toBe(0); expect(c.e.hp).toBe(c.e.maxHp);
  });
  it('a boss warns before its trick, a Belly Flop in that time stops it, and no trick destroys a tower', async () => {
    for (const id of ['bailiff', 'bellows', 'gulper', 'tallone']) for (const stop of [true, false]) {
      const { g, e } = await lab(id); g.build(0, 'kelp'); e.cool = 0.01; let t = 0; g.hero.x = g.hero.tx = 0; g.hero.y = g.hero.ty = 600;
      while (e.wind <= 0 && t < 3) { g.step(1 / 60); t += 1 / 60; }
      expect(e.wind).toBeGreaterThan(2); g.events.length = 0;
      if (stop) { g.hero.x = g.hero.tx = e.x; g.hero.y = g.hero.ty = e.y; expect(g.flop()).toBe(true); expect(e.wind).toBe(0); }
      for (let i = 0; i < 180; i++) g.step(1 / 60);
      expect(g.events.some((v) => v.k === 'power'), id).toBe(!stop); expect(g.towers.length).toBe(1);
    }
  });
  it('the colony answers when called, holds the path, and goes home', async () => {
    const { g, e } = await lab('crab'); g.hero.x = g.hero.tx = 240; g.hero.y = g.hero.ty = 100; expect(g.rally()).toBe(true); expect(g.rally()).toBe(false); expect(g.guards.length).toBe(3);
    let held = false; for (let i = 0; i < 60 * 15; i++) { g.step(1 / 60); held ||= e.blocked; } expect(held).toBe(true); expect(g.guards.length).toBe(0);
  });
  it('the practice beach can be finished by doing what it says', async () => {
    const { LESSON_STEPS, lessonStart } = await import('../../src/realms/skyward/lesson');
    const g = new Defense(-1, 'normal', { morph: 0, towers: ['coral', 'cannon'] }); lessonStart(g); let i = 0, t = 0; const said: string[] = [];
    while (i < LESSON_STEPS.length - 1 && t < 400) {
      const st = LESSON_STEPS[i], at = st.at(g), did = { opened: at?.spot ?? null, moved: false, sold: false, flopped: false };
      if (at?.pos) { g.moveHero(...at.pos); did.moved = true; } if (at?.button === 'go') { if (g.state === 'ready') g.startWaves(); else g.callEarly(); } if (at?.button === 'flop') did.flopped = g.flop();
      if (/^Build the Coral/.test(st.say)) g.build(at!.spot!, 'coral'); if (/^Build a Pearl/.test(st.say)) g.build(at!.spot!, 'cannon'); if (/then the arrow/.test(st.say)) g.upgrade(g.towerAt(at!.spot!)!); if (/Sell it/.test(st.say)) g.sell(g.towerAt(at!.spot!)!);
      if (st.done(g, did)) { said.push(st.say); i++; LESSON_STEPS[i].begin?.(g); } g.step(1 / 30); t += 1 / 30; expect(st.say.split(' ').length).toBeLessThanOrEqual(8);
    }
    expect(i, said.join(' / ')).toBe(LESSON_STEPS.length - 1); while (g.state === 'play' && t < 600) { g.step(1 / 30); t += 1 / 30; } expect(g.state).toBe('won');
  });
  it('the simulation is deterministic', () => {
    const a = play(1, 'normal', 2), b = play(1, 'normal', 2);
    expect([a.eggs, a.kills, a.shells, a.t]).toEqual([b.eggs, b.kills, b.shells, b.t]);
  });
});

/** Research Batch 2 (docs/research/launch-upgrade.md): the balance rules, checked by a simulated player. */
describe('Skyward balance (launch-upgrade rules 1–3)', () => {
  const cheapest = (s: ReturnType<typeof freshSky>) => { let best: UpId | null = null, bc = Infinity; for (const u of SKY_UPGRADES) { const c = upCost(u.id, s.up[u.id]); if (c < bc) { bc = c; best = u.id; } } return { best, bc }; };
  const runPay = (s: ReturnType<typeof freshSky>) => { const g = simulateGlide(planeStats(s)); return payout({ dist: g.dist, maxH: g.maxH, topSpeed: g.topSpeed, style: 4, pickups: 3, pearls: 0, zone: 0 }).paper; };
  it('rule 1: the first flight, with nothing bought, pays for an upgrade', () => {
    const s = freshSky();
    expect(runPay(s)).toBeGreaterThanOrEqual(cheapest(s).bc);
  });
  it('rule 2: something to buy after at least 80% of the first 20 runs, never 3 runs without', () => {
    const s = freshSky(); let paper = 0, buys = 0, dry = 0, worstDry = 0;
    for (let run = 0; run < 20; run++) {
      paper += runPay(s); let bought = false;
      for (;;) { const { best, bc } = cheapest(s); if (!best || bc > paper) break; paper -= bc; s.up[best]++; bought = true; }
      if (bought) { buys++; dry = 0; } else worstDry = Math.max(worstDry, ++dry);
    }
    expect(buys / 20).toBeGreaterThanOrEqual(0.8);
    expect(worstDry).toBeLessThan(3);
  });
  it('rule 3: every upgrade level adds at least 6% distance (on a mid-upgraded plane)', () => {
    for (const u of SKY_UPGRADES) for (let l = 0; l < u.max; l++) {
      const a = freshSky(), b = freshSky();
      for (const k of SKY_UPGRADES) { a.up[k.id] = 2; b.up[k.id] = 2; }
      a.up[u.id] = l; b.up[u.id] = l + 1;
      const gain = simulateGlide(planeStats(b)).dist / simulateGlide(planeStats(a)).dist - 1;
      expect(gain, `${u.id} level ${l + 1}`).toBeGreaterThanOrEqual(0.06);
    }
  });
  it('rule 5: a stall recovers by itself within 1.5 s of letting go', () => {
    const st = planeStats(freshSky()), p = launchPlane(st);
    for (let i = 0; i < 60; i++) stepPlane(p, st, p.pitch + 0.5, false, CALM, 1 / 60); // haul the nose up into a stall
    let t = 0; const aoa = () => p.pitch - Math.atan2(p.vy, p.vx);
    let stalled = false; for (let i = 0; i < 120 && !stalled; i++) { stepPlane(p, st, p.pitch + 0.5, false, CALM, 1 / 60); stalled = Math.abs(aoa()) > st.stall; }
    expect(stalled).toBe(true);
    while (Math.abs(aoa()) > st.stall && t < 3) { stepPlane(p, st, p.pitch, false, CALM, 1 / 60); t += 1 / 60; }
    expect(t).toBeLessThanOrEqual(1.5);
  });
});

describe('Skyward run summary (launch-upgrade rule 12)', () => {
  it('recommends an affordable upgrade that adds distance, or one to save for', async () => {
    const { recommendUpgrade } = await import('../../src/systems/skyward');
    const s = freshSky();
    const r = recommendUpgrade(s, 100)!;
    expect(r.afford).toBe(true); expect(r.cost).toBeLessThanOrEqual(100); expect(r.gain).toBeGreaterThan(0.05);
    const poor = recommendUpgrade(s, 0)!;
    expect(poor.afford).toBe(false); expect(poor.cost).toBeGreaterThan(0);
  });
});

describe('the Nest Defense, fair (docs/research/tower-defense.md)', () => {
  it('rule 6: no lock-and-key: every enemy is hurt by at least three of the five towers', async () => {
    const { dpsAgainst } = await import('../../src/realms/skyward/defenseSim');
    const { TOWERS, TOWER_ORDER } = await import('../../src/realms/skyward/defenseData');
    for (const e of Object.values(ENEMIES)) {
      const n = TOWER_ORDER.filter((id) => [...TOWERS[id].levels, ...TOWERS[id].branches].some((L) => dpsAgainst(id, L, e) > 0)).length;
      expect(n, e.name).toBeGreaterThanOrEqual(3);
    }
  });
  it('rule 7: no dominant tower: on the maps a mixed build wins, spamming one tower loses at least once', () => {
    const one = (mi: number, id: string) => { const g = new Defense(mi, 'normal', { morph: mi === 3 ? 3 : 1, towers: [id as never] }); let t = 0; while ((g.state === 'play' || g.state === 'ready') && t < 1500) { botTurn(g); g.step(1 / 30); t += 1 / 30; } return g; };
    for (const id of ['coral', 'cannon', 'jelly', 'beam']) {
      const results = [1, 2, 3].map((mi) => one(mi, id));
      expect(results.some((g) => g.state === 'lost' || g.stars < 3), `${id} alone`).toBe(true);
    }
  }, 60000);
  it('rule 11: a lost match can be retried from an earlier wave, with the towers you had then', () => {
    const g = new Defense(1, 'normal', { morph: 1, towers: ['coral', 'cannon', 'jelly'] });
    let t = 0; while (g.wave < 4 && t < 600) { botTurn(g); g.step(1 / 30); t += 1 / 30; }
    const snap = g.snaps.find((x) => x.wave === 2)!;
    const r = Defense.retryFrom(g, 2, { morph: 1, towers: ['coral', 'cannon', 'jelly'] });
    expect(r.wave).toBe(2); expect(r.towers.length).toBe(snap.towers.length); expect(r.shells).toBe(snap.shells);
    let u = 0; while ((r.state === 'play' || r.state === 'ready') && u < 1500) { botTurn(r); r.step(1 / 30); u += 1 / 30; }
    expect(r.state).toBe('won');
  }, 20000);
});
