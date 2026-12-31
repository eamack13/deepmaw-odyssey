import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { C } from '../../src/realms/nexus/look/palette';

// docs/hub-canals.md: every colour in one file, and everything reads from it. (The `vey` files join this list as step 2 reaches them.)
const DIR = join(__dirname, '../../src/realms/nexus/look');
describe('Vey on the water has one paintbox', () => {
  for (const f of readdirSync(DIR).filter((q) => q !== 'palette.ts')) it(`${f} has no colour of its own`, () => {
    const t = readFileSync(join(DIR, f), 'utf8'); expect(t.match(/#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b['"`]|0x[0-9a-fA-F]{6}\b|rgba?\(\s*\d/g) ?? []).toEqual([]);
  });
  it('has the six materials exactly as the plan gives them', () => { expect([C.stone, C.rose, C.ochre, C.cream, C.terra, C.tile, C.wood, C.green, C.gold, C.red, C.copper].map((c) => c.toString(16))).toEqual(['d8cbb0', 'c98f7c', 'd2a765', 'dcc9a3', 'b8694c', 'a8573c', '4a3426', '2f5a4c', 'c9a04a', 'a63d34', '5f8f7c']); });
});
