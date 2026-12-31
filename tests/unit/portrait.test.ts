import { describe, it, expect } from 'vitest';
import { portraitSpec, describePortrait, worldWeights } from '../../src/portrait/spec';
import { freshState } from '../../src/state/gamestate';

const st = (seed: number, name = 'Ada') => { const s = freshState(0, seed); s.odyssey.name = name; return s; };
const dist = (a: ReturnType<typeof portraitSpec>, b: ReturnType<typeof portraitSpec>) =>
  a.strokes.reduce((q, s, i) => q + Math.hypot(s.x - b.strokes[i].x, s.y - b.strokes[i].y), 0) / a.strokes.length;

describe('the Portrait generator', () => {
  it('same save → same portrait', () => {
    expect(JSON.stringify(portraitSpec(st(42)))).toBe(JSON.stringify(portraitSpec(st(42))));
  });
  it('different seeds or names → visibly different portraits', () => {
    const a = portraitSpec(st(1)), b = portraitSpec(st(2)), c = portraitSpec(st(1, 'Bo'));
    expect(dist(a, b)).toBeGreaterThan(0.15);
    expect(dist(a, c)).toBeGreaterThan(0.15);
    // 50 players: no two identical
    const keys = new Set(Array.from({ length: 50 }, (_, i) => JSON.stringify(portraitSpec(st(i * 7919 + 3, 'p' + i)).strokes.slice(0, 5))));
    expect(keys.size).toBe(50);
  });
  it('time in a world shows on the body', () => {
    const s = st(5); s.time.byWorld.skyward = 7200;
    const p = portraitSpec(s);
    expect(p.marks.filter((m) => m.kind === 'feather').length).toBeGreaterThan(10);
    expect(p.dominant).toBe('skyward');
    const s2 = st(5); s2.time.byWorld.irontide = 7200;
    expect(portraitSpec(s2).marks.filter((m) => m.kind === 'rivet' || m.kind === 'rust').length).toBeGreaterThan(10);
    expect(describePortrait(portraitSpec(s2))).toMatch(/riveted/);
  });
  it('the prologue always counts: a new Diver is mostly the Deep', () => {
    const w = worldWeights(st(1));
    expect(w.deep).toBeCloseTo(1);
  });
  it('every loop adds a crack of light', () => {
    const s = st(9); expect(portraitSpec(s).cracks.length).toBe(0);
    s.loops = 3; expect(portraitSpec(s).cracks.length).toBe(3);
  });
  it('choices change the expression', () => {
    const a = st(3), b = st(3);
    b.traits.sorrow = 10; b.traits.guard = 8;
    const pa = portraitSpec(a), pb = portraitSpec(b);
    expect(pb.expr.mouth).toBeLessThan(pa.expr.mouth);
    expect(pb.expr.lid).toBeGreaterThan(pa.expr.lid);
    expect(pb.expr.tear).toBeGreaterThan(0);
    expect(describePortrait(pb)).toMatch(/grieving/);
  });
});
