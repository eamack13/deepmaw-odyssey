import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// docs/research/story-dialogue-romance.md, rules 1 and 2: short lines, no stock phrases.
const DIR = path.resolve(__dirname, '../../src/story');
const lines: { file: string; who: string; t: string }[] = [];
for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.ts'))) {
  const src = fs.readFileSync(path.join(DIR, f), 'utf8');
  for (const m of src.matchAll(/\{ s: '?([a-z_]+)'?, t: '((?:[^'\\]|\\.)*)'/g)) lines.push({ file: f, who: m[1], t: m[2] });
}
// tutorial ("sys") texts are being replaced by contextual hints as each world is rebuilt (docs/progress.md)
const SYS_TODO = 4;

describe('writing rules', () => {
  it('finds the dialogue', () => expect(lines.length).toBeGreaterThan(200));
  it('spoken lines are at most 140 characters, narration at most 200', () => {
    const long = lines.filter((l) => l.who !== 'sys' && l.t.length > (l.who === 'narr' ? 200 : 140));
    expect(long.map((l) => `${l.file} ${l.who}: ${l.t.slice(0, 50)}… (${l.t.length})`)).toEqual([]);
  });
  it('tutorial text does not grow (it is moving into hints)', () => {
    expect(lines.filter((l) => l.who === 'sys' && l.t.length > 200).length).toBeLessThanOrEqual(SYS_TODO);
  });
  it('no stock phrases', () => {
    const banned = /testament to|tapestry|\bjourney\b|\bembrace\b|whispers of|in a world where|little did|very important/i;
    expect(lines.filter((l) => banned.test(l.t)).map((l) => `${l.file}: ${l.t.slice(0, 60)}`)).toEqual([]);
  });
});
