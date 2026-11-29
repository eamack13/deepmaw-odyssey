import { describe, it, expect } from 'vitest';
import { Hints } from '../../src/engine/hints';

describe('contextual hints (docs/research/onboarding-ui.md)', () => {
  it('shows only after its delay, never while the player is doing it, and retires after two uses', () => {
    let moving = false; const flags: Record<string, unknown> = {};
    const h = new Hints([{ id: 'walk', text: 'W A S D to walk', delay: 4, when: () => true, doing: () => moving }], flags);
    for (let i = 0; i < 30; i++) h.update(0.1);
    expect(h.current()).toBeNull(); // 3 s: not yet
    for (let i = 0; i < 15; i++) h.update(0.1);
    expect(h.current()?.text).toBe('W A S D to walk');
    moving = true; h.update(0.1); expect(h.current()).toBeNull(); // doing it hides it at once
    moving = false; h.update(0.1); moving = true; h.update(0.1); // a second time
    expect(h.retired('walk')).toBe(true);
    moving = false; for (let i = 0; i < 100; i++) h.update(0.1);
    expect(h.current()).toBeNull(); // retired for good
    expect(flags.hint_walk).toBe(2); // remembered in the save
  });
  it('refuses hints longer than eight words', () => {
    expect(() => new Hints([{ id: 'x', text: 'one two three four five six seven eight nine', delay: 1, when: () => true, doing: () => false }], {})).toThrow();
  });
});
