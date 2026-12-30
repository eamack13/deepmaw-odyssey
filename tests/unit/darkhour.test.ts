import { describe, expect, it } from 'vitest';
import { freshState } from '../../src/state/gamestate';
import { DARK_SCENES, LIGHT_OUT, SEA_AWAY, mayDark } from '../../src/story/darkHour';
import { DialogueRunner } from '../../src/story/dialogue';
import { LORE_BY_ID } from '../../src/lore/entries';

const play = (s: ReturnType<typeof freshState>, id: string, pick = 0) => { const d = new DialogueRunner(s, DARK_SCENES, id); let n = 0; while (!d.done && n++ < 99) { d.tick(30); if (d.choosing) d.choose(pick); else d.advance(); } expect(d.done).toBe(true); return d.report.events; };
describe('the Dark Hour', () => {
  it('waits until you’ve met Mara and there’s a light worth putting out, and happens once', () => { const s = freshState(1, 7); expect(mayDark(s)).toBe(false); s.odyssey.flags.metMara = true; s.odyssey.lampsLit = 10; expect(mayDark(s)).toBe(false); s.odyssey.lampsLit = 11; expect(mayDark(s)).toBe(true); play(s, 'dark_door', 1); expect(mayDark(s)).toBe(false); expect(s.odyssey.flags.darkKept).toBeFalsy(); });
  it('goes down, and always comes back up, whichever you say', () => { for (const pick of [0, 1]) { const s = freshState(1, 7); expect(play(s, 'ask_dark')).toContain('darkGo'); expect(play(s, 'dark_steps')).toContain('darkDown'); expect(play(s, 'dark_door', pick)).toContain('darkBack'); expect(!!s.odyssey.flags.darkKept).toBe(pick === 0); expect(play(s, 'dark_back')).toContain('eveningOver'); expect(s.lore.found).toContain('TIDE-2'); } expect(LORE_BY_ID['TIDE-2']).toBeTruthy(); });
  it('never lets the sea go while the light’s on, and lights it again to bring it back', () => { for (const k of SEA_AWAY) { expect(LIGHT_OUT.has(k)).toBe(true); expect(DARK_SCENES[k], k).toBeTruthy(); } expect(LIGHT_OUT.has('dark_back')).toBe(false); expect(play(freshState(1, 7), 'mara_idle')).toContain('darkAgain'); expect(play(freshState(1, 7), 'dark_again')).toContain('darkEnd'); });
});
