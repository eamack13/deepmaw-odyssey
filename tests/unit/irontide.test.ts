// Iron Tide's campaign rules: the way to Lamps V and VII, the Garage, the crew, and old saves.
import { describe, it, expect } from 'vitest';
import { freshState } from '../../src/state/gamestate';
import { migrate } from '../../src/state/save';
import { FRONT, MERCY, TREE, TANKS, CREW, battleOpen, buyNode, ironLight, levelOf, nodeCost, nodeLocked, rankCost, recordBattle, tidyIron, trainCrew } from '../../src/systems/irontide';
import { canKindle, worldLight } from '../../src/systems/light';

const win = { state: 'won', livesLost: 1, kills: 6 };
describe('the front', () => {
  it('can be walked from Kelpford to Mercy, and just winning lights Lamps V and VII', () => {
    const s = freshState(0, 1); let lamp5 = 0;
    for (let n = 1; n <= FRONT; n++) { const i = [...Array(FRONT).keys()].find((k) => !s.iron.won[k] && battleOpen(s.iron, k))!; expect(i).toBeDefined(); recordBattle(s, i, win); if (!lamp5 && ironLight(s.iron) >= 8) lamp5 = n; }
    expect(lamp5).toBe(4); expect(s.iron.won.every(Boolean)).toBe(true); expect(ironLight(s.iron)).toBe(20); expect(worldLight(s, 'irontide')).toBe(20);
    s.odyssey.lampsLit = 6; expect(canKindle(s)).toBe(true);
  });
  it('Mercy opens only after both battles before it, and Lamp VII waits for it however well you fight', () => {
    const s = freshState(0, 1); for (let i = 0; i < MERCY; i++) { if (i === 8) expect(battleOpen(s.iron, MERCY)).toBe(false); recordBattle(s, i, { ...win, livesLost: 0 }, true); }
    expect(battleOpen(s.iron, MERCY)).toBe(true); expect(ironLight(s.iron)).toBe(19.5); s.odyssey.lampsLit = 6; expect(canKindle(s)).toBe(false);
    recordBattle(s, MERCY, win); expect(ironLight(s.iron)).toBeGreaterThanOrEqual(20);
  });
  it('a win pays once in stripes and pearls, always in scrap, and leaves a count for the Grotto', () => {
    const s = freshState(0, 1), a = recordBattle(s, 0, { ...win, livesLost: 0 }), b = recordBattle(s, 0, { ...win, livesLost: 0 }), c = recordBattle(s, 0, win, true);
    expect([a.first, a.ace, a.stripes]).toEqual([true, true, 2]); expect([b.first, b.stripes, b.pearls]).toEqual([false, 0, 0]); expect(b.scrap).toBeGreaterThan(0); expect([c.heroic, c.stripes]).toEqual([true, 1]); expect(c.scrap).toBeGreaterThan(b.scrap);
    expect(s.odyssey.flags.ironVictories).toBe(1); const l = recordBattle(s, 1, { state: 'lost', livesLost: 3, kills: 2 }); expect(l.scrap).toBeGreaterThan(0); expect(s.iron.won[1]).toBe(false); expect(l.stripes).toBe(0);
  });
});
describe('the Garage and the crew', () => {
  it('everything on the tree can be reached and bought, except the tank that has to be given', () => {
    const s = freshState(0, 1); s.wallet.mats.scrap = 1e6; s.sky.defenses = 1;
    for (let k = 0; k < 60; k++) for (const n of TREE) if (!nodeLocked(s, n.id)) expect(buyNode(s, n.id)).toBe(true);
    for (const n of TREE) if (n.id !== 'gallow') expect(levelOf(s.iron, n.id), n.id).toBe(n.max); expect(s.iron.tanks.gallow).toBeFalsy(); expect(buyNode(s, 'gallow')).toBe(false);
    for (const t of TANKS) if (t.id !== 'maus') expect(TREE.some((n) => n.id === t.id && n.kind === 'tank')).toBe(true);
  });
  it('costs climb, need their parents, and never go below zero scrap', () => {
    const s = freshState(0, 1); expect(nodeCost('plates', 1)).toBeGreaterThan(nodeCost('plates', 0)); expect(nodeLocked(s, 'crab')).toContain('Minnow'); expect(buyNode(s, 'plates')).toBe(false);
    s.wallet.mats.scrap = 45; expect(buyNode(s, 'plates')).toBe(true); expect(s.wallet.mats.scrap).toBe(5); expect(nodeLocked(s, 'coral')).toContain('Skyward');
  });
  it('the whole campaign’s stripes train the whole crew, with a few over', () => {
    let cost = 0; for (let r = 0; r < 3; r++) cost += rankCost(r); expect(cost * CREW.length).toBeLessThanOrEqual(FRONT * 3); expect(rankCost(3)).toBe(Infinity);
    const s = freshState(0, 1).iron; expect(trainCrew(s, 'loader')).toBe(false); s.stripes = 3; expect(trainCrew(s, 'loader')).toBe(true); expect(trainCrew(s, 'loader')).toBe(true); expect([s.stripes, s.crew.loader]).toEqual([0, 2]);
  });
});
describe('old saves', () => {
  it('a five-battle save keeps its wins, gains the new battles, and is paid the stripes it earned, once', () => {
    const v = JSON.parse(JSON.stringify(freshState(0, 2))); v.iron = { won: [true, true, false, false, false], ace: [true, false, false, false, false], best: [9, 3, 0, 0, 0], up: { plates: 2, pump: 0, engine: 1 }, battles: 4, gallow: '', arrived: true };
    const m = migrate(v); expect(() => ironLight(m.iron)).not.toThrow(); expect(ironLight(m.iron)).toBe(4.5); tidyIron(m.iron); tidyIron(m.iron);
    expect(m.iron.won).toHaveLength(FRONT); expect(m.iron.won.slice(0, 3)).toEqual([true, true, false]); expect(m.iron.stripes).toBe(3); expect(m.iron.tank).toBe('maus'); expect(m.iron.tanks.maus).toBe(true); expect(m.iron.opts.assist).toBe(true); expect(m.iron.up.plates).toBe(2);
  });
  it('a v3 save migrates', () => { const v3 = JSON.parse(JSON.stringify(freshState(0, 2))); v3.v = 3; delete v3.iron; const m = migrate(v3); expect(m.v).toBe(4); expect(m.iron.won).toHaveLength(FRONT); });
});
