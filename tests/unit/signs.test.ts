import { expect, it } from 'vitest';
import { placeSign } from '../../src/realms/nexus/signs';
it('signs and spoken lines keep on the screen and off the bars at the top', () => {
  const V = { w: 1280, h: 800 };
  expect(placeSign(20, 400, 300, 16, 22, V).x).toBe(162); expect(placeSign(1270, 400, 300, 16, 22, V).x).toBe(1118);
  expect(placeSign(640, 30, 380, 18, 18, V).y).toBeGreaterThanOrEqual(86); expect(placeSign(120, 60, 200, 18, 18, V).y).toBeGreaterThanOrEqual(128);
  expect(placeSign(640, 400, 300, 16, 22, V)).toEqual({ x: 640, y: 400 }); expect(placeSign(640, 799, 300, 18, 18, V).y).toBe(770);
  expect(placeSign(500, 120, 300, 18, 18, V, { w: 380, bottom: 144 }).y).toBe(166); expect(placeSign(1100, 120, 200, 18, 18, V, { w: 380, bottom: 144 }).y).toBe(120);
});
