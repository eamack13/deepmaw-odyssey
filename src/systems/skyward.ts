// Skyward's rules as pure functions: the plane's physics, upgrade costs, run payouts, the metamorphosis,
// what unlocks what, and how much Light Skyward gives the Lighthouse. No canvas here, so it is unit-tested.
// Numbers and the reasoning behind them: docs/balance/skyward.md.
import { perk } from './account';
import type { GameState, SkyState } from '../state/gamestate';

// ---------------------------------------------------------------- upgrades
export type UpId = 'ramp' | 'wings' | 'body' | 'rocket' | 'glider' | 'booster';
export interface UpDef { id: UpId; name: string; desc: string; max: number; base: number; growth: number; levels: string[] }

/** The six things Pip can build for you. Paid for in paper (Skyward's own material). */
export const SKY_UPGRADES: UpDef[] = [
  { id: 'ramp', name: 'Ramp', desc: 'A longer, steeper ramp. Faster launch.', max: 6, base: 12, growth: 1.75,
    levels: ['a plank', 'a tea tray on a wheel', 'the cliff slide', 'the long slide', 'the Grand Chute', 'the Catapult of Chief Fennimore', 'the Sky Rail'] },
  { id: 'wings', name: 'Wings', desc: 'More lift. Glide further on the same speed.', max: 6, base: 16, growth: 1.8,
    levels: ['folded page', 'creased page', 'kite-wing', 'sail-wing', 'swift-wing', 'albatross wing', 'the Wing of Pages'] },
  { id: 'body', name: 'Body', desc: 'Smoother, stronger fuselage. Less drag.', max: 6, base: 14, growth: 1.75,
    levels: ['paper', 'card', 'balsa', 'bamboo', 'driftwood ribs', 'whalebone', 'lacquered dream'] },
  { id: 'rocket', name: 'Rocket', desc: 'Thrust while you hold it (Space, or press and hold).', max: 5, base: 30, growth: 1.9,
    levels: ['none', 'a firework', 'two fireworks', 'a kettle rocket', 'the lighthouse flare', 'a captured comet'] },
  { id: 'glider', name: 'Glider', desc: 'Better handling and a higher stall angle. Less drag when climbing.', max: 5, base: 20, growth: 1.85,
    levels: ['none', 'tail feathers', 'flaps', 'slats', 'a second wing', 'the gull’s secret'] },
  { id: 'booster', name: 'Boosters', desc: 'Instant kicks of speed (B, or the BOOST button).', max: 4, base: 26, growth: 2.0,
    levels: ['none', 'one sneeze-powder charge', 'two charges', 'three charges', 'four charges'] },
];
export const UP_BY_ID = Object.fromEntries(SKY_UPGRADES.map((u) => [u.id, u])) as Record<UpId, UpDef>;

/** what it costs; `off` is what somebody takes off it for a friend */
export function upCost(id: UpId, level: number, off = 1): number {
  const u = UP_BY_ID[id];
  if (level >= u.max) return Infinity;
  return Math.round(u.base * Math.pow(u.growth, level) * off);
}
export function totalUpLevels(sky: SkyState): number { let n = 0; for (const u of SKY_UPGRADES) n += sky.up[u.id] || 0; return n; }
export const MAX_UP_LEVELS = SKY_UPGRADES.reduce((a, u) => a + u.max, 0);

// ---------------------------------------------------------------- the craft and the metamorphosis
/** paper plane → kite-wing → sail-glider → rocket-wing → something stranger (the Moth) */
export const CRAFTS = ['Paper Plane', 'Kite-Wing', 'Sail-Glider', 'Rocket-Wing', 'The Moth'] as const;
export function craftTier(sky: SkyState): number {
  const u = sky.up, w = (u.wings || 0) + (u.body || 0), r = u.rocket || 0;
  if (w >= 10 && r >= 4 && (u.glider || 0) >= 4) return 4;
  if (r >= 2 && w >= 6) return 3;
  if (w >= 5) return 2;
  if (w >= 2) return 1;
  return 0;
}

/** Five stages from fish to penguin. The price of leaving the water. */
export const MORPH: { at: number; name: string; line: string }[] = [
  { at: 0, name: 'Fish', line: 'You are a fish on a paper plane.' },
  { at: 3, name: 'A Single Feather', line: 'There is a feather on your dorsal fin. You did not put it there.' },
  { at: 8, name: 'Beaked', line: 'Your mouth has hardened into the beginning of a beak. Pip says it suits you. Bramble asks who you are.' },
  { at: 14, name: 'Half and Half', line: 'Your fins are wings now. Short, black, useless in water. You keep trying to swim in the air anyway.' },
  { at: 21, name: 'Waddling', line: 'You waddle. You hate that you waddle. Everyone here loves that you waddle.' },
  { at: 28, name: 'Penguin', line: 'You are a penguin. You remember being a fish the way you remember a dream: completely, and then not at all.' },
];
export function morphStage(sky: SkyState): number { const n = totalUpLevels(sky); let k = 0; for (let i = 0; i < MORPH.length; i++) if (n >= MORPH[i].at) k = i; return k; }

// ---------------------------------------------------------------- zones (the six Deep stages, seen from above)
export type ZoneIdea = 'rings' | 'updrafts' | 'flocks' | 'storm' | 'night' | 'rival';
export interface ZoneDef {
  i: number; id: string; name: string; sub: string; goal: number; idea: ZoneIdea; ideaText: string;
  sky: [string, string, string]; sea: [string, string]; boss: string;
  unlock: { goal?: number; td?: number }; // which zone's buoy / which defense map must be won first
  part?: string; // tower part earned at this zone's buoy
  scouts?: number; // defense map scouted at this zone's buoy
}
export const ZONES: ZoneDef[] = [
  { i: 0, id: 'shallows', name: 'Over the Sunlit Shallows', sub: 'rings and trick lines', goal: 220, idea: 'rings', ideaText: 'Fly through the rings. Loop the loop. Skim the water and skip off it like a stone.',
    sky: ['#8fd8ff', '#ffe9b8', '#fff7e0'], sea: ['#5fd0d8', '#1d86a3'], boss: 'snapjaw', unlock: {}, scouts: 0 },
  { i: 1, id: 'reef', name: 'Over the Coral Kingdom', sub: 'warm updrafts', goal: 420, idea: 'updrafts', ideaText: 'The reef breathes warm air. Ride the shimmering columns up.',
    sky: ['#9ad6ff', '#ffd6e4', '#fff0f4'], sea: ['#59c7e6', '#1c5f9e'], boss: 'moray', unlock: { goal: 0 }, part: 'jelly', scouts: 1 },
  { i: 2, id: 'kelp', name: 'Over the Kelp Cathedral', sub: 'flocks, and kelp that reaches', goal: 700, idea: 'flocks', ideaText: 'Catch a flock of terns and they will carry you. Mind the kelp: it reaches up.',
    sky: ['#a8e0ff', '#f2f0b0', '#fffbe0'], sea: ['#7cc49a', '#1f5a4a'], boss: 'wyrm', unlock: { goal: 1, td: 0 }, part: 'kelp' },
  { i: 3, id: 'twilight', name: 'Over the Twilight Drop', sub: 'storm fronts and grabbing arms', goal: 1050, idea: 'storm', ideaText: 'Weather changes the rules: headwinds, tailwinds, rain that weighs you down. Something pale reaches out of the water.',
    sky: ['#7d9ad8', '#d8b8d8', '#f0e0f0'], sea: ['#2e4f9a', '#0d1638'], boss: 'squid', unlock: { goal: 2 }, scouts: 2 },
  { i: 4, id: 'midnight', name: 'Over Midnight Hollow', sub: 'a night flight by lighthouse beam', goal: 1500, idea: 'night', ideaText: 'Night. Only the Lighthouse beam shows the way. Lights below the water are lying to you.',
    sky: ['#0b1030', '#1d2458', '#3a3a7a'], sea: ['#0b1030', '#03040e'], boss: 'lurker', unlock: { goal: 3, td: 1 }, part: 'beam', scouts: 3 },
  { i: 5, id: 'ancient', name: 'Over the Ancient Deep', sub: 'a race against Cass', goal: 2100, idea: 'rival', ideaText: 'Cass has a plane too, of course. Beat her to the buoy. Something enormous moves below.',
    sky: ['#ff9a7a', '#ffcf9a', '#fff0d0'], sea: ['#5a2a4a', '#1a0812'], boss: 'leviathan', unlock: { goal: 4, td: 2 } },
];
export const FAR_MULT = 2;

export function zoneOpen(sky: SkyState, z: number): boolean {
  const u = ZONES[z].unlock;
  if (u.goal !== undefined && !sky.goal[u.goal]) return false;
  if (u.td !== undefined && !(sky.td.stars[u.td] > 0)) return false;
  return true;
}
export function towerUnlocked(sky: SkyState, tower: string): boolean {
  if (tower === 'coral' || tower === 'cannon') return true;
  const z = ZONES.find((zz) => zz.part === tower);
  return !!z && sky.goal[z.i];
}
export function mapScouted(sky: SkyState, m: number): boolean {
  const z = ZONES.find((zz) => zz.scouts === m);
  return !!z && sky.goal[z.i];
}

// ---------------------------------------------------------------- Light for the Lighthouse
/** Skyward's Light: 1.5 per buoy, ½ per far mark, 1 per defense star, ½ per Heroic, ½ per Iron. Max 28. */
export function skyLight(sky: SkyState): number {
  let L = 0;
  for (let i = 0; i < ZONES.length; i++) { if (sky.goal[i]) L += 1.5; if (sky.far[i]) L += 0.5; }
  for (let m = 0; m < sky.td.stars.length; m++) { L += sky.td.stars[m] || 0; if (sky.td.heroic[m]) L += 0.5; if (sky.td.iron[m]) L += 0.5; }
  return L;
}

// ---------------------------------------------------------------- flight physics
export interface PlaneStats { v0: number; rampH: number; liftK: number; cd0: number; k: number; stall: number; pitchRate: number; thrust: number; fuel: number; boosts: number; kick: number; relicBonus: number }

export function planeStats(sky: SkyState, relics = 0, /** the Horizon Fold, learnt from the paper walls of the Small World */ fold = false): PlaneStats {
  const u = sky.up, L = (id: UpId) => u[id] || 0;
  const relicBonus = Math.min(0.18, relics * 0.01); // the Deep's relic tablets are also blueprints
  return {
    v0: 20 + 5 * L('ramp'),
    rampH: 18 + 3 * L('ramp'),
    liftK: (0.058 + 0.0095 * L('wings')) * (1 + relicBonus),
    cd0: 0.004 * (1 - 0.1 * L('body')),
    k: 0.016 * (1 - 0.1 * L('glider')) * (fold ? 0.94 : 1),
    stall: 0.32 + 0.04 * L('glider'),
    pitchRate: 1.9 + 0.25 * L('glider'),
    thrust: L('rocket') ? 6 + 3 * L('rocket') : 0,
    fuel: L('rocket') ? 1.2 + 0.5 * L('rocket') : 0,
    boosts: L('booster'),
    kick: 11,
    relicBonus,
  };
}

export interface Plane { x: number; y: number; vx: number; vy: number; pitch: number; fuel: number; boosts: number; t: number; alive: boolean; skips: number }
export const CL_SLOPE = 3.2;
export const G = 9.8;

export function launchPlane(st: PlaneStats): Plane {
  const a = 0.38; // the ramp's lip throws you up a little
  return { x: 0, y: st.rampH, vx: Math.cos(a) * st.v0, vy: Math.sin(a) * st.v0, pitch: a, fuel: st.fuel, boosts: st.boosts, t: 0, alive: true, skips: 0 };
}

export interface FlightEnv { windX: number; lift: number; heavy: number } // tailwind (m/s), updraft accel (m/s²), extra gravity factor
export const CALM: FlightEnv = { windX: 0, lift: 0, heavy: 0 };

/** One physics step. `target` is the pitch the pilot wants (radians, up positive). Returns events. */
export function stepPlane(p: Plane, st: PlaneStats, target: number, rocket: boolean, env: FlightEnv, dt: number): { stall: boolean; burning: boolean } {
  p.t += dt;
  // pitch follows the pilot at a limited rate
  const tgt = Math.max(-1.3, Math.min(1.3, target));
  const d = tgt - p.pitch, maxD = st.pitchRate * dt;
  p.pitch += Math.max(-maxD, Math.min(maxD, d));
  // air-relative velocity
  const ax0 = p.vx - env.windX, ay0 = p.vy;
  const v = Math.max(0.5, Math.hypot(ax0, ay0));
  const gamma = Math.atan2(ay0, ax0);
  let aoa = p.pitch - gamma;
  while (aoa > Math.PI) aoa -= Math.PI * 2;
  while (aoa < -Math.PI) aoa += Math.PI * 2;
  let cl = CL_SLOPE * aoa;
  const stall = Math.abs(aoa) > st.stall;
  if (stall) {
    cl = CL_SLOPE * st.stall * Math.sign(aoa) * Math.max(0.15, 1 - (Math.abs(aoa) - st.stall) * 3);
    // a stalled wing weathervanes: the nose falls back toward the airflow by itself, so recovery is easy and quick
    // (docs/research/launch-upgrade.md rule 5: a stall never ends a run by itself, recovery ≤ 1.5 s)
    p.pitch -= Math.sign(aoa) * Math.min(Math.abs(aoa) - st.stall * 0.8, 1.6 * dt);
  }
  const v2 = v * v;
  const lift = st.liftK * cl * v2, drag = (st.cd0 + st.k * cl * cl) * v2 * (stall ? 1.4 : 1);
  const ux = ax0 / v, uy = ay0 / v; // unit along airflow
  let fx = -drag * ux - lift * uy, fy = -drag * uy + lift * ux;
  fy -= G * (1 + env.heavy);
  fy += env.lift;
  let burning = false;
  if (rocket && p.fuel > 0 && st.thrust > 0) { burning = true; p.fuel = Math.max(0, p.fuel - dt); fx += Math.cos(p.pitch) * st.thrust; fy += Math.sin(p.pitch) * st.thrust; }
  p.vx += fx * dt; p.vy += fy * dt;
  // a sanity cap so nothing ever explodes numerically
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > 140) { p.vx *= 140 / sp; p.vy *= 140 / sp; }
  p.x += p.vx * dt; p.y += p.vy * dt;
  return { stall, burning };
}

export function boostPlane(p: Plane, st: PlaneStats): boolean {
  if (p.boosts <= 0) return false;
  p.boosts--;
  p.vx += Math.cos(p.pitch) * st.kick; p.vy += Math.sin(p.pitch) * st.kick;
  return true;
}

/** Angle of attack (radians) against the air: how close the wing is to stalling. */
export function angleOfAttack(p: Plane, env: FlightEnv = CALM): number {
  let a = p.pitch - Math.atan2(p.vy, p.vx - env.windX);
  while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** Water contact: a shallow, fast touch skips like a stone (twice at most); anything else is a splash. */
export function waterContact(p: Plane): 'skip' | 'splash' {
  const ang = Math.atan2(-p.vy, p.vx), sp = Math.hypot(p.vx, p.vy);
  if (p.skips < 2 && ang < 0.22 && sp > 14) {
    p.skips++; p.y = 0.05; p.vy = Math.abs(p.vy) * 0.55 + 2; p.vx *= 0.72; p.pitch = Math.max(p.pitch, 0.12);
    return 'skip';
  }
  p.alive = false; p.y = 0;
  return 'splash';
}

/** A simple autopilot (used by tests and the demo): hold the best lift-to-drag angle, burn the rocket early. */
export function autopilotPitch(p: Plane, st: PlaneStats): number {
  const gamma = Math.atan2(p.vy, p.vx);
  const clBest = Math.sqrt(st.cd0 / st.k);
  return gamma + Math.min(st.stall * 0.9, clBest / CL_SLOPE);
}

export function simulateGlide(st: PlaneStats, env: FlightEnv = CALM, maxT = 240): { dist: number; maxH: number; topSpeed: number; t: number } {
  const p = launchPlane(st);
  let maxH = p.y, top = 0;
  const dt = 1 / 60;
  while (p.alive && p.t < maxT) {
    stepPlane(p, st, autopilotPitch(p, st), p.t > 0.4, env, dt);
    if (p.boosts > 0 && p.t > 1 && Math.hypot(p.vx, p.vy) < 14) boostPlane(p, st);
    maxH = Math.max(maxH, p.y); top = Math.max(top, Math.hypot(p.vx, p.vy));
    if (p.y <= 0) waterContact(p);
  }
  return { dist: p.x, maxH, topSpeed: top, t: p.t };
}

/** What to buy next (docs/research/launch-upgrade.md rule 12): the upgrade that adds the most distance per paper among
 *  those you can afford now; if none is affordable, the cheapest one to save for. `gain` is the simulated extra distance. */
export function recommendUpgrade(sky: SkyState, paper: number, relics = 0, off = 1): { id: UpId; name: string; level: string; cost: number; gain: number; afford: boolean } | null {
  const base = simulateGlide(planeStats(sky, relics)).dist;
  let best: { id: UpId; name: string; level: string; cost: number; gain: number; afford: boolean } | null = null, bestScore = -Infinity;
  for (const u of SKY_UPGRADES) {
    const l = sky.up[u.id] || 0, cost = upCost(u.id, l, off); if (!Number.isFinite(cost)) continue;
    const next = { ...sky, up: { ...sky.up, [u.id]: l + 1 } } as SkyState;
    const gain = Math.max(0, simulateGlide(planeStats(next, relics)).dist / Math.max(1, base) - 1), afford = cost <= paper;
    const score = afford ? 1e6 + gain / cost : -cost;
    if (score > bestScore) { bestScore = score; best = { id: u.id, name: u.name, level: u.levels[l + 1] ?? u.name, cost, gain, afford }; }
  }
  return best;
}

// ---------------------------------------------------------------- payouts
export interface RunStats { dist: number; maxH: number; topSpeed: number; style: number; pickups: number; pearls: number; zone: number }
export interface Payout { paper: number; pearls: number; parts: { dist: number; height: number; speed: number; style: number; pickups: number } }

/** Paper from a run. Further zones pay more per metre so a new zone is never a step backwards. */
export function payout(r: RunStats): Payout {
  const zm = 1 + r.zone * 0.25;
  const parts = {
    dist: Math.floor((r.dist / 14) * zm),
    height: Math.floor((r.maxH / 9) * zm),
    speed: Math.floor((r.topSpeed / 6) * zm),
    style: Math.floor(r.style),
    pickups: Math.floor(r.pickups),
  };
  return { paper: parts.dist + parts.height + parts.speed + parts.style + parts.pickups, pearls: Math.floor(r.pearls), parts };
}

/** Apply a finished run to the save. Returns what was newly achieved (for the results screen). */
export function recordRun(s: GameState, r: RunStats, beatRival = false): { pay: Payout; newBest: boolean; goal: boolean; far: boolean; rival: boolean } {
  const sky = s.sky, z = r.zone, pay = payout(r); pay.paper = Math.round(perk(s, 'flight', pay.paper));
  s.wallet.mats.paper = (s.wallet.mats.paper || 0) + pay.paper;
  s.deep.pearls += pay.pearls;
  sky.runs++; sky.totalDist += Math.max(0, r.dist);
  const newBest = r.dist > (sky.best[z] || 0);
  if (newBest) sky.best[z] = Math.floor(r.dist);
  const goal = !sky.goal[z] && r.dist >= ZONES[z].goal;
  if (goal) sky.goal[z] = true;
  const far = !sky.far[z] && r.dist >= ZONES[z].goal * FAR_MULT;
  if (far) sky.far[z] = true;
  const rival = beatRival && !sky.rivalBeaten;
  if (rival) sky.rivalBeaten = true;
  s.odyssey.flags.light_skyward = skyLight(sky);
  return { pay, newBest, goal, far, rival };
}

// ---------------------------------------------------------------- the Nest Defense, recorded
export type DefMode = 'normal' | 'heroic' | 'iron';
/** Record a finished defense. Stars keep the best; Heroic and Iron are badges. Returns rewards. */
export function recordDefense(s: GameState, map: number, mode: DefMode, stars: number): { paper: number; pearls: number; newStars: number; badge: boolean } {
  const sky = s.sky;
  sky.defenses++;
  const won = stars > 0;
  const prev = sky.td.stars[map] || 0;
  let newStars = 0, badge = false;
  if (won && mode === 'normal' && stars > prev) { newStars = stars - prev; sky.td.stars[map] = stars; }
  if (won && mode === 'heroic' && !sky.td.heroic[map]) { sky.td.heroic[map] = true; badge = true; }
  if (won && mode === 'iron' && !sky.td.iron[map]) { sky.td.iron[map] = true; badge = true; }
  const paper = Math.round(perk(s, 'command', won ? 30 + 20 * map + 10 * stars + (mode !== 'normal' ? 40 : 0) : 8 + 4 * map));
  const pearls = won && prev === 0 && mode === 'normal' ? 40 + 20 * map : 0;
  s.wallet.mats.paper = (s.wallet.mats.paper || 0) + paper;
  s.deep.pearls += pearls;
  s.odyssey.flags.light_skyward = skyLight(sky);
  return { paper, pearls, newStars, badge };
}
export function heroicOpen(sky: SkyState, map: number) { return (sky.td.stars[map] || 0) > 0; }
