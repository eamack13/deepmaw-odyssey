// Bramble's practice beach: the Nest Defense taught by doing it, one thing at a time, never more than a line of words.
import { LESSON } from './defenseData';
import type { Defense } from './defenseSim';

export interface Step {
  say: string; sub?: string;
  /** where the arrow points: a stone, a spot on the sand, or a button of the board */
  at: (g: Defense) => { spot?: number; pos?: [number, number]; button?: 'go' | 'flop' | 'rally' | 'sell' } | null;
  done: (g: Defense, m: { opened: number | null; moved: boolean; sold: boolean; flopped: boolean }) => boolean;
  /** something to set up as the step begins */
  begin?: (g: Defense) => void;
  /** no GO or Next wave button in this step */ hold?: boolean;
}
/** the stone by the bend, where one tower sees both arms of the path; and the one far from everything */
const GOOD = 1, FAR = 6;
export const LESSON_STEPS: Step[] = [
  { say: 'Click the glowing stone.', at: () => ({ spot: GOOD }), done: (g, m) => m.opened === GOOD || !!g.towerAt(GOOD), hold: true },
  { say: 'Build the Coral Spire.', sub: 'The ring shows how far it reaches.', at: () => ({ spot: GOOD }), done: (g) => g.towers.some((t) => t.spot !== FAR), hold: true },
  { say: 'Now let them come: press GO.', at: () => ({ button: 'go' }), done: (g) => g.wave >= 1 },
  { say: 'Four crabs. It can manage.', sub: 'Every one you stop pays shells.', at: () => null, done: (g) => g.wave >= 1 && !g.enemies.length && g.canCallNext },
  { say: 'Click your tower, then the arrow.', sub: 'An upgrade costs less than a second tower.', at: (g) => ({ spot: g.towers.find((t) => t.spot !== FAR)?.spot ?? GOOD }), begin: (g) => { g.shells = Math.max(g.shells, 110); }, done: (g) => g.towers.some((t) => t.lvl > 0), hold: true },
  { say: 'Click the path, here.', sub: 'You stand in the way. One of them has to stop.', at: () => ({ pos: [585, 400] }), done: (g, m) => m.moved && Math.hypot(g.hero.x - 585, g.hero.y - 400) < 90, hold: true },
  { say: 'Send the second wave.', at: () => ({ button: 'go' }), done: (g) => g.wave >= 2 },
  { say: 'When they crowd you: Belly Flop!', sub: 'Press 1, or the button.', at: () => ({ button: 'flop' }), done: (g, m) => m.flopped || (g.wave >= 2 && !g.enemies.length && g.canCallNext) },
  { say: 'Hold them off.', at: () => null, done: (g) => g.wave >= 2 && !g.enemies.length && g.canCallNext },
  { say: 'That far tower reaches nothing. Sell it.', sub: 'Click it, then Sell. You get part of the shells back.', at: () => ({ spot: FAR }), done: (g, m) => m.sold || !g.towerAt(FAR), hold: true },
  { say: 'Build a Pearl Cannon by the path.', sub: 'It hits everyone standing together.', at: (g) => ({ spot: [3, 2, 4, 0, 5].find((i) => !g.towerAt(i)) ?? 3 }), begin: (g) => { g.shells = Math.max(g.shells, 110); }, done: (g) => g.towers.some((t) => t.type === 'cannon'), hold: true },
  { say: 'Last wave. This one is all yours.', at: () => ({ button: 'go' }), done: (g) => g.wave >= 3 },
  { say: '', at: () => null, done: () => false },
];
export const lessonStart = (g: Defense) => { g.towers.push({ spot: FAR, type: 'coral', lvl: 0, branch: -1, cd: 0, ang: 0, spent: 70, aim: 0, prio: 'first' }); };
export { LESSON };
