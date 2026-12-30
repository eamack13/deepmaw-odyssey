// The Collections: ladders of achievements over everything the Account watches, plus a few single moments (spec 2.16).
// Like the Account, it only reads the save. A rung once earned stays earned, in every Facet.
import type { GameState } from '../state/gamestate';
import { METRICS, type Notice } from './account';
import { CLUES, cluesFound } from './mystery';

/** "1 launch", "10 launches": every count reads as a person would say it */
const ONE: Record<string, string> = { 'times you came back': 'time you came back', launches: 'launch', 'bosses beaten': 'boss beaten', 'buoys and far marks reached': 'buoy or far mark reached', 'victories and aces': 'victory', 'hours here': 'hour here', 'golden pearls caught': 'golden pearl caught' };
export const counted = (n: number, what: string) => `${n.toLocaleString('en-GB')} ${n === 1 ? ONE[what] ?? what.replace(/^([a-z]+?)s\b/, '$1') : what}`;
export interface Ladder { id: string; name: string; group: string; what: string; rungs: number[]; get: (s: GameState) => number }
const M = (id: string) => METRICS[id].get;
export const GROUPS = ['The Deep', 'Skyward', 'Iron Tide', 'The Grotto', 'The Nexus'];
export const LADDERS: Ladder[] = [
  { id: 'eaten', name: 'Appetite', group: 'The Deep', what: 'creatures eaten', rungs: [25, 100, 300, 1000, 3000, 10000, 30000], get: M('eaten') },
  { id: 'kills', name: 'Apex', group: 'The Deep', what: 'fights won', rungs: [10, 50, 150, 500, 1500, 5000], get: (s) => s.deep.stats.kills || 0 },
  { id: 'rocks', name: 'Stonebreaker', group: 'The Deep', what: 'cracked rocks broken', rungs: [3, 12, 40, 120, 400], get: (s) => s.deep.stats.rocks || 0 },
  { id: 'dpearls', name: 'Pearl Diver', group: 'The Deep', what: 'pearls picked up in the Deep', rungs: [200, 1000, 3000, 10000, 30000, 100000], get: (s) => s.deep.stats.pearls || 0 },
  { id: 'bosses', name: 'Regicide', group: 'The Deep', what: 'bosses beaten', rungs: [1, 3, 6, 15, 40, 100], get: M('bosses') },
  { id: 'relics', name: 'Reliquary', group: 'The Deep', what: 'relics recovered', rungs: [1, 4, 9, 14, 18], get: M('relics') },
  { id: 'dstars', name: 'Constellation Below', group: 'The Deep', what: 'stage stars', rungs: [3, 6, 10, 14, 18], get: M('dstars') },
  { id: 'deaths', name: 'Still Here', group: 'The Deep', what: 'times you came back', rungs: [1, 5, 20, 60, 200], get: (s) => s.deep.stats.deaths || 0 },
  { id: 'runs', name: 'One More Go', group: 'Skyward', what: 'launches', rungs: [1, 10, 30, 80, 200, 600], get: M('runs') },
  { id: 'dist', name: 'The Long Way', group: 'Skyward', what: 'metres flown in all', rungs: [1000, 5000, 20000, 80000, 300000, 1000000], get: M('dist') },
  { id: 'best', name: 'Furthest Out', group: 'Skyward', what: 'metres in one flight', rungs: [200, 600, 1500, 3000, 6000], get: (s) => Math.max(0, ...s.sky.best) },
  { id: 'buoys', name: 'Buoy Collector', group: 'Skyward', what: 'buoys and far marks reached', rungs: [1, 3, 6, 9, 12], get: M('buoys') },
  { id: 'defenses', name: 'Neighbourhood Watch', group: 'Skyward', what: 'nests defended', rungs: [1, 5, 15, 40, 100], get: M('defenses') },
  { id: 'nstars', name: 'Not One Egg', group: 'Skyward', what: 'nest stars and badges', rungs: [2, 6, 12, 20, 28], get: M('nstars') },
  { id: 'battles', name: 'Old Iron', group: 'Iron Tide', what: 'battles fought', rungs: [1, 5, 15, 40, 100], get: M('battles') },
  { id: 'won', name: 'Ribbon Drawer', group: 'Iron Tide', what: 'victories and aces', rungs: [1, 3, 5, 8, 10], get: M('won') },
  { id: 'clicks', name: 'Patient Hands', group: 'The Grotto', what: 'pearls made by hand', rungs: [50, 500, 2500, 10000, 50000], get: M('clicks') },
  { id: 'helpers', name: 'A Full House', group: 'The Grotto', what: 'helpers at once', rungs: [5, 25, 75, 150, 300], get: (s) => Object.values(s.grotto.helpers).reduce((a, b) => a + b, 0) },
  { id: 'goldens', name: 'Quick Eyes', group: 'The Grotto', what: 'golden pearls caught', rungs: [1, 7, 25, 77, 200], get: M('goldens') },
  { id: 'dreams', name: 'Light Sleeper', group: 'The Grotto', what: 'dreams dreamt', rungs: [1, 3, 5], get: (s) => s.grotto.dreams.length },
  { id: 'sleeps', name: 'The Long Sleep', group: 'The Grotto', what: 'ages slept through', rungs: [1, 3, 7, 14], get: M('sleeps') },
  { id: 'lore', name: 'Marginalia', group: 'The Nexus', what: 'lore fragments', rungs: [3, 10, 20, 35, 50], get: M('lore') },
  { id: 'lamps', name: 'Lamplighter', group: 'The Nexus', what: 'lamps lit', rungs: [1, 3, 5, 7, 10, 13], get: (s) => s.odyssey.lampsLit + (s.refraction.turned > 0 ? 1 : 0) },
  { id: 'clues', name: 'A Question, Forming', group: 'The Nexus', what: 'clues', rungs: [1, 4, 7, CLUES.length], get: (s) => cluesFound(s).length },
  { id: 'scenes', name: 'Good Company', group: 'The Nexus', what: 'conversations', rungs: [3, 10, 25, 50, 100], get: M('scenes') },
  { id: 'quests', name: 'Errands', group: 'The Nexus', what: 'promises kept', rungs: [1, 4, 8, 15], get: M('quests') },
  { id: 'hours', name: 'A Life, Roughly', group: 'The Nexus', what: 'hours here', rungs: [1, 5, 10, 25, 50, 100], get: (s) => s.time.total / 3600 },
  { id: 'tasks', name: 'Creature of Habit', group: 'The Nexus', what: 'challenges finished', rungs: [1, 10, 30, 100, 300], get: (s) => s.account.finished },
];
export const RUNGS = LADDERS.reduce((a, l) => a + l.rungs.length, 0);
export const ROMAN_R = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
export const rungXp = (i: number) => 30 + 40 * i;
export const earned = (s: GameState) => LADDERS.reduce((a, l) => a + (s.collections[l.id] || 0), 0);

/** hand out every rung reached since the last look */
export function collect(s: GameState): Notice[] {
  const out: Notice[] = [];
  for (const l of LADDERS) { const v = l.get(s); let n = s.collections[l.id] || 0; const from = n; while (n < l.rungs.length && v >= l.rungs[n]) { s.account.xp += rungXp(n); n++; } if (n > from) { s.collections[l.id] = n; out.push({ kind: 'task', text: `${l.name} ${ROMAN_R[n - 1]}: ${counted(l.rungs[n - 1], l.what)}` }); } }
  return out;
}
