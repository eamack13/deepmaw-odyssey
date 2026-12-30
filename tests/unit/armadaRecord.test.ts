import { describe, expect, it } from 'vitest';
import { freshState } from '../../src/state/gamestate';
import { MISSIONS } from '../../src/systems/armada/missions';
import { lent, NAME_FOR, recordSea } from '../../src/systems/armada/record';
import { armadaLight, NAMES } from '../../src/systems/armada/state';
import { Battle } from '../../src/systems/armada/sim';

const fought = (id: string, over: 'won' | 'lost') => { const b = new Battle(MISSIONS.find((m) => m.id === id)!, 'normal'); b.over = over; b.t = 200; b.sunk = 2; return b; };
describe('what a battle leaves behind', () => {
  it('a win counts once as first, a better time replaces the old one, a loss costs nothing', () => {
    const s = freshState(), a = recordSea(s, fought('lanterns', 'won')); expect(a.first).toBe(true); expect(s.armada.won.lanterns).toBe(true); expect(s.armada.best.lanterns).toBe(200);
    const w = armadaLight(s.armada), again = fought('lanterns', 'won'); again.t = 150; expect(recordSea(s, again).first).toBe(false); expect(s.armada.best.lanterns).toBe(150); expect(armadaLight(s.armada)).toBe(w);
    const m = s.wallet.mats.salvage!; const l = recordSea(s, fought('lanterns', 'lost')); expect(l.won).toBe(false); expect(s.wallet.mats.salvage! - m).toBe(8); expect(s.armada.best.lanterns).toBe(150);
  });
  it('every name a mission brings home is on the wall, and comes home once', () => {
    for (const [id, n] of Object.entries(NAME_FOR)) { expect(NAMES.some((q) => q.id === n)).toBe(true); const s = freshState(); expect(recordSea(s, fought(id, 'won')).name).toBeTruthy(); expect(recordSea(s, fought(id, 'won')).name).toBeNull(); expect(s.armada.names.filter((q) => q === n)).toHaveLength(1); }
  });
  it('the other worlds lend a hand, and never more than their share', () => { const s = freshState(); expect(lent(s)).toEqual({ hands: 0, ink: 0, mend: 0 }); s.iron.gallow = 'spared'; s.grotto.sleeps = 99; for (const k of Object.keys(s.sky.up)) (s.sky.up as Record<string, number>)[k] = 9; const q = lent(s); expect(q.hands).toBe(2); expect(q.ink).toBeLessThanOrEqual(15); expect(q.mend).toBeCloseTo(0.1); });
});
