import { describe, expect, it } from 'vitest';
import { CHAPTER10 } from '../../src/story/chapter10';
describe('the kettle', () => {
  it('goes from the visit to the tea by either road, and is settled once', () => {
    const S = CHAPTER10 as unknown as Record<string, { next?: string; choices?: { to: string }[]; fx?: { flags?: Record<string, unknown> } }>; const ends = new Set<string>(), walk = (id: string, seen: string[]): void => { const q = S[id]; expect(q, id).toBeTruthy(); expect(seen).not.toContain(id); const to = [...(q.choices ?? []).map((c) => c.to), ...(q.next ? [q.next] : [])]; if (!to.length) ends.add(id); to.forEach((n) => walk(n, [...seen, id])); };
    walk('kettle', []); for (const e of ends) expect(e).toMatch(/^kettle/); expect(Object.entries(S).some(([k, v]) => k.startsWith('kettle') && v.fx?.flags?.kettleDone)).toBe(true);
  });
});
