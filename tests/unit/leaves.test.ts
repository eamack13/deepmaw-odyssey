import { describe, expect, it } from 'vitest';
import { keepLeaf } from '../../src/realms/irontide/war/trees';

// far trees used to thin out and sparkle, because each smaller copy of the leaf picture kept less leaf than the last
describe('smaller copies of the leaf picture', () => {
  it('keep as much leaf as the original', () => {
    const n = 256, D = new Uint8Array(n * n * 4); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 1500; i++) { const x = Math.floor(r() * n), y = Math.floor(r() * n); for (let a = 0; a < 7; a++) for (let b = 0; b < 3; b++) D[(((y + b) % n) * n + ((x + a) % n)) * 4 + 3] = b && a && a < 6 ? 255 : 90 + r() * 165; }
    const share = (d: ArrayLike<number>) => { let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] >= 127.5) k++; return k / (d.length / 4); };
    const M = keepLeaf(D, n, n, 1, 1, 0.5), full = share(M[0].data); expect(M.length).toBe(9); expect(M[8].width).toBe(1); expect(full).toBeGreaterThan(0.15);
    for (let i = 1; i < 5; i++) expect(Math.abs(share(M[i].data) - full), `copy ${i}`).toBeLessThan(0.05);
  });
});
