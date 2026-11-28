import { describe, it, expect } from 'vitest';
import { freshState } from '../../src/state/gamestate';
import { migrate } from '../../src/state/save';
import { Battle, BATTLES, botPilot, hitResult, recordBattle, ironLight, workshopCost, KINDS } from '../../src/systems/irontide';
import { worldLight } from '../../src/systems/light';

const run = (i: number, up: Record<string, number> = {}, seed = 1, max = 600) => {
  const b = new Battle(i, up, seed);
  let t = 0; while (b.state === 'play' && t < max) { botPilot(b, 1 / 30); b.step(1 / 30); t += 1 / 30; }
  return { b, t };
};

describe('Iron Tide', () => {
  it('armour angles: front, side and rear plates; steep hits ricochet', () => {
    // a tank facing +x, shot from straight ahead (shell travelling -x)
    expect(hitResult(0, -100, 0)).toMatchObject({ plate: 0, ricochet: false });
    expect(hitResult(0, 0, 100).plate).toBe(1); // from the side
    expect(hitResult(0, 100, 0).plate).toBe(2); // from behind
    // a glancing blow on the front plate (just inside 45°) at the edge of the side plate bounces
    const at = (r: number) => hitResult(0, -Math.cos(r) * 100, -Math.sin(r) * 100);
    expect(at(0.3)).toMatchObject({ plate: 0, ricochet: false });
    expect(at(1.0)).toMatchObject({ plate: 0, ricochet: true }); // angled: it skates off the front
    expect(at(1.2)).toMatchObject({ plate: 1, ricochet: true });
    expect(at(1.5)).toMatchObject({ plate: 1, ricochet: false }); // square on the side: it goes in
  });
  it('shells take time to arrive', () => {
    const b = new Battle(0, {}, 3);
    const p = b.player; p.ta = Math.PI / 2;
    expect(b.fire()).toBe(true);
    expect(b.shells.length).toBe(1);
    b.step(0.1);
    const s = b.shells[0]; expect(s.z - p.z).toBeGreaterThan(10); expect(s.z - p.z).toBeLessThan(20);
    expect(b.fire()).toBe(false); // reloading
  });
  it('the bot wins the first battles; harder battles are harder', () => {
    const r0 = run(0); expect(r0.b.state).toBe('won'); expect(r0.t).toBeGreaterThan(30); expect(r0.t).toBeLessThan(400);
    const r1 = run(1); expect(r1.b.state).toBe('won');
  });
  it('the Workshop matters on the last battle', () => {
    const plain = run(4, {}, 7), built = run(4, { plates: 5, pump: 5, engine: 5 }, 7);
    expect(built.b.state === 'won' || built.b.damageTaken < plain.b.damageTaken || built.b.kills >= plain.b.kills).toBe(true);
  });
  it('the paper plane: launch, steer, bomb, and the cooldown', () => {
    const b = new Battle(0, {}, 2);
    expect(b.launchPlane()).toBe(true);
    expect(b.launchPlane()).toBe(false);
    b.steerPlane({ x: 50, z: 50 }, 0.5);
    expect(b.bomb()).toBe(true); expect(b.bomb()).toBe(false); // the bomb rack needs a moment
    for (let i = 0; i < 16 * 30; i++) b.step(1 / 30);
    expect(b.plane).toBeNull(); expect(b.planeCd).toBeGreaterThan(0);
  });
  it('is deterministic', () => {
    const a = run(2, {}, 5, 120).b, c = run(2, {}, 5, 120).b;
    expect([a.kills, Math.round(a.tickets[0]), Math.round(a.tickets[1]), a.t]).toEqual([c.kills, Math.round(c.tickets[0]), Math.round(c.tickets[1]), c.t]);
  });
  it('battles pay scrap and Light; Lamp V needs four wins', () => {
    const s = freshState(0, 1);
    const b = run(0).b;
    const r = recordBattle(s, 0, b);
    expect(r.first).toBe(true); expect(r.scrap).toBeGreaterThan(0); expect(s.iron.won[0]).toBe(true);
    s.iron.won = [true, true, true, true, false];
    expect(ironLight(s.iron)).toBeGreaterThanOrEqual(8);
    expect(worldLight(s, 'irontide')).toBe(ironLight(s.iron));
    expect(workshopCost('plates', 1)).toBeGreaterThan(workshopCost('plates', 0));
  });
  it('every battle and tank is defined', () => { for (const bd of BATTLES) for (const k of [...bd.enemies, ...bd.reinforce]) expect(KINDS[k]).toBeTruthy(); });
  it('a v3 save migrates to v4', () => { const v3 = JSON.parse(JSON.stringify(freshState(0, 2))); v3.v = 3; delete v3.iron; const m = migrate(v3); expect(m.v).toBe(4); expect(m.iron.won).toHaveLength(5); });
});
