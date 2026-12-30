import { describe, expect, it } from 'vitest';
import { density } from '../../src/engine/gl';
const px = (q: 'low' | 'medium' | 'high', w: number, h: number, dpr = 1) => w * h * density(q, w, h, dpr) ** 2;
describe('how many pixels are drawn', () => {
  it('a small window is drawn as sharp as before', () => { expect(density('medium', 1280, 800, 1)).toBe(1); expect(density('medium', 1000, 700, 2)).toBe(1.25); });
  it('a big window costs no more than the most', () => { for (const [w, h, d] of [[1920, 1080, 1], [2560, 1440, 1.5], [3840, 2160, 2]]) { expect(px('medium', w, h, d)).toBeLessThanOrEqual(1.71e6); expect(px('low', w, h, d)).toBeLessThanOrEqual(0.91e6); expect(px('high', w, h, d)).toBeLessThanOrEqual(5.01e6); } });
});
