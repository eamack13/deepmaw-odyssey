import { describe, it, expect } from 'vitest';
import { FlightSim, ZONES, metamorphStage, upgradeCost, UPGRADES, craftTier, type FlightStats } from '../../src/realms/skyward/flight';

const zero: FlightStats = { ramp: 0, wings: 0, body: 0, rockets: 0, glider: 0, boosters: 0 };
/** A simple autopilot: climb early, then hold a shallow glide, boost when fuel exists. */
function fly(zone: number, st: FlightStats, seed = 1) {
  const sim = new FlightSim(zone, st, seed);
  let n = 0;
  while (!sim.done && n++ < 60 * 300) {
    const climbing = sim.t < 1.2 || (sim.v > 520 && sim.height < 140);
    sim.step(1 / 60, { pitch: climbing ? -0.45 : sim.v < 260 ? 0.25 : 0.06, pitchDir: 0, boost: sim.fuel > 0 && sim.t > 0.8, burst: sim.t > 2 && sim.bursts > 0 });
  }
  return sim;
}

describe('Skyward flight', () => {
  it('a first flight with nothing upgraded goes a modest distance and splashes', () => {
    const s = fly(0, zero);
    expect(s.done).toBe(true);
    expect(s.dist).toBeGreaterThan(30);
    expect(s.dist).toBeLessThan(900);
  });
  it('upgrades make you fly clearly further (progress is noticeable)', () => {
    const base = fly(0, zero).dist;
    const mid = fly(0, { ramp: 2, wings: 2, body: 2, rockets: 1, glider: 1, boosters: 1 }).dist;
    const max = fly(0, { ramp: 5, wings: 5, body: 5, rockets: 5, glider: 5, boosters: 5 }).dist;
    expect(mid).toBeGreaterThan(base * 1.6);
    expect(max).toBeGreaterThan(mid * 1.5);
  });
  it('is deterministic for a seed, and zones differ', () => {
    expect(fly(2, zero, 7).dist).toBe(fly(2, zero, 7).dist);
    const a = new FlightSim(0, zero, 3), b = new FlightSim(5, zero, 3);
    expect(a.rings.map((r) => r.x)).not.toEqual(b.rings.map((r) => r.x));
    expect(new FlightSim(4, zero, 1).rival).not.toBeNull();
  });
  it('every zone adds a new idea', () => {
    expect(ZONES.length).toBe(6);
    expect(new Set(ZONES.map((z) => z.idea)).size).toBe(6);
  });
  it('earnings grow with distance', () => {
    const r1 = fly(0, zero).results().total, r2 = fly(0, { ramp: 5, wings: 5, body: 5, rockets: 5, glider: 5, boosters: 5 }).results().total;
    expect(r1).toBeGreaterThan(5);
    expect(r2).toBeGreaterThan(r1 * 2);
  });
  it('the metamorphosis advances every five upgrade levels and the craft evolves', () => {
    expect(metamorphStage({ ramp: 0, wings: 0 })).toBe(0);
    expect(metamorphStage({ ramp: 3, wings: 2 })).toBe(1);
    expect(metamorphStage({ ramp: 5, wings: 5, body: 5, rockets: 5, glider: 5, boosters: 5 })).toBe(5);
    expect(craftTier({ ...zero, wings: 5, body: 5 })).toBe(4);
    expect(upgradeCost(UPGRADES[0], 1).pearls).toBeGreaterThan(upgradeCost(UPGRADES[0], 0).pearls);
  });
});
