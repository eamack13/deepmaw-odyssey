import { describe, expect, it } from 'vitest';
import { HALF, generate } from '../../src/realms/irontide/war/terrain';

describe('the river past the edge of the map', () => {
  it('has water down its middle and banks beside it, for ten kilometres each way', () => {
    for (const seed of [1, 4, 7]) { const T = generate(seed); for (let z = -10000; z <= 10000; z += 125) { if (Math.abs(z) <= HALF) continue; const [x, k] = T.crossing(z); expect(T.beyond(x, z), `bed at ${z}`).toBeLessThan(T.waterY - 1.5); for (const s of [-1, 1]) expect(T.beyond(x + s * 50 * k, z), `bank at ${z}`).toBeGreaterThan(T.waterY); } }
  });
});
