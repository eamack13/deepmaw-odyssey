import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// Owner Playtest Feedback #1, item 4: every crossing between worlds is a crafted, distinct moment in which the player
// visibly transforms. This guards against a new crossing being added as a plain cut.
const SRC = path.resolve(__dirname, '../../src');
function files(dir: string): string[] { return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : e.name.endsWith('.ts') ? [path.join(dir, e.name)] : [])); }

describe('seams', () => {
  const calls: { file: string; to: string; style: string }[] = [];
  for (const f of files(SRC)) {
    if (f.endsWith('nexus2d.ts')) continue; // the retired 2D Nexus (never a destination)
    const src = fs.readFileSync(f, 'utf8');
    for (const m of src.matchAll(/travel\('([a-z0-9]+)'(?:, *undefined, *(\{[^}]*\}))?\)/g)) calls.push({ file: path.basename(f), to: m[1], style: m[2] ?? '' });
  }
  it('finds the crossings', () => expect(calls.length).toBeGreaterThan(8));
  it('every crossing has a seam with a transformation (except into the Reveal, which is its own shattering)', () => {
    for (const c of calls) {
      if (c.to === 'reveal') continue;
      expect(c.style, `${c.file} → ${c.to} has no seam`).toMatch(/kind: '/);
      expect(c.style, `${c.file} → ${c.to}: the player must visibly cross over`).toMatch(/forms: \['/);
    }
  });
  it('the crossings out of the Nexus are each distinct (one transition per destination)', () => {
    const byDest = new Map<string, Set<string>>();
    for (const c of calls.filter((x) => x.file === 'nexusPlaza.ts')) { const k = /kind: '([a-z]+)'/.exec(c.style)?.[1] ?? ''; if (!byDest.has(c.to)) byDest.set(c.to, new Set()); byDest.get(c.to)!.add(k); }
    for (const [to, kinds] of byDest) expect(kinds.size, `${to} has one transition`).toBe(1);
    const all = [...byDest.values()].map((k) => [...k][0]);
    expect(new Set(all).size).toBe(all.length);
  });
});
