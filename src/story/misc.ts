// Small scenes for places and objects in the Nexus (Chapter I and onward).
import type { Scene } from './dialogue';

export const MISC: Record<string, Scene> = {
  wren_remind: {
    id: 'wren_remind', who: 'wren',
    lines: [{ s: 'wren', t: 'The Painter. Up the promenade, past me, the crooked house with the red door. Go and be looked at, then come back.' }],
  },
  studio_locked: {
    id: 'studio_locked',
    lines: [
      { s: 'narr', t: 'The red door is locked. Behind it, someone is humming.' },
      { s: 'painter', t: '(through the door) Not yet, darling. Go and see the girl first. Everybody sees the girl first.' },
    ],
  },
  plaque: { id: 'plaque', lines: [{ s: 'narr', t: 'THESE STEPS ONCE LED DOWN TO THE HARBOUR. THEY NOW LEAD DOWN TO THE HARBOUR. THE HARBOUR HAS CHANGED. — Civic Society of the Nexus' }], fx: { lore: ['ERA-0'] } },
  tidegate_first: {
    id: 'tidegate_first',
    lines: [
      { s: 'narr', t: 'The Tide Gate. Through the arch the water goes down and down, and it is full of fish who have not yet heard that you won.' },
      { s: 'sys', t: 'Walk into the Gate (click it, or press E) to dive back into the Deep. Every boss, relic and star you bring back adds Light.' },
    ],
    fx: { flags: { sawTideGate: true } },
  },
  skystair_wind: {
    id: 'skystair_wind',
    lines: [
      { s: 'narr', t: 'Wind pours down the Sky Stair, warm and smelling of sunlight and paper. The stair winds up into the cloud and stops.' },
      { s: 'narr', t: 'High above, something white flutters, caught on a nail: a torn page. You can’t reach it. Not yet.' },
      { s: 'sys', t: 'Skyward — the paper plane, the metamorphosis and the tower defense — is the next world to be built (milestone 3).' },
    ],
    fx: { flags: { sawSkyStair: true } },
  },
  skystair_dead: {
    id: 'skystair_dead',
    lines: [{ s: 'narr', t: 'A spiral stair into the clouds. The air on it is perfectly still, the way air is in a held breath. Through the cloud: blue sky, impossibly bright.' }],
  },
  closed: { id: 'closed', lines: [{ s: 'narr', t: (c) => String(c.flag('__closedText') || 'Closed.') }] },
  seawall: { id: 'seawall', lines: [{ s: 'narr', t: 'Chalk on the seawall: THE LIGHT IS WHAT KEEPS US DROWNED. Underneath, smaller, in a different hand: the sea is home.' }], fx: { lore: ['HYMN-3:7'] } },
};
