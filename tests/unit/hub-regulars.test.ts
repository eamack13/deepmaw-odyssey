import { describe, expect, it } from 'vitest';
import { BACK, HEARD, LAMP, LINES, NODS, REGULARS, heardKey } from '../../src/realms/nexus/vey/regulars';
describe('the regulars', () => {
  const every = [...Object.values(LINES).flat(), ...LAMP.slice(1), ...HEARD.flatMap((h) => h.lines)];
  it('remember what you’ve heard: no two lines share a mark', () => { expect(new Set(every.map(heardKey)).size).toBe(every.length); expect(new Set(every).size).toBe(every.length); });
  it('are two or three to notice each homecoming, and short about it', () => { for (const w of Object.values(BACK)) expect(Object.keys(w).length).toBeGreaterThanOrEqual(2); for (const t of [...every, ...Object.values(BACK).flatMap((w) => Object.values(w))]) expect(t!.length, t).toBeLessThan(125); });
  it('all have something to say, and a nod for after', () => { for (const id of Object.keys(REGULARS) as (keyof typeof LINES)[]) { expect(LINES[id].length).toBeGreaterThan(4); expect(NODS[id].length).toBe(2); } });
});
