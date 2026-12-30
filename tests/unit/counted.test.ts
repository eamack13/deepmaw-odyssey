import { expect, it } from 'vitest';
import { counted, LADDERS } from '../../src/systems/collections';
it('one of a thing is never "1 things"', () => {
  expect(counted(1, 'challenges finished')).toBe('1 challenge finished'); expect(counted(1, 'bosses beaten')).toMatch(/^1 boss beaten$/); expect(counted(1000, 'metres flown in all')).toBe('1,000 metres flown in all');
  for (const l of LADDERS) expect(counted(1, l.what), l.what).not.toMatch(/^1 \w*[^s]s\b/);
});
