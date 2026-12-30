import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/portrait/portrait', () => ({ portraitCanvas: () => null, varnish: () => {} }));
import { freshState } from '../../src/state/gamestate';
import { Wet } from '../../src/realms/nexus/sitting';
import { SITTING_SCENES, maySit } from '../../src/story/sitting';
import { DialogueRunner } from '../../src/story/dialogue';

const run = (move: (t: number) => [number, number] | null) => { const w = new Wet(); while (!w.end && w.t < 180) { w.step(1 / 60); const m = move(w.t); if (m) w.smear(...m); } return w; };
describe('the last sitting', () => {
  it('finishes you in about half a minute if you hold still', () => { const w = run(() => null); expect(w.end).toBe('finished'); expect(w.t).toBeGreaterThan(20); expect(w.t).toBeLessThan(45); });
  it('can’t keep up with somebody who won’t', () => { const w = run((t) => [220 + Math.sin(t * 2.1) * 170, 280 + Math.sin(t * 3.3) * 220]); expect(w.end).toBe('thumb'); expect(w.t).toBeLessThan(40); });
  it('always ends, however half-hearted you are', () => { for (const e of [2, 4, 7]) expect(run((t) => (t % e < 1 ? [220 + Math.sin(t * 5) * 150, 300] : null)).end).not.toBe(''); });
  it('is asked for once, and being finished can be undone', () => {
    const s = freshState(1, 7); expect(maySit(s)).toBe(false); s.odyssey.flags.metPainter = s.odyssey.flags.painterAsked = true; s.odyssey.lampsLit = 12; expect(maySit(s)).toBe(true);
    const d = new DialogueRunner(s, SITTING_SCENES, 'sit_finished'); while (!d.done) { d.tick(30); d.advance(); } expect(d.report.events).toContain('finished'); expect(maySit(s)).toBe(false);
    for (const pick of [0, 1]) { const e = new DialogueRunner(s, SITTING_SCENES, 'sit_late'); let n = 0; while (!e.done && n++ < 99) { e.tick(30); if (e.choosing) e.choose(pick); else e.advance(); } expect(e.report.events).toContain('unfinished'); expect(s.odyssey.flags.painterFriend).toBe(true); }
  });
});
